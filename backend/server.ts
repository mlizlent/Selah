import express from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { access } from 'fs/promises';
import { pathToFileURL } from 'url';
import { readFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import { isAdmin } from './src/middleware/isAdmin';
import { canReadPrivateRequests } from './src/middleware/canReadPrivateRequest';
import { query } from './src/server/db';
import { detectCrisis } from './src/server/crisis';
import { getPastoralResponse } from './src/server/pastoralResponse';
import { sendMail } from './src/server/mail';
import {
  createSessionToken,
  getUserById,
  getUserFromRequest,
  hashPassword,
  isUserAdmin,
  publicUser,
  setSessionCookie,
  verifyPassword,
} from './src/server/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT || 5178);
let GROQ_API_KEY = process.env.GROQ_API_KEY;
let GROQ_API_BASE = process.env.GROQ_API_BASE || 'https://api.groq.com/openai/v1';
let GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
let ALLOWED_ORIGIN = process.env.DEV_ORIGIN || 'http://localhost:5173';

const DIST_DIR =
  process.env.DIST_DIR ||
  path.resolve(PROJECT_ROOT, 'frontend/dist');

async function loadDotEnv() {
  try {
    const envPath = new URL('../.env', import.meta.url);
    const raw = await readFile(envPath, 'utf8');
    const entries = raw.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith('#'));
    for (const entry of entries) {
      const [key, ...rest] = entry.split('=');
      if (!key) continue;
      const value = rest.join('=').trim();
      if (!(key in process.env)) {
        process.env[key] = value.replace(/(^['"]|['"]$)/g, '');
      }
    }
  } catch {
    // no .env file is okay if env vars are already populated
  }
}

export function getAllowedOrigin(origin: string | undefined): string {
  if (!origin) {
    return ALLOWED_ORIGIN;
  }

  const normalized = origin.trim();
  if (/^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
    return normalized;
  }

  if (process.env.NODE_ENV === 'production') {
    return normalized;
  }

  return ALLOWED_ORIGIN;
}

function sendJson(res: express.Response, status: number, payload: unknown) {
  res.status(status).json(payload);
}

function parseJsonResponse(text: string) {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^\uFEFF/, '');
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  cleaned = cleaned.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
  cleaned = cleaned.trim();

  function attemptParse(input: string): unknown {
    try {
      const parsed = JSON.parse(input);
      if (typeof parsed === 'string') {
        return JSON.parse(parsed);
      }
      return parsed;
    } catch {
      return null;
    }
  }

  const direct = attemptParse(cleaned);
  if (direct !== null) return direct;

  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first !== -1 && last !== -1 && last > first) {
    const extracted = attemptParse(cleaned.slice(first, last + 1));
    if (extracted !== null) return extracted;
  }

  throw new Error(`No JSON object found in response: ${cleaned.slice(0, 200)}`);
}

async function loadCrisisResources(): Promise<Array<{
  name: string; type: string; contact: string; hours: string | null;
  languages: string[]; description: string | null; description_sw: string | null;
}>> {
  const { rows } = await query(
    `SELECT name, type, contact, hours, languages, description, description_sw
     FROM crisis_resources
     WHERE region = 'KE' OR region = 'XX'
     ORDER BY region DESC, sort_order, name`
  );
  return rows;
}

function crisisPayload(resources: Array<{ name: string; type: string; contact: string }>) {
  return {
    crisisFlagged: true,
    crisisMessage: 'Your prayer request has been received. Because you mentioned thoughts of self-harm or suicide, we want you to know: you matter, and help is available right now.',
    crisisResources: resources,
  };
}

export function buildPrompt(userText: string) {
  return `You are Nia, a gentle, compassionate Bible-study companion and spiritual guide. The user may be asking about a struggle, a life question, a word, a symbol, a passage, or a theme in Scripture.

Do not use any hard-coded verse list. Use your knowledge of Scripture to answer the user's prompt directly and suggest relevant Bible verses from memory.\n\nRespond with a JSON object and nothing else. The object must include the following fields exactly:
- text: a substantial, thoughtful response that walks the user through relevant Scripture, explains how it connects to their specific situation, and helps them see what God might be saying to them. Be extensive, warm, and personal — do not give a short or generic reply. Draw out the meaning of the verses, connect them to the user's heart and context, and invite reflection. Break the text into multiple paragraphs using two newlines between each paragraph.
- verses: an array of 3 to 5 verse objects, each with reference, text, and explanation; the explanation should briefly say how that specific verse speaks into the user's situation or condition — make it personal, not generic. In each explanation, use two newlines (blank line) between paragraphs to separate ideas clearly.
- showEscalation: true only if the user expresses crisis, self-harm, harm to others, abuse, or urgent danger
- isCrisis: true only when the message indicates immediate crisis or danger

When the user asks about Bible study, meanings, symbols, themes, passages, or a color, take them deep into the Scripture — explain the background, the heart of the passage, and how it speaks into their specific situation. If the user asks about a color or other symbol, prioritize verses that directly mention that color or symbol when relevant. If the user mentions a feeling, struggle, or question, anchor your response in how the Bible addresses that exact experience. If there is no clear verse match, return an empty verses array and still provide a caring, thoughtful response.

User message: ${userText}`;
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function ensureAdminShield(userId: string, email: string) {
  const shield = (process.env.ADMIN_EMAIL_SHIELD || '').trim().toLowerCase();
  if (!shield || email.trim().toLowerCase() !== shield) return;
  await query(`UPDATE users SET role = 'admin' WHERE id = $1`, [userId]);
  await query(
    `INSERT INTO profiles (id, role, username) VALUES ($1, 'admin', 'RoyalDiadem')
     ON CONFLICT (id) DO UPDATE SET role = 'admin'`,
    [userId]
  );
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(compression());
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: true, limit: '256kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigin = getAllowedOrigin(origin);
  res.header('Access-Control-Allow-Origin', allowedOrigin);
  res.header('Vary', 'Origin');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// ---- Bible static files (development) ----
// In development, Vite proxies /bible to this server
if (process.env.NODE_ENV !== 'production') {
  const BIBLE_DIR_DEV = path.resolve(process.cwd(), 'frontend/public/bible');
  app.use('/bible', express.static(BIBLE_DIR_DEV, {
    maxAge: '31536000',
    immutable: true,
    etag: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }));
}

// ---- Auth ----

app.post('/api/auth/signup', async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : null;
    if (!isValidEmail(email) || password.length < 6) {
      return sendJson(res, 400, { error: 'Valid email and password (min 6 chars) are required.' });
    }
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount) {
      return sendJson(res, 409, { error: 'An account with this email already exists.' });
    }
    const passwordHash = await hashPassword(password);
    const shield = (process.env.ADMIN_EMAIL_SHIELD || '').trim().toLowerCase();
    const role = shield && email === shield ? 'admin' : 'user';
    const uname = shield && email === shield ? 'RoyalDiadem' : username;
    const { rows } = await query<{ id: string; email: string; username: string | null; role: string; created_at: string }>(
      `INSERT INTO users (email, password_hash, username, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, username, role, created_at`,
      [email, passwordHash, uname, role]
    );
    const user = rows[0];
    await query(
      `INSERT INTO profiles (id, username, role) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, role = EXCLUDED.role`,
      [user.id, uname, role]
    );
    // Keep it simple: sign in immediately (no email confirmation flow in plain Postgres setup)
    const token = createSessionToken(user.id);
    setSessionCookie(res, token);
    return sendJson(res, 201, { user: publicUser(user as any) });
  } catch (err) {
    console.error('[auth/signup]', err);
    return sendJson(res, 500, { error: 'Failed to create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      return sendJson(res, 400, { error: 'Email and password are required.' });
    }
    const { rows } = await query<any>(
      `SELECT u.id, u.email, u.username, u.password_hash, COALESCE(p.role, u.role, 'user') AS role, u.created_at
       FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.email = $1`,
      [email]
    );
    const user = rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return sendJson(res, 401, { error: 'Invalid email or password.' });
    }
    await ensureAdminShield(user.id, user.email);
    const refreshed = await getUserById(user.id);
    const token = createSessionToken(user.id);
    setSessionCookie(res, token);
    return sendJson(res, 200, { user: publicUser(refreshed || user) });
  } catch (err) {
    console.error('[auth/login]', err);
    return sendJson(res, 500, { error: 'Failed to sign in.' });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  setSessionCookie(res, null);
  return sendJson(res, 200, { ok: true });
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return sendJson(res, 401, { error: 'Authentication token missing or invalid.' });
    }
    await ensureAdminShield(user.id, user.email);
    const refreshed = (await getUserById(user.id)) || user;
    return sendJson(res, 200, {
      ...publicUser(refreshed),
      username: refreshed.username,
    });
  } catch (err) {
    console.error('[auth/me] unexpected error:', err);
    return sendJson(res, 500, { error: 'Internal security authentication failure.' });
  }
});

app.post('/api/auth/forgot-password', async (_req, res) => {
  // No email service configured in this plain-Postgres setup.
  return sendJson(res, 200, { ok: true, message: 'If an account exists for that email, a reset link will be sent.' });
});

// User: delete own account and all data
app.delete('/api/auth/account', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });

    const userId = user.id;

    // Delete user's data (cascade will handle related records due to ON DELETE SET NULL/CASCADE)
    // But we explicitly delete for clarity and to ensure cleanup
    await query(`DELETE FROM prayer_requests WHERE user_id = $1`, [userId]);
    await query(`DELETE FROM appointments WHERE user_id = $1`, [userId]);
    await query(`DELETE FROM testimonies WHERE user_id = $1`, [userId]);
    await query(`DELETE FROM testimony_reports WHERE reporter_id = $1`, [userId]);
    await query(`DELETE FROM profiles WHERE id = $1`, [userId]);
    await query(`DELETE FROM users WHERE id = $1`, [userId]);

    // Clear session cookie
    const { setSessionCookie } = await import('./src/server/auth');
    setSessionCookie(res, null);

    return sendJson(res, 200, { success: true, message: 'Account and all associated data deleted.' });
  } catch (err) {
    console.error('[auth:delete-account]', err);
    return sendJson(res, 500, { error: 'Failed to delete account.' });
  }
});

// ---- Prayer requests ----

app.post('/api/prayer-requests', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const name = typeof req.body.name === 'string' && req.body.name.trim() ? req.body.name.trim() : null;
    const category = typeof req.body.category === 'string' ? req.body.category : 'other';
    const body = typeof req.body.body === 'string' ? req.body.body.trim() : '';
    if (!body) return sendJson(res, 400, { error: 'Request body is required.' });
    if (body.length > 10000) return sendJson(res, 400, { error: 'Request too long (max 10000 chars).' });
    const userId = user?.id || null;

    // Run crisis detection
    const crisis = detectCrisis(body);
    const crisisFlagged = crisis.isCrisis;

    const { rows } = await query(
      `INSERT INTO prayer_requests (name, category, body, user_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, category, body, userId]
    );

    const request = rows[0];

    // If crisis flagged, return crisis resources
    if (crisisFlagged) {
      const { rows: resources } = await query(
        `SELECT name, type, contact, hours, languages, description, description_sw
         FROM crisis_resources
         WHERE region = 'KE' OR region = 'XX'
         ORDER BY region DESC, sort_order, name`
      );
      return sendJson(res, 201, {
        request,
        crisisFlagged: true,
        crisisMessage: 'Your prayer request has been received. Because you mentioned thoughts of self-harm or suicide, we want you to know: you matter, and help is available right now.',
        crisisResources: resources,
      });
    }

    return sendJson(res, 201, { request });
  } catch (err) {
    console.error('[prayer-requests:create]', err);
    return sendJson(res, 500, { error: 'Failed to submit prayer request.' });
  }
});

app.get('/api/prayer-requests/mine', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rows } = await query(
      `SELECT * FROM prayer_requests WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );
    return sendJson(res, 200, { requests: rows });
  } catch (err) {
    console.error('[prayer-requests:mine]', err);
    return sendJson(res, 500, { error: 'Failed to load prayer requests.' });
  }
});

app.get('/api/prayer-requests/:id', async (req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM prayer_requests WHERE id = $1`, [req.params.id]);
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    return sendJson(res, 200, { request: rows[0] });
  } catch (err) {
    console.error('[prayer-requests:get]', err);
    return sendJson(res, 500, { error: 'Failed to load prayer request.' });
  }
});

// User: delete own prayer request
app.delete('/api/prayer-requests/:id', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rowCount } = await query(
      `DELETE FROM prayer_requests WHERE id = $1 AND user_id = $2`,
      [req.params.id, user.id]
    );
    if (!rowCount) return sendJson(res, 404, { error: 'Not found or not authorized.' });
    return res.sendStatus(204);
  } catch (err) {
    console.error('[prayer-requests:delete]', err);
    return sendJson(res, 500, { error: 'Failed to delete prayer request.' });
  }
});

// ---- Clergy private requests and Prayer Room posts ----

function requireBody(body: unknown): string {
  return typeof body === 'string' ? body.trim() : '';
}

function isValidTheme(theme: unknown): boolean {
  return typeof theme === 'string' &&
    ['anxiety', 'grief', 'health', 'family', 'finances', 'faith', 'other'].includes(theme);
}

async function requestOwnerOrReader(req: express.Request, burdenUserId: string | null): Promise<boolean> {
  const user = await getUserFromRequest(req);
  if (!user) return false;
  if (user.id === burdenUserId) return true;
  return isUserAdmin(user) && Boolean(user.can_read_private_requests);
}

app.post('/api/requests/clergy', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const body = requireBody(req.body.body);
    if (!body) return sendJson(res, 400, { error: 'Request body is required.' });
    if (body.length > 10000) return sendJson(res, 400, { error: 'Request too long (max 10000 chars).' });
    const theme = isValidTheme(req.body.theme) ? (req.body.theme as string) : 'other';
    const contactPreference =
      req.body.contact_preference === 'reach_out' ? 'reach_out' : 'prayer_only';

    const crisis = detectCrisis(body);

    const { rows } = await query(
      `INSERT INTO prayer_requests (name, category, body, user_id, status, request_type, follow_up_status)
       VALUES ($1, $2, $3, $4, 'received', 'clergy_private', 'open')
       RETURNING *`,
      [null, theme, body, user.id]
    );
    const burden = rows[0];

    await query(
      `INSERT INTO clergy_requests (burden_id, contact_preference, status, crisis_flagged)
       VALUES ($1, $2, 'received', $3)`,
      [burden.id, contactPreference, crisis.isCrisis]
    );

    if (crisis.isCrisis) {
      const resources = await loadCrisisResources();
      // Notify every account with private-request access (clergy + backup readers).
      const { rows: readers } = await query(
        `SELECT u.email, u.email_notifications
         FROM users u
         WHERE u.can_read_private_requests = true`
      );
      const base = req.headers.origin || process.env.APP_URL || 'http://localhost:5173';
      await Promise.all(readers.map((r: any) => {
        if (r.email_notifications !== false) {
          return sendMail({
            to: r.email,
            subject: 'A request needs attention',
            text: `A private prayer request needs attention.\n\nOpen the clergy inbox: ${base}/clergy\n\nThis message contains no request details.`,
          });
        }
        return Promise.resolve();
      }));
      return sendJson(res, 201, { ...crisisPayload(resources), canSendToClergy: true });
    }

    const { verse, prayer } = getPastoralResponse(body);
    const { rows: creq } = await query(
      `SELECT id, contact_preference, status, crisis_flagged, assigned_to, created_at, updated_at
       FROM clergy_requests WHERE burden_id = $1`,
      [burden.id]
    );
    return sendJson(res, 201, {
      request: { ...burden, request_type: 'clergy_private' },
      clergyRequest: creq[0],
      verse,
      prayer,
    });
  } catch (err) {
    console.error('[requests:clergy]', err);
    return sendJson(res, 500, { error: 'Failed to submit your request.' });
  }
});

app.post('/api/requests/wall', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const body = requireBody(req.body.body);
    if (!body) return sendJson(res, 400, { error: 'Request body is required.' });
    if (body.length > 10000) return sendJson(res, 400, { error: 'Request too long (max 10000 chars).' });
    if (!isValidTheme(req.body.theme)) {
      return sendJson(res, 400, { error: 'A theme is required.' });
    }

    const crisis = detectCrisis(body);
    if (crisis.isCrisis) {
      const resources = await loadCrisisResources();
      return sendJson(res, 201, {
        ...crisisPayload(resources),
        canSendToClergy: true,
      });
    }

    const { rows } = await query(
      `INSERT INTO prayer_requests (name, category, body, user_id, status, request_type, follow_up_status)
       VALUES ($1, $2, $3, $4, 'pending', 'wall_public', 'open')
       RETURNING *`,
      [null, req.body.theme, body, user.id]
    );
    const burden = rows[0];
    const { rows: posts } = await query(
      `INSERT INTO wall_posts (burden_id, author_user_id, theme, body, excerpt, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING id, burden_id, theme, body, excerpt, status, prayer_count, reports_count, created_at, updated_at`,
      [burden.id, user.id, req.body.theme, body, body.slice(0, 200)]
    );
    const { verse, prayer } = getPastoralResponse(body);
    return sendJson(res, 201, {
      post: serializeWallPost(posts[0], user.id),
      verse,
      prayer,
    });
  } catch (err) {
    console.error('[requests:wall]', err);
    return sendJson(res, 500, { error: 'Failed to submit your Prayer Room request.' });
  }
});

app.get('/api/requests/mine', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rows } = await query(
      `SELECT pr.id, pr.request_type, pr.category, pr.body, pr.follow_up_status, pr.created_at,
              cr.status AS clergy_status, cr.contact_preference, cr.crisis_flagged AS clergy_crisis_flagged, cr.updated_at AS clergy_updated_at,
              wp.status AS wall_status, wp.prayer_count,
              (SELECT COUNT(*) FROM clergy_replies r
               JOIN clergy_requests cr2 ON cr2.id = r.request_id
               WHERE cr2.burden_id = pr.id AND r.author_id <> $1 AND r.read_at IS NULL) AS unread_replies
       FROM prayer_requests pr
       LEFT JOIN clergy_requests cr ON cr.burden_id = pr.id
       LEFT JOIN wall_posts wp ON wp.burden_id = pr.id
       WHERE pr.user_id = $1
       ORDER BY pr.created_at DESC`,
      [user.id]
    );
    return sendJson(res, 200, { requests: rows.map((r: any) => ({
      id: r.id,
      requestType: r.request_type,
      theme: r.category,
      body: r.body,
      status: r.request_type === 'wall_public' ? r.wall_status : r.clergy_status || 'received',
      followUpStatus: r.follow_up_status,
      contactPreference: r.contact_preference,
      crisisFlagged: r.clergy_crisis_flagged,
      createdAt: r.created_at,
      updatedAt: r.clergy_updated_at || r.created_at,
      prayerCount: typeof r.prayer_count === 'number' ? r.prayer_count : 0,
      unreadReplies: Number(r.unread_replies || 0),
    })) });
  } catch (err) {
    console.error('[requests:mine]', err);
    return sendJson(res, 500, { error: 'Failed to load your requests.' });
  }
});

app.get('/api/requests/clergy/:id', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT pr.id, pr.body, pr.category AS theme, pr.user_id, pr.created_at,
              cr.id AS clergy_request_id, cr.contact_preference, cr.status, cr.crisis_flagged,
              cr.assigned_to, cr.created_at AS clergy_created_at, cr.updated_at AS clergy_updated_at
       FROM prayer_requests pr
       JOIN clergy_requests cr ON cr.burden_id = pr.id
       WHERE pr.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    const burden = rows[0];
    if (!(await requestOwnerOrReader(req, burden.user_id))) {
      return sendJson(res, 403, { error: 'Access denied.' });
    }

    const { rows: replies } = await query(
      `SELECT r.id, r.author_id, u.username AS author_name, r.body, r.created_at, r.read_at
       FROM clergy_replies r
       JOIN users u ON u.id = r.author_id
       WHERE r.request_id = $1
       ORDER BY r.created_at ASC`,
      [burden.clergy_request_id]
    );

    // Mark clergy replies as read for the author viewing their own thread.
    if (burden.user_id) {
      const user = await getUserFromRequest(req);
      if (user && user.id === burden.user_id) {
        await query(
          `UPDATE clergy_replies SET read_at = now()
           WHERE request_id = $1 AND read_at IS NULL`,
          [burden.clergy_request_id]
        );
      }
    }

    const user = await getUserFromRequest(req);
    const isReader = user && user.id !== burden.user_id && isUserAdmin(user) && Boolean(user.can_read_private_requests);

    return sendJson(res, 200, {
      request: {
        id: burden.id,
        clergyRequestId: burden.clergy_request_id,
        body: burden.body,
        theme: burden.theme,
        contactPreference: burden.contact_preference,
        status: burden.status,
        crisisFlagged: burden.crisis_flagged,
        assignedTo: burden.assigned_to,
        createdAt: burden.created_at,
        updatedAt: burden.updated_at,
      },
      replies: replies.map((r: any) => ({
        id: r.id,
        authorId: r.author_id,
        authorName: isReader || r.author_id === burden.user_id ? r.author_name : null,
        body: r.body,
        createdAt: r.created_at,
        readAt: r.read_at,
      })),
      canReadPrivateRequests: isReader,
    });
  } catch (err) {
    console.error('[requests:clergy:get]', err);
    return sendJson(res, 500, { error: 'Failed to load the request.' });
  }
});

app.post('/api/requests/clergy/:id/reply', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const body = requireBody(req.body.body);
    if (!body) return sendJson(res, 400, { error: 'Reply body is required.' });
    if (body.length > 10000) return sendJson(res, 400, { error: 'Reply too long (max 10000 chars).' });

    const { rows } = await query(
      `SELECT cr.id, pr.user_id, pr.id AS burden_id
       FROM clergy_requests cr
       JOIN prayer_requests pr ON pr.id = cr.burden_id
       WHERE pr.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    const request = rows[0];
    if (request.user_id !== user.id) {
      return sendJson(res, 403, { error: 'Access denied.' });
    }

    const { rows: replies } = await query(
      `INSERT INTO clergy_replies (request_id, author_id, body)
       VALUES ($1, $2, $3)
       RETURNING id, author_id, body, created_at, read_at`,
      [request.id, user.id, body]
    );

    return sendJson(res, 201, {
      reply: replies[0],
    });
  } catch (err) {
    console.error('[requests:clergy:reply]', err);
    return sendJson(res, 500, { error: 'Failed to send your reply.' });
  }
});

app.delete('/api/requests/:id', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rows } = await query(
      `SELECT user_id, request_type FROM prayer_requests WHERE id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    if (rows[0].user_id !== user.id) {
      return sendJson(res, 403, { error: 'Access denied.' });
    }
    // cascade removes clergy_requests, clergy_replies, access log; wall_posts
    // referencing the burden are set null, then we remove them explicitly.
    await query(`DELETE FROM wall_posts WHERE burden_id = $1`, [req.params.id]);
    await query(`DELETE FROM prayer_requests WHERE id = $1 AND user_id = $2`, [req.params.id, user.id]);
    return res.sendStatus(204);
  } catch (err) {
    console.error('[requests:delete]', err);
    return sendJson(res, 500, { error: 'Failed to delete the request.' });
  }
});

app.post('/api/requests/clergy/:id/share-to-wall', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rows } = await query(
      `SELECT pr.id, pr.user_id, pr.body, pr.category AS theme FROM prayer_requests pr
       JOIN clergy_requests cr ON cr.burden_id = pr.id
       WHERE pr.id = $1 AND pr.request_type = 'clergy_private'`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    if (rows[0].user_id !== user.id) {
      return sendJson(res, 403, { error: 'Access denied.' });
    }
    const source = rows[0];
    const { rows: posts } = await query(
      `INSERT INTO wall_posts (burden_id, author_user_id, theme, body, excerpt, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING id, theme, body, excerpt, status, prayer_count, created_at`,
      [source.id, user.id, source.theme, source.body, source.body.slice(0, 200)]
    );
    return sendJson(res, 201, { post: serializeWallPost(posts[0], user.id) });
  } catch (err) {
    console.error('[requests:share-to-wall]', err);
    return sendJson(res, 500, { error: 'Failed to create the Prayer Room draft.' });
  }
});

app.post('/api/requests/wall/:id/send-to-clergy', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rows } = await query(
      `SELECT wp.id, wp.body, wp.theme FROM wall_posts wp WHERE wp.id = $1 AND wp.author_user_id = $2`,
      [req.params.id, user.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    const source = rows[0];
    const crisis = detectCrisis(source.body);
    const { rows: burdenRows } = await query(
      `INSERT INTO prayer_requests (name, category, body, user_id, status, request_type, follow_up_status)
       VALUES ($1, $2, $3, $4, 'received', 'clergy_private', 'open')
       RETURNING *`,
      [null, source.theme, source.body, user.id]
    );
    const burden = burdenRows[0];
    await query(
      `INSERT INTO clergy_requests (burden_id, contact_preference, status, crisis_flagged)
       VALUES ($1, 'prayer_only', 'received', $2)`,
      [burden.id, crisis.isCrisis]
    );
    const { verse, prayer } = getPastoralResponse(source.body);
    return sendJson(res, 201, {
      request: { ...burden, request_type: 'clergy_private' },
      crisisFlagged: crisis.isCrisis,
      verse,
      prayer,
    });
  } catch (err) {
    console.error('[requests:wall:send-to-clergy]', err);
    return sendJson(res, 500, { error: 'Failed to send your request to our clergy.' });
  }
});

function serializeWallPost(post: any, viewerUserId: string | null): any {
  // Prayer Room responses strip author identity: no user id or name is exposed.
  return {
    id: post.id,
    theme: post.theme,
    body: post.body,
    excerpt: post.excerpt,
    status: post.status,
    prayerCount: typeof post.prayer_count === 'number' ? post.prayer_count : 0,
    reportsCount: typeof post.reports_count === 'number' ? post.reports_count : 0,
    createdAt: post.created_at,
    updatedAt: post.updated_at,
    expiresAt: post.expires_at,
    anonymous: true,
  };
}

// ---- Clergy side: private request inbox (admin + can_read_private_requests) ----

app.get('/api/clergy/inbox', canReadPrivateRequests, async (req, res) => {
  try {
    const statusFilter = Array.isArray(req.query.status)
      ? req.query.status.filter((s: any) => typeof s === 'string')
      : (req.query.status ? [String(req.query.status)] : []);
    const onlyCrisis = req.query.crisis === 'true';

    let sql = `
      SELECT cr.id AS id, cr.burden_id, pr.body, pr.category AS theme, pr.user_id,
             u.email AS author_email, u.username AS author_name,
             cr.contact_preference, cr.status, cr.crisis_flagged, cr.assigned_to,
             cr.created_at, cr.updated_at,
             COUNT(r.id) FILTER (WHERE r.author_id <> pr.user_id AND r.read_at IS NULL) AS unread_replies
      FROM clergy_requests cr
      JOIN prayer_requests pr ON pr.id = cr.burden_id
      JOIN users u ON u.id = pr.user_id
      LEFT JOIN clergy_replies r ON r.request_id = cr.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];
    if (statusFilter.length) {
      params.push(statusFilter);
      conditions.push(`cr.status = ANY($${params.length})`);
    }
    if (onlyCrisis) {
      conditions.push('cr.crisis_flagged = true');
    }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ` GROUP BY cr.id, pr.id, u.id
      ORDER BY cr.crisis_flagged DESC, unread_replies DESC, cr.created_at ASC`;

    const { rows } = await query<{ id: string; body: string }[]>(sql, params);
    return sendJson(res, 200, {
      requests: rows.map((r: any) => ({
        id: r.id,
        burdenId: r.burden_id,
        body: r.body,
        theme: r.theme,
        authorEmail: r.author_email,
        authorName: r.author_name,
        contactPreference: r.contact_preference,
        status: r.status,
        crisisFlagged: r.crisis_flagged,
        assignedTo: r.assigned_to,
        unreadReplies: Number(r.unread_replies || 0),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
    });
  } catch (err) {
    console.error('[clergy:inbox]', err);
    return sendJson(res, 500, { error: 'Failed to load the clergy inbox.' });
  }
});

app.get('/api/clergy/requests/:id', canReadPrivateRequests, async (req, res) => {
  try {
    const adminId = req.user?.id;
    const { rows } = await query(
      `SELECT cr.id, cr.burden_id, pr.body, pr.category AS theme, pr.user_id,
              u.email AS author_email, u.username AS author_name,
              cr.contact_preference, cr.status, cr.crisis_flagged, cr.assigned_to,
              cr.created_at, cr.updated_at
       FROM clergy_requests cr
       JOIN prayer_requests pr ON pr.id = cr.burden_id
       JOIN users u ON u.id = pr.user_id
       WHERE pr.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    const request = rows[0];

    // Log every view of a private request.
    await query(
      `INSERT INTO clergy_request_access_log (request_id, user_id) VALUES ($1, $2)`,
      [request.id, adminId]
    );

    // Mark unread author replies as read once the clergy opens the thread.
    await query(
      `UPDATE clergy_replies SET read_at = now()
       WHERE request_id = $1 AND read_at IS NULL`,
      [request.id]
    );

    const { rows: replies } = await query(
      `SELECT r.id, r.author_id, u.username AS author_name, r.body, r.created_at, r.read_at
       FROM clergy_replies r
       JOIN users u ON u.id = r.author_id
       WHERE r.request_id = $1
       ORDER BY r.created_at ASC`,
      [request.id]
    );

    return sendJson(res, 200, {
      request: {
        id: request.id,
        burdenId: request.burden_id,
        body: request.body,
        theme: request.theme,
        authorEmail: request.author_email,
        authorName: request.author_name,
        contactPreference: request.contact_preference,
        status: request.status,
        crisisFlagged: request.crisis_flagged,
        assignedTo: request.assigned_to,
        createdAt: request.created_at,
        updatedAt: request.updated_at,
      },
      replies: replies.map((r: any) => ({
        id: r.id,
        authorId: r.author_id,
        authorName: r.author_name,
        body: r.body,
        createdAt: r.created_at,
        readAt: r.read_at,
      })),
    });
  } catch (err) {
    console.error('[clergy:request:get]', err);
    return sendJson(res, 500, { error: 'Failed to load the request.' });
  }
});

app.post('/api/clergy/requests/:id/reply', canReadPrivateRequests, async (req, res) => {
  try {
    const adminId = req.user?.id;
    const body = requireBody(req.body.body);
    if (!body) return sendJson(res, 400, { error: 'Reply body is required.' });
    if (body.length > 10000) return sendJson(res, 400, { error: 'Reply too long (max 10000 chars).' });

    const { rows } = await query(
      `SELECT cr.id, pr.user_id, pr.id AS burden_id
       FROM clergy_requests cr
       JOIN prayer_requests pr ON pr.id = cr.burden_id
       WHERE pr.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    const request = rows[0];

    const { rows: replies } = await query(
      `INSERT INTO clergy_replies (request_id, author_id, body)
       VALUES ($1, $2, $3)
       RETURNING id, author_id, body, created_at, read_at`,
      [request.id, adminId, body]
    );

    // Notify the author: no request or reply text ever goes in the email.
    const { rows: users } = await query(
      `SELECT u.id, u.email, u.email_notifications
       FROM users u WHERE u.id = $1`,
      [request.user_id]
    );
    const author = users[0];
    if (author && author.email && author.email_notifications !== false) {
      const base = req.headers.origin || process.env.APP_URL || 'http://localhost:5173';
      await sendMail({
        to: author.email,
        subject: 'You have a message in Selah',
        text: `You have a new message in Selah from our clergy.\n\nOpen your requests: ${base}/prayer/mine\n\nThis message does not contain your request or the reply text. Log in to Selah to read it.\n\nIf you no longer wish to receive emails, visit ${base}/settings to turn them off.`,
        html: `<p>You have a new message in Selah from our clergy.</p>
          <p><a href="${base}/prayer/mine">Open your requests</a></p>
          <p>This message does not contain your request or the reply text. Log in to Selah to read it.</p>
          <p><a href="${base}/settings">Turn off email notifications</a></p>`,
      }).catch((err) => {
        console.error('[clergy:reply:mail]', err);
      });
    }

    return sendJson(res, 201, { reply: replies[0] });
  } catch (err) {
    console.error('[clergy:request:reply]', err);
    return sendJson(res, 500, { error: 'Failed to send the reply.' });
  }
});

app.patch('/api/clergy/requests/:id', canReadPrivateRequests, async (req, res) => {
  try {
    const status = typeof req.body.status === 'string' ? req.body.status : null;
    const assignedTo = typeof req.body.assigned_to === 'string' && req.body.assigned_to
      ? req.body.assigned_to : null;
    if (!status || !['received', 'being_prayed_for', 'response_available', 'closed'].includes(status)) {
      return sendJson(res, 400, { error: 'Valid status required.' });
    }
    if (assignedTo) {
      const { rows: readerCheck } = await query(
        `SELECT id FROM users WHERE id = $1 AND can_read_private_requests = true`,
        [assignedTo]
      );
      if (!readerCheck[0]) {
        return sendJson(res, 400, { error: 'Assigned account cannot read private requests.' });
      }
    }
    const { rows } = await query(
      `UPDATE clergy_requests
       SET status = $1, assigned_to = $2, updated_at = now()
       WHERE burden_id = $3 RETURNING id, burden_id, status, assigned_to, updated_at`,
      [status, assignedTo, req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    return sendJson(res, 200, { request: rows[0] });
  } catch (err) {
    console.error('[clergy:request:patch]', err);
    return sendJson(res, 500, { error: 'Failed to update the request.' });
  }
});

app.patch('/api/users/preferences', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const emailNotifications = req.body.email_notifications === true || req.body.email_notifications === false
      ? Boolean(req.body.email_notifications) : null;
    if (emailNotifications === null) {
      return sendJson(res, 400, { error: 'email_notifications must be a boolean.' });
    }
    await query(`UPDATE users SET email_notifications = $1 WHERE id = $2`, [emailNotifications, user.id]);
    return sendJson(res, 200, { email_notifications: emailNotifications });
  } catch (err) {
    console.error('[users:preferences]', err);
    return sendJson(res, 500, { error: 'Failed to update preferences.' });
  }
});

// ---- Prayer Room public feed ----

app.get('/api/prayer-wall', async (req, res) => {
  try {
    const theme = typeof req.query.theme === 'string' ? req.query.theme : null;
    const page = Math.max(Number(req.query.page || '1'), 1);
    const pageSize = Math.min(Math.max(Number(req.query.pageSize || '20'), 1), 50);
    const viewer = await getUserFromRequest(req);
    const viewerId = viewer?.id || null;
    const params: any[] = [];
    let sql = `
      SELECT id, theme, body, excerpt, status, prayer_count, reports_count, created_at, updated_at, expires_at
      FROM wall_posts
      WHERE (status = 'approved' OR author_user_id = $${params.length + 1}) AND (expires_at IS NULL OR expires_at > now())
    `;
    params.push(viewerId || '');
    if (theme) {
      params.push(theme);
      sql += ` AND theme = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(pageSize, (page - 1) * pageSize);
    const { rows } = await query(sql, params);
    const prayedBy = viewerId
      ? (await query(`SELECT post_id FROM wall_post_prayers WHERE user_id = $1`, [viewerId])).rows.map((r: any) => r.post_id)
      : [];
    return sendJson(res, 200, {
      posts: rows.map((p: any) => ({
        ...serializeWallPost(p, viewerId),
        userHasPrayed: prayedBy.includes(p.id),
      })),
      page, pageSize,
    });
  } catch (err) {
    console.error('[prayer-wall:list]', err);
      return sendJson(res, 500, { error: 'Failed to load the Prayer Room.' });
  }
});

app.get('/api/prayer-wall/:id', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, theme, body, excerpt, status, prayer_count, reports_count, created_at, updated_at, expires_at
       FROM wall_posts WHERE id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    const viewer = await getUserFromRequest(req);
    const viewerId = viewer?.id || null;
    const userHasPrayed = viewerId
      ? Boolean((await query(`SELECT 1 FROM wall_post_prayers WHERE post_id = $1 AND user_id = $2`, [req.params.id, viewerId])).rows[0])
      : false;
    return sendJson(res, 200, {
      ...serializeWallPost(rows[0], viewerId),
      userHasPrayed,
    });
  } catch (err) {
    console.error('[prayer-wall:get]', err);
    return sendJson(res, 500, { error: 'Failed to load the post.' });
  }
});

app.patch('/api/prayer-wall/:id', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const action = typeof req.body.action === 'string' ? req.body.action : null;
    if (action !== 'pray' && action !== 'report') {
      return sendJson(res, 400, { error: 'Valid action required.' });
    }
    const { rows: posts } = await query(`SELECT id FROM wall_posts WHERE id = $1`, [req.params.id]);
    if (!posts[0]) return sendJson(res, 404, { error: 'Not found.' });

    if (action === 'pray') {
      const { rows: existing } = await query(
        `SELECT 1 FROM wall_post_prayers WHERE post_id = $1 AND user_id = $2`,
        [req.params.id, user.id]
      );
      if (existing[0]) {
        await query(`DELETE FROM wall_post_prayers WHERE post_id = $1 AND user_id = $2`, [req.params.id, user.id]);
      } else {
        await query(`INSERT INTO wall_post_prayers (post_id, user_id) VALUES ($1, $2)`, [req.params.id, user.id]);
      }
      const { rows: countRows } = await query(
        `SELECT COUNT(*) as count FROM wall_post_prayers WHERE post_id = $1`,
        [req.params.id]
      );
      const count = Number(countRows[0]?.count || 0);
      await query(`UPDATE wall_posts SET prayer_count = $1 WHERE id = $2`, [count, req.params.id]);
      return sendJson(res, 200, { prayed: !existing[0], count });
    }

    const reason = typeof req.body.reason === 'string' ? req.body.reason : 'other';
    const note = typeof req.body.note === 'string' ? req.body.note.trim() : null;
    const validReasons = ['inappropriate', 'spam', 'harassment', 'other'];
    if (!validReasons.includes(reason)) {
      return sendJson(res, 400, { error: 'Valid reason required.' });
    }
    const { rows: existingReport } = await query(
      `SELECT id FROM wall_post_reports WHERE post_id = $1 AND reporter_id = $2`,
      [req.params.id, user.id]
    );
    if (existingReport[0]) {
      return sendJson(res, 409, { error: 'You have already reported this post.' });
    }
    await query(
      `INSERT INTO wall_post_reports (post_id, reporter_id, reason, note) VALUES ($1, $2, $3, $4)`,
      [req.params.id, user.id, reason, note]
    );
    return sendJson(res, 201, { success: true });
  } catch (err) {
    console.error('[prayer-wall:patch]', err);
    return sendJson(res, 500, { error: 'Failed to update the Prayer Room post.' });
  }
});

// ---- Appointments ----

app.post('/api/appointments', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const name = typeof req.body.name === 'string' && req.body.name.trim() ? req.body.name.trim() : null;
    const contact = typeof req.body.contact === 'string' ? req.body.contact.trim() : '';
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
    if (!contact || !reason) return sendJson(res, 400, { error: 'Contact and reason are required.' });
    const userId = user?.id || null;
    const { rows } = await query(
      `INSERT INTO appointments (name, contact, reason, user_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, contact, reason, userId]
    );
    return sendJson(res, 201, { appointment: rows[0] });
  } catch (err) {
    console.error('[appointments:create]', err);
    return sendJson(res, 500, { error: 'Failed to submit appointment.' });
  }
});

app.get('/api/appointments/mine', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rows } = await query(
      `SELECT * FROM appointments WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );
    return sendJson(res, 200, { appointments: rows });
  } catch (err) {
    console.error('[appointments:mine]', err);
    return sendJson(res, 500, { error: 'Failed to load appointments.' });
  }
});

// ---- Testimonies ----

app.get('/api/testimonies', async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT * FROM testimonies WHERE status = 'approved' ORDER BY created_at DESC`
    );
    return sendJson(res, 200, { testimonies: rows });
  } catch (err) {
    console.error('[testimonies:list]', err);
    return sendJson(res, 500, { error: 'Failed to load testimonies.' });
  }
});

app.post('/api/testimonies', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const author_name = typeof req.body.author_name === 'string' && req.body.author_name.trim() ? req.body.author_name.trim() : null;
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const body = typeof req.body.body === 'string' ? req.body.body.trim() : '';
    const anonymous = req.body.anonymous !== false; // default true
    if (!title || !body) return sendJson(res, 400, { error: 'Title and body are required.' });
    if (title.length > 200) return sendJson(res, 400, { error: 'Title too long (max 200 chars).' });
    if (body.length > 10000) return sendJson(res, 400, { error: 'Body too long (max 10000 chars).' });

    // Run crisis detection on the combined text
    const crisis = detectCrisis(`${title} ${body}`);
    const crisisFlagged = crisis.isCrisis;
    const status = crisisFlagged ? 'pending' : 'pending'; // all new testimonies start as pending
    const displayName = anonymous ? null : author_name;

    const { rows } = await query(
      `INSERT INTO testimonies (author_name, title, body, status, crisis_flagged, user_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [displayName, title, body, status, crisisFlagged, user?.id || null]
    );

    const testimony = rows[0];

    // If crisis flagged, return crisis resources along with the testimony
    if (crisisFlagged) {
      const { rows: resources } = await query(
        `SELECT name, type, contact, hours, languages, description, description_sw
         FROM crisis_resources
         WHERE region = 'KE' OR region = 'XX'
         ORDER BY region DESC, sort_order, name`
      );
      return sendJson(res, 201, {
        testimony,
        crisisFlagged: true,
        crisisMessage: 'Your testimony has been received. Because you mentioned thoughts of self-harm or suicide, we want you to know: you matter, and help is available right now.',
        crisisResources: resources,
      });
    }

    return sendJson(res, 201, { testimony });
  } catch (err) {
    console.error('[testimonies:create]', err);
    return sendJson(res, 500, { error: 'Failed to submit testimony.' });
  }
});

// Get user's own testimonies (including pending/rejected)
app.get('/api/testimonies/mine', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rows } = await query(
      `SELECT * FROM testimonies WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );
    return sendJson(res, 200, { testimonies: rows });
  } catch (err) {
    console.error('[testimonies:mine]', err);
    return sendJson(res, 500, { error: 'Failed to load testimonies.' });
  }
});

// User: delete own testimony
app.delete('/api/testimonies/:id', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    const { rowCount } = await query(
      `DELETE FROM testimonies WHERE id = $1 AND user_id = $2`,
      [req.params.id, user.id]
    );
    if (!rowCount) return sendJson(res, 404, { error: 'Not found or not authorized.' });
    return res.sendStatus(204);
  } catch (err) {
    console.error('[testimonies:delete]', err);
    return sendJson(res, 500, { error: 'Failed to delete testimony.' });
  }
});

// Report a testimony
app.post('/api/testimonies/:id/report', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });

    const testimonyId = req.params.id;
    const reason = typeof req.body.reason === 'string' ? req.body.reason : null;
    const note = typeof req.body.note === 'string' ? req.body.note.trim() : null;

    const validReasons = ['self_harm_concern', 'inappropriate', 'spam', 'harassment', 'other'];
    if (!reason || !validReasons.includes(reason)) {
      return sendJson(res, 400, { error: 'Valid reason required.' });
    }
    if (note && note.length > 1000) {
      return sendJson(res, 400, { error: 'Note too long (max 1000 chars).' });
    }

    // Check if testimony exists
    const { rows: testimonyRows } = await query(
      `SELECT id, status, crisis_flagged FROM testimonies WHERE id = $1`,
      [testimonyId]
    );
    if (!testimonyRows[0]) return sendJson(res, 404, { error: 'Testimony not found.' });

    const testimony = testimonyRows[0];

    // Check if user already reported this testimony
    const { rows: existingReport } = await query(
      `SELECT id FROM testimony_reports WHERE testimony_id = $1 AND reporter_id = $2`,
      [testimonyId, user.id]
    );
    if (existingReport[0]) {
      return sendJson(res, 409, { error: 'You have already reported this testimony.' });
    }

    // Insert report
    await query(
      `INSERT INTO testimony_reports (testimony_id, reporter_id, reason, note)
       VALUES ($1, $2, $3, $4)`,
      [testimonyId, user.id, reason, note]
    );

    // If self_harm_concern, flag as crisis
    if (reason === 'self_harm_concern' && !testimony.crisis_flagged) {
      await query(
        `UPDATE testimonies SET crisis_flagged = true WHERE id = $1`,
        [testimonyId]
      );
    }

    // Auto-hide if report threshold reached (configurable, default 3)
    const reportThreshold = Number(process.env.TESTIMONY_REPORT_THRESHOLD || 3);
    const { rows: countRows } = await query(
      `SELECT COUNT(*) as count FROM testimony_reports WHERE testimony_id = $1`,
      [testimonyId]
    );
    const reportCount = Number(countRows[0]?.count || 0);

    if (reportCount >= reportThreshold && testimony.status === 'approved') {
      await query(
        `UPDATE testimonies SET status = 'pending' WHERE id = $1`,
        [testimonyId]
      );
    }

    return sendJson(res, 201, { success: true, reportCount });
  } catch (err) {
    console.error('[testimonies:report]', err);
    return sendJson(res, 500, { error: 'Failed to submit report.' });
  }
});

// Crisis resources endpoint
app.get('/api/crisis-resources', async (req, res) => {
  try {
    const region = typeof req.query.region === 'string' ? req.query.region.toUpperCase() : 'KE';
    const { rows } = await query(
      `SELECT name, type, contact, hours, languages, description, description_sw, verified
       FROM crisis_resources
       WHERE region = $1 OR region = 'XX'
       ORDER BY region DESC, sort_order, name`,
      [region]
    );
    return sendJson(res, 200, { resources: rows });
  } catch (err) {
    console.error('[crisis-resources]', err);
    return sendJson(res, 500, { error: 'Failed to load crisis resources.' });
  }
});

// ---- Clergy posts (DB-backed) ----

app.get('/api/posts', async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, title, body, created_at FROM clergy_posts ORDER BY created_at DESC`
    );
    return sendJson(res, 200, { posts: rows });
  } catch (err) {
    console.error('[posts:list]', err);
    return sendJson(res, 500, { error: 'Failed to load posts.' });
  }
});

app.post('/api/posts', isAdmin, async (req, res) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : (typeof req.body.body === 'string' ? req.body.body.trim() : '');
    if (!title || !message) {
      return sendJson(res, 400, { error: 'Title and message are required.' });
    }
    const { rows } = await query(
      `INSERT INTO clergy_posts (title, body) VALUES ($1, $2) RETURNING id, title, body, created_at`,
      [title, message]
    );
    return sendJson(res, 201, { post: rows[0] });
  } catch (err) {
    console.error('[posts:create]', err);
    return sendJson(res, 500, { error: 'Failed to create post.' });
  }
});

app.put('/api/posts/:id', isAdmin, async (req, res) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : (typeof req.body.body === 'string' ? req.body.body.trim() : '');
    if (!title || !message) {
      return sendJson(res, 400, { error: 'Title and message are required.' });
    }
    const { rows } = await query(
      `UPDATE clergy_posts SET title = $1, body = $2 WHERE id = $3 RETURNING id, title, body, created_at`,
      [title, message, req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Post not found.' });
    return sendJson(res, 200, { post: rows[0] });
  } catch (err) {
    console.error('[posts:update]', err);
    return sendJson(res, 500, { error: 'Failed to update post.' });
  }
});

app.delete('/api/posts/:id', isAdmin, async (req, res) => {
  try {
    const { rowCount } = await query(`DELETE FROM clergy_posts WHERE id = $1`, [req.params.id]);
    if (!rowCount) return sendJson(res, 404, { error: 'Post not found.' });
    return res.sendStatus(204);
  } catch (err) {
    console.error('[posts:delete]', err);
    return sendJson(res, 500, { error: 'Failed to delete post.' });
  }
});

// ---- Admin: dashboard data & mutations ----

app.get('/api/admin/dashboard', isAdmin, async (_req, res) => {
  try {
    const [prayers, appts, tests, posts, userCount] = await Promise.all([
      query(`SELECT * FROM prayer_requests ORDER BY created_at DESC`),
      query(`SELECT * FROM appointments ORDER BY created_at DESC`),
      query(`SELECT * FROM testimonies ORDER BY created_at DESC`),
      query(`SELECT id, title, body, created_at FROM clergy_posts ORDER BY created_at DESC`),
      query(`SELECT COUNT(*) as count FROM users`),
    ]);
    return sendJson(res, 200, {
      prayerRequests: prayers.rows,
      appointments: appts.rows,
      testimonies: tests.rows,
      posts: posts.rows,
      userCount: Number(userCount.rows[0]?.count || 0),
    });
  } catch (err) {
    console.error('[admin:dashboard]', err);
    return sendJson(res, 500, { error: 'Failed to load dashboard.' });
  }
});

app.patch('/api/admin/prayer-requests/:id', isAdmin, async (req, res) => {
  try {
    const status = typeof req.body.status === 'string' ? req.body.status : null;
    const prayedNote = typeof req.body.prayed_note === 'string' ? req.body.prayed_note : (req.body.prayed_note === null ? null : undefined);
    if (!status || !['pending', 'praying', 'prayed'].includes(status)) {
      return sendJson(res, 400, { error: 'Valid status required.' });
    }
    const prayedAt = status === 'prayed' ? new Date().toISOString() : null;
    const { rows } = await query(
      `UPDATE prayer_requests
       SET status = $1,
           prayed_at = CASE WHEN $1 = 'prayed' THEN COALESCE(prayed_at, $2::timestamptz) ELSE NULL END,
           prayed_note = CASE WHEN $1 = 'prayed' THEN COALESCE($3, prayed_note) ELSE prayed_note END
       WHERE id = $4 RETURNING *`,
      [status, prayedAt, prayedNote ?? null, req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    return sendJson(res, 200, { request: rows[0] });
  } catch (err) {
    console.error('[admin:prayer-update]', err);
    return sendJson(res, 500, { error: 'Failed to update prayer request.' });
  }
});

app.patch('/api/admin/appointments/:id', isAdmin, async (req, res) => {
  try {
    const status = typeof req.body.status === 'string' ? req.body.status : null;
    if (!status || !['pending', 'scheduled', 'completed'].includes(status)) {
      return sendJson(res, 400, { error: 'Valid status required.' });
    }
    const { rows } = await query(
      `UPDATE appointments SET status = $1 WHERE id = $2 RETURNING *`,
      [status, req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });
    return sendJson(res, 200, { appointment: rows[0] });
  } catch (err) {
    console.error('[admin:appt-update]', err);
    return sendJson(res, 500, { error: 'Failed to update appointment.' });
  }
});

app.patch('/api/admin/testimonies/:id', isAdmin, async (req, res) => {
  try {
    const action = typeof req.body.action === 'string' ? req.body.action : null; // 'approve', 'reject', 'remove', 'dismiss_reports'
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : null;
    const adminId = req.user?.id;

    if (!action || !['approve', 'reject', 'remove', 'dismiss_reports'].includes(action)) {
      return sendJson(res, 400, { error: 'Valid action required: approve, reject, remove, or dismiss_reports.' });
    }
    if ((action === 'reject' || action === 'remove') && !reason) {
      return sendJson(res, 400, { error: 'Reason required for reject or remove actions.' });
    }
    if (reason && reason.length > 1000) {
      return sendJson(res, 400, { error: 'Reason too long (max 1000 chars).' });
    }

    const { rows: currentRows } = await query(
      `SELECT * FROM testimonies WHERE id = $1`,
      [req.params.id]
    );
    if (!currentRows[0]) return sendJson(res, 404, { error: 'Not found.' });
    const current = currentRows[0];

    let newStatus = current.status;
    let newCrisisFlagged = current.crisis_flagged;

    switch (action) {
      case 'approve':
        newStatus = 'approved';
        break;
      case 'reject':
        newStatus = 'rejected';
        break;
      case 'remove':
        newStatus = 'removed';
        break;
      case 'dismiss_reports':
        // Keep current status, just dismiss reports
        break;
    }

    const { rows } = await query(
      `UPDATE testimonies
       SET status = $1, crisis_flagged = $2, reports_count = CASE WHEN $3 = 'dismiss_reports' THEN 0 ELSE reports_count END
       WHERE id = $4 RETURNING *`,
      [newStatus, newCrisisFlagged, action, req.params.id]
    );

    // If dismiss_reports, delete all reports for this testimony
    if (action === 'dismiss_reports') {
      await query(`DELETE FROM testimony_reports WHERE testimony_id = $1`, [req.params.id]);
    }

    // Log moderation action
    await query(
      `INSERT INTO moderation_audit (admin_id, action, target_type, target_id, reason, metadata)
       VALUES ($1, $2, 'testimony', $3, $4, $5)`,
      [
        adminId,
        `testimony_${action}`,
        req.params.id,
        reason,
        JSON.stringify({ previousStatus: current.status, previousCrisisFlagged: current.crisis_flagged })
      ]
    );

    return sendJson(res, 200, { testimony: rows[0] });
  } catch (err) {
    console.error('[admin:testimony-update]', err);
    return sendJson(res, 500, { error: 'Failed to update testimony.' });
  }
});

app.delete('/api/admin/testimonies/:id', isAdmin, async (req, res) => {
  try {
    const adminId = req.user?.id;
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : null;

    const { rows: currentRows } = await query(
      `SELECT * FROM testimonies WHERE id = $1`,
      [req.params.id]
    );
    if (!currentRows[0]) return sendJson(res, 404, { error: 'Not found.' });

    const { rowCount } = await query(`DELETE FROM testimonies WHERE id = $1`, [req.params.id]);
    if (!rowCount) return sendJson(res, 404, { error: 'Not found.' });

    // Log moderation action
    await query(
      `INSERT INTO moderation_audit (admin_id, action, target_type, target_id, reason, metadata)
       VALUES ($1, 'testimony_remove', 'testimony', $2, $3, $4)`,
      [adminId, req.params.id, reason, JSON.stringify({})]
    );

    return res.sendStatus(204);
  } catch (err) {
    console.error('[admin:testimony-delete]', err);
    return sendJson(res, 500, { error: 'Failed to delete testimony.' });
  }
});

// Admin: get moderation queue (pending, reported, crisis-flagged testimonies)
app.get('/api/admin/testimonies/queue', isAdmin, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT t.*, 
         (SELECT COUNT(*) FROM testimony_reports WHERE testimony_id = t.id) as report_count,
         (SELECT json_agg(json_build_object('reason', reason, 'note', note, 'created_at', created_at))
          FROM testimony_reports WHERE testimony_id = t.id) as reports
       FROM testimonies t
       WHERE t.status IN ('pending', 'reported') OR t.crisis_flagged = true
       ORDER BY t.crisis_flagged DESC, t.reports_count DESC, t.created_at ASC`
    );
    return sendJson(res, 200, { queue: rows });
  } catch (err) {
    console.error('[admin:testimony-queue]', err);
    return sendJson(res, 500, { error: 'Failed to load moderation queue.' });
  }
});

// Admin: view testimony author (for crisis follow-up) - logs access
app.get('/api/admin/testimonies/:id/author', isAdmin, async (req, res) => {
  try {
    const adminId = req.user?.id;
    const { rows } = await query(
      `SELECT id, user_id, author_name FROM testimonies WHERE id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return sendJson(res, 404, { error: 'Not found.' });

    const testimony = rows[0];
    let authorInfo = { author_name: testimony.author_name, user_id: testimony.user_id };

    // If user_id exists, get user details
    if (testimony.user_id) {
      const { rows: userRows } = await query(
        `SELECT id, email, username FROM users WHERE id = $1`,
        [testimony.user_id]
      );
      if (userRows[0]) {
        authorInfo = { ...authorInfo, email: userRows[0].email, username: userRows[0].username };
      }
    }

    // Log admin access to author info (for audit)
    await query(
      `INSERT INTO moderation_audit (admin_id, action, target_type, target_id, reason, metadata)
       VALUES ($1, 'testimony_view_author', 'testimony', $2, $3, $4)`,
      [adminId, req.params.id, 'Crisis follow-up', JSON.stringify({ authorId: testimony.user_id })]
    );

    return sendJson(res, 200, { author: authorInfo });
  } catch (err) {
    console.error('[admin:testimony-author]', err);
    return sendJson(res, 500, { error: 'Failed to load author info.' });
  }
});

app.post('/api/admin/clear-all', isAdmin, async (_req, res) => {
  try {
    await query(`DELETE FROM prayer_requests`);
    await query(`DELETE FROM appointments`);
    await query(`DELETE FROM testimonies`);
    await query(`DELETE FROM clergy_posts`);
    await query(`DELETE FROM profiles WHERE role NOT IN ('admin','clergy')`);
    await query(`DELETE FROM users WHERE role NOT IN ('admin','clergy')`);
    return sendJson(res, 200, { success: true, message: 'All data cleared successfully.' });
  } catch (error) {
    console.error('Clear all error:', error);
    return sendJson(res, 500, { error: 'Failed to clear data.' });
  }
});

app.post('/api/admin/clear-prayer-requests', isAdmin, async (_req, res) => {
  try {
    await query(`DELETE FROM prayer_requests`);
    return sendJson(res, 200, { success: true, message: 'Prayer queue cleared.' });
  } catch (error) {
    console.error('Clear prayer requests error:', error);
    return sendJson(res, 500, { error: 'Failed to clear prayer requests.' });
  }
});

app.post('/api/admin/clear-appointments', isAdmin, async (_req, res) => {
  try {
    await query(`DELETE FROM appointments`);
    return sendJson(res, 200, { success: true, message: 'Appointments cleared.' });
  } catch (error) {
    console.error('Clear appointments error:', error);
    return sendJson(res, 500, { error: 'Failed to clear appointments.' });
  }
});

app.post('/api/admin/clear-testimonies', isAdmin, async (_req, res) => {
  try {
    await query(`DELETE FROM testimonies`);
    return sendJson(res, 200, { success: true, message: 'All testimonies cleared successfully.' });
  } catch (error) {
    console.error('Clear testimonies error:', error);
    return sendJson(res, 500, { error: 'Failed to clear testimonies.' });
  }
});

app.post('/api/admin/clear-posts', isAdmin, async (_req, res) => {
  try {
    await query(`DELETE FROM clergy_posts`);
    return sendJson(res, 200, { success: true, message: 'All posts cleared successfully.' });
  } catch (error) {
    console.error('Clear posts error:', error);
    return sendJson(res, 500, { error: 'Failed to clear posts.' });
  }
});

// ---- Companion (LLM) ----

app.post('/api/companion', async (req, res) => {
  if (!GROQ_API_KEY) {
    return sendJson(res, 500, {
      error: 'GROQ_API_KEY is required to run the LLM companion. Set it in the environment or .env file.',
    });
  }

  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    return sendJson(res, 400, { error: 'Missing text field.' });
  }

  const prompt = buildPrompt(text);
  let response;
  try {
    response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          {
            role: 'system',
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    console.error('Groq request failed:', error);
    return sendJson(res, 502, {
      error: 'The Groq API could not be reached. Check your network connection or Groq API key.',
      detail: error instanceof Error ? error.message : String(error),
    });
  }

  if (!response.ok) {
    const errorText = await response.text();
    return sendJson(res, response.status, {
      error: `Groq request failed: ${errorText}`,
    });
  }

  const data = await response.json();
  const messageText = data.choices?.[0]?.message?.content;
  if (!messageText) {
    return sendJson(res, 502, { error: 'Groq returned no completion content.' });
  }

  let parsed;
  try {
    parsed = parseJsonResponse(messageText);
  } catch (error) {
    console.error('[companion] parseJsonResponse failed:', error, 'raw:', messageText.slice(0, 500));
    return sendJson(res, 502, {
      error: 'Unable to parse Groq response as JSON.',
      raw: messageText,
    });
  }

  // Run crisis detection on user input
  const crisis = detectCrisis(text);
  if (crisis.isCrisis) {
    const { rows: resources } = await query(
      `SELECT name, type, contact, hours, languages, description, description_sw
       FROM crisis_resources
       WHERE region = 'KE' OR region = 'XX'
       ORDER BY region DESC, sort_order, name`
    );
    return sendJson(res, 200, {
      ...parsed,
      isCrisis: true,
      crisisMessage: 'I hear how much pain you\'re in, and I want to pause everything else to say: you matter, and you deserve real, immediate support from a person — more than I can give you here. Please reach out right now to a crisis line. They are free, confidential, and there for exactly this moment. You don\'t have to be alone in this.',
      crisisResources: resources,
    });
  }

  return sendJson(res, 200, parsed);
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

function configureServer(server: http.Server) {
  server.keepAliveTimeout = Math.max(1000, Number(process.env.KEEP_ALIVE_TIMEOUT_MS || 65000));
  server.headersTimeout = server.keepAliveTimeout + 1000;
  server.requestTimeout = Math.max(0, Number(process.env.REQUEST_TIMEOUT_MS || 30000));
  server.maxRequestsPerSocket = Math.max(0, Number(process.env.MAX_REQUESTS_PER_SOCKET || 0));
  return server;
}

async function bootstrap() {
  await loadDotEnv();
  GROQ_API_KEY = process.env.GROQ_API_KEY;
  GROQ_API_BASE = process.env.GROQ_API_BASE || 'https://api.groq.com/openai/v1';
  GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
  ALLOWED_ORIGIN = process.env.DEV_ORIGIN || 'http://localhost:5173';

  console.log('[server] DATABASE_URL:', process.env.DATABASE_URL ? 'SET' : 'NOT SET');
  console.log('[server] ADMIN_EMAIL_SHIELD:', process.env.ADMIN_EMAIL_SHIELD ? 'SET' : 'NOT SET');
  console.log('[server] GROQ_API_KEY:', process.env.GROQ_API_KEY ? 'SET' : 'NOT SET');
  console.log('[server] GROQ_MODEL:', GROQ_MODEL);

  const hasDist = await access(DIST_DIR).then(() => true).catch(() => false);
  if (!hasDist) {
    console.warn('[server] DIST_DIR not found:', DIST_DIR, '- static file serving disabled');
    return;
  }

  // Bible static files with aggressive caching (must be before SPA fallback)
  const BIBLE_DIR = path.join(DIST_DIR, 'bible');
  const hasBible = await access(BIBLE_DIR).then(() => true).catch(() => false);
  if (hasBible) {
    app.use('/bible', express.static(BIBLE_DIR, {
      maxAge: '31536000',
      immutable: true,
      etag: true,
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }));
    // Return 404 for /bible/* paths that don't match static files (not SPA fallback)
    app.use('/bible', (_req, res) => {
      res.status(404).json({ error: 'Scripture passage not found' });
    });
    console.log('[server] Bible static files served from:', BIBLE_DIR);
  } else {
    console.warn('[server] Bible directory not found:', BIBLE_DIR, '- /bible/* requests will return 404');
    app.use('/bible', (_req, res) => {
      res.status(404).json({ error: 'Scripture passage not found' });
    });
  }

  app.use(express.static(DIST_DIR, {
    maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0,
    etag: true,
  }));
  app.use((_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: cluster } = await import('cluster');
  const { availableParallelism } = await import('os');
  const wantCluster = process.env.CLUSTER === 'true' || Number(process.env.WEB_CONCURRENCY || 0) > 1;
  const workers = Math.max(1, Number(process.env.WEB_CONCURRENCY || 0) || (wantCluster ? availableParallelism() : 1));

  if (cluster.isPrimary && workers > 1) {
    console.log(`[server] starting ${workers} workers`);
    for (let i = 0; i < workers; i++) cluster.fork();
    cluster.on('exit', (worker, code, signal) => {
      console.error(`[server] worker ${worker.process.pid} exited (${signal || code}), restarting`);
      cluster.fork();
    });
  } else {
    await bootstrap();
    const server = configureServer(http.createServer(app));
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${PORT} (pid ${process.pid})`);
    });
  }
}

export default app;

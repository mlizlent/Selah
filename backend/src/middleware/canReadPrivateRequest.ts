import type { Request, Response, NextFunction } from 'express';
import { getUserFromRequest, isUserAdmin } from '../server/auth';

export async function canReadPrivateRequests(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication token missing or invalid.' });
    }
    if (!isUserAdmin(user)) {
      return res.status(403).json({ error: 'Access denied. Insufficient administrative privileges.' });
    }
    if (!user.can_read_private_requests) {
      return res.status(403).json({ error: 'Access denied. This account cannot read private clergy requests.' });
    }
    req.user = { id: user.id, email: user.email, role: user.role };
    return next();
  } catch {
    return res.status(500).json({ error: 'Internal security authentication failure.' });
  }
}

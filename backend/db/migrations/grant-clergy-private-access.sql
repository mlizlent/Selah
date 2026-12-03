-- One-time grant of the can_read_private_requests permission.
--
-- The clergy is the admin account (ADMIN_EMAIL_SHIELD). Run once after
-- migration 005 to give the clergy (and any designated backup reader) access
-- to private clergy requests:
--
--   psql "$DATABASE_URL" -v clergy_email='admin@example.com' -f backend/db/migrations/grant-clergy-private-access.sql
--
-- With no variable set, defaults to the admin shield account email below.

\set clergy_email 'admin@example.com'

UPDATE users
SET can_read_private_requests = true
WHERE lower(email) = lower(:'clergy_email');

SELECT id, email, username, role, can_read_private_requests
FROM users
WHERE can_read_private_requests = true;

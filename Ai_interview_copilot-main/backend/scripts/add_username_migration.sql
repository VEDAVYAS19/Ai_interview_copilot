-- Safe migration to add `username` to users, backfill unique usernames,
-- make username NOT NULL and UNIQUE, and allow nullable password for OAuth users.

BEGIN;

-- 1) Add column if it doesn't exist
ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR;

-- 2) Backfill usernames: use local-part of email, append numbers if needed
DO $$
DECLARE
    r RECORD;
    base TEXT;
    candidate TEXT;
    i INT;
BEGIN
    FOR r IN SELECT id, email FROM users ORDER BY id LOOP
        IF r.email IS NULL THEN
            candidate := 'user' || r.id;
        ELSE
            base := split_part(lower(r.email), '@', 1);
            -- sanitize: replace spaces with underscores
            base := regexp_replace(base, '[^a-z0-9_\-]', '_', 'g');
            candidate := base;
        END IF;

        i := 1;
        WHILE EXISTS (SELECT 1 FROM users u WHERE u.username = candidate) LOOP
            i := i + 1;
            candidate := base || i::text;
        END LOOP;

        UPDATE users SET username = candidate WHERE id = r.id;
    END LOOP;
END$$;

-- 3) Make username NOT NULL
ALTER TABLE users ALTER COLUMN username SET NOT NULL;

-- 4) Create unique index on username
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE c.relname = 'uq_users_username'
    ) THEN
        CREATE UNIQUE INDEX uq_users_username ON users(username);
    END IF;
END$$;

-- 5) Allow password to be nullable (for OAuth-created users)
ALTER TABLE users ALTER COLUMN password DROP NOT NULL;

COMMIT;

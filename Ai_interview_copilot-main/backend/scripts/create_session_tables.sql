DO $$
BEGIN
    CREATE TYPE session_type AS ENUM ('live', 'mock');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    CREATE TYPE message_role AS ENUM ('user', 'ai');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    type session_type NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    role message_role NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mock_interviews (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    user_answer TEXT NULL,
    ai_feedback TEXT NULL,
    score DOUBLE PRECISION NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_sessions_user_type_ended_at
    ON sessions (user_id, type, ended_at);

CREATE INDEX IF NOT EXISTS ix_messages_session_created_at
    ON messages (session_id, created_at);

CREATE INDEX IF NOT EXISTS ix_mock_interviews_session_created_at
    ON mock_interviews (session_id, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS uq_sessions_one_active_per_user_type
    ON sessions (user_id, type)
    WHERE ended_at IS NULL;

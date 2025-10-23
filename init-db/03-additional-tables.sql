-- Additional tables and configurations
-- This script creates utility tables and configurations

\c appdb;

BEGIN;

-- Create a sessions table for potential session management
CREATE TABLE "sessions" (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id INTEGER REFERENCES "user"(id) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for sessions
CREATE INDEX idx_sessions_user_id ON "sessions" (user_id);
CREATE INDEX idx_sessions_token ON "sessions" (token);
CREATE INDEX idx_sessions_expires_at ON "sessions" (expires_at);

-- Create a logs table for application logging
CREATE TABLE "logs" (
    id SERIAL PRIMARY KEY,
    level VARCHAR(10) NOT NULL CHECK (level IN ('ERROR', 'WARN', 'INFO', 'DEBUG')),
    message TEXT NOT NULL,
    context JSONB,
    user_id INTEGER REFERENCES "user"(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for logs
CREATE INDEX idx_logs_level ON "logs" (level);
CREATE INDEX idx_logs_created_at ON "logs" (created_at);
CREATE INDEX idx_logs_user_id ON "logs" (user_id);

-- Create updated_at triggers for new tables
CREATE TRIGGER update_sessions_updated_at 
    BEFORE UPDATE ON "sessions" 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create a function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM "sessions" WHERE expires_at < CURRENT_TIMESTAMP;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

COMMIT;

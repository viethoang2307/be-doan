-- Sample data for testing
-- This script inserts test data into the database

\c appdb;

BEGIN;

-- Insert sample users
INSERT INTO "user" (name, firstname, lastname, age, email) VALUES 
    ('John Doe', 'John', 'Doe', 28, 'john.doe@example.com'),
    ('Jane Smith', 'Jane', 'Smith', 34, 'jane.smith@example.com'),
    ('Bob Johnson', 'Bob', 'Johnson', 45, 'bob.johnson@example.com'),
    ('Alice Brown', 'Alice', 'Brown', 29, 'alice.brown@example.com'),
    ('Michael Wilson', 'Michael', 'Wilson', 31, 'michael.wilson@example.com'),
    ('Sarah Davis', 'Sarah', 'Davis', 26, 'sarah.davis@example.com')
ON CONFLICT (email) DO NOTHING;

-- Display inserted data
SELECT id, name, firstname, lastname, age, email, created_at FROM "user";

COMMIT;

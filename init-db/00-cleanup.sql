-- Cleanup script to handle existing data issues
-- This script runs before the main initialization

\c appdb;

BEGIN;

-- Function to safely clean up existing data
DO $$
BEGIN
    -- Check if user table exists and has problematic data
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'user') THEN

        -- Update any existing null name values with a default value
        UPDATE "user" SET name = 'Unknown User' WHERE name IS NULL OR name = '';

        -- Update any existing null firstname values with a default value
        UPDATE "user" SET firstname = 'Unknown' WHERE firstname IS NULL OR firstname = '';

        -- Update any existing null lastname values with a default value
        UPDATE "user" SET lastname = 'User' WHERE lastname IS NULL OR lastname = '';

        -- Update any existing null or invalid age values with a default value
        UPDATE "user" SET age = 25 WHERE age IS NULL OR age < 0 OR age > 150;

        -- Update any existing null email values or fix duplicates
        UPDATE "user" SET email = CONCAT('user', id, '@example.com') 
        WHERE email IS NULL OR email = '' OR email NOT LIKE '%@%';

        -- Remove duplicate emails by keeping only the first occurrence
        DELETE FROM "user" a USING "user" b 
        WHERE a.id > b.id AND a.email = b.email;

        RAISE NOTICE 'Cleaned up existing user data with new columns';
    END IF;

    -- Clean up any other problematic tables
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'sessions') THEN
        DELETE FROM "sessions" WHERE user_id NOT IN (SELECT id FROM "user");
        RAISE NOTICE 'Cleaned up orphaned sessions';
    END IF;

END $$;

COMMIT;

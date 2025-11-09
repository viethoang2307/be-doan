-- Database initialization script
-- This script will be automatically executed when PostgreSQL container starts

-- Set client encoding to UTF-8
SET client_encoding = 'UTF8';

-- Connect to the database
\c appdb;

-- Ensure database encoding is UTF-8
SET client_encoding = 'UTF8';

BEGIN;

-- Enable UUID extension for potential future use
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing user table if it exists to start fresh
DROP TABLE IF EXISTS "user" CASCADE;

-- Create User table based on TypeORM entity
CREATE TABLE "user" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    firstname VARCHAR(255) NOT NULL,
    lastname VARCHAR(255) NOT NULL,
    age INTEGER NOT NULL CHECK (age >= 0 AND age <= 150),
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_user_email ON "user" (email);
CREATE INDEX idx_user_name ON "user" (name);
CREATE INDEX idx_user_firstname ON "user" (firstname);
CREATE INDEX idx_user_lastname ON "user" (lastname);
CREATE INDEX idx_user_age ON "user" (age);

-- Create a trigger to automatically update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_updated_at 
    BEFORE UPDATE ON "user" 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

COMMIT;

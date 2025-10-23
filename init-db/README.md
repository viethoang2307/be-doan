# Database Initialization Scripts

This directory contains SQL scripts that are automatically executed when the PostgreSQL container starts for the first time.

## Script Execution Order

The scripts are executed in alphabetical order:

1. **00-cleanup.sql** - Utility script to drop the database objects when you need a fresh start (optional)
2. **01-init-database.sql** - Creates the main database schema including the User table
3. **02-sample-data.sql** - Inserts sample/test data
4. **03-additional-tables.sql** - Creates utility tables (sessions, logs)
5. **04-challenges.sql** - Creates the challenge catalog and leaderboard seed data

## Tables Created

### User Table
- `id` - Primary key (auto-increment)
- `name` - User's full name
- `email` - User's email (unique)
- `created_at` - Timestamp of creation
- `updated_at` - Timestamp of last update

### Sessions Table (Utility)
- For session management if needed
- Links to user via foreign key

### Logs Table (Utility)
- For application logging
- Supports different log levels
- Optional user context

### Challenge Table
- Stores public challenge metadata (title, organizer, media, tags, status)
- Uses explicit string identifiers that match the frontend routing slugs
- Includes bookkeeping columns such as `participants_count`, `start_date`, `end_date`, and `is_featured`

### Challenge Leaderboard Table
- Keeps the top leaderboard entries (rank, display name, avatar) per challenge
- Cascades deletes when a challenge is removed
- Enforces a unique rank per challenge

## Features

- **Automatic timestamps** - `created_at` and `updated_at` are managed automatically
- **Indexes** - Performance indexes on frequently queried columns
- **UUID extension** - Enabled for future use
- **Cleanup functions** - Utility functions for maintenance

## Usage

These scripts run automatically when you start the Docker Compose stack for the first time. The database will be fully initialized and ready for your TypeORM application.

## TypeORM Synchronization

Your TypeORM configuration intentionally keeps `synchronize: false`, so schema management happens through these SQL scripts and explicit migrations. Running the init scripts gives the application a consistent baseline schema that matches the TypeORM entities.

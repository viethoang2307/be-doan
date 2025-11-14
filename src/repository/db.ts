// db.ts
import { AppDataSource } from '@/repository/data-source'
import { seedChallenges } from '@/seeds/challenges.seed'

export const connectDB = async () => {
  try {
    await AppDataSource.initialize()
    // Set client encoding to UTF-8 after connection
    await AppDataSource.query("SET client_encoding TO 'UTF8'")
    await ensureChallengeSchema()
    await seedChallenges()
    console.log('✅ Postgres SQL connected!')
  } catch (error) {
    console.error('❌ Postgres SQL connection error:', error)
    process.exit(1)
  }
}

const ensureChallengeSchema = async () => {
  const statements = [
    `DO $$
    BEGIN
      CREATE TYPE challenge_status AS ENUM ('ongoing', 'upcoming', 'ended');
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END
    $$`,
    `CREATE TABLE IF NOT EXISTS challenge (
      id VARCHAR(120) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      organizer VARCHAR(255) NOT NULL,
      phase VARCHAR(255),
      problem_type VARCHAR(50),
      banner_image TEXT,
      logo TEXT,
      tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
      participants_count INTEGER NOT NULL DEFAULT 0 CHECK (participants_count >= 0),
      start_date DATE,
      end_date DATE,
      status challenge_status NOT NULL,
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      overview_content JSONB,
      data_resources JSONB,
      rules_content JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_leaderboard (
      id SERIAL PRIMARY KEY,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      display_name VARCHAR(255) NOT NULL,
      avatar_url TEXT,
      score TEXT,
      entries INTEGER NOT NULL DEFAULT 0 CHECK (entries >= 0),
      rank SMALLINT NOT NULL CHECK (rank > 0),
      last_submission TEXT,
      joined TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_overview (
      challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
      tagline TEXT NOT NULL,
      summary TEXT NOT NULL,
      overview_paragraphs TEXT NOT NULL DEFAULT '',
      description_paragraphs TEXT NOT NULL DEFAULT '',
      evaluation_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
      awards JSONB NOT NULL DEFAULT '[]'::jsonb,
      host TEXT,
      prize_pool TEXT,
      start_date TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_data (
      challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
      dataset_description TEXT,
      data_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
      data_explorer_files JSONB NOT NULL DEFAULT '[]'::jsonb,
      summary JSONB NOT NULL DEFAULT '[]'::jsonb,
      metadata JSONB NOT NULL DEFAULT '[]'::jsonb,
      download_command TEXT,
      banner JSONB,
      actions JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_model (
      challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
      description TEXT,
      search_placeholder TEXT,
      primary_buttons JSONB,
      tabs JSONB NOT NULL DEFAULT '[]'::jsonb,
      actions JSONB NOT NULL DEFAULT '[]'::jsonb,
      modal_title TEXT,
      modal_description TEXT,
      models JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_discussion_topic (
      id VARCHAR(120) PRIMARY KEY,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      author JSONB NOT NULL,
      meta TEXT NOT NULL,
      comment_count INTEGER NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
      votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0),
      pinned BOOLEAN NOT NULL DEFAULT FALSE,
      posted_ago TEXT,
      body JSONB NOT NULL DEFAULT '[]'::jsonb,
      reactions JSONB NOT NULL DEFAULT '[]'::jsonb,
      comments JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_discussion_comment (
      id SERIAL PRIMARY KEY,
      topic_id VARCHAR(120) NOT NULL REFERENCES challenge_discussion_topic(id) ON DELETE CASCADE,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      parent_comment_id INTEGER REFERENCES challenge_discussion_comment(id) ON DELETE CASCADE,
      author JSONB NOT NULL,
      content TEXT NOT NULL,
      likes INTEGER NOT NULL DEFAULT 0 CHECK (likes >= 0),
      posted_ago TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_discussion_comment_topic ON challenge_discussion_comment (topic_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_discussion_comment_parent ON challenge_discussion_comment (parent_comment_id)`,
    `CREATE TABLE IF NOT EXISTS challenge_rules (
      challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
      description TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_submission (
      id SERIAL PRIMARY KEY,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      submission_id VARCHAR(120) NOT NULL UNIQUE,
      title TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('success', 'error')),
      score TEXT,
      description TEXT,
      submitted_at TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_evaluation_criterion (
      id SERIAL PRIMARY KEY,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      weight VARCHAR(50),
      max_score DECIMAL(10, 2) NOT NULL DEFAULT 100,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_evaluation_criterion_challenge ON challenge_evaluation_criterion (challenge_id)`,
    `CREATE TABLE IF NOT EXISTS challenge_data_file (
      id SERIAL PRIMARY KEY,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      file_name VARCHAR(255) NOT NULL,
      file_path TEXT NOT NULL,
      description TEXT,
      file_size BIGINT,
      file_type VARCHAR(100),
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_data_file_challenge ON challenge_data_file (challenge_id)`,
    `CREATE TABLE IF NOT EXISTS challenge_participant (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      withdrawn_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_participant_user_challenge ON challenge_participant (user_id, challenge_id)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_challenge_participant_unique ON challenge_participant (user_id, challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_participant_challenge ON challenge_participant (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_participant_user ON challenge_participant (user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_status ON challenge (status)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_end_date ON challenge (end_date)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_is_featured ON challenge (is_featured) WHERE is_featured = TRUE`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_challenge_leaderboard_rank ON challenge_leaderboard (challenge_id, rank)`,
    `ALTER TABLE IF EXISTS challenge_leaderboard ADD COLUMN IF NOT EXISTS score TEXT`,
    `ALTER TABLE IF EXISTS challenge_leaderboard ADD COLUMN IF NOT EXISTS entries INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE IF EXISTS challenge_leaderboard ADD COLUMN IF NOT EXISTS last_submission TEXT`,
    `ALTER TABLE IF EXISTS challenge_leaderboard ADD COLUMN IF NOT EXISTS joined TEXT`,
    `ALTER TABLE IF EXISTS challenge_leaderboard DROP CONSTRAINT IF EXISTS challenge_leaderboard_rank_check`,
    `ALTER TABLE IF EXISTS challenge_leaderboard ADD CONSTRAINT challenge_leaderboard_rank_check CHECK (rank > 0)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_overview_challenge ON challenge_overview (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_data_challenge ON challenge_data (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_model_challenge ON challenge_model (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_submission_challenge ON challenge_submission (challenge_id)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_challenge_submission_submission_id ON challenge_submission (submission_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_discussion_challenge ON challenge_discussion_topic (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_rules_challenge ON challenge_rules (challenge_id)`,
    `ALTER TABLE IF EXISTS challenge ADD COLUMN IF NOT EXISTS overview_content JSONB`,
    `ALTER TABLE IF EXISTS challenge ADD COLUMN IF NOT EXISTS data_resources JSONB`,
    `ALTER TABLE IF EXISTS challenge ADD COLUMN IF NOT EXISTS rules_content JSONB`,
    `ALTER TABLE IF EXISTS challenge ADD COLUMN IF NOT EXISTS created_by INTEGER`,
    `DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_created_by_fkey'
      ) THEN
        -- Foreign key already exists, do nothing
        NULL;
      ELSE
        -- Add foreign key constraint if column exists and users table exists
        IF EXISTS (
          SELECT 1 
          FROM information_schema.columns 
          WHERE table_name = 'challenge' 
          AND column_name = 'created_by'
        ) AND EXISTS (
          SELECT 1 
          FROM information_schema.tables 
          WHERE table_name = 'users'
        ) THEN
          ALTER TABLE challenge 
          ADD CONSTRAINT challenge_created_by_fkey 
          FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
        END IF;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_overview' 
        AND column_name = 'merger_date'
      ) THEN
        ALTER TABLE challenge_overview DROP COLUMN merger_date;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_overview' 
        AND column_name = 'close_date'
      ) THEN
        ALTER TABLE challenge_overview DROP COLUMN close_date;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      -- Rename old table to new table name with challenge_ prefix
      -- Only rename if old table exists AND new table doesn't exist
      IF EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_name = 'evaluation_criterion'
      ) AND NOT EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_name = 'challenge_evaluation_criterion'
      ) THEN
        -- Drop old index if it exists
        DROP INDEX IF EXISTS idx_evaluation_criterion_challenge;
        -- Rename the table
        ALTER TABLE evaluation_criterion RENAME TO challenge_evaluation_criterion;
        -- Create new index with updated name
        CREATE INDEX IF NOT EXISTS idx_challenge_evaluation_criterion_challenge 
        ON challenge_evaluation_criterion (challenge_id);
      END IF;
    END $$`,
    `DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_overview' 
        AND column_name = 'verification'
      ) THEN
        ALTER TABLE challenge_overview DROP COLUMN verification;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_data' 
        AND column_name = 'download_command'
      ) THEN
        ALTER TABLE challenge_data DROP COLUMN download_command;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge' 
        AND column_name = 'participants_count'
      ) THEN
        ALTER TABLE challenge DROP COLUMN participants_count;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge' 
        AND column_name = 'problem_type'
      ) THEN
        ALTER TABLE challenge ADD COLUMN problem_type VARCHAR(50);
      END IF;
    END $$`,
    `DO $$
    BEGIN
      -- Add missing columns to challenge_data table
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_data' 
        AND column_name = 'data_explorer_files'
      ) THEN
        ALTER TABLE challenge_data ADD COLUMN data_explorer_files JSONB NOT NULL DEFAULT '[]'::jsonb;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_data' 
        AND column_name = 'training_files'
      ) THEN
        ALTER TABLE challenge_data ADD COLUMN training_files JSONB NOT NULL DEFAULT '[]'::jsonb;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_data' 
        AND column_name = 'test_files'
      ) THEN
        ALTER TABLE challenge_data ADD COLUMN test_files JSONB;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_data' 
        AND column_name = 'example_submission_files'
      ) THEN
        ALTER TABLE challenge_data ADD COLUMN example_submission_files JSONB;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_data' 
        AND column_name = 'expected_output_files'
      ) THEN
        ALTER TABLE challenge_data ADD COLUMN expected_output_files JSONB;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      -- Ensure challenge_rules has description column
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_rules' 
        AND column_name = 'description'
      ) THEN
        ALTER TABLE challenge_rules ADD COLUMN description TEXT;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      -- Ensure challenge_submission has file_paths column
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'challenge_submission' 
        AND column_name = 'file_paths'
      ) THEN
        ALTER TABLE challenge_submission ADD COLUMN file_paths TEXT;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      -- Fix challenge_overview foreign key constraint
      IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_overview_challenge_id_fkey'
        AND table_name = 'challenge_overview'
      ) THEN
        ALTER TABLE challenge_overview DROP CONSTRAINT IF EXISTS challenge_overview_challenge_id_fkey;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_overview_challenge_id_fkey'
        AND table_name = 'challenge_overview'
      ) THEN
        ALTER TABLE challenge_overview 
        ADD CONSTRAINT challenge_overview_challenge_id_fkey 
        FOREIGN KEY (challenge_id) REFERENCES challenge(id) ON DELETE CASCADE;
      END IF;
      
      -- Fix challenge_data foreign key constraint
      IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_data_challenge_id_fkey'
        AND table_name = 'challenge_data'
      ) THEN
        ALTER TABLE challenge_data DROP CONSTRAINT IF EXISTS challenge_data_challenge_id_fkey;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_data_challenge_id_fkey'
        AND table_name = 'challenge_data'
      ) THEN
        ALTER TABLE challenge_data 
        ADD CONSTRAINT challenge_data_challenge_id_fkey 
        FOREIGN KEY (challenge_id) REFERENCES challenge(id) ON DELETE CASCADE;
      END IF;
      
      -- Fix challenge_rules foreign key constraint
      IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_rules_challenge_id_fkey'
        AND table_name = 'challenge_rules'
      ) THEN
        ALTER TABLE challenge_rules DROP CONSTRAINT IF EXISTS challenge_rules_challenge_id_fkey;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_rules_challenge_id_fkey'
        AND table_name = 'challenge_rules'
      ) THEN
        ALTER TABLE challenge_rules 
        ADD CONSTRAINT challenge_rules_challenge_id_fkey 
        FOREIGN KEY (challenge_id) REFERENCES challenge(id) ON DELETE CASCADE;
      END IF;
      
      -- Fix challenge_model foreign key constraint
      IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name LIKE 'challenge_model%challenge_id%'
        AND table_name = 'challenge_model'
      ) THEN
        ALTER TABLE challenge_model DROP CONSTRAINT IF EXISTS challenge_model_challenge_id_fkey;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_model_challenge_id_fkey'
        AND table_name = 'challenge_model'
      ) THEN
        ALTER TABLE challenge_model 
        ADD CONSTRAINT challenge_model_challenge_id_fkey 
        FOREIGN KEY (challenge_id) REFERENCES challenge(id) ON DELETE CASCADE;
      END IF;
      
      -- Fix challenge_code foreign key constraint
      IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name LIKE 'challenge_code%challenge_id%'
        AND table_name = 'challenge_code'
      ) THEN
        ALTER TABLE challenge_code DROP CONSTRAINT IF EXISTS challenge_code_challenge_id_fkey;
      END IF;
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'challenge_code_challenge_id_fkey'
        AND table_name = 'challenge_code'
      ) THEN
        ALTER TABLE challenge_code 
        ADD CONSTRAINT challenge_code_challenge_id_fkey 
        FOREIGN KEY (challenge_id) REFERENCES challenge(id) ON DELETE CASCADE;
      END IF;
    END $$`,
    `DO $$
    BEGIN
      -- Migrate overview_paragraphs and description_paragraphs from JSONB arrays to TEXT strings
      IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'challenge_overview'
        AND column_name = 'overview_paragraphs'
        AND data_type = 'jsonb'
      ) THEN
        -- Convert arrays to strings by joining with newlines
        UPDATE challenge_overview
        SET overview_paragraphs = CASE
          WHEN jsonb_typeof(overview_paragraphs) = 'array'
          THEN array_to_string(ARRAY(
            SELECT jsonb_array_elements_text(overview_paragraphs)
          ), E'\n\n')
          ELSE overview_paragraphs::text
        END;

        -- Change column type from JSONB to TEXT
        ALTER TABLE challenge_overview
        ALTER COLUMN overview_paragraphs TYPE TEXT;

        -- Set default for new column
        ALTER TABLE challenge_overview
        ALTER COLUMN overview_paragraphs SET DEFAULT '';
      END IF;

      IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'challenge_overview'
        AND column_name = 'description_paragraphs'
        AND data_type = 'jsonb'
      ) THEN
        -- Convert arrays to strings by joining with newlines
        UPDATE challenge_overview
        SET description_paragraphs = CASE
          WHEN jsonb_typeof(description_paragraphs) = 'array'
          THEN array_to_string(ARRAY(
            SELECT jsonb_array_elements_text(description_paragraphs)
          ), E'\n\n')
          ELSE description_paragraphs::text
        END;

        -- Change column type from JSONB to TEXT
        ALTER TABLE challenge_overview
        ALTER COLUMN description_paragraphs TYPE TEXT;

        -- Set default for new column
        ALTER TABLE challenge_overview
        ALTER COLUMN description_paragraphs SET DEFAULT '';
      END IF;
    END $$`
  ]

  for (const statement of statements) {
    await AppDataSource.query(statement)
  }

  // Clean up orphaned data after tables are created (before TypeORM synchronize creates foreign keys)
  const cleanupStatements = [
    // Remove orphaned challenge_overview rows
    `DELETE FROM challenge_overview 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`,
    // Remove orphaned challenge_data rows
    `DELETE FROM challenge_data 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`,
    // Remove orphaned challenge_model rows
    `DELETE FROM challenge_model 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`,
    // Remove orphaned challenge_code rows
    `DELETE FROM challenge_code 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`,
    // Remove orphaned challenge_rules rows
    `DELETE FROM challenge_rules 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`,
    // Remove orphaned challenge_leaderboard rows
    `DELETE FROM challenge_leaderboard 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`,
    // Remove orphaned challenge_discussion_topic rows
    `DELETE FROM challenge_discussion_topic 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`,
    // Remove orphaned challenge_submission rows
    `DELETE FROM challenge_submission 
     WHERE challenge_id NOT IN (SELECT id FROM challenge)`
  ]

  // Execute cleanup statements (ignore errors if tables don't exist yet)
  for (const statement of cleanupStatements) {
    try {
      await AppDataSource.query(statement)
    } catch (error: any) {
      // Ignore errors - tables might not exist yet or might be empty
      if (error?.code !== '42P01') { // Only log if it's not a "table doesn't exist" error
        console.log('Cleanup warning:', error.message)
      }
    }
  }
}

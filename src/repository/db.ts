// db.ts
import { AppDataSource } from '@/repository/data-source'
import { seedChallenges } from '@/seeds/challenges.seed'

export const connectDB = async () => {
  try {
    await AppDataSource.initialize()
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
      banner_image TEXT,
      logo TEXT,
      tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
      participants_count INTEGER NOT NULL DEFAULT 0 CHECK (participants_count >= 0),
      start_date DATE,
      end_date DATE,
      status challenge_status NOT NULL,
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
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
      rank SMALLINT NOT NULL CHECK (rank BETWEEN 1 AND 3),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_overview (
      challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
      tagline TEXT NOT NULL,
      summary TEXT NOT NULL,
      overview_paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
      description_paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
      evaluation_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
      timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
      code_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
      awards JSONB NOT NULL DEFAULT '[]'::jsonb,
      metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
      verification JSONB,
      host TEXT,
      prize_pool TEXT,
      start_date TEXT,
      close_date TEXT,
      merger_date TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS challenge_data (
      challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
      dataset_description TEXT,
      dataset_files JSONB NOT NULL DEFAULT '[]'::jsonb,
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
    `CREATE TABLE IF NOT EXISTS challenge_code (
      challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
      description TEXT,
      tabs JSONB NOT NULL DEFAULT '[]'::jsonb,
      actions JSONB NOT NULL DEFAULT '[]'::jsonb,
      primary_buttons JSONB,
      modal_title TEXT,
      modal_description TEXT,
      search_placeholder TEXT,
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
    `CREATE TABLE IF NOT EXISTS challenge_notebook (
      id VARCHAR(120) PRIMARY KEY,
      challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
      detail JSONB NOT NULL,
      input_summary JSONB,
      input_files JSONB,
      input_datasets JSONB,
      input_preview TEXT,
      output_data JSONB,
      logs_data JSONB,
      comments_data JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_status ON challenge (status)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_end_date ON challenge (end_date)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_is_featured ON challenge (is_featured) WHERE is_featured = TRUE`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_challenge_leaderboard_rank ON challenge_leaderboard (challenge_id, rank)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_overview_challenge ON challenge_overview (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_data_challenge ON challenge_data (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_code_challenge ON challenge_code (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_model_challenge ON challenge_model (challenge_id)`,
    `CREATE INDEX IF NOT EXISTS idx_challenge_notebook_challenge ON challenge_notebook (challenge_id)`,
    `ALTER TABLE IF EXISTS challenge ADD COLUMN IF NOT EXISTS overview_content JSONB`,
    `ALTER TABLE IF EXISTS challenge ADD COLUMN IF NOT EXISTS data_resources JSONB`,
    `ALTER TABLE IF EXISTS challenge ADD COLUMN IF NOT EXISTS rules_content JSONB`
  ]

  for (const statement of statements) {
    await AppDataSource.query(statement)
  }
}

-- Migración inicial automática para Netlify Database (PostgreSQL)

CREATE TABLE IF NOT EXISTS kawaii_users (
  user_id VARCHAR(64) PRIMARY KEY,
  pin_code VARCHAR(128) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS planner_days (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES kawaii_users(user_id) ON DELETE CASCADE,
  date_key VARCHAR(10) NOT NULL,
  diary_text TEXT DEFAULT '',
  water_glasses INT DEFAULT 0,
  meals_logged JSONB DEFAULT '[]'::jsonb,
  tasks JSONB DEFAULT '[]'::jsonb,
  floating_stickers JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, date_key)
);

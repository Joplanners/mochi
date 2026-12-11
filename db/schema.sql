-- Esquema PostgreSQL para Netlify Database (Mochi Kawaii AI Planner)

CREATE TABLE IF NOT EXISTS kawaii_users (
  user_id VARCHAR(64) PRIMARY KEY, -- Único (normalizado a minúsculas, impide duplicados como 2 'jackie')
  pin_code VARCHAR(128) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS planner_days (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES kawaii_users(user_id) ON DELETE CASCADE,
  date_key VARCHAR(10) NOT NULL, -- Formato 'YYYY-MM-DD'
  diary_text TEXT DEFAULT '',
  water_glasses INT DEFAULT 0,
  meals_logged JSONB DEFAULT '[]'::jsonb,
  tasks JSONB DEFAULT '[]'::jsonb,
  floating_stickers JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, date_key)
);

-- Perfil Demo precargado para pruebas rápidas (ID: mochi-demo / PIN: 1234)
INSERT INTO kawaii_users (user_id, pin_code, display_name)
VALUES ('mochi-demo', '1234', 'Mochi Interactive Demo')
ON CONFLICT (user_id) DO NOTHING;

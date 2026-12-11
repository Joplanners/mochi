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

-- Perfil Demo precargado (solo lectura remota en planner-db.ts para protegerlo durante la evaluación)
INSERT INTO kawaii_users (user_id, pin_code, display_name)
VALUES ('mochi-demo', '1234', 'Mochi Interactive Demo')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO planner_days (user_id, date_key, diary_text, water_glasses, meals_logged, tasks, floating_stickers)
VALUES
  (
    'mochi-demo',
    '2026-12-15',
    'Testing Mochi Kawaii Planner! Smart Stickers + Lo-Fi music make planning so cozy.',
    0,
    '["breakfast"]'::jsonb,
    '[
      {"id":"demo-task-1","text":"Ship Netlify Hackathon final build","dueTime":"14:00","completed":false,"stickerId":"stk-fire","stickerCategory":"urgent"},
      {"id":"demo-task-2","text":"Product demo walkthrough with team","dueTime":"16:30","completed":false,"stickerId":"stk-star","stickerCategory":"appointment"},
      {"id":"demo-task-3","text":"Pick a new Lo-Fi playlist for tomorrow","completed":false,"stickerId":"stk-matcha","stickerCategory":"chill"}
    ]'::jsonb,
    '[{"instanceId":"demo-flt-1","stickerId":"stk-paw","category":"celebrate","x":310,"y":18,"rotation":-6}]'::jsonb
  ),
  (
    'mochi-demo',
    '2026-12-25',
    'Merry Christmas! Trying to sneak in one tiny task to see Mochi react.',
    6,
    '["breakfast","lunch"]'::jsonb,
    '[
      {"id":"demo-xmas-1","text":"Review Q1 roadmap notes","dueTime":"11:00","completed":false,"stickerId":"stk-fire","stickerCategory":"urgent"}
    ]'::jsonb,
    '[{"instanceId":"demo-flt-2","stickerId":"stk-star","category":"appointment","x":290,"y":24,"rotation":8}]'::jsonb
  )
ON CONFLICT (user_id, date_key) DO NOTHING;

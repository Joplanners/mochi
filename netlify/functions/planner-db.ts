import { Handler } from '@netlify/functions';
import { neon } from '@neondatabase/serverless';
import crypto from 'crypto';

const hashPin = (pin: string) =>
  crypto.createHash('sha256').update(`mochi_pin_v1:${pin.trim()}`).digest('hex');

const isValidUserId = (id: string) => /^[a-z0-9_-]{3,32}$/.test(id);

const DEMO_SEED_DAYS = [
  {
    dateKey: '2026-12-15',
    diaryText: 'Testing Mochi Kawaii Planner! Smart Stickers + Lo-Fi music make planning so cozy.',
    waterGlasses: 0,
    mealsLogged: ['Breakfast 🥞'],
    tasks: [
      {
        id: 'demo-task-1',
        text: 'Ship Netlify Hackathon final build',
        dueTime: '14:00',
        completed: false,
        stickerId: 'stk-fire',
        stickerCategory: 'urgent',
      },
      {
        id: 'demo-task-2',
        text: 'Product demo walkthrough with team',
        dueTime: '16:30',
        completed: false,
        stickerId: 'stk-star',
        stickerCategory: 'appointment',
      },
      {
        id: 'demo-task-3',
        text: 'Pick a new Lo-Fi playlist for tomorrow',
        completed: false,
        stickerId: 'stk-matcha',
        stickerCategory: 'chill',
      },
    ],
    floatingStickers: [
      { instanceId: 'demo-flt-1', stickerId: 'stk-paw', category: 'celebrate', x: 310, y: 18, rotation: -6 },
    ],
  },
  {
    dateKey: '2026-12-25',
    diaryText: 'Merry Christmas! Trying to sneak in one tiny task to see Mochi react.',
    waterGlasses: 6,
    mealsLogged: ['Breakfast 🥞', 'Lunch 🍱'],
    tasks: [
      {
        id: 'demo-xmas-1',
        text: 'Review Q1 roadmap notes',
        dueTime: '11:00',
        completed: false,
        stickerId: 'stk-fire',
        stickerCategory: 'urgent',
      },
    ],
    floatingStickers: [
      { instanceId: 'demo-flt-2', stickerId: 'stk-star', category: 'appointment', x: 290, y: 24, rotation: 8 },
    ],
  },
];

export const handler: Handler = async (event) => {
  const headers = { 'Content-Type': 'application/json' };
  const dbUrl = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;

  if (!dbUrl) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        fallbackLocal: true,
        message: 'Running in local fallback mode until Netlify Database is linked.',
      }),
    };
  }

  const sql = neon(dbUrl);

  const ensureSchema = async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS kawaii_users (
        user_id VARCHAR(64) PRIMARY KEY,
        pin_code VARCHAR(128) NOT NULL,
        display_name VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await sql`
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
      )
    `;
  };

  const ensureDemoSeeded = async () => {
    await sql`
      INSERT INTO kawaii_users (user_id, pin_code, display_name)
      VALUES ('mochi-demo', ${hashPin('1234')}, 'Mochi Interactive Demo')
      ON CONFLICT (user_id) DO NOTHING
    `;

    const existing = await sql`
      SELECT COUNT(*)::int AS cnt FROM planner_days WHERE user_id = 'mochi-demo'
    `;
    if ((existing[0]?.cnt ?? 0) === 0) {
      for (const day of DEMO_SEED_DAYS) {
        await sql`
          INSERT INTO planner_days (user_id, date_key, diary_text, water_glasses, meals_logged, tasks, floating_stickers)
          VALUES (
            'mochi-demo',
            ${day.dateKey},
            ${day.diaryText},
            ${day.waterGlasses},
            ${JSON.stringify(day.mealsLogged)}::jsonb,
            ${JSON.stringify(day.tasks)}::jsonb,
            ${JSON.stringify(day.floatingStickers)}::jsonb
          )
          ON CONFLICT (user_id, date_key) DO NOTHING
        `;
      }
    }
  };

  const verifyUserPin = async (userId: string, providedPin: string): Promise<boolean> => {
    const rows = await sql`
      SELECT pin_code FROM kawaii_users WHERE user_id = ${userId}
    `;
    if (rows.length === 0) return false;
    const storedPin = String(rows[0].pin_code || '');
    const cleanPin = providedPin.trim();
    if (!cleanPin) return false;
    return storedPin === hashPin(cleanPin) || storedPin === cleanPin;
  };

  try {
    await ensureSchema();

    if (event.httpMethod === 'GET') {
      const userId = (event.queryStringParameters?.userId || '').trim().toLowerCase();
      const dateKey = event.queryStringParameters?.dateKey;
      const headerPin = event.headers['x-mochi-pin'] || event.headers['X-Mochi-Pin'] || '';

      if (!userId) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing userId' }) };
      }

      if (userId === 'mochi-demo') {
        await ensureDemoSeeded();
      }

      const authorized = await verifyUserPin(userId, headerPin);
      if (!authorized) {
        return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized: invalid PIN' }) };
      }

      if (dateKey) {
        const rows = await sql`
          SELECT * FROM planner_days WHERE user_id = ${userId} AND date_key = ${dateKey}
        `;
        return { statusCode: 200, headers, body: JSON.stringify({ data: rows[0] || null }) };
      }

      const allDays = await sql`
        SELECT date_key, water_glasses, tasks, floating_stickers
        FROM planner_days
        WHERE user_id = ${userId}
      `;
      return { statusCode: 200, headers, body: JSON.stringify({ days: allDays }) };
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const action = body.action || 'save_day';

      if (action === 'register' || action === 'login') {
        const cleanId = String(body.userId || '').trim().toLowerCase();
        const cleanPin = String(body.pinCode || '').trim();

        if (!isValidUserId(cleanId)) {
          return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ ok: false, code: 'INVALID_ID' }),
          };
        }
        if (cleanPin.length < 4 || cleanPin.length > 32) {
          return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ ok: false, code: 'INVALID_PIN' }),
          };
        }

        if (cleanId === 'mochi-demo') {
          await ensureDemoSeeded();
        }

        const existing = await sql`
          SELECT user_id, pin_code FROM kawaii_users WHERE user_id = ${cleanId}
        `;

        if (action === 'register') {
          if (existing.length > 0) {
            return {
              statusCode: 409,
              headers,
              body: JSON.stringify({ ok: false, code: 'ID_TAKEN' }),
            };
          }

          await sql`
            INSERT INTO kawaii_users (user_id, pin_code, display_name)
            VALUES (${cleanId}, ${hashPin(cleanPin)}, ${cleanId})
          `;
          return { statusCode: 200, headers, body: JSON.stringify({ ok: true, userId: cleanId }) };
        }

        // action === 'login'
        if (existing.length === 0) {
          return {
            statusCode: 404,
            headers,
            body: JSON.stringify({ ok: false, code: 'NOT_FOUND' }),
          };
        }

        const storedPin = String(existing[0].pin_code || '');
        const matches = storedPin === hashPin(cleanPin) || storedPin === cleanPin;
        if (!matches) {
          return {
            statusCode: 401,
            headers,
            body: JSON.stringify({ ok: false, code: 'WRONG_PIN' }),
          };
        }

        return { statusCode: 200, headers, body: JSON.stringify({ ok: true, userId: cleanId }) };
      }

      // Guardar día (save_day) protegido con PIN
      const userId = String(body.userId || '').trim().toLowerCase();
      const headerPin = event.headers['x-mochi-pin'] || event.headers['X-Mochi-Pin'] || String(body.pinCode || '');
      const dayData = body.dayData;
      if (!userId || !dayData?.dateKey) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid dayData payload' }) };
      }

      if (userId === 'mochi-demo') {
        await ensureDemoSeeded();
      }

      const authorized = await verifyUserPin(userId, headerPin);
      if (!authorized) {
        return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized: invalid PIN' }) };
      }

      await sql`
        INSERT INTO planner_days (user_id, date_key, diary_text, water_glasses, meals_logged, tasks, floating_stickers, updated_at)
        VALUES (
          ${userId},
          ${dayData.dateKey},
          ${String(dayData.diaryText || '').slice(0, 5000)},
          ${Math.min(8, Math.max(0, Number(dayData.waterGlasses || 0)))},
          ${JSON.stringify(dayData.mealsLogged || [])}::jsonb,
          ${JSON.stringify(dayData.tasks || [])}::jsonb,
          ${JSON.stringify(dayData.floatingStickers || [])}::jsonb,
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (user_id, date_key) DO UPDATE SET
          diary_text = EXCLUDED.diary_text,
          water_glasses = EXCLUDED.water_glasses,
          meals_logged = EXCLUDED.meals_logged,
          tasks = EXCLUDED.tasks,
          floating_stickers = EXCLUDED.floating_stickers,
          updated_at = CURRENT_TIMESTAMP
      `;

      return { statusCode: 200, headers, body: JSON.stringify({ saved: true }) };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  } catch (err: any) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};

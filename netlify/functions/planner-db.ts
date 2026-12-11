import type { Config, Context } from '@netlify/functions';
import { getDatabase } from '@netlify/database';
import crypto from 'crypto';

const hashPin = (pin: string) =>
  crypto.createHash('sha256').update(`mochi_pin_v1:${pin.trim()}`).digest('hex');

const isValidUserId = (id: string) => /^[a-z0-9_-]{3,32}$/.test(id);

export default async (req: Request, _context: Context) => {
  // Si corre fuera de Netlify Database (sin NETLIFY_DB_URL), avisa limpiamente al cliente
  if (!process.env.NETLIFY_DB_URL && !process.env.DATABASE_URL) {
    return Response.json({
      fallbackLocal: true,
      message: 'Netlify Database not linked yet — using local storage fallback.',
    });
  }

  const db = getDatabase();

  const verifyUserPin = async (userId: string, providedPin: string): Promise<boolean> => {
    const rows = await db.sql<{ pin_code: string }>`
      SELECT pin_code FROM kawaii_users WHERE user_id = ${userId}
    `;
    if (rows.length === 0) return false;
    const storedPin = String(rows[0].pin_code || '');
    const cleanPin = providedPin.trim();
    if (!cleanPin) return false;
    return storedPin === hashPin(cleanPin) || storedPin === cleanPin;
  };

  try {
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const userId = (url.searchParams.get('userId') || '').trim().toLowerCase();
      const dateKey = url.searchParams.get('dateKey');
      const headerPin = req.headers.get('x-mochi-pin') || '';

      if (!userId) {
        return Response.json({ error: 'Missing userId' }, { status: 400 });
      }

      const authorized = await verifyUserPin(userId, headerPin);
      if (!authorized) {
        return Response.json({ error: 'Unauthorized: invalid PIN' }, { status: 401 });
      }

      if (dateKey) {
        const rows = await db.sql`
          SELECT * FROM planner_days WHERE user_id = ${userId} AND date_key = ${dateKey}
        `;
        return Response.json({ data: rows[0] || null, cloudOnline: true });
      }

      const allDays = await db.sql`
        SELECT date_key, water_glasses, tasks, floating_stickers
        FROM planner_days
        WHERE user_id = ${userId}
      `;
      return Response.json({ days: allDays, cloudOnline: true });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const action = body.action || 'save_day';

      if (action === 'register' || action === 'login') {
        const cleanId = String(body.userId || '').trim().toLowerCase();
        const cleanPin = String(body.pinCode || '').trim();

        if (!isValidUserId(cleanId)) {
          return Response.json({ ok: false, code: 'INVALID_ID' }, { status: 400 });
        }
        if (cleanPin.length < 4 || cleanPin.length > 32) {
          return Response.json({ ok: false, code: 'INVALID_PIN' }, { status: 400 });
        }

        const existing = await db.sql<{ user_id: string; pin_code: string }>`
          SELECT user_id, pin_code FROM kawaii_users WHERE user_id = ${cleanId}
        `;

        if (action === 'register') {
          if (existing.length > 0) {
            return Response.json({ ok: false, code: 'ID_TAKEN' }, { status: 409 });
          }

          await db.sql`
            INSERT INTO kawaii_users (user_id, pin_code, display_name)
            VALUES (${cleanId}, ${hashPin(cleanPin)}, ${cleanId})
          `;
          return Response.json({ ok: true, userId: cleanId, cloudOnline: true });
        }

        if (existing.length === 0) {
          return Response.json({ ok: false, code: 'NOT_FOUND' }, { status: 404 });
        }

        const storedPin = String(existing[0].pin_code || '');
        const matches = storedPin === hashPin(cleanPin) || storedPin === cleanPin;
        if (!matches) {
          return Response.json({ ok: false, code: 'WRONG_PIN' }, { status: 401 });
        }

        return Response.json({ ok: true, userId: cleanId, cloudOnline: true });
      }

      // Guardar día (save_day)
      const userId = String(body.userId || '').trim().toLowerCase();
      const headerPin = req.headers.get('x-mochi-pin') || String(body.pinCode || '');
      const dayData = body.dayData;

      if (!userId || !dayData?.dateKey) {
        return Response.json({ error: 'Invalid dayData payload' }, { status: 400 });
      }

      const authorized = await verifyUserPin(userId, headerPin);
      if (!authorized) {
        return Response.json({ error: 'Unauthorized: invalid PIN' }, { status: 401 });
      }

      // Perfil mochi-demo es solo lectura remota para que nadie vandalice la demo de los jueces
      if (userId === 'mochi-demo') {
        return Response.json({ saved: true, demoReadOnly: true, cloudOnline: true });
      }

      await db.sql`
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

      return Response.json({ saved: true, cloudOnline: true });
    }

    return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
  } catch (err: any) {
    return Response.json({ error: err?.message || 'Database error' }, { status: 500 });
  }
};

// Rate Limit oficial de Netlify Functions v2 para proteger cómputo y créditos de Netlify Database
export const config: Config = {
  path: '/api/planner-db',
  rateLimit: {
    windowLimit: 60,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
    action: 'rate_limit',
  },
};

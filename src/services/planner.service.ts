import {
  DayData,
  DaySummary,
  DeliverableHelpResult,
  Language,
  PlannerTask,
  StickerCategory,
  SyncMode,
} from '../types/planner.types';
import { SMART_STICKERS } from '../i18n/translations';

const LOCAL_PREFIX = 'mochi_planner_v1';
const LOCAL_USERS_KEY = 'mochi_users_pins_v1';
const SESSION_PIN_KEY = 'mochi_active_pin_v1';

const PLANNER_DB_API = '/api/planner-db';

const getActiveCloudPin = (): string => {
  try {
    return localStorage.getItem(SESSION_PIN_KEY) || '';
  } catch {
    return '';
  }
};

const setActiveCloudPin = (pin: string) => {
  try {
    if (pin) localStorage.setItem(SESSION_PIN_KEY, pin);
    else localStorage.removeItem(SESSION_PIN_KEY);
  } catch {
    // Ignorar si storage no está disponible
  }
};

// Normaliza comidas guardadas en versiones anteriores (texto traducido) a IDs neutros (EN/ES seguros)
export function normalizeMealIds(meals: string[] = []): string[] {
  const map: Record<string, string> = {
    breakfast: 'breakfast',
    'breakfast 🥞': 'breakfast',
    'desayuno 🥞': 'breakfast',
    lunch: 'lunch',
    'lunch 🍱': 'lunch',
    'almuerzo 🍱': 'lunch',
    snack: 'snack',
    'snack 🍓': 'snack',
    dinner: 'dinner',
    'dinner 🍜': 'dinner',
    'cena 🍜': 'dinner',
  };
  const set = new Set<string>();
  meals.forEach((m) => {
    const key = map[String(m || '').trim().toLowerCase()];
    if (key) set.add(key);
  });
  return Array.from(set);
}

// Caché en memoria para no repetir llamadas idénticas a la IA y proteger créditos
const aiAdviceCache = new Map<string, string>();
const deliverableHelpCache = new Map<string, DeliverableHelpResult>();

const STICKER_BY_CATEGORY: Record<StickerCategory, string> = {
  urgent: 'stk-fire',
  appointment: 'stk-star',
  reminder: 'stk-bell',
  chill: 'stk-matcha',
  celebrate: 'stk-paw',
};

export interface AuthResult {
  ok: boolean;
  userId?: string;
  cloudOnline?: boolean;
  migratedCount?: number;
  code?: 'INVALID_ID' | 'INVALID_PIN' | 'ID_TAKEN' | 'NOT_FOUND' | 'WRONG_PIN';
}

const isValidUserId = (id: string) => /^[a-z0-9_-]{3,32}$/.test(id);

function summarizeDay(day: DayData): DaySummary {
  return {
    dateKey: day.dateKey,
    taskCount: day.tasks.length,
    urgentCount: day.tasks.filter((t) => t.stickerCategory === 'urgent' && !t.completed).length,
    stickerCount: day.floatingStickers.length,
    waterGlasses: day.waterGlasses,
  };
}

export interface ParsedTaskWithDate extends PlannerTask {
  targetDateKeys?: string[];
}

const MONTH_NAME_MAP: Record<string, number> = {
  enero: 1, jan: 1, january: 1,
  febrero: 2, feb: 2, february: 2,
  marzo: 3, mar: 3, march: 3,
  abril: 4, apr: 4, april: 4,
  mayo: 5, may: 5,
  junio: 6, jun: 6, june: 6,
  julio: 7, jul: 7, july: 7,
  agosto: 8, aug: 8, august: 8,
  septiembre: 9, setiembre: 9, sep: 9, sept: 9, september: 9,
  octubre: 10, oct: 10, october: 10,
  noviembre: 11, nov: 11, november: 11,
  diciembre: 12, dec: 12, december: 12,
};

const WEEKDAY_MAP: Record<string, number> = {
  domingo: 0, domingos: 0, sun: 0, sunday: 0, sundays: 0,
  lunes: 1, mon: 1, monday: 1, mondays: 1,
  martes: 2, tue: 2, tuesday: 2, tuesdays: 2,
  miercoles: 3, miércoles: 3, wed: 3, wednesday: 3, wednesdays: 3,
  jueves: 4, thu: 4, thursday: 4, thursdays: 4,
  viernes: 5, fri: 5, friday: 5, fridays: 5,
  sabado: 6, sábado: 6, sabados: 6, sábados: 6, sat: 6, saturday: 6, saturdays: 6,
};

function extractTargetDateKeys(chunk: string, currentDateKey?: string): string[] {
  if (!currentDateKey || !/^\d{4}-\d{2}-\d{2}$/.test(currentDateKey)) return [];
  const [baseYear, baseMonth, baseDay] = currentDateKey.split('-').map(Number);

  const buildValid = (y: number, m: number, d: number): string | undefined => {
    if (m < 1 || m > 12 || d < 1) return undefined;
    const maxDay = new Date(y, m, 0).getDate();
    if (d > maxDay) return undefined;
    const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return key !== currentDateKey ? key : undefined;
  };

  const recurMatch = chunk.match(
    /\b(?:todos los|todas las|cada|every)\s+(domingos?|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|sundays?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?)\b/i
  );
  if (recurMatch) {
    const targetDow = WEEKDAY_MAP[recurMatch[1].toLowerCase()];
    if (targetDow !== undefined) {
      const monthMatch = chunk.match(
        /\b(?:de|en|in|of)?\s*(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
      );
      const targetMonth = monthMatch ? MONTH_NAME_MAP[monthMatch[1].toLowerCase()] : baseMonth;
      const daysInTargetMonth = new Date(baseYear, targetMonth, 0).getDate();
      const startDay = targetMonth === baseMonth ? baseDay : 1;
      const results: string[] = [];
      for (let d = startDay; d <= daysInTargetMonth; d++) {
        const dt = new Date(baseYear, targetMonth - 1, d);
        if (dt.getDay() === targetDow) {
          const valid = buildValid(baseYear, targetMonth, d);
          if (valid) results.push(valid);
        }
      }
      return results;
    }
  }

  if (/\b(ma[ñn]ana|tomorrow)\b/i.test(chunk)) {
    const next = new Date(baseYear, baseMonth - 1, baseDay + 1);
    const k = buildValid(next.getFullYear(), next.getMonth() + 1, next.getDate());
    return k ? [k] : [];
  }

  const isoMatch = chunk.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const k = buildValid(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    return k ? [k] : [];
  }

  const esMatch = chunk.match(
    /\b(?:para el|el|d[ií]a)\s+(\d{1,2})(?:\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre))?\b/i
  );
  if (esMatch) {
    const day = Number(esMatch[1]);
    const month = esMatch[2] ? MONTH_NAME_MAP[esMatch[2].toLowerCase()] : baseMonth;
    const k = buildValid(baseYear, month, day);
    return k ? [k] : [];
  }

  const enMonthDay = chunk.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i
  );
  if (enMonthDay) {
    const month = MONTH_NAME_MAP[enMonthDay[1].toLowerCase()];
    const day = Number(enMonthDay[2]);
    const k = buildValid(baseYear, month, day);
    return k ? [k] : [];
  }

  const enDayOnly = chunk.match(/\b(?:on the|on|by the|by|due)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (enDayOnly) {
    const k = buildValid(baseYear, baseMonth, Number(enDayOnly[1]));
    return k ? [k] : [];
  }

  return [];
}

function localParseNaturalTasks(rawText: string, currentDateKey?: string): ParsedTaskWithDate[] {
  const chunks = rawText
    .split(/(?:\n|,|;|\by\b|\band\b)+/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .slice(0, 6);

  return chunks.map((chunk, idx) => {
    const lower = chunk.toLowerCase();
    const timeMatch = chunk.match(/\b([01]?\d|2[0-3])(?::([0-5]\d))?\s*(am|pm)?\b/i);
    let dueTime: string | undefined;

    if (timeMatch && (timeMatch[2] || timeMatch[3] || /\b(a las|at)\s+\d/i.test(chunk))) {
      let hour = parseInt(timeMatch[1], 10);
      const mins = timeMatch[2] || '00';
      const meridiem = timeMatch[3]?.toLowerCase();
      if (meridiem === 'pm' && hour < 12) hour += 12;
      if (meridiem === 'am' && hour === 12) hour = 0;
      dueTime = `${String(hour).padStart(2, '0')}:${mins}`;
    }

    let category: StickerCategory = 'reminder';
    if (/(urgente|urgent|asap|cr[ií]tic|hoy|entrega|deadline|pitch|deploy|enviar)/i.test(lower)) {
      category = 'urgent';
    } else if (/(cita|reuni[oó]n|meeting|call|llamada|doctor|dentist|m[eé]dico)/i.test(lower) || dueTime) {
      category = 'appointment';
    } else if (/(relax|chill|sin prisa|ordenar|later|despu[eé]s|cuando pueda|opcional)/i.test(lower)) {
      category = 'chill';
    } else if (/(meta|goal|terminar|logro|celebrar|estrenar|lanzar)/i.test(lower)) {
      category = 'celebrate';
    }

    return {
      id: `ai-task-${Date.now()}-${idx}`,
      text: chunk.slice(0, 90),
      dueTime,
      completed: false,
      stickerId: STICKER_BY_CATEGORY[category],
      stickerCategory: category,
      targetDateKeys: extractTargetDateKeys(chunk, currentDateKey),
    };
  });
}

export const PlannerService = {
  // Sube automáticamente los días escritos en Modo Libre Local a una nueva cuenta Cloud
  async migrateLocalDaysToCloud(targetUserId: string): Promise<number> {
    const localPrefix = `${LOCAL_PREFIX}_local_`;
    let migrated = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(localPrefix)) continue;
      try {
        const day: DayData = JSON.parse(localStorage.getItem(key) || '{}');
        const hasContent =
          day.dateKey &&
          (day.tasks?.length || day.floatingStickers?.length || day.waterGlasses || day.diaryText?.trim());
        if (hasContent) {
          const normalized: DayData = {
            ...day,
            mealsLogged: normalizeMealIds(day.mealsLogged),
          };
          await this.saveDay(targetUserId, normalized, 'cloud');
          migrated += 1;
        }
      } catch {
        // Ignorar entradas inválidas
      }
    }
    return migrated;
  },

  async registerCloudUser(userId: string, pinCode: string): Promise<AuthResult> {
    const cleanId = userId.trim().toLowerCase();
    const cleanPin = pinCode.trim();

    if (!isValidUserId(cleanId)) return { ok: false, code: 'INVALID_ID' };
    if (cleanPin.length < 4 || cleanPin.length > 32) return { ok: false, code: 'INVALID_PIN' };

    try {
      const res = await fetch(PLANNER_DB_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', userId: cleanId, pinCode: cleanPin }),
      });
      const json = await res.json();
      if (!json.fallbackLocal) {
        if (json.ok) {
          setActiveCloudPin(cleanPin);
          const migratedCount = await this.migrateLocalDaysToCloud(cleanId);
          return { ok: true, userId: cleanId, cloudOnline: true, migratedCount };
        }
        return { ok: false, code: json.code || 'ID_TAKEN', cloudOnline: true };
      }
    } catch {
      // Fallback local en Vite puro
    }

    const rawUsers = localStorage.getItem(LOCAL_USERS_KEY);
    const usersMap: Record<string, string> = rawUsers ? JSON.parse(rawUsers) : {};

    if (usersMap[cleanId]) {
      return { ok: false, code: 'ID_TAKEN', cloudOnline: false };
    }

    usersMap[cleanId] = cleanPin;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(usersMap));
    setActiveCloudPin(cleanPin);
    const migratedCount = await this.migrateLocalDaysToCloud(cleanId);
    return { ok: true, userId: cleanId, cloudOnline: false, migratedCount };
  },

  async loginCloudUser(userId: string, pinCode: string): Promise<AuthResult> {
    const cleanId = userId.trim().toLowerCase();
    const cleanPin = pinCode.trim();

    if (!isValidUserId(cleanId)) return { ok: false, code: 'INVALID_ID' };
    if (cleanPin.length < 4 || cleanPin.length > 32) return { ok: false, code: 'INVALID_PIN' };

    try {
      const res = await fetch(PLANNER_DB_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', userId: cleanId, pinCode: cleanPin }),
      });
      const json = await res.json();
      if (!json.fallbackLocal) {
        if (json.ok) {
          setActiveCloudPin(cleanPin);
          return { ok: true, userId: cleanId, cloudOnline: true };
        }
        return { ok: false, code: json.code || 'WRONG_PIN', cloudOnline: true };
      }
    } catch {
      // Fallback local
    }

    const rawUsers = localStorage.getItem(LOCAL_USERS_KEY);
    const usersMap: Record<string, string> = rawUsers ? JSON.parse(rawUsers) : {};

    if (!usersMap[cleanId]) {
      return { ok: false, code: 'NOT_FOUND', cloudOnline: false };
    }
    if (usersMap[cleanId] !== cleanPin) {
      return { ok: false, code: 'WRONG_PIN', cloudOnline: false };
    }

    setActiveCloudPin(cleanPin);
    return { ok: true, userId: cleanId, cloudOnline: false };
  },

  clearCloudSession(): void {
    setActiveCloudPin('');
  },

  async loadDay(userId: string, dateKey: string, syncMode: SyncMode): Promise<DayData> {
    const localKey = `${LOCAL_PREFIX}_${userId}_${dateKey}`;
    const localRaw = localStorage.getItem(localKey);
    const parsedLocal: DayData = localRaw
      ? JSON.parse(localRaw)
      : {
          dateKey,
          diaryText: '',
          waterGlasses: 0,
          mealsLogged: [],
          tasks: [],
          floatingStickers: [],
        };

    const defaultDay: DayData = {
      ...parsedLocal,
      mealsLogged: normalizeMealIds(parsedLocal.mealsLogged),
    };

    if (syncMode === 'local') {
      return defaultDay;
    }

    try {
      const pin = getActiveCloudPin();
      const res = await fetch(
        `${PLANNER_DB_API}?userId=${encodeURIComponent(userId)}&dateKey=${encodeURIComponent(dateKey)}`,
        { headers: pin ? { 'x-mochi-pin': pin } : undefined }
      );
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const merged: DayData = {
            dateKey,
            diaryText: json.data.diary_text || '',
            waterGlasses: json.data.water_glasses || 0,
            mealsLogged: normalizeMealIds(json.data.meals_logged || []),
            tasks: json.data.tasks || [],
            floatingStickers: json.data.floating_stickers || [],
          };
          localStorage.setItem(localKey, JSON.stringify(merged));
          return merged;
        }
      }
    } catch {
      // Fallback local garantizado
    }
    return defaultDay;
  },

  async loadMonthSummaries(
    userId: string,
    syncMode: SyncMode
  ): Promise<{ summaries: Record<string, DaySummary>; cloudOnline: boolean }> {
    const summaries: Record<string, DaySummary> = {};
    const prefix = `${LOCAL_PREFIX}_${userId}_`;
    let cloudOnline = false;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        try {
          const day: DayData = JSON.parse(localStorage.getItem(key) || '{}');
          if (day.dateKey && (day.tasks?.length || day.floatingStickers?.length || day.waterGlasses || day.diaryText)) {
            summaries[day.dateKey] = summarizeDay(day);
          }
        } catch {
          // Ignorar entradas corruptas
        }
      }
    }

    if (syncMode === 'cloud') {
      try {
        const pin = getActiveCloudPin();
        const res = await fetch(`${PLANNER_DB_API}?userId=${encodeURIComponent(userId)}`, {
          headers: pin ? { 'x-mochi-pin': pin } : undefined,
        });
        if (res.ok) {
          const json = await res.json();
          if (json.cloudOnline) cloudOnline = true;
          if (Array.isArray(json.days)) {
            json.days.forEach((row: any) => {
              const tasks: PlannerTask[] = Array.isArray(row.tasks) ? row.tasks : [];
              const floatingStickers = Array.isArray(row.floating_stickers) ? row.floating_stickers : [];
              summaries[row.date_key] = {
                dateKey: row.date_key,
                taskCount: tasks.length,
                urgentCount: tasks.filter((t) => t.stickerCategory === 'urgent' && !t.completed).length,
                stickerCount: floatingStickers.length,
                waterGlasses: Number(row.water_glasses || 0),
              };
            });
          }
        }
      } catch {
        // Usa resúmenes locales
      }
    }

    return { summaries, cloudOnline };
  },

  async saveDay(userId: string, dayData: DayData, syncMode: SyncMode): Promise<void> {
    const cleanDay: DayData = {
      ...dayData,
      mealsLogged: normalizeMealIds(dayData.mealsLogged),
    };
    const localKey = `${LOCAL_PREFIX}_${userId}_${cleanDay.dateKey}`;
    localStorage.setItem(localKey, JSON.stringify(cleanDay));

    // En modo local no gastamos llamadas a PostgreSQL
    if (syncMode === 'local') return;

    try {
      const pin = getActiveCloudPin();
      await fetch(PLANNER_DB_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(pin ? { 'x-mochi-pin': pin } : {}),
        },
        body: JSON.stringify({ action: 'save_day', userId, dayData: cleanDay }),
      });
    } catch {
      // Guardado local garantizado
    }
  },

  sortTasksBySmartStickers(tasks: PlannerTask[]): PlannerTask[] {
    const getWeight = (cat?: StickerCategory) => {
      const found = SMART_STICKERS.find((s) => s.category === cat);
      return found ? found.aiWeight : 2;
    };
    return [...tasks].sort((a, b) => getWeight(b.stickerCategory) - getWeight(a.stickerCategory));
  },

  async askGeminiCatBrain(
    tasks: PlannerTask[],
    lang: Language,
    holidayName?: string,
    waterGlasses = 0
  ): Promise<string> {
    const cacheKey = JSON.stringify({
      lang,
      holidayName: holidayName || '',
      waterGlasses: waterGlasses === 0 ? 0 : 1,
      tasks: tasks.map((t) => `${t.text}|${t.dueTime || ''}|${t.stickerCategory || ''}|${t.completed}`),
    });

    const cached = aiAdviceCache.get(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch('/api/ai-cat-brain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'prioritize', tasks, lang, holidayName, waterGlasses }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.catAdvice) {
          aiAdviceCache.set(cacheKey, data.catAdvice);
          return data.catAdvice;
        }
      }
    } catch {
      // Fallback local inteligente (0 créditos)
    }

    const urgentCount = tasks.filter((t) => t.stickerCategory === 'urgent' && !t.completed).length;
    return lang === 'es'
      ? `¡Miau! Ordené tus notas dejando tus ${urgentCount} tareas urgentes 🔥 primero.${waterGlasses === 0 ? ' ¡Recuerda tomar agüita 💧!' : ''}`
      : `Meow! I sorted your notes placing your ${urgentCount} urgent 🔥 tasks first!${waterGlasses === 0 ? " Don't forget a sip of water 💧!" : ''}`;
  },

  async parseNaturalTasks(
    rawText: string,
    lang: Language,
    currentDateKey?: string
  ): Promise<{ tasks: ParsedTaskWithDate[]; catAdvice: string }> {
    const trimmed = rawText.trim().slice(0, 400);
    if (!trimmed) return { tasks: [], catAdvice: '' };

    try {
      const res = await fetch('/api/ai-cat-brain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'parse_tasks', rawText: trimmed, lang, currentDateKey }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.tasks) && data.tasks.length > 0) {
          const built: ParsedTaskWithDate[] = data.tasks.map((item: any, idx: number) => {
            const cat: StickerCategory = STICKER_BY_CATEGORY[item.stickerCategory as StickerCategory]
              ? item.stickerCategory
              : 'reminder';
            const cleanText = String(item.text || '').slice(0, 90);
            const aiTargets: string[] = Array.isArray(item.targetDateKeys)
              ? item.targetDateKeys.filter(
                  (d: any) =>
                    typeof d === 'string' &&
                    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
                    d !== currentDateKey
                )
              : [];
            const fallbackTargets = extractTargetDateKeys(cleanText, currentDateKey);
            return {
              id: `ai-task-${Date.now()}-${idx}`,
              text: cleanText,
              dueTime: item.dueTime || undefined,
              completed: false,
              stickerId: STICKER_BY_CATEGORY[cat],
              stickerCategory: cat,
              targetDateKeys: aiTargets.length > 0 ? aiTargets : fallbackTargets,
            };
          });
          return {
            tasks: built,
            catAdvice:
              data.catAdvice ||
              (lang === 'es'
                ? `¡Miau! Organicé ${built.length} tareas con sus stickers por ti 🐾`
                : `Meow! I organized ${built.length} Smart Sticker tasks for you 🐾`),
          };
        }
      }
    } catch {
      // Fallback local inteligente
    }

    const fallback = localParseNaturalTasks(trimmed, currentDateKey);
    return {
      tasks: fallback,
      catAdvice:
        lang === 'es'
          ? `¡Miau! Convertí tu nota en ${fallback.length} tareas con horarios y Smart Stickers 🐾`
          : `Meow! I turned your note into ${fallback.length} Smart Sticker tasks 🐾`,
    };
  },

  async askDeliverableHelp(
    taskTitle: string,
    userContext: string,
    lang: Language
  ): Promise<DeliverableHelpResult> {
    const cleanTitle = taskTitle.trim().slice(0, 120);
    const cleanCtx = userContext.trim().slice(0, 220);
    const cacheKey = `${lang}|${cleanTitle}|${cleanCtx}`;
    const cached = deliverableHelpCache.get(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch('/api/ai-cat-brain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'deliverable_help',
          taskTitle: cleanTitle,
          userContext: cleanCtx,
          lang,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.steps) && data.steps.length > 0) {
          deliverableHelpCache.set(cacheKey, data);
          return data;
        }
      }
    } catch {
      // Fallback local inteligente
    }

    const topic = cleanCtx ? `${cleanTitle} (${cleanCtx})` : cleanTitle;
    const encodedTopic = encodeURIComponent(topic);
    const fallback: DeliverableHelpResult =
      lang === 'es'
        ? {
            steps: [
              `Define en 2 líneas el objetivo principal de "${cleanTitle}".`,
              'Revisa 3 fuentes confiables y anota 2 ideas clave de cada una.',
              'Redacta el borrador siguiendo la estructura base y revisa las conclusiones.',
            ],
            sources: [
              {
                title: 'Google Scholar / Artículos académicos',
                summary: `Busca síntesis y revisiones recientes sobre ${topic}.`,
                url: `https://scholar.google.com/scholar?q=${encodedTopic}`,
              },
              {
                title: 'Guías prácticas y plantillas',
                summary: 'Ideal para ejemplos concretos, estándares y estructura.',
                url: `https://www.google.com/search?q=${encodeURIComponent(`${topic} guia plantilla`)}`,
              },
              {
                title: 'Wikipedia / Referencias clave',
                summary: 'Consulta definiciones y conceptos base del tema.',
                url: `https://es.wikipedia.org/w/index.php?search=${encodedTopic}`,
              },
            ],
            outline: `1. Introducción y objetivo de ${cleanTitle}\n2. Desarrollo y puntos clave con respaldo\n3. Conclusiones y siguientes pasos`,
            catNote: '¡Miau! Con este esquema y enlaces ya rompiste la hoja en blanco. ¡Vamos paso a paso! 🐾',
          }
        : {
            steps: [
              `Define the core objective of "${cleanTitle}" in 2 lines.`,
              'Review 3 reliable references and jot down 2 key takeaways from each.',
              'Write a quick first draft using the outline below, then polish the summary.',
            ],
            sources: [
              {
                title: 'Google Scholar / Peer-Reviewed Papers',
                summary: `Look for recent overviews on ${topic} to support key points.`,
                url: `https://scholar.google.com/scholar?q=${encodedTopic}`,
              },
              {
                title: 'Practical Guides & Templates',
                summary: 'Best for real-world examples, templates, and clear structure.',
                url: `https://www.google.com/search?q=${encodeURIComponent(`${topic} guide template`)}`,
              },
              {
                title: 'Wikipedia / Reference Overview',
                summary: 'Quickly verify definitions and background concepts.',
                url: `https://en.wikipedia.org/w/index.php?search=${encodedTopic}`,
              },
            ],
            outline: `1. Introduction & Goal of ${cleanTitle}\n2. Core Findings & Supporting Sources\n3. Summary & Next Actions`,
            catNote: 'Meow! Blank page defeated — click any link below to jump right in! 🐾',
          };

    deliverableHelpCache.set(cacheKey, fallback);
    return fallback;
  },

  buildGoogleCalendarUrl(task: PlannerTask, dateKey: string): string {
    const cleanDate = dateKey.replace(/-/g, '');
    const startTime = task.dueTime ? task.dueTime.replace(':', '') + '00' : '090000';
    const endTime = task.dueTime ? task.dueTime.replace(':', '') + '59' : '100000';
    const dates = `${cleanDate}T${startTime}/${cleanDate}T${endTime}`;
    const details = encodeURIComponent(
      `Created with Mochi Kawaii Planner 🐱✨ Sticker Priority: ${task.stickerCategory || 'General'}`
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(task.text)}&dates=${dates}&details=${details}`;
  },
};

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

const DEMO_DAYS_FALLBACK: Record<string, DayData> = {
  '2026-12-15': {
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
  '2026-12-25': {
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
};

export interface AuthResult {
  ok: boolean;
  userId?: string;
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

function localParseNaturalTasks(rawText: string): PlannerTask[] {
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
    };
  });
}

export const PlannerService = {
  seedLocalDemoIfNeeded(): void {
    Object.entries(DEMO_DAYS_FALLBACK).forEach(([dateKey, day]) => {
      const localKey = `${LOCAL_PREFIX}_mochi-demo_${dateKey}`;
      if (!localStorage.getItem(localKey)) {
        localStorage.setItem(localKey, JSON.stringify(day));
      }
    });
  },

  // Registro con validación estricta de ID único (impide que existan 2 "jackie")
  async registerCloudUser(userId: string, pinCode: string): Promise<AuthResult> {
    const cleanId = userId.trim().toLowerCase();
    const cleanPin = pinCode.trim();

    if (!isValidUserId(cleanId)) return { ok: false, code: 'INVALID_ID' };
    if (cleanPin.length < 4 || cleanPin.length > 32) return { ok: false, code: 'INVALID_PIN' };

    try {
      const res = await fetch('/.netlify/functions/planner-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', userId: cleanId, pinCode: cleanPin }),
      });
      const json = await res.json();
      if (!json.fallbackLocal) {
        if (json.ok) {
          setActiveCloudPin(cleanPin);
          return { ok: true, userId: cleanId };
        }
        return { ok: false, code: json.code || 'ID_TAKEN' };
      }
    } catch {
      // Fallback local cuando corre solo con Vite sin Netlify Functions
    }

    const rawUsers = localStorage.getItem(LOCAL_USERS_KEY);
    const usersMap: Record<string, string> = rawUsers ? JSON.parse(rawUsers) : { 'mochi-demo': '1234' };

    if (usersMap[cleanId]) {
      return { ok: false, code: 'ID_TAKEN' };
    }

    usersMap[cleanId] = cleanPin;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(usersMap));
    setActiveCloudPin(cleanPin);
    return { ok: true, userId: cleanId };
  },

  // Inicio de sesión validando existencia de ID y coincidencia de PIN
  async loginCloudUser(userId: string, pinCode: string): Promise<AuthResult> {
    const cleanId = userId.trim().toLowerCase();
    const cleanPin = pinCode.trim();

    if (!isValidUserId(cleanId)) return { ok: false, code: 'INVALID_ID' };
    if (cleanPin.length < 4 || cleanPin.length > 32) return { ok: false, code: 'INVALID_PIN' };

    if (cleanId === 'mochi-demo') {
      this.seedLocalDemoIfNeeded();
    }

    try {
      const res = await fetch('/.netlify/functions/planner-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', userId: cleanId, pinCode: cleanPin }),
      });
      const json = await res.json();
      if (!json.fallbackLocal) {
        if (json.ok) {
          setActiveCloudPin(cleanPin);
          return { ok: true, userId: cleanId };
        }
        return { ok: false, code: json.code || 'WRONG_PIN' };
      }
    } catch {
      // Fallback local
    }

    const rawUsers = localStorage.getItem(LOCAL_USERS_KEY);
    const usersMap: Record<string, string> = rawUsers ? JSON.parse(rawUsers) : { 'mochi-demo': '1234' };

    if (!usersMap[cleanId]) {
      return { ok: false, code: 'NOT_FOUND' };
    }
    if (usersMap[cleanId] !== cleanPin) {
      return { ok: false, code: 'WRONG_PIN' };
    }

    setActiveCloudPin(cleanPin);
    return { ok: true, userId: cleanId };
  },

  clearCloudSession(): void {
    setActiveCloudPin('');
  },

  async loadDay(userId: string, dateKey: string, syncMode: SyncMode): Promise<DayData> {
    if (userId === 'mochi-demo') {
      this.seedLocalDemoIfNeeded();
    }

    const localKey = `${LOCAL_PREFIX}_${userId}_${dateKey}`;
    const localRaw = localStorage.getItem(localKey);
    const defaultDay: DayData = localRaw
      ? JSON.parse(localRaw)
      : {
          dateKey,
          diaryText: '',
          waterGlasses: 0,
          mealsLogged: [],
          tasks: [],
          floatingStickers: [],
        };

    // En Modo Libre Local no consultamos PostgreSQL (0 fricción y 0 gasto de cómputo)
    if (syncMode === 'local') {
      return defaultDay;
    }

    try {
      const pin = getActiveCloudPin() || (userId === 'mochi-demo' ? '1234' : '');
      const res = await fetch(
        `/.netlify/functions/planner-db?userId=${encodeURIComponent(userId)}&dateKey=${encodeURIComponent(dateKey)}`,
        { headers: pin ? { 'x-mochi-pin': pin } : undefined }
      );
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          const merged: DayData = {
            dateKey,
            diaryText: json.data.diary_text || '',
            waterGlasses: json.data.water_glasses || 0,
            mealsLogged: json.data.meals_logged || [],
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

  async loadMonthSummaries(userId: string, syncMode: SyncMode): Promise<Record<string, DaySummary>> {
    if (userId === 'mochi-demo') {
      this.seedLocalDemoIfNeeded();
    }

    const summaries: Record<string, DaySummary> = {};
    const prefix = `${LOCAL_PREFIX}_${userId}_`;

    // Leer días guardados en localStorage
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
        const pin = getActiveCloudPin() || (userId === 'mochi-demo' ? '1234' : '');
        const res = await fetch(`/.netlify/functions/planner-db?userId=${encodeURIComponent(userId)}`, {
          headers: pin ? { 'x-mochi-pin': pin } : undefined,
        });
        if (res.ok) {
          const json = await res.json();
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

    return summaries;
  },

  async saveDay(userId: string, dayData: DayData, syncMode: SyncMode): Promise<void> {
    const localKey = `${LOCAL_PREFIX}_${userId}_${dayData.dateKey}`;
    localStorage.setItem(localKey, JSON.stringify(dayData));

    if (syncMode === 'local') return;

    try {
      const pin = getActiveCloudPin() || (userId === 'mochi-demo' ? '1234' : '');
      await fetch('/.netlify/functions/planner-db', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(pin ? { 'x-mochi-pin': pin } : {}),
        },
        body: JSON.stringify({ action: 'save_day', userId, dayData }),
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

  // Llama a /api/ai-cat-brain (Netlify AI Gateway + Rate Limit) con caché local para ahorrar créditos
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

  // Entrada mágica con IA: convierte texto libre en tareas con horarios y Smart Stickers
  async parseNaturalTasks(
    rawText: string,
    lang: Language
  ): Promise<{ tasks: PlannerTask[]; catAdvice: string }> {
    const trimmed = rawText.trim().slice(0, 400);
    if (!trimmed) return { tasks: [], catAdvice: '' };

    try {
      const res = await fetch('/api/ai-cat-brain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'parse_tasks', rawText: trimmed, lang }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.tasks) && data.tasks.length > 0) {
          const built: PlannerTask[] = data.tasks.map((item: any, idx: number) => {
            const cat: StickerCategory = STICKER_BY_CATEGORY[item.stickerCategory as StickerCategory]
              ? item.stickerCategory
              : 'reminder';
            return {
              id: `ai-task-${Date.now()}-${idx}`,
              text: String(item.text || '').slice(0, 90),
              dueTime: item.dueTime || undefined,
              completed: false,
              stickerId: STICKER_BY_CATEGORY[cat],
              stickerCategory: cat,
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

    const fallback = localParseNaturalTasks(trimmed);
    return {
      tasks: fallback,
      catAdvice:
        lang === 'es'
          ? `¡Miau! Convertí tu nota en ${fallback.length} tareas con horarios y Smart Stickers 🐾`
          : `Meow! I turned your note into ${fallback.length} Smart Sticker tasks 🐾`,
    };
  },

  // Asistente IA de Entregas / Informes (con caché local para cuidar créditos)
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
      // Fallback local inteligente (0 créditos)
    }

    const topic = cleanCtx ? `${cleanTitle} (${cleanCtx})` : cleanTitle;
    const fallback: DeliverableHelpResult =
      lang === 'es'
        ? {
            steps: [
              `Define en 2 líneas el objetivo principal de "${cleanTitle}".`,
              'Revisa 3 fuentes confiables y anota 2 ideas clave de cada una.',
              'Redacta el borrador siguiendo la estructura base y revisa las conclusiones.',
            ],
            sources: [
              { title: 'Google Scholar / Artículos académicos', summary: `Busca síntesis y revisiones recientes sobre ${topic}.` },
              { title: 'Documentación oficial / Guías de referencia', summary: 'Ideal para definiciones exactas, terminología y datos verificados.' },
              { title: 'Casos prácticos o ejemplos reales', summary: 'Da contexto visual y práctico para que tu entrega destaque.' },
            ],
            outline: `1. Introducción y objetivo de ${cleanTitle}\n2. Desarrollo y puntos clave con respaldo\n3. Conclusiones y siguientes pasos`,
            catNote: '¡Miau! Con este esquema ya rompiste la hoja en blanco. ¡Vamos paso a paso! 🐾',
          }
        : {
            steps: [
              `Define the core objective of "${cleanTitle}" in 2 lines.`,
              'Review 3 reliable references and jot down 2 key takeaways from each.',
              'Write a quick first draft using the outline below, then polish the summary.',
            ],
            sources: [
              { title: 'Google Scholar / Peer-Reviewed Papers', summary: `Look for recent overviews on ${topic} to support key points.` },
              { title: 'Official Docs / Reference Handbooks', summary: 'Best for verified terminology, data, and clear structure.' },
              { title: 'Real-World Case Studies', summary: 'Adds concrete examples that make your deliverable clear and persuasive.' },
            ],
            outline: `1. Introduction & Goal of ${cleanTitle}\n2. Core Findings & Supporting Sources\n3. Summary & Next Actions`,
            catNote: 'Meow! Blank page defeated — tackle step 1 right now! 🐾',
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

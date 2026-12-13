import type { Config, Context } from '@netlify/functions';
import { GoogleGenAI } from '@google/genai';

type StickerCategory = 'urgent' | 'appointment' | 'reminder' | 'chill' | 'celebrate';

interface ParsedTaskDraft {
  text: string;
  dueTime?: string;
  stickerCategory: StickerCategory;
  targetDateKeys?: string[];
}

const VALID_CATEGORIES: StickerCategory[] = ['urgent', 'appointment', 'reminder', 'chill', 'celebrate'];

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

  // Recurrencia semanal: "todos los viernes", "cada lunes de diciembre", "every Friday in December"
  const recurMatch = chunk.match(
    /\b(?:todos los|todas las|cada|every)\s+(domingos?|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|sundays?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?)\b/i
  );
  if (recurMatch) {
    const weekdayKey = recurMatch[1].toLowerCase();
    const targetDow = WEEKDAY_MAP[weekdayKey];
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

// Respaldo determinista si se prueba sin IA o se alcanza el rate limit
function fallbackParseNaturalTasks(rawText: string, currentDateKey?: string): ParsedTaskDraft[] {
  const chunks = rawText
    .split(/(?:\n|,|;|\by\b|\band\b)+/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .slice(0, 6);

  return chunks.map((chunk) => {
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

    let stickerCategory: StickerCategory = 'reminder';
    if (/(urgente|urgent|asap|cr[ií]tic|hoy|entrega|deadline|pitch|deploy|enviar)/i.test(lower)) {
      stickerCategory = 'urgent';
    } else if (/(cita|reuni[oó]n|meeting|call|llamada|doctor|dentist|m[eé]dico)/i.test(lower) || dueTime) {
      stickerCategory = 'appointment';
    } else if (/(relax|chill|sin prisa|ordenar|later|despu[eé]s|cuando pueda|opcional)/i.test(lower)) {
      stickerCategory = 'chill';
    } else if (/(meta|goal|terminar|logro|celebrar|estrenar|lanzar)/i.test(lower)) {
      stickerCategory = 'celebrate';
    }

    return {
      text: chunk.slice(0, 90),
      dueTime,
      stickerCategory,
      targetDateKeys: extractTargetDateKeys(chunk, currentDateKey),
    };
  });
}

function buildFallbackAdvice(tasks: any[], lang: string, waterGlasses = 0, holidayName?: string): string {
  const urgent = (tasks || []).filter((t: any) => t.stickerCategory === 'urgent' && !t.completed);
  const chill = (tasks || []).filter((t: any) => t.stickerCategory === 'chill' && !t.completed);

  if (holidayName && (tasks || []).length > 0) {
    return lang === 'es'
      ? `¡Por mis bigotes! Hoy es ${holidayName} y tienes ${tasks.length} notas. Prioricé tus ${urgent.length} urgentes 🔥 para que termines rápido y descanses.`
      : `Hold my whiskers! It's ${holidayName} and you have ${tasks.length} notes. I moved your ${urgent.length} urgent 🔥 tasks up so you can finish fast and rest!`;
  }

  const waterTipEs = waterGlasses === 0 ? ' ¡Y toma tu primer vaso de agua 💧!' : '';
  const waterTipEn = waterGlasses === 0 ? ' Also grab your first glass of water 💧!' : '';

  return lang === 'es'
    ? `¡Miau! Puse tus ${urgent.length} tareas urgentes 🔥 primero y dejé ${chill.length} tareas Relax 🍵 para después.${waterTipEs}`
    : `Meow! I placed your ${urgent.length} Urgent 🔥 tasks at the top and softened ${chill.length} Chill 🍵 ones.${waterTipEn}`;
}

export default async (req: Request, _context: Context) => {
  const headers = { 'Content-Type': 'application/json' };
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), { status: 405, headers });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const mode =
      body.mode === 'parse_tasks'
        ? 'parse_tasks'
        : body.mode === 'deliverable_help'
        ? 'deliverable_help'
        : 'prioritize';
    const lang = body.lang === 'es' ? 'es' : 'en';
    const holidayName = typeof body.holidayName === 'string' ? body.holidayName.slice(0, 60) : undefined;
    const waterGlasses = Number(body.waterGlasses || 0);

    // Recorte estricto de entrada para proteger créditos y tokens
    const safeTasks = Array.isArray(body.tasks)
      ? body.tasks.slice(0, 12).map((t: any) => ({
          text: String(t.text || '').slice(0, 80),
          dueTime: t.dueTime ? String(t.dueTime).slice(0, 5) : undefined,
          completed: Boolean(t.completed),
          stickerCategory: t.stickerCategory || 'reminder',
        }))
      : [];

    const rawText = typeof body.rawText === 'string' ? body.rawText.trim().slice(0, 400) : '';
    const currentDateKey =
      typeof body.currentDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.currentDateKey)
        ? body.currentDateKey
        : undefined;

    // Netlify AI Gateway inyecta automáticamente GEMINI_API_KEY y GOOGLE_GEMINI_BASE_URL
    const ai = new GoogleGenAI({});
    const MODELS_TO_TRY = ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];

    const generateTextWithGateway = async (prompt: string, maxOutputTokens: number): Promise<string> => {
      let lastErr: any = null;
      for (const modelName of MODELS_TO_TRY) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: { maxOutputTokens },
          });
          const out = (response.text || '').trim();
          if (out) return out;
        } catch (err: any) {
          lastErr = err;
          console.error(`[ai-cat-brain] ${modelName} error:`, err?.message || err);
        }
      }
      throw lastErr || new Error('Empty AI Gateway response');
    };

    const buildReliableSearchUrl = (query: string, idx: number): string => {
      const q = encodeURIComponent(query.trim().slice(0, 120));
      if (idx === 0) return `https://scholar.google.com/scholar?q=${q}`;
      if (idx === 2) return `https://${lang === 'es' ? 'es' : 'en'}.wikipedia.org/w/index.php?search=${q}`;
      return `https://www.google.com/search?q=${q}`;
    };

    if (mode === 'parse_tasks') {
      if (!rawText) {
        return new Response(JSON.stringify({ tasks: [], catAdvice: '' }), { status: 200, headers });
      }

      try {
        const prompt = `You are Mochi, a proactive cozy orange cat planner assistant.
Current open date in the planner: ${currentDateKey || 'unspecified'}.
Extract up to 6 actionable tasks from the user's note below.
If a task mentions another day/date (e.g. "el 30", "Dec 30", "mañana") OR a recurring weekday (e.g. "todos los viernes", "every Friday in December"), include all matching future dates in "targetDateKeys":["YYYY-MM-DD",...] (within that month, max 6 dates). Otherwise return [].
Return ONLY raw valid JSON (no markdown fences) with this exact shape:
{"tasks":[{"text":"short task","dueTime":"HH:MM or empty","stickerCategory":"urgent|appointment|reminder|chill|celebrate","targetDateKeys":["YYYY-MM-DD"]}],"catAdvice":"1 short cute sentence in ${lang === 'es' ? 'Spanish' : 'English'}"}
User note: "${rawText}"`;

        const text = await generateTextWithGateway(prompt, 420);
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const tasks: ParsedTaskDraft[] = Array.isArray(parsed.tasks)
            ? parsed.tasks
                .slice(0, 6)
                .filter((item: any) => item && typeof item.text === 'string' && item.text.trim())
                .map((item: any) => {
                  const cleanText = item.text.trim().slice(0, 90);
                  const aiDates: string[] = Array.isArray(item.targetDateKeys)
                    ? item.targetDateKeys
                        .filter(
                          (d: any) =>
                            typeof d === 'string' &&
                            /^\d{4}-\d{2}-\d{2}$/.test(d.trim()) &&
                            d.trim() !== currentDateKey
                        )
                        .map((d: string) => d.trim())
                        .slice(0, 6)
                    : [];
                  const fallbackDates = extractTargetDateKeys(cleanText, currentDateKey);
                  const mergedDates = aiDates.length > 0 ? aiDates : fallbackDates;
                  return {
                    text: cleanText,
                    dueTime:
                      typeof item.dueTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.dueTime.trim())
                        ? item.dueTime.trim()
                        : undefined,
                    stickerCategory: VALID_CATEGORIES.includes(item.stickerCategory)
                      ? item.stickerCategory
                      : 'reminder',
                    targetDateKeys: mergedDates,
                  };
                })
            : [];

          if (tasks.length > 0) {
            return new Response(
              JSON.stringify({
                tasks,
                catAdvice:
                  typeof parsed.catAdvice === 'string' && parsed.catAdvice.trim()
                    ? parsed.catAdvice.trim()
                    : lang === 'es'
                    ? `¡Miau! Organicé ${tasks.length} tareas con sus horarios y stickers por ti 🐾`
                    : `Meow! I organized ${tasks.length} tasks with times and Smart Stickers for you 🐾`,
              }),
              { status: 200, headers }
            );
          }
        }
      } catch {
        // Cae al analizador local sin romper la experiencia
      }

      const fallbackTasks = fallbackParseNaturalTasks(rawText, currentDateKey);
      return new Response(
        JSON.stringify({
          tasks: fallbackTasks,
          catAdvice:
            lang === 'es'
              ? `¡Miau! Convertí tu nota en ${fallbackTasks.length} tareas etiquetadas con Smart Stickers 🐾`
              : `Meow! I turned your note into ${fallbackTasks.length} Smart Sticker tasks 🐾`,
        }),
        { status: 200, headers }
      );
    }

    if (mode === 'deliverable_help') {
      const taskTitle = typeof body.taskTitle === 'string' ? body.taskTitle.trim().slice(0, 120) : '';
      const userContext = typeof body.userContext === 'string' ? body.userContext.trim().slice(0, 220) : '';
      const topic = userContext ? `${taskTitle} — ${userContext}` : taskTitle;

      try {
        const prompt = `You are Mochi, a smart and helpful cozy cat work/study assistant.
The user needs concrete, tailored help starting this specific deliverable: "${topic}".
Do NOT give generic boilerplate — tailor every step, source, and outline specifically to "${topic}".
Reply strictly in ${lang === 'es' ? 'Spanish' : 'English'}.
Return ONLY raw valid JSON (no markdown fences) with this exact shape:
{"steps":["specific step 1","specific step 2","specific step 3"],"sources":[{"title":"concrete resource or topic name","summary":"1 specific sentence on what useful info is there","searchQuery":"exact 3-6 word search query to find real articles or docs"}],"outline":"specific 4-line starter outline tailored to this topic","catNote":"1 cute encouraging sentence mentioning the topic"}`;

        const text = await generateTextWithGateway(prompt, 750);
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
            return new Response(
              JSON.stringify({
                steps: parsed.steps.slice(0, 3).map((s: any) => String(s).slice(0, 180)),
                sources: Array.isArray(parsed.sources)
                  ? parsed.sources.slice(0, 3).map((src: any, idx: number) => {
                      const title = String(src?.title || 'Reference').slice(0, 90);
                      const query = String(src?.searchQuery || `${title} ${topic}`).trim();
                      return {
                        title,
                        summary: String(src?.summary || '').slice(0, 180),
                        url: buildReliableSearchUrl(query, idx),
                      };
                    })
                  : [],
                outline: String(parsed.outline || '').slice(0, 500),
                catNote: String(parsed.catNote || '').slice(0, 180),
              }),
              { status: 200, headers }
            );
          }
        }
      } catch (err: any) {
        console.error('[ai-cat-brain] deliverable_help fallback:', err?.message || err);
      }

      const encodedTopic = encodeURIComponent(topic);
      const fallbackDeliverable =
        lang === 'es'
          ? {
              steps: [
                `Define el objetivo central y alcance de "${taskTitle}" en 2 líneas.`,
                `Reúne 3 referencias concretas sobre "${userContext || taskTitle}" y extrae 2 ideas clave de cada una.`,
                'Redacta el borrador siguiendo la estructura base y revisa conclusiones.',
              ],
              sources: [
                {
                  title: 'Google Scholar — Artículos y papers',
                  summary: `Explora artículos revisados sobre "${topic}".`,
                  url: `https://scholar.google.com/scholar?q=${encodedTopic}`,
                },
                {
                  title: 'Guías prácticas y plantillas',
                  summary: `Busca ejemplos reales y plantillas aplicadas a "${topic}".`,
                  url: `https://www.google.com/search?q=${encodeURIComponent(`${topic} plantilla guia`)}`,
                },
                {
                  title: 'Referencias en Wikipedia / Documentación',
                  summary: `Consulta conceptos clave y terminología de "${topic}".`,
                  url: `https://es.wikipedia.org/w/index.php?search=${encodedTopic}`,
                },
              ],
              outline: `1. Introducción y objetivo de ${taskTitle}\n2. Desarrollo / Hallazgos clave sobre ${userContext || taskTitle}\n3. Conclusiones y próximos pasos`,
              catNote: '¡Miau! Con esta base y enlaces ya venciste la hoja en blanco, ¡tú puedes! 🐾',
            }
          : {
              steps: [
                `Define the core objective and scope of "${taskTitle}" in 2 lines.`,
                `Gather 3 concrete references about "${userContext || taskTitle}" and note 2 key takeaways from each.`,
                'Draft each section using the starter outline below and polish the summary.',
              ],
              sources: [
                {
                  title: 'Google Scholar — Research Papers',
                  summary: `Browse peer-reviewed articles about "${topic}".`,
                  url: `https://scholar.google.com/scholar?q=${encodedTopic}`,
                },
                {
                  title: 'Practical Guides & Templates',
                  summary: `Explore real-world examples and templates for "${topic}".`,
                  url: `https://www.google.com/search?q=${encodeURIComponent(`${topic} guide template`)}`,
                },
                {
                  title: 'Wikipedia / Reference Docs',
                  summary: `Review core terminology and concepts for "${topic}".`,
                  url: `https://en.wikipedia.org/w/index.php?search=${encodedTopic}`,
                },
              ],
              outline: `1. Introduction & Goal of ${taskTitle}\n2. Key Findings on ${userContext || taskTitle}\n3. Summary & Next Actions`,
              catNote: 'Meow! Blank page defeated — click any link below to jump right in! 🐾',
            };

      return new Response(JSON.stringify(fallbackDeliverable), { status: 200, headers });
    }

    // mode === 'prioritize'
    try {
      const prompt = `You are Mochi, a cute fluffy orange cat assistant in a work planner.
Reply strictly in ${lang === 'es' ? 'Spanish' : 'English'} in at most 2 short sentences (max 38 words total).
Holiday: ${holidayName || 'None'}. Water logged: ${waterGlasses}/8 glasses.
Tasks: ${JSON.stringify(safeTasks)}
Give a warm, actionable tip on which urgent/timed sticker task to tackle first, mention if water is 0, and playfully tease if working on a holiday.`;

      const adviceText = await generateTextWithGateway(prompt, 180);
      if (adviceText) {
        return new Response(JSON.stringify({ catAdvice: adviceText }), { status: 200, headers });
      }
    } catch (err: any) {
      console.error('[ai-cat-brain] prioritize fallback:', err?.message || err);
    }

    return new Response(
      JSON.stringify({ catAdvice: buildFallbackAdvice(safeTasks, lang, waterGlasses, holidayName) }),
      { status: 200, headers }
    );
  } catch {
    return new Response(
      JSON.stringify({
        catAdvice: 'Purr~ I sorted your tasks by your Smart Stickers! Urgent ones are shining at the top! 🐾',
      }),
      { status: 200, headers }
    );
  }
};

// Rate Limit oficial de Netlify para proteger tus créditos contra spam o bots
export const config: Config = {
  path: '/api/ai-cat-brain',
  rateLimit: {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
    action: 'rate_limit',
  },
};

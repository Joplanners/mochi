import type { Config, Context } from '@netlify/functions';
import { GoogleGenAI } from '@google/genai';

type StickerCategory = 'urgent' | 'appointment' | 'reminder' | 'chill' | 'celebrate';

interface ParsedTaskDraft {
  text: string;
  dueTime?: string;
  stickerCategory: StickerCategory;
}

const VALID_CATEGORIES: StickerCategory[] = ['urgent', 'appointment', 'reminder', 'chill', 'celebrate'];

// Respaldo determinista si se prueba sin IA o se alcanza el rate limit
function fallbackParseNaturalTasks(rawText: string): ParsedTaskDraft[] {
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

    // Soporta Netlify AI Gateway automáticamente (sin API Key manual) o GEMINI_API_KEY si el usuario la define
    const manualKey = process.env.GEMINI_API_KEY;
    const ai = manualKey ? new GoogleGenAI({ apiKey: manualKey }) : new GoogleGenAI({});
    const model = 'gemini-flash-lite-latest';

    if (mode === 'parse_tasks') {
      if (!rawText) {
        return new Response(JSON.stringify({ tasks: [], catAdvice: '' }), { status: 200, headers });
      }

      try {
        const prompt = `You are Mochi, a cozy orange cat planner assistant.
Extract up to 6 actionable tasks from the user's note below.
Return ONLY valid JSON with this exact shape:
{"tasks":[{"text":"short task","dueTime":"HH:MM or empty","stickerCategory":"urgent|appointment|reminder|chill|celebrate"}],"catAdvice":"1 short cute sentence in ${lang === 'es' ? 'Spanish' : 'English'}"}
User note: "${rawText}"`;

        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            maxOutputTokens: 260,
            responseMimeType: 'application/json',
          },
        });

        const text = (response.text || '').trim();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const tasks: ParsedTaskDraft[] = Array.isArray(parsed.tasks)
            ? parsed.tasks
                .slice(0, 6)
                .filter((item: any) => item && typeof item.text === 'string' && item.text.trim())
                .map((item: any) => ({
                  text: item.text.trim().slice(0, 90),
                  dueTime:
                    typeof item.dueTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.dueTime.trim())
                      ? item.dueTime.trim()
                      : undefined,
                  stickerCategory: VALID_CATEGORIES.includes(item.stickerCategory)
                    ? item.stickerCategory
                    : 'reminder',
                }))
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

      const fallbackTasks = fallbackParseNaturalTasks(rawText);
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
      const topic = userContext ? `${taskTitle} (${userContext})` : taskTitle;

      try {
        const prompt = `You are Mochi, a helpful cozy cat work/study assistant.
The user needs help starting this deliverable: "${topic}".
Reply strictly in ${lang === 'es' ? 'Spanish' : 'English'}.
Return ONLY valid JSON with this exact shape:
{"steps":["step 1","step 2","step 3"],"sources":[{"title":"reputable source or keyword","summary":"1 short sentence on what to look for there"}],"outline":"short 3-line starter outline","catNote":"1 cute encouraging sentence"}
Provide 3 concise steps and 3 helpful academic/industry sources or reference types.`;

        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            maxOutputTokens: 320,
            responseMimeType: 'application/json',
          },
        });

        const text = (response.text || '').trim();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
            return new Response(
              JSON.stringify({
                steps: parsed.steps.slice(0, 3).map((s: any) => String(s).slice(0, 140)),
                sources: Array.isArray(parsed.sources)
                  ? parsed.sources.slice(0, 3).map((src: any) => ({
                      title: String(src?.title || 'Reference').slice(0, 80),
                      summary: String(src?.summary || '').slice(0, 160),
                    }))
                  : [],
                outline: String(parsed.outline || '').slice(0, 400),
                catNote: String(parsed.catNote || '').slice(0, 160),
              }),
              { status: 200, headers }
            );
          }
        }
      } catch {
        // Fallback inteligente local
      }

      const fallbackDeliverable =
        lang === 'es'
          ? {
              steps: [
                `Define el objetivo central y alcance de "${taskTitle}" en 2 líneas.`,
                'Reúne 3 fuentes confiables y extrae 2 datos clave de cada una.',
                'Redacta el borrador siguiendo la estructura base y revisa conclusiones.',
              ],
              sources: [
                { title: 'Google Scholar / Artículos revisados', summary: `Busca revisiones recientes sobre ${topic} para respaldar tus argumentos.` },
                { title: 'Documentación oficial / Guías técnicas', summary: 'Útil para definiciones exactas, estándares y ejemplos verificados.' },
                { title: 'Casos prácticos o estudios recientes', summary: 'Aporta ejemplos reales que hacen tu entrega más clara y convincente.' },
              ],
              outline: `1. Introducción y objetivo de ${taskTitle}\n2. Desarrollo / Hallazgos clave con fuentes\n3. Conclusiones y próximos pasos`,
              catNote: '¡Miau! Con esta base ya venciste la hoja en blanco, ¡tú puedes! 🐾',
            }
          : {
              steps: [
                `Define the core objective and scope of "${taskTitle}" in 2 lines.`,
                'Gather 3 reliable references and note 2 key takeaways from each.',
                'Draft each section using the starter outline below and polish the summary.',
              ],
              sources: [
                { title: 'Google Scholar / Peer-reviewed papers', summary: `Search recent overviews on ${topic} to back up your main claims.` },
                { title: 'Official Docs / Reference Handbooks', summary: 'Best for accurate terminology, benchmarks, and verified frameworks.' },
                { title: 'Recent Case Studies / Reports', summary: 'Adds concrete real-world examples that make your deliverable stand out.' },
              ],
              outline: `1. Introduction & Goal of ${taskTitle}\n2. Key Findings & Evidence\n3. Summary & Next Actions`,
              catNote: 'Meow! Blank page defeated — start with step 1 and build momentum! 🐾',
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

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { maxOutputTokens: 180 },
      });

      if (response.text?.trim()) {
        return new Response(JSON.stringify({ catAdvice: response.text.trim() }), { status: 200, headers });
      }
    } catch {
      // Cae al consejo determinista local sin error visible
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

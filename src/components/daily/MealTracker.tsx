import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Clock, Utensils } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

type MealId = 'breakfast' | 'lunch' | 'snack' | 'dinner';

type MealSchedule = Record<MealId, string>;

const SCHEDULE_KEY = 'mochi_meal_schedule_v1';
const DEFAULT_SCHEDULE: MealSchedule = {
  breakfast: '08:30',
  lunch: '13:00',
  snack: '17:00',
  dinner: '20:30',
};

function loadMealSchedule(): MealSchedule {
  try {
    const raw = localStorage.getItem(SCHEDULE_KEY);
    if (!raw) return DEFAULT_SCHEDULE;
    return { ...DEFAULT_SCHEDULE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SCHEDULE;
  }
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

interface MealTrackerProps {
  lang: Language;
  dateKey: string;
  mealsLogged: string[];
  onToggleMeal: (mealId: string) => void;
}

export const MealTracker: React.FC<MealTrackerProps> = ({
  lang,
  dateKey,
  mealsLogged,
  onToggleMeal,
}) => {
  const t = TRANSLATIONS[lang];
  const [schedule, setSchedule] = useState<MealSchedule>(loadMealSchedule);
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const updateScheduleTime = (mealId: MealId, time: string) => {
    const next = { ...schedule, [mealId]: time };
    setSchedule(next);
    try {
      localStorage.setItem(SCHEDULE_KEY, JSON.stringify(next));
    } catch {
      // Ignorar si storage no está disponible
    }
  };

  const localTodayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const isToday = dateKey === localTodayKey;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // Determina si una comida ya pasó su ventana horaria en el día de Hoy (ej. desayuno > 12:00 o >3h después)
  const isMealPassed = (mealId: MealId): boolean => {
    if (!isToday || mealsLogged.includes(mealId)) return false;
    const schedMin = toMinutes(schedule[mealId]);
    if (mealId === 'breakfast') {
      return nowMinutes >= Math.max(12 * 60, schedMin + 180);
    }
    return nowMinutes >= schedMin + 180;
  };

  // Pregunta sutil según la hora local del dispositivo (ej. "¿Ya desayunaste?")
  const activePromptMeal = isToday
    ? t.mealOptions.find((meal) => {
        const id = meal.id as MealId;
        if (mealsLogged.includes(id) || isMealPassed(id)) return false;
        const schedMin = toMinutes(schedule[id]);
        return nowMinutes >= schedMin - 30 && nowMinutes < schedMin + 180;
      })
    : undefined;

  const handleMealClick = (mealId: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const willActivate = !mealsLogged.includes(mealId);
    onToggleMeal(mealId);

    // Micro-confeti puntual justo sobre el botón de comida al marcarla
    if (willActivate) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      confetti({
        particleCount: 22,
        spread: 48,
        startVelocity: 22,
        scalar: 0.72,
        origin: { x, y },
      });
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
        <p className="text-xs font-bold text-stone-600 dark:text-purple-200 flex items-center gap-1">
          <Utensils className="w-4 h-4 text-orange-500" /> {t.mealsLabel}
        </p>

        <button
          type="button"
          onClick={() => {
            SoundService.playSoftClick();
            setEditingSchedule((v) => !v);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-xl bg-amber-100/90 dark:bg-purple-900/70 text-[#5C3A21] dark:text-amber-200 border border-[#5C3A21]/30 dark:border-amber-400/50 hover:scale-105 transition"
        >
          <Clock className="w-3 h-3" /> {t.mealScheduleBtn}
        </button>
      </div>

      {/* Aviso sutil según la hora local del dispositivo */}
      {activePromptMeal && (
        <p className="mb-2 text-[11px] font-extrabold text-orange-700 dark:text-amber-300 bg-amber-50 dark:bg-[#13111C] px-3 py-1.5 rounded-xl border border-amber-200 dark:border-purple-800">
          🐱 {t.mealPromptPrefix} {activePromptMeal.label} ({schedule[activePromptMeal.id as MealId]})?
        </p>
      )}

      {/* Editor rápido de horarios diarios (se replica automáticamente todos los días) */}
      {editingSchedule && (
        <div className="mb-3 p-2.5 rounded-2xl bg-amber-50/80 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800 space-y-2">
          <p className="text-[10px] font-bold text-stone-500 dark:text-purple-300">{t.mealScheduleHint}</p>
          <div className="grid grid-cols-2 gap-2">
            {t.mealOptions.map((meal) => {
              const id = meal.id as MealId;
              return (
                <label key={id} className="flex items-center justify-between gap-1 text-[11px] font-bold">
                  <span className="truncate">{meal.label}</span>
                  <input
                    type="time"
                    value={schedule[id]}
                    onChange={(e) => updateScheduleTime(id, e.target.value)}
                    className="px-1.5 py-0.5 rounded-lg border border-[#5C3A21]/40 dark:border-amber-400/60 bg-white dark:bg-[#1E1B2E] text-[11px] font-bold"
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {t.mealOptions.map((meal) => {
          const id = meal.id as MealId;
          const active = mealsLogged.includes(id);
          const passed = isMealPassed(id);

          return (
            <button
              key={id}
              type="button"
              onClick={(e) => handleMealClick(id, e)}
              title={passed ? t.mealPassedTooltip : `${meal.label} • ${schedule[id]}`}
              className={`px-3 py-1.5 rounded-xl border-2 text-xs font-bold transition inline-flex items-center gap-1.5 ${
                active
                  ? 'bg-amber-300 border-[#5C3A21] dark:border-amber-400 text-[#5C3A21] shadow-[2px_2px_0px_#5C3A21]'
                  : passed
                  ? 'bg-stone-100/70 dark:bg-[#13111C]/60 border-stone-200 dark:border-purple-900 text-stone-400 dark:text-stone-500 line-through opacity-75 hover:opacity-100'
                  : 'bg-stone-50 dark:bg-[#13111C] border-stone-200 dark:border-purple-800 text-stone-600 dark:text-stone-300 hover:border-[#5C3A21] dark:hover:border-amber-400'
              }`}
            >
              <span>{meal.label}</span>
              <span className="text-[10px] opacity-70 font-mono">{schedule[id]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

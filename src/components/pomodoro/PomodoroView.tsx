import React from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { PomodoroController } from '../../hooks/usePomodoro';
import { KawaiiCard } from '../ui/KawaiiCard';
import { KawaiiButton } from '../ui/KawaiiButton';

interface PomodoroViewProps {
  lang: Language;
  pomodoro: PomodoroController;
  focusedTaskTitle?: string | null;
  onClearFocusedTask?: () => void;
}

export const PomodoroView: React.FC<PomodoroViewProps> = ({
  lang,
  pomodoro,
  focusedTaskTitle,
  onClearFocusedTask,
}) => {
  const t = TRANSLATIONS[lang].pomodoro;
  const {
    totalSeconds,
    remainingSeconds,
    isRunning,
    isCompleted,
    sessionsCompleted,
    formattedClock,
    selectDuration,
    adjustMinutes,
    toggleRunning,
    reset,
  } = pomodoro;

  const elapsedSeconds = totalSeconds - remainingSeconds;
  const progressRatio = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;
  const progressAngle = progressRatio * 360;
  const ringCircumference = 2 * Math.PI * 110;

  return (
    <KawaiiCard padding="lg" className="pb-10 mb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-2xl font-black text-[#5C3A21] dark:text-amber-200">{t.title}</h2>
          <p className="text-xs sm:text-sm font-semibold text-stone-600 dark:text-purple-200 mt-0.5">
            {t.subtitle}
          </p>
        </div>

        <div className="px-3.5 py-1.5 rounded-2xl bg-amber-100 dark:bg-purple-900/70 border-2 border-[#5C3A21] dark:border-amber-400 text-xs font-extrabold">
          🍅 {t.sessionsToday}: <span className="text-orange-600 dark:text-amber-300">{sessionsCompleted}</span>
        </div>
      </div>

      {focusedTaskTitle && (
        <div className="mb-4 px-4 py-2.5 rounded-2xl bg-amber-100/90 dark:bg-[#13111C] border-2 border-[#5C3A21] dark:border-amber-400 flex items-center justify-between gap-2">
          <p className="text-xs sm:text-sm font-black text-[#5C3A21] dark:text-amber-200 truncate">
            🎯 {t.focusingOn}: <span className="font-bold text-[#4A2E1B] dark:text-amber-50">{focusedTaskTitle}</span>
          </p>
          {onClearFocusedTask && (
            <button
              type="button"
              onClick={onClearFocusedTask}
              className="text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 shrink-0"
            >
              {t.clearFocus}
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col items-center">
        <div className="relative w-[260px] h-[260px] flex items-center justify-center">
          <svg viewBox="0 0 260 260" className="absolute inset-0 w-full h-full">
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = ((i * 30 - 90) * Math.PI) / 180;
              const x1 = 130 + Math.cos(angle) * 98;
              const y1 = 130 + Math.sin(angle) * 98;
              const x2 = 130 + Math.cos(angle) * 104;
              const y2 = 130 + Math.sin(angle) * 104;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="stroke-amber-300 dark:stroke-purple-700"
                />
              );
            })}

            <circle
              cx="130"
              cy="130"
              r="110"
              fill="none"
              strokeWidth="10"
              className="stroke-amber-100 dark:stroke-[#13111C]"
            />

            <circle
              cx="130"
              cy="130"
              r="110"
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringCircumference * (1 - progressRatio)}
              transform="rotate(-90 130 130)"
              className="stroke-orange-400 dark:stroke-amber-400 transition-all duration-300 ease-linear"
            />

            <g
              style={{
                transformOrigin: '130px 130px',
                transform: `rotate(${progressAngle}deg)`,
                transition: 'transform 300ms linear',
              }}
            >
              <circle
                cx="130"
                cy="20"
                r="9"
                className="fill-pink-500 stroke-white dark:stroke-[#13111C]"
                strokeWidth="3"
              />
            </g>
          </svg>

          <FluffyOrangeCat
            mood={isCompleted ? 'celebrating' : 'idle'}
            size={156}
            eyeTrackAngle={isCompleted ? undefined : progressAngle}
          />
        </div>

        {/* Reloj digital debajo de Mochi */}
        <div className="mt-4 flex items-center gap-3 px-6 py-3 rounded-3xl bg-[#140d18] dark:bg-[#13111C] border-4 border-[#5C3A21] dark:border-amber-400 shadow-[4px_4px_0px_#5C3A21] dark:shadow-[4px_4px_0px_#7C3AED]">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => adjustMinutes(-5)}
            aria-label="-5"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-amber-200 transition"
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="text-center min-w-[130px]">
            <div className="text-4xl sm:text-5xl font-black font-mono tracking-wider text-amber-300 tabular-nums">
              {formattedClock}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-100/60">
              {t.customMinutes}
            </span>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => adjustMinutes(5)}
            aria-label="+5"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-amber-200 transition"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs font-bold text-stone-500 dark:text-purple-200">
          {isCompleted
            ? t.completedSubtitle
            : isRunning
            ? t.statusRunning
            : remainingSeconds < totalSeconds
            ? t.statusPaused
            : t.statusIdle}
        </p>

        {/* Presets unificados con la paleta Mochi */}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <KawaiiButton
            variant={totalSeconds === 25 * 60 ? 'active' : 'soft'}
            onClick={() => selectDuration(25 * 60)}
          >
            {t.presets.focus25}
          </KawaiiButton>
          <KawaiiButton
            variant={totalSeconds === 50 * 60 ? 'active' : 'soft'}
            onClick={() => selectDuration(50 * 60)}
          >
            {t.presets.deep50}
          </KawaiiButton>
          <KawaiiButton
            variant={totalSeconds === 5 * 60 ? 'active' : 'soft'}
            onClick={() => selectDuration(5 * 60)}
          >
            {t.presets.break5}
          </KawaiiButton>
          <KawaiiButton
            variant={totalSeconds === 15 ? 'active' : 'soft'}
            onClick={() => selectDuration(15)}
          >
            ✨ {t.presets.demo15}
          </KawaiiButton>
        </div>

        {isCompleted ? (
          <div className="mt-5 w-full max-w-md p-4 rounded-3xl bg-amber-50 dark:bg-[#13111C] border-2 border-[#5C3A21] dark:border-amber-400 text-center space-y-3">
            <p className="text-base font-black text-[#5C3A21] dark:text-amber-200 flex items-center justify-center gap-1.5">
              <Sparkles className="w-5 h-5 text-orange-500" /> {t.completedTitle}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <KawaiiButton variant="secondary" size="md" onClick={() => selectDuration(5 * 60, true)}>
                {t.startBreakBtn}
              </KawaiiButton>
              <KawaiiButton variant="primary" size="md" onClick={() => selectDuration(25 * 60, true)}>
                {t.startAnotherBtn}
              </KawaiiButton>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-3">
            <KawaiiButton variant="primary" size="md" onClick={toggleRunning}>
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" /> {t.pauseBtn}
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> {t.startBtn}
                </>
              )}
            </KawaiiButton>

            <KawaiiButton variant="secondary" size="md" onClick={reset}>
              <RotateCcw className="w-4 h-4" /> {t.resetBtn}
            </KawaiiButton>
          </div>
        )}
      </div>
    </KawaiiCard>
  );
};

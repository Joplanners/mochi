import React from 'react';
import { HOLIDAYS, TRANSLATIONS } from '../../i18n/translations';
import { DaySummary, Language } from '../../types/planner.types';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

interface MonthlyCalendarProps {
  year: number;
  month: number;
  lang: Language;
  daySummaries: Record<string, DaySummary>;
  onChangeMonth: (newYear: number, newMonth: number) => void;
  onSelectDay: (dateKey: string, seedChristmasIfEmpty?: boolean) => void;
}

export const MonthlyCalendar: React.FC<MonthlyCalendarProps> = ({
  year,
  month,
  lang,
  daySummaries,
  onChangeMonth,
  onSelectDay,
}) => {
  const t = TRANSLATIONS[lang];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayWeek = new Date(year, month, 1).getDay();

  const formatDateKey = (dayNum: number) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(dayNum).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  const getHoliday = (dayNum: number) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(dayNum).padStart(2, '0');
    return HOLIDAYS.find((h) => h.monthDay === `${m}-${d}`);
  };

  const goPrevMonth = () => {
    if (month === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, month - 1);
  };

  const goNextMonth = () => {
    if (month === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, month + 1);
  };

  return (
    <div className="bg-[#FFFDF9] dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 rounded-3xl p-5 shadow-[8px_8px_0px_#5C3A21] dark:shadow-[8px_8px_0px_#7C3AED] transition-colors">
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={goPrevMonth}
          className="p-2 rounded-2xl bg-orange-100 dark:bg-purple-900/70 border-2 border-[#5C3A21] dark:border-amber-400 hover:scale-105 transition"
        >
          <ChevronLeft className="w-5 h-5 text-[#5C3A21] dark:text-amber-300" />
        </button>

        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-black text-[#5C3A21] dark:text-amber-200">
            {t.months[month]} {year}
          </h2>
          <div className="flex justify-center gap-2 mt-1">
            <button
              onClick={() => {
                onChangeMonth(year, 11);
                onSelectDay(`${year}-12-25`, true);
              }}
              className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 border border-pink-300 dark:border-pink-500 hover:scale-105 transition"
            >
              {t.christmasShortcut}
            </button>
          </div>
        </div>

        <button
          onClick={goNextMonth}
          className="p-2 rounded-2xl bg-orange-100 dark:bg-purple-900/70 border-2 border-[#5C3A21] dark:border-amber-400 hover:scale-105 transition"
        >
          <ChevronRight className="w-5 h-5 text-[#5C3A21] dark:text-amber-300" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-2 text-center">
        {t.weekHeaders.map((w) => (
          <div key={w} className="text-xs font-extrabold uppercase text-orange-800/70 dark:text-purple-300 py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: firstDayWeek }).map((_, idx) => (
          <div key={`empty-${idx}`} className="h-16 sm:h-24 rounded-2xl bg-stone-100/50 dark:bg-white/5" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const dateKey = formatDateKey(dayNum);
          const holiday = getHoliday(dayNum);
          const isDay15 = dayNum === 15;
          const summary = daySummaries[dateKey];

          return (
            <button
              key={dateKey}
              onClick={() => onSelectDay(dateKey)}
              className={`group relative h-16 sm:h-24 p-1.5 sm:p-2 rounded-2xl border-2 text-left transition flex flex-col justify-between hover:-translate-y-1 ${
                holiday
                  ? 'bg-gradient-to-br from-pink-100 to-amber-100 dark:from-pink-950 dark:to-purple-900 border-pink-400 shadow-[3px_3px_0px_#F472B6]'
                  : isDay15
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-orange-400 shadow-[3px_3px_0px_#FB923C]'
                  : 'bg-white dark:bg-[#13111C] border-stone-300 dark:border-purple-800 hover:border-[#5C3A21] dark:hover:border-amber-400'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-base sm:text-lg font-black text-[#5C3A21] dark:text-amber-100">{dayNum}</span>
                {isDay15 && <Sparkles className="w-4 h-4 text-orange-500 animate-spin" />}
              </div>

              <div className="flex flex-col gap-1 w-full min-w-0">
                {summary && (summary.taskCount > 0 || summary.waterGlasses > 0) && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {summary.taskCount > 0 && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-amber-200 dark:bg-purple-800 text-[#5C3A21] dark:text-amber-100">
                        {summary.urgentCount > 0 ? '🔥' : '📝'} {summary.taskCount}
                      </span>
                    )}
                    {summary.waterGlasses === 8 && (
                      <span className="text-[10px] font-extrabold px-1 rounded-md bg-sky-200 dark:bg-sky-900 text-sky-900 dark:text-sky-200">
                        💧2L
                      </span>
                    )}
                  </div>
                )}

                {holiday && (
                  <span className="text-[10px] sm:text-xs font-extrabold leading-tight px-1.5 py-0.5 rounded-lg bg-pink-500 text-white truncate">
                    🎉 {lang === 'es' ? holiday.nameEs : holiday.nameEn}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

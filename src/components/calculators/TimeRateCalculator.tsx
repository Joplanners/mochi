import React, { useEffect, useState } from 'react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';

interface TimeRateCalculatorProps {
  lang: Language;
  onSummaryChange: (summary: string) => void;
}

export const TimeRateCalculator: React.FC<TimeRateCalculatorProps> = ({ lang, onSummaryChange }) => {
  const tr = TRANSLATIONS[lang].calculators.time;
  const [hours, setHours] = useState<number>(16);
  const [hourlyRate, setHourlyRate] = useState<number>(35);
  const [bufferPct, setBufferPct] = useState<number>(20);
  const [hoursPerDay, setHoursPerDay] = useState<number>(6);

  const totalHours = Math.max(0, hours) * (1 + Math.max(0, bufferPct) / 100);
  const estimatedDays = hoursPerDay > 0 ? totalHours / hoursPerDay : 0;
  const totalBudget = totalHours * Math.max(0, hourlyRate);

  useEffect(() => {
    onSummaryChange(
      `⏱️ ${tr.totalHours}: ${totalHours.toFixed(1)}h (${estimatedDays.toFixed(1)} d) | ${tr.totalBudget}: $${totalBudget.toFixed(2)}`
    );
  }, [totalHours, estimatedDays, totalBudget, tr, onSummaryChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: tr.hours, val: hours, set: setHours },
          { label: tr.hourlyRate, val: hourlyRate, set: setHourlyRate },
          { label: tr.buffer, val: bufferPct, set: setBufferPct },
          { label: tr.hoursPerDay, val: hoursPerDay, set: setHoursPerDay },
        ].map((field) => (
          <label key={field.label} className="text-xs font-extrabold">
            {field.label}
            <input
              type="number"
              min={0}
              value={field.val}
              onChange={(e) => field.set(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800">
          <p className="text-[11px] font-bold text-stone-500 dark:text-purple-300">{tr.totalHours}</p>
          <p className="text-xl font-black text-[#5C3A21] dark:text-amber-200">{totalHours.toFixed(1)} h</p>
        </div>
        <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/50 border-2 border-purple-300 dark:border-purple-700">
          <p className="text-[11px] font-bold text-purple-700 dark:text-purple-300">{tr.estimatedDays}</p>
          <p className="text-xl font-black text-purple-900 dark:text-purple-200">{estimatedDays.toFixed(1)}</p>
        </div>
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-700">
          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">{tr.totalBudget}</p>
          <p className="text-xl font-black text-emerald-800 dark:text-emerald-200">${totalBudget.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

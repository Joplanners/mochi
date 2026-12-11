import React, { useEffect, useState } from 'react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

interface PrintCalculatorProps {
  lang: Language;
  onSummaryChange: (summary: string) => void;
}

export const PrintCalculator: React.FC<PrintCalculatorProps> = ({ lang, onSummaryChange }) => {
  const p = TRANSLATIONS[lang].calculators.print;
  const [docPages, setDocPages] = useState<number>(48);
  const [copies, setCopies] = useState<number>(3);
  const [pagesPerSide, setPagesPerSide] = useState<number>(1);
  const [duplex, setDuplex] = useState<boolean>(true);
  const [costPerSheet, setCostPerSheet] = useState<number>(0.12);

  const pagesPerPhysicalSheet = Math.max(1, pagesPerSide) * (duplex ? 2 : 1);
  const sheetsPerCopy = Math.ceil(Math.max(0, docPages) / pagesPerPhysicalSheet);
  const totalSheets = sheetsPerCopy * Math.max(0, copies);
  const reams = totalSheets / 500;
  const totalCost = totalSheets * Math.max(0, costPerSheet);

  useEffect(() => {
    onSummaryChange(
      `🖨️ ${p.totalSheets}: ${totalSheets} (${reams.toFixed(2)} ${p.reams}) | ${p.totalCost}: $${totalCost.toFixed(2)}`
    );
  }, [totalSheets, reams, totalCost, p, onSummaryChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="text-xs font-extrabold">
          {p.docPages}
          <input
            type="number"
            min={1}
            value={docPages}
            onChange={(e) => setDocPages(Number(e.target.value))}
            className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
          />
        </label>
        <label className="text-xs font-extrabold">
          {p.copies}
          <input
            type="number"
            min={1}
            value={copies}
            onChange={(e) => setCopies(Number(e.target.value))}
            className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
          />
        </label>
        <label className="text-xs font-extrabold">
          {p.pagesPerSide}
          <select
            value={pagesPerSide}
            onChange={(e) => setPagesPerSide(Number(e.target.value))}
            className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
          >
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={4}>4</option>
          </select>
        </label>
        <label className="text-xs font-extrabold">
          {p.costPerSheet}
          <input
            type="number"
            min={0}
            step="0.01"
            value={costPerSheet}
            onChange={(e) => setCostPerSheet(Number(e.target.value))}
            className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
          />
        </label>
      </div>

      <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-extrabold">
        <input
          type="checkbox"
          checked={duplex}
          onChange={(e) => {
            SoundService.playSoftClick();
            setDuplex(e.target.checked);
          }}
          className="w-4 h-4 accent-orange-500"
        />
        {p.duplex}
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800">
          <p className="text-[11px] font-bold text-stone-500 dark:text-purple-300">{p.totalSheets}</p>
          <p className="text-xl font-black text-[#5C3A21] dark:text-amber-200">{totalSheets}</p>
        </div>
        <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-300 dark:border-sky-700">
          <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300">{p.reams}</p>
          <p className="text-xl font-black text-sky-900 dark:text-sky-200">{reams.toFixed(2)}</p>
        </div>
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-700">
          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">{p.totalCost}</p>
          <p className="text-xl font-black text-emerald-800 dark:text-emerald-200">${totalCost.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

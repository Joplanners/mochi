import React, { useEffect, useState } from 'react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

interface BoxCalculatorProps {
  lang: Language;
  onSummaryChange: (summary: string) => void;
}

export const BoxCalculator: React.FC<BoxCalculatorProps> = ({ lang, onSummaryChange }) => {
  const b = TRANSLATIONS[lang].calculators.box;
  const [unit, setUnit] = useState<'cm' | 'mm'>('cm');
  const [length, setLength] = useState<number>(15);
  const [width, setWidth] = useState<number>(10);
  const [height, setHeight] = useState<number>(8);
  const [flap, setFlap] = useState<number>(1.5);

  const toCm = (v: number) => (unit === 'mm' ? v / 10 : v);
  const toMm = (v: number) => (unit === 'cm' ? v * 10 : v);

  const lCm = Math.max(0, toCm(length));
  const wCm = Math.max(0, toCm(width));
  const hCm = Math.max(0, toCm(height));
  const fCm = Math.max(0, toCm(flap));

  // Área de cartón plano (6 caras + margen aproximado de pestañas)
  const rawAreaCm2 = 2 * (lCm * wCm + lCm * hCm + wCm * hCm);
  const flapAreaCm2 = 2 * fCm * (lCm + wCm + hCm);
  const totalAreaCm2 = rawAreaCm2 + flapAreaCm2;
  const volumeCm3 = lCm * wCm * hCm;

  const convertedStr =
    unit === 'cm'
      ? `${Math.round(toMm(length))} × ${Math.round(toMm(width))} × ${Math.round(toMm(height))} mm`
      : `${lCm.toFixed(1)} × ${wCm.toFixed(1)} × ${hCm.toFixed(1)} cm`;

  useEffect(() => {
    onSummaryChange(
      `📦 Box: ${lCm.toFixed(1)}×${wCm.toFixed(1)}×${hCm.toFixed(1)} cm (${Math.round(lCm * 10)}×${Math.round(wCm * 10)}×${Math.round(hCm * 10)} mm) | ${b.surfaceArea}: ${totalAreaCm2.toFixed(1)} cm² | ${b.volume}: ${(volumeCm3 / 1000).toFixed(2)} L`
    );
  }, [lCm, wCm, hCm, totalAreaCm2, volumeCm3, b, onSummaryChange]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-xs font-extrabold">{b.unitLabel}:</span>
        {(['cm', 'mm'] as const).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => {
              SoundService.playSoftClick();
              setUnit(u);
            }}
            className={`px-3 py-1 rounded-xl border-2 text-xs font-black uppercase transition ${
              unit === u
                ? 'bg-[#5C3A21] dark:bg-amber-400 text-amber-100 dark:text-[#13111C] border-[#5C3A21] dark:border-amber-400'
                : 'bg-white dark:bg-[#13111C] border-stone-300 dark:border-purple-800'
            }`}
          >
            {u}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: b.length, val: length, set: setLength },
          { label: b.width, val: width, set: setWidth },
          { label: b.height, val: height, set: setHeight },
          { label: b.flap, val: flap, set: setFlap },
        ].map((field) => (
          <label key={field.label} className="text-xs font-extrabold">
            {field.label} ({unit})
            <input
              type="number"
              min={0}
              step="0.5"
              value={field.val}
              onChange={(e) => field.set(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800">
          <p className="text-[11px] font-bold text-stone-500 dark:text-purple-300">{b.convertedDims}</p>
          <p className="text-base font-black text-[#5C3A21] dark:text-amber-200 mt-0.5">{convertedStr}</p>
        </div>
        <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-300 dark:border-sky-700">
          <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300">{b.surfaceArea}</p>
          <p className="text-lg font-black text-sky-900 dark:text-sky-200">
            {totalAreaCm2.toFixed(1)} cm²
            <span className="block text-[10px] font-bold opacity-75">
              ({Math.round(totalAreaCm2 * 100)} mm²)
            </span>
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/50 border-2 border-purple-300 dark:border-purple-700">
          <p className="text-[11px] font-bold text-purple-700 dark:text-purple-300">{b.volume}</p>
          <p className="text-lg font-black text-purple-900 dark:text-purple-200">
            {Math.round(volumeCm3)} cm³
            <span className="block text-[10px] font-bold opacity-75">
              ({(volumeCm3 / 1000).toFixed(2)} L)
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

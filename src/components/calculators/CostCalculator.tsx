import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

interface CostItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
}

interface CostCalculatorProps {
  lang: Language;
  onSummaryChange: (summary: string) => void;
}

export const CostCalculator: React.FC<CostCalculatorProps> = ({ lang, onSummaryChange }) => {
  const c = TRANSLATIONS[lang].calculators.costs;
  const [items, setItems] = useState<CostItem[]>([
    { id: 'c1', name: 'Cardstock / Paper', qty: 10, unitPrice: 1.5 },
    { id: 'c2', name: 'Packaging', qty: 5, unitPrice: 2.0 },
  ]);
  const [marginPct, setMarginPct] = useState<number>(30);
  const [taxPct, setTaxPct] = useState<number>(0);

  const baseCost = items.reduce((sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.unitPrice), 0);
  const netProfit = baseCost * (Math.max(0, marginPct) / 100);
  const subtotal = baseCost + netProfit;
  const suggestedPrice = subtotal * (1 + Math.max(0, taxPct) / 100);

  useEffect(() => {
    onSummaryChange(
      `💰 ${c.baseCost}: $${baseCost.toFixed(2)} | ${c.suggestedPrice}: $${suggestedPrice.toFixed(2)} | ${c.netProfit}: $${netProfit.toFixed(2)}`
    );
  }, [baseCost, suggestedPrice, netProfit, c, onSummaryChange]);

  const updateItem = (id: string, patch: Partial<CostItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
            <input
              type="text"
              value={item.name}
              onChange={(e) => updateItem(item.id, { name: e.target.value })}
              placeholder={c.itemPlaceholder}
              className="col-span-6 px-3 py-1.5 rounded-xl border-2 border-[#5C3A21]/40 dark:border-purple-700 bg-white dark:bg-[#13111C] text-xs font-bold"
            />
            <input
              type="number"
              min={0}
              value={item.qty}
              onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) })}
              title={c.qty}
              className="col-span-2 px-2 py-1.5 rounded-xl border-2 border-[#5C3A21]/40 dark:border-purple-700 bg-white dark:bg-[#13111C] text-xs font-bold text-center"
            />
            <input
              type="number"
              min={0}
              step="0.5"
              value={item.unitPrice}
              onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) })}
              title={c.unitPrice}
              className="col-span-3 px-2 py-1.5 rounded-xl border-2 border-[#5C3A21]/40 dark:border-purple-700 bg-white dark:bg-[#13111C] text-xs font-bold text-right"
            />
            <button
              type="button"
              onClick={() => {
                SoundService.playSoftClick();
                setItems((prev) => prev.filter((it) => it.id !== item.id));
              }}
              className="col-span-1 p-1 text-stone-400 hover:text-red-500 flex justify-center"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => {
            SoundService.playSoftClick();
            setItems((prev) => [...prev, { id: `c-${Date.now()}`, name: '', qty: 1, unitPrice: 0 }]);
          }}
          className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-purple-900/70 border-2 border-[#5C3A21] dark:border-amber-400 hover:scale-105 transition"
        >
          <Plus className="w-3.5 h-3.5" /> {c.addItem}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-extrabold">
          {c.margin}
          <input
            type="number"
            min={0}
            value={marginPct}
            onChange={(e) => setMarginPct(Number(e.target.value))}
            className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
          />
        </label>
        <label className="text-xs font-extrabold">
          {c.tax}
          <input
            type="number"
            min={0}
            value={taxPct}
            onChange={(e) => setTaxPct(Number(e.target.value))}
            className="mt-1 w-full px-3 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800">
          <p className="text-[11px] font-bold text-stone-500 dark:text-purple-300">{c.baseCost}</p>
          <p className="text-xl font-black text-[#5C3A21] dark:text-amber-200">${baseCost.toFixed(2)}</p>
        </div>
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-700">
          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">{c.suggestedPrice}</p>
          <p className="text-xl font-black text-emerald-800 dark:text-emerald-200">${suggestedPrice.toFixed(2)}</p>
        </div>
        <div className="p-3 rounded-2xl bg-orange-50 dark:bg-purple-950/60 border-2 border-orange-300 dark:border-amber-400/60">
          <p className="text-[11px] font-bold text-orange-700 dark:text-amber-300">{c.netProfit}</p>
          <p className="text-xl font-black text-orange-800 dark:text-amber-200">${netProfit.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

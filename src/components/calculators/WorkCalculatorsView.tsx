import React, { useCallback, useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { SoundService } from '../../services/sound.service';
import { KawaiiCard } from '../ui/KawaiiCard';
import { KawaiiButton } from '../ui/KawaiiButton';
import { CostCalculator } from './CostCalculator';
import { BoxCalculator } from './BoxCalculator';
import { PrintCalculator } from './PrintCalculator';
import { TimeRateCalculator } from './TimeRateCalculator';

type CalcTab = 'costs' | 'box' | 'print' | 'time';

interface WorkCalculatorsViewProps {
  lang: Language;
  onSaveCalculationToDay: (summary: string) => Promise<string>;
  onOpenSavedDay: (dateKey: string) => void;
}

export const WorkCalculatorsView: React.FC<WorkCalculatorsViewProps> = ({
  lang,
  onSaveCalculationToDay,
  onOpenSavedDay,
}) => {
  const t = TRANSLATIONS[lang].calculators;
  const [activeTab, setActiveTab] = useState<CalcTab>('costs');
  const [currentSummary, setCurrentSummary] = useState<string>('');
  const [savedDateKey, setSavedDateKey] = useState<string | null>(null);

  const handleSummaryChange = useCallback((summary: string) => {
    setCurrentSummary(summary);
    setSavedDateKey(null);
  }, []);

  const handleSave = async () => {
    if (!currentSummary) return;
    SoundService.playCookieCrunch();
    const targetKey = await onSaveCalculationToDay(currentSummary);
    setSavedDateKey(targetKey);
  };

  const tabs: { id: CalcTab; label: string }[] = [
    { id: 'costs', label: t.tabs.costs },
    { id: 'box', label: t.tabs.box },
    { id: 'print', label: t.tabs.print },
    { id: 'time', label: t.tabs.time },
  ];

  return (
    <KawaiiCard padding="lg" className="space-y-5 mb-24">
      <div className="flex flex-wrap items-center gap-4">
        <div className="shrink-0 bg-amber-100/80 dark:bg-[#13111C] rounded-2xl p-1 border-2 border-amber-300 dark:border-amber-400">
          <FluffyOrangeCat mood="happy" size={70} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-black text-[#5C3A21] dark:text-amber-200">{t.title}</h2>
          <p className="text-xs sm:text-sm font-bold text-orange-800/85 dark:text-purple-200 mt-0.5">
            {t.mochiIntro}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {tabs.map((tab) => (
          <KawaiiButton
            key={tab.id}
            variant={activeTab === tab.id ? 'active' : 'soft'}
            onClick={() => {
              SoundService.playSoftClick();
              setActiveTab(tab.id);
              setSavedDateKey(null);
            }}
            className="w-full py-2.5"
          >
            {tab.label}
          </KawaiiButton>
        ))}
      </div>

      <div className="p-4 rounded-2xl bg-amber-50/40 dark:bg-[#13111C]/70 border-2 border-amber-200 dark:border-purple-800">
        {activeTab === 'costs' && <CostCalculator lang={lang} onSummaryChange={handleSummaryChange} />}
        {activeTab === 'box' && <BoxCalculator lang={lang} onSummaryChange={handleSummaryChange} />}
        {activeTab === 'print' && <PrintCalculator lang={lang} onSummaryChange={handleSummaryChange} />}
        {activeTab === 'time' && <TimeRateCalculator lang={lang} onSummaryChange={handleSummaryChange} />}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs font-mono text-stone-500 dark:text-purple-200 truncate max-w-md">
          {currentSummary}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <KawaiiButton variant={savedDateKey ? 'active' : 'primary'} onClick={handleSave}>
            {savedDateKey ? (
              <>
                <Check className="w-4 h-4" /> {t.savedToast} {savedDateKey}
              </>
            ) : (
              t.saveToDayBtn
            )}
          </KawaiiButton>

          {savedDateKey && (
            <KawaiiButton
              variant="secondary"
              onClick={() => {
                SoundService.playSoftClick();
                onOpenSavedDay(savedDateKey);
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" /> {t.viewSavedDayBtn}
            </KawaiiButton>
          )}
        </div>
      </div>
    </KawaiiCard>
  );
};

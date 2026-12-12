import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { CatMood, DayData, GuideStep, Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { Minimize2, Sparkles, FastForward } from 'lucide-react';
import { MochiNotification } from './MochiNotification';

interface CatAssistantDockProps {
  lang: Language;
  step: GuideStep;
  customMessage: string | null;
  mood: CatMood;
  dayData: DayData | null;
  holidayTitle?: string;
  onConfirmDayDone: () => void;
  onSkipGuide: () => void;
  onOpenDeliverableHelper?: (taskTitle: string) => void;
}

export const CatAssistantDock: React.FC<CatAssistantDockProps> = ({
  lang,
  step,
  customMessage,
  mood,
  dayData,
  holidayTitle,
  onConfirmDayDone,
  onSkipGuide,
  onOpenDeliverableHelper,
}) => {
  const [isMinimized, setIsMinimized] = useState(false);

  // Estado compartido de Notificación Michi para que minimizar/expandir jamás reinicie alertas descartadas ni silencio
  const [alertsMuted, setAlertsMuted] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [acknowledgedSig, setAcknowledgedSig] = useState<string>('');

  const t = TRANSLATIONS[lang];
  const displayMessage = customMessage || t.catGuide[step];

  const handleDismissAlert = (id: string) => {
    setDismissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleDismissAll = (ids: string[]) => {
    setDismissedIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const sharedNotifProps = {
    lang,
    dayData,
    holidayTitle,
    alertsMuted,
    dismissedIds,
    acknowledgedSig,
    onToggleMute: () => setAlertsMuted((m) => !m),
    onDismissAlert: handleDismissAlert,
    onDismissAll: handleDismissAll,
    onAcknowledgeSig: setAcknowledgedSig,
    onOpenDeliverableHelper,
  };

  if (isMinimized) {
    return (
      <div className="fixed bottom-16 right-4 z-40 flex items-end gap-2">
        <MochiNotification {...sharedNotifProps} compact />
        <button
          onClick={() => setIsMinimized(false)}
          title={t.openAssistant}
          className="group relative p-2 rounded-full bg-amber-100 dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 shadow-[4px_4px_0px_#5C3A21] dark:shadow-[4px_4px_0px_#7C3AED] hover:scale-105 transition"
        >
          <FluffyOrangeCat mood={mood} size={68} />
          <span className="absolute -top-2 -left-2 bg-pink-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-bounce">
            Miau!
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-14 sm:bottom-4 inset-x-0 z-40 px-4 pointer-events-none flex justify-center">
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="pointer-events-auto max-w-2xl w-full bg-[#FFFDF9]/95 dark:bg-[#1E1B2E]/95 backdrop-blur border-4 border-[#5C3A21] dark:border-amber-400 rounded-3xl p-3 sm:p-4 shadow-[6px_6px_0px_#5C3A21] dark:shadow-[6px_6px_0px_#7C3AED] flex items-center gap-4"
      >
        <div className="shrink-0 bg-amber-100/80 dark:bg-[#13111C] rounded-2xl p-1 border-2 border-amber-300 dark:border-amber-400">
          <FluffyOrangeCat mood={mood} size={86} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-orange-200 dark:bg-purple-900 text-[#5C3A21] dark:text-amber-200">
              <Sparkles className="w-3.5 h-3.5" /> Mochi AI Companion
            </span>

            <div className="flex items-center gap-1.5">
              <MochiNotification {...sharedNotifProps} />

              {step !== 'FREE_MODE' && (
                <button
                  onClick={onSkipGuide}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 dark:text-stone-300 hover:text-stone-800 px-2 py-0.5 rounded-lg hover:bg-stone-100 dark:hover:bg-white/10 transition"
                >
                  <FastForward className="w-3.5 h-3.5" /> {t.skipGuide}
                </button>
              )}
              <button
                onClick={() => setIsMinimized(true)}
                title={t.minimizeCat}
                className="text-stone-400 hover:text-stone-700 dark:hover:text-white p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-white/10 transition"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={displayMessage}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-sm sm:text-base font-medium text-[#4A2E1B] dark:text-amber-50 leading-snug"
            >
              {displayMessage}
            </motion.p>
          </AnimatePresence>

          {step === 'ASK_FINISHED' && (
            <div className="mt-2.5 flex items-center gap-2">
              <button
                onClick={onConfirmDayDone}
                className="px-4 py-1.5 rounded-full bg-gradient-to-r from-orange-400 to-pink-400 text-white text-xs sm:text-sm font-bold shadow hover:scale-105 transition"
              >
                {t.yesThatIsAll}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

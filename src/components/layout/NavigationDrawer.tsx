import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, Calculator, Music2, ShieldCheck, Timer, X } from 'lucide-react';
import { AppView, Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { SoundService } from '../../services/sound.service';

interface NavigationDrawerProps {
  isOpen: boolean;
  lang: Language;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenPrivacy: () => void;
  onClose: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  lang,
  activeView,
  onSelectView,
  onOpenPrivacy,
  onClose,
}) => {
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const items: { id: AppView; icon: React.ReactNode; label: string; desc: string }[] = [
    {
      id: 'planner',
      icon: <CalendarDays className="w-5 h-5 text-orange-500" />,
      label: t.nav.planner,
      desc: t.nav.plannerDesc,
    },
    {
      id: 'pomodoro',
      icon: <Timer className="w-5 h-5 text-pink-500" />,
      label: t.nav.pomodoro,
      desc: t.nav.pomodoroDesc,
    },
    {
      id: 'calculators',
      icon: <Calculator className="w-5 h-5 text-emerald-500" />,
      label: t.nav.calculators,
      desc: t.nav.calculatorsDesc,
    },
    {
      id: 'vibe',
      icon: <Music2 className="w-5 h-5 text-purple-500" />,
      label: t.nav.vibe,
      desc: t.nav.vibeDesc,
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex"
        >
          <motion.aside
            initial={{ x: -320 }}
            animate={{ x: 0 }}
            exit={{ x: -320 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-80 max-w-[85vw] h-full bg-[#FFFDF9] dark:bg-[#1E1B2E] text-[#4A2E1B] dark:text-amber-50 border-r-4 border-[#5C3A21] dark:border-amber-400 p-5 flex flex-col justify-between shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <FluffyOrangeCat mood="happy" size={46} />
                  <div>
                    <h2 className="text-base font-black text-[#5C3A21] dark:text-amber-200">{t.menuTitle}</h2>
                    <p className="text-[11px] font-bold text-stone-500 dark:text-purple-300">{t.menuSubtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl text-[#5C3A21] dark:text-amber-200 hover:bg-stone-200 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-2.5">
                {items.map((item) => {
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        SoundService.playSoftClick();
                        onSelectView(item.id);
                        onClose();
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl border-2 transition flex items-start gap-3 ${
                        isActive
                          ? 'bg-amber-100 dark:bg-purple-900/70 border-[#5C3A21] dark:border-amber-400 shadow-[3px_3px_0px_#5C3A21] dark:shadow-[3px_3px_0px_#7C3AED]'
                          : 'bg-white dark:bg-[#13111C] border-stone-200 dark:border-purple-800 hover:border-[#5C3A21] dark:hover:border-amber-400'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">{item.icon}</div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-[#5C3A21] dark:text-amber-100">{item.label}</p>
                        <p className="text-xs font-medium text-stone-500 dark:text-purple-200/80 leading-snug mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-stone-200 dark:border-purple-800/70">
              <button
                type="button"
                onClick={() => {
                  SoundService.playSoftClick();
                  onClose();
                  onOpenPrivacy();
                }}
                className="w-full py-2 px-3 rounded-xl bg-amber-50 dark:bg-[#13111C] hover:bg-amber-100 dark:hover:bg-purple-900/60 border border-[#5C3A21]/30 dark:border-purple-700 text-xs font-extrabold text-[#5C3A21] dark:text-amber-200 inline-flex items-center justify-center gap-1.5 transition"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> {t.privacyModal.btnLabel}
              </button>
              <p className="text-[11px] font-bold text-stone-400 dark:text-purple-300/70 text-center">
                🐾 {t.appTitle}
              </p>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

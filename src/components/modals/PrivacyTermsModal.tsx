import React, { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

interface PrivacyTermsModalProps {
  isOpen: boolean;
  lang: Language;
  onClose: () => void;
}

export const PrivacyTermsModal: React.FC<PrivacyTermsModalProps> = ({ isOpen, lang, onClose }) => {
  const p = TRANSLATIONS[lang].privacyModal;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={p.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full max-h-[85vh] overflow-y-auto bg-[#FFFDF9] dark:bg-[#1E1B2E] text-[#4A2E1B] dark:text-amber-50 border-4 border-[#5C3A21] dark:border-amber-400 rounded-3xl p-6 shadow-[8px_8px_0px_#5C3A21] dark:shadow-[8px_8px_0px_#7C3AED]"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg sm:text-xl font-black flex items-center gap-2 text-[#5C3A21] dark:text-amber-200">
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" /> {p.title}
          </h3>
          <button
            type="button"
            onClick={() => {
              SoundService.playSoftClick();
              onClose();
            }}
            aria-label={p.closeAria}
            className="p-1.5 rounded-xl text-[#5C3A21] dark:text-amber-200 hover:bg-stone-200 dark:hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="space-y-3 text-xs sm:text-sm leading-relaxed">
          {p.items.map((item, idx) => (
            <li
              key={idx}
              className="p-3 rounded-2xl bg-amber-50/70 dark:bg-[#13111C] border border-amber-200 dark:border-purple-800"
            >
              <span className="font-extrabold text-[#5C3A21] dark:text-amber-200">
                {item.icon} {item.strong}
              </span>{' '}
              <span className="text-stone-700 dark:text-purple-100">{item.text}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              SoundService.playSoftClick();
              onClose();
            }}
            className="px-5 py-2 rounded-2xl bg-orange-400 hover:bg-orange-500 text-white font-black text-sm border-2 border-[#5C3A21] dark:border-amber-300 shadow-[3px_3px_0px_#5C3A21] transition"
          >
            {p.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

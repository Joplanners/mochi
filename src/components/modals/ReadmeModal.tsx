import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

interface ReadmeModalProps {
  isOpen: boolean;
  lang: Language;
  onClose: () => void;
}

export const ReadmeModal: React.FC<ReadmeModalProps> = ({ isOpen, lang, onClose }) => {
  const r = TRANSLATIONS[lang].readme;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        SoundService.playSoftClick();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    SoundService.playSoftClick();
    onClose();
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full bg-[#FFFDF9] dark:bg-[#1E1B2E] text-[#4A2E1B] dark:text-amber-50 border-4 border-[#5C3A21] dark:border-amber-400 rounded-3xl p-6 shadow-[8px_8px_0px_#5C3A21] dark:shadow-[8px_8px_0px_#7C3AED]"
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-xl font-black text-[#5C3A21] dark:text-amber-200">{r.title}</h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label={r.closeAria}
            className="p-1.5 rounded-xl text-[#5C3A21] dark:text-amber-200 hover:bg-stone-200 dark:hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="space-y-2.5 text-sm text-[#4A2E1B] dark:text-amber-50 font-medium">
          {r.items.map((item) => (
            <li key={item.strong}>
              {item.icon} <strong>{item.strong}</strong> {item.text}
            </li>
          ))}
        </ul>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-2 rounded-2xl bg-orange-400 hover:bg-orange-500 text-white font-black text-sm border-2 border-[#5C3A21] dark:border-amber-300 shadow-[3px_3px_0px_#5C3A21] transition"
          >
            {r.gotIt}
          </button>
        </div>
      </div>
    </div>
  );
};

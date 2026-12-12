import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Check, ExternalLink, Sparkles, X } from 'lucide-react';
import { DeliverableHelpResult, Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { PlannerService } from '../../services/planner.service';
import { SoundService } from '../../services/sound.service';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { KawaiiButton } from '../ui/KawaiiButton';

interface DeliverableHelperModalProps {
  isOpen: boolean;
  lang: Language;
  taskTitle: string;
  onAppendToDiary: (snippet: string) => void;
  onClose: () => void;
}

export const DeliverableHelperModal: React.FC<DeliverableHelperModalProps> = ({
  isOpen,
  lang,
  taskTitle,
  onAppendToDiary,
  onClose,
}) => {
  const t = TRANSLATIONS[lang].deliverableModal;
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DeliverableHelpResult | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setResult(null);
    setSaved(false);
    setContext('');

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, taskTitle, onClose]);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    SoundService.playCookieCrunch();
    setLoading(true);
    setSaved(false);
    try {
      const data = await PlannerService.askDeliverableHelp(taskTitle, context, lang);
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    SoundService.playCookieCrunch();
    const sourcesText = result.sources
      .map((s) => `- ${s.title}: ${s.summary}${s.url ? ` (${s.url})` : ''}`)
      .join('\n');
    const snippet = `\n[${taskTitle}]\n${result.outline}\n${sourcesText}`;
    onAppendToDiary(snippet);
    setSaved(true);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full max-h-[88vh] overflow-y-auto bg-[#FFFDF9] dark:bg-[#1E1B2E] text-[#4A2E1B] dark:text-amber-50 border-4 border-[#5C3A21] dark:border-amber-400 rounded-3xl p-6 shadow-[8px_8px_0px_#5C3A21] dark:shadow-[8px_8px_0px_#7C3AED]"
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <FluffyOrangeCat mood={loading ? 'thinking' : 'happy'} size={44} />
            <h3 className="text-lg font-black text-[#5C3A21] dark:text-amber-200">{t.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#5C3A21] dark:text-amber-200 hover:bg-stone-200 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-amber-300">
            {t.taskLabel}
          </span>
          <p className="text-sm font-black text-[#5C3A21] dark:text-amber-100 mt-0.5">{taskTitle}</p>
        </div>

        <form onSubmit={handleGenerate} className="space-y-3 mb-4">
          <div>
            <label className="block text-xs font-extrabold mb-1 text-[#5C3A21] dark:text-amber-200">
              {t.contextLabel}
            </label>
            <input
              type="text"
              maxLength={220}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder={t.contextPlaceholder}
              className="w-full px-3.5 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-medium"
            />
          </div>

          <KawaiiButton type="submit" variant="primary" size="md" disabled={loading} className="w-full">
            <Sparkles className="w-4 h-4" />
            {loading ? t.generating : t.generateBtn}
          </KawaiiButton>
        </form>

        {result && (
          <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-white/10">
            {result.catNote && (
              <p className="text-xs font-bold text-orange-700 dark:text-amber-300 bg-orange-50 dark:bg-purple-950/60 p-2.5 rounded-xl">
                🐱 {result.catNote}
              </p>
            )}

            <div>
              <h4 className="text-xs font-black uppercase text-[#5C3A21] dark:text-amber-200 mb-1">
                {t.stepsTitle}
              </h4>
              <ol className="list-decimal list-inside space-y-1 text-xs font-medium">
                {result.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            {result.sources.length > 0 && (
              <div>
                <h4 className="text-xs font-black uppercase text-[#5C3A21] dark:text-amber-200 mb-1 flex items-center gap-1">
                  <BookOpenCheck className="w-3.5 h-3.5 text-purple-500" /> {t.sourcesTitle}
                </h4>
                <div className="space-y-1.5">
                  {result.sources.map((src, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white dark:bg-[#13111C] border border-stone-200 dark:border-purple-800 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-extrabold text-[#5C3A21] dark:text-amber-100">{src.title}</p>
                        {src.url && (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-purple-900/70 text-[#5C3A21] dark:text-amber-200 border border-[#5C3A21]/30 dark:border-amber-400/50 text-[10px] font-extrabold hover:scale-105 transition"
                          >
                            {lang === 'es' ? 'Abrir' : 'Open'} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-stone-600 dark:text-purple-200/80 mt-0.5">{src.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.outline && (
              <div>
                <h4 className="text-xs font-black uppercase text-[#5C3A21] dark:text-amber-200 mb-1">
                  {t.outlineTitle}
                </h4>
                <pre className="whitespace-pre-wrap font-sans text-xs p-2.5 rounded-xl bg-amber-50/70 dark:bg-[#13111C] border border-amber-200 dark:border-purple-800">
                  {result.outline}
                </pre>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <KawaiiButton variant={saved ? 'active' : 'primary'} onClick={handleSave} disabled={saved}>
                {saved ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> {t.savedToDiary}
                  </>
                ) : (
                  t.saveToDiaryBtn
                )}
              </KawaiiButton>
              <KawaiiButton variant="secondary" onClick={onClose}>
                {t.closeBtn}
              </KawaiiButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

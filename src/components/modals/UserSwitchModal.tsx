import React, { useEffect, useState } from 'react';
import { X, Lock, KeyRound, Cloud, Laptop, UserPlus, LogIn } from 'lucide-react';
import { PlannerService } from '../../services/planner.service';
import { Language, SyncMode } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

interface UserSwitchModalProps {
  isOpen: boolean;
  lang: Language;
  syncMode: SyncMode;
  cloudOnline: boolean;
  currentUserId: string;
  onConnectCloud: (userId: string, cloudOnline: boolean) => void;
  onUseLocalMode: () => void;
  onClose: () => void;
}

export const UserSwitchModal: React.FC<UserSwitchModalProps> = ({
  isOpen,
  lang,
  syncMode,
  cloudOnline,
  currentUserId,
  onConnectCloud,
  onUseLocalMode,
  onClose,
}) => {
  const a = TRANSLATIONS[lang].auth;
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [inputId, setInputId] = useState(syncMode === 'cloud' ? currentUserId : '');
  const [pinCode, setPinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mapError = (code?: string) => {
    switch (code) {
      case 'INVALID_ID':
        return a.errors.INVALID_ID;
      case 'INVALID_PIN':
        return a.errors.INVALID_PIN;
      case 'ID_TAKEN':
        return `${a.errors.ID_TAKEN_PREFIX} "${inputId.trim().toLowerCase()}" ${a.errors.ID_TAKEN_SUFFIX}`;
      case 'NOT_FOUND':
        return a.errors.NOT_FOUND;
      case 'WRONG_PIN':
        return a.errors.WRONG_PIN;
      default:
        return a.errors.GENERIC;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    SoundService.playSoftClick();

    const result =
      authTab === 'register'
        ? await PlannerService.registerCloudUser(inputId, pinCode)
        : await PlannerService.loginCloudUser(inputId, pinCode);

    setLoading(false);

    if (!result.ok || !result.userId) {
      setErrorMsg(mapError(result.code));
      return;
    }

    SoundService.playCookieCrunch();
    onConnectCloud(result.userId, Boolean(result.cloudOnline));
    onClose();
  };

  const handleLoadDemo = async () => {
    SoundService.playCookieCrunch();
    setLoading(true);
    const res = await PlannerService.loginCloudUser('mochi-demo', '1234');
    setLoading(false);
    onConnectCloud('mochi-demo', Boolean(res.cloudOnline));
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-md w-full bg-[#FFFDF9] dark:bg-[#1E1B2E] text-[#4A2E1B] dark:text-amber-50 border-4 border-[#5C3A21] dark:border-amber-400 rounded-3xl p-6 shadow-[8px_8px_0px_#5C3A21] dark:shadow-[8px_8px_0px_#7C3AED]"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-black flex items-center gap-2">
            <Cloud className="w-5 h-5 text-orange-500" /> {a.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-stone-200 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800 text-xs">
          <p className="font-extrabold flex items-center gap-1.5 text-[#5C3A21] dark:text-amber-200 mb-1">
            {syncMode === 'cloud' ? (
              <>
                <Cloud className={`w-4 h-4 ${cloudOnline ? 'text-emerald-500' : 'text-amber-500'}`} />
                {cloudOnline ? a.cloudActive : a.cloudLocalFallback} @{currentUserId}
              </>
            ) : (
              <>
                <Laptop className="w-4 h-4 text-sky-500" /> {a.localActive}
              </>
            )}
          </p>
          <p className="text-[11px] text-stone-600 dark:text-purple-200 leading-snug">
            {syncMode === 'cloud' && currentUserId === 'mochi-demo' ? a.demoReadOnlyNote : a.infoDesc}
          </p>
          {authTab === 'register' && syncMode === 'local' && (
            <p className="text-[11px] font-bold text-orange-700 dark:text-amber-300 mt-1">
              ✨ {a.migratedNote}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={() => {
              setAuthTab('login');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl border-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
              authTab === 'login'
                ? 'bg-[#5C3A21] dark:bg-amber-400 text-amber-100 dark:text-[#13111C] border-[#5C3A21] dark:border-amber-400'
                : 'bg-white dark:bg-[#13111C] border-stone-300 dark:border-purple-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" /> {a.tabLogin}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('register');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl border-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
              authTab === 'register'
                ? 'bg-[#5C3A21] dark:bg-amber-400 text-amber-100 dark:text-[#13111C] border-[#5C3A21] dark:border-amber-400'
                : 'bg-white dark:bg-[#13111C] border-stone-300 dark:border-purple-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> {a.tabRegister}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 mb-4">
          <div>
            <label className="block text-xs font-extrabold uppercase mb-1 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-orange-500" /> {a.idLabel}
            </label>
            <input
              type="text"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder={a.idPlaceholder}
              className="w-full px-3.5 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase mb-1 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5 text-pink-500" /> {a.pinLabel}
            </label>
            <input
              type="password"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="••••"
              className="w-full px-3.5 py-2 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-sm font-bold"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/50 p-2.5 rounded-xl border border-red-200 dark:border-red-800">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-orange-400 hover:bg-orange-500 disabled:opacity-60 text-white font-black text-sm border-2 border-[#5C3A21] shadow-[3px_3px_0px_#5C3A21] transition"
          >
            {loading ? '...' : authTab === 'register' ? a.submitRegister : a.submitLogin}
          </button>
        </form>

        <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-white/10">
          <button
            type="button"
            onClick={handleLoadDemo}
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-amber-100 dark:bg-purple-900/60 hover:bg-amber-200 dark:hover:bg-purple-800/80 border-2 border-[#5C3A21] dark:border-amber-400 text-xs font-extrabold transition"
          >
            {a.demoBtn}
          </button>

          {syncMode === 'cloud' && (
            <button
              type="button"
              onClick={() => {
                SoundService.playSoftClick();
                onUseLocalMode();
                onClose();
              }}
              className="w-full py-2 rounded-xl bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-xs font-bold text-stone-600 dark:text-stone-300 transition"
            >
              {a.backToLocalBtn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

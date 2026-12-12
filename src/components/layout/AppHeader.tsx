import React from 'react';
import {
  BookOpen,
  Cloud,
  Globe,
  Laptop,
  Menu,
  Moon,
  Music,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Language, SyncMode } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';
import { KawaiiButton } from '../ui/KawaiiButton';

interface AppHeaderProps {
  lang: Language;
  darkMode: boolean;
  musicOn: boolean;
  sfxOn: boolean;
  syncMode: SyncMode;
  cloudOnline: boolean;
  userId: string;
  activePomodoroClock?: string | null;
  onJumpToPomodoro?: () => void;
  onOpenMenu: () => void;
  onToggleDark: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onOpenReadme: () => void;
  onOpenUserModal: () => void;
  onToggleLang: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  lang,
  darkMode,
  musicOn,
  sfxOn,
  syncMode,
  cloudOnline,
  userId,
  activePomodoroClock,
  onJumpToPomodoro,
  onOpenMenu,
  onToggleDark,
  onToggleMusic,
  onToggleSfx,
  onOpenReadme,
  onOpenUserModal,
  onToggleLang,
}) => {
  const t = TRANSLATIONS[lang];

  return (
    <header className="max-w-5xl mx-auto pt-5 px-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <KawaiiButton
          variant="secondary"
          size="xs"
          onClick={() => {
            SoundService.playSoftClick();
            onOpenMenu();
          }}
          aria-label={t.menuTitle}
          className="p-2.5 rounded-2xl"
        >
          <Menu className="w-5 h-5" />
        </KawaiiButton>

        <div>
          <h1 className="text-xl sm:text-3xl font-black text-[#5C3A21] dark:text-amber-300 flex items-center gap-2">
            🐾 {t.appTitle}
          </h1>
          <p className="text-xs sm:text-sm font-bold text-orange-800/80 dark:text-purple-300">
            {t.appSubtitle}
          </p>
        </div>
      </div>

      {/* Todos los botones del header siguen estrictamente la paleta Mochi */}
      <div className="flex flex-wrap items-center gap-2">
        {activePomodoroClock && onJumpToPomodoro && (
          <KawaiiButton
            variant="primary"
            onClick={() => {
              SoundService.playSoftClick();
              onJumpToPomodoro();
            }}
            className="font-mono animate-pulse"
          >
            🍅 {activePomodoroClock}
          </KawaiiButton>
        )}

        <KawaiiButton
          variant="secondary"
          onClick={() => {
            SoundService.playSoftClick();
            onToggleDark();
          }}
        >
          {darkMode ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" /> {t.lightModeLabel}
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-orange-500" /> {t.darkModeLabel}
            </>
          )}
        </KawaiiButton>

        <KawaiiButton variant={musicOn ? 'soft' : 'secondary'} onClick={onToggleMusic}>
          <Music className="w-3.5 h-3.5" /> {musicOn ? t.musicOn : t.musicOff}
        </KawaiiButton>

        <KawaiiButton variant={sfxOn ? 'soft' : 'secondary'} onClick={onToggleSfx}>
          {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          {sfxOn ? t.sfxOn : t.sfxOff}
        </KawaiiButton>

        <KawaiiButton
          variant="secondary"
          onClick={() => {
            SoundService.playSoftClick();
            onOpenReadme();
          }}
        >
          <BookOpen className="w-4 h-4 text-orange-500" /> {t.readmeBtn}
        </KawaiiButton>

        <KawaiiButton
          variant={syncMode === 'cloud' ? 'soft' : 'secondary'}
          onClick={() => {
            SoundService.playSoftClick();
            onOpenUserModal();
          }}
        >
          {syncMode === 'cloud' ? (
            <>
              <span
                className={`w-2 h-2 rounded-full ${
                  cloudOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <Cloud className={`w-4 h-4 ${cloudOnline ? 'text-emerald-500' : 'text-orange-500'}`} /> @{userId}
            </>
          ) : (
            <>
              <Laptop className="w-4 h-4 text-orange-500" /> {t.userBtn}
            </>
          )}
        </KawaiiButton>

        <KawaiiButton
          variant="active"
          onClick={() => {
            SoundService.playSoftClick();
            onToggleLang();
          }}
        >
          <Globe className="w-4 h-4" /> {t.langToggle}
        </KawaiiButton>
      </div>
    </header>
  );
};

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  AppView,
  CatMood,
  DayData,
  DaySummary,
  GuideStep,
  Language,
  SyncMode,
} from './types/planner.types';
import { HOLIDAYS, TRANSLATIONS } from './i18n/translations';
import { CinematicIntro } from './components/intro/CinematicIntro';
import { AppHeader } from './components/layout/AppHeader';
import { NavigationDrawer } from './components/layout/NavigationDrawer';
import { CatAssistantDock } from './components/assistant/CatAssistantDock';
import { DeliverableHelperModal } from './components/assistant/DeliverableHelperModal';
import { MonthlyCalendar } from './components/calendar/MonthlyCalendar';
import { DailyWorkspace } from './components/daily/DailyWorkspace';
import { PomodoroView } from './components/pomodoro/PomodoroView';
import { WorkCalculatorsView } from './components/calculators/WorkCalculatorsView';
import { VibeVisualizerView } from './components/vibe/VibeVisualizerView';
import { VibeMiniPlayer } from './components/vibe/VibeMiniPlayer';
import { ReadmeModal } from './components/modals/ReadmeModal';
import { PrivacyTermsModal } from './components/modals/PrivacyTermsModal';
import { UserSwitchModal } from './components/modals/UserSwitchModal';
import { PlannerService } from './services/planner.service';
import { SoundService } from './services/sound.service';
import { usePomodoro } from './hooks/usePomodoro';
import { useVibeAudio } from './hooks/useVibeAudio';

const PREFS_KEY = 'mochi_prefs_v1';
const INTRO_SEEN_KEY = 'mochi_intro_seen_v1';

interface SavedPrefs {
  lang?: Language;
  darkMode?: boolean;
  syncMode?: SyncMode;
  userId?: string;
}

function readSavedPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const parsed: SavedPrefs = raw ? JSON.parse(raw) : {};
    // Limpia cualquier sesión antigua de perfiles demo eliminados
    if (parsed.userId === 'mochi-demo' || parsed.userId === 'judge-demo') {
      parsed.syncMode = 'local';
      parsed.userId = 'local';
    }
    return parsed;
  } catch {
    return {};
  }
}

function getLocalTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const App: React.FC = () => {
  const initialPrefs = readSavedPrefs();
  const [lang, setLang] = useState<Language>(initialPrefs.lang === 'es' ? 'es' : 'en');
  const [darkMode, setDarkMode] = useState<boolean>(Boolean(initialPrefs.darkMode));
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(INTRO_SEEN_KEY);
    } catch {
      return true;
    }
  });
  const [activeView, setActiveView] = useState<AppView>('planner');
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);

  const [syncMode, setSyncMode] = useState<SyncMode>(
    initialPrefs.syncMode === 'cloud' && initialPrefs.userId ? 'cloud' : 'local'
  );
  const [userId, setUserId] = useState<string>(
    initialPrefs.syncMode === 'cloud' && initialPrefs.userId ? initialPrefs.userId : 'local'
  );
  const [cloudOnline, setCloudOnline] = useState<boolean>(false);

  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [month, setMonth] = useState<number>(() => new Date().getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [currentDayData, setCurrentDayData] = useState<DayData | null>(null);
  const [todayData, setTodayData] = useState<DayData | null>(null);
  const [daySummaries, setDaySummaries] = useState<Record<string, DaySummary>>({});
  const [focusedTaskTitle, setFocusedTaskTitle] = useState<string | null>(null);

  const [guideStep, setGuideStep] = useState<GuideStep>('WELCOME');
  const [catMood, setCatMood] = useState<CatMood>('talking');
  const [customCatMsg, setCustomCatMsg] = useState<string | null>(null);
  const [msgSource, setMsgSource] = useState<'none' | 'holiday' | 'ai'>('none');

  const [musicOn, setMusicOn] = useState<boolean>(false);
  const [sfxOn, setSfxOn] = useState<boolean>(true);

  const [isReadmeOpen, setIsReadmeOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [deliverableTaskTitle, setDeliverableTaskTitle] = useState<string | null>(null);

  // El Pomodoro y Vibe Audio viven en hooks raíz para seguir activos al cambiar de vista
  const pomodoro = usePomodoro();
  const vibe = useVibeAudio(musicOn, setMusicOn);

  const t = TRANSLATIONS[lang];

  const getHolidayForDate = (dateKey: string) =>
    HOLIDAYS.find((h) => h.monthDay === dateKey.slice(5));

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, darkMode, syncMode, userId }));
    } catch {
      // Ignorar si storage no está disponible
    }
  }, [lang, darkMode, syncMode, userId]);

  useEffect(() => {
    PlannerService.loadMonthSummaries(userId, syncMode).then(({ summaries, cloudOnline: online }) => {
      setDaySummaries(summaries);
      setCloudOnline(online);
    });
    // Carga también el día de Hoy en segundo plano para que Notificación Michi vigile en todas las vistas
    const todayKey = getLocalTodayKey();
    PlannerService.loadDay(userId, todayKey, syncMode).then(setTodayData);
  }, [userId, syncMode]);

  useEffect(() => {
    if (!selectedDateKey || !currentDayData) return;
    const holiday = getHolidayForDate(selectedDateKey);

    if (msgSource === 'holiday' && holiday && currentDayData.tasks.length > 0) {
      setCustomCatMsg(lang === 'es' ? holiday.catSassyReactionEs : holiday.catSassyReactionEn);
    } else if (msgSource === 'ai') {
      PlannerService.askGeminiCatBrain(
        currentDayData.tasks,
        lang,
        holiday ? (lang === 'es' ? holiday.nameEs : holiday.nameEn) : undefined,
        currentDayData.waterGlasses
      ).then(setCustomCatMsg);
    }
  }, [lang]);

  useEffect(() => {
    if (!showIntro && guideStep === 'WELCOME') {
      const timer = setTimeout(() => {
        setGuideStep('PICK_DAY');
        setCatMood('idle');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [showIntro, guideStep]);

  const handleSelectDay = async (dateKey: string, seedChristmasIfEmpty = false) => {
    SoundService.playSoftClick();
    setSelectedDateKey(dateKey);
    let loaded = await PlannerService.loadDay(userId, dateKey, syncMode);

    // Si pulsa el atajo de Navidad y su 25 Dic está vacío, precargamos 1 tarea navideña para disparar la reacción
    if (seedChristmasIfEmpty && loaded.tasks.length === 0) {
      loaded = {
        ...loaded,
        tasks: [
          {
            id: `xmas-sample-${Date.now()}`,
            text: t.christmasSampleTask,
            dueTime: '11:00',
            completed: false,
            stickerId: 'stk-fire',
            stickerCategory: 'urgent',
          },
        ],
      };
      await PlannerService.saveDay(userId, loaded, syncMode);
      setDaySummaries((prev) => ({
        ...prev,
        [dateKey]: {
          dateKey,
          taskCount: loaded.tasks.length,
          urgentCount: 1,
          stickerCount: loaded.floatingStickers.length,
          waterGlasses: loaded.waterGlasses,
        },
      }));
    }

    setCurrentDayData(loaded);
    if (dateKey === getLocalTodayKey()) {
      setTodayData(loaded);
    }

    const holiday = getHolidayForDate(dateKey);
    if (holiday && holiday.monthDay === '02-14') {
      setCatMood('happy');
      setMsgSource('holiday');
      setCustomCatMsg(lang === 'es' ? holiday.catSassyReactionEs : holiday.catSassyReactionEn);
    } else if (holiday && loaded.tasks.length > 0) {
      setCatMood('shocked');
      setMsgSource('holiday');
      setCustomCatMsg(lang === 'es' ? holiday.catSassyReactionEs : holiday.catSassyReactionEn);
    } else {
      setCatMood('talking');
      setMsgSource('none');
      setCustomCatMsg(null);
      if (guideStep !== 'FREE_MODE') setGuideStep('ADD_ENTRY');
    }
  };

  const handleUpdateDay = async (updated: DayData, triggerStepAsk = false) => {
    setCurrentDayData(updated);
    if (updated.dateKey === getLocalTodayKey()) {
      setTodayData(updated);
    }
    setDaySummaries((prev) => ({
      ...prev,
      [updated.dateKey]: {
        dateKey: updated.dateKey,
        taskCount: updated.tasks.length,
        urgentCount: updated.tasks.filter((task) => task.stickerCategory === 'urgent' && !task.completed).length,
        stickerCount: updated.floatingStickers.length,
        waterGlasses: updated.waterGlasses,
      },
    }));

    await PlannerService.saveDay(userId, updated, syncMode);

    const holiday = getHolidayForDate(updated.dateKey);
    if (holiday && updated.tasks.length > 0) {
      setCatMood(holiday.monthDay === '02-14' ? 'happy' : 'shocked');
      setMsgSource('holiday');
      setCustomCatMsg(lang === 'es' ? holiday.catSassyReactionEs : holiday.catSassyReactionEn);
      if (triggerStepAsk && guideStep !== 'FREE_MODE') setGuideStep('ASK_FINISHED');
      return;
    }

    if (triggerStepAsk && guideStep !== 'FREE_MODE') {
      setMsgSource('none');
      setCustomCatMsg(null);
      setCatMood('happy');
      setGuideStep('ASK_FINISHED');
    }
  };

  const handleAppendSnippetToDay = async (snippet: string): Promise<string> => {
    const targetKey = selectedDateKey || getLocalTodayKey();
    const baseDay =
      currentDayData && currentDayData.dateKey === targetKey
        ? currentDayData
        : await PlannerService.loadDay(userId, targetKey, syncMode);
    const nextDiary = baseDay.diaryText ? `${baseDay.diaryText}\n${snippet}` : snippet;
    await handleUpdateDay({ ...baseDay, diaryText: nextDiary }, false);
    return targetKey;
  };

  const handleAskAiPrioritize = async () => {
    if (!currentDayData) return;
    setCatMood('thinking');
    const sorted = PlannerService.sortTasksBySmartStickers(currentDayData.tasks);
    const updated = { ...currentDayData, tasks: sorted };
    setCurrentDayData(updated);
    await PlannerService.saveDay(userId, updated, syncMode);

    const holiday = getHolidayForDate(currentDayData.dateKey);
    const holidayName = holiday ? (lang === 'es' ? holiday.nameEs : holiday.nameEn) : undefined;
    const advice = await PlannerService.askGeminiCatBrain(
      sorted,
      lang,
      holidayName,
      currentDayData.waterGlasses
    );
    setMsgSource('ai');
    setCustomCatMsg(advice);
    setCatMood('happy');
  };

  const handleMagicParseTasks = async (rawText: string) => {
    if (!currentDayData) return;
    setCatMood('thinking');
    const { tasks, catAdvice } = await PlannerService.parseNaturalTasks(
      rawText,
      lang,
      currentDayData.dateKey
    );
    if (tasks.length > 0) {
      const currentMonthPrefix = currentDayData.dateKey.slice(0, 7);
      const crossDayTargets = new Map<string, typeof tasks>();
      const scheduledLabels: string[] = [];

      const tasksForCurrentDay = tasks.map((item) => {
        const { targetDateKeys, ...baseTask } = item;
        const validTargets = (targetDateKeys || []).filter((k) => k && k !== currentDayData.dateKey);
        if (validTargets.length > 0) {
          const itemLabels: string[] = [];
          validTargets.forEach((targetDateKey) => {
            const list = crossDayTargets.get(targetDateKey) || [];
            list.push(item);
            crossDayTargets.set(targetDateKey, list);

            const shortDate = targetDateKey.startsWith(currentMonthPrefix)
              ? String(Number(targetDateKey.slice(8, 10)))
              : targetDateKey;
            if (!itemLabels.includes(shortDate)) itemLabels.push(shortDate);
            if (!scheduledLabels.includes(shortDate)) scheduledLabels.push(shortDate);
          });

          const crossNote =
            lang === 'es'
              ? ` (también lo coloqué el ${itemLabels.join(', ')} para recordarte)`
              : ` (also added on ${itemLabels.join(', ')} as a reminder)`;
          return {
            ...baseTask,
            text: baseTask.text.includes('(') ? baseTask.text : `${baseTask.text}${crossNote}`,
          };
        }
        return baseTask;
      });

      const mergedTasks = PlannerService.sortTasksBySmartStickers([
        ...currentDayData.tasks,
        ...tasksForCurrentDay,
      ]);
      await handleUpdateDay({ ...currentDayData, tasks: mergedTasks }, true);

      // IA Proactiva: replica automáticamente la entrega/recordatorio en cada fecha futura detectada
      for (const [targetKey, targetItems] of crossDayTargets.entries()) {
        const targetDay = await PlannerService.loadDay(userId, targetKey, syncMode);
        const existingTexts = new Set(targetDay.tasks.map((task) => task.text.toLowerCase()));
        const newTargetTasks = targetItems
          .map(({ targetDateKeys: _omit, ...base }, idx) => ({
            ...base,
            id: `ai-cross-${Date.now()}-${idx}`,
            text: `📅 ${base.text}`,
          }))
          .filter((task) => !existingTexts.has(task.text.toLowerCase()));

        if (newTargetTasks.length > 0) {
          const updatedTarget: DayData = {
            ...targetDay,
            tasks: PlannerService.sortTasksBySmartStickers([...targetDay.tasks, ...newTargetTasks]),
          };
          await PlannerService.saveDay(userId, updatedTarget, syncMode);
          if (targetKey === getLocalTodayKey()) {
            setTodayData(updatedTarget);
          }
          setDaySummaries((prev) => ({
            ...prev,
            [targetKey]: {
              dateKey: targetKey,
              taskCount: updatedTarget.tasks.length,
              urgentCount: updatedTarget.tasks.filter(
                (task) => task.stickerCategory === 'urgent' && !task.completed
              ).length,
              stickerCount: updatedTarget.floatingStickers.length,
              waterGlasses: updatedTarget.waterGlasses,
            },
          }));
        }
      }

      const proactiveSuffix =
        scheduledLabels.length > 0
          ? lang === 'es'
            ? ` (También lo coloqué el ${scheduledLabels.join(', ')} para recordarte la entrega 📅)`
            : ` (I also placed it on ${scheduledLabels.join(', ')} to remind you 📅)`
          : '';

      setMsgSource('ai');
      setCustomCatMsg(`${catAdvice}${proactiveSuffix}`);
      setCatMood('happy');
    } else {
      setCatMood('idle');
    }
  };

  const monitoredDayData = currentDayData || todayData;
  const activeHoliday = monitoredDayData ? getHolidayForDate(monitoredDayData.dateKey) : undefined;
  const activeHolidayTitle = activeHoliday
    ? lang === 'es'
      ? activeHoliday.nameEs
      : activeHoliday.nameEn
    : undefined;

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-gradient-to-br from-[#FFF5EB] via-[#FFE8D6] to-[#FFD8BE] dark:from-[#13111C] dark:via-[#1B162A] dark:to-[#241B35] text-[#4A2E1B] dark:text-amber-50 font-sans transition-colors duration-300">
        {showIntro && (
          <CinematicIntro
            lang={lang}
            skipLabel={t.skipIntro}
            onFinish={() => {
              try {
                sessionStorage.setItem(INTRO_SEEN_KEY, '1');
              } catch {
                // Ignorar
              }
              setShowIntro(false);
            }}
          />
        )}

        <AppHeader
          lang={lang}
          darkMode={darkMode}
          musicOn={musicOn}
          sfxOn={sfxOn}
          syncMode={syncMode}
          cloudOnline={cloudOnline}
          userId={userId}
          activePomodoroClock={
            activeView !== 'pomodoro' && (pomodoro.isRunning || pomodoro.isCompleted)
              ? pomodoro.formattedClock
              : null
          }
          onJumpToPomodoro={() => setActiveView('pomodoro')}
          onOpenMenu={() => setIsMenuOpen(true)}
          onToggleDark={() => setDarkMode((d) => !d)}
          onToggleMusic={() => setMusicOn(SoundService.toggleMusic())}
          onToggleSfx={() => setSfxOn(SoundService.toggleSfx())}
          onOpenReadme={() => setIsReadmeOpen(true)}
          onOpenUserModal={() => setIsUserModalOpen(true)}
          onToggleLang={() => setLang(lang === 'en' ? 'es' : 'en')}
        />

        <NavigationDrawer
          isOpen={isMenuOpen}
          lang={lang}
          activeView={activeView}
          onSelectView={setActiveView}
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
          onClose={() => setIsMenuOpen(false)}
        />

        <main className="max-w-5xl mx-auto px-4 py-6">
          {activeView === 'planner' &&
            (!selectedDateKey || !currentDayData ? (
              <MonthlyCalendar
                year={year}
                month={month}
                lang={lang}
                daySummaries={daySummaries}
                onChangeMonth={(nextYear, nextMonth) => {
                  SoundService.playSoftClick();
                  setYear(nextYear);
                  setMonth(nextMonth);
                }}
                onSelectDay={handleSelectDay}
              />
            ) : (
              <DailyWorkspace
                lang={lang}
                dayData={currentDayData}
                holidayTitle={activeHolidayTitle}
                onUpdateDay={handleUpdateDay}
                onAskAiPrioritize={handleAskAiPrioritize}
                onMagicParseTasks={handleMagicParseTasks}
                onFocusTaskInPomodoro={(title) => {
                  setFocusedTaskTitle(title);
                  setActiveView('pomodoro');
                }}
                onBack={() => {
                  setSelectedDateKey(null);
                  setCurrentDayData(null);
                  setMsgSource('none');
                  setCustomCatMsg(null);
                }}
              />
            ))}

          {activeView === 'pomodoro' && (
            <PomodoroView
              lang={lang}
              pomodoro={pomodoro}
              focusedTaskTitle={focusedTaskTitle}
              onClearFocusedTask={() => setFocusedTaskTitle(null)}
            />
          )}

          {activeView === 'calculators' && (
            <WorkCalculatorsView
              lang={lang}
              onSaveCalculationToDay={handleAppendSnippetToDay}
              onOpenSavedDay={(dateKey) => {
                setActiveView('planner');
                handleSelectDay(dateKey);
              }}
            />
          )}

          {activeView === 'vibe' && <VibeVisualizerView lang={lang} vibe={vibe} />}

          <footer className="mt-8 pb-28 text-center text-xs font-semibold text-stone-500 dark:text-purple-300/70 space-y-1">
            <p>{t.privacyNote}</p>
            <button
              type="button"
              onClick={() => {
                SoundService.playSoftClick();
                setIsPrivacyOpen(true);
              }}
              className="underline hover:text-orange-600 dark:hover:text-amber-300 font-bold transition"
            >
              🛡️ {t.privacyModal.btnLabel}
            </button>
          </footer>
        </main>

        {/* Miniatura flotante estilo YouTube en escritorio cuando Vibe Audio está activo en otra vista */}
        {activeView !== 'vibe' && (
          <VibeMiniPlayer lang={lang} vibe={vibe} onExpand={() => setActiveView('vibe')} />
        )}

        <CatAssistantDock
          lang={lang}
          step={guideStep}
          customMessage={customCatMsg}
          mood={catMood}
          dayData={monitoredDayData}
          holidayTitle={activeHolidayTitle}
          onConfirmDayDone={() => {
            SoundService.playCookieCrunch();
            confetti({ particleCount: 70, spread: 65, origin: { y: 0.8 } });
            setMsgSource('none');
            setCustomCatMsg(null);
            setCatMood('celebrating');
            setGuideStep('DONE_DAY');
          }}
          onSkipGuide={() => {
            SoundService.playSoftClick();
            setMsgSource('none');
            setCustomCatMsg(null);
            setGuideStep('FREE_MODE');
          }}
          onOpenDeliverableHelper={(title) => setDeliverableTaskTitle(title)}
        />

        <DeliverableHelperModal
          isOpen={Boolean(deliverableTaskTitle)}
          lang={lang}
          taskTitle={deliverableTaskTitle || ''}
          onAppendToDiary={handleAppendSnippetToDay}
          onClose={() => setDeliverableTaskTitle(null)}
        />

        <ReadmeModal isOpen={isReadmeOpen} lang={lang} onClose={() => setIsReadmeOpen(false)} />
        <PrivacyTermsModal isOpen={isPrivacyOpen} lang={lang} onClose={() => setIsPrivacyOpen(false)} />

        <UserSwitchModal
          isOpen={isUserModalOpen}
          lang={lang}
          syncMode={syncMode}
          cloudOnline={cloudOnline}
          currentUserId={userId}
          onConnectCloud={(newId, isOnline) => {
            setSyncMode('cloud');
            setUserId(newId);
            setCloudOnline(isOnline);
            setSelectedDateKey(null);
            setCurrentDayData(null);
          }}
          onUseLocalMode={() => {
            PlannerService.clearCloudSession();
            setSyncMode('local');
            setUserId('local');
            setCloudOnline(false);
            setSelectedDateKey(null);
            setCurrentDayData(null);
          }}
          onClose={() => setIsUserModalOpen(false)}
        />
      </div>
    </div>
  );
};

export default App;

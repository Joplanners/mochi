import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DayData, Language, PlacedSticker, PlannerTask, SmartStickerDef } from '../../types/planner.types';
import { SMART_STICKERS, TRANSLATIONS } from '../../i18n/translations';
import { StickerIcon } from '../../assets/svg/SmartStickers';
import { KawaiiWaterGlass } from '../../assets/svg/KawaiiWaterGlass';
import { PlannerService } from '../../services/planner.service';
import { SoundService } from '../../services/sound.service';
import { KawaiiButton } from '../ui/KawaiiButton';
import { MealTracker } from './MealTracker';
import { Calendar, Check, CheckCircle2, Circle, Droplets, Pencil, Sparkles, Trash2, Bell, Wand2, Timer, X } from 'lucide-react';

interface DailyWorkspaceProps {
  lang: Language;
  dayData: DayData;
  holidayTitle?: string;
  onUpdateDay: (updated: DayData, triggerStepAsk?: boolean) => void;
  onAskAiPrioritize: () => void;
  onMagicParseTasks: (rawText: string) => Promise<void>;
  onFocusTaskInPomodoro: (taskTitle: string) => void;
  onBack: () => void;
}

export const DailyWorkspace: React.FC<DailyWorkspaceProps> = ({
  lang,
  dayData,
  holidayTitle,
  onUpdateDay,
  onAskAiPrioritize,
  onMagicParseTasks,
  onFocusTaskInPomodoro,
  onBack,
}) => {
  const t = TRANSLATIONS[lang];
  const [taskText, setTaskText] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [magicInput, setMagicInput] = useState('');
  const [isParsingMagic, setIsParsingMagic] = useState(false);
  const [selectedSticker, setSelectedSticker] = useState<SmartStickerDef>(SMART_STICKERS[0]);
  const [hideChillTasks, setHideChillTasks] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editTime, setEditTime] = useState('');
  const [draggingStickerId, setDraggingStickerId] = useState<string | null>(null);
  const [overTrash, setOverTrash] = useState(false);
  const trashZoneRef = useRef<HTMLDivElement | null>(null);

  const isPointOverTrash = (pageX: number, pageY: number): boolean => {
    const el = trashZoneRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const clientX = pageX - window.scrollX;
    const clientY = pageY - window.scrollY;
    const pad = 32;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const [localDiary, setLocalDiary] = useState(dayData.diaryText);
  const diaryTimerRef = useRef<number | null>(null);
  const latestDayRef = useRef<DayData>(dayData);
  const latestDiaryRef = useRef<string>(localDiary);
  const dirtyDiaryRef = useRef<boolean>(false);
  latestDayRef.current = dayData;
  latestDiaryRef.current = localDiary;

  const flushPendingDiary = () => {
    if (diaryTimerRef.current) {
      clearTimeout(diaryTimerRef.current);
      diaryTimerRef.current = null;
    }
    if (dirtyDiaryRef.current) {
      dirtyDiaryRef.current = false;
      onUpdateDay({ ...latestDayRef.current, diaryText: latestDiaryRef.current }, false);
    }
  };

  useEffect(() => {
    setLocalDiary(dayData.diaryText);
    dirtyDiaryRef.current = false;
  }, [dayData.dateKey, dayData.diaryText]);

  useEffect(() => {
    return () => {
      flushPendingDiary();
    };
  }, []);

  const handleDiaryChange = (value: string) => {
    setLocalDiary(value);
    dirtyDiaryRef.current = true;
    if (diaryTimerRef.current) clearTimeout(diaryTimerRef.current);
    diaryTimerRef.current = window.setTimeout(() => {
      dirtyDiaryRef.current = false;
      diaryTimerRef.current = null;
      onUpdateDay({ ...latestDayRef.current, diaryText: value }, true);
    }, 1200);
  };

  const handleMagicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!magicInput.trim() || isParsingMagic) return;
    SoundService.playCookieCrunch();
    setIsParsingMagic(true);
    try {
      await onMagicParseTasks(magicInput);
      setMagicInput('');
    } finally {
      setIsParsingMagic(false);
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskText.trim()) return;

    SoundService.playCookieCrunch();

    const newTask: PlannerTask = {
      id: `task-${Date.now()}`,
      text: taskText.trim(),
      dueTime: dueTime || undefined,
      completed: false,
      stickerId: selectedSticker.id,
      stickerCategory: selectedSticker.category,
    };

    onUpdateDay(
      {
        ...dayData,
        tasks: [...dayData.tasks, newTask],
      },
      true
    );

    setTaskText('');
    setDueTime('');
  };

  const handleSpawnFloatingSticker = (stk: SmartStickerDef) => {
    SoundService.playCookieCrunch();
    const count = dayData.floatingStickers.length;
    const newFloating: PlacedSticker = {
      instanceId: `flt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId: stk.id,
      category: stk.category,
      x: 260 + ((count * 45) % 240),
      y: 10 + ((count * 35) % 160),
      rotation: Math.floor(Math.random() * 20) - 10,
    };
    onUpdateDay(
      {
        ...dayData,
        floatingStickers: [...dayData.floatingStickers, newFloating],
      },
      true
    );
  };

  const handleStickerDragEnd = (instanceId: string, deltaX: number, deltaY: number) => {
    SoundService.playCookieCrunch();
    const updatedStickers = dayData.floatingStickers.map((s) =>
      s.instanceId === instanceId
        ? { ...s, x: Math.round(s.x + deltaX), y: Math.round(s.y + deltaY) }
        : s
    );
    onUpdateDay({
      ...dayData,
      floatingStickers: updatedStickers,
    });
  };

  const handleRemoveFloatingSticker = (instanceId: string) => {
    SoundService.playSoftClick();
    onUpdateDay({
      ...dayData,
      floatingStickers: dayData.floatingStickers.filter((s) => s.instanceId !== instanceId),
    });
  };

  const toggleTask = (id: string) => {
    SoundService.playCookieCrunch();
    onUpdateDay({
      ...dayData,
      tasks: dayData.tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      ),
    });
  };

  const deleteTask = (id: string) => {
    SoundService.playSoftClick();
    if (editingTaskId === id) setEditingTaskId(null);
    onUpdateDay({
      ...dayData,
      tasks: dayData.tasks.filter((task) => task.id !== id),
    });
  };

  const startEditingTask = (task: PlannerTask) => {
    SoundService.playSoftClick();
    setEditingTaskId(task.id);
    setEditText(task.text);
    setEditTime(task.dueTime || '');
  };

  const saveEditingTask = () => {
    if (!editingTaskId) return;
    const trimmed = editText.trim();
    if (!trimmed) return;
    SoundService.playCookieCrunch();
    onUpdateDay({
      ...dayData,
      tasks: dayData.tasks.map((task) =>
        task.id === editingTaskId
          ? { ...task, text: trimmed, dueTime: editTime || undefined }
          : task
      ),
    });
    setEditingTaskId(null);
  };

  const cancelEditingTask = () => {
    SoundService.playSoftClick();
    setEditingTaskId(null);
  };

  const toggleMeal = (meal: string) => {
    SoundService.playCookieCrunch();
    const exists = dayData.mealsLogged.includes(meal);
    const updatedMeals = exists
      ? dayData.mealsLogged.filter((m) => m !== meal)
      : [...dayData.mealsLogged, meal];
    onUpdateDay({ ...dayData, mealsLogged: updatedMeals });
  };

  const requestNotification = () => {
    SoundService.playSoftClick();
    if ('Notification' in window) {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          SoundService.playMeowAlert();
          new Notification("Mochi's Kawaii Planner 🐱", { body: t.notifyGrantedBody });
        }
      });
    }
  };

  const visibleTasks = hideChillTasks
    ? dayData.tasks.filter((task) => task.stickerCategory !== 'chill')
    : dayData.tasks;

  return (
    <div className="space-y-6 pb-36">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFDF9] dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 text-[#4A2E1B] dark:text-amber-50 rounded-3xl p-4 shadow-[6px_6px_0px_#5C3A21] dark:shadow-[6px_6px_0px_#7C3AED] transition-colors">
        <button
          onClick={() => {
            flushPendingDiary();
            SoundService.playSoftClick();
            onBack();
          }}
          className="px-4 py-2 rounded-2xl bg-orange-100 dark:bg-purple-900/70 border-2 border-[#5C3A21] dark:border-amber-400 font-bold text-[#5C3A21] dark:text-amber-100 hover:bg-orange-200 dark:hover:bg-purple-800/80 transition"
        >
          {t.backToCalendar}
        </button>

        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-black text-[#5C3A21] dark:text-amber-200">{dayData.dateKey}</h2>
          {holidayTitle && (
            <span className="inline-block text-xs font-extrabold px-3 py-0.5 rounded-full bg-pink-500 text-white">
              🎉 {holidayTitle}
            </span>
          )}
        </div>

        <button
          onClick={requestNotification}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-purple-100 dark:bg-purple-900/70 border-2 border-[#5C3A21] dark:border-amber-400 text-xs font-bold text-purple-900 dark:text-amber-100 hover:bg-purple-200 dark:hover:bg-purple-800/80 transition"
        >
          <Bell className="w-4 h-4" /> {t.notifyEnable}
        </button>
      </div>

      {/* BANDEJA DE SMART STICKERS */}
      <div className="bg-gradient-to-r from-amber-100 via-orange-50 to-pink-100 dark:from-[#1E1B2E] dark:via-[#241B35] dark:to-[#1E1B2E] dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 text-[#4A2E1B] dark:text-amber-50 rounded-3xl p-4 shadow-[6px_6px_0px_#5C3A21] dark:shadow-[6px_6px_0px_#7C3AED] transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm sm:text-base font-black text-[#5C3A21] dark:text-amber-200 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-orange-500" /> {t.stickerTrayTitle}
            </h3>
            <p className="text-[11px] font-bold text-orange-800/75 dark:text-purple-300">{t.stickerTip}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                SoundService.playCookieCrunch();
                onAskAiPrioritize();
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#5C3A21] dark:bg-amber-400 text-amber-200 dark:text-[#13111C] text-xs font-bold hover:bg-stone-800 dark:hover:bg-amber-300 transition"
            >
              {t.aiPrioritizeBtn}
            </button>
            <button
              onClick={() => {
                SoundService.playSoftClick();
                setHideChillTasks(!hideChillTasks);
              }}
              className="px-3 py-1.5 rounded-full bg-white dark:bg-[#13111C] border-2 border-[#5C3A21] dark:border-amber-400 text-xs font-bold text-[#5C3A21] dark:text-amber-100 hover:bg-orange-100 dark:hover:bg-purple-900/60 transition"
            >
              {hideChillTasks ? t.aiShowAllBtn : t.aiFilterChillBtn}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {SMART_STICKERS.map((stk) => {
            const isSelected = selectedSticker.id === stk.id;
            return (
              <div
                key={stk.id}
                onClick={() => {
                  SoundService.playCookieCrunch();
                  setSelectedSticker(stk);
                }}
                className={`cursor-pointer p-2.5 rounded-2xl border-2 transition flex flex-col items-center text-center ${
                  isSelected
                    ? 'bg-white dark:bg-[#13111C] border-[#5C3A21] dark:border-amber-400 shadow-[3px_3px_0px_#5C3A21] dark:shadow-[3px_3px_0px_#7C3AED] scale-105'
                    : 'bg-white/60 dark:bg-white/5 border-transparent hover:bg-white dark:hover:bg-white/10'
                }`}
              >
                <StickerIcon stickerId={stk.id} size={44} />
                <span className="mt-1 text-xs font-extrabold text-[#5C3A21] dark:text-amber-100">
                  {lang === 'es' ? stk.labelEs : stk.labelEn}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSpawnFloatingSticker(stk);
                  }}
                  className="mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-200/80 dark:bg-purple-900 hover:bg-orange-300 dark:hover:bg-purple-800 text-[#5C3A21] dark:text-amber-200"
                >
                  {t.stickOnPage}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* LIENZO INTERACTIVO DEL DÍA */}
      <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-6">
        {dayData.floatingStickers.map((flt) => (
          <motion.div
            key={`${flt.instanceId}-${flt.x}-${flt.y}`}
            drag
            dragMomentum={false}
            onDragStart={() => {
              setDraggingStickerId(flt.instanceId);
              setOverTrash(false);
            }}
            onDrag={(_, info) => {
              setOverTrash(isPointOverTrash(info.point.x, info.point.y));
            }}
            onDragEnd={(_, info) => {
              const shouldDelete = isPointOverTrash(info.point.x, info.point.y);
              setDraggingStickerId(null);
              setOverTrash(false);
              if (shouldDelete) {
                handleRemoveFloatingSticker(flt.instanceId);
              } else {
                handleStickerDragEnd(flt.instanceId, info.offset.x, info.offset.y);
              }
            }}
            onDoubleClick={() => handleRemoveFloatingSticker(flt.instanceId)}
            title={t.stickerDragHint}
            style={{ left: flt.x, top: flt.y, rotate: flt.rotation }}
            className={`group absolute ${draggingStickerId === flt.instanceId ? 'z-50 scale-110' : 'z-30'}`}
          >
            <StickerIcon stickerId={flt.stickerId} size={58} draggableCursor />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleRemoveFloatingSticker(flt.instanceId);
              }}
              aria-label={t.stickerTrashDrop}
              className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white border-2 border-white shadow flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        ))}

        {/* COLUMNA 1: ENTRADA MÁGICA IA + TAREAS */}
        <div className="bg-[#FFFDF9] dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 text-[#4A2E1B] dark:text-amber-50 rounded-3xl p-5 shadow-[6px_6px_0px_#5C3A21] dark:shadow-[6px_6px_0px_#7C3AED] transition-colors space-y-4">
          <form
            onSubmit={handleMagicSubmit}
            className="p-3 rounded-2xl bg-amber-50/90 dark:bg-[#13111C] border-2 border-amber-300 dark:border-amber-400/60"
          >
            <label className="text-[11px] font-black uppercase tracking-wide text-[#5C3A21] dark:text-amber-300 flex items-center gap-1.5 mb-1.5">
              <Wand2 className="w-3.5 h-3.5 text-orange-500" /> {t.magicLabel}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={magicInput}
                onChange={(e) => setMagicInput(e.target.value)}
                maxLength={400}
                placeholder={t.magicPlaceholder}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#1E1B2E] text-xs font-medium text-[#4A2E1B] dark:text-amber-50 focus:outline-none"
              />
              <KawaiiButton
                type="submit"
                variant="primary"
                size="xs"
                disabled={isParsingMagic || !magicInput.trim()}
                className="shrink-0 px-3.5 py-1.5"
              >
                {isParsingMagic ? '...' : t.magicBtn}
              </KawaiiButton>
            </div>
          </form>

          <form onSubmit={handleAddTask} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={taskText}
              onChange={(e) => setTaskText(e.target.value)}
              placeholder={t.addTaskPlaceholder}
              className="flex-1 min-w-[180px] px-3.5 py-2 rounded-2xl border-2 border-[#5C3A21] dark:border-amber-400 bg-amber-50/40 dark:bg-[#13111C] text-[#4A2E1B] dark:text-amber-50 placeholder:text-stone-400 text-sm font-medium focus:outline-none"
            />
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="px-3 py-2 rounded-2xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#13111C] text-[#4A2E1B] dark:text-amber-50 text-xs font-bold"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-2xl bg-orange-400 hover:bg-orange-500 text-white font-extrabold text-sm border-2 border-[#5C3A21] dark:border-amber-300 shadow-[2px_2px_0px_#5C3A21] transition"
            >
              {t.addBtn}
            </button>
          </form>

          <div className="space-y-2.5">
            {visibleTasks.map((task) => {
              const isEditing = editingTaskId === task.id;
              return (
                <motion.div
                  key={task.id}
                  layout
                  className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                    task.stickerCategory === 'urgent'
                      ? 'bg-red-50/90 dark:bg-red-950/40 border-red-400'
                      : 'bg-white dark:bg-[#13111C] border-stone-300 dark:border-purple-800'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex flex-wrap items-center gap-2 w-full">
                      <input
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEditingTask();
                          } else if (e.key === 'Escape') {
                            cancelEditingTask();
                          }
                        }}
                        autoFocus
                        className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-amber-50/50 dark:bg-[#1E1B2E] text-sm font-bold text-[#4A2E1B] dark:text-amber-50 focus:outline-none"
                      />
                      <input
                        type="time"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEditingTask();
                          } else if (e.key === 'Escape') {
                            cancelEditingTask();
                          }
                        }}
                        className="px-2 py-1.5 rounded-xl border-2 border-[#5C3A21] dark:border-amber-400 bg-white dark:bg-[#1E1B2E] text-xs font-bold text-[#4A2E1B] dark:text-amber-50"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={saveEditingTask}
                          title={t.saveEditTooltip}
                          className="p-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white border border-[#5C3A21] transition"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditingTask}
                          title={t.cancelEditTooltip}
                          className="p-1.5 rounded-xl bg-stone-200 dark:bg-white/10 hover:bg-stone-300 dark:hover:bg-white/20 text-stone-700 dark:text-stone-200 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <button onClick={() => toggleTask(task.id)} className="text-[#5C3A21] dark:text-amber-300">
                          {task.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        {task.stickerId && <StickerIcon stickerId={task.stickerId} size={34} animateFloat={false} />}
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-bold truncate ${
                              task.completed ? 'line-through text-stone-400' : 'text-[#5C3A21] dark:text-amber-50'
                            }`}
                          >
                            {task.text}
                          </p>
                          {task.dueTime && (
                            <span className="text-[11px] font-semibold text-orange-700 dark:text-amber-300">
                              ⏰ {task.dueTime}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditingTask(task)}
                          title={t.editTaskTooltip}
                          className="p-1.5 rounded-xl bg-stone-100 dark:bg-white/10 text-[#5C3A21] dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-purple-800 border border-stone-300 dark:border-purple-700 transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            flushPendingDiary();
                            SoundService.playCookieCrunch();
                            onFocusTaskInPomodoro(task.text);
                          }}
                          title={t.focusTaskTooltip}
                          className="p-1.5 rounded-xl bg-amber-100 dark:bg-purple-900/70 text-[#5C3A21] dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-purple-800 border border-[#5C3A21]/40 dark:border-amber-400/50 transition"
                        >
                          <Timer className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={PlannerService.buildGoogleCalendarUrl(task, dayData.dateKey)}
                          target="_blank"
                          rel="noreferrer"
                          title={t.gcalSync}
                          className="p-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-700 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                        </a>
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="p-1.5 rounded-xl text-stone-400 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* COLUMNA 2: DIARIO + HIDRATACIÓN 2L + COMIDAS */}
        <div className="space-y-6">
          <div className="bg-[#FFFDF9] dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 text-[#4A2E1B] dark:text-amber-50 rounded-3xl p-5 shadow-[6px_6px_0px_#5C3A21] dark:shadow-[6px_6px_0px_#7C3AED] transition-colors">
            <h3 className="text-base font-black text-[#5C3A21] dark:text-amber-200 mb-2">{t.diaryTitle}</h3>
            <textarea
              rows={4}
              value={localDiary}
              onChange={(e) => handleDiaryChange(e.target.value)}
              placeholder={t.diaryPlaceholder}
              className="w-full p-3 rounded-2xl border-2 border-amber-300 dark:border-purple-700 bg-amber-50/40 dark:bg-[#13111C] text-[#4A2E1B] dark:text-amber-50 placeholder:text-stone-400 text-sm font-medium focus:outline-none"
            />
          </div>

          <div className="bg-[#FFFDF9] dark:bg-[#1E1B2E] border-4 border-[#5C3A21] dark:border-amber-400 text-[#4A2E1B] dark:text-amber-50 rounded-3xl p-5 shadow-[6px_6px_0px_#5C3A21] dark:shadow-[6px_6px_0px_#7C3AED] transition-colors">
            <h3 className="text-base font-black text-[#5C3A21] dark:text-amber-200 mb-3">{t.wellnessTitle}</h3>

            <div className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <p className="text-xs font-bold text-stone-600 dark:text-purple-200 flex items-center gap-1">
                  <Droplets className="w-4 h-4 text-sky-500" /> {t.hydrationLabel}: {dayData.waterGlasses} / 8
                  <span className="ml-1 text-[11px] font-extrabold text-sky-600 dark:text-sky-300">
                    ({Number((dayData.waterGlasses * 0.25).toFixed(2))}L / 2L)
                  </span>
                </p>

                {dayData.waterGlasses === 8 && (
                  <motion.span
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-200 dark:bg-sky-500/25 text-sky-900 dark:text-sky-200 border border-sky-400"
                  >
                    {t.hydrationGoalBadge}
                  </motion.span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 8 }).map((_, idx) => {
                  const glassNum = idx + 1;
                  const filled = idx < dayData.waterGlasses;
                  const isGoalCelebration = idx === 7 && dayData.waterGlasses === 8;

                  return (
                    <motion.button
                      key={idx}
                      type="button"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        const nextCount = dayData.waterGlasses === glassNum ? glassNum - 1 : glassNum;
                        if (nextCount === 8) SoundService.playCookieCrunch();
                        else SoundService.playSoftClick();
                        onUpdateDay({ ...dayData, waterGlasses: nextCount });
                      }}
                      title={`${t.waterGlassTooltip} ${glassNum} (${Number((glassNum * 0.25).toFixed(2))}L)`}
                      className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center transition ${
                        isGoalCelebration
                          ? 'bg-gradient-to-b from-sky-100 to-cyan-200 dark:from-sky-900/90 dark:to-purple-900/90 border-[#5C3A21] dark:border-amber-400 shadow-[2px_2px_0px_#38BDF8]'
                          : filled
                          ? 'bg-sky-100/90 dark:bg-sky-950/70 border-[#5C3A21] dark:border-amber-300 shadow-[2px_2px_0px_#5C3A21] dark:shadow-[2px_2px_0px_#38BDF8]'
                          : 'bg-sky-50/70 dark:bg-[#13111C] border-sky-200 dark:border-purple-800 hover:border-sky-400 dark:hover:border-sky-400'
                      }`}
                    >
                      <KawaiiWaterGlass filled={filled} isGoalCelebration={isGoalCelebration} size={34} />
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <MealTracker
              lang={lang}
              dateKey={dayData.dateKey}
              mealsLogged={dayData.mealsLogged}
              onToggleMeal={toggleMeal}
            />
          </div>
        </div>
      </div>

      {/* Basurero flotante estilo Instagram Stories al arrastrar un sticker */}
      <AnimatePresence>
        {draggingStickerId && (
          <motion.div
            ref={trashZoneRef}
            initial={{ opacity: 0, y: 40, scale: 0.85 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: overTrash ? 1.18 : 1,
            }}
            exit={{ opacity: 0, y: 40, scale: 0.85 }}
            className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-5 py-3 rounded-full border-4 font-black text-xs sm:text-sm shadow-2xl transition-colors ${
              overTrash
                ? 'bg-red-500 border-white text-white'
                : 'bg-[#FFFDF9]/95 dark:bg-[#1E1B2E]/95 border-[#5C3A21] dark:border-amber-400 text-[#5C3A21] dark:text-amber-100'
            }`}
          >
            <Trash2 className={`w-5 h-5 ${overTrash ? 'animate-bounce' : 'text-red-500'}`} />
            <span>{t.stickerTrashDrop}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Check,
  CheckCheck,
  Droplets,
  Clock,
  Flame,
  Sparkles,
  X,
} from 'lucide-react';
import { DayData, Language, MochiAlert } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { SoundService } from '../../services/sound.service';

interface MochiNotificationProps {
  lang: Language;
  dayData: DayData | null;
  holidayTitle?: string;
  compact?: boolean;
  alertsMuted: boolean;
  dismissedIds: string[];
  acknowledgedSig: string;
  onToggleMute: () => void;
  onDismissAlert: (id: string) => void;
  onDismissAll: (ids: string[]) => void;
  onAcknowledgeSig: (sig: string) => void;
  onOpenDeliverableHelper?: (taskTitle: string) => void;
}

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const DELIVERABLE_REGEX =
  /\b(entrega|informe|report|presentaci[oó]n|presentation|ensayo|essay|proyecto|project|tarea|homework|biolog[ií]a|biology|paper|proposal|propuesta|deck|pitch|investigaci[oó]n|research|tesis|trabajo|deliverable|build)\b/i;

function formatRelativeTimeTag(dateKey: string, dueTime: string, now: Date, lang: Language): string {
  const copy = TRANSLATIONS[lang].alerts;
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  if (dateKey !== localToday) return '';

  const [hh, mm] = dueTime.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return '';

  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
  const diffMin = Math.round((target.getTime() - now.getTime()) / 60000);

  if (Math.abs(diffMin) <= 2) return ` (${copy.startingNow})`;
  if (diffMin > 0) {
    const hrs = Math.floor(diffMin / 60);
    const rem = diffMin % 60;
    const span = hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`;
    return ` (${copy.inMinutesPrefix} ${span})`;
  }

  const pastMin = Math.abs(diffMin);
  const hrs = Math.floor(pastMin / 60);
  const rem = pastMin % 60;
  const span = hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`;
  return ` (${span} ${copy.overdueSuffix})`;
}

export function buildSmartAlerts(
  dayData: DayData | null,
  lang: Language,
  now: Date,
  holidayTitle?: string
): MochiAlert[] {
  if (!dayData) return [];

  const copy = TRANSLATIONS[lang].alerts;
  const alerts: MochiAlert[] = [];

  const deliverableTask = dayData.tasks.find((t) => !t.completed && DELIVERABLE_REGEX.test(t.text));
  if (deliverableTask) {
    alerts.push({
      id: `deliv-${deliverableTask.id}`,
      kind: 'deliverable',
      title: copy.deliverableTitle,
      message: `${copy.deliverableMsgPrefix} "${deliverableTask.text}". ${copy.deliverableMsgSuffix}`,
      relatedTaskText: deliverableTask.text,
    });
  }

  const timedPending = dayData.tasks
    .filter((t) => !t.completed && t.dueTime)
    .sort((a, b) => {
      if (a.stickerCategory === 'urgent' && b.stickerCategory !== 'urgent') return -1;
      if (b.stickerCategory === 'urgent' && a.stickerCategory !== 'urgent') return 1;
      return (a.dueTime || '').localeCompare(b.dueTime || '');
    });

  timedPending.slice(0, 2).forEach((task) => {
    const isUrgent = task.stickerCategory === 'urgent';
    const relTag = task.dueTime ? formatRelativeTimeTag(dayData.dateKey, task.dueTime, now, lang) : '';
    const isDueRightNow = relTag.includes(copy.startingNow);
    alerts.push({
      id: `sched-${task.id}-${task.dueTime}-${isDueRightNow ? 'now' : 'upcoming'}`,
      kind: 'schedule',
      title: isUrgent
        ? `${copy.urgentSchedTitle} ${task.dueTime}${relTag} 🔥`
        : `${copy.schedTitle} ${task.dueTime}${relTag} ⏰`,
      message: isUrgent
        ? `${copy.urgentSchedMsgPrefix} ${task.dueTime}${relTag}: "${task.text}" ${copy.urgentSchedMsgSuffix}`
        : `${copy.urgentSchedMsgPrefix} ${task.dueTime}${relTag}: "${task.text}" ${copy.schedMsgSuffix}`,
    });
  });

  if (dayData.waterGlasses === 0) {
    alerts.push({
      id: `water-${dayData.dateKey}-0`,
      kind: 'water',
      title: copy.waterTitle,
      message: copy.waterMsg,
    });
  }

  const untimedUrgent = dayData.tasks.filter(
    (t) => !t.completed && t.stickerCategory === 'urgent' && !t.dueTime
  );
  if (untimedUrgent.length > 0) {
    alerts.push({
      id: `urgent-${dayData.dateKey}-${untimedUrgent.length}`,
      kind: 'urgent',
      title: `${untimedUrgent.length} ${copy.untimedUrgentTitle}`,
      message: `"${untimedUrgent[0].text}" ${copy.untimedUrgentMsgSuffix}`,
    });
  }

  if (holidayTitle && dayData.tasks.some((t) => !t.completed)) {
    alerts.push({
      id: `holiday-${dayData.dateKey}`,
      kind: 'holiday',
      title: `${copy.holidayTitlePrefix} (${holidayTitle}) 🎉`,
      message: copy.holidayMsg,
    });
  }

  return alerts;
}

export const MochiNotification: React.FC<MochiNotificationProps> = ({
  lang,
  dayData,
  holidayTitle,
  compact = false,
  alertsMuted,
  dismissedIds,
  acknowledgedSig,
  onToggleMute,
  onDismissAlert,
  onDismissAll,
  onAcknowledgeSig,
  onOpenDeliverableHelper,
}) => {
  const copy = TRANSLATIONS[lang].alerts;
  const [isOpen, setIsOpen] = useState(false);
  const [clockNow, setClockNow] = useState<Date>(() => new Date());
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  // Sincroniza el reloj local del dispositivo cada minuto para la cuenta regresiva relativa
  useEffect(() => {
    const ticker = window.setInterval(() => setClockNow(new Date()), 60 * 1000);
    return () => clearInterval(ticker);
  }, []);

  const rawAlerts = useMemo(
    () => buildSmartAlerts(dayData, lang, clockNow, holidayTitle),
    [dayData, lang, clockNow, holidayTitle]
  );

  const alerts = useMemo(
    () => rawAlerts.filter((a) => !dismissedIds.includes(a.id)),
    [rawAlerts, dismissedIds]
  );

  const alertSignature = useMemo(() => alerts.map((a) => a.id).join('|'), [alerts]);
  const hasUnread = !alertsMuted && alerts.length > 0 && alertSignature !== acknowledgedSig;
  const lastSoundedSigRef = useRef<string>(acknowledgedSig);

  const dispatchBrowserAndSoundAlert = (playSound = true) => {
    if (alertsMuted || alerts.length === 0) return;
    if (playSound) SoundService.playMeowAlert();

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const top = alerts[0];
      try {
        new Notification(`🐱 Mochi: ${top.title}`, { body: top.message });
      } catch {
        // Ignorar en entornos sin soporte de notificaciones
      }
    }
  };

  // Suena una vez solo cuando aparece una alerta realmente nueva y no está silenciada ni vista
  useEffect(() => {
    if (alertsMuted || !alertSignature) return;
    if (alertSignature !== acknowledgedSig && alertSignature !== lastSoundedSigRef.current) {
      lastSoundedSigRef.current = alertSignature;
      dispatchBrowserAndSoundAlert(true);
    }
  }, [alertSignature, acknowledgedSig, alertsMuted]);

  // Repetición cada 5 min SOLO si hay alertas sin leer y NO está silenciado
  useEffect(() => {
    if (alertsMuted || !hasUnread || isOpen) return;
    const timer = window.setInterval(() => {
      dispatchBrowserAndSoundAlert(true);
    }, FIVE_MINUTES_MS);
    return () => clearInterval(timer);
  }, [alertsMuted, hasUnread, isOpen, alertSignature, lang]);

  const handleTogglePanel = () => {
    SoundService.playSoftClick();
    if (!isOpen && alertSignature) {
      onAcknowledgeSig(alertSignature);
    }
    setIsOpen(!isOpen);
  };

  const handleTestChime = () => {
    SoundService.playMeowAlert();
  };

  const handleEnableBrowserNotif = () => {
    SoundService.playSoftClick();
    if (typeof window !== 'undefined' && 'Notification' in window) {
      Notification.requestPermission().then((perm) => {
        setNotifPermission(perm);
        if (perm === 'granted' && !alertsMuted) dispatchBrowserAndSoundAlert(true);
      });
    }
  };

  const renderIcon = (kind: MochiAlert['kind']) => {
    switch (kind) {
      case 'deliverable':
        return <BookOpen className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />;
      case 'water':
        return <Droplets className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />;
      case 'schedule':
        return <Clock className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />;
      case 'urgent':
        return <Flame className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />;
      default:
        return <Sparkles className="w-4 h-4 text-pink-500 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={handleTogglePanel}
        title={copy.title}
        className={`relative inline-flex items-center gap-1 rounded-xl border-2 transition font-extrabold ${
          compact ? 'p-1.5 text-xs' : 'px-2.5 py-1 text-xs'
        } ${
          alertsMuted
            ? 'bg-stone-100 dark:bg-[#13111C] text-stone-400 border-stone-300 dark:border-purple-800'
            : hasUnread
            ? 'bg-pink-500 text-white border-[#5C3A21] dark:border-amber-300 shadow-[2px_2px_0px_#5C3A21] animate-pulse'
            : 'bg-amber-100/90 dark:bg-purple-900/70 text-[#5C3A21] dark:text-amber-200 border-[#5C3A21]/40 dark:border-amber-400/50 hover:bg-amber-200 dark:hover:bg-purple-800'
        }`}
      >
        {alertsMuted ? (
          <BellOff className="w-3.5 h-3.5" />
        ) : hasUnread ? (
          <BellRing className="w-3.5 h-3.5" />
        ) : (
          <Bell className="w-3.5 h-3.5" />
        )}
        {!compact && <span>{copy.btnLabel}</span>}
        {alerts.length > 0 && (
          <span
            className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black ${
              alertsMuted
                ? 'bg-stone-300 dark:bg-purple-800 text-stone-700 dark:text-amber-100'
                : hasUnread
                ? 'bg-amber-300 text-[#5C3A21]'
                : 'bg-[#5C3A21] dark:bg-amber-400 text-white dark:text-[#13111C]'
            }`}
          >
            {alerts.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            className="absolute bottom-12 right-0 z-50 w-80 sm:w-96 bg-[#FFFDF9] dark:bg-[#1E1B2E] text-[#4A2E1B] dark:text-amber-50 border-4 border-[#5C3A21] dark:border-amber-400 rounded-3xl p-4 shadow-[8px_8px_0px_#5C3A21] dark:shadow-[8px_8px_0px_#7C3AED]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5">
                {alertsMuted ? (
                  <BellOff className="w-4 h-4 text-stone-400" />
                ) : (
                  <BellRing className="w-4 h-4 text-pink-500" />
                )}
                <h4 className="text-sm font-black text-[#5C3A21] dark:text-amber-200">{copy.title}</h4>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    SoundService.playSoftClick();
                    onToggleMute();
                  }}
                  className={`text-[10px] font-extrabold px-2 py-1 rounded-xl border transition ${
                    alertsMuted
                      ? 'bg-stone-200 dark:bg-white/10 text-stone-700 dark:text-stone-200 border-stone-400'
                      : 'bg-amber-100 dark:bg-purple-900 text-[#5C3A21] dark:text-amber-200 border-amber-300 dark:border-amber-400/50'
                  }`}
                >
                  {alertsMuted ? copy.unmuteBtn : copy.muteBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-lg text-[#5C3A21] dark:text-amber-200 hover:bg-stone-200 dark:hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!dayData ? (
              <p className="text-xs font-semibold text-stone-500 dark:text-purple-200 bg-amber-50/70 dark:bg-[#13111C] p-3 rounded-2xl border border-amber-200 dark:border-purple-800">
                {copy.openDayHint}
              </p>
            ) : alerts.length === 0 ? (
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-2xl border border-emerald-300 dark:border-emerald-700 flex items-center gap-2">
                <CheckCheck className="w-4 h-4 shrink-0" />
                <span>{copy.allClear}</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-2.5 rounded-2xl bg-amber-50/80 dark:bg-[#13111C] border-2 border-amber-200 dark:border-purple-800 flex items-start gap-2.5"
                  >
                    {renderIcon(alert.kind)}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-[#5C3A21] dark:text-amber-200">{alert.title}</p>
                      <p className="text-xs font-medium text-[#4A2E1B] dark:text-amber-50/90 leading-snug mt-0.5">
                        {alert.message}
                      </p>
                      {alert.kind === 'deliverable' && alert.relatedTaskText && onOpenDeliverableHelper && (
                        <button
                          type="button"
                          onClick={() => {
                            SoundService.playCookieCrunch();
                            setIsOpen(false);
                            onOpenDeliverableHelper(alert.relatedTaskText!);
                          }}
                          className="mt-2 px-3 py-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-extrabold border border-[#5C3A21] dark:border-amber-300 transition"
                        >
                          {copy.helpBtn}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      title={copy.dismissItem}
                      onClick={() => {
                        SoundService.playSoftClick();
                        onDismissAlert(alert.id);
                      }}
                      className="p-1 rounded-lg text-stone-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-white/10 transition shrink-0"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3 pt-2.5 border-t border-stone-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-stone-500 dark:text-purple-300">
                {alertsMuted ? copy.mutedHint : copy.repeatHint}
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {alerts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      SoundService.playSoftClick();
                      onDismissAll(alerts.map((a) => a.id));
                    }}
                    className="text-[10px] font-extrabold px-2 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 hover:scale-105 transition"
                  >
                    {copy.dismissAll}
                  </button>
                )}

                {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleEnableBrowserNotif}
                    className="text-[10px] font-extrabold px-2 py-1 rounded-xl bg-purple-100 dark:bg-purple-900 text-purple-900 dark:text-amber-100 border border-purple-300 dark:border-amber-400/50 hover:scale-105 transition"
                  >
                    {copy.enablePush}
                  </button>
                )}

                {dayData && (
                  <button
                    type="button"
                    onClick={handleTestChime}
                    className="text-[10px] font-extrabold px-2.5 py-1 rounded-xl bg-orange-400 hover:bg-orange-500 text-white border border-[#5C3A21] transition"
                  >
                    {copy.testChime}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { SoundService } from '../services/sound.service';

export interface PomodoroController {
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  isCompleted: boolean;
  sessionsCompleted: number;
  formattedClock: string;
  selectDuration: (seconds: number, autoStart?: boolean) => void;
  adjustMinutes: (delta: number) => void;
  toggleRunning: () => void;
  reset: () => void;
}

export function usePomodoro(): PomodoroController {
  const [totalSeconds, setTotalSeconds] = useState<number>(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [sessionsCompleted, setSessionsCompleted] = useState<number>(0);

  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          setIsCompleted(true);
          setSessionsCompleted((c) => c + 1);
          SoundService.playMeowAlert();
          confetti({ particleCount: 95, spread: 80, origin: { y: 0.65 } });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  const selectDuration = (seconds: number, autoStart = false) => {
    SoundService.playSoftClick();
    setTotalSeconds(seconds);
    setRemainingSeconds(seconds);
    setIsCompleted(false);
    setIsRunning(autoStart);
  };

  const adjustMinutes = (delta: number) => {
    if (isRunning) return;
    SoundService.playSoftClick();
    const currentMins = Math.max(1, Math.round(totalSeconds / 60));
    const nextMins = Math.min(90, Math.max(1, currentMins + delta));
    const nextSecs = nextMins * 60;
    setTotalSeconds(nextSecs);
    setRemainingSeconds(nextSecs);
    setIsCompleted(false);
  };

  const toggleRunning = () => {
    SoundService.playCookieCrunch();
    if (remainingSeconds === 0) {
      setRemainingSeconds(totalSeconds);
      setIsCompleted(false);
      setIsRunning(true);
      return;
    }
    setIsRunning((r) => !r);
  };

  const reset = () => {
    selectDuration(totalSeconds, false);
  };

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return {
    totalSeconds,
    remainingSeconds,
    isRunning,
    isCompleted,
    sessionsCompleted,
    formattedClock,
    selectDuration,
    adjustMinutes,
    toggleRunning,
    reset,
  };
}

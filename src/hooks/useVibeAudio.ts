import { useEffect, useRef, useState } from 'react';
import { CatMood } from '../types/planner.types';
import { SoundService } from '../services/sound.service';

export type VibeSourceMode = 'idle' | 'lofi' | 'tab';
export type VibeLevel = 'idle' | 'low' | 'mid' | 'high';

export interface VibeLiveMetrics {
  energy: number;
  tilt: number;
  bounce: number;
}

export interface VibeAudioController {
  sourceMode: VibeSourceMode;
  isActive: boolean;
  canShareTab: boolean;
  vibeMood: CatMood;
  vibeLevel: VibeLevel;
  sensitivity: number;
  errorCode: 'tab' | null;
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
  /** Métricas en vivo a 60 FPS sin provocar re-renders en App.tsx */
  metricsRef: React.MutableRefObject<VibeLiveMetrics>;
  setSensitivity: (val: number) => void;
  startLofi: () => void;
  startTabAudio: () => Promise<void>;
  stop: () => void;
}

function detectDesktopTabAudioSupport(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const isMobile = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
  return !isMobile && Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
}

export function useVibeAudio(
  musicOn: boolean,
  onSyncMusicState: (enabled: boolean) => void
): VibeAudioController {
  const [sourceMode, setSourceMode] = useState<VibeSourceMode>('idle');
  const [vibeLevel, setVibeLevel] = useState<VibeLevel>('idle');
  const [sensitivity, setSensitivity] = useState<number>(1.35);
  const [errorCode, setErrorCode] = useState<'tab' | null>(null);
  const [canShareTab] = useState<boolean>(detectDesktopTabAudioSupport);

  const sensitivityRef = useRef<number>(1.35);
  sensitivityRef.current = sensitivity;

  const analyserRef = useRef<AnalyserNode | null>(null);
  const metricsRef = useRef<VibeLiveMetrics>({ energy: 0, tilt: 0, bounce: 0 });
  const lastLevelRef = useRef<VibeLevel>('idle');
  const rafRef = useRef<number | null>(null);
  const externalStreamRef = useRef<MediaStream | null>(null);
  const externalCtxRef = useRef<AudioContext | null>(null);

  const stopLoopAndStream = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (externalStreamRef.current) {
      externalStreamRef.current.getTracks().forEach((tr) => tr.stop());
      externalStreamRef.current = null;
    }
    if (externalCtxRef.current) {
      externalCtxRef.current.close().catch(() => {});
      externalCtxRef.current = null;
    }
    analyserRef.current = null;
    metricsRef.current = { energy: 0, tilt: 0, bounce: 0 };
    lastLevelRef.current = 'idle';
    setVibeLevel('idle');
  };

  useEffect(() => {
    return () => {
      stopLoopAndStream();
    };
  }, []);

  const startEnergyLoop = (analyser: AnalyserNode) => {
    analyserRef.current = analyser;
    const bufferLength = analyser.frequencyBinCount;
    const freqData = new Uint8Array(bufferLength);
    let smoothEnergy = 0;
    let rollingAvg = 0.08;
    let phase = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      rafRef.current = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      analyser.getByteFrequencyData(freqData);

      let musicalSum = 0;
      const startBin = 2;
      const endBin = Math.min(52, bufferLength);
      for (let i = startBin; i < endBin; i++) {
        musicalSum += freqData[i];
      }
      const rawAvg = musicalSum / ((endBin - startBin) * 255);
      const gated = Math.max(0, rawAvg - 0.03);
      rollingAvg = rollingAvg * 0.92 + gated * 0.08;
      const beatPunch = Math.max(0, gated - rollingAvg) * 2.2;
      const targetEnergy = Math.min(1, (gated * 2.0 + beatPunch) * sensitivityRef.current);

      smoothEnergy = smoothEnergy * 0.72 + targetEnergy * 0.28;

      const angularSpeed = 3.2 + smoothEnergy * 9.5;
      phase += dt * angularSpeed;

      const maxTilt = 4 + smoothEnergy * 16;
      metricsRef.current.energy = smoothEnergy;
      metricsRef.current.tilt = Math.sin(phase) * maxTilt;
      metricsRef.current.bounce = -Math.abs(Math.sin(phase * 2)) * (2 + smoothEnergy * 13);

      // Solo dispara estado React cuando cambia el nivel de expresión (cero re-renders 60fps en App)
      const nextLevel: VibeLevel =
        smoothEnergy >= 0.62 ? 'high' : smoothEnergy >= 0.28 ? 'mid' : 'low';
      if (nextLevel !== lastLevelRef.current) {
        lastLevelRef.current = nextLevel;
        setVibeLevel(nextLevel);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const startLofi = () => {
    setErrorCode(null);
    stopLoopAndStream();
    if (!musicOn) {
      const enabled = SoundService.toggleMusic();
      onSyncMusicState(enabled);
    }
    const analyser = SoundService.getMusicAnalyser();
    if (analyser) {
      setSourceMode('lofi');
      lastLevelRef.current = 'low';
      setVibeLevel('low');
      startEnergyLoop(analyser);
    }
  };

  const startTabAudio = async () => {
    setErrorCode(null);
    stopLoopAndStream();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach((tr) => tr.stop());
        setErrorCode('tab');
        return;
      }
      stream.getVideoTracks().forEach((tr) => tr.stop());

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(new MediaStream(audioTracks));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      audioTracks[0].onended = () => {
        stopLoopAndStream();
        setSourceMode('idle');
      };

      externalStreamRef.current = stream;
      externalCtxRef.current = ctx;
      setSourceMode('tab');
      lastLevelRef.current = 'low';
      setVibeLevel('low');
      startEnergyLoop(analyser);
    } catch {
      setErrorCode('tab');
      setSourceMode('idle');
    }
  };

  const stop = () => {
    SoundService.playSoftClick();
    stopLoopAndStream();
    setSourceMode('idle');
  };

  const isActive = sourceMode !== 'idle';
  const vibeMood: CatMood =
    vibeLevel === 'idle'
      ? 'idle'
      : vibeLevel === 'high'
      ? 'shocked'
      : vibeLevel === 'mid'
      ? 'talking'
      : 'happy';

  return {
    sourceMode,
    isActive,
    canShareTab,
    vibeMood,
    vibeLevel,
    sensitivity,
    errorCode,
    analyserRef,
    metricsRef,
    setSensitivity,
    startLofi,
    startTabAudio,
    stop,
  };
}

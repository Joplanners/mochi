import { useEffect, useRef, useState } from 'react';
import { CatMood } from '../types/planner.types';
import { SoundService } from '../services/sound.service';

export type VibeSourceMode = 'idle' | 'lofi' | 'tab';

export interface VibeAudioController {
  sourceMode: VibeSourceMode;
  isActive: boolean;
  canShareTab: boolean;
  energy: number;
  vibeTilt: number;
  vibeBounce: number;
  vibeMood: CatMood;
  vibeLevel: 'idle' | 'low' | 'mid' | 'high';
  sensitivity: number;
  errorCode: 'tab' | null;
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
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
  const [energy, setEnergy] = useState<number>(0);
  const [vibeTilt, setVibeTilt] = useState<number>(0);
  const [vibeBounce, setVibeBounce] = useState<number>(0);
  const [sensitivity, setSensitivity] = useState<number>(1.35);
  const [errorCode, setErrorCode] = useState<'tab' | null>(null);
  const [canShareTab] = useState<boolean>(detectDesktopTabAudioSupport);

  const sensitivityRef = useRef<number>(1.35);
  sensitivityRef.current = sensitivity;

  const analyserRef = useRef<AnalyserNode | null>(null);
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
    setEnergy(0);
    setVibeTilt(0);
    setVibeBounce(0);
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

      // Suavizado exponencial para evitar saltos bruscos
      smoothEnergy = smoothEnergy * 0.72 + targetEnergy * 0.28;

      // Física sinusoidal continua: la fase SIEMPRE avanza aunque el volumen sea constante (cero parálisis!)
      const angularSpeed = 3.2 + smoothEnergy * 9.5; // rad/s
      phase += dt * angularSpeed;

      const maxTilt = 4 + smoothEnergy * 16; // entre ±4° (suave) y ±20° (frenético)
      const tilt = Math.sin(phase) * maxTilt;
      const bounce = -Math.abs(Math.sin(phase * 2)) * (2 + smoothEnergy * 13);

      setEnergy(smoothEnergy);
      setVibeTilt(tilt);
      setVibeBounce(bounce);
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

  // 3 niveles claros de energía y expresión facial (bajo -> medio cantando -> alto concierto)
  const isActive = sourceMode !== 'idle';
  const vibeLevel: 'idle' | 'low' | 'mid' | 'high' = !isActive
    ? 'idle'
    : energy >= 0.62
    ? 'high'
    : energy >= 0.28
    ? 'mid'
    : 'low';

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
    energy,
    vibeTilt,
    vibeBounce,
    vibeMood,
    vibeLevel,
    sensitivity,
    errorCode,
    analyserRef,
    setSensitivity,
    startLofi,
    startTabAudio,
    stop,
  };
}

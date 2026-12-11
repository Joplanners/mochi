import React, { useEffect, useRef } from 'react';
import { Monitor, Music2, Square } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { VibeAudioController } from '../../hooks/useVibeAudio';
import { KawaiiCard } from '../ui/KawaiiCard';
import { KawaiiButton } from '../ui/KawaiiButton';

interface VibeVisualizerViewProps {
  lang: Language;
  vibe: VibeAudioController;
}

export const VibeVisualizerView: React.FC<VibeVisualizerViewProps> = ({ lang, vibe }) => {
  const t = TRANSLATIONS[lang].vibe;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const catStageRef = useRef<HTMLDivElement>(null);
  const energyBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!vibe.isActive) {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && canvasRef.current) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      if (catStageRef.current) catStageRef.current.style.transform = '';
      if (energyBarRef.current) energyBarRef.current.style.width = '0%';
      return;
    }

    let rafId: number;
    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const { energy, tilt, bounce } = vibe.metricsRef.current;

      // Animación directa en DOM a 60 FPS (cero re-renders en React)
      if (catStageRef.current) {
        const scale = 1 + Math.min(0.1, energy * 0.1);
        catStageRef.current.style.transform = `translateY(${bounce.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      }
      if (energyBarRef.current) {
        energyBarRef.current.style.width = `${Math.round(energy * 100)}%`;
      }

      const analyser = vibe.analyserRef.current;
      const canvas = canvasRef.current;
      if (!analyser || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bufferLength = analyser.frequencyBinCount;
      const freqData = new Uint8Array(bufferLength);
      const waveData = new Uint8Array(bufferLength);
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(waveData);

      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const bars = 40;
      const barWidth = width / bars;
      for (let i = 0; i < bars; i++) {
        const val = Math.min(1, (freqData[i + 2] / 255) * vibe.sensitivity);
        const barH = Math.max(6, val * (height * 0.74));
        const hue = 28 + i * 5;
        ctx.fillStyle = `hsla(${hue}, 90%, 66%, 0.75)`;
        const x = i * barWidth + 2;
        const y = height - barH;
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(4, barWidth - 4), barH, 6);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.lineWidth = energy >= 0.62 ? 4 : 2.5;
      ctx.strokeStyle = energy >= 0.62 ? '#FB7185' : '#FBBF24';
      const slice = width / waveData.length;
      for (let i = 0; i < waveData.length; i++) {
        const v = waveData[i] / 128.0;
        const y = (v * height) / 2;
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * slice, y);
      }
      ctx.stroke();
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [vibe.isActive, vibe.sensitivity, vibe.analyserRef, vibe.metricsRef]);

  const statusText =
    vibe.vibeLevel === 'idle'
      ? t.statusIdle
      : vibe.vibeLevel === 'high'
      ? t.statusHighBeat
      : vibe.vibeLevel === 'mid'
      ? t.statusMidBeat
      : vibe.sourceMode === 'lofi'
      ? t.statusLofi
      : t.statusTab;

  return (
    <KawaiiCard padding="lg" className="space-y-5 mb-24">
      <div>
        <h2 className="text-2xl font-black text-[#5C3A21] dark:text-amber-200">{t.title}</h2>
        <p className="mt-1.5 text-xs sm:text-sm font-medium text-stone-600 dark:text-purple-200 bg-amber-50 dark:bg-[#13111C] p-3 rounded-2xl border-2 border-amber-200 dark:border-purple-800 leading-relaxed">
          {t.purposeBanner}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <KawaiiButton
          variant={vibe.sourceMode === 'lofi' ? 'primary' : 'secondary'}
          onClick={vibe.startLofi}
        >
          <Music2 className="w-4 h-4" /> {t.modeLofi}
        </KawaiiButton>

        {vibe.canShareTab && (
          <KawaiiButton
            variant={vibe.sourceMode === 'tab' ? 'primary' : 'secondary'}
            onClick={vibe.startTabAudio}
          >
            <Monitor className="w-4 h-4" /> {t.modeTab}
          </KawaiiButton>
        )}

        {vibe.isActive && (
          <KawaiiButton variant="danger" onClick={vibe.stop}>
            <Square className="w-3.5 h-3.5" /> {t.stopBtn}
          </KawaiiButton>
        )}

        <label className="ml-auto inline-flex items-center gap-2 text-xs font-extrabold bg-amber-50 dark:bg-[#13111C] px-3 py-1.5 rounded-2xl border-2 border-[#5C3A21]/30 dark:border-amber-400/50">
          <span>🎛️ {t.sensitivityLabel}</span>
          <input
            type="range"
            min={0.5}
            max={2.4}
            step={0.1}
            value={vibe.sensitivity}
            onChange={(e) => vibe.setSensitivity(Number(e.target.value))}
            className="w-20 accent-orange-500"
          />
        </label>
      </div>

      {vibe.errorCode === 'tab' && (
        <p className="text-xs font-bold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 p-2.5 rounded-xl border border-rose-200 dark:border-rose-800">
          {t.errorTab}
        </p>
      )}

      <div className="relative h-72 rounded-3xl overflow-hidden bg-gradient-to-b from-[#1a1126] via-[#26163b] to-[#140d18] border-4 border-[#5C3A21] dark:border-amber-400 flex flex-col items-center justify-center">
        <canvas
          ref={canvasRef}
          width={760}
          height={280}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />

        <div className="relative z-10 flex flex-col items-center">
          <div ref={catStageRef} className="will-change-transform">
            <FluffyOrangeCat
              mood={vibe.vibeMood}
              size={165}
              vibeActive={vibe.isActive}
              vibeEnergy={vibe.vibeLevel === 'high' ? 0.8 : vibe.vibeLevel === 'mid' ? 0.45 : 0.15}
            />
          </div>
          <p className="mt-2 px-3.5 py-1 rounded-full bg-black/55 backdrop-blur text-xs font-extrabold text-amber-200 text-center">
            {statusText}
          </p>
        </div>

        <div className="absolute bottom-3 left-4 right-4 z-10 flex items-center gap-2">
          <span className="text-[10px] font-black uppercase text-amber-200/80 shrink-0">{t.energyLabel}</span>
          <div className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              ref={energyBarRef}
              className="h-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400"
              style={{ width: '0%' }}
            />
          </div>
        </div>
      </div>
    </KawaiiCard>
  );
};

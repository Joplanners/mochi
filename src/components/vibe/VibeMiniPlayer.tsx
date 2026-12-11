import React, { useEffect, useRef } from 'react';
import { Maximize2, Square } from 'lucide-react';
import { Language } from '../../types/planner.types';
import { TRANSLATIONS } from '../../i18n/translations';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { VibeAudioController } from '../../hooks/useVibeAudio';
import { SoundService } from '../../services/sound.service';

interface VibeMiniPlayerProps {
  lang: Language;
  vibe: VibeAudioController;
  onExpand: () => void;
}

/** Miniatura circular compacta del mismo tamaño que el Mochi minimizado (visible incluso en pantalla dividida en PC, oculta en móvil) */
export const VibeMiniPlayer: React.FC<VibeMiniPlayerProps> = ({ lang, vibe, onExpand }) => {
  const t = TRANSLATIONS[lang].vibe;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!vibe.isActive || !vibe.canShareTab) return;

    let rafId: number;
    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const analyser = vibe.analyserRef.current;
      const canvas = canvasRef.current;
      if (!analyser || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(freqData);

      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const bars = 12;
      const barW = width / bars;
      for (let i = 0; i < bars; i++) {
        const val = Math.min(1, (freqData[i + 2] / 255) * vibe.sensitivity);
        const h = Math.max(4, val * (height * 0.72));
        ctx.fillStyle = `hsla(${28 + i * 11}, 92%, 66%, 0.72)`;
        ctx.fillRect(i * barW + 1, height - h, Math.max(2, barW - 2), h);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [vibe.isActive, vibe.canShareTab, vibe.sensitivity, vibe.analyserRef]);

  // Visible en escritorio a cualquier ancho (incluye pantalla dividida), oculto en móvil
  if (!vibe.isActive || !vibe.canShareTab) return null;

  return (
    <div className="fixed bottom-32 left-4 z-40 group">
      {/* Micro-botón de detener en la esquina superior derecha */}
      <button
        type="button"
        title={t.stopBtn}
        onClick={(e) => {
          e.stopPropagation();
          vibe.stop();
        }}
        className="absolute -top-1.5 -right-1.5 z-20 p-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white border-2 border-[#5C3A21] dark:border-amber-300 shadow transition hover:scale-110"
      >
        <Square className="w-2.5 h-2.5 fill-current" />
      </button>

      {/* Etiqueta flotante de expandir arriba a la izquierda */}
      <span className="pointer-events-none absolute -top-2 -left-1 z-20 bg-orange-400 dark:bg-amber-400 text-white dark:text-[#13111C] text-[10px] font-black px-2 py-0.5 rounded-full border border-[#5C3A21] inline-flex items-center gap-0.5">
        <Maximize2 className="w-2.5 h-2.5" /> 🎵
      </span>

      {/* Orbe circular del mismo tamaño que el icono minimizado del chat de Mochi */}
      <button
        type="button"
        title={t.miniExpand}
        onClick={() => {
          SoundService.playSoftClick();
          onExpand();
        }}
        className="relative w-[92px] h-[92px] rounded-full overflow-hidden bg-gradient-to-b from-[#1a1126] via-[#26163b] to-[#140d18] border-4 border-[#5C3A21] dark:border-amber-400 shadow-[4px_4px_0px_#5C3A21] dark:shadow-[4px_4px_0px_#7C3AED] flex items-center justify-center hover:scale-105 transition"
      >
        <canvas
          ref={canvasRef}
          width={92}
          height={92}
          className="absolute inset-0 w-full h-full pointer-events-none opacity-90"
        />
        <div className="relative z-10">
          <FluffyOrangeCat
            mood={vibe.vibeMood}
            size={66}
            vibeActive
            vibeTilt={vibe.vibeTilt}
            vibeBounce={vibe.vibeBounce * 0.5}
            vibeEnergy={vibe.energy}
          />
        </div>
      </button>
    </div>
  );
};

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { FluffyOrangeCat } from '../../assets/svg/FluffyOrangeCat';
import { Language } from '../../types/planner.types';
import { SoundService } from '../../services/sound.service';

interface CinematicIntroProps {
  lang: Language;
  skipLabel: string;
  onFinish: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ skipLabel, onFinish }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const catWrapperRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const playedSoundRef = useRef<boolean>(false);

  const playIfNotPlayed = (onlyIfAlreadyRunning: boolean) => {
    if (playedSoundRef.current) return;
    const played = SoundService.playIntroJingle(onlyIfAlreadyRunning);
    if (played) {
      playedSoundRef.current = true;
    }
  };

  useEffect(() => {
    // Suena automáticamente si el navegador ya confía en el sitio (como Netflix en visitas recurrentes)
    const soundTimer = window.setTimeout(() => {
      playIfNotPlayed(true);
    }, 120);

    const tl = gsap.timeline({
      onComplete: () => onFinish(),
    });

    tl.set(catWrapperRef.current, { scale: 0.2, opacity: 0 })
      // De pantalla negra a Zoom-In del Gato Naranja
      .to(catWrapperRef.current, {
        scale: 1.4,
        opacity: 1,
        duration: 1.0,
        ease: 'back.out(1.8)',
      })
      // Zoom-Out suave con saludo
      .to(catWrapperRef.current, {
        scale: 1.0,
        duration: 0.6,
        ease: 'power2.inOut',
      })
      .fromTo(
        titleRef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45 },
        '-=0.35'
      )
      .to(containerRef.current, {
        opacity: 0,
        duration: 0.45,
        delay: 0.55,
      });

    return () => {
      clearTimeout(soundTimer);
      tl.kill();
    };
  }, [onFinish]);

  return (
    <div
      ref={containerRef}
      onPointerDown={() => playIfNotPlayed(false)}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#140d18] text-white px-4"
    >
      {/* Botón superior pequeño "Saltar inicio / Skip Intro" */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          SoundService.playSoftClick();
          onFinish();
        }}
        className="absolute top-6 right-6 px-4 py-2 rounded-full bg-white/15 hover:bg-white/30 text-sm font-semibold backdrop-blur transition"
      >
        {skipLabel}
      </button>

      {/* Círculo de luz y Gato Naranja Peludo */}
      <div
        ref={catWrapperRef}
        className="p-8 rounded-full bg-gradient-to-tr from-amber-200/20 via-orange-300/30 to-pink-300/20 shadow-[0_0_80px_rgba(255,159,67,0.45)]"
      >
        <FluffyOrangeCat mood="happy" size={190} />
      </div>

      <div ref={titleRef} className="mt-6 text-center">
        <p className="text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-200">
          Mochi • Kawaii AI Planner ✨
        </p>
      </div>
    </div>
  );
};

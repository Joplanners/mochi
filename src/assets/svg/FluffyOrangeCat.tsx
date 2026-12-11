import React from 'react';
import { motion } from 'framer-motion';
import { CatMood } from '../../types/planner.types';

interface FluffyOrangeCatProps {
  mood?: CatMood;
  size?: number;
  className?: string;
  /** Ángulo en grados (0° = 12 en punto) para que las pupilas sigan el reloj Pomodoro */
  eyeTrackAngle?: number;
  /** Modo baile musical continuo sin reinicios de keyframes (cero parálisis) */
  vibeActive?: boolean;
  vibeTilt?: number;
  vibeBounce?: number;
  vibeEnergy?: number;
}

export const FluffyOrangeCat: React.FC<FluffyOrangeCatProps> = ({
  mood = 'idle',
  size = 120,
  className = '',
  eyeTrackAngle,
  vibeActive = false,
  vibeTilt = 0,
  vibeBounce = 0,
  vibeEnergy = 0,
}) => {
  const hasEyeTracking = typeof eyeTrackAngle === 'number';
  const rad = hasEyeTracking ? ((eyeTrackAngle - 90) * Math.PI) / 180 : 0;
  const pupilDx = hasEyeTracking ? Math.cos(rad) * 3.4 : 0;
  const pupilDy = hasEyeTracking ? Math.sin(rad) * 3.4 : 0;

  const svgContent = (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full drop-shadow-md"
    >
      {/* COLA NARANJA SÚPER PELUDA */}
      <motion.g
        style={{ originX: '140px', originY: '150px' }}
        animate={{ rotate: vibeActive && vibeEnergy > 0.35 ? [-18, 22, -18] : [-8, 12, -8] }}
        transition={{ duration: vibeActive && vibeEnergy > 0.35 ? 0.5 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M140 155 C185 155, 195 100, 165 85 C145 75, 135 115, 135 140 Z"
          fill="#FF9F43"
          stroke="#5C3A21"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M165 85 C175 95, 178 110, 162 115"
          stroke="#FFEAA7"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </motion.g>

      {/* CUERPO PELUDITO */}
      <path
        d="M55 130 C45 165, 55 185, 100 185 C145 185, 155 165, 145 130 Z"
        fill="#FF9F43"
        stroke="#5C3A21"
        strokeWidth="5"
      />
      <path
        d="M78 135 C72 155, 85 172, 100 172 C115 172, 128 155, 122 135 Z"
        fill="#FFF3E0"
      />

      {/* OREJITA IZQUIERDA */}
      <motion.g
        style={{ originX: '60px', originY: '65px' }}
        animate={{ rotate: vibeActive ? [-8, 6, -8] : [0, -5, 0, 0] }}
        transition={{ duration: vibeActive ? 0.45 : 3.5, repeat: Infinity }}
      >
        <path
          d="M42 78 L32 28 L82 52 Z"
          fill="#FF9F43"
          stroke="#5C3A21"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M46 70 L39 38 L72 54 Z" fill="#FF7675" />
      </motion.g>

      {/* OREJITA DERECHA */}
      <motion.g
        style={{ originX: '140px', originY: '65px' }}
        animate={{ rotate: vibeActive ? [8, -6, 8] : [0, 6, 0, 0] }}
        transition={{ duration: vibeActive ? 0.45 : 4, repeat: Infinity, delay: 0.25 }}
      >
        <path
          d="M158 78 L168 28 L118 52 Z"
          fill="#FF9F43"
          stroke="#5C3A21"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M154 70 L161 38 L128 54 Z" fill="#FF7675" />
      </motion.g>

      {/* CABEZA CON MEJILLAS SÚPER PELUDAS */}
      <path
        d="M45 85 C30 92, 22 105, 35 115 C25 125, 38 138, 55 138 C70 145, 130 145, 145 138 C162 138, 175 125, 165 115 C178 105, 170 92, 155 85 C148 52, 52 52, 45 85 Z"
        fill="#FF9F43"
        stroke="#5C3A21"
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* Rayitas Tabby */}
      <path d="M100 55 L100 72" stroke="#E17055" strokeWidth="5" strokeLinecap="round" />
      <path d="M86 58 L92 72" stroke="#E17055" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M114 58 L108 72" stroke="#E17055" strokeWidth="4.5" strokeLinecap="round" />

      {/* Mejillas sonrojadas */}
      <ellipse cx="58" cy="112" rx="10" ry="6" fill="#FF7675" opacity="0.65" />
      <ellipse cx="142" cy="112" rx="10" ry="6" fill="#FF7675" opacity="0.65" />

      {/* OJOS SEGÚN MOOD O SEGUIMIENTO POMODORO */}
      {mood === 'happy' || mood === 'celebrating' ? (
        <>
          <path d="M62 98 Q72 86 82 98" stroke="#5C3A21" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M118 98 Q128 86 138 98" stroke="#5C3A21" strokeWidth="5" strokeLinecap="round" fill="none" />
        </>
      ) : mood === 'shocked' ? (
        <>
          <circle cx="72" cy="96" r="11" fill="#FFFFFF" stroke="#5C3A21" strokeWidth="4" />
          <circle cx={72 + pupilDx * 0.7} cy={96 + pupilDy * 0.7} r="4.2" fill="#5C3A21" />
          <circle cx="128" cy="96" r="11" fill="#FFFFFF" stroke="#5C3A21" strokeWidth="4" />
          <circle cx={128 + pupilDx * 0.7} cy={96 + pupilDy * 0.7} r="4.2" fill="#5C3A21" />
          <path d="M155 70 C150 82, 166 82, 155 70 Z" fill="#74B9FF" stroke="#0984E3" strokeWidth="2" />
        </>
      ) : hasEyeTracking ? (
        <>
          <circle cx="72" cy="96" r="11" fill="#FFFFFF" stroke="#5C3A21" strokeWidth="3.5" />
          <circle cx={72 + pupilDx} cy={96 + pupilDy} r="5.5" fill="#5C3A21" />
          <circle cx={70 + pupilDx} cy={94 + pupilDy} r="2" fill="#FFFFFF" />

          <circle cx="128" cy="96" r="11" fill="#FFFFFF" stroke="#5C3A21" strokeWidth="3.5" />
          <circle cx={128 + pupilDx} cy={96 + pupilDy} r="5.5" fill="#5C3A21" />
          <circle cx={126 + pupilDx} cy={94 + pupilDy} r="2" fill="#FFFFFF" />
        </>
      ) : (
        <>
          <circle cx="72" cy="96" r="9" fill="#5C3A21" />
          <circle cx="69" cy="93" r="3.5" fill="#FFFFFF" />
          <circle cx="75" cy="99" r="1.5" fill="#FFFFFF" />
          <circle cx="128" cy="96" r="9" fill="#5C3A21" />
          <circle cx="125" cy="93" r="3.5" fill="#FFFFFF" />
          <circle cx="131" cy="99" r="1.5" fill="#FFFFFF" />
        </>
      )}

      {/* HOCICO Y NARIZ */}
      <ellipse cx="100" cy="110" rx="18" ry="13" fill="#FFF3E0" />
      <polygon points="95,103 105,103 100,109" fill="#FF7675" />

      {/* BOQUITA */}
      {mood === 'shocked' ? (
        <circle cx="100" cy="116" r="5" fill="#FF7675" stroke="#5C3A21" strokeWidth="3" />
      ) : mood === 'talking' || mood === 'celebrating' ? (
        <path d="M92 112 Q100 124 108 112 Z" fill="#FF7675" stroke="#5C3A21" strokeWidth="3" />
      ) : (
        <path
          d="M91 113 Q95.5 119 100 112 Q104.5 119 109 113"
          stroke="#5C3A21"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* BIGOTES */}
      <path d="M40 104 L20 100 M38 112 L18 114" stroke="#5C3A21" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M160 104 L180 100 M162 112 L182 114" stroke="#5C3A21" strokeWidth="3.5" strokeLinecap="round" />

      {/* PATITAS */}
      <ellipse cx="75" cy="142" rx="11" ry="8" fill="#FFF3E0" stroke="#5C3A21" strokeWidth="4" />
      <ellipse cx="125" cy="142" rx="11" ry="8" fill="#FFF3E0" stroke="#5C3A21" strokeWidth="4" />
    </svg>
  );

  // En modo Vibe usamos transform directo por frame (60fps fluido sin reinicios de keyframes)
  if (vibeActive) {
    const scale = 1 + Math.min(0.1, vibeEnergy * 0.1);
    return (
      <div
        className={`relative inline-flex items-center justify-center select-none will-change-transform ${className}`}
        style={{
          width: size,
          height: size,
          transform: `translateY(${vibeBounce.toFixed(1)}px) rotate(${vibeTilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
        }}
      >
        {svgContent}
      </div>
    );
  }

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      animate={{
        y: [0, -4, 0],
        scaleY: [1, 1.03, 1],
        scaleX: [1, 0.98, 1],
      }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
    >
      {svgContent}
    </motion.div>
  );
};

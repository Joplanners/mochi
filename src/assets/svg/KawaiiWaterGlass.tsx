import React, { useId } from 'react';
import { motion } from 'framer-motion';

interface KawaiiWaterGlassProps {
  filled: boolean;
  isGoalCelebration?: boolean;
  size?: number;
}

export const KawaiiWaterGlass: React.FC<KawaiiWaterGlassProps> = ({
  filled,
  isGoalCelebration = false,
  size = 34,
}) => {
  const clipId = useId();

  return (
    <motion.div
      style={{ width: size, height: size, transformOrigin: '50% 88%' }}
      className="relative inline-flex items-center justify-center select-none"
      animate={
        isGoalCelebration
          ? {
              rotate: [-22, 22, -22],
              y: [0, -2.5, 0],
              scale: [1, 1.06, 1],
            }
          : filled
          ? {
              rotate: [0, -10, 10, -4, 0],
              scale: [0.85, 1.12, 1],
              y: 0,
            }
          : {
              rotate: 0,
              scale: 1,
              y: 0,
            }
      }
      transition={
        isGoalCelebration
          ? {
              duration: 1.4,
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : {
              duration: 0.45,
              ease: 'easeOut',
            }
      }
    >
      <svg viewBox="0 0 48 48" fill="none" className="w-full h-full overflow-visible">
        <defs>
          <clipPath id={clipId}>
            <path d="M11 10 L37 10 L33.5 40 C33.2 42.2 31.4 43.5 29.2 43.5 L18.8 43.5 C16.6 43.5 14.8 42.2 14.5 40 Z" />
          </clipPath>
        </defs>

        {/* Destellos kawaii solo cuando el 8vo vaso celebra los 2L */}
        {isGoalCelebration && (
          <motion.g
            animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '24px 12px' }}
          >
            <path d="M6 10 L7.5 6.5 L9 10 L12.5 11.5 L9 13 L7.5 16.5 L6 13 L2.5 11.5 Z" fill="#FBBF24" />
            <path d="M40 7 L41 4.5 L42 7 L44.5 8 L42 9 L41 11.5 L40 9 L37.5 8 Z" fill="#F472B6" />
          </motion.g>
        )}

        {/* Fondo translúcido del vaso (compatible modo claro y oscuro) */}
        <path
          d="M11 10 L37 10 L33.5 40 C33.2 42.2 31.4 43.5 29.2 43.5 L18.8 43.5 C16.6 43.5 14.8 42.2 14.5 40 Z"
          className={
            filled
              ? 'fill-sky-100/90 dark:fill-sky-950/80'
              : 'fill-white/70 dark:fill-[#13111C]/90'
          }
        />

        {/* Nivel de agua animado dentro del vaso */}
        <g clipPath={`url(#${clipId})`}>
          <motion.g
            initial={false}
            animate={{ y: filled ? 0 : 30 }}
            transition={{ type: 'spring', stiffness: 180, damping: 18 }}
          >
            <path
              d="M8 18 Q16 14 24 18 T40 18 L40 46 L8 46 Z"
              className={
                isGoalCelebration
                  ? 'fill-sky-400 dark:fill-cyan-400'
                  : 'fill-sky-400/90 dark:fill-sky-400'
              }
            />
            <path
              d="M8 20 Q16 17 24 20 T40 20 L40 46 L8 46 Z"
              className="fill-sky-300/60 dark:fill-sky-300/40"
            />
          </motion.g>
        </g>

        {/* Contorno del vaso */}
        <path
          d="M11 10 L37 10 L33.5 40 C33.2 42.2 31.4 43.5 29.2 43.5 L18.8 43.5 C16.6 43.5 14.8 42.2 14.5 40 Z"
          strokeWidth="2.8"
          strokeLinejoin="round"
          className={
            filled
              ? 'stroke-[#5C3A21] dark:stroke-amber-300'
              : 'stroke-sky-300 dark:stroke-sky-600/80'
          }
        />

        {/* Brillo vertical del cristal */}
        <path
          d="M15 15 L16.8 34"
          strokeWidth="2"
          strokeLinecap="round"
          className="stroke-white/75 dark:stroke-white/40"
        />

        {/* Carita del vaso */}
        {filled ? (
          <g>
            {/* Mejillitas rosadas */}
            <ellipse cx="17.5" cy="31.5" rx="2.4" ry="1.4" fill="#FB7185" opacity="0.85" />
            <ellipse cx="30.5" cy="31.5" rx="2.4" ry="1.4" fill="#FB7185" opacity="0.85" />

            {isGoalCelebration ? (
              <>
                {/* Ojitos súper felices ^ ^ al completar los 8 vasos (2L) */}
                <path
                  d="M17.5 28 Q19.5 25 21.5 28"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                  className="stroke-[#5C3A21] dark:stroke-[#13111C]"
                />
                <path
                  d="M26.5 28 Q28.5 25 30.5 28"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                  className="stroke-[#5C3A21] dark:stroke-[#13111C]"
                />
                {/* Sonrisa abierta alegre */}
                <path
                  d="M21 31 Q24 35.5 27 31 Z"
                  fill="#FB7185"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  className="stroke-[#5C3A21] dark:stroke-[#13111C]"
                />
              </>
            ) : (
              <>
                {/* Ojitos felices con brillo kawaii */}
                <circle cx="19.5" cy="28" r="2" className="fill-[#5C3A21] dark:fill-[#13111C]" />
                <circle cx="18.9" cy="27.3" r="0.7" fill="#FFFFFF" />
                <circle cx="28.5" cy="28" r="2" className="fill-[#5C3A21] dark:fill-[#13111C]" />
                <circle cx="27.9" cy="27.3" r="0.7" fill="#FFFFFF" />
                {/* Sonrisita tierna */}
                <path
                  d="M21.5 31.5 Q24 34 26.5 31.5"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                  className="stroke-[#5C3A21] dark:stroke-[#13111C]"
                />
              </>
            )}
          </g>
        ) : (
          /* Gotita tenue cuando el vaso todavía está vacío */
          <path
            d="M24 22 C24 22 19.5 27.2 19.5 30.2 C19.5 32.7 21.5 34.5 24 34.5 C26.5 34.5 28.5 32.7 28.5 30.2 C28.5 27.2 24 22 24 22 Z"
            className="fill-sky-200/80 dark:fill-sky-800/70"
          />
        )}
      </svg>
    </motion.div>
  );
};

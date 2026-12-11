import React from 'react';
import { motion } from 'framer-motion';

interface StickerIconProps {
  stickerId: string;
  size?: number;
  animateFloat?: boolean;
  draggableCursor?: boolean;
}

export const StickerIcon: React.FC<StickerIconProps> = ({
  stickerId,
  size = 48,
  animateFloat = true,
  draggableCursor = false,
}) => {
  const renderSvg = () => {
    switch (stickerId) {
      case 'stk-fire': // URGENTE (Fueguito Kawaii)
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow">
            <path
              d="M32 6 C46 20, 54 32, 50 46 C46 56, 38 60, 32 60 C26 60, 18 56, 14 46 C10 32, 18 20, 32 6 Z"
              fill="#FF6B6B"
              stroke="#FFFFFF"
              strokeWidth="4"
            />
            <path
              d="M32 22 C40 30, 44 38, 41 48 C38 54, 34 56, 32 56 C30 56, 26 54, 23 48 C20 38, 24 30, 32 22 Z"
              fill="#FECA57"
            />
            <circle cx="26" cy="44" r="2.5" fill="#2D3436" />
            <circle cx="38" cy="44" r="2.5" fill="#2D3436" />
            <path d="M29 48 Q32 51 35 48" stroke="#2D3436" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'stk-star': // SOLO CITA (Estrella Mágica)
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow">
            <polygon
              points="32,6 40,22 58,25 45,38 48,56 32,47 16,56 19,38 6,25 24,22"
              fill="#FECA57"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="26" cy="32" r="2.5" fill="#5C3A21" />
            <circle cx="38" cy="32" r="2.5" fill="#5C3A21" />
            <ellipse cx="22" cy="35" rx="3" ry="1.5" fill="#FF7675" />
            <ellipse cx="42" cy="35" rx="3" ry="1.5" fill="#FF7675" />
            <path d="M29 36 Q32 39 35 36" stroke="#5C3A21" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
        );
      case 'stk-bell': // RECORDATORIO (Campanita / Nota)
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow">
            <path
              d="M16 46 L48 46 L44 26 C44 16, 20 16, 20 26 Z"
              fill="#A29BFE"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="50" r="6" fill="#FECA57" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="27" cy="33" r="2.2" fill="#FFFFFF" />
            <circle cx="37" cy="33" r="2.2" fill="#FFFFFF" />
          </svg>
        );
      case 'stk-matcha': // CHILL / RELAX (Boba Matcha Kawaii)
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow">
            <rect x="29" y="6" width="6" height="16" rx="3" fill="#FF7675" stroke="#FFFFFF" strokeWidth="2" />
            <path
              d="M18 20 L46 20 L42 54 C42 57, 22 57, 22 54 Z"
              fill="#55EFC4"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="26" cy="36" r="2.2" fill="#2D3436" />
            <circle cx="38" cy="36" r="2.2" fill="#2D3436" />
            <circle cx="26" cy="48" r="2.5" fill="#5C3A21" />
            <circle cx="33" cy="49" r="2.5" fill="#5C3A21" />
            <circle cx="38" cy="47" r="2.5" fill="#5C3A21" />
          </svg>
        );
      default: // 'stk-paw' META GATUNA (Huellita Naranja)
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow">
            <circle cx="32" cy="34" r="22" fill="#FFEAA7" stroke="#FFFFFF" strokeWidth="4" />
            <ellipse cx="32" cy="40" rx="10" ry="8" fill="#FF9F43" />
            <circle cx="21" cy="28" r="4.5" fill="#FF9F43" />
            <circle cx="28" cy="23" r="4.5" fill="#FF9F43" />
            <circle cx="36" cy="23" r="4.5" fill="#FF9F43" />
            <circle cx="43" cy="28" r="4.5" fill="#FF9F43" />
          </svg>
        );
    }
  };

  return (
    <motion.div
      style={{ width: size, height: size }}
      className={`select-none ${draggableCursor ? 'cursor-grab active:cursor-grabbing' : ''}`}
      animate={
        animateFloat
          ? { y: [0, -3, 0], rotate: [-3, 3, -3] }
          : undefined
      }
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      whileHover={{ scale: 1.2, rotate: 8 }}
      whileTap={{ scale: 0.92 }}
    >
      {renderSvg()}
    </motion.div>
  );
};

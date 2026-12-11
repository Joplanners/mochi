import React from 'react';

export type KawaiiButtonVariant = 'primary' | 'active' | 'secondary' | 'soft' | 'danger';
export type KawaiiButtonSize = 'xs' | 'sm' | 'md';

interface KawaiiButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: KawaiiButtonVariant;
  size?: KawaiiButtonSize;
}

const VARIANT_CLASSES: Record<KawaiiButtonVariant, string> = {
  // Naranja Mochi cálido (acción principal)
  primary:
    'bg-orange-400 hover:bg-orange-500 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-[#13111C] border-2 border-[#5C3A21] dark:border-amber-300 shadow-[2px_2px_0px_#5C3A21] dark:shadow-[2px_2px_0px_#7C3AED]',
  // Café Mochi / Morado profundo (estado activo o pestaña seleccionada)
  active:
    'bg-[#5C3A21] hover:bg-[#4A2E1B] dark:bg-purple-900 dark:hover:bg-purple-800 text-amber-100 dark:text-amber-200 border-2 border-[#5C3A21] dark:border-amber-400 shadow-[2px_2px_0px_#000] dark:shadow-[2px_2px_0px_#7C3AED]',
  // Crema / Oscuro limpio (acción secundaria estándar)
  secondary:
    'bg-white hover:bg-amber-50 dark:bg-[#13111C] dark:hover:bg-purple-950/60 text-[#5C3A21] dark:text-amber-100 border-2 border-[#5C3A21] dark:border-amber-400 shadow-[2px_2px_0px_#5C3A21] dark:shadow-[2px_2px_0px_#7C3AED]',
  // Tono suave pastel (chips, presets, controles ligeros)
  soft:
    'bg-amber-100 hover:bg-amber-200 dark:bg-purple-900/60 dark:hover:bg-purple-800/80 text-[#5C3A21] dark:text-amber-100 border-2 border-[#5C3A21] dark:border-amber-400',
  // Solo para acciones destructivas o Detener
  danger:
    'bg-rose-500 hover:bg-rose-600 text-white border-2 border-[#5C3A21] dark:border-rose-300 shadow-[2px_2px_0px_#5C3A21]',
};

const SIZE_CLASSES: Record<KawaiiButtonSize, string> = {
  xs: 'px-2.5 py-1 rounded-xl text-xs font-extrabold',
  sm: 'px-3.5 py-1.5 rounded-2xl text-xs font-extrabold',
  md: 'px-5 py-2.5 rounded-2xl text-sm font-black',
};

export const KawaiiButton: React.FC<KawaiiButtonProps> = ({
  variant = 'secondary',
  size = 'sm',
  className = '',
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 transition hover:scale-[1.03] active:scale-95 disabled:opacity-50 disabled:hover:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    />
  );
};

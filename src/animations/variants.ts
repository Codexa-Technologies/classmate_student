import type { Variants } from 'framer-motion';

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit:   { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show:   { opacity: 1, transition: { duration: 0.25 } },
  exit:   { opacity: 0, transition: { duration: 0.2 } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  show:   { opacity: 1, scale: 1, transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit:   { opacity: 0, scale: 0.96, transition: { duration: 0.2 } },
};

export const slideRight: Variants = {
  hidden: { opacity: 0, x: -24 },
  show:   { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit:   { opacity: 0, x: -16, transition: { duration: 0.2 } },
};

export const sidebarVariants: Variants = {
  hidden: { x: '-100%', transition: { duration: 0.25, ease: 'easeIn' } },
  show:   { x: 0,       transition: { duration: 0.3,  ease: [0.25, 0.46, 0.45, 0.94] } },
};

export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 10 },
  show:   { opacity: 1, y: 0,  transition: { duration: 0.3, ease: 'easeOut' } },
  exit:   { opacity: 0, y: -6, transition: { duration: 0.2 } },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.92, y: 16 },
  show:   { opacity: 1, scale: 1,    y: 0,  transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit:   { opacity: 0, scale: 0.95, y: 8,  transition: { duration: 0.2 } },
};

export const modalBackdrop: Variants = fadeIn;
export const modalContent: Variants = modalVariants;

export function stagger(delay = 0.07): Variants {
  return {
    hidden: {},
    show:   { transition: { staggerChildren: delay } },
  };
}

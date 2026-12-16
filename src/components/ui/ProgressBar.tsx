import { motion } from 'framer-motion';

interface ProgressBarProps { value: number; color?: string; delay?: number; height?: string; }

export default function ProgressBar({ value, color = '#3B82F6', delay = 0, height = 'h-1.5' }: ProgressBarProps) {
  return (
    <div className={`${height} rounded-full overflow-hidden`} style={{ background: 'var(--color-border)' }}>
      <motion.div className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.8, delay, ease: 'easeOut' }} />
    </div>
  );
}

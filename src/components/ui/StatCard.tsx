import { motion } from 'framer-motion';
import { useCountUp } from '../../hooks/useCountUp';

interface StatCardProps {
  title: string;
  value: number | string;
  suffix?: string;
  prefix?: string;
  icon: React.ReactNode;
  iconBg?: string;
  subtitle?: string;
  subtitleColor?: string;
  delay?: number;
  gradient?: string;
}

export default function StatCard({ title, value, prefix = '', suffix = '', icon, iconBg, subtitle, subtitleColor, delay = 0, gradient }: StatCardProps) {
  const numeric = typeof value === 'number' ? value : parseFloat(String(value)) || 0;
  const animated = useCountUp(numeric, 800, true);
  const display = typeof value === 'string' && isNaN(parseFloat(value)) ? value : `${prefix}${animated}${suffix}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="card-hover p-5 relative overflow-hidden"
      style={gradient ? { background: gradient } : {}}>
      {gradient && <div className="absolute inset-0 opacity-10" style={{ background: 'radial-gradient(circle at top right, white, transparent)' }} />}
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg || 'bg-electric-50'}`}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-black" style={{ color: gradient ? '#fff' : 'var(--color-text-primary)' }}>{display}</p>
      <p className="text-xs font-semibold mt-0.5" style={{ color: gradient ? 'rgba(255,255,255,0.7)' : 'var(--color-text-muted)' }}>{title}</p>
      {subtitle && (
        <p className={`text-xs mt-1 font-medium ${subtitleColor || 'text-electric-600'}`}
          style={gradient ? { color: 'rgba(255,255,255,0.8)' } : {}}>
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}

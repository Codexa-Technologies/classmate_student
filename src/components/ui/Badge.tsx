interface BadgeProps {
  label: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'gray' | 'neutral';
  dot?: boolean;
}

const STYLES: Record<string, string> = {
  success: 'badge-green',
  warning: 'badge-yellow',
  danger:  'badge-red',
  info:    'badge-blue',
  purple:  'badge-purple',
  gray:    'badge-gray',
};

const DOT_COLORS: Record<string, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger:  'bg-danger',
  info:    'bg-electric-500',
  purple:  'bg-violet-600',
  gray:    'bg-slate-400',
};

export default function Badge({ label, variant = 'info', dot }: BadgeProps) {
  const safeVariant = variant === 'neutral' ? 'gray' : variant;
  return (
    <span className={STYLES[safeVariant]}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${DOT_COLORS[variant]}`} />}
      {label}
    </span>
  );
}

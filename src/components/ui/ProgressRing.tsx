interface ProgressRingProps { value: number; size?: number; stroke?: number; color?: string; label?: string; }

export default function ProgressRing({ value, size = 80, stroke = 7, color = '#3B82F6', label }: ProgressRingProps) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, value)) / 100) * circ;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-border)" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-black" style={{ color: 'var(--color-text-primary)' }}>{value}%</span>
        {label && <span className="text-[9px] font-semibold" style={{ color: 'var(--color-text-muted)' }}>{label}</span>}
      </div>
    </div>
  );
}

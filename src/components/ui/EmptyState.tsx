interface EmptyStateProps { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode; }

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {icon && <div className="mb-4 opacity-40">{icon}</div>}
      <p className="font-bold text-base mb-1" style={{ color: 'var(--color-text-primary)' }}>{title}</p>
      {description && <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>{description}</p>}
      {action}
    </div>
  );
}

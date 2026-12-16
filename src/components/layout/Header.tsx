import { useState } from 'react';
import { Menu, Bell, Sun, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { scaleIn } from '../../animations/variants';

interface HeaderProps {
  title: string;
  subtitle: string;
  onMenuClick: () => void;
}

export default function Header({ title, subtitle, onMenuClick }: HeaderProps) {
  const { user } = useAuth();
  const [notifOpen, setNotifOpen]   = useState(false);
  const notifs = [
    { id: '1', title: 'New revision material', body: 'Algebra practice sheet is ready to view.' },
    { id: '2', title: 'Upcoming lesson', body: 'Mathematics lesson starts Saturday at 8:00 AM.' },
  ];
  const unread = notifs.length;
  const markAll = () => setNotifOpen(false);

  return (
    <header className="flex items-center justify-between px-4 lg:px-6 py-3 flex-shrink-0"
      style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>

      <div className="flex items-center gap-3">
        <button onClick={onMenuClick}
          className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center transition-colors hover:bg-[var(--color-surface-2)]"
          style={{ color: 'var(--color-text-secondary)' }}>
          <Menu size={20} />
        </button>
        <div>
          <h1 className="font-bold text-base leading-tight" style={{ color: 'var(--color-text-primary)' }}>{title}</h1>
          {subtitle && <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-50 text-amber-500" title="Light theme">
          <Sun size={18} />
        </div>

        {/* Notifications */}
        <div className="relative">
          <button onClick={() => setNotifOpen(v => !v)}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors hover:bg-[var(--color-surface-2)] relative"
            style={{ color: 'var(--color-text-secondary)' }}>
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
            )}
          </button>
          <AnimatePresence>
            {notifOpen && (
              <motion.div variants={scaleIn} initial="hidden" animate="show" exit="exit"
                className="absolute right-0 top-11 w-80 rounded-xl shadow-modal z-50 overflow-hidden"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center justify-between px-4 py-3"
                  style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <p className="font-bold text-sm" style={{ color: 'var(--color-text-primary)' }}>
                    Notifications {unread > 0 && <span className="text-electric-600">({unread})</span>}
                  </p>
                  {unread > 0 && (
                    <button onClick={markAll} className="text-xs text-electric-600 font-medium hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifs.length === 0 ? (
                    <p className="text-center py-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>No notifications</p>
                  ) : notifs.slice(0, 12).map(n => (
                    <div key={n.id} className="px-4 py-3 transition-colors hover:bg-[var(--color-surface-2)]"
                      style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-electric-500 rounded-full mt-1.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>{n.title}</p>
                          <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--color-text-muted)' }}>{n.body}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User chip */}
        <div className="flex items-center gap-2 pl-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold"
            style={{ background: 'linear-gradient(135deg,#2563EB,#7C3AED)' }}>
            {user?.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <ChevronDown size={14} style={{ color: 'var(--color-text-muted)' }} />
        </div>
      </div>
    </header>
  );
}

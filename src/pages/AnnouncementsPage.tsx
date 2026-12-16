import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, AlertCircle, CheckCheck, ChevronDown } from 'lucide-react';
import Badge from '../components/ui/Badge';
import { formatDate } from '../utils/helpers';
import { stagger, fadeUp } from '../animations/variants';
import type { Announcement } from '../types';

interface AnnouncementsPageProps {
  announcements: Announcement[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export default function AnnouncementsPage({ announcements, onMarkRead, onMarkAllRead }: AnnouncementsPageProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const unreadCount = announcements.filter(a => !a.read).length;
  const filtered = announcements
    .filter(a => filter === 'all' || (filter === 'unread' ? !a.read : a.read))
    .sort((a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime());

  const toggle = (id: string, isRead: boolean) => {
    setExpanded(prev => prev === id ? null : id);
    if (!isRead) onMarkRead(id);
  };

  return (
    <div className="max-w-3xl space-y-5">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['all', 'unread', 'read'] as const).map(f => (
            <motion.button
              key={f}
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilter(f)}
              className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all capitalize ${filter === f ? 'bg-primary-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-text-secondary hover:bg-slate-50'}`}
            >
              {f}{f === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
            </motion.button>
          ))}
        </div>
        {unreadCount > 0 && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onMarkAllRead}
            className="flex items-center gap-1.5 text-xs text-primary-600 font-semibold hover:underline"
          >
            <CheckCheck size={14} />
            Mark all as read
          </motion.button>
        )}
      </div>

      {/* List */}
      <motion.div variants={stagger(0.06)} initial="hidden" animate="show" className="space-y-3">
        {filtered.map(a => (
          <motion.div
            key={a.id}
            variants={fadeUp}
            layout
            className={`card overflow-hidden transition-all ${!a.read ? 'border-primary-100 ring-1 ring-primary-100' : ''}`}
          >
            <div
              className="p-4 cursor-pointer"
              onClick={() => toggle(a.id, a.read)}
            >
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${a.priority === 'important' ? 'bg-red-50' : 'bg-blue-50'}`}>
                  {a.priority === 'important'
                    ? <AlertCircle size={17} className="text-red-500" />
                    : <Megaphone size={17} className="text-primary-600" />
                  }
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {!a.read && <span className="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0" />}
                    <p className={`text-sm font-semibold text-text-primary leading-snug ${!a.read ? '' : 'ml-4'}`}>{a.title}</p>
                    {a.priority === 'important' && <Badge label="Important" variant="danger" />}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap ml-4">
                    <span className="text-xs text-text-muted">{a.subject}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs text-text-muted">{a.teacher}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs text-text-muted">{formatDate(a.publishedDate)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge label={a.read ? 'Read' : 'New'} variant={a.read ? 'neutral' : 'info'} />
                  <motion.div animate={{ rotate: expanded === a.id ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown size={15} className="text-text-muted" />
                  </motion.div>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {expanded === a.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 ml-12 text-sm text-text-secondary leading-relaxed border-t border-slate-100 pt-3">
                    {a.description}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <motion.div variants={fadeUp} className="card p-12 flex flex-col items-center text-center">
            <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
              <Megaphone size={24} className="text-slate-400" />
            </div>
            <p className="font-semibold text-text-primary">No announcements</p>
            <p className="text-sm text-text-muted mt-1">Check back later for updates from your teacher</p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

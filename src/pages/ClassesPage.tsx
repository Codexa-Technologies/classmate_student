import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, User, MapPin, Users, BookOpen } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import { formatCurrency, getAttendancePct } from '../utils/helpers';
import { stagger, fadeUp } from '../animations/variants';
import type { ClassItem, AttendanceRecord } from '../types';

interface ClassesPageProps {
  classes: ClassItem[];
  attendance: AttendanceRecord[];
}

export default function ClassesPage({ classes, attendance }: ClassesPageProps) {
  const [selected, setSelected] = useState<ClassItem | null>(null);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">Your enrolled class · Grade 11 Mathematics</p>
      </div>

      <motion.div variants={stagger(0.1)} initial="hidden" animate="show" className="grid gap-5">
        {classes.map(cls => {
          const recs = attendance.filter(a => a.classId === cls.id);
          const subject = typeof cls.subject === 'string' ? cls.subject : cls.subject.name;
          const teacher = typeof cls.teacher === 'string' ? cls.teacher : cls.teacher.name;
          const pct = getAttendancePct(recs);
          return (
            <motion.div
              key={cls.id}
              variants={fadeUp}
              whileHover={{ y: -4, boxShadow: '0 12px 32px -8px rgba(37,99,235,0.15)' }}
              className="card overflow-hidden cursor-pointer"
              onClick={() => setSelected(cls)}
            >
              {/* Color bar */}
              <div className="h-1.5 w-full" style={{ backgroundColor: cls.color ?? '#2563EB' }} />

              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${cls.color ?? '#2563EB'}15` }}>
                      <BookOpen size={20} style={{ color: cls.color ?? '#2563EB' }} />
                    </div>
                    <div>
                      <h3 className="font-bold text-text-primary text-base leading-none">{subject}</h3>
                      <p className="text-xs text-text-muted mt-1">{cls.grade ?? cls.level}</p>
                    </div>
                  </div>
                  <Badge label={cls.status === 'active' ? 'Active' : 'Inactive'} variant={cls.status === 'active' ? 'success' : 'neutral'} dot />
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-text-secondary">
                    <User size={13} className="text-text-muted flex-shrink-0" />
                    <span>{teacher}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-text-secondary">
                    <Clock size={13} className="text-text-muted flex-shrink-0" />
                    <span>{cls.day ?? 'Scheduled'} · {cls.time ?? ''}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-text-secondary">
                    <MapPin size={13} className="text-text-muted flex-shrink-0" />
                    <span>{cls.room ?? cls.branch?.name ?? 'To be confirmed'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-text-secondary">
                    <Users size={13} className="text-text-muted flex-shrink-0" />
                    <span>{cls.enrolledCount ?? 0} students enrolled</span>
                  </div>
                </div>

                {/* Attendance mini bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-text-muted">Your attendance</span>
                    <span className="font-semibold text-text-primary">{pct}%</span>
                  </div>
                  <ProgressBar value={pct} color={cls.color} />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-text-muted">Monthly fee</p>
                    <p className="text-base font-bold text-text-primary">{formatCurrency(cls.monthlyFee)}</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={e => { e.stopPropagation(); setSelected(cls); }}
                    className="text-xs font-semibold px-4 py-2 rounded-xl border-2 transition-all"
                    style={{ borderColor: cls.color ?? '#2563EB', color: cls.color ?? '#2563EB' }}
                  >
                    View Details
                  </motion.button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Detail Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Class Details">
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${selected.color}15` }}>
                <BookOpen size={22} style={{ color: selected.color }} />
              </div>
              <div>
                <h3 className="font-bold text-text-primary text-lg">{typeof selected.subject === 'string' ? selected.subject : selected.subject.name}</h3>
                <p className="text-sm text-text-muted">{selected.grade ?? selected.level}</p>
              </div>
              <div className="ml-auto">
                <Badge label={selected.status === 'active' ? 'Active' : 'Inactive'} variant={selected.status === 'active' ? 'success' : 'neutral'} dot />
              </div>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed">{selected.description ?? 'Class details and schedule are available to enrolled students.'}</p>

            <div className="bg-slate-50 rounded-xl p-4 space-y-3">
              {[
                { label: 'Teacher',      value: typeof selected.teacher === 'string' ? selected.teacher : selected.teacher.name },
                { label: 'Day',          value: selected.day ?? 'Scheduled' },
                { label: 'Time',         value: selected.time ?? '—' },
                { label: 'Room',         value: selected.room ?? selected.branch?.name ?? '—' },
                { label: 'Monthly Fee',  value: formatCurrency(selected.monthlyFee) },
                { label: 'Class Size',   value: `${selected.enrolledCount ?? 0} students` },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-text-muted">{label}</span>
                  <span className="font-semibold text-text-primary">{value}</span>
                </div>
              ))}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setSelected(null)}
              className="btn-primary w-full"
            >
              Close
            </motion.button>
          </div>
        )}
      </Modal>
    </div>
  );
}

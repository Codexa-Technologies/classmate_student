import { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck, CalendarX } from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import ProgressRing from '../components/ui/ProgressRing';
import ProgressBar from '../components/ui/ProgressBar';
import Badge from '../components/ui/Badge';
import { formatDate, getAttendancePct } from '../utils/helpers';
import { stagger, fadeUp } from '../animations/variants';
import type { AttendanceRecord } from '../types';

interface AttendancePageProps { attendance: AttendanceRecord[]; }

export default function AttendancePage({ attendance }: AttendancePageProps) {
  const [filter, setFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [subjectFilter, setSubjectFilter] = useState('all');

  const subjects = ['all', ...Array.from(new Set(attendance.map(a => a.subject)))];
  const filtered = attendance
    .filter(a => filter === 'all' || a.status === filter)
    .filter(a => subjectFilter === 'all' || a.subject === subjectFilter)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const present = attendance.filter(a => a.status === 'present').length;
  const absent  = attendance.filter(a => a.status === 'absent').length;
  const pct     = getAttendancePct(attendance);

  const subjectColors: Record<string, string> = { Mathematics: '#2563EB', Science: '#16A36A' };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Stats */}
      <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Overall" value={pct} suffix="%" icon={<CalendarCheck size={20} className="text-primary-600" />} iconBg="bg-primary-50" subtitle={pct >= 80 ? 'Good standing' : 'Needs improvement'} subtitleColor={pct >= 80 ? 'text-emerald-600' : 'text-red-500'} />
        <StatCard title="Total Classes" value={attendance.length} icon={<CalendarCheck size={20} className="text-slate-500" />} iconBg="bg-slate-50" />
        <StatCard title="Present" value={present} icon={<CalendarCheck size={20} className="text-emerald-600" />} iconBg="bg-emerald-50" subtitle={`${Math.round((present / attendance.length) * 100)}% of total`} subtitleColor="text-emerald-600" />
        <StatCard title="Absent" value={absent} icon={<CalendarX size={20} className="text-red-500" />} iconBg="bg-red-50" subtitle={`${Math.round((absent / attendance.length) * 100)}% of total`} subtitleColor="text-red-500" />
      </motion.div>

      {/* Per-subject rings */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.1 }} className="card p-5">
        <p className="section-title mb-5">Attendance by Subject</p>
        <div className="grid sm:grid-cols-2 gap-6">
          {Array.from(new Set(attendance.map(a => a.subject))).map(subject => {
            const recs = attendance.filter(a => a.subject === subject);
            const p = getAttendancePct(recs);
            const color = subjectColors[subject] ?? '#2563EB';
            return (
              <div key={subject} className="flex items-center gap-5">
                <ProgressRing value={p} size={80} stroke={7} color={color} label={subject.slice(0, 4)} />
                <div className="flex-1">
                  <p className="font-semibold text-text-primary text-sm mb-1">{subject}</p>
                  <p className="text-xs text-text-muted mb-2">{recs.filter(r => r.status === 'present').length} present / {recs.length} total</p>
                  <ProgressBar value={p} color={color} />
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* History table */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.15 }} className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <p className="section-title">Attendance History</p>
          <div className="flex gap-2 flex-wrap">
            <select
              value={subjectFilter}
              onChange={e => setSubjectFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-600/20 bg-white text-text-secondary"
            >
              {subjects.map(s => <option key={s} value={s}>{s === 'all' ? 'All Subjects' : s}</option>)}
            </select>
            {(['all', 'present', 'absent'] as const).map(f => (
              <motion.button
                key={f}
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilter(f)}
                className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all capitalize ${filter === f ? 'bg-primary-600 text-white shadow-sm' : 'bg-slate-100 text-text-secondary hover:bg-slate-200'}`}
              >
                {f}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                {['Date', 'Subject', 'Teacher', 'Status'].map(h => (
                  <th key={h} className="text-left py-2.5 px-3 label">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((rec, i) => (
                <motion.tr
                  key={rec.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors"
                >
                  <td className="py-3 px-3 text-text-secondary">{formatDate(rec.date)}</td>
                  <td className="py-3 px-3 font-semibold text-text-primary">{rec.subject}</td>
                  <td className="py-3 px-3 text-text-muted hidden sm:table-cell">{rec.teacher}</td>
                  <td className="py-3 px-3">
                    <Badge label={rec.status === 'present' ? 'Present' : 'Absent'} variant={rec.status === 'present' ? 'success' : 'danger'} dot />
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center text-sm text-text-muted py-10">No records found</p>
          )}
        </div>
      </motion.div>
    </div>
  );
}

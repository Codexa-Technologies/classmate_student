import { motion } from 'framer-motion';
import { ArrowUpRight, Award, BookOpen, CalendarCheck, CheckCircle2, Clock3, FileText, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { mockAttendance, mockClasses, mockResults, mockStudent } from '../data/mockData';

const classOnly = mockClasses.slice(0, 1);
const attendanceRecords = mockAttendance.filter(item => item.classId === classOnly[0]?.id);
const classResults = mockResults.filter(item => item.classId === classOnly[0]?.id);
const quickLinks = [{ label: 'My class', to: '/classes', icon: BookOpen, tone: 'indigo' }, { label: 'Class materials', to: '/materials', icon: FileText, tone: 'lime' }, { label: 'View results', to: '/results', icon: Award, tone: 'amber' }];

export default function DashboardPage() {
  const { user } = useAuth();
  const present = attendanceRecords.filter(item => item.status === 'present').length;
  const attendance = Math.round((present / attendanceRecords.length) * 100);
  const firstName = user?.name.split(' ')[0] ?? mockStudent.name.split(' ')[0];
  return <div className="mx-auto max-w-6xl space-y-6">
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="dashboard-hero overflow-hidden rounded-[26px] p-6 sm:p-8">
      <div className="relative z-10 max-w-xl"><p className="text-sm font-semibold text-lime-300">{new Date().toLocaleDateString('en-LK', { weekday: 'long', month: 'long', day: 'numeric' })}</p><h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">Hey {firstName},<br />let’s make today count.</h2><p className="mt-3 text-sm leading-6 text-white/55">You’re building a great streak. Keep your momentum going.</p><div className="mt-6 flex flex-wrap gap-2"><span className="hero-pill">{user?.studentCode ?? mockStudent.studentId}</span><span className="hero-pill">{user?.grade ?? mockStudent.grade}</span><span className="hero-pill">Term 02 · 2026</span></div></div><div className="hero-sun" /><div className="hero-grid" />
    </motion.section>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[
      { label: 'My class', value: '01', sub: 'enrolled', icon: BookOpen, color: 'text-indigo-600', bg: 'bg-indigo-50' },
      { label: 'Attendance', value: `${attendance}%`, sub: 'good standing', icon: CalendarCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
      { label: 'Results', value: classResults.length, sub: 'published', icon: Award, color: 'text-amber-600', bg: 'bg-amber-50' },
      { label: 'Next class', value: 'Sat', sub: '8:00 AM · Maths', icon: Clock3, color: 'text-violet-600', bg: 'bg-violet-50' },
    ].map(({ label, value, sub, icon: Icon, color, bg }, index) => <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .06 }} className="stat-tile"><div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${bg}`}><Icon size={19} className={color} /></div><p className="text-2xl font-black text-slate-900">{value}</p><p className="mt-1 text-xs font-semibold text-slate-500">{label} <span className="font-normal text-slate-400">· {sub}</span></p></motion.div>)}
    </div>
    <div className="grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
      <section className="surface-card p-5 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="eyebrow">Your class</p><h3 className="section-heading">Keep learning</h3></div><Link to="/classes" className="icon-link"><ArrowUpRight size={18} /></Link></div><div className="space-y-3">{classOnly.map(item => <div key={item.id} className="class-row"><div className="class-dot bg-indigo-500" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">Mathematics · Grade 11</p><p className="mt-1 text-xs text-slate-400">Saturday · 8:00 AM – 10:00 AM · Room 101</p></div><span className="status-chip">Active</span></div>)}</div><Link to="/materials" className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-50 py-3 text-xs font-bold text-indigo-600 hover:bg-indigo-50">Open class materials <ArrowUpRight size={14} /></Link></section>
      <section className="surface-card p-5 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="eyebrow">This class</p><h3 className="section-heading">Your progress</h3></div><Link to="/attendance" className="icon-link"><ArrowUpRight size={18} /></Link></div><div className="progress-ring-wrap"><div className="progress-ring" style={{ '--progress': `${attendance * 3.6}deg` } as React.CSSProperties}><div><strong>{attendance}%</strong><span>attendance</span></div></div></div><div className="mt-6 space-y-3 text-xs"><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-slate-500"><CheckCircle2 size={15} className="text-emerald-500" /> Lessons attended</span><b className="text-slate-800">{present} / {attendanceRecords.length}</b></div><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-slate-500"><Wallet size={15} className="text-amber-500" /> Monthly fee</span><b className="text-slate-800">Rs. 2,000</b></div></div></section>
    </div>
    <section><div className="mb-4 flex items-center justify-between"><div><p className="eyebrow">Shortcuts</p><h3 className="section-heading">Jump right in</h3></div></div><div className="grid gap-3 sm:grid-cols-3">{quickLinks.map(({ label, to, icon: Icon, tone }) => <Link key={to} to={to} className={`quick-card quick-${tone}`}><span><Icon size={19} /></span><div><p>{label}</p><small>Explore now</small></div><ArrowUpRight size={17} className="ml-auto opacity-50" /></Link>)}</div></section>
  </div>;
}

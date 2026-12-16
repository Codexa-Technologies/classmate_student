import { motion } from 'framer-motion';
import { ArrowUpRight, FileText, Users } from 'lucide-react';

export const teacherBatches = [
  { id: 'b1', name: 'Grade 11 Mathematics', type: 'Theory', schedule: 'Saturday · 8:00 AM – 10:00 AM', room: 'Room 101', students: 28, color: '#6366f1' },
  { id: 'b2', name: 'Grade 11 Mathematics', type: 'Revision', schedule: 'Wednesday · 4:00 PM – 6:00 PM', room: 'Room 204', students: 24, color: '#10b981' },
  { id: 'b3', name: 'O/L Paper Class', type: 'Past Papers', schedule: 'Sunday · 2:00 PM – 4:00 PM', room: 'Main Hall', students: 32, color: '#f59e0b' },
];

export const teacherStudents = [
  { name: 'Kasun Perera', id: 'CM2025001', batch: 'Grade 11 Mathematics', attendance: 92, status: 'Present' },
  { name: 'Amaya Fernando', id: 'CM2025002', batch: 'Grade 11 Mathematics', attendance: 88, status: 'Present' },
  { name: 'Dineth Silva', id: 'CM2025003', batch: 'Grade 11 Mathematics', attendance: 76, status: 'Late' },
  { name: 'Sithumi Jayawardena', id: 'CM2025004', batch: 'Grade 11 Mathematics', attendance: 96, status: 'Present' },
  { name: 'Ravindu Peiris', id: 'CM2025005', batch: 'O/L Paper Class', attendance: 81, status: 'Absent' },
  { name: 'Hiruni Senanayake', id: 'CM2025006', batch: 'Revision', attendance: 94, status: 'Present' },
];

export const teacherMaterials = [
  { title: 'Quadratic Equations — Revision Notes', type: 'PDF', batch: 'Grade 11 Mathematics', updated: 'Today', color: '#6366f1' },
  { title: 'O/L Past Paper 2023 — Paper I', type: 'PDF', batch: 'O/L Paper Class', updated: 'Yesterday', color: '#f59e0b' },
  { title: 'Algebra Practice Sheet 04', type: 'Worksheet', batch: 'Grade 11 Mathematics', updated: 'Jun 12', color: '#10b981' },
  { title: 'Trigonometry — Video Lesson', type: 'Video', batch: 'Revision', updated: 'Jun 10', color: '#ec4899' },
];

export function TeacherPageHeader({ eyebrow, title, description, action, onAction }: { eyebrow: string; title: string; description: string; action?: string; onAction?: () => void }) {
  return <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="eyebrow">{eyebrow}</p><h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></div>{action && <button onClick={onAction} className="btn-primary flex items-center gap-2 self-start"><span>+</span>{action}</button>}</div>;
}

export function TeacherStat({ icon: Icon, label, value, detail, color }: { icon: typeof Users; label: string; value: string | number; detail: string; color: string }) {
  return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="stat-tile"><div className="mb-4 flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: `${color}14`, color }}><Icon size={19} /></span><ArrowUpRight size={15} className="text-slate-300" /></div><p className="text-2xl font-black text-slate-900">{value}</p><p className="mt-1 text-xs font-bold text-slate-600">{label}</p><p className="mt-1 text-[11px] text-slate-400">{detail}</p></motion.div>;
}

export function EmptyTeacherAction({ icon: Icon = FileText, title, description, action }: { icon?: typeof FileText; title: string; description: string; action: string }) {
  return <div className="surface-card flex min-h-[220px] flex-col items-center justify-center p-6 text-center"><span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-500"><Icon size={22} /></span><h3 className="font-bold text-slate-800">{title}</h3><p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">{description}</p><button className="mt-4 text-xs font-bold text-indigo-600 hover:underline">{action} <ArrowUpRight size={13} className="inline" /></button></div>;
}

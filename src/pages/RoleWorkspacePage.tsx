import { motion } from 'framer-motion';
import { ArrowUpRight, BookOpen, CalendarCheck, ClipboardList, FileText, Users } from 'lucide-react';

export default function RoleWorkspacePage({ title, description, actions }: { title: string; description: string; actions: string[] }) {
  const icons = [Users, BookOpen, CalendarCheck, ClipboardList, FileText];
  return <div className="max-w-6xl space-y-6">
    <div className="rounded-xl3 p-6 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg,#0B1426,#142344)' }}>
      <div className="absolute -right-8 -top-12 w-48 h-48 rounded-full opacity-20" style={{ background: 'radial-gradient(circle,#7C3AED,transparent)' }} />
      <p className="text-blue-300/70 text-xs uppercase tracking-wider font-semibold mb-2">NexusClass workspace</p>
      <h1 className="text-2xl font-black">{title}</h1>
      <p className="mt-2 text-sm text-blue-100/65 max-w-xl">{description}</p>
    </div>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {actions.map((action, index) => { const Icon = icons[index % icons.length]; return <motion.button key={action} whileHover={{ y: -3 }} className="card-hover p-5 text-left flex items-start justify-between">
        <div><div className="w-10 h-10 rounded-xl bg-electric-50 dark:bg-electric-900/30 flex items-center justify-center mb-4"><Icon size={19} className="text-electric-600" /></div><p className="font-bold">{action}</p><p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>Manage and review records</p></div><ArrowUpRight size={17} className="text-electric-500" />
      </motion.button>; })}
    </div>
  </div>;
}

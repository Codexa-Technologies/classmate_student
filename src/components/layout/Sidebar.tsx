import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, BookOpen, CalendarCheck, CreditCard, Award,
  Megaphone, UserCircle, LogOut, X, GraduationCap, Library,
  Users, Building2, BookMarked, GitBranch, CalendarDays,
  BarChart3, ClipboardList, Baby,
} from 'lucide-react';
import { sidebarVariants, fadeIn, stagger, fadeUp } from '../../animations/variants';
import { useAuth } from '../../contexts/AuthContext';
import type { Role } from '../../types';

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

type NavEntry = { to: string; icon: React.ElementType; label: string; badge?: number };

function navFor(role: Role, unread: number): NavEntry[] {
  const common: NavEntry[] = [
    { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/announcements', icon: Megaphone,       label: 'Announcements', badge: unread },
    { to: '/profile',       icon: UserCircle,      label: 'My Profile' },
  ];
  if (role === 'owner') return [
    { to: '/dashboard',        icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/classes',          icon: BookOpen,        label: 'Classes' },
    { to: '/admin/students',   icon: Users,           label: 'Students' },
    { to: '/admin/staff',      icon: ClipboardList,   label: 'Staff' },
    { to: '/admin/subjects',   icon: BookMarked,      label: 'Subjects' },
    { to: '/admin/branches',   icon: GitBranch,       label: 'Branches' },
    { to: '/admin/years',      icon: CalendarDays,    label: 'Academic Years' },
    { to: '/payments',         icon: CreditCard,      label: 'Payments' },
    { to: '/admin/reports',    icon: BarChart3,       label: 'Reports' },
    { to: '/attendance',       icon: CalendarCheck,   label: 'Attendance' },
    { to: '/results',          icon: Award,           label: 'Results' },
    { to: '/materials',        icon: Library,         label: 'Materials' },
    { to: '/announcements',    icon: Megaphone,       label: 'Announcements', badge: unread },
    { to: '/admin/institute',  icon: Building2,       label: 'Institute' },
    { to: '/profile',          icon: UserCircle,      label: 'My Profile' },
  ];
  if (role === 'cashier') return [
    { to: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/payments',       icon: CreditCard,      label: 'Payments' },
    { to: '/admin/students', icon: Users,           label: 'Students' },
    { to: '/admin/reports',  icon: BarChart3,       label: 'Reports' },
    ...common,
  ];
  if (role === 'teacher') return [
    { to: '/dashboard',          icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/classes',            icon: BookOpen,        label: 'My Classes' },
    { to: '/teacher/students',   icon: Users,           label: 'My Students' },
    { to: '/teacher/attendance', icon: CalendarCheck,   label: 'Attendance' },
    { to: '/teacher/exams',      icon: Award,           label: 'Examinations' },
    { to: '/teacher/materials',  icon: Library,         label: 'Materials' },
    { to: '/payments',           icon: CreditCard,      label: 'Fees' },
    { to: '/announcements',      icon: Megaphone,       label: 'Announcements', badge: unread },
    { to: '/profile',            icon: UserCircle,      label: 'My Profile' },
  ];
  if (role === 'parent') return [
    { to: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/parent/children',icon: Baby,            label: 'My Children' },
    { to: '/attendance',     icon: CalendarCheck,   label: 'Attendance' },
    { to: '/payments',       icon: CreditCard,      label: 'Fees' },
    { to: '/results',        icon: Award,           label: 'Results' },
    { to: '/announcements',  icon: Megaphone,       label: 'Announcements', badge: unread },
    { to: '/profile',        icon: UserCircle,      label: 'My Profile' },
  ];
  // student
  return [
    { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/classes',       icon: BookOpen,        label: 'My Class' },
    { to: '/attendance',    icon: CalendarCheck,   label: 'Attendance' },
    { to: '/payments',      icon: CreditCard,      label: 'Payments' },
    { to: '/results',       icon: Award,           label: 'Results' },
    { to: '/materials',     icon: Library,         label: 'Materials' },
    { to: '/announcements', icon: Megaphone,       label: 'Announcements', badge: unread },
    { to: '/profile',       icon: UserCircle,      label: 'My Profile' },
  ];
}

interface SidebarProps { open: boolean; onClose: () => void; }

export default function Sidebar({ open, onClose }: SidebarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  if (!user) return null;

  const unread = 0; // notifications handled in header
  const nav = navFor(user.role, unread);

  const handleLogout = () => { logout(); navigate('/login'); };

  const photoUrl = null;

  const Content = () => (
    <div className="flex flex-col h-full sidebar">
      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-5" style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg"
            style={{ background: '#17173B' }}>
            <GraduationCap size={18} className="text-lime-300" />
          </div>
          <div>
            <p className="text-slate-900 font-black text-[15px] leading-none">class<span className="text-indigo-600">Mate</span></p>
            <p className="text-slate-400 text-[9px] tracking-[0.18em] font-semibold mt-0.5">YOUR STUDENT SPACE</p>
          </div>
        </div>
        <button onClick={onClose} className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors">
          <X size={16} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto scrollbar-hide">
        <motion.ul variants={stagger(0.04)} initial="hidden" animate="show" className="space-y-0.5">
          {nav.map(({ to, icon: Icon, label, badge }) => (
            <motion.li key={to} variants={fadeUp}>
              <NavLink to={to} onClick={onClose}
                className={({ isActive }) =>
                  `nav-item relative ${isActive
                    ? 'text-indigo-700 shadow-sm'
                    : 'text-slate-500 hover:text-indigo-700'}`
                }
                style={({ isActive }) => isActive
                  ? { background: '#EEF0FF' }
                  : { background: 'transparent' }}>
                {({ isActive }) => (
                  <>
                    <Icon size={16} className="flex-shrink-0" />
                    <span className="flex-1 text-sm">{label}</span>
                    {badge && badge > 0 && (
                      <span className="w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                    {isActive && (
                      <motion.div layoutId="nav-dot"
                        className="absolute right-2.5 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                    )}
                  </>
                )}
              </NavLink>
            </motion.li>
          ))}
        </motion.ul>
      </nav>

      {/* Logout */}
      <div className="px-3 pb-4 pt-2" style={{ borderTop: '1px solid #EEF0F4' }}>
        {/* User card */}
        <div className="mb-3 p-3 rounded-2xl" style={{ background: '#F3F4FF', border: '1px solid #E4E6FA' }}>
          <div className="flex items-center gap-3">
            {photoUrl ? (
              <img src={photoUrl} alt={user.name} className="w-10 h-10 rounded-xl object-cover flex-shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0" style={{ background: '#17173B' }}>
                {getInitials(user.name)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-slate-900 font-semibold text-sm truncate">{user.name}</p>
              <p className="text-indigo-500 text-xs">Student · Grade 11 Maths</p>
            </div>
            <div className="ml-auto w-2 h-2 bg-emerald-400 rounded-full flex-shrink-0" />
          </div>
        </div>
        <button onClick={handleLogout}
          className="nav-item w-full text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors">
          <LogOut size={16} />
          <span className="text-sm">Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 bg-black/60 z-20 lg:hidden backdrop-blur-sm"
            variants={fadeIn} initial="hidden" animate="show" exit="exit" onClick={onClose} />
        )}
      </AnimatePresence>

      <aside className="hidden lg:flex w-60 flex-col flex-shrink-0 shadow-sidebar sidebar">
        <Content />
      </aside>

      <AnimatePresence>
        {open && (
          <motion.aside className="fixed top-0 left-0 h-full w-64 flex flex-col z-30 lg:hidden shadow-sidebar sidebar"
            variants={sidebarVariants} initial="hidden" animate="show" exit="hidden">
            <Content />
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

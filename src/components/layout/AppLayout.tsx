import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Header from './Header';
import { pageTransition } from '../../animations/variants';

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/dashboard':          { title: 'Dashboard',           subtitle: 'Your overview' },
  '/classes':            { title: 'My Class',             subtitle: 'Your class details and schedule' },
  '/attendance':         { title: 'Attendance',          subtitle: 'Track class attendance' },
  '/payments':           { title: 'Payments',            subtitle: 'Fees and payment management' },
  '/results':            { title: 'Results',             subtitle: 'Examination results' },
  '/materials':          { title: 'Class Materials',     subtitle: 'Study resources for your class' },
  '/announcements':      { title: 'Announcements',       subtitle: 'Class announcements' },
  '/profile':            { title: 'My Profile',          subtitle: 'Account settings' },
  '/admin/students':     { title: 'Students',            subtitle: 'Student management' },
  '/admin/staff':        { title: 'Staff',               subtitle: 'Teachers and cashiers' },
  '/admin/subjects':     { title: 'Subjects',            subtitle: 'Subject management' },
  '/admin/branches':     { title: 'Branches',            subtitle: 'Branch management' },
  '/admin/years':        { title: 'Academic Years',      subtitle: 'Year management' },
  '/admin/institute':    { title: 'Institute Settings',  subtitle: 'Profile and branding' },
  '/admin/reports':      { title: 'Reports',             subtitle: 'Collection and financial reports' },
  '/teacher/batches':    { title: 'My Batches',          subtitle: 'Batch management' },
  '/teacher/students':   { title: 'My Students',         subtitle: 'Students in your classes' },
  '/teacher/attendance': { title: 'Mark Attendance',     subtitle: 'Session attendance' },
  '/teacher/exams':      { title: 'Examinations',        subtitle: 'Create and manage exams' },
  '/teacher/materials':  { title: 'Materials',           subtitle: 'Upload study resources' },
  '/parent/children':    { title: 'My Children',         subtitle: 'Linked student profiles' },
};

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const meta = PAGE_META[location.pathname] ?? { title: 'NexusClass', subtitle: '' };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--color-bg)' }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header title={meta.title} subtitle={meta.subtitle} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} variants={pageTransition}
              initial="hidden" animate="show" exit="exit"
              className="p-3 sm:p-4 lg:p-5 min-h-full">
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

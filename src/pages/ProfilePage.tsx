import { useState } from 'react';
import { motion } from 'framer-motion';
import { Edit2, User, Mail, Phone, Users, Calendar, Hash, Check, X } from 'lucide-react';
import Modal from '../components/ui/Modal';
import { formatDate, getInitials } from '../utils/helpers';
import { stagger, fadeUp } from '../animations/variants';
import type { Student } from '../types';

interface ProfilePageProps {
  student: Student;
  onUpdate: (updated: Partial<Student>) => void;
}

const EDITABLE_FIELDS: { icon: typeof User; label: string; key: keyof Student }[] = [
  { icon: User,     label: 'Full Name',         key: 'name' },
  { icon: Mail,     label: 'Email Address',      key: 'email' },
  { icon: Phone,    label: 'Phone Number',       key: 'phone' },
  { icon: Users,    label: 'Parent / Guardian',  key: 'parentName' },
  { icon: Phone,    label: 'Parent Phone',       key: 'parentPhone' },
];

export default function ProfilePage({ student, onUpdate }: ProfilePageProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ ...student });
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    onUpdate(form);
    setEditOpen(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleOpen = () => { setForm({ ...student }); setEditOpen(true); };

  return (
    <div className="max-w-2xl space-y-5">
      {/* Saved toast */}
      {saved && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2"
        >
          <Check size={15} className="text-emerald-600" />
          <p className="text-sm font-semibold text-emerald-700">Profile updated successfully</p>
        </motion.div>
      )}

      {/* Profile card */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" className="card p-6">
        {/* Avatar + name */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-primary-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-primary-600/25">
                {getInitials(student.name)}
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-text-primary">{student.name}</h2>
              <p className="text-sm text-text-muted">{student.grade}</p>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="badge bg-emerald-50 text-emerald-700">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                  Active Student
                </span>
              </div>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleOpen}
            className="flex items-center gap-1.5 text-sm font-semibold text-primary-600 border border-primary-200 px-3.5 py-2 rounded-xl hover:bg-primary-600 hover:text-white transition-all"
          >
            <Edit2 size={14} />
            Edit Profile
          </motion.button>
        </div>

        {/* Read-only badges */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-slate-50 rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Hash size={12} className="text-text-muted" />
              <span className="label">Student ID</span>
            </div>
            <p className="text-sm font-bold text-text-primary">{student.studentId}</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Calendar size={12} className="text-text-muted" />
              <span className="label">Joined</span>
            </div>
            <p className="text-sm font-bold text-text-primary">{formatDate(student.joinedDate)}</p>
          </div>
        </div>

        {/* Info fields */}
        <motion.div variants={stagger(0.06)} initial="hidden" animate="show" className="grid gap-x-8 sm:grid-cols-2">
          {EDITABLE_FIELDS.map(({ icon: Icon, label, key }) => (
            <motion.div key={key} variants={fadeUp} className="flex items-center gap-3 py-3 border-b border-slate-50 last:border-0">
              <div className="w-9 h-9 bg-slate-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <Icon size={15} className="text-text-muted" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="label mb-0.5">{label}</p>
                <p className="text-sm font-semibold text-text-primary">{student[key] as string}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      {/* Demo notice */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.2 }} className="bg-softblue border border-primary-100 rounded-xl p-4">
        <p className="text-xs font-semibold text-primary-600">Demo Mode</p>
        <p className="text-xs text-text-secondary mt-0.5">Profile changes are saved locally for this demo session only. No data is sent to any server.</p>
      </motion.div>

      {/* Edit Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <div className="space-y-4">
          {EDITABLE_FIELDS.map(({ icon: Icon, label, key }) => (
            <div key={key}>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1.5">
                <Icon size={12} className="text-text-muted" />
                {label}
              </label>
              <input
                className="input"
                value={form[key] as string}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                placeholder={label}
              />
            </div>
          ))}

          <div className="flex gap-3 pt-2">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setEditOpen(false)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-text-secondary hover:bg-slate-50 transition-colors"
            >
              <X size={14} /> Cancel
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors"
            >
              <Check size={14} /> Save Changes
            </motion.button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

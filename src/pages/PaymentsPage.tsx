import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Clock, AlertCircle, CreditCard } from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { formatCurrency, formatDate } from '../utils/helpers';
import { stagger, fadeUp } from '../animations/variants';
import type { Payment } from '../types';

interface PaymentsPageProps {
  payments: Payment[];
  onMarkPaid: (id: string) => void;
}

export default function PaymentsPage({ payments, onMarkPaid }: PaymentsPageProps) {
  const [filter, setFilter] = useState<'all' | 'paid' | 'pending' | 'overdue'>('all');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const paid    = payments.filter(p => p.status === 'paid');
  const pending = payments.filter(p => p.status === 'pending' || p.status === 'overdue');
  const paidTotal    = paid.reduce((s, p) => s + p.amount, 0);
  const pendingTotal = pending.reduce((s, p) => s + p.amount, 0);

  const filtered = payments
    .filter(p => filter === 'all' || p.status === filter)
    .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());

  const confirmPayment = payments.find(p => p.id === confirmId);

  return (
    <div className="max-w-4xl space-y-6">
      {/* Stats */}
      <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Total Paid" value={paidTotal} prefix="Rs. " icon={<CheckCircle size={20} className="text-emerald-600" />} iconBg="bg-emerald-50" subtitle={`${paid.length} payments`} subtitleColor="text-emerald-600" />
        <StatCard title="Pending Amount" value={pendingTotal} prefix="Rs. " icon={<Clock size={20} className="text-amber-600" />} iconBg="bg-amber-50" subtitle={`${pending.length} pending`} subtitleColor={pendingTotal > 0 ? 'text-amber-600' : 'text-emerald-600'} />
        <StatCard title="Overdue" value={payments.filter(p => p.status === 'overdue').length} icon={<AlertCircle size={20} className="text-red-500" />} iconBg="bg-red-50" subtitle="Immediate attention" subtitleColor="text-red-500" />
      </motion.div>

      {/* Alert */}
      {pending.length > 0 && (
        <motion.div variants={fadeUp} initial="hidden" animate="show" className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">
              {pending.length} pending payment{pending.length > 1 ? 's' : ''} — {formatCurrency(pendingTotal)} due
            </p>
            <p className="text-xs text-amber-700 mt-0.5">Please pay before the due date to avoid disruption to your classes.</p>
          </div>
        </motion.div>
      )}

      {/* Table */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.1 }} className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <p className="section-title">Payment History</p>
          <div className="flex gap-2 flex-wrap">
            {(['all', 'paid', 'pending', 'overdue'] as const).map(f => (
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
                {['Subject', 'Month', 'Amount', 'Due Date', 'Status', ''].map(h => (
                  <th key={h} className={`text-left py-2.5 px-3 label ${h === '' ? '' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <motion.tr
                  key={p.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors"
                >
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${p.status === 'paid' ? 'bg-emerald-50' : p.status === 'overdue' ? 'bg-red-50' : 'bg-amber-50'}`}>
                        <CreditCard size={13} className={p.status === 'paid' ? 'text-emerald-600' : p.status === 'overdue' ? 'text-red-500' : 'text-amber-600'} />
                      </div>
                      <span className="font-semibold text-text-primary">{p.subject}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-text-secondary">{p.month}</td>
                  <td className="py-3 px-3 font-bold text-text-primary">{formatCurrency(p.amount)}</td>
                  <td className="py-3 px-3 text-text-muted hidden sm:table-cell">{formatDate(p.dueDate)}</td>
                  <td className="py-3 px-3">
                    <Badge
                      label={p.status === 'paid' ? 'Paid' : p.status === 'overdue' ? 'Overdue' : 'Pending'}
                      variant={p.status === 'paid' ? 'success' : p.status === 'overdue' ? 'danger' : 'warning'}
                      dot
                    />
                  </td>
                  <td className="py-3 px-3">
                    {p.status !== 'paid' ? (
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setConfirmId(p.id)}
                        className="text-xs bg-primary-600 text-white px-3 py-1.5 rounded-xl font-semibold hover:bg-primary-700 transition-colors whitespace-nowrap"
                      >
                        Mark Paid
                      </motion.button>
                    ) : (
                      <span className="text-xs text-text-muted">{p.paidDate ? formatDate(p.paidDate) : '—'}</span>
                    )}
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

      {/* Confirm Modal */}
      <Modal open={!!confirmId} onClose={() => setConfirmId(null)} title="Confirm Payment">
        {confirmPayment && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-4 space-y-2">
              {[
                { label: 'Subject', value: confirmPayment.subject },
                { label: 'Month',   value: confirmPayment.month },
                { label: 'Amount',  value: formatCurrency(confirmPayment.amount) },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-text-muted">{label}</span>
                  <span className="font-semibold text-text-primary">{value}</span>
                </div>
              ))}
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 flex items-start gap-2">
              <AlertCircle size={15} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">This is a demo simulation. No real financial transaction will occur.</p>
            </div>
            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setConfirmId(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-text-secondary hover:bg-slate-50 transition-colors">
                Cancel
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => { onMarkPaid(confirmId!); setConfirmId(null); }}
                className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                Confirm Paid
              </motion.button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

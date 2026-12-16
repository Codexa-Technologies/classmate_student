import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Award } from 'lucide-react';
import { formatDate, getGradeColor, getScoreColor } from '../utils/helpers';
import { stagger, fadeUp } from '../animations/variants';
import ProgressBar from '../components/ui/ProgressBar';
import type { Result } from '../types';

interface ResultsPageProps { results: Result[]; }

export default function ResultsPage({ results }: ResultsPageProps) {
  const latestBySubject = Array.from(
    results.reduce((map, r) => {
      if (!map.has(r.subject) || new Date(r.date) > new Date(map.get(r.subject)!.date)) map.set(r.subject, r);
      return map;
    }, new Map<string, Result>()).values()
  );

  const chartData = latestBySubject.map(r => ({
    name: r.subject.slice(0, 4),
    marks: r.marks,
    full: r.subject,
    color: getScoreColor(r.marks),
  }));

  const avg  = results.length ? Math.round(results.reduce((s, r) => s + r.marks, 0) / results.length) : 0;
  const best = results.reduce((b, r) => r.marks > b.marks ? r : b, results[0]);
  const sorted = [...results].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="max-w-4xl space-y-6">
      {/* Summary */}
      <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="grid grid-cols-3 gap-4">
        {[
          { label: 'Average Score', value: `${avg}%`, color: 'text-primary-600' },
          { label: 'Best Subject',  value: best?.subject ?? '—', sub: `${best?.marks ?? 0}/100`, color: 'text-emerald-600' },
          { label: 'Total Exams',   value: results.length, color: 'text-text-primary' },
        ].map(({ label, value, sub, color }, i) => (
          <motion.div key={label} variants={fadeUp} transition={{ delay: i * 0.08 }} className="card p-5 text-center">
            <p className="text-xs text-text-muted mb-1">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            {sub && <p className="text-xs text-emerald-600 font-semibold mt-0.5">{sub}</p>}
          </motion.div>
        ))}
      </motion.div>

      {/* Chart */}
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ delay: 0.1 }} className="card p-5">
        <p className="section-title mb-5">Latest Performance</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} barSize={40} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(value, _, props) => [`${value}/100`, props.payload.full]}
              contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
              cursor={{ fill: '#f8fafc' }}
            />
            <Bar dataKey="marks" radius={[8, 8, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Result cards */}
      <div>
        <p className="section-title mb-4">All Results</p>
        <motion.div variants={stagger(0.07)} initial="hidden" animate="show" className="grid sm:grid-cols-2 gap-4">
          {sorted.map(r => {
            const pct = Math.round((r.marks / r.totalMarks) * 100);
            return (
              <motion.div
                key={r.id}
                variants={fadeUp}
                whileHover={{ y: -3, boxShadow: '0 8px 24px -4px rgba(0,0,0,0.1)' }}
                className="card p-5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-bold text-text-primary">{r.subject}</h4>
                    <p className="text-xs text-text-muted mt-0.5">{r.examName}</p>
                  </div>
                  <span className={`badge text-sm font-bold px-3 py-1 ${getGradeColor(r.grade)}`}>{r.grade}</span>
                </div>

                <div className="mb-3">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-text-muted">Score</span>
                    <span className="font-bold text-text-primary">{r.marks}<span className="text-text-muted font-normal">/{r.totalMarks}</span></span>
                  </div>
                  <ProgressBar value={pct} color={getScoreColor(pct)} height="h-2.5" />
                </div>

                <div className="flex items-center gap-1.5 text-xs text-text-muted">
                  <Award size={12} />
                  <span>{formatDate(r.date)}</span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}

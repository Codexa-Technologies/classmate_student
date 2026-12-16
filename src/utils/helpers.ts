export const formatCurrency = (amount: number) =>
  `Rs. ${amount.toLocaleString('en-LK')}`;

export const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' });

export const formatDateShort = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('en-LK', { month: 'short', day: 'numeric' });

export const getAttendancePct = (records: { status: string }[]) => {
  if (!records.length) return 0;
  return Math.round((records.filter(r => r.status === 'present').length / records.length) * 100);
};

export const getGradeColor = (grade: string): string => {
  if (grade.startsWith('A')) return 'text-emerald-700 bg-emerald-50';
  if (grade.startsWith('B')) return 'text-blue-700 bg-blue-50';
  if (grade.startsWith('C')) return 'text-amber-700 bg-amber-50';
  return 'text-red-600 bg-red-50';
};

export const getInitials = (name: string) =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

export const getScoreColor = (pct: number) => {
  if (pct >= 75) return '#16A36A';
  if (pct >= 55) return '#F59E0B';
  return '#EF4444';
};

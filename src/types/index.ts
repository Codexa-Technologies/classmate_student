export type Role = 'owner' | 'teacher' | 'student' | 'parent' | 'cashier';

export interface Institute {
  id: string;
  name: string;
  slug: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  receiptNote: string;
}

export interface Branch {
  id: string;
  instituteId: string;
  name: string;
  code: string;
  address: string;
  phone: string;
}

export interface AcademicYear {
  id: string;
  instituteId: string;
  name: string;
  startsOn: string;
  endsOn: string;
  isActive: number;
}

export interface Subject {
  id: string;
  instituteId: string;
  name: string;
  level: string;
  stream: string | null;
}

export interface User {
  id: string;
  instituteId: string;
  role: Role;
  name: string;
  username: string;
  email: string;
  phone: string;
  language: string;
  status: string;
  photo: string | null;
  createdAt: string;
  // student extras
  studentCode?: string;
  school?: string;
  grade?: string;
  stream?: string | null;
  medium?: string;
  guardianName?: string;
  guardianPhone?: string;
  parentUserId?: string | null;
  branchId?: string;
  registeredOn?: string;
}

export interface AuthMe {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  photo: string | null;
  institute: Institute;
  student: User | null;
  children: User[];
  studentCode?: string;
  school?: string;
  grade?: string;
  stream?: string | null;
  medium?: string;
  guardianName?: string;
  guardianPhone?: string;
  parentUserId?: string | null;
  branchId?: string;
  registeredOn?: string;
}

export interface ClassItem {
  id: string;
  name: string;
  level: string;
  stream: string | null;
  medium: string;
  kind: string;
  mode: string;
  monthlyFee: number;
  registrationFee: number;
  capacity: number;
  status: string;
  subject: Subject;
  teacher: User;
  branch: Branch;
  year: AcademicYear;
  batches: Batch[];
  /** Legacy student-portal fields kept for backwards-compatible views. */
  grade: string;
  day: string;
  time: string;
  room: string;
  color: string;
  enrolledCount: number;
  description: string;
}

export interface Batch {
  id: string;
  classId: string;
  instituteId: string;
  name: string;
  day: string;
  startTime: string;
  endTime: string;
  hall: string;
  teacherId: string;
  enrolled?: number;
  className?: string;
}

export interface Enrollment {
  id: string;
  studentUserId: string;
  batchId: string;
  status: string;
  discountLkr: number;
  scholarship: number;
  enrolledOn: string;
  batchName?: string;
  day?: string;
  startTime?: string;
  endTime?: string;
  hall?: string;
  className?: string;
  monthlyFee?: number;
}

export interface Invoice {
  id: string;
  studentUserId: string;
  batchId: string;
  type: string;
  label: string;
  period: string | null;
  amountLkr: number;
  discountLkr: number;
  dueOn: string;
  status: string;
  createdAt: string;
  gross: number;
  discount: number;
  net: number;
  verified: number;
  pending: number;
  balance: number;
  state: string;
  studentName?: string;
  studentCode?: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  studentUserId: string;
  amountLkr: number;
  method: string;
  status: string;
  reference: string | null;
  receiptPath: string | null;
  notes: string | null;
  receiptNo: string | null;
  paidOn: string | null;
  createdAt: string;
  invoice: Invoice | null;
  student: User | null;
  /** Legacy student-portal fields. */
  classId: string;
  subject: string;
  month?: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentUserId: string;
  status: 'present' | 'absent' | 'late';
  method: string;
  markedBy: string;
  createdAt: string;
  heldOn: string;
  topic: string;
  batchName: string;
  className: string;
  /** Legacy student-portal fields. */
  classId: string;
  subject: string;
  date: string;
  teacher: string;
}

export interface Session {
  id: string;
  batchId: string;
  heldOn: string;
  topic: string;
}

export interface RosterEntry {
  studentUserId: string;
  name: string;
  studentCode: string;
  status: string | null;
  method: string | null;
}

export interface Exam {
  id: string;
  batchId: string;
  name: string;
  heldOn: string;
  totalMarks: number;
  className?: string;
  batchName?: string;
  level?: string;
  highest: number | null;
  average: number | null;
  sat: number;
  rankList: RankEntry[];
}

export interface RankEntry {
  id: string;
  studentUserId: string;
  name: string;
  studentCode: string;
  marks: number;
  rank: number;
}

export interface Material {
  id: string;
  batchId: string;
  teacherId: string;
  title: string;
  category: string;
  description: string;
  filename: string;
  storedName: string;
  mime: string;
  sizeBytes: number;
  createdAt: string;
  batchName?: string;
  className?: string;
  level?: string;
  yearName?: string;
  teacherName?: string;
}

export interface Announcement {
  id: string;
  batchId: string | null;
  audience: string;
  title: string;
  body: string;
  createdAt: string;
  author?: string;
  /** Legacy student-portal fields. */
  description: string;
  publishedDate: string;
  classId: string;
  subject: string;
  teacher: string;
  read: boolean;
  priority: 'important' | 'normal';
}

export type MaterialCategory =
  | 'Lecture Notes' | 'Tutorial Sheets' | 'Past Papers' | 'Model Papers'
  | 'Term Test Papers' | 'Answer Sheets' | 'Marking Schemes'
  | 'Video Lessons' | 'Other';

export interface LearningMaterial {
  id: string;
  classId: string;
  subject: string;
  category: MaterialCategory;
  title: string;
  format: string;
  sizeMB: number;
  uploadedDate: string;
  uploadedBy: string;
  description: string;
  isNew: boolean;
  previewUrl?: string;
  downloadUrl?: string;
}

export interface Student {
  id: string;
  name: string;
  studentId: string;
  grade: string;
  email: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  joinedDate: string;
}

export interface Result {
  id: string;
  subject: string;
  examName: string;
  marks: number;
  totalMarks: number;
  grade: string;
  date: string;
  classId: string;
}

export interface Activity {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  date: string;
  icon: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  channel: string;
  deliveryStatus: string;
  readAt: string | null;
  createdAt: string;
}

export interface DashboardData {
  role: Role;
  now: { date: string; weekday: string; time: string };
  institute: Institute;
  // owner/cashier
  students?: number;
  teachers?: number;
  classes?: number;
  pendingStaff?: number;
  pendingPayments?: number;
  todayTotal?: number;
  monthTotal?: number;
  outstanding?: number;
  recentPayments?: Payment[];
  // teacher
  todayBatches?: Batch[];
  monthEarnings?: number;
  studentCount?: number;
  // student/parent
  children?: User[];
  attendancePct?: number | null;
  balance?: number;
  pending?: number;
  invoices?: Invoice[];
  results?: ExamResult[];
  // shared
  classes_list?: ClassItem[];
}

export interface ExamResult {
  studentUserId: string;
  marks: number;
  examName: string;
  heldOn: string;
  totalMarks: number;
  examId: string;
  className: string;
  rank: number;
  average: number;
  highest: number;
  sat: number;
}

export interface TimetableEntry {
  id: string;
  classId: string;
  name: string;
  day: string;
  startTime: string;
  endTime: string;
  hall: string;
  className: string;
  mode: string;
  medium: string;
  kind: string;
  teacherName: string;
}

export interface CollectionReport {
  from: string;
  to: string;
  total: number;
  payments: Payment[];
}

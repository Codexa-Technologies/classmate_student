import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ClassesPage from './pages/ClassesPage';
import AttendancePage from './pages/AttendancePage';
import PaymentsPage from './pages/PaymentsPage';
import ResultsPage from './pages/ResultsPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import ProfilePage from './pages/ProfilePage';
import MaterialsPage from './pages/MaterialsPage';
// Admin
import AdminStudentsPage from './pages/admin/StudentsPage';
import AdminStaffPage from './pages/admin/StaffPage';
import AdminSubjectsPage from './pages/admin/SubjectsPage';
import AdminBranchesPage from './pages/admin/BranchesPage';
import AdminYearsPage from './pages/admin/YearsPage';
import AdminInstitutePage from './pages/admin/InstitutePage';
import AdminReportsPage from './pages/admin/ReportsPage';
// Teacher
import TeacherBatchesPage from './pages/teacher/BatchesPage';
import TeacherStudentsPage from './pages/teacher/StudentsPage';
import TeacherAttendancePage from './pages/teacher/AttendancePage';
import TeacherExamsPage from './pages/teacher/ExamsPage';
import TeacherMaterialsPage from './pages/teacher/MaterialsPage';
import TeacherDashboardPage from './pages/teacher/TeacherDashboardPage';
import TeacherProfilePage from './pages/teacher/TeacherProfilePage';
// Parent
import ParentChildrenPage from './pages/parent/ChildrenPage';
import { mockStudent, mockClasses, mockAttendance, mockPayments, mockResults, mockAnnouncements, mockMaterials } from './data/mockData';

const classOnly = mockClasses.slice(0, 1);
const classId = classOnly[0]?.id;
const classAttendance = mockAttendance.filter(item => item.classId === classId);
const classPayments = mockPayments.filter(item => item.classId === classId);
const classResults = mockResults.filter(item => item.classId === classId);
const classAnnouncements = mockAnnouncements.filter(item => item.classId === classId);
const classMaterials = mockMaterials.filter(item => item.classId === classId);

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <div className="w-8 h-8 border-2 border-electric-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  const role = user?.role;

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={role === 'teacher' ? <TeacherDashboardPage /> : <DashboardPage />} />
        <Route path="classes" element={<ClassesPage classes={classOnly} attendance={classAttendance} />} />
        <Route path="attendance" element={<AttendancePage attendance={classAttendance} />} />
        <Route path="payments" element={<PaymentsPage payments={classPayments} onMarkPaid={() => undefined} />} />
        <Route path="materials" element={<MaterialsPage materials={classMaterials} classes={classOnly} />} />
        <Route path="results" element={<ResultsPage results={classResults} />} />
        <Route path="announcements" element={<AnnouncementsPage announcements={classAnnouncements} onMarkRead={() => undefined} onMarkAllRead={() => undefined} />} />
        <Route path="profile" element={role === 'teacher' ? <TeacherProfilePage /> : <ProfilePage student={mockStudent} onUpdate={() => undefined} />} />
        {/* Admin */}
        {(role === 'owner' || role === 'cashier') && <>
          <Route path="admin/students" element={<AdminStudentsPage />} />
          <Route path="admin/reports" element={<AdminReportsPage />} />
        </>}
        {role === 'owner' && <>
          <Route path="admin/staff" element={<AdminStaffPage />} />
          <Route path="admin/subjects" element={<AdminSubjectsPage />} />
          <Route path="admin/branches" element={<AdminBranchesPage />} />
          <Route path="admin/years" element={<AdminYearsPage />} />
          <Route path="admin/institute" element={<AdminInstitutePage />} />
        </>}
        {/* Teacher */}
        {role === 'teacher' && <>
          <Route path="teacher/batches" element={<TeacherBatchesPage />} />
          <Route path="teacher/students" element={<TeacherStudentsPage />} />
          <Route path="teacher/attendance" element={<TeacherAttendancePage />} />
          <Route path="teacher/exams" element={<TeacherExamsPage />} />
          <Route path="teacher/materials" element={<TeacherMaterialsPage />} />
        </>}
        {/* Parent */}
        {role === 'parent' && <Route path="parent/children" element={<ParentChildrenPage />} />}
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

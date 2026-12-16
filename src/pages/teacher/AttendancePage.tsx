import RoleWorkspacePage from '../RoleWorkspacePage';
export default function AttendancePage() { return <RoleWorkspacePage title="Attendance" description="Mark present, absent or late by session, with QR and student ID workflows ready to connect." actions={['Mark attendance', 'Scan QR code', 'Attendance reports']} />; }

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AuthMe, Role } from '../types';
import { DEMO_CREDENTIALS, DEMO_TEACHER_CREDENTIALS, mockStudent } from '../data/mockData';

interface AuthCtx {
  user: AuthMe | null;
  token: string;
  loading: boolean;
  login: (identifier: string, password: string, role?: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>(null!);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser]     = useState<AuthMe | null>(() => localStorage.getItem('cm_session_role') === 'teacher' ? makeTeacherUser() : localStorage.getItem('cm_student_session') ? makeStudentUser() : null);
  const [token, setToken]   = useState(() => localStorage.getItem('cm_student_session') || localStorage.getItem('cm_teacher_session') || '');
  const [loading] = useState(false);

  const refresh = useCallback(async () => {
    if (localStorage.getItem('cm_session_role') === 'teacher') setUser(makeTeacherUser());
    else if (localStorage.getItem('cm_student_session')) setUser(makeStudentUser());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (identifier: string, password: string, role?: string) => {
    const selectedRole = role === 'teacher' ? 'teacher' : 'student';
    const credentials = selectedRole === 'teacher' ? DEMO_TEACHER_CREDENTIALS : DEMO_CREDENTIALS;
    const validId = identifier.trim().toLowerCase() === credentials.id.toLowerCase() || (selectedRole === 'student' && identifier.trim().toLowerCase() === mockStudent.email.toLowerCase());
    if (!validId || password !== credentials.password) throw new Error(`${selectedRole === 'teacher' ? 'Teacher email' : 'Student ID'} or password is incorrect.`);
    const session = `local-${selectedRole}-session`;
    localStorage.removeItem(selectedRole === 'teacher' ? 'cm_student_session' : 'cm_teacher_session');
    localStorage.setItem('cm_session_role', selectedRole);
    localStorage.setItem(selectedRole === 'teacher' ? 'cm_teacher_session' : 'cm_student_session', session);
    setToken(session);
    setUser(selectedRole === 'teacher' ? makeTeacherUser() : makeStudentUser());
  };

  const logout = () => {
    localStorage.removeItem('cm_student_session');
    localStorage.removeItem('cm_teacher_session');
    localStorage.removeItem('cm_session_role');
    setToken('');
    setUser(null);
  };

  return <Ctx.Provider value={{ user, token, loading, login, logout, refresh }}>{children}</Ctx.Provider>;
}

function makeStudentUser(): AuthMe {
  return {
    id: mockStudent.id, role: 'student', name: mockStudent.name, email: mockStudent.email,
    phone: mockStudent.phone, photo: null,
    institute: { id: 'class-01', name: 'Grade 11 Mathematics Class', slug: 'grade-11-maths', phone: '', email: '', address: '', city: 'Colombo', receiptNote: '' },
    student: { ...mockStudent, instituteId: 'class-01', role: 'student', username: mockStudent.studentId, language: 'en', status: 'active', photo: null, createdAt: mockStudent.joinedDate },
    children: [], studentCode: mockStudent.studentId, grade: mockStudent.grade,
  };
}

function makeTeacherUser(): AuthMe {
  return {
    id: 'teacher-01', role: 'teacher', name: 'Nimal Perera', email: DEMO_TEACHER_CREDENTIALS.id, phone: '071-555-9012', photo: null,
    institute: { id: 'class-01', name: 'Grade 11 Mathematics Class', slug: 'grade-11-maths', phone: '', email: '', address: '', city: 'Colombo', receiptNote: '' },
    student: null, children: [], grade: 'Grade 11', stream: 'Mathematics', medium: 'English',
  };
}

export function useAuth() { return useContext(Ctx); }
export function useRole(): Role | null { return useContext(Ctx).user?.role ?? null; }

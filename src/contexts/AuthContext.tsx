import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AuthMe, Role } from '../types';
import { DEMO_CREDENTIALS, mockStudent } from '../data/mockData';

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
  const [user, setUser]     = useState<AuthMe | null>(() => localStorage.getItem('cm_student_session') ? makeStudentUser() : null);
  const [token, setToken]   = useState(() => localStorage.getItem('cm_student_session') || '');
  const [loading] = useState(false);

  const refresh = useCallback(async () => {
    if (localStorage.getItem('cm_student_session')) setUser(makeStudentUser());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (identifier: string, password: string, role?: string) => {
    if (role && role !== 'student') throw new Error('Only student login is available right now.');
    const validId = identifier.trim().toLowerCase() === DEMO_CREDENTIALS.id.toLowerCase() || identifier.trim().toLowerCase() === mockStudent.email.toLowerCase();
    if (!validId || password !== DEMO_CREDENTIALS.password) throw new Error('Student ID or password is incorrect.');
    const session = 'local-student-session';
    localStorage.setItem('cm_student_session', session);
    setToken(session);
    setUser(makeStudentUser());
  };

  const logout = () => {
    localStorage.removeItem('cm_student_session');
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

export function useAuth() { return useContext(Ctx); }
export function useRole(): Role | null { return useContext(Ctx).user?.role ?? null; }

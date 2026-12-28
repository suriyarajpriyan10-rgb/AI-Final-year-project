import React, { createContext, useCallback, useContext, useState } from 'react';
import { StudentProfile } from '../types';

export type PageRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'profile'
  | 'recommendations'
  | 'details'
  | 'compare'
  | 'analytics'
  | 'exports'
  | 'admin'
  | 'about';

interface AppContextValue {
  page: PageRoute;
  selectedProjectId: string | null;
  navigate: (nextPage: PageRoute, projectId?: string | null) => void;

  // Student auth kept strictly in JS memory (no localStorage tokens)
  studentToken: string | null;
  student: StudentProfile | null;
  setStudentSession: (token: string | null, profile: StudentProfile | null) => void;
  updateStudentState: (profile: StudentProfile) => void;

  // Admin auth kept strictly in JS memory
  adminToken: string | null;
  adminEmail: string | null;
  setAdminSession: (token: string | null, email: string | null) => void;

  // Project comparison tray (up to 3 project IDs)
  compareIds: string[];
  toggleCompare: (projectId: string) => { added: boolean; limitReached?: boolean };
  removeCompare: (projectId: string) => void;
  clearCompare: () => void;

  // Transient toast feedback
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [page, setPage] = useState<PageRoute>('landing');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const navigate = useCallback((nextPage: PageRoute, projectId?: string | null) => {
    setPage(nextPage);
    if (projectId !== undefined) {
      setSelectedProjectId(projectId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setStudentSession = useCallback((token: string | null, profile: StudentProfile | null) => {
    setStudentToken(token);
    setStudent(profile);
  }, []);

  const updateStudentState = useCallback((profile: StudentProfile) => {
    setStudent(profile);
  }, []);

  const setAdminSession = useCallback((token: string | null, email: string | null) => {
    setAdminToken(token);
    setAdminEmail(email);
  }, []);

  const toggleCompare = useCallback(
    (projectId: string) => {
      let result: { added: boolean; limitReached?: boolean } = { added: false };
      setCompareIds((prev) => {
        if (prev.includes(projectId)) {
          result = { added: false };
          return prev.filter((id) => id !== projectId);
        }
        if (prev.length >= 3) {
          result = { added: false, limitReached: true };
          showToast('You can compare up to 3 projects at a time.', 'info');
          return prev;
        }
        result = { added: true };
        return [...prev, projectId];
      });
      return result;
    },
    [showToast]
  );

  const removeCompare = useCallback((projectId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== projectId));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  return (
    <AppContext.Provider
      value={{
        page,
        selectedProjectId,
        navigate,
        studentToken,
        student,
        setStudentSession,
        updateStudentState,
        adminToken,
        adminEmail,
        setAdminSession,
        compareIds,
        toggleCompare,
        removeCompare,
        clearCompare,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  Download,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { PageRoute, useApp } from '../context/AppContext';

const PUBLIC_PAGES: PageRoute[] = ['landing', 'login', 'register', 'about'];

const PAGE_LABELS: Record<PageRoute, string> = {
  landing: 'Home',
  login: 'Sign In',
  register: 'Register',
  dashboard: 'Dashboard',
  profile: 'Student Profile',
  recommendations: 'Recommendations',
  details: 'Project Details',
  compare: 'Compare Projects',
  analytics: 'Trend Analysis',
  exports: 'Export Reports',
  admin: 'Admin Console',
  about: 'About Project',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    page,
    navigate,
    student,
    studentToken,
    setStudentSession,
    adminToken,
    setAdminSession,
    compareIds,
    toast,
    dismissToast,
    showToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isPublic = PUBLIC_PAGES.includes(page);

  const handleLogout = () => {
    setStudentSession(null, null);
    showToast('Signed out successfully.', 'info');
    navigate('landing');
  };

  const handleAdminLogout = () => {
    setAdminSession(null, null);
    showToast('Admin session ended.', 'info');
    navigate('landing');
  };

  const navItems: Array<{ route: PageRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { route: 'recommendations', label: 'Recommendations', icon: Compass },
    { route: 'compare', label: compareIds.length > 0 ? `Compare (${compareIds.length})` : 'Compare', icon: GitCompare },
    { route: 'analytics', label: 'Trend Analysis', icon: BarChart3 },
    { route: 'exports', label: 'Export Reports', icon: Download },
    { route: 'profile', label: 'Student Profile', icon: User },
    { route: 'about', label: 'About Project', icon: BookOpen },
    { route: 'admin', label: 'Admin Console', icon: ShieldCheck },
  ];

  // PUBLIC LAYOUT: Strict 3-zone Top Bar Contract
  if (isPublic) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#101828]">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text wordmark */}
            <button
              onClick={() => navigate('landing')}
              className="text-base font-bold tracking-tight text-[#101828] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
            >
              Project Selector
            </button>

            {/* Zone 2: 4–5 concise single-line nav links */}
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
              <button
                onClick={() => navigate('recommendations')}
                className="hover:text-[#101828] hover:underline underline-offset-8 decoration-2 decoration-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Projects
              </button>
              <button
                onClick={() => navigate('analytics')}
                className="hover:text-[#101828] hover:underline underline-offset-8 decoration-2 decoration-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Trend Analysis
              </button>
              <button
                onClick={() => navigate('about')}
                className={`hover:text-[#101828] hover:underline underline-offset-8 decoration-2 decoration-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  page === 'about' ? 'text-[#101828] underline' : ''
                }`}
              >
                Methodology
              </button>
              <button
                onClick={() => navigate('admin')}
                className="hover:text-[#101828] hover:underline underline-offset-8 decoration-2 decoration-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Admin
              </button>
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => navigate(studentToken ? 'dashboard' : 'login')}
                className="px-4 py-2 text-sm font-medium text-white bg-[#101828] rounded-lg hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
              >
                {studentToken ? 'Open Dashboard' : 'Sign In'}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-500">
            <div>
              <span className="font-semibold text-[#101828]">AI Final Year Project Selector</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span>Data Alcott Systems</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">AI-PR-001</span>
            </div>
            <div className="flex items-center gap-6">
              <button onClick={() => navigate('about')} className="hover:text-[#101828] transition-colors cursor-pointer">
                About
              </button>
              <button onClick={() => navigate('recommendations')} className="hover:text-[#101828] transition-colors cursor-pointer">
                Catalog
              </button>
              <button onClick={() => navigate('register')} className="hover:text-[#101828] transition-colors cursor-pointer">
                Student Registration
              </button>
            </div>
          </div>
        </footer>

        <ToastBanner toast={toast} onClose={dismissToast} />
      </div>
    );
  }

  // WORKSPACE LAYOUT: 240px Sidebar + Clean Breadcrumb Header
  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#101828]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-[#101828] text-slate-200 border-r border-slate-800 z-20">
        <div className="h-16 px-6 flex items-center border-b border-slate-800">
          <button
            onClick={() => navigate('landing')}
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
          >
            Project Selector
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.route || (page === 'details' && item.route === 'recommendations');
            return (
              <button
                key={item.route}
                onClick={() => navigate(item.route)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
          {student ? (
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-white truncate">{student.full_name}</p>
                <p className="truncate text-slate-400 mt-0.5">{student.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : adminToken ? (
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-white">Administrator</p>
                <p className="truncate text-slate-400 mt-0.5">Dataset Management</p>
              </div>
              <button
                onClick={handleAdminLogout}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                End Admin Session
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-slate-400 leading-relaxed">
                Viewing with sample student preview. Register to save your own profile.
              </p>
              <button
                onClick={() => navigate('login')}
                className="w-full py-2 px-3 rounded-lg bg-white text-[#101828] hover:bg-slate-100 font-semibold transition-colors cursor-pointer"
              >
                Sign In / Register
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-[#101828] text-slate-200 flex flex-col h-full z-50">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="text-base font-bold text-white">Project Selector</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-300 hover:text-white rounded-lg cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = page === item.route;
                return (
                  <button
                    key={item.route}
                    onClick={() => {
                      navigate(item.route);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#101828] rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <button
                onClick={() => navigate('dashboard')}
                className="text-slate-500 hover:text-[#101828] transition-colors cursor-pointer whitespace-nowrap"
              >
                Workspace
              </button>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-semibold text-[#101828] truncate">
                {PAGE_LABELS[page]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {compareIds.length > 0 && page !== 'compare' && (
              <button
                onClick={() => navigate('compare')}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#101828] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Compare ({compareIds.length}/3)
              </button>
            )}
            <button
              onClick={() => navigate(studentToken ? 'profile' : 'register')}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {studentToken ? 'Edit Profile' : 'Create Profile'}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <ToastBanner toast={toast} onClose={dismissToast} />
    </div>
  );
};

const ToastBanner: React.FC<{
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  onClose: () => void;
}> = ({ toast, onClose }) => {
  if (!toast) return null;
  const toneClass =
    toast.type === 'success'
      ? 'bg-[#101828] text-white border-emerald-500/40'
      : toast.type === 'error'
      ? 'bg-red-700 text-white border-red-400'
      : 'bg-[#101828] text-white border-slate-700';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm font-medium ${toneClass}`}
    >
      <span>{toast.message}</span>
      <button
        onClick={onClose}
        className="text-white/75 hover:text-white cursor-pointer"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

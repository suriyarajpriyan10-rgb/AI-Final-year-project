/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { ComparisonPage } from './pages/ComparisonPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExportPage } from './pages/ExportPage';
import { LandingPage } from './pages/LandingPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage';
import { RecommendationsPage } from './pages/RecommendationsPage';

const PageRouter: React.FC = () => {
  const { page } = useApp();

  switch (page) {
    case 'landing':
      return <LandingPage />;
    case 'login':
      return <LoginPage />;
    case 'register':
      return <RegisterPage />;
    case 'dashboard':
      return <DashboardPage />;
    case 'profile':
      return <ProfilePage />;
    case 'recommendations':
      return <RecommendationsPage />;
    case 'details':
      return <ProjectDetailsPage />;
    case 'compare':
      return <ComparisonPage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'exports':
      return <ExportPage />;
    case 'admin':
      return <AdminPage />;
    case 'about':
      return <AboutPage />;
    default:
      return <LandingPage />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <PageRouter />
      </AppShell>
    </AppProvider>
  );
}

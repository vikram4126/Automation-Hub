import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import SubmitRequest from './pages/SubmitRequest';
import BrowseRequests from './pages/BrowseRequests';
import MyRequests from './pages/MyRequests';
import MyTasks from './pages/MyTasks';
import Innovation from './pages/Innovation';
import Leaderboard from './pages/Leaderboard';
import Reports from './pages/Reports';
import KnowledgeBase from './pages/KnowledgeBase';
import AdminPanel from './pages/AdminPanel';
import OrgChart from './pages/OrgChart';
import Login from './pages/Login';
import { RoleProvider, useRole, formatFyRange } from './context/RoleContext';

function RoleRoute({ allowedRoles, children }) {
  const { currentRole } = useRole();
  if (!allowedRoles.includes(currentRole)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AppShell() {
  const { user, authLoading, currentFy, selectedFy, setSelectedFy, isArchivedFy, ROLES } = useRole();

  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-blue)', fontWeight: 600 }}>
        Loading Automation Hub...
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Router>
      <div className="app-container">
        <Sidebar />
        <div className="main-content">
          <Header />
          {isArchivedFy && (
            <div style={{
              backgroundColor: 'rgba(245, 158, 11, 0.14)',
              borderBottom: '1px solid rgba(217, 119, 6, 0.35)',
              color: '#92400E',
              padding: '8px 28px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              fontSize: '0.84rem',
              fontWeight: 600,
              flexWrap: 'wrap',
            }}>
              <span>
                Archive Mode: Viewing <strong>{selectedFy}</strong> ({formatFyRange(selectedFy)}) — Read-only snapshot of completed Financial Year.
              </span>
              <button
                type="button"
                onClick={() => setSelectedFy(currentFy)}
                style={{
                  backgroundColor: '#B45309',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 12px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Switch to Active ({currentFy})
              </button>
            </div>
          )}
          <div className="page-content">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/home" element={<Home />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/submit" element={<SubmitRequest />} />
              <Route path="/browse" element={<BrowseRequests />} />
              <Route path="/my-requests" element={<MyRequests />} />
              <Route path="/my-tasks" element={<MyTasks />} />
              <Route path="/innovation" element={<Innovation />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/reports" element={
                <RoleRoute allowedRoles={[ROLES.LEADERSHIP, ROLES.ADMIN]}>
                  <Reports />
                </RoleRoute>
              } />
              <Route path="/kb" element={<KnowledgeBase />} />
              <Route path="/org-chart" element={<OrgChart />} />
              <Route path="/admin" element={
                <RoleRoute allowedRoles={[ROLES.ADMIN]}>
                  <AdminPanel />
                </RoleRoute>
              } />
              <Route path="*" element={
                <div className="card" style={{ padding: 40, textAlign: 'center' }}>
                  <h2 style={{ color: 'var(--primary-blue)' }}>Coming Soon</h2>
                  <p style={{ color: 'var(--text-muted)' }}>This page is being developed.</p>
                </div>
              } />
            </Routes>
          </div>
        </div>
      </div>
    </Router>
  );
}

function App() {
  return (
    <RoleProvider>
      <AppShell />
    </RoleProvider>
  );
}

export default App;

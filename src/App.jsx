import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { RoleProvider, useRole } from './context/RoleContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import SubmitRequest from './pages/SubmitRequest';
import BrowseRequests from './pages/BrowseRequests';
import MyRequests from './pages/MyRequests';
import MyTasks from './pages/MyTasks';
import Reports from './pages/Reports';
import AdminPanel from './pages/AdminPanel';

const ReportsGuard = ({ children }) => {
  const { canViewReports } = useRole();
  if (!canViewReports) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const AppShell = () => {
  const { isArchivedFy, selectedFy, currentFy, setSelectedFy, formatFyRange: _unused } = useRole();

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <Header />
        <main className="page-content">
          {isArchivedFy && (
            <div
              style={{
                background: 'linear-gradient(90deg, #eff6ff, #f8fafc)',
                border: '1px solid #bfdbfe',
                borderRadius: 10,
                padding: '10px 16px',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: '0.84rem', color: '#1e3a8a', fontWeight: 600 }}>
                Archive View ({selectedFy}) · Read-only historical snapshot. New submissions go into {currentFy}.
              </div>
              <button
                type="button"
                onClick={() => setSelectedFy(currentFy)}
                style={{
                  background: '#00338d',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Switch to Active {currentFy}
              </button>
            </div>
          )}

          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/submit" element={<SubmitRequest />} />
            <Route path="/ideas" element={<Home />} />
            <Route path="/home" element={<Navigate to="/ideas" replace />} />
            <Route path="/browse" element={<BrowseRequests />} />
            <Route path="/my-requests" element={<MyRequests />} />
            <Route path="/my-tasks" element={<MyTasks />} />
            <Route
              path="/reports"
              element={
                <ReportsGuard>
                  <Reports />
                </ReportsGuard>
              }
            />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <RoleProvider>
      <Router>
        <AppShell />
      </Router>
    </RoleProvider>
  );
}

export default App;

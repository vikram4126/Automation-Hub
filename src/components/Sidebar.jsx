import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Lightbulb,
  FolderSearch,
  ListChecks,
  Wrench,
  BarChart3,
  Settings,
} from 'lucide-react';
import { useRole } from '../context/RoleContext';

const Sidebar = () => {
  const { canViewReports, requests, ideas, currentUser, canApprove } = useRole();

  const openPickCount = requests.filter(
    r => r.approvalStatus === 'Approved' && r.status === 'open'
  ).length;
  const pendingApprovalCount = canApprove
    ? requests.filter(r => r.approvalStatus === 'Pending').length +
      ideas.filter(i => i.status === 'Pending Approval').length
    : 0;
  const myTasksCount = requests.filter(r => {
    const isPicked = r.pickedByEmail === currentUser?.email;
    const isCollab = (r.teamSplits || []).some(m => m.email === currentUser?.email);
    return (isPicked || isCollab) && r.status !== 'done' && r.status !== 'declined';
  }).length;

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: pendingApprovalCount > 0 ? pendingApprovalCount : null },
    { path: '/submit', label: 'Submit Request', icon: PlusCircle },
    { path: '/ideas', label: 'Idea Board', icon: Lightbulb },
    { path: '/browse', label: 'Browse & Pick', icon: FolderSearch, badge: openPickCount > 0 ? openPickCount : null },
    { path: '/my-requests', label: 'My Submissions', icon: ListChecks },
    { path: '/my-tasks', label: 'My Picked Tasks', icon: Wrench, badge: myTasksCount > 0 ? myTasksCount : null },
    ...(canViewReports ? [{ path: '/reports', label: 'Reports & Analytics', icon: BarChart3 }] : []),
    { path: '/admin', label: 'SharePoint Config', icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: 'linear-gradient(135deg, #00338d, #0091da)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.95rem',
            }}
          >
            AH
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a', lineHeight: 1.15 }}>
              Automation Hub
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500 }}>
              Power Apps POC · No Points
            </div>
          </div>
        </div>
      </div>

      <nav className="nav-links">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon size={18} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge !== undefined && item.badge !== null && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: '#e0f2fe',
                    color: '#0369a1',
                  }}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div
        style={{
          margin: '0 12px 14px',
          padding: '10px 12px',
          borderRadius: 10,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          fontSize: '0.74rem',
          color: '#475569',
          lineHeight: 1.4,
        }}
      >
        <div style={{ fontWeight: 700, color: '#00338d', marginBottom: 2 }}>
          M365 Auto-Login Active
        </div>
        Switch user at top-right to preview Employee, Developer, Ses, Sol, or Kumaran.
      </div>
    </aside>
  );
};

export default Sidebar;

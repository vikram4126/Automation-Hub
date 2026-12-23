import React, { useState } from 'react';
import { Database, RotateCcw, Shield, Users } from 'lucide-react';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const AdminPanel = () => {
  const { users, ROLES, canApprove, currentRole, updateUserRole, resetDemoData } = useRole();
  const { toast, showToast } = useToast();
  const [search, setSearch] = useState('');

  const canEditRoles = canApprove || currentRole === ROLES.LEADERSHIP;

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.department.toLowerCase().includes(search.toLowerCase())
  );

  const handleRoleChange = (email, role) => {
    const res = updateUserRole(email, role);
    if (!res.ok) {
      showToast(res.error || 'Could not update role.', 'error');
      return;
    }
    showToast(`App_Roles updated for ${email} -> ${role}`, 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', margin: '0 0 4px', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={22} /> SharePoint Lists & App_Roles Mirror
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.86rem' }}>
            1-to-1 blueprint of the 3 SharePoint Lists powering the Power Apps version (zero password/login tables, zero points tables).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            showToast('POC SharePoint data reset to initial starter dataset.', 'success');
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: '#fff',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            padding: '8px 14px',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: '#334155',
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={14} /> Reset POC Data
        </button>
      </div>

      {/* SharePoint List Architecture Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 700, color: '#00338d', fontSize: '0.9rem', marginBottom: 4 }}>
            1. App_Roles
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45 }}>
            Columns: Title (Full Name), Email, Department, Designation, Role (Employee / Developer / Approver / Leadership). Matched via <code style={{ fontSize: '0.74rem' }}>User().Email</code>.
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 700, color: '#00338d', fontSize: '0.9rem', marginBottom: 4 }}>
            2. Automation_Requests
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45 }}>
            Columns: RequestID, Title, Description, Department, Priority, Frequency, HoursBefore, HoursAfter, AnnualHoursSaved, FinancialYear, ApprovalStatus, DeclineReason, ProjectStatus, Progress, PickedByEmail, TeamSplitsJSON, SplitApprovedBySes, DeployedURL.
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 700, color: '#00338d', fontSize: '0.9rem', marginBottom: 4 }}>
            3. Automation_Ideas
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45 }}>
            Columns: Title, CategoryTag, Description, SubmittedByEmail, VotesCount, VotedByEmails, IdeaStatus (Pending Approval / Approved / Declined), DeclineReason, FinancialYear.
          </div>
        </div>
      </div>

      {/* App_Roles Table */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#00338d" />
            <h2 style={{ margin: 0, fontSize: '1.02rem', color: '#0f172a' }}>
              App_Roles List ({filteredUsers.length} members)
            </h2>
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter member or email..."
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              minWidth: 240,
            }}
          />
        </div>

        {!canEditRoles && (
          <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fef3c7', color: '#92400e', fontSize: '0.78rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Shield size={14} /> Read-only view: Switch to Ses Priye or Leadership to modify roles in App_Roles.
          </div>
        )}

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '10px 12px' }}>Name</th>
                <th style={{ padding: '10px 12px' }}>M365 Email</th>
                <th style={{ padding: '10px 12px' }}>Department</th>
                <th style={{ padding: '10px 12px' }}>Designation</th>
                <th style={{ padding: '10px 12px' }}>Power Apps Role</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(u => (
                <tr key={u.email} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>{u.name}</td>
                  <td style={{ padding: '10px 12px', color: '#475569' }}>{u.email}</td>
                  <td style={{ padding: '10px 12px', color: '#475569' }}>{u.department}</td>
                  <td style={{ padding: '10px 12px', color: '#475569' }}>{u.designation}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <select
                      disabled={!canEditRoles}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.email, e.target.value)}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        background: canEditRoles ? '#fff' : '#f8fafc',
                      }}
                    >
                      <option value={ROLES.EMPLOYEE}>Employee</option>
                      <option value={ROLES.DEVELOPER}>Developer</option>
                      <option value={ROLES.APPROVER}>Approver (Ses Lead)</option>
                      <option value={ROLES.LEADERSHIP}>Leadership (Sol / Kumaran / Partner)</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  );
};

export default AdminPanel;

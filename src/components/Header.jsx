import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, KeyRound, LogOut, X, Check, User, Clock, ExternalLink, ChevronDown, Calendar } from 'lucide-react';
import { useRole, formatFyRange } from '../context/RoleContext';
import { api } from '../api/client';

const Header = () => {
  const {
    user,
    currentRole,
    currentUserName,
    currentFy,
    selectedFy,
    setSelectedFy,
    availableFys,
    logout,
    updateAuthState,
  } = useRole();
  const navigate = useNavigate();
  const searchBoxRef = useRef(null);
  const accountMenuRef = useRef(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [allProjects, setAllProjects] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  const [showPwdModal, setShowPwdModal] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  // Auto-open forced password change popup disabled for now; users can still use the Reset Password button.
  const isForcedReset = false;
  const modalOpen = showPwdModal;

  const loadProjectsForSearch = () => {
    setLoadingSearch(true);
    api.getRequests({ fy: 'all' })
      .then(setAllProjects)
      .catch(console.error)
      .finally(() => setLoadingSearch(false));
  };

  useEffect(() => {
    const onDocMouseDown = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const searchTerms = searchQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const matchingProjects = searchTerms.length === 0
    ? []
    : allProjects.filter((p) => {
        const teamNames = (p.team || []).map(t => t.name).join(' ');
        const techs = Array.isArray(p.technologiesUsed) ? p.technologiesUsed.join(' ') : (p.technologiesUsed || '');
        const haystack = [
          p.id,
          p.title,
          p.desc,
          p.dept,
          p.category,
          p.pickedBy,
          p.submittedBy,
          p.targetDeveloper,
          p.managerName,
          p.requestType,
          p.parentRequestCode,
          p.status,
          teamNames,
          techs,
        ].filter(Boolean).join(' ').toLowerCase();

        return searchTerms.every(term => haystack.includes(term));
      }).slice(0, 8);

  const getStatusMeta = (status) => {
    switch (status) {
      case 'done': return { label: 'Completed', bg: 'rgba(22, 163, 74, 0.12)', color: '#15803d' };
      case 'test': return { label: 'Testing', bg: 'rgba(245, 158, 11, 0.14)', color: '#b45309' };
      case 'dev': return { label: 'In Dev', bg: 'rgba(30, 73, 226, 0.12)', color: 'var(--primary-blue)' };
      case 'picked': return { label: 'Picked', bg: 'rgba(0, 184, 245, 0.15)', color: '#0369a1' };
      case 'rejected': return { label: 'Rejected', bg: 'rgba(220, 38, 38, 0.12)', color: '#dc2626' };
      default: return { label: 'Open', bg: 'rgba(100, 116, 139, 0.12)', color: '#475569' };
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (newPwd.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('New password and confirm password do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.changePassword(currentPwd || 'Wecome@123', newPwd);
      updateAuthState(res.token, res.user);
      setPwdSuccess('Password updated successfully!');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setTimeout(() => {
        setShowPwdModal(false);
        setPwdSuccess('');
      }, 1200);
    } catch (err) {
      setPwdError(err.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="top-header">
      <div ref={searchBoxRef} style={{ position: 'relative' }}>
        <div className="search-bar" style={{ width: 340 }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search projects by keyword, ID, or person (e.g. Vikram)..."
            value={searchQuery}
            onFocus={() => {
              setSearchOpen(true);
              loadProjectsForSearch();
            }}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              setSearchOpen(true);
              if (allProjects.length === 0) loadProjectsForSearch();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchOpen(false);
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setSearchOpen(false); }}
              style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
              title="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Live Mini-Cards Results Dropdown */}
        {searchOpen && searchQuery.trim().length > 0 && (
          <div style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            width: 450,
            maxWidth: '90vw',
            maxHeight: 430,
            overflowY: 'auto',
            backgroundColor: 'var(--card-white)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 2500,
            padding: 12,
          }}>
            <div style={{
              fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)',
              padding: '2px 4px 8px', borderBottom: '1px solid var(--border-color)',
              marginBottom: 8, display: 'flex', justifyContent: 'space-between',
            }}>
              <span>{loadingSearch ? 'Searching projects...' : `Matching Projects (${matchingProjects.length})`}</span>
              <span>Click card for details</span>
            </div>

            {matchingProjects.length === 0 && !loadingSearch ? (
              <div style={{ padding: '18px 10px', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                No projects found matching &ldquo;{searchQuery.trim()}&rdquo;.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {matchingProjects.map((proj) => {
                  const st = getStatusMeta(proj.status);
                  return (
                    <div
                      key={proj.id}
                      onClick={() => {
                        setSelectedProject(proj);
                        setSearchOpen(false);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-color)',
                        cursor: 'pointer',
                        transition: 'border-color 0.15s ease, background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--primary-blue)';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.backgroundColor = 'var(--bg-color)';
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary-blue)' }}>{proj.id}</span>
                          {proj.requestType === 'Enhancement Request' && (
                            <span style={{ fontSize: '0.66rem', fontWeight: 700, padding: '1px 6px', borderRadius: 999, backgroundColor: 'rgba(114,19,234,0.1)', color: 'var(--accent-purple)' }}>
                              Enhancement
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, backgroundColor: st.bg, color: st.color }}>
                          {st.label} ({proj.progress ?? 0}%)
                        </span>
                      </div>

                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-dark)', marginBottom: 4 }}>
                        {proj.title}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', flexWrap: 'wrap', gap: 6 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <User size={12} />
                          {proj.pickedBy ? `Dev: ${proj.pickedBy}` : `By: ${proj.submittedBy}`}
                        </span>
                        <span>{proj.dept} · ~{proj.hours} hrs/yr</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 10px',
            borderRadius: 8,
            border: `1px solid ${selectedFy !== currentFy ? 'rgba(217, 119, 6, 0.45)' : 'var(--border-color)'}`,
            backgroundColor: selectedFy !== currentFy ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-color)',
          }}
          title="Select Financial Year (Oct – Sep)"
        >
          <Calendar size={14} color={selectedFy !== currentFy ? '#B45309' : 'var(--primary-blue)'} />
          <select
            aria-label="Financial Year"
            value={selectedFy}
            onChange={(e) => setSelectedFy(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: selectedFy !== currentFy ? '#92400E' : 'var(--text-dark)',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {availableFys.map((fy) => (
              <option key={fy} value={fy}>
                {fy === currentFy ? `${fy} (Active · ${formatFyRange(fy)})` : `${fy} (Archive · ${formatFyRange(fy)})`}
              </option>
            ))}
          </select>
        </div>

        <div ref={accountMenuRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setAccountMenuOpen(prev => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '4px 6px',
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
            }}
            title="Account menu"
          >
            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-dark)', lineHeight: 1.2 }}>
                {currentUserName}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.2 }}>
                {user?.designation || user?.jobRole || currentRole}
              </span>
            </div>
            <div className="user-avatar" style={{ backgroundColor: 'var(--secondary-blue)' }}>
              {currentUserName.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <ChevronDown size={15} color="var(--text-muted)" />
          </button>

          {accountMenuOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              minWidth: 190,
              backgroundColor: 'var(--card-white)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-lg)',
              padding: 6,
              zIndex: 1600,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}>
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setShowPwdModal(true);
                  setPwdError('');
                  setPwdSuccess('');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 6,
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: 'var(--text-dark)',
                  backgroundColor: 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <KeyRound size={15} color="var(--primary-blue)" /> Reset Password
              </button>
              <div style={{ height: 1, backgroundColor: 'var(--border-color)', margin: '2px 6px' }} />
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  logout();
                  navigate('/dashboard', { replace: true });
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 6,
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: '#E74C3C',
                  backgroundColor: 'transparent',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <LogOut size={15} color="#E74C3C" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 3000,
          display: 'flex', justifyContent: 'center', alignItems: 'center'
        }}>
          <div style={{ backgroundColor: 'white', width: 440, borderRadius: 14, boxShadow: 'var(--shadow-lg)', overflow: 'hidden' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={18} /> {isForcedReset ? 'Set Your New Password' : 'Reset Password'}
              </h3>
              {!isForcedReset && (
                <button onClick={() => setShowPwdModal(false)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
              )}
            </div>
            <form onSubmit={handleChangePassword} style={{ padding: 24 }}>
              {isForcedReset && (
                <div style={{ padding: '10px 12px', backgroundColor: 'rgba(243,156,18,0.1)', color: '#D68910', borderRadius: 8, fontSize: '0.84rem', marginBottom: 16 }}>
                  First login security check: Please update your default password (<code>Wecome@123</code>) before continuing.
                </div>
              )}
              {pwdError && (
                <div style={{ padding: '8px 12px', backgroundColor: 'rgba(231,76,60,0.1)', color: '#C0392B', borderRadius: 8, fontSize: '0.84rem', marginBottom: 12 }}>
                  {pwdError}
                </div>
              )}
              {pwdSuccess && (
                <div style={{ padding: '8px 12px', backgroundColor: 'rgba(0,184,148,0.12)', color: 'var(--success-green)', borderRadius: 8, fontSize: '0.84rem', marginBottom: 12 }}>
                  ✅ {pwdSuccess}
                </div>
              )}
              <div className="form-group" style={{ marginBottom: 14 }}>
                <label className="form-label">Current Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder={isForcedReset ? 'Default: Wecome@123' : 'Enter current password'}
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  required={!isForcedReset}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 14 }}>
                <label className="form-label">New Password (min 6 chars)</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Enter new password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">Confirm New Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Re-enter new password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                {!isForcedReset && (
                  <button type="button" className="btn-secondary" onClick={() => setShowPwdModal(false)}>Cancel</button>
                )}
                <button type="submit" className="btn-primary" disabled={saving}>
                  <Check size={15} /> {saving ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Selected Search Project Details Modal */}
      {selectedProject && (
        <div
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 3100,
            display: 'flex', justifyContent: 'center', alignItems: 'center',
          }}
          onClick={() => setSelectedProject(null)}
        >
          <div
            style={{
              backgroundColor: 'var(--card-white)', width: 620, maxWidth: '94vw', maxHeight: '88vh',
              borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, var(--primary-blue), var(--secondary-blue))', color: '#fff' }}>
              <div>
                <div style={{ fontSize: '0.75rem', opacity: 0.85, fontWeight: 600 }}>
                  {selectedProject.id} · {selectedProject.requestType || 'New Request'}
                  {selectedProject.parentRequestCode ? ` (Base: ${selectedProject.parentRequestCode})` : ''}
                </div>
                <h3 style={{ margin: '2px 0 0', color: '#fff', fontSize: '1.15rem' }}>{selectedProject.title}</h3>
              </div>
              <button onClick={() => setSelectedProject(null)} style={{ color: '#fff' }}><X size={18} /></button>
            </div>

            <div style={{ padding: 22, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(() => {
                  const st = getStatusMeta(selectedProject.status);
                  return (
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999, backgroundColor: st.bg, color: st.color }}>
                      {st.label} · {selectedProject.progress ?? 0}%
                    </span>
                  );
                })()}
                <span className="badge badge-info">{selectedProject.category}</span>
                <span className="badge badge-warning">Priority: {selectedProject.priority}</span>
                <span className="badge badge-success">~{selectedProject.hours} hrs/yr saved</span>
              </div>

              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>Description</div>
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: 'var(--bg-color)', fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text-dark)' }}>
                  {selectedProject.desc}
                </div>
              </div>

              {selectedProject.whyNotEnough && (
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: 'rgba(114,19,234,0.06)', border: '1px solid rgba(114,19,234,0.2)', fontSize: '0.84rem' }}>
                  <strong style={{ color: 'var(--accent-purple)' }}>Enhancement Details:</strong> {selectedProject.whyNotEnough}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.84rem' }}>
                <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Requested By</div>
                  <div style={{ fontWeight: 600 }}>{selectedProject.submittedBy} ({selectedProject.dept})</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Approval Status</div>
                  <div style={{ fontWeight: 600 }}>
                    {selectedProject.isApproved ? 'Approved' : 'Awaiting'}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Developer / Lead</div>
                  <div style={{ fontWeight: 600 }}>
                    {selectedProject.pickedBy || (selectedProject.targetDeveloper ? `Suggested: ${selectedProject.targetDeveloper}` : 'Unassigned')}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Time Before → After</div>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={13} /> {selectedProject.timeBefore || '—'} → {selectedProject.timeAfter || 'TBD'}
                  </div>
                </div>
              </div>

              {(selectedProject.team || []).length > 0 && (
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Assigned Team</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {selectedProject.team.map((m, idx) => (
                      <span key={idx} style={{ padding: '4px 10px', borderRadius: 999, backgroundColor: 'rgba(0,51,141,0.08)', color: 'var(--primary-blue)', fontSize: '0.8rem', fontWeight: 600 }}>
                        {m.name} ({m.share}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Current Project Status</span>
                  <span style={{ color: getStatusMeta(selectedProject.status).color }}>
                    {getStatusMeta(selectedProject.status).label} ({selectedProject.progress ?? 0}%)
                  </span>
                </div>
                <div style={{ height: 7, backgroundColor: 'var(--border-color)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{
                    width: `${selectedProject.progress ?? 0}%`,
                    height: '100%',
                    backgroundColor: selectedProject.status === 'done' ? 'var(--success-green)' : 'var(--primary-blue)',
                  }} />
                </div>
              </div>

              {selectedProject.projectUrl && (
                <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: 'rgba(22, 163, 74, 0.06)', border: '1px solid rgba(22, 163, 74, 0.25)', fontSize: '0.84rem' }}>
                  <div style={{ color: '#15803d', fontSize: '0.74rem', fontWeight: 700, marginBottom: 3 }}>Deployed Project URL</div>
                  <a
                    href={selectedProject.projectUrl.startsWith('http') ? selectedProject.projectUrl : `https://${selectedProject.projectUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--primary-blue)', fontWeight: 600, wordBreak: 'break-all', textDecoration: 'underline' }}
                  >
                    {selectedProject.projectUrl}
                  </a>
                </div>
              )}

              {selectedProject.progressNotes && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  <strong>Developer Notes:</strong> {selectedProject.progressNotes}
                </div>
              )}
            </div>

            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                {selectedProject.projectUrl ? (
                  <a
                    href={selectedProject.projectUrl.startsWith('http') ? selectedProject.projectUrl : `https://${selectedProject.projectUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary"
                    style={{ backgroundColor: 'var(--success-green)', textDecoration: 'none', fontSize: '0.86rem' }}
                  >
                    <ExternalLink size={15} /> Open Deployed Project
                  </a>
                ) : (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '6px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600,
                    backgroundColor: getStatusMeta(selectedProject.status).bg,
                    color: getStatusMeta(selectedProject.status).color,
                  }}>
                    {selectedProject.status === 'done'
                      ? 'Completed (No URL provided)'
                      : `Status: ${getStatusMeta(selectedProject.status).label} (${selectedProject.progress ?? 0}%)`}
                  </span>
                )}
              </div>
              <button type="button" className="btn-secondary" onClick={() => setSelectedProject(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;

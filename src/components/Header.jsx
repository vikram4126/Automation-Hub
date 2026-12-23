import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, ChevronDown, Calendar, ExternalLink, Mail, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole, formatFyRange } from '../context/RoleContext';

const STATUS_LABELS = {
  open: 'Open to Pick',
  picked: 'Picked',
  dev: 'In Dev',
  test: 'Testing',
  done: 'Completed',
  declined: 'Declined',
};

const QUICK_PREVIEW_EMAILS = [
  'sespriye@kpmg.com',
  'vikramkumar4@kpmg.com',
  'sukhvindersingh@kpmg.com',
  'shreyavats@kpmg.com',
  'solomonpsam@kpmg.com',
  'dkumaran@kpmg.com',
  'shantanurawat@kpmg.com',
];

const Header = () => {
  const {
    users,
    currentUser,
    currentRole,
    switchM365User,
    allRequests,
    selectedFy,
    setSelectedFy,
    availableFys,
    currentFy,
    flowLog,
  } = useRole();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedSearchReq, setSelectedSearchReq] = useState(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showFlows, setShowFlows] = useState(false);

  const searchRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearchDropdown(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allRequests
      .filter((r) => {
        const teamText = (r.teamSplits || []).map(m => m.name).join(' ').toLowerCase();
        return (
          r.id.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.desc.toLowerCase().includes(q) ||
          (r.dept || '').toLowerCase().includes(q) ||
          (r.submittedBy || '').toLowerCase().includes(q) ||
          (r.pickedBy || '').toLowerCase().includes(q) ||
          teamText.includes(q)
        );
      })
      .slice(0, 8);
  }, [allRequests, searchQuery]);

  const initials = useMemo(() => {
    return (currentUser?.name || 'U')
      .split(' ')
      .map(n => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [currentUser]);

  const previewUsers = useMemo(() => {
    const quick = QUICK_PREVIEW_EMAILS.map(email => users.find(u => u.email === email)).filter(Boolean);
    const others = users.filter(u => !QUICK_PREVIEW_EMAILS.includes(u.email));
    return { quick, others };
  }, [users]);

  return (
    <>
      <header
        style={{
          height: 64,
          background: '#fff',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        {/* Left: Global Search across projects */}
        <div ref={searchRef} style={{ position: 'relative', flex: '1 1 320px', maxWidth: 420 }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchDropdown(true);
              }}
              onFocus={() => setShowSearchDropdown(true)}
              placeholder="Search projects by keyword, ID, or person..."
              style={{
                width: '100%',
                padding: '8px 34px 8px 36px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                outline: 'none',
                background: '#f8fafc',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setShowSearchDropdown(false);
                }}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {showSearchDropdown && searchQuery.trim() && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                background: '#fff',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                boxShadow: '0 14px 32px rgba(15,23,42,0.14)',
                zIndex: 60,
                maxHeight: 360,
                overflowY: 'auto',
                padding: 8,
              }}
            >
              {searchResults.length === 0 ? (
                <div style={{ padding: 14, fontSize: '0.82rem', color: '#64748b', textAlign: 'center' }}>
                  No matching projects found.
                </div>
              ) : (
                searchResults.map(req => (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => {
                      setSelectedSearchReq(req);
                      setShowSearchDropdown(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 8,
                      padding: '9px 10px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: '0.83rem', color: '#0f172a' }}>
                        {req.id} · {req.title}
                      </span>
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
                        {STATUS_LABELS[req.status] || req.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      {req.dept} · {req.financialYear} · Dev: {req.pickedBy || 'Unassigned'}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: FY Selector + Simulated Power Automate Log + M365 Auto-Signed-In User Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* FY Selector */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 8,
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
            }}
            title="Financial Year runs Oct–Sep"
          >
            <Calendar size={14} color="#00338d" />
            <select
              aria-label="Financial Year"
              value={selectedFy}
              onChange={(e) => setSelectedFy(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#0f172a',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              {availableFys.map(fy => (
                <option key={fy} value={fy}>
                  {fy === currentFy ? `${fy} (${formatFyRange(fy)})` : `${fy} Archive`}
                </option>
              ))}
            </select>
          </div>

          {/* Power Automate Email Flow Activity Drawer Trigger */}
          <button
            type="button"
            onClick={() => setShowFlows(true)}
            title="Simulated Power Automate Email & Flow Log"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#fff',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: '#00338d',
              cursor: 'pointer',
            }}
          >
            <Mail size={14} />
            <span>Email Log ({flowLog.length})</span>
          </button>

          {/* M365 Auto-Signed-In User Switcher (Replaces Login) */}
          <div ref={userRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setUserMenuOpen(prev => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '4px 10px',
                borderRadius: 999,
                border: '1px solid #cbd5e1',
                background: '#fff',
                cursor: 'pointer',
              }}
            >
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.1 }}>
                  {currentUser?.name}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', lineHeight: 1.1 }}>
                  {currentRole} · {currentUser?.designation}
                </div>
              </div>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: '#00338d',
                  color: '#fff',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {initials}
              </div>
              <ChevronDown size={14} color="#64748b" />
            </button>

            {userMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: 320,
                  background: '#fff',
                  borderRadius: 12,
                  border: '1px solid #cbd5e1',
                  boxShadow: '0 16px 36px rgba(15,23,42,0.16)',
                  zIndex: 70,
                  padding: 10,
                  maxHeight: 460,
                  overflowY: 'auto',
                }}
              >
                <div
                  style={{
                    padding: '6px 8px 8px',
                    borderBottom: '1px solid #e2e8f0',
                    marginBottom: 8,
                    fontSize: '0.74rem',
                    color: '#475569',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#00338d' }}>
                    Preview as M365 User (No Login Needed)
                  </div>
                  In Power Apps, <code style={{ fontSize: '0.72rem' }}>User().Email</code> loads automatically.
                </div>

                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#94a3b8', padding: '0 8px 4px', textTransform: 'uppercase' }}>
                  Key Personas
                </div>
                {previewUsers.quick.map(u => {
                  const active = u.email === currentUser?.email;
                  return (
                    <button
                      key={u.email}
                      type="button"
                      onClick={() => {
                        switchM365User(u.email);
                        setUserMenuOpen(false);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        border: active ? '1px solid #00338d' : '1px solid transparent',
                        background: active ? '#eff6ff' : 'transparent',
                        borderRadius: 8,
                        padding: '7px 9px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 2,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{u.name}</div>
                        <div style={{ fontSize: '0.71rem', color: '#64748b' }}>{u.designation}</div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: u.role === 'Approver' ? '#fef3c7' : u.role === 'Leadership' ? '#ede9fe' : '#e0f2fe',
                          color: u.role === 'Approver' ? '#92400e' : u.role === 'Leadership' ? '#5b21b6' : '#0369a1',
                        }}
                      >
                        {u.role}
                      </span>
                    </button>
                  );
                })}

                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#94a3b8', padding: '8px 8px 4px', textTransform: 'uppercase' }}>
                  All Directory Members
                </div>
                {previewUsers.others.map(u => {
                  const active = u.email === currentUser?.email;
                  return (
                    <button
                      key={u.email}
                      type="button"
                      onClick={() => {
                        switchM365User(u.email);
                        setUserMenuOpen(false);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        border: 'none',
                        background: active ? '#eff6ff' : 'transparent',
                        borderRadius: 8,
                        padding: '6px 9px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0f172a' }}>{u.name}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{u.department}</div>
                      </div>
                      <span style={{ fontSize: '0.68rem', color: '#64748b' }}>{u.role}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Search Result Project Modal */}
      {selectedSearchReq && (
        <div
          onClick={() => setSelectedSearchReq(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 100,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 560,
              background: '#fff',
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 24px 56px rgba(15,23,42,0.28)',
            }}
          >
            <div
              style={{
                background: 'linear-gradient(135deg, #00338d, #005eb8)',
                color: '#fff',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>
                  {selectedSearchReq.id} · {selectedSearchReq.financialYear}
                </div>
                <h3 style={{ margin: '4px 0 0', fontSize: '1.1rem', fontWeight: 700 }}>
                  {selectedSearchReq.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSearchReq(null)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: '#e0f2fe', color: '#0369a1' }}>
                  {STATUS_LABELS[selectedSearchReq.status] || selectedSearchReq.status} ({selectedSearchReq.progress || 0}%)
                </span>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: '#dcfce7', color: '#166534' }}>
                  ~{selectedSearchReq.hoursSaved} hrs/yr saved
                </span>
                <span style={{ fontSize: '0.74rem', fontWeight: 600, padding: '3px 9px', borderRadius: 999, background: '#f1f5f9', color: '#334155' }}>
                  Approval: {selectedSearchReq.approvalStatus}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.86rem', color: '#334155', lineHeight: 1.5, background: '#f8fafc', padding: 12, borderRadius: 8 }}>
                {selectedSearchReq.desc}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.8rem' }}>
                <div style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Requested By</div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{selectedSearchReq.submittedBy} ({selectedSearchReq.dept})</div>
                </div>
                <div style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Lead Developer</div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{selectedSearchReq.pickedBy || 'Open to Pick'}</div>
                </div>
              </div>

              {(selectedSearchReq.teamSplits || []).length > 0 && (
                <div style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Users size={14} /> Team Collaboration & Ses % Split
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {selectedSearchReq.teamSplits.map(m => (
                      <span
                        key={m.email}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          padding: '4px 9px',
                          borderRadius: 999,
                          background: m.sharePct === null ? '#fef3c7' : '#eff6ff',
                          color: m.sharePct === null ? '#92400e' : '#1e40af',
                        }}
                      >
                        {m.name} {m.sharePct === null ? '(Pending Ses %)' : `(${m.sharePct}%)`}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedSearchReq.projectUrl && (
                <a
                  href={selectedSearchReq.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#00338d',
                  }}
                >
                  <ExternalLink size={14} /> Open Deployed Tool URL
                </a>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSearchReq(null);
                    navigate('/browse');
                  }}
                  style={{
                    background: '#00338d',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Open Browse & Pick
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSearchReq(null)}
                  style={{
                    background: '#f1f5f9',
                    color: '#334155',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Simulated Power Automate Email Notification Drawer */}
      {showFlows && (
        <div
          onClick={() => setShowFlows(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.45)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 110,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              background: '#fff',
              height: '100%',
              padding: 20,
              overflowY: 'auto',
              boxShadow: '-12px 0 32px rgba(15,23,42,0.18)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#00338d' }}>
                  Power Automate Email Log
                </h3>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Simulated Outlook emails triggered by list updates
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFlows(false)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: 8, padding: 6, cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {flowLog.map(item => (
                <div
                  key={item.id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748b', marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, color: '#0369a1' }}>{item.flowName}</span>
                    <span>{item.time}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#334155', marginBottom: 4 }}>
                    <strong>To:</strong> {item.recipient}
                  </div>
                  <div style={{ fontSize: '0.79rem', color: '#0f172a', lineHeight: 1.4 }}>
                    {item.summary}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;

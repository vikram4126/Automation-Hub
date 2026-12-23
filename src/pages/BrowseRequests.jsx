import React, { useState, useMemo } from 'react';
import { FolderSearch, CheckCircle2, Hand, X, Users, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const STATUS_BADGE = {
  open: { label: 'Open to Pick', bg: '#dcfce7', color: '#166534' },
  picked: { label: 'Picked', bg: '#e0f2fe', color: '#0369a1' },
  dev: { label: 'In Dev', bg: '#dbeafe', color: '#1e40af' },
  test: { label: 'Testing', bg: '#ede9fe', color: '#5b21b6' },
  done: { label: 'Completed', bg: '#d1fae5', color: '#065f46' },
  declined: { label: 'Declined', bg: '#fee2e2', color: '#991b1b' },
};

const BrowseRequests = () => {
  const { requests, canApprove, reviewRequest, pickRequest, isArchivedFy } = useRole();
  const navigate = useNavigate();
  const { toast, showToast } = useToast();

  const [tab, setTab] = useState('open'); // 'open' | 'active' | 'done' | 'pending'
  const [search, setSearch] = useState('');
  const [selectedReq, setSelectedReq] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [showDeclineBox, setShowDeclineBox] = useState(false);

  const counts = useMemo(() => ({
    open: requests.filter(r => r.approvalStatus === 'Approved' && r.status === 'open').length,
    active: requests.filter(r => ['picked', 'dev', 'test'].includes(r.status)).length,
    done: requests.filter(r => r.status === 'done').length,
    pending: requests.filter(r => r.approvalStatus === 'Pending').length,
  }), [requests]);

  const filtered = useMemo(() => {
    return requests.filter(r => {
      if (tab === 'open' && !(r.approvalStatus === 'Approved' && r.status === 'open')) return false;
      if (tab === 'active' && !['picked', 'dev', 'test'].includes(r.status)) return false;
      if (tab === 'done' && r.status !== 'done') return false;
      if (tab === 'pending' && r.approvalStatus !== 'Pending') return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.id.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.dept.toLowerCase().includes(q) ||
          (r.submittedBy || '').toLowerCase().includes(q) ||
          (r.pickedBy || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [requests, tab, search]);

  const handlePick = (req) => {
    const res = pickRequest(req.id);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`You picked ${req.id}! Opening My Picked Tasks...`, 'success');
    setSelectedReq(null);
    setTimeout(() => navigate('/my-tasks'), 650);
  };

  const handleApprove = (req) => {
    const res = reviewRequest(req.id, 'Approved');
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`${req.id} approved and opened for anyone to pick!`, 'success');
    setSelectedReq(null);
  };

  const handleDecline = (req) => {
    const res = reviewRequest(req.id, 'Declined', declineReason);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`${req.id} declined with reason.`, 'warning');
    setShowDeclineBox(false);
    setDeclineReason('');
    setSelectedReq(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', margin: '0 0 4px', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
          <FolderSearch size={22} /> Browse & Pick Requests
        </h1>
        <p style={{ color: '#64748b', margin: 0, fontSize: '0.88rem' }}>
          Only Ses Priye approves pending requests. Once approved, anyone can pick an open request to build.
        </p>
      </div>

      {/* Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { key: 'open', label: `Open to Pick (${counts.open})` },
            { key: 'active', label: `In Progress (${counts.active})` },
            { key: 'done', label: `Completed (${counts.done})` },
            { key: 'pending', label: `Awaiting Ses (${counts.pending})` },
          ].map(item => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                fontSize: '0.82rem',
                fontWeight: 600,
                background: tab === item.key ? '#00338d' : '#fff',
                color: tab === item.key ? '#fff' : '#475569',
                border: '1px solid #cbd5e1',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by ID, title, dept, person..."
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            fontSize: '0.82rem',
            minWidth: 250,
            background: '#fff',
          }}
        />
      </div>

      {/* Request Cards */}
      {filtered.length === 0 ? (
        <div className="card" style={{ color: '#64748b', fontSize: '0.88rem', textAlign: 'center', padding: 36 }}>
          No requests in this queue.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 14 }}>
          {filtered.map(req => {
            const st = req.approvalStatus === 'Pending'
              ? { label: 'Awaiting Approval', bg: '#fef3c7', color: '#92400e' }
              : STATUS_BADGE[req.status] || STATUS_BADGE.open;

            const isPickable = req.approvalStatus === 'Approved' && req.status === 'open' && !isArchivedFy;

            return (
              <div key={req.id} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#00338d' }}>{req.id} · {req.dept}</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: st.bg, color: st.color }}>
                    {st.label}
                  </span>
                </div>

                <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a' }}>{req.title}</div>
                <p style={{ margin: 0, fontSize: '0.81rem', color: '#475569', lineHeight: 1.45, flex: 1 }}>
                  {req.desc}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
                  <span>By: <strong>{req.submittedBy}</strong></span>
                  <span>Impact: <strong style={{ color: '#098e7e' }}>~{req.hoursSaved} hrs/yr</strong></span>
                </div>

                {req.pickedBy && (
                  <div style={{ fontSize: '0.76rem', color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Users size={13} color="#00338d" />
                    <span>
                      {(req.teamSplits || []).map(m => `${m.name}${m.sharePct === null ? ' (Pending %)' : ` (${m.sharePct}%)`}`).join(' · ')}
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReq(req);
                      setShowDeclineBox(false);
                      setDeclineReason('');
                    }}
                    className="btn-secondary"
                    style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem', padding: '7px 10px' }}
                  >
                    View Details
                  </button>
                  {isPickable && (
                    <button
                      type="button"
                      onClick={() => handlePick(req)}
                      className="btn-primary"
                      style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem', padding: '7px 10px' }}
                    >
                      <Hand size={14} /> Pick Task
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail + Ses Approval Modal */}
      {selectedReq && (
        <div
          onClick={() => setSelectedReq(null)}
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
            style={{ width: '100%', maxWidth: 560, background: '#fff', borderRadius: 14, overflow: 'hidden', boxShadow: '0 24px 56px rgba(15,23,42,0.28)' }}
          >
            <div style={{ background: 'linear-gradient(135deg, #00338d, #005eb8)', color: '#fff', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>{selectedReq.id} · {selectedReq.dept} · {selectedReq.priority} Priority</div>
                <h3 style={{ margin: '3px 0 0', fontSize: '1.08rem', color: '#fff' }}>{selectedReq.title}</h3>
              </div>
              <button type="button" onClick={() => setSelectedReq(null)} style={{ color: '#fff' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#334155', background: '#f8fafc', padding: 12, borderRadius: 8 }}>
                {selectedReq.desc}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.8rem' }}>
                <div style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Submitted By</div>
                  <div style={{ fontWeight: 700 }}>{selectedReq.submittedBy}</div>
                </div>
                <div style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Manual Effort</div>
                  <div style={{ fontWeight: 700 }}>{selectedReq.timeBeforeHrs} hrs · {selectedReq.frequency} (~{selectedReq.hoursSaved} hrs/yr)</div>
                </div>
                <div style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Ideal Solution</div>
                  <div style={{ fontWeight: 600 }}>{selectedReq.idealSolution || 'TBD by developer'}</div>
                </div>
                <div style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Expected Benefits</div>
                  <div style={{ fontWeight: 600 }}>{selectedReq.benefits || 'Efficiency improvement'}</div>
                </div>
              </div>

              {selectedReq.projectUrl && (
                <a
                  href={selectedReq.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700 }}
                >
                  <ExternalLink size={14} /> Open Deployed Tool URL
                </a>
              )}

              {canApprove && selectedReq.approvalStatus === 'Pending' && !isArchivedFy && (
                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
                  {showDeclineBox ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <textarea
                        rows={2}
                        value={declineReason}
                        onChange={(e) => setDeclineReason(e.target.value)}
                        placeholder="Mandatory reason for declining..."
                        style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #fca5a5', fontSize: '0.82rem' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button type="button" onClick={() => setShowDeclineBox(false)} className="btn-secondary" style={{ fontSize: '0.78rem' }}>
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecline(selectedReq)}
                          style={{ background: '#dc2626', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: '0.78rem', fontWeight: 700 }}
                        >
                          Confirm Decline
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#92400e' }}>
                        Ses Approval Required
                      </span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => setShowDeclineBox(true)}
                          style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 8, padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700 }}
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprove(selectedReq)}
                          style={{ background: '#16a34a', color: '#fff', borderRadius: 8, padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        >
                          <CheckCircle2 size={15} /> Approve for Picking
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedReq.approvalStatus === 'Approved' && selectedReq.status === 'open' && !isArchivedFy && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" onClick={() => handlePick(selectedReq)} className="btn-primary">
                    <Hand size={15} /> Pick This Task
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
};

export default BrowseRequests;

import React, { useState, useMemo } from 'react';
import { CheckCircle2, Hand, X, ExternalLink, Clock, Percent } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const KANBAN_COLUMNS = [
  { key: 'open', title: 'Open / Unassigned' },
  { key: 'picked', title: 'Picked / Planning' },
  { key: 'dev', title: 'Development' },
  { key: 'test', title: 'Testing / UAT' },
  { key: 'done', title: 'Completed' },
];

const PRIORITY_STYLE = {
  Critical: { bg: '#fee2e2', color: '#991b1b' },
  High: { bg: '#ffedd5', color: '#9a3412' },
  Medium: { bg: '#fef3c7', color: '#92400e' },
  Low: { bg: '#e0f2fe', color: '#0369a1' },
};

const BrowseRequests = () => {
  const { requests, canApprove, reviewRequest, pickRequest, updateTeamSplitsBySes, isArchivedFy } = useRole();
  const navigate = useNavigate();
  const { toast, showToast } = useToast();

  const [priorityFilter, setPriorityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showPendingQueue, setShowPendingQueue] = useState(false);

  const [selectedReqId, setSelectedReqId] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [showDeclineBox, setShowDeclineBox] = useState(false);
  const [splitDraft, setSplitDraft] = useState([]);

  const selectedReq = useMemo(
    () => requests.find(r => r.id === selectedReqId) || null,
    [requests, selectedReqId]
  );

  const pendingReqs = useMemo(
    () => requests.filter(r => r.approvalStatus === 'Pending'),
    [requests]
  );

  const approvedReqs = useMemo(() => {
    return requests.filter(r => {
      if (r.approvalStatus !== 'Approved') return false;
      if (priorityFilter !== 'All' && r.priority !== priorityFilter) return false;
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
  }, [requests, priorityFilter, search]);

  const openModal = (req) => {
    setSelectedReqId(req.id);
    setShowDeclineBox(false);
    setDeclineReason('');
    if ((req.teamSplits || []).length > 0) {
      setSplitDraft(
        req.teamSplits.map((m, idx, arr) => ({
          name: m.name,
          email: m.email,
          sharePct:
            m.sharePct !== null && m.sharePct !== undefined
              ? m.sharePct
              : Math.floor(100 / arr.length) + (idx === 0 ? 100 % arr.length : 0),
        }))
      );
    } else {
      setSplitDraft([]);
    }
  };

  const handlePick = (req) => {
    const res = pickRequest(req.id);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`You picked ${req.id}! Opening My Picked Tasks...`, 'success');
    setSelectedReqId(null);
    setTimeout(() => navigate('/my-tasks'), 650);
  };

  const handleApprove = (req) => {
    const res = reviewRequest(req.id, 'Approved');
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`${req.id} approved and moved to Open / Unassigned!`, 'success');
    setSelectedReqId(null);
  };

  const handleDecline = (req) => {
    const res = reviewRequest(req.id, 'Declined', declineReason);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`${req.id} declined with reason.`, 'warning');
    setSelectedReqId(null);
  };

  const splitTotal = splitDraft.reduce((s, m) => s + (Number(m.sharePct) || 0), 0);

  const handleSaveSplit = () => {
    if (!selectedReq) return;
    const res = updateTeamSplitsBySes(selectedReq.id, splitDraft);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`Team % Split saved for ${selectedReq.id}!`, 'success');
    setSelectedReqId(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Bar matching Fullstack Browse Requests */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', margin: '0 0 2px', color: '#00338d', fontWeight: 700 }}>
            Browse Requests
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.86rem' }}>
            Pick approved requests, track development stages, and manage progress.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, or person..."
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              background: '#fff',
              minWidth: 200,
            }}
          />

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: '#fff',
            }}
          >
            <option value="All">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <button
            type="button"
            onClick={() => setShowPendingQueue(prev => !prev)}
            className="btn-secondary"
            style={{
              padding: '7px 12px',
              fontSize: '0.82rem',
              fontWeight: 600,
              borderColor: showPendingQueue ? '#00338d' : pendingReqs.length > 0 ? '#f59e0b' : undefined,
              background: showPendingQueue ? '#eff6ff' : '#fff',
              color: showPendingQueue ? '#00338d' : '#172b4d',
            }}
          >
            <Clock size={14} color="#d97706" /> Awaiting Ses ({pendingReqs.length})
          </button>
        </div>
      </div>

      {/* Pending Ses Approval Strip/Popup Toggle */}
      {showPendingQueue && (
        <div className="card" style={{ padding: 14, background: '#fffbeb', borderColor: '#fde68a' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ color: '#92400e', fontSize: '0.88rem' }}>
              Awaiting Ses Priye Approval ({pendingReqs.length})
            </strong>
            <button type="button" onClick={() => setShowPendingQueue(false)} style={{ fontSize: '0.76rem', fontWeight: 700, color: '#92400e' }}>
              Hide
            </button>
          </div>
          {pendingReqs.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: '#64748b' }}>No requests awaiting approval right now.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
              {pendingReqs.map(req => (
                <div
                  key={req.id}
                  onClick={() => openModal(req)}
                  style={{ background: '#fff', padding: 12, borderRadius: 8, border: '1px solid #fde68a', cursor: 'pointer' }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#92400e' }}>{req.id} · {req.dept}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a', margin: '3px 0' }}>{req.title}</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>By {req.submittedBy} · ~{req.hoursSaved} hrs/yr</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Fullstack Kanban Columns */}
      <div className="kanban-board" style={{ gap: 12 }}>
        {KANBAN_COLUMNS.map(col => {
          const items = approvedReqs.filter(r => r.status === col.key);
          return (
            <div key={col.key} className="kanban-column" style={{ minWidth: 190, width: 'auto', flex: '1 1 0' }}>
              <div className="kanban-column-header">
                <span style={{ fontSize: '0.92rem', color: '#172b4d' }}>{col.title}</span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: '#dfe1e6',
                    color: '#42526e',
                    padding: '2px 8px',
                    borderRadius: 999,
                  }}
                >
                  {items.length}
                </span>
              </div>

              <div className="kanban-cards">
                {items.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#6b778c', fontSize: '0.8rem', padding: '24px 8px' }}>
                    No items
                  </div>
                ) : (
                  items.map(req => {
                    const pr = PRIORITY_STYLE[req.priority] || PRIORITY_STYLE.Medium;

                    return (
                      <div key={req.id} className="kanban-card" style={{ padding: 12 }} onClick={() => openModal(req)}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#00338d' }}>
                            {req.id} · {req.dept}
                          </span>
                          <span style={{ fontSize: '0.67rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: pr.bg, color: pr.color }}>
                            {req.priority}
                          </span>
                        </div>

                        <div className="card-title" style={{ color: '#0f172a', fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>
                          {req.title}
                        </div>

                        <div className="card-meta" style={{ borderTop: '1px solid #f1f5f9', paddingTop: 7, marginTop: 0 }}>
                          <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#098e7e' }}>~{req.hoursSaved} hrs/yr</span>
                          {col.key === 'open' && !isArchivedFy ? (
                            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#00338d' }}>Pick →</span>
                          ) : (
                            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#00338d' }}>{req.progress || 0}%</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Single Clean Detail + Pick + Ses Approve + Ses % Split Modal */}
      {selectedReq && (
        <div
          onClick={() => setSelectedReqId(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 110,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 560,
              maxHeight: '86vh',
              background: '#fff',
              borderRadius: 14,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 56px rgba(15,23,42,0.28)',
            }}
          >
            <div style={{ background: 'linear-gradient(135deg, #00338d, #1e49e2)', color: '#fff', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>{selectedReq.id} · {selectedReq.dept} · {selectedReq.priority} Priority</div>
                <h3 style={{ margin: '3px 0 0', fontSize: '1.08rem', color: '#fff' }}>{selectedReq.title}</h3>
              </div>
              <button type="button" onClick={() => setSelectedReqId(null)} style={{ color: '#fff' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Assigned Lead &amp; Progress</div>
                  <div style={{ fontWeight: 700 }}>{selectedReq.pickedBy || 'Unassigned'} · {selectedReq.progress || 0}%</div>
                </div>
                <div style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Team &amp; Ses % Split</div>
                  <div style={{ fontWeight: 600 }}>
                    {(selectedReq.teamSplits || []).length > 0
                      ? selectedReq.teamSplits.map(m => `${m.name} (${m.sharePct === null ? 'Pending %' : `${m.sharePct}%`})`).join(' · ')
                      : 'Open to Pick'}
                  </div>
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

              {selectedReq.progressNotes && (
                <div style={{ fontSize: '0.79rem', color: '#334155' }}>
                  <strong>Latest Note:</strong> {selectedReq.progressNotes}
                </div>
              )}

              {selectedReq.projectUrl && (
                <a href={selectedReq.projectUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700 }}>
                  <ExternalLink size={14} /> Open Deployed Tool URL
                </a>
              )}

              {(selectedReq.teamSplits || []).length > 0 && (
                <div style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#00338d', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Percent size={14} /> Team Work Share (% Split)
                    </div>
                    {canApprove && !isArchivedFy ? (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: splitTotal === 100 ? '#dcfce7' : '#fee2e2',
                          color: splitTotal === 100 ? '#166534' : '#991b1b',
                        }}
                      >
                        Total: {splitTotal}%
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: selectedReq.splitApprovedBySes ? '#dcfce7' : '#fef3c7',
                          color: selectedReq.splitApprovedBySes ? '#166534' : '#92400e',
                        }}
                      >
                        {selectedReq.splitApprovedBySes ? 'Approved by Ses' : 'Pending Ses'}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px', fontSize: '0.82rem', color: '#0f172a' }}>
                    {(canApprove && !isArchivedFy ? splitDraft : selectedReq.teamSplits).map((m, idx, arr) => (
                      <span key={m.email} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ fontWeight: 600 }}>{m.name}</span>
                        {canApprove && !isArchivedFy ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={m.sharePct}
                              onChange={(e) => {
                                const val = e.target.value === '' ? 0 : Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
                                setSplitDraft(prev => prev.map(item => (item.email === m.email ? { ...item, sharePct: val } : item)));
                              }}
                              style={{ width: 52, padding: '3px 5px', borderRadius: 6, border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 700, fontSize: '0.8rem', background: '#fff' }}
                            />
                            <span style={{ fontWeight: 700, color: '#64748b' }}>%</span>
                          </span>
                        ) : (
                          <span style={{ fontWeight: 700, color: m.sharePct === null ? '#b45309' : '#00338d' }}>
                            ({m.sharePct === null ? 'Pending' : `${m.sharePct}%`})
                          </span>
                        )}
                        {idx < arr.length - 1 && <span style={{ color: '#94a3b8', fontWeight: 700 }}>,</span>}
                      </span>
                    ))}
                  </div>
                </div>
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
                        <button type="button" onClick={() => setShowDeclineBox(false)} className="btn-secondary">Cancel</button>
                        <button type="button" onClick={() => handleDecline(selectedReq)} style={{ background: '#dc2626', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: '0.78rem', fontWeight: 700 }}>
                          Confirm Decline
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#92400e' }}>Ses Approval Required</span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" onClick={() => setShowDeclineBox(true)} style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 8, padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700 }}>
                          Decline
                        </button>
                        <button type="button" onClick={() => handleApprove(selectedReq)} style={{ background: '#16a34a', color: '#fff', borderRadius: 8, padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <CheckCircle2 size={15} /> Approve for Picking
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>

            <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {selectedReq.approvalStatus === 'Approved' && selectedReq.status === 'open' && !isArchivedFy && (
                  <button type="button" onClick={() => handlePick(selectedReq)} className="btn-primary">
                    <Hand size={15} /> Pick This Task
                  </button>
                )}
                {canApprove && (selectedReq.teamSplits || []).length > 0 && !isArchivedFy && (
                  <button
                    type="button"
                    disabled={splitTotal !== 100}
                    onClick={handleSaveSplit}
                    className="btn-primary"
                    style={{ background: splitTotal === 100 ? '#00338d' : '#cbd5e1', cursor: splitTotal === 100 ? 'pointer' : 'not-allowed' }}
                  >
                    Save % Split
                  </button>
                )}
              </div>
              <button type="button" onClick={() => setSelectedReqId(null)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
};

export default BrowseRequests;

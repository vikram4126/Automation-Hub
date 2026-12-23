import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  FolderKanban,
  Users,
  PlusCircle,
  Lightbulb,
  FolderSearch,
  BarChart3,
  ExternalLink,
  Percent,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole, formatFyRange } from '../context/RoleContext';
import ShareIdeaModal from '../components/ShareIdeaModal';
import Toast, { useToast } from '../components/Toast';

const HOURLY_RATE_GBP = 38;

const STATUS_BADGE = {
  open: { label: 'Open to Pick', bg: '#dcfce7', color: '#166534' },
  picked: { label: 'Picked', bg: '#e0f2fe', color: '#0369a1' },
  dev: { label: 'In Dev', bg: '#dbeafe', color: '#1e40af' },
  test: { label: 'Testing', bg: '#ede9fe', color: '#5b21b6' },
  done: { label: 'Completed', bg: '#d1fae5', color: '#065f46' },
  declined: { label: 'Declined', bg: '#fee2e2', color: '#991b1b' },
};

const Dashboard = () => {
  const {
    ROLES,
    users,
    currentUser,
    currentRole,
    canApprove,
    requests,
    ideas,
    selectedFy,
    isArchivedFy,
    reviewRequest,
    reviewIdea,
    pickRequest,
    updateTeamSplitsBySes,
  } = useRole();

  const navigate = useNavigate();
  const { toast, showToast } = useToast();
  const [ideaModalOpen, setIdeaModalOpen] = useState(false);

  // Ses Controls state
  const [trackerFilter, setTrackerFilter] = useState('all'); // all | split_pending | running | open | done
  const [splitDrafts, setSplitDrafts] = useState({}); // { [reqId]: [{ name, email, sharePct }] }
  const [editingSplitId, setEditingSplitId] = useState(null);
  const [declineItem, setDeclineItem] = useState(null); // { type: 'request' | 'idea', id, title }
  const [declineReason, setDeclineReason] = useState('');

  const metrics = useMemo(() => {
    const approvedReqs = requests.filter(r => r.approvalStatus === 'Approved');
    const pendingReqs = requests.filter(r => r.approvalStatus === 'Pending');
    const pendingIdeas = ideas.filter(i => i.status === 'Pending Approval');
    const openToPick = approvedReqs.filter(r => r.status === 'open');
    const running = approvedReqs.filter(r => ['picked', 'dev', 'test'].includes(r.status));
    const completed = approvedReqs.filter(r => r.status === 'done');
    const needsSplit = approvedReqs.filter(
      r => (r.teamSplits || []).length > 1 && (!r.splitApprovedBySes || r.teamSplits.some(m => m.sharePct === null))
    );
    const completedHours = completed.reduce((s, r) => s + (r.hoursSaved || 0), 0);
    const mySubmittedReqs = requests.filter(r => r.submittedByEmail === currentUser?.email);
    const myAssigned = requests.filter(r => {
      const lead = r.pickedByEmail === currentUser?.email;
      const member = (r.teamSplits || []).some(m => m.email === currentUser?.email);
      return (lead || member) && r.status !== 'declined';
    });

    return {
      approvedReqs,
      pendingReqs,
      pendingIdeas,
      openToPick,
      running,
      completed,
      needsSplit,
      completedHours,
      valueGbp: completedHours * HOURLY_RATE_GBP,
      mySubmittedReqs,
      myAssigned,
    };
  }, [requests, ideas, currentUser]);

  // Developer summary grid for Ses Priye
  const developerWorkload = useMemo(() => {
    return users
      .filter(u => u.role === ROLES.DEVELOPER)
      .map(dev => {
        const activeCount = requests.filter(r => {
          const onTeam = r.pickedByEmail === dev.email || (r.teamSplits || []).some(m => m.email === dev.email);
          return onTeam && ['picked', 'dev', 'test'].includes(r.status);
        }).length;
        const doneCount = requests.filter(r => {
          const onTeam = r.pickedByEmail === dev.email || (r.teamSplits || []).some(m => m.email === dev.email);
          return onTeam && r.status === 'done';
        }).length;
        return { ...dev, activeCount, doneCount };
      });
  }, [users, requests, ROLES.DEVELOPER]);

  const sesFilteredProjects = useMemo(() => {
    return requests.filter(r => {
      if (trackerFilter === 'split_pending') {
        return (r.teamSplits || []).length > 1 && (!r.splitApprovedBySes || r.teamSplits.some(m => m.sharePct === null));
      }
      if (trackerFilter === 'running') return ['picked', 'dev', 'test'].includes(r.status);
      if (trackerFilter === 'open') return r.approvalStatus === 'Approved' && r.status === 'open';
      if (trackerFilter === 'done') return r.status === 'done';
      return r.approvalStatus !== 'Pending';
    });
  }, [requests, trackerFilter]);

  const openSplitEditor = (req) => {
    const initial = (req.teamSplits || []).map((m, idx, arr) => ({
      name: m.name,
      email: m.email,
      sharePct: m.sharePct !== null && m.sharePct !== undefined
        ? m.sharePct
        : Math.floor(100 / arr.length) + (idx === 0 ? 100 % arr.length : 0),
    }));
    setSplitDrafts(prev => ({ ...prev, [req.id]: initial }));
    setEditingSplitId(req.id);
  };

  const handleSplitChange = (reqId, email, val) => {
    const num = val === '' ? 0 : Math.max(0, Math.min(100, parseInt(val, 10) || 0));
    setSplitDrafts(prev => ({
      ...prev,
      [reqId]: (prev[reqId] || []).map(m => (m.email === email ? { ...m, sharePct: num } : m)),
    }));
  };

  const saveSplit = (reqId) => {
    const draft = splitDrafts[reqId] || [];
    const res = updateTeamSplitsBySes(reqId, draft);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setEditingSplitId(null);
    showToast(`Team % split saved for ${reqId} and teammates notified!`, 'success');
  };

  const submitDecline = () => {
    if (!declineItem) return;
    const res = declineItem.type === 'request'
      ? reviewRequest(declineItem.id, 'Declined', declineReason)
      : reviewIdea(declineItem.id, 'Declined', declineReason);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`${declineItem.type === 'request' ? declineItem.id : 'Idea'} declined with reason.`, 'warning');
    setDeclineItem(null);
    setDeclineReason('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', margin: '0 0 4px', color: '#00338d' }}>
            {canApprove
              ? 'Automation Lead Control Center'
              : currentRole === ROLES.LEADERSHIP
              ? 'Executive Automation Overview'
              : 'Automation Hub Workspace'}
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.88rem' }}>
            Signed in via Microsoft 365 as <strong>{currentUser?.name}</strong> ({currentUser?.designation}) · {selectedFy} ({formatFyRange(selectedFy)})
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={isArchivedFy}
            onClick={() => setIdeaModalOpen(true)}
            className="btn-secondary"
            style={{ opacity: isArchivedFy ? 0.55 : 1 }}
          >
            <Lightbulb size={16} /> Share Idea
          </button>
          <button
            type="button"
            onClick={() => navigate('/submit')}
            className="btn-primary"
          >
            <PlusCircle size={16} /> Submit Request
          </button>
        </div>
      </div>

      {/* ================= SES PRIYE (APPROVER) VIEW ================= */}
      {canApprove && (
        <>
          {/* 4 KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Pending Approvals</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#b45309', margin: '4px 0' }}>
                {metrics.pendingReqs.length + metrics.pendingIdeas.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {metrics.pendingReqs.length} Requests · {metrics.pendingIdeas.length} Ideas
              </div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Running Projects</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#00338d', margin: '4px 0' }}>
                {metrics.running.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {metrics.openToPick.length} Open to Pick
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderColor: metrics.needsSplit.length > 0 ? '#f59e0b' : undefined }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Pending Team % Split</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: metrics.needsSplit.length > 0 ? '#b45309' : '#16a34a', margin: '4px 0' }}>
                {metrics.needsSplit.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Only Ses Priye assigns % share
              </div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Completed &amp; Hours Saved</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#098e7e', margin: '4px 0' }}>
                {metrics.completed.length} · ~{metrics.completedHours.toLocaleString()}h
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Est. Value £{metrics.valueGbp.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Pending Requests & Ideas Approval Queue */}
          {(metrics.pendingReqs.length > 0 || metrics.pendingIdeas.length > 0) && (
            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={18} /> Pending Approvals Queue
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 12 }}>
                {metrics.pendingReqs.map(req => (
                  <div key={req.id} style={{ padding: 14, borderRadius: 10, border: '1px solid #fde68a', background: '#fffbeb' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: '#92400e', marginBottom: 4 }}>
                      <span>REQUEST · {req.id}</span>
                      <span>~{req.hoursSaved} hrs/yr</span>
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{req.title}</div>
                    <div style={{ fontSize: '0.79rem', color: '#475569', marginBottom: 8 }}>{req.desc}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: 10 }}>
                      By {req.submittedBy} ({req.dept}) · {req.frequency}
                    </div>
                    {!isArchivedFy && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => {
                            const res = reviewRequest(req.id, 'Approved');
                            if (res.ok) showToast(`${req.id} approved and opened for picking!`, 'success');
                          }}
                          style={{ flex: 1, background: '#16a34a', color: '#fff', borderRadius: 7, padding: '7px 10px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                        >
                          <CheckCircle2 size={14} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeclineItem({ type: 'request', id: req.id, title: req.title });
                            setDeclineReason('');
                          }}
                          style={{ flex: 1, background: '#fee2e2', color: '#991b1b', borderRadius: 7, padding: '7px 10px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                        >
                          <XCircle size={14} /> Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {metrics.pendingIdeas.map(idea => (
                  <div key={`idea-${idea.id}`} style={{ padding: 14, borderRadius: 10, border: '1px solid #bfdbfe', background: '#eff6ff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: '#1e40af', marginBottom: 4 }}>
                      <span>IDEA · {idea.tag}</span>
                      <span>{idea.votes} votes</span>
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{idea.title}</div>
                    <div style={{ fontSize: '0.79rem', color: '#475569', marginBottom: 8 }}>{idea.desc}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: 10 }}>
                      Submitted by {idea.author}
                    </div>
                    {!isArchivedFy && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => {
                            const res = reviewIdea(idea.id, 'Approved');
                            if (res.ok) showToast(`Idea "${idea.title}" approved!`, 'success');
                          }}
                          style={{ flex: 1, background: '#16a34a', color: '#fff', borderRadius: 7, padding: '7px 10px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                        >
                          <CheckCircle2 size={14} /> Accept Idea
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeclineItem({ type: 'idea', id: idea.id, title: idea.title });
                            setDeclineReason('');
                          }}
                          style={{ flex: 1, background: '#fee2e2', color: '#991b1b', borderRadius: 7, padding: '7px 10px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                        >
                          <XCircle size={14} /> Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Easy All-Project Status & Team % Split Control */}
          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: '0 0 2px', fontSize: '1.08rem', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FolderKanban size={18} /> All Projects Tracker &amp; Team % Split Control
                </h2>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Track every active project status in one view and set fair team % shares (must equal 100%).
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  { key: 'all', label: `All (${requests.filter(r => r.approvalStatus !== 'Pending').length})` },
                  { key: 'split_pending', label: `Needs % Split (${metrics.needsSplit.length})` },
                  { key: 'running', label: `Running (${metrics.running.length})` },
                  { key: 'open', label: `Open (${metrics.openToPick.length})` },
                  { key: 'done', label: `Completed (${metrics.completed.length})` },
                ].map(f => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setTrackerFilter(f.key)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      fontSize: '0.77rem',
                      fontWeight: 700,
                      background: trackerFilter === f.key ? '#00338d' : '#fff',
                      color: trackerFilter === f.key ? '#fff' : '#475569',
                      border: '1px solid #cbd5e1',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {sesFilteredProjects.map(req => {
                const st = STATUS_BADGE[req.status] || STATUS_BADGE.open;
                const isEditing = editingSplitId === req.id;
                const draft = splitDrafts[req.id] || [];
                const draftSum = draft.reduce((s, m) => s + (Number(m.sharePct) || 0), 0);
                const needsAttention = (req.teamSplits || []).length > 1 && (!req.splitApprovedBySes || req.teamSplits.some(m => m.sharePct === null));

                return (
                  <div
                    key={req.id}
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      border: needsAttention ? '1px solid #f59e0b' : '1px solid #e2e8f0',
                      background: needsAttention ? '#fffdf7' : '#fff',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 800, color: '#00338d', fontSize: '0.82rem' }}>{req.id}</span>
                          <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.96rem' }}>{req.title}</span>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: st.bg, color: st.color }}>
                            {st.label} · {req.progress || 0}%
                          </span>
                          {needsAttention && (
                            <span style={{ fontSize: '0.71rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e' }}>
                              Ses % Split Required
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 4 }}>
                          {req.dept} · By {req.submittedBy} · Lead: <strong>{req.pickedBy || 'Unassigned'}</strong> · Impact: ~{req.hoursSaved} hrs/yr
                        </div>
                        {req.progressNotes && (
                          <div style={{ fontSize: '0.77rem', color: '#334155', marginTop: 4 }}>
                            Note: &ldquo;{req.progressNotes}&rdquo;
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {req.projectUrl && (
                          <a
                            href={req.projectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: '0.77rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <ExternalLink size={13} /> URL
                          </a>
                        )}
                        {(req.teamSplits || []).length > 0 && !isArchivedFy && !isEditing && (
                          <button
                            type="button"
                            onClick={() => openSplitEditor(req)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: 7,
                              background: needsAttention ? '#00338d' : '#f1f5f9',
                              color: needsAttention ? '#fff' : '#0f172a',
                              fontSize: '0.77rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                            }}
                          >
                            <Percent size={13} /> Assign % Split
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div style={{ height: 6, borderRadius: 999, background: '#e2e8f0', marginTop: 10, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${req.progress || 0}%`, background: req.status === 'done' ? '#16a34a' : '#00338d' }} />
                    </div>

                    {/* Team & % Split Display or Inline Ses Editor */}
                    {(req.teamSplits || []).length > 0 && (
                      <div style={{ marginTop: 10 }}>
                        {!isEditing ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>Team Share:</span>
                            {req.teamSplits.map(m => (
                              <span
                                key={m.email}
                                style={{
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  padding: '3px 9px',
                                  borderRadius: 999,
                                  background: m.sharePct === null ? '#fef3c7' : '#eff6ff',
                                  color: m.sharePct === null ? '#92400e' : '#1e40af',
                                }}
                              >
                                {m.name}: {m.sharePct === null ? 'Pending Ses %' : `${m.sharePct}%`}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #cbd5e1', marginTop: 6 }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#00338d', marginBottom: 8 }}>
                              Set Fair Team % Work Share for {req.id} (Total must be 100%)
                            </div>
                            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                              {draft.map(m => (
                                <label key={m.email} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600 }}>
                                  <span>{m.name}</span>
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={m.sharePct}
                                    onChange={(e) => handleSplitChange(req.id, m.email, e.target.value)}
                                    style={{ width: 64, padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 700 }}
                                  />
                                  <span>%</span>
                                </label>
                              ))}

                              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: draftSum === 100 ? '#16a34a' : '#dc2626' }}>
                                  Total: {draftSum}%
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setEditingSplitId(null)}
                                  className="btn-secondary"
                                  style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={draftSum !== 100}
                                  onClick={() => saveSplit(req.id)}
                                  style={{
                                    padding: '6px 12px',
                                    borderRadius: 7,
                                    background: draftSum === 100 ? '#00338d' : '#cbd5e1',
                                    color: '#fff',
                                    fontSize: '0.76rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  Save % Split
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* All Developers Snapshot (5 per row grid) */}
          <div className="card" style={{ padding: 18 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} /> Team Tracking ({developerWorkload.length} Developers)
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
              {developerWorkload.map(dev => (
                <div key={dev.email} style={{ padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0f172a' }}>{dev.name}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: 8 }}>{dev.department}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 700 }}>
                    <span style={{ color: '#00338d' }}>{dev.activeCount} Active</span>
                    <span style={{ color: '#16a34a' }}>{dev.doneCount} Done</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ================= SOL & KUMARAN (LEADERSHIP) VIEW ================= */}
      {!canApprove && currentRole === ROLES.LEADERSHIP && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Hours Saved ({selectedFy})</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#00338d', margin: '4px 0' }}>
                {metrics.completedHours.toLocaleString()} hrs
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Delivered across {metrics.completed.length} automations</div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Estimated Value</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#098e7e', margin: '4px 0' }}>
                £{metrics.valueGbp.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Calculated at £{HOURLY_RATE_GBP}/hr</div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Running / Open Pipeline</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1e40af', margin: '4px 0' }}>
                {metrics.running.length} / {metrics.openToPick.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>In Dev/Testing vs Ready to Pick</div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Approved Ideas</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
                {ideas.filter(i => i.status === 'Approved').length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>From {ideas.length} submitted ideas</div>
            </div>
          </div>

          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: '0 0 2px', fontSize: '1.08rem', color: '#00338d' }}>
                  Automation Portfolio Snapshot (Sol &amp; Kumaran View)
                </h2>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Live status of all approved, in-progress, and delivered automations with Ses-approved team % shares.
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/reports')}
                className="btn-primary"
                style={{ fontSize: '0.8rem' }}
              >
                <BarChart3 size={15} /> Open Full Executive Reports
              </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.81rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '10px 12px' }}>ID</th>
                    <th style={{ padding: '10px 12px' }}>Project</th>
                    <th style={{ padding: '10px 12px' }}>Dept</th>
                    <th style={{ padding: '10px 12px' }}>Status</th>
                    <th style={{ padding: '10px 12px' }}>Team &amp; Ses % Split</th>
                    <th style={{ padding: '10px 12px' }}>Hrs Saved</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.approvedReqs.map(req => {
                    const st = STATUS_BADGE[req.status] || STATUS_BADGE.open;
                    return (
                      <tr key={req.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: '#00338d' }}>{req.id}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 600 }}>{req.title}</td>
                        <td style={{ padding: '10px 12px' }}>{req.dept}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{ fontSize: '0.71rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: st.bg, color: st.color }}>
                            {st.label} ({req.progress || 0}%)
                          </span>
                        </td>
                        <td style={{ padding: '10px 12px', color: '#475569' }}>
                          {(req.teamSplits || []).length > 0
                            ? req.teamSplits.map(m => `${m.name}${m.sharePct === null ? ' (Pending %)' : ` (${m.sharePct}%)`}`).join(' · ')
                            : 'Open to Pick'}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: '#098e7e' }}>~{req.hoursSaved}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ================= EMPLOYEE / DEVELOPER VIEW ================= */}
      {!canApprove && currentRole !== ROLES.LEADERSHIP && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div
              onClick={() => navigate('/my-tasks')}
              className="card"
              style={{ padding: 16, cursor: 'pointer' }}
            >
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Assigned Tasks</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#00338d', margin: '4px 0' }}>
                {metrics.myAssigned.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Active &amp; collaborated tasks</div>
            </div>

            <div
              onClick={() => navigate('/browse')}
              className="card"
              style={{ padding: 16, cursor: 'pointer' }}
            >
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Ready to Pick</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#16a34a', margin: '4px 0' }}>
                {metrics.openToPick.length} / {requests.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Approved requests open to claim</div>
            </div>

            <div
              onClick={() => navigate('/my-requests')}
              className="card"
              style={{ padding: 16, cursor: 'pointer' }}
            >
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>My Submitted Requests</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#1e40af', margin: '4px 0' }}>
                {metrics.mySubmittedReqs.length}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>View approval &amp; live progress</div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>Team Time Saved ({selectedFy})</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#098e7e', margin: '4px 0' }}>
                {metrics.completedHours.toLocaleString()} hrs
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Across {metrics.completed.length} completed tools</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 16 }}>
            {/* Open to Pick Queue */}
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1.02rem', color: '#00338d', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FolderSearch size={17} /> Ready to Pick
                </h2>
                <button type="button" onClick={() => navigate('/browse')} style={{ fontSize: '0.78rem', fontWeight: 700, color: '#00338d' }}>
                  View All →
                </button>
              </div>
              {metrics.openToPick.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: '#64748b' }}>No open approved requests right now.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {metrics.openToPick.slice(0, 4).map(req => (
                    <div key={req.id} style={{ padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>{req.id} · {req.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{req.dept} · ~{req.hoursSaved} hrs/yr</div>
                      </div>
                      {!isArchivedFy && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = pickRequest(req.id);
                            if (res.ok) showToast(`Picked ${req.id}!`, 'success');
                          }}
                          className="btn-primary"
                          style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                        >
                          Pick
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* My Picked Tasks */}
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1.02rem', color: '#00338d' }}>
                  My Picked &amp; Collaborated Tasks
                </h2>
                <button type="button" onClick={() => navigate('/my-tasks')} style={{ fontSize: '0.78rem', fontWeight: 700, color: '#00338d' }}>
                  Update Tasks →
                </button>
              </div>
              {metrics.myAssigned.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: '#64748b' }}>You haven&apos;t picked any tasks in this FY yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {metrics.myAssigned.map(req => (
                    <div
                      key={req.id}
                      onClick={() => navigate('/my-tasks')}
                      style={{ padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.85rem' }}>
                        <span>{req.id} · {req.title}</span>
                        <span style={{ color: '#00338d' }}>{req.progress || 0}%</span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 4 }}>
                        {(req.teamSplits || []).map(m => `${m.name}: ${m.sharePct === null ? 'Pending Ses %' : `${m.sharePct}%`}`).join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Decline Reason Modal */}
      {declineItem && (
        <div
          onClick={() => setDeclineItem(null)}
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
            style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 12, padding: 20 }}
          >
            <h3 style={{ margin: '0 0 8px', color: '#991b1b', fontSize: '1rem' }}>
              Decline {declineItem.type === 'request' ? declineItem.id : 'Idea'}: {declineItem.title}
            </h3>
            <textarea
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason is required and emailed back to requester..."
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button type="button" onClick={() => setDeclineItem(null)} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
                Cancel
              </button>
              <button
                type="button"
                onClick={submitDecline}
                style={{ background: '#dc2626', color: '#fff', borderRadius: 8, padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700 }}
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}

      <ShareIdeaModal
        isOpen={ideaModalOpen}
        onClose={() => setIdeaModalOpen(false)}
        onCreated={() => showToast('Idea submitted to Ses Priye for approval!', 'success')}
      />
      <Toast toast={toast} />
    </div>
  );
};

export default Dashboard;

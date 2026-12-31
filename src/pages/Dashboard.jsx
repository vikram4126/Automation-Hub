import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  PlusCircle,
  Lightbulb,
  BarChart3,
  ExternalLink,
  Percent,
  ArrowRight,
  X,
  Hand,
  TrendingUp,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole, formatFyRange } from '../context/RoleContext';
import ShareIdeaModal from '../components/ShareIdeaModal';
import IdeaLikesModal from '../components/IdeaLikesModal';
import Toast, { useToast } from '../components/Toast';

const HOURLY_RATE_GBP = 38;
const FY_MONTHS = [
  { idx: 9, label: 'Oct' },
  { idx: 10, label: 'Nov' },
  { idx: 11, label: 'Dec' },
  { idx: 0, label: 'Jan' },
  { idx: 1, label: 'Feb' },
  { idx: 2, label: 'Mar' },
  { idx: 3, label: 'Apr' },
  { idx: 4, label: 'May' },
  { idx: 5, label: 'Jun' },
  { idx: 6, label: 'Jul' },
  { idx: 7, label: 'Aug' },
  { idx: 8, label: 'Sep' },
];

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
    canViewReports,
    requests,
    ideas,
    selectedFy,
    isArchivedFy,
    reviewRequest,
    reviewIdea,
    pickRequest,
    toggleIdeaVote,
    updateTeamSplitsBySes,
  } = useRole();

  const navigate = useNavigate();
  const { toast, showToast } = useToast();

  const isLeaderOrSes = canApprove || currentRole === ROLES.LEADERSHIP;

  // Popups
  const [ideaModalOpen, setIdeaModalOpen] = useState(false);
  const [likesIdea, setLikesIdea] = useState(null);
  const [approvalsModalOpen, setApprovalsModalOpen] = useState(false);
  const [selectedReqId, setSelectedReqId] = useState(null);

  // Panel Filters & Tabs
  const [leftFilter, setLeftFilter] = useState('all'); // all | split | running | open | done | mine
  const [leaderRightTab, setLeaderRightTab] = useState('trend'); // trend | team | ideas
  const [userRightTab, setUserRightTab] = useState('ideas'); // ideas | submissions

  // Decline & Ses % Split state inside Modal
  const [declineItem, setDeclineItem] = useState(null); // { type: 'request' | 'idea', id, title }
  const [declineReason, setDeclineReason] = useState('');
  const [splitDraft, setSplitDraft] = useState([]);

  const selectedReq = useMemo(
    () => requests.find(r => r.id === selectedReqId) || null,
    [requests, selectedReqId]
  );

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

    // Current user's personal saved hours share (Ses-approved team % split, or delivered requested hours if non-dev submitter)
    let myBuiltHours = 0;
    let myRequestedDeliveredHours = 0;
    completed.forEach(r => {
      const splits = r.teamSplits || [];
      const myMember = splits.find(m => m.email === currentUser?.email);
      if (myMember) {
        if (myMember.sharePct !== null && myMember.sharePct !== undefined && r.splitApprovedBySes) {
          myBuiltHours += Math.round(((r.hoursSaved || 0) * myMember.sharePct) / 100);
        }
      } else if (r.pickedByEmail === currentUser?.email && splits.length <= 1) {
        myBuiltHours += r.hoursSaved || 0;
      }
      if (r.submittedByEmail === currentUser?.email) {
        myRequestedDeliveredHours += r.hoursSaved || 0;
      }
    });

    const myRoleHours = myBuiltHours > 0 ? myBuiltHours : myRequestedDeliveredHours;
    const myHoursLabel =
      myBuiltHours > 0
        ? 'Your build share (Ses % split)'
        : myRequestedDeliveredHours > 0
        ? 'From your delivered requests'
        : 'Build or submit ideas to earn share';

    const mySubmittedReqs = requests.filter(r => r.submittedByEmail === currentUser?.email);
    const myAssigned = requests.filter(r => {
      const lead = r.pickedByEmail === currentUser?.email;
      const member = (r.teamSplits || []).some(m => m.email === currentUser?.email);
      return (lead || member) && r.status !== 'declined';
    });
    const deptCount = new Set(approvedReqs.map(r => r.dept)).size;

    const monthlyMap = Object.fromEntries(FY_MONTHS.map(m => [m.idx, 0]));
    completed.forEach(r => {
      const dt = new Date(r.lastUpdatedAt || r.submittedAt);
      const mIdx = Number.isNaN(dt.getTime()) ? 0 : dt.getMonth();
      monthlyMap[mIdx] = (monthlyMap[mIdx] || 0) + (r.hoursSaved || 0);
    });
    const monthlySeries = FY_MONTHS.map(m => ({ label: m.label, hours: monthlyMap[m.idx] || 0 }));
    const maxMonthHours = Math.max(...monthlySeries.map(m => m.hours), 10);

    return {
      approvedReqs,
      pendingReqs,
      pendingIdeas,
      openToPick,
      running,
      completed,
      needsSplit,
      completedHours,
      myRoleHours,
      myHoursLabel,
      valueGbp: completedHours * HOURLY_RATE_GBP,
      deptCount,
      mySubmittedReqs,
      myAssigned,
      monthlySeries,
      maxMonthHours,
    };
  }, [requests, ideas, currentUser]);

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

  const leftListItems = useMemo(() => {
    if (!isLeaderOrSes) {
      return leftFilter === 'mine' ? metrics.myAssigned : metrics.openToPick;
    }
    return requests.filter(r => {
      if (leftFilter === 'split') {
        return (r.teamSplits || []).length > 1 && (!r.splitApprovedBySes || r.teamSplits.some(m => m.sharePct === null));
      }
      if (leftFilter === 'running') return ['picked', 'dev', 'test'].includes(r.status);
      if (leftFilter === 'open') return r.approvalStatus === 'Approved' && r.status === 'open';
      if (leftFilter === 'done') return r.status === 'done';
      return r.approvalStatus === 'Approved';
    });
  }, [isLeaderOrSes, leftFilter, metrics, requests]);

  const openProjectModal = (req) => {
    setSelectedReqId(req.id);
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

  const handleDeclineConfirm = () => {
    if (!declineItem) return;
    const res =
      declineItem.type === 'request'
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

  const pendingTotal = metrics.pendingReqs.length + metrics.pendingIdeas.length;

  return (
    /* Zero-scroll desktop layout fitting cleanly inside viewport */
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: 'calc(100vh - 128px)', minHeight: 540 }}>
      {/* Top Action Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', margin: 0, color: '#00338d', fontWeight: 700 }}>
            {canApprove
              ? 'Approver & Executive Dashboard'
              : currentRole === ROLES.LEADERSHIP
              ? 'Executive Overview (Sol & Kumaran)'
              : 'Automation Hub Workspace'}
          </h1>
          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
            {currentUser?.name} ({currentRole}) · {selectedFy} ({formatFyRange(selectedFy)})
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            disabled={isArchivedFy}
            onClick={() => setIdeaModalOpen(true)}
            className="btn-secondary"
            style={{ opacity: isArchivedFy ? 0.55 : 1, padding: '8px 14px', fontSize: '0.84rem' }}
          >
            <Lightbulb size={15} color="#7213ea" /> Share Idea
          </button>

          {/* Navigates directly to Submit Request page (/submit) */}
          <button
            type="button"
            onClick={() => navigate('/submit')}
            className="btn-primary"
            style={{ padding: '8px 15px', fontSize: '0.84rem' }}
          >
            <PlusCircle size={15} /> Submit Request
          </button>

          {canViewReports && (
            <button
              type="button"
              onClick={() => navigate('/reports')}
              style={{
                background: '#0c233c',
                color: '#fff',
                padding: '8px 15px',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: '0.84rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <BarChart3 size={15} /> Executive Reports
            </button>
          )}
        </div>
      </div>

      {/* 4 KPMG KPI Cards Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 16,
          flexShrink: 0,
        }}
      >
        {isLeaderOrSes ? (
          <>
            <div className="card kpi-card" style={{ padding: '16px 20px' }}>
              <div className="kpi-title" style={{ marginBottom: 4 }}>Total Hours Saved (YTD)</div>
              <div className="kpi-value" style={{ fontSize: '1.85rem' }}>
                {metrics.completedHours.toLocaleString()}
              </div>
              <div className="kpi-trend up" style={{ fontSize: '0.8rem', justifyContent: 'space-between' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <TrendingUp size={13} /> {metrics.completed.length} Completed Builds
                </span>
                <button
                  type="button"
                  onClick={() => setLeftFilter('done')}
                  style={{ color: '#00338d', fontWeight: 700, fontSize: '0.78rem' }}
                >
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            <div className="card kpi-card" style={{ padding: '16px 20px' }}>
              <div className="kpi-title" style={{ marginBottom: 4 }}>Est. Financial Value</div>
              <div className="kpi-value" style={{ fontSize: '1.85rem', color: '#00c0ae' }}>
                £{metrics.valueGbp >= 1000 ? `${(metrics.valueGbp / 1000).toFixed(1)}K` : metrics.valueGbp}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                Calculated at £{HOURLY_RATE_GBP}/hr average
              </div>
            </div>

            <div className="card kpi-card" style={{ padding: '16px 20px' }}>
              <div className="kpi-title" style={{ marginBottom: 4 }}>Active Projects</div>
              <div className="kpi-value" style={{ fontSize: '1.85rem' }}>
                {metrics.running.length}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <span style={{ color: '#1e49e2' }}>Across {metrics.deptCount} Depts</span>
                <button
                  type="button"
                  onClick={() => navigate('/browse')}
                  style={{ color: '#0c233c', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                >
                  View All <ArrowRight size={13} />
                </button>
              </div>
            </div>

            <div
              onClick={() => {
                if (canApprove) setApprovalsModalOpen(true);
                else navigate('/reports');
              }}
              className="card kpi-card"
              style={{
                padding: '16px 20px',
                cursor: 'pointer',
                borderColor: canApprove && pendingTotal > 0 ? '#f59e0b' : undefined,
              }}
            >
              <div className="kpi-title" style={{ marginBottom: 4 }}>
                {canApprove ? 'Pending Approvals' : 'Needs Ses % Split'}
              </div>
              <div className="kpi-value" style={{ fontSize: '1.85rem', color: '#d97706' }}>
                {canApprove ? pendingTotal : metrics.needsSplit.length}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <span style={{ color: '#1e49e2' }}>
                  {canApprove
                    ? `${metrics.pendingReqs.length} Req · ${metrics.pendingIdeas.length} Ideas`
                    : `${metrics.openToPick.length} Open to Pick`}
                </span>
                <span style={{ color: '#00338d', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  {canApprove ? 'Review' : 'Reports'} <ArrowRight size={13} />
                </span>
              </div>
            </div>
          </>
        ) : (
          <>
            <div onClick={() => navigate('/browse')} className="card kpi-card" style={{ padding: '16px 20px', cursor: 'pointer' }}>
              <div className="kpi-title" style={{ marginBottom: 4 }}>Ready to Pick</div>
              <div className="kpi-value" style={{ fontSize: '1.85rem', color: '#16a34a' }}>
                {metrics.openToPick.length} / {requests.length}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#1e49e2' }}>
                <span>Approved Queue</span>
                <span style={{ fontWeight: 700, color: '#00338d' }}>Browse →</span>
              </div>
            </div>

            <div onClick={() => navigate('/my-tasks')} className="card kpi-card" style={{ padding: '16px 20px', cursor: 'pointer' }}>
              <div className="kpi-title" style={{ marginBottom: 4 }}>My Active Tasks</div>
              <div className="kpi-value" style={{ fontSize: '1.85rem' }}>{metrics.myAssigned.length}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#1e49e2' }}>
                <span>Picked &amp; Collaborating</span>
                <span style={{ fontWeight: 700, color: '#00338d' }}>Update →</span>
              </div>
            </div>

            <div onClick={() => navigate('/my-requests')} className="card kpi-card" style={{ padding: '16px 20px', cursor: 'pointer' }}>
              <div className="kpi-title" style={{ marginBottom: 4 }}>My Submissions</div>
              <div className="kpi-value" style={{ fontSize: '1.85rem' }}>{metrics.mySubmittedReqs.length}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#1e49e2' }}>
                <span>Live Approval Status</span>
                <span style={{ fontWeight: 700, color: '#00338d' }}>Track →</span>
              </div>
            </div>

            {/* 4th Card: Current User Share / Team Total Hours Saved */}
            <div className="card kpi-card" style={{ padding: '16px 20px' }}>
              <div className="kpi-title" style={{ marginBottom: 4 }}>Your Hours / Team Total</div>
              <div className="kpi-value" style={{ fontSize: '1.85rem', color: '#00c0ae' }}>
                {metrics.myRoleHours.toLocaleString()} / {metrics.completedHours.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                {metrics.myHoursLabel}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Zero-Scroll 2-Column Workspace Below KPIs */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: 18,
        }}
      >
        {/* LEFT PANEL */}
        <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#172b4d' }}>
              {isLeaderOrSes ? 'Projects Tracker & Ses % Split' : 'Available & My Active Projects'}
            </div>

            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(isLeaderOrSes
                ? [
                    { key: 'all', label: `All (${metrics.approvedReqs.length})` },
                    ...(canApprove ? [{ key: 'split', label: `Needs % (${metrics.needsSplit.length})` }] : []),
                    { key: 'running', label: `Running (${metrics.running.length})` },
                    { key: 'open', label: `Open (${metrics.openToPick.length})` },
                    { key: 'done', label: `Done (${metrics.completed.length})` },
                  ]
                : [
                    { key: 'open', label: `Open to Pick (${metrics.openToPick.length})` },
                    { key: 'mine', label: `My Tasks (${metrics.myAssigned.length})` },
                  ]
              ).map(pill => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setLeftFilter(pill.key)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 7,
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    background: leftFilter === pill.key ? '#00338d' : '#f1f5f9',
                    color: leftFilter === pill.key ? '#fff' : '#475569',
                  }}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
            {leftListItems.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: '0.84rem' }}>
                No projects match this filter.
              </div>
            ) : (
              leftListItems.map(req => {
                const st = STATUS_BADGE[req.status] || STATUS_BADGE.open;
                const needsSplit = (req.teamSplits || []).length > 1 && (!req.splitApprovedBySes || req.teamSplits.some(m => m.sharePct === null));

                return (
                  <div
                    key={req.id}
                    onClick={() => openProjectModal(req)}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: needsSplit && canApprove ? '1px solid #f59e0b' : '1px solid #dfe1e6',
                      background: '#fff',
                      cursor: 'pointer',
                      transition: 'box-shadow 0.15s',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 4px 10px rgba(15,23,42,0.08)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>
                        <span style={{ color: '#00338d', marginRight: 6 }}>{req.id}</span>
                        {req.title}
                      </div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: st.bg, color: st.color, flexShrink: 0 }}>
                        {st.label} · {req.progress || 0}%
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#64748b', marginTop: 6 }}>
                      <span>
                        {req.dept} · Lead: <strong style={{ color: '#334155' }}>{req.pickedBy || 'Unassigned'}</strong>
                      </span>
                      <span style={{ fontWeight: 700, color: '#098e7e' }}>~{req.hoursSaved} hrs/yr</span>
                    </div>

                    {(req.teamSplits || []).length > 1 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
                        <span style={{ fontSize: '0.73rem', color: '#475569' }}>
                          Team: <strong>{req.teamSplits.map(m => m.name).join(', ')}</strong>
                        </span>
                        {(!req.splitApprovedBySes || req.teamSplits.some(m => m.sharePct === null)) && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 999,
                              background: '#fef3c7',
                              color: '#92400e',
                            }}
                          >
                            % Split Pending
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div style={{ paddingTop: 10, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
            <span style={{ color: '#64748b' }}>
              {isLeaderOrSes
                ? 'Click any item to inspect details, pick, or manage Ses % Split'
                : 'Click any open request to view full details & pick it'}
            </span>
            <button type="button" onClick={() => navigate('/browse')} style={{ fontWeight: 700, color: '#00338d', whiteSpace: 'nowrap' }}>
              Open Kanban Board →
            </button>
          </div>
        </div>

        {/* RIGHT PANEL: Leadership/Ses sees ROI Trend | Team | Ideas; Employee/Dev sees ONLY Idea Board | My Submissions */}
        {isLeaderOrSes ? (
          <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#172b4d', whiteSpace: 'nowrap' }}>
                {leaderRightTab === 'trend'
                  ? 'ROI Trend (Oct–Sep)'
                  : leaderRightTab === 'team'
                  ? `Team Tracking (${developerWorkload.length})`
                  : `Idea Board (${ideas.length})`}
              </div>

              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                {[
                  { key: 'trend', label: 'ROI Trend' },
                  { key: 'team', label: 'Team' },
                  { key: 'ideas', label: 'Ideas' },
                ].map(t => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setLeaderRightTab(t.key)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 7,
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      background: leaderRightTab === t.key ? '#00338d' : '#f1f5f9',
                      color: leaderRightTab === t.key ? '#fff' : '#475569',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', justifyContent: leaderRightTab === 'trend' ? 'space-between' : 'flex-start', gap: 10 }}>
              {leaderRightTab === 'trend' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 6, alignItems: 'end', height: 220, paddingTop: 20 }}>
                    {metrics.monthlySeries.map(item => {
                      const pct = Math.max(6, Math.round((item.hours / metrics.maxMonthHours) * 100));
                      return (
                        <div key={item.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 5 }}>
                          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#334155' }}>
                            {item.hours > 0 ? item.hours : ''}
                          </div>
                          <div
                            style={{
                              width: '100%',
                              maxWidth: 24,
                              height: item.hours > 0 ? `${Math.max(12, pct)}%` : 4,
                              background: item.hours > 0 ? 'linear-gradient(180deg, #00338d, #0091da)' : '#e2e8f0',
                              borderRadius: '5px 5px 0 0',
                            }}
                          />
                          <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>{item.label}</div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                    <span>Completed: <strong>{metrics.completed.length}</strong> · Running: <strong>{metrics.running.length}</strong></span>
                    <span style={{ color: '#098e7e', fontWeight: 700 }}>£{metrics.valueGbp.toLocaleString()} YTD</span>
                  </div>
                </>
              )}

              {leaderRightTab === 'team' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {developerWorkload.map(dev => (
                    <div key={dev.email} style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.8rem', color: '#0f172a' }}>{dev.name}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginBottom: 4 }}>{dev.department}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700 }}>
                        <span style={{ color: '#00338d' }}>{dev.activeCount} Active</span>
                        <span style={{ color: '#16a34a' }}>{dev.doneCount} Done</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {leaderRightTab === 'ideas' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '0.72rem' }}>
                        <th style={{ padding: '6px 4px', width: 58 }}>Like</th>
                        <th style={{ padding: '6px 6px' }}>Idea</th>
                        <th style={{ padding: '6px 4px', width: 80 }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ideas.map(idea => {
                        const voted = (idea.votedByEmails || []).includes(currentUser?.email);
                        return (
                          <tr key={idea.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '8px 4px' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <button
                                  type="button"
                                  disabled={isArchivedFy || voted}
                                  title={voted ? 'Liked (cannot undo)' : 'Like idea'}
                                  onClick={() => {
                                    const res = toggleIdeaVote(idea.id);
                                    if (res.ok) showToast('Liked!', 'success');
                                  }}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '3px 7px',
                                    borderRadius: 6,
                                    border: voted ? '1px solid #00338d' : '1px solid #cbd5e1',
                                    background: voted ? '#00338d' : '#f8fafc',
                                    color: voted ? '#fff' : '#475569',
                                    fontWeight: 700,
                                    fontSize: '0.72rem',
                                    cursor: isArchivedFy || voted ? 'default' : 'pointer',
                                  }}
                                >
                                  <ThumbsUp size={11} /> {idea.votes}
                                </button>
                                {canViewReports && (
                                  <button
                                    type="button"
                                    onClick={() => setLikesIdea(idea)}
                                    title="View who liked this idea"
                                    style={{
                                      width: 24,
                                      height: 24,
                                      borderRadius: 6,
                                      border: '1px solid #cbd5e1',
                                      background: '#fff',
                                      color: '#00338d',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <Users size={11} />
                                  </button>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '8px 6px', fontWeight: 600, color: '#0f172a' }}>
                              {idea.title}
                              <div style={{ fontSize: '0.69rem', fontWeight: 400, color: '#64748b' }}>{idea.tag}</div>
                            </td>
                            <td style={{ padding: '8px 4px', fontSize: '0.7rem', fontWeight: 700, color: idea.status === 'Approved' ? '#166534' : idea.status === 'Declined' ? '#991b1b' : '#92400e' }}>
                              {idea.status === 'Pending Approval' ? 'Awaiting' : idea.status}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <button type="button" onClick={() => navigate('/ideas')} style={{ fontSize: '0.78rem', fontWeight: 700, color: '#00338d', alignSelf: 'flex-end' }}>
                    Open Idea Board →
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Normal Employee / Developer Right Panel: ONLY Idea Board & My Submissions (No Leadership ROI Chart) */
          <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#172b4d', whiteSpace: 'nowrap' }}>
                {userRightTab === 'ideas'
                  ? `Idea Board (${ideas.filter(i => i.status !== 'Declined' || i.authorEmail === currentUser?.email).length})`
                  : `My Submissions (${metrics.mySubmittedReqs.length})`}
              </div>

              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                {[
                  { key: 'ideas', label: 'Idea Board' },
                  { key: 'submissions', label: 'My Requests' },
                ].map(t => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setUserRightTab(t.key)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 7,
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      background: userRightTab === t.key ? '#00338d' : '#f1f5f9',
                      color: userRightTab === t.key ? '#fff' : '#475569',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {userRightTab === 'ideas' ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.79rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '0.72rem' }}>
                      <th style={{ padding: '6px 4px', width: 62 }}>Like</th>
                      <th style={{ padding: '6px 6px' }}>Idea</th>
                      <th style={{ padding: '6px 4px', width: 82 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ideas
                      .filter(i => i.status !== 'Declined' || i.authorEmail === currentUser?.email)
                      .map(idea => {
                        const voted = (idea.votedByEmails || []).includes(currentUser?.email);
                        return (
                          <tr key={idea.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '9px 4px' }}>
                              <button
                                type="button"
                                disabled={isArchivedFy || voted}
                                title={voted ? 'Liked (cannot undo)' : 'Like idea'}
                                onClick={() => {
                                  const res = toggleIdeaVote(idea.id);
                                  if (res.ok) showToast('Liked!', 'success');
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '4px 8px',
                                  borderRadius: 7,
                                  border: voted ? '1px solid #00338d' : '1px solid #cbd5e1',
                                  background: voted ? '#00338d' : '#f8fafc',
                                  color: voted ? '#fff' : '#475569',
                                  fontSize: '0.73rem',
                                  fontWeight: 700,
                                  cursor: isArchivedFy || voted ? 'default' : 'pointer',
                                }}
                              >
                                <ThumbsUp size={11} /> {idea.votes}
                              </button>
                            </td>
                            <td style={{ padding: '9px 6px' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>{idea.title}</div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{idea.tag}</div>
                            </td>
                            <td style={{ padding: '9px 4px', fontSize: '0.71rem', fontWeight: 700, color: idea.status === 'Approved' ? '#166534' : '#92400e' }}>
                              {idea.status === 'Pending Approval' ? 'Awaiting' : idea.status}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              ) : metrics.mySubmittedReqs.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: '#64748b', fontSize: '0.82rem' }}>
                  You haven&apos;t submitted any requests yet. Click <strong>Submit Request</strong> above to start.
                </div>
              ) : (
                metrics.mySubmittedReqs.map(req => (
                  <div
                    key={req.id}
                    onClick={() => openProjectModal(req)}
                    style={{ padding: 11, borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
                      <span style={{ color: '#0f172a' }}>{req.id} · {req.title}</span>
                      <span style={{ color: '#00338d' }}>{req.progress || 0}%</span>
                    </div>
                    <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: 3 }}>
                      Approval: {req.approvalStatus} · {req.pickedBy ? `Dev: ${req.pickedBy}` : 'Unassigned'}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ paddingTop: 10, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => navigate(userRightTab === 'ideas' ? '/ideas' : '/my-requests')}
                style={{ fontSize: '0.78rem', fontWeight: 700, color: '#00338d' }}
              >
                {userRightTab === 'ideas' ? 'Open Full Idea Board →' : 'View All My Submissions →'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= SINGLE PROJECT DETAIL / PICK / SES % SPLIT MODAL ================= */}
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
                <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>{selectedReq.id} · {selectedReq.dept} · ~{selectedReq.hoursSaved} hrs/yr</div>
                <h3 style={{ margin: '2px 0 0', fontSize: '1.08rem', color: '#fff' }}>{selectedReq.title}</h3>
              </div>
              <button type="button" onClick={() => setSelectedReqId(null)} style={{ color: '#fff' }}>
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Middle Body */}
            <div style={{ padding: 20, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', background: '#f8fafc', padding: 12, borderRadius: 8, lineHeight: 1.5 }}>
                {selectedReq.desc}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.8rem' }}>
                <div style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Requested By</div>
                  <div style={{ fontWeight: 700 }}>{selectedReq.submittedBy}</div>
                </div>
                <div style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>Lead Developer &amp; Status</div>
                  <div style={{ fontWeight: 700 }}>{selectedReq.pickedBy || 'Open to Pick'} · {selectedReq.progress || 0}%</div>
                </div>
              </div>

              {selectedReq.progressNotes && (
                <div style={{ fontSize: '0.79rem', color: '#334155', background: '#f8fafc', padding: '8px 12px', borderRadius: 8 }}>
                  <strong>Note:</strong> {selectedReq.progressNotes}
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

                  {/* Single Inline Row (Name + Input/Value, comma-separated) */}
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
            </div>

            {/* Fixed Footer */}
            <div style={{ padding: '14px 20px', borderTop: '1px solid #e2e8f0', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  {selectedReq.approvalStatus === 'Approved' && selectedReq.status === 'open' && !isArchivedFy && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = pickRequest(selectedReq.id);
                        if (res.ok) {
                          showToast(`Picked ${selectedReq.id}!`, 'success');
                          setSelectedReqId(null);
                          navigate('/my-tasks');
                        }
                      }}
                      className="btn-primary"
                    >
                      <Hand size={14} /> Pick This Task
                    </button>
                  )}

                  {canApprove && (selectedReq.teamSplits || []).length > 0 && !isArchivedFy && (
                    <button
                      type="button"
                      disabled={splitTotal !== 100}
                      onClick={handleSaveSplit}
                      className="btn-primary"
                      style={{
                        background: splitTotal === 100 ? '#00338d' : '#cbd5e1',
                        cursor: splitTotal === 100 ? 'pointer' : 'not-allowed',
                      }}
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

      {/* ================= SES PENDING APPROVALS POPUP ================= */}
      {approvalsModalOpen && canApprove && (
        <div
          onClick={() => setApprovalsModalOpen(false)}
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
            style={{ width: '100%', maxWidth: 680, maxHeight: '85vh', overflowY: 'auto', background: '#fff', borderRadius: 14, padding: 22, boxShadow: '0 24px 56px rgba(15,23,42,0.28)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, color: '#00338d', fontSize: '1.12rem' }}>
                Pending Approvals ({pendingTotal})
              </h3>
              <button type="button" onClick={() => setApprovalsModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {pendingTotal === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>All requests &amp; ideas have been reviewed!</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {metrics.pendingReqs.map(req => (
                  <div key={req.id} style={{ padding: 14, borderRadius: 10, border: '1px solid #fde68a', background: '#fffbeb' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: '#92400e', marginBottom: 4 }}>
                      <span>REQUEST · {req.id}</span>
                      <span>~{req.hoursSaved} hrs/yr</span>
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{req.title}</div>
                    <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: 8 }}>{req.desc}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{ fontSize: '0.74rem', color: '#64748b' }}>By {req.submittedBy} ({req.dept})</span>
                      {!isArchivedFy && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => {
                              const res = reviewRequest(req.id, 'Approved');
                              if (res.ok) showToast(`${req.id} approved and opened for picking!`, 'success');
                            }}
                            style={{ background: '#16a34a', color: '#fff', borderRadius: 7, padding: '6px 12px', fontSize: '0.77rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <CheckCircle2 size={14} /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeclineItem({ type: 'request', id: req.id, title: req.title });
                              setDeclineReason('');
                            }}
                            style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 7, padding: '6px 12px', fontSize: '0.77rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <XCircle size={14} /> Decline
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {metrics.pendingIdeas.map(idea => (
                  <div key={`idea-${idea.id}`} style={{ padding: 14, borderRadius: 10, border: '1px solid #bfdbfe', background: '#eff6ff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: '#1e40af', marginBottom: 4 }}>
                      <span>IDEA · {idea.tag}</span>
                      <span>{idea.votes} votes</span>
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{idea.title}</div>
                    <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: 8 }}>{idea.desc}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{ fontSize: '0.74rem', color: '#64748b' }}>Submitted by {idea.author}</span>
                      {!isArchivedFy && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => {
                              const res = reviewIdea(idea.id, 'Approved');
                              if (res.ok) showToast(`Idea "${idea.title}" approved!`, 'success');
                            }}
                            style={{ background: '#16a34a', color: '#fff', borderRadius: 7, padding: '6px 12px', fontSize: '0.77rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <CheckCircle2 size={14} /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeclineItem({ type: 'idea', id: idea.id, title: idea.title });
                              setDeclineReason('');
                            }}
                            style={{ background: '#fee2e2', color: '#991b1b', borderRadius: 7, padding: '6px 12px', fontSize: '0.77rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <XCircle size={14} /> Decline
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Decline Reason Dialog */}
      {declineItem && (
        <div
          onClick={() => setDeclineItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 130,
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
              placeholder="Reason is required..."
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button type="button" onClick={() => setDeclineItem(null)} className="btn-secondary">Cancel</button>
              <button type="button" onClick={handleDeclineConfirm} style={{ background: '#dc2626', color: '#fff', borderRadius: 8, padding: '8px 14px', fontSize: '0.8rem', fontWeight: 700 }}>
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
      <IdeaLikesModal idea={likesIdea} onClose={() => setLikesIdea(null)} />
      <Toast toast={toast} />
    </div>
  );
};

export default Dashboard;

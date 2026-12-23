import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  Clock, CheckCircle, AlertCircle, Zap, Users, TrendingUp, Trophy,
  GitMerge, ArrowRight, ArrowLeft, PlusCircle, Lightbulb, ExternalLink, X, Eye
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../context/RoleContext';
import { api } from '../api/client';
import Toast, { useToast } from '../components/Toast';
import ShareIdeaModal from '../components/ShareIdeaModal';

const Dashboard = () => {
  const { currentRole, currentUserName, user, selectedFy, isArchivedFy, ROLES } = useRole();
  const isCentralApprover =
    currentUserName?.toLowerCase() === 'ses priye' ||
    user?.email?.toLowerCase() === 'sespriye@kpmg.com';
  const seniorExecutiveDesignations = ['partner', 'associate partner', 'director', 'associate director'];
  const showTeamTracking = !seniorExecutiveDesignations.includes((user?.designation || '').trim().toLowerCase());
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [myTeam, setMyTeam] = useState([]);
  const [teamRequests, setTeamRequests] = useState([]);
  const [myAssignedTasks, setMyAssignedTasks] = useState([]);
  const [mySubmittedRequests, setMySubmittedRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [allIdeas, setAllIdeas] = useState([]);
  const [topInnovators, setTopInnovators] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showIdeaModal, setShowIdeaModal] = useState(false);

  const [teamFilter, setTeamFilter] = useState('all'); // 'all' | 'active' | 'direct'
  const [teamSearch, setTeamSearch] = useState('');
  const [showProjectsModal, setShowProjectsModal] = useState(false);
  const [activeModalProject, setActiveModalProject] = useState(null);
  const [projectScopeFilter, setProjectScopeFilter] = useState('all'); // 'all' | 'team'
  const [projectStatusFilter, setProjectStatusFilter] = useState('all'); // 'all' | 'in_progress' | 'done' | 'open'
  const [projectDeptFilter, setProjectDeptFilter] = useState('All');
  const [projectSearch, setProjectSearch] = useState('');
  const [showApprovalsModal, setShowApprovalsModal] = useState(false);
  const [approvalsTab, setApprovalsTab] = useState('requests'); // 'requests' | 'ideas'
  const [reviewRequest, setReviewRequest] = useState(null);
  const [reviewIdea, setReviewIdea] = useState(null);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const [showPointsModal, setShowPointsModal] = useState(false);
  const [pointsBreakdown, setPointsBreakdown] = useState(null);
  const [loadingPoints, setLoadingPoints] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [timeModalMode, setTimeModalMode] = useState('personal'); // 'personal' | 'org'
  const [timeModalProject, setTimeModalProject] = useState(null);
  const { toast, showToast } = useToast();

  const loadDashboard = useCallback(() => {
    api.getDashboard(selectedFy).then(setDashboard).catch(console.error);
    api.getLeaderboard(selectedFy).then(setTopInnovators).catch(console.error);
    api.getRequests({ fy: selectedFy }).then(setAllRequests).catch(console.error);
    api.getIdeas(selectedFy).then(setAllIdeas).catch(console.error);

    if (currentUserName) {
      api.getRequests({ pickedBy: currentUserName, fy: selectedFy }).then(setMyAssignedTasks).catch(console.error);
      api.getRequests({ submittedBy: currentUserName, fy: selectedFy }).then(setMySubmittedRequests).catch(console.error);
    }

    if (showTeamTracking && (currentRole === ROLES.LEADERSHIP || currentRole === ROLES.ADMIN)) {
      api.getMyTeam(selectedFy).then(setMyTeam).catch(console.error);
      api.getRequests({ scope: 'my-team', fy: selectedFy }).then(setTeamRequests).catch(console.error);
    }
  }, [currentUserName, currentRole, ROLES.ADMIN, ROLES.LEADERSHIP, showTeamTracking, selectedFy]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const openReviewModal = (req, startWithReject = false) => {
    setReviewIdea(null);
    setReviewRequest(req);
    setShowRejectBox(startWithReject);
    setRejectReason('');
  };

  const openIdeaReviewModal = (idea, startWithReject = false) => {
    setReviewRequest(null);
    setReviewIdea(idea);
    setShowRejectBox(startWithReject);
    setRejectReason('');
  };

  const openPointsModal = () => {
    setShowPointsModal(true);
    setLoadingPoints(true);
    api.getMyPoints(selectedFy)
      .then(setPointsBreakdown)
      .catch(console.error)
      .finally(() => setLoadingPoints(false));
  };

  const openTimeModal = (mode = 'personal') => {
    setTimeModalMode(mode);
    setTimeModalProject(null);
    setShowTimeModal(true);
  };

  const closeTimeModal = () => {
    setShowTimeModal(false);
    setTimeModalProject(null);
  };

  const handleApproveTeamReq = async (code) => {
    setActionSubmitting(true);
    try {
      await api.approveRequest(code);
      if (reviewRequest?.id === code) {
        setReviewRequest(null);
        setShowRejectBox(false);
        setRejectReason('');
      }
      showToast(`${code} approved!`, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message || 'Approval failed', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!reviewRequest) return;
    if (rejectReason.trim().length < 3) {
      showToast('Please enter a rejection reason (at least 3 characters).', 'warning');
      return;
    }
    setActionSubmitting(true);
    try {
      await api.rejectRequest(reviewRequest.id, rejectReason.trim());
      showToast(`${reviewRequest.id} rejected.`, 'warning');
      setReviewRequest(null);
      setShowRejectBox(false);
      setRejectReason('');
      loadDashboard();
    } catch (err) {
      showToast(err.message || 'Rejection failed', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleApproveIdea = async (id) => {
    setActionSubmitting(true);
    try {
      await api.approveIdea(id);
      if (reviewIdea?.id === id) {
        setReviewIdea(null);
        setShowRejectBox(false);
        setRejectReason('');
      }
      showToast(`IDEA-${id} accepted! +50 pts awarded to author.`, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.message || 'Idea acceptance failed', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleConfirmIdeaDecline = async () => {
    if (!reviewIdea) return;
    if (rejectReason.trim().length < 3) {
      showToast('Please enter a decline reason (at least 3 characters).', 'warning');
      return;
    }
    setActionSubmitting(true);
    try {
      await api.rejectIdea(reviewIdea.id, rejectReason.trim());
      showToast(`IDEA-${reviewIdea.id} declined (0 pts awarded).`, 'warning');
      setReviewIdea(null);
      setShowRejectBox(false);
      setRejectReason('');
      loadDashboard();
    } catch (err) {
      showToast(err.message || 'Decline failed', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleExport = async () => {
    try {
      const report = await api.getReports(selectedFy);
      const rows = (report?.tableData || []).map(r => `${r.project},${r.dept},${r.dev},${r.tech},${r.hours}`);
      const csvContent = ["Project Name,Department,Developer,Technology,Hours Saved (Annual)", ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'Leadership_Overview_Report.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
    }
  };

  const executiveData = dashboard?.executiveData || [];
  const deptData = dashboard?.deptData || [];
  const COLORS = ['#00338d', '#00b8f5', '#7213ea', '#fd349c', '#00b894', '#f39c12'];
  const recentActivity = dashboard?.recentActivity || [];
  const myStats = dashboard?.myStats || {
    openRequests: 0, inDevelopment: 0, ideasSubmitted: 0, approvedIdeas: 0, hoursSaved: 0, points: 0, badge: 'Innovator'
  };

  const myRankEntry = topInnovators.find(l => l.name?.toLowerCase() === currentUserName?.toLowerCase());
  const top3 = topInnovators.slice(0, 3);

  const myIdeas = allIdeas.filter(i => i.author?.toLowerCase() === currentUserName?.toLowerCase());
  const openApprovedRequests = allRequests.filter(r => r.status === 'open' && r.isApproved);
  const pendingRequestsList = allRequests.filter(r => r.status === 'open' && !r.isApproved);
  const pendingIdeasList = allIdeas.filter(i => !i.approved && !i.rejected);
  const pendingApprovalCount = pendingRequestsList.length + pendingIdeasList.length;
  const approvedTotalCount = allRequests.filter(r => r.isApproved).length;
  const totalRequestsCount = allRequests.filter(r => r.status !== 'rejected').length;

  const openApprovalsModal = () => {
    if (pendingRequestsList.length === 0 && pendingIdeasList.length > 0) {
      setApprovalsTab('ideas');
    } else {
      setApprovalsTab('requests');
    }
    setShowApprovalsModal(true);
  };

  const formatUrl = (url) => (url.startsWith('http') ? url : `https://${url}`);

  const renderMyRequestsStatusCard = () => (
    <div
      className="card kpi-card"
      onClick={() => navigate('/my-requests')}
      style={{ cursor: 'pointer' }}
      title="View all your submitted Requests & Ideas"
    >
      <div className="kpi-title">Requests &amp; Ideas</div>
      <div className="kpi-value">{mySubmittedRequests.length + myIdeas.length}</div>
      <div className="kpi-trend up" style={{ color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
        <span>{mySubmittedRequests.length} Req · {myIdeas.length} Ideas</span>
        <ArrowRight size={13} />
      </div>
    </div>
  );

  const renderInnovatorsWidget = () => (
    <div className="card" style={{ marginTop: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: '1.08rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--primary-blue)' }}>
            <Trophy size={18} color="#F1C40F" /> Top Innovators &amp; Idea Hub
          </h2>
          {myRankEntry && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 }}>
              Your Rank: <strong>#{myRankEntry.rank}</strong> · <strong>{myRankEntry.points} pts</strong> ({myRankEntry.title})
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 12px' }} onClick={openPointsModal}>
            <Zap size={14} color="#F39C12" /> My Points &amp; Submissions
          </button>
          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => navigate('/home')}>
            <Lightbulb size={15} color="var(--accent-purple)" /> Open Ideas &amp; Innovators <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {top3.length === 0 ? (
        <div style={{ padding: '16px', borderRadius: 10, backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.86rem', textAlign: 'center' }}>
          No contributors have earned points yet — submit approved ideas or complete builds to rank!
        </div>
      ) : (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        {top3.map((leader) => (
          <div
            key={leader.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 14px',
              borderRadius: 10,
              backgroundColor: 'var(--bg-color)',
              border: leader.rank === 1 ? '1.5px solid rgba(241, 196, 15, 0.5)' : '1px solid var(--border-color)',
            }}
          >
            <div style={{
              fontSize: '1.15rem',
              fontWeight: 800,
              color: leader.rank === 1 ? '#D4AC0D' : leader.rank === 2 ? '#7F8C8D' : '#CD7F32',
              minWidth: 28,
            }}>
              #{leader.rank}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {leader.name}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {leader.department} · {leader.hrsSaved} hrs saved
              </div>
            </div>
            <div style={{ fontWeight: 800, color: 'var(--success-green)', fontSize: '0.92rem', flexShrink: 0 }}>
              {leader.points} pts
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );

  const renderExecutiveView = () => (
    <>
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))' }}>
        <div
          className="card kpi-card"
          onClick={() => openTimeModal('org')}
          style={{ cursor: 'pointer' }}
          title="Click to see how hours were saved across projects"
        >
          <div className="kpi-title">Total Hours Saved (YTD)</div>
          <div className="kpi-value">{(dashboard?.totalHoursSaved ?? 0).toLocaleString()}</div>
          <div className="kpi-trend up" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <TrendingUp size={14} /> {allRequests.filter(r => r.status === 'done').length} Completed Builds
            </span>
            <span style={{ color: 'var(--primary-blue)', fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>
              <ArrowRight size={13} />
            </span>
          </div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-title">Est. Financial Value</div>
          <div className="kpi-value" style={{ color: 'var(--success-green)' }}>£{dashboard?.estFinancialValue ?? 0}K</div>
          <div className="kpi-trend">Calculated at £38/hr average</div>
        </div>
        <div
          className="card kpi-card"
          onClick={() => setShowProjectsModal(true)}
          style={{ cursor: 'pointer' }}
          title="Click to view and filter active projects"
        >
          <div className="kpi-title">Active Projects</div>
          <div className="kpi-value">{dashboard?.activeProjects ?? 0}</div>
          <div className="kpi-trend up" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span>Across {dashboard?.deptCount ?? 0} Depts</span>
            <span style={{ color: 'var(--primary-blue)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              View All <ArrowRight size={13} />
            </span>
          </div>
        </div>
        <div
          className="card kpi-card"
          onClick={isCentralApprover ? openApprovalsModal : openPointsModal}
          style={{ cursor: 'pointer' }}
          title={isCentralApprover ? 'Click to review pending requests & ideas' : 'Click to see how & why you earned points'}
        >
          <div className="kpi-title">{isCentralApprover ? 'Pending Approvals' : 'Points & Badge'}</div>
          <div className="kpi-value" style={{ color: isCentralApprover ? '#D68910' : '#F1C40F', fontSize: isCentralApprover ? undefined : '1.6rem' }}>
            {isCentralApprover ? pendingApprovalCount : `${myStats.points} pts`}
          </div>
          <div className="kpi-trend up" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            {isCentralApprover ? (
              <>
                <span>{pendingRequestsList.length} Req · {pendingIdeasList.length} Ideas</span>
                <span style={{ color: 'var(--primary-blue)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  Review <ArrowRight size={13} />
                </span>
              </>
            ) : (
              <>
                <span>{myRankEntry ? `Rank #${myRankEntry.rank}` : 'Leaderboard'}</span>
                <span style={{ color: 'var(--primary-blue)', fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>
                  <ArrowRight size={13} />
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24, marginBottom: 24 }}>
        <div className="card" style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h2 style={{ fontSize: '1.1rem', margin: 0 }}>ROI Trend — Hours Saved (Oct–Sep FY)</h2>
            <button className="btn-secondary" style={{ fontSize: '0.85rem' }} onClick={handleExport}>Export</button>
          </div>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={executiveData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                <Bar dataKey="roi" fill="var(--success-green)" radius={[4, 4, 0, 0]} name="Hours Saved" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ minWidth: 0 }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: 24 }}>ROI by Department</h2>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={deptData} cx="50%" cy="45%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {deptData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value} hrs`} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Full-Width Team Tracking Card (hidden for Partner / Associate Partner / Director / Associate Director) */}
      {showTeamTracking && (
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="var(--primary-blue)" /> My Team Tracking ({myTeam.length} members)
          </h2>
          {myTeam.length > 0 && (
            <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'direct', label: 'Direct' },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTeamFilter(tab.id)}
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: teamFilter === tab.id ? 'var(--primary-blue)' : 'var(--card-white)',
                    color: teamFilter === tab.id ? '#ffffff' : 'var(--text-muted)',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {myTeam.length > 0 && (() => {
          const totalWorking = myTeam.reduce((sum, m) => sum + (m.workingCount ?? 0), 0);
          const totalDone = myTeam.reduce((sum, m) => sum + (m.completedWorkCount ?? 0), 0);
          const activeMembers = myTeam.filter(m => (m.workingCount ?? 0) > 0 || (m.completedWorkCount ?? 0) > 0).length;
          return (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: 999, backgroundColor: 'rgba(30, 73, 226, 0.1)', color: 'var(--primary-blue)' }}>
                  {totalWorking} Working
                </span>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: 999, backgroundColor: 'rgba(22, 163, 74, 0.1)', color: 'var(--success-green)' }}>
                  {totalDone} Completed
                </span>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, padding: '4px 10px', borderRadius: 999, backgroundColor: 'var(--bg-color)', color: 'var(--text-muted)' }}>
                  {activeMembers}/{myTeam.length} Active Contributors
                </span>
              </div>
              {myTeam.length > 5 && (
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search member or department..."
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  style={{ fontSize: '0.82rem', padding: '6px 11px', width: 260, maxWidth: '100%' }}
                />
              )}
            </div>
          );
        })()}

        {myTeam.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No team members mapped under you yet.</div>
        ) : (() => {
          const q = teamSearch.trim().toLowerCase();
          const filteredTeam = myTeam.filter(m => {
            if (teamFilter === 'active' && (m.workingCount ?? 0) === 0 && (m.completedWorkCount ?? 0) === 0) return false;
            if (teamFilter === 'direct' && !m.isDirect) return false;
            if (q && !`${m.name} ${m.department} ${m.designation || ''} ${m.role}`.toLowerCase().includes(q)) return false;
            return true;
          });

          if (filteredTeam.length === 0) {
            return <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', padding: '12px 0' }}>No matching team members found.</div>;
          }

          return (
            <div className="team-tracking-grid" style={{ maxHeight: 430, overflowY: 'auto', paddingRight: 4 }}>
              {filteredTeam.map(m => {
                const workingCount = m.workingCount ?? 0;
                const completedWorkCount = m.completedWorkCount ?? 0;
                const submittedCount = m.submittedCount ?? m.totalRequests ?? 0;
                return (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      backgroundColor: 'var(--bg-color)',
                      borderRadius: 8,
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 8,
                      minWidth: 0,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={m.name}>{m.name}</span>
                        {m.isDirect && (
                          <span style={{ fontSize: '0.62rem', fontWeight: 700, padding: '1px 5px', borderRadius: 999, backgroundColor: 'rgba(0,51,141,0.08)', color: 'var(--primary-blue)', flexShrink: 0 }}>
                            Direct
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }} title={`${m.designation || m.role} · ${m.department}`}>
                        {m.designation || m.role} · {m.department}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                        backgroundColor: workingCount > 0 ? 'rgba(30,73,226,0.12)' : 'rgba(100,116,139,0.1)',
                        color: workingCount > 0 ? 'var(--primary-blue)' : 'var(--text-muted)',
                      }}>
                        {workingCount} Working
                      </span>
                      <span style={{
                        fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                        backgroundColor: completedWorkCount > 0 ? 'rgba(22,163,74,0.12)' : 'rgba(100,116,139,0.1)',
                        color: completedWorkCount > 0 ? 'var(--success-green)' : 'var(--text-muted)',
                      }}>
                        {completedWorkCount} Done
                      </span>
                    </div>

                    {m.workingItems?.length > 0 && (
                      <div style={{ paddingTop: 6, borderTop: '1px dashed var(--border-color)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {m.workingItems.slice(0, 2).map(item => (
                          <div key={item.id} style={{ fontSize: '0.71rem', color: 'var(--text-dark)', display: 'flex', justifyContent: 'space-between', gap: 6 }} title={`${item.id}: ${item.title}`}>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              <strong>{item.id}</strong>: {item.title}
                            </span>
                            <span style={{ color: 'var(--primary-blue)', fontWeight: 600, flexShrink: 0 }}>
                              {item.progress}%
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ fontSize: '0.69rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', gap: 6, paddingTop: 2 }}>
                      <span>Sub: {submittedCount}</span>
                      <span>{m.hrsSaved} hrs saved</span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>
      )}

      {/* Automation Pipeline & Recent Activity — Leadership & Admin only */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24, marginTop: 24 }}>
        <div className="card" style={{ minWidth: 0 }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: 24 }}>Automation Pipeline (Oct–Sep FY)</h2>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={executiveData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                <Bar dataKey="requests" fill="var(--primary-blue)" radius={[4, 4, 0, 0]} name="New Requests" />
                <Bar dataKey="completed" fill="var(--success-green)" radius={[4, 4, 0, 0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ minWidth: 0 }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: 24 }}>Recent Activity</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {recentActivity.map(activity => (
              <div key={activity.id} style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%', backgroundColor: 'var(--bg-color)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-blue)'
                }}>
                  {activity.status === 'Completed' ? <CheckCircle size={20} color="var(--success-green)" /> :
                    activity.status === 'In Progress' ? <Clock size={20} color="var(--secondary-blue)" /> :
                      <AlertCircle size={20} color="var(--accent-purple)" />}
                </div>
                <div>
                  <div style={{ fontWeight: 500, fontSize: '0.95rem' }}>{activity.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {activity.user} • {activity.time}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {renderInnovatorsWidget()}
    </>
  );

  const renderStandardView = () => (
    <>
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))' }}>
        <div className="card kpi-card">
          <div className="kpi-title">Assigned</div>
          <div className="kpi-value">{myAssignedTasks.length}</div>
          <div className="kpi-trend up">
            {myAssignedTasks.filter(t => t.status === 'done').length} Completed
          </div>
        </div>
        <div
          className="card kpi-card"
          onClick={() => navigate('/browse')}
          style={{ cursor: 'pointer' }}
          title="View open approved requests to pick"
        >
          <div className="kpi-title">Ready to Pick</div>
          <div className="kpi-value">{openApprovedRequests.length}/{totalRequestsCount}</div>
          <div className="kpi-trend up" style={{ color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', gap: 4 }}>
            Browse Requests <ArrowRight size={13} />
          </div>
        </div>
        <div
          className="card kpi-card"
          onClick={() => openTimeModal('personal')}
          style={{ cursor: 'pointer' }}
          title="Click to see how and which projects saved these hours"
        >
          <div className="kpi-title">Time Saved</div>
          <div className="kpi-value">{myStats.hoursSaved} hrs</div>
          <div className="kpi-trend up" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
            <span>This Financial Year</span>
            <span style={{ color: 'var(--primary-blue)', fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>
              <ArrowRight size={13} />
            </span>
          </div>
        </div>
        {renderMyRequestsStatusCard()}
        <div
          className="card kpi-card"
          onClick={openPointsModal}
          style={{ cursor: 'pointer' }}
          title="Click to see points breakdown & submission history"
        >
          <div className="kpi-title">Points &amp; Badge</div>
          <div className="kpi-value" style={{ color: '#F1C40F' }}>
            {myStats.points} pts
          </div>
          <div className="kpi-trend up" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
            <span>{myRankEntry ? `Rank #${myRankEntry.rank}` : 'Leaderboard'}</span>
            <span style={{ color: 'var(--primary-blue)', fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>
              <ArrowRight size={13} />
            </span>
          </div>
        </div>
      </div>

      {/* Assigned Tasks & Enhancement Requests */}
      {myAssignedTasks.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--primary-blue)' }}>
              <GitMerge size={18} color="var(--accent-purple)" /> My Picked Tasks &amp; Enhancements ({myAssignedTasks.length})
            </h2>
            <button className="btn-primary" style={{ fontSize: '0.8rem', padding: '6px 12px' }} onClick={() => navigate('/my-tasks')}>
              Update Progress <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 12 }}>
            {myAssignedTasks.map(task => (
              <div
                key={task.id}
                onClick={() => setSelectedTask(task)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: task.requestType === 'Enhancement Request' ? '1.5px solid rgba(114,19,234,0.35)' : '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-color)',
                  cursor: 'pointer',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 6 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary-blue)' }}>{task.id}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {task.requestType === 'Enhancement Request' && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, backgroundColor: 'rgba(114,19,234,0.12)', color: 'var(--accent-purple)' }}>
                        ✨ Enhancement {task.parentRequestCode ? `· ${task.parentRequestCode}` : ''}
                      </span>
                    )}
                    <span className={`badge ${task.status === 'done' ? 'badge-success' : 'badge-info'}`}>
                      {task.status === 'done' ? 'Completed' : task.status === 'test' ? 'Testing' : task.status === 'dev' ? 'In Dev' : 'Picked'} ({task.progress}%)
                    </span>
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 4 }}>{task.title}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: task.whyNotEnough ? 6 : 0 }}>
                  Requested by <strong>{task.submittedBy}</strong> · {task.dept}
                </div>
                {task.whyNotEnough && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-purple)', backgroundColor: 'rgba(114,19,234,0.06)', padding: '6px 8px', borderRadius: 6 }}>
                    {task.whyNotEnough}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {renderInnovatorsWidget()}
    </>
  );

  const closeProjectsModal = () => {
    setShowProjectsModal(false);
    setActiveModalProject(null);
  };

  const closeApprovalsModal = () => {
    setShowApprovalsModal(false);
    setReviewRequest(null);
    setReviewIdea(null);
    setShowRejectBox(false);
    setRejectReason('');
  };

  const renderProjectDetailBody = (proj) => (
    <div style={{ padding: 22, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <span className={`badge ${proj.status === 'done' ? 'badge-success' : 'badge-info'}`}>
          {proj.status === 'done' ? 'Completed' : proj.status === 'test' ? 'Testing' : proj.status === 'dev' ? 'In Dev' : proj.status === 'picked' ? 'Picked' : (proj.isApproved ? 'Open' : 'Awaiting')} ({proj.progress ?? 0}%)
        </span>
        <span className="badge badge-info">{proj.category}</span>
        <span className="badge badge-warning">Priority: {proj.priority}</span>
        <span className="badge badge-success">~{proj.hours} hrs/yr saved</span>
      </div>

      <div>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>Description</div>
        <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: 'var(--bg-color)', fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text-dark)' }}>
          {proj.desc}
        </div>
      </div>

      {proj.whyNotEnough && (
        <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: 'rgba(114,19,234,0.06)', border: '1px solid rgba(114,19,234,0.2)', fontSize: '0.84rem' }}>
          <strong style={{ color: 'var(--accent-purple)' }}>Requested Changes / Enhancement Details:</strong> {proj.whyNotEnough}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.84rem' }}>
        <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Requested By</div>
          <div style={{ fontWeight: 600 }}>{proj.submittedBy} ({proj.dept})</div>
        </div>
        <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Approval Status</div>
          <div style={{ fontWeight: 600 }}>
            {proj.isApproved ? 'Approved' : 'Awaiting'}
          </div>
        </div>
        <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Developer / Lead</div>
          <div style={{ fontWeight: 600 }}>{proj.pickedBy || 'Unassigned'}</div>
        </div>
        <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Time Before → After</div>
          <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={13} /> {proj.timeBefore || '—'} → {proj.timeAfter || 'TBD'}
          </div>
        </div>
      </div>

      {(proj.team || []).length > 0 && (
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Assigned Team</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {proj.team.map((m, idx) => (
              <span key={idx} style={{ padding: '4px 10px', borderRadius: 999, backgroundColor: 'rgba(0,51,141,0.08)', color: 'var(--primary-blue)', fontSize: '0.8rem', fontWeight: 600 }}>
                {m.name} ({m.share}%)
              </span>
            ))}
          </div>
        </div>
      )}

      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
          <span style={{ color: 'var(--text-muted)' }}>Progress</span>
          <span style={{ color: proj.status === 'done' ? 'var(--success-green)' : 'var(--primary-blue)' }}>
            {proj.progress ?? 0}%
          </span>
        </div>
        <div style={{ height: 7, backgroundColor: 'var(--border-color)', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{
            width: `${proj.progress ?? 0}%`,
            height: '100%',
            backgroundColor: proj.status === 'done' ? 'var(--success-green)' : 'var(--primary-blue)',
          }} />
        </div>
      </div>

      {proj.projectUrl && (
        <div style={{ padding: '10px 12px', borderRadius: 8, backgroundColor: 'rgba(22, 163, 74, 0.06)', border: '1px solid rgba(22, 163, 74, 0.25)', fontSize: '0.84rem' }}>
          <div style={{ color: '#15803d', fontSize: '0.74rem', fontWeight: 700, marginBottom: 3 }}>Deployed Project URL</div>
          <a
            href={formatUrl(proj.projectUrl)}
            target="_blank"
            rel="noreferrer"
            style={{ color: 'var(--primary-blue)', fontWeight: 600, wordBreak: 'break-all', textDecoration: 'underline' }}
          >
            {proj.projectUrl}
          </a>
        </div>
      )}

      {proj.progressNotes && (
        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          <strong>Developer Notes:</strong> {proj.progressNotes}
        </div>
      )}
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: '1.5rem', color: 'var(--primary-blue)', margin: 0 }}>
          {currentRole === ROLES.LEADERSHIP || currentRole === ROLES.ADMIN
            ? (isCentralApprover ? 'Approver & Executive Dashboard' : 'Executive & Manager Dashboard')
            : currentRole === ROLES.DEVELOPER
              ? 'Developer Dashboard'
              : 'My Automation Dashboard'}
        </h1>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {!isArchivedFy && (
            <>
              <button className="btn-secondary" style={{ fontSize: '0.86rem' }} onClick={() => setShowIdeaModal(true)}>
                <Lightbulb size={15} color="var(--accent-purple)" /> Share Idea
              </button>
              <button className="btn-primary" style={{ fontSize: '0.86rem' }} onClick={() => navigate('/submit')}>
                <PlusCircle size={15} /> Submit Request
              </button>
            </>
          )}
          {(currentRole === ROLES.LEADERSHIP || currentRole === ROLES.ADMIN) && (
            <button className="btn-primary" style={{ backgroundColor: 'var(--dark-blue)', fontSize: '0.86rem' }} onClick={handleExport}>
              <Zap size={15} /> Export Report
            </button>
          )}
        </div>
      </div>

      {(currentRole === ROLES.LEADERSHIP || currentRole === ROLES.ADMIN) ? renderExecutiveView() : renderStandardView()}

      {/* Task / Project Details Popup Modal */}
      {selectedTask && (
        <div
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 2100,
            display: 'flex', justifyContent: 'center', alignItems: 'center',
          }}
          onClick={() => setSelectedTask(null)}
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
                  {selectedTask.id} · {selectedTask.requestType || 'New Request'}
                  {selectedTask.parentRequestCode ? ` (Base: ${selectedTask.parentRequestCode})` : ''}
                </div>
                <h3 style={{ margin: '2px 0 0', color: '#fff', fontSize: '1.15rem' }}>{selectedTask.title}</h3>
              </div>
              <button onClick={() => setSelectedTask(null)} style={{ color: '#fff' }}><X size={18} /></button>
            </div>

            {renderProjectDetailBody(selectedTask)}

            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {selectedTask.projectUrl && (
                  <a
                    href={formatUrl(selectedTask.projectUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary"
                    style={{ backgroundColor: 'var(--success-green)', textDecoration: 'none', fontSize: '0.84rem' }}
                  >
                    <ExternalLink size={14} /> Open Deployed Project
                  </a>
                )}
                <button
                  type="button"
                  className="btn-primary"
                  style={{ fontSize: '0.84rem' }}
                  onClick={() => {
                    setSelectedTask(null);
                    navigate('/my-tasks');
                  }}
                >
                  Open in My Picked Tasks <ArrowRight size={14} />
                </button>
              </div>
              <button type="button" className="btn-secondary" onClick={() => setSelectedTask(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Active Projects Single-Modal Filterable List <-> Inline Detail View (no stacked popups) */}
      {showProjectsModal && (() => {
        const showScopeToggle = !isCentralApprover && currentRole !== ROLES.ADMIN;
        const sourcePool = (showScopeToggle && projectScopeFilter === 'team' ? teamRequests : allRequests)
          .filter(r => r.status !== 'duplicate' && r.status !== 'rejected');

        const depts = ['All', ...Array.from(new Set(sourcePool.map(r => r.dept).filter(Boolean))).sort()];
        const countByStatus = {
          all: sourcePool.length,
          in_progress: sourcePool.filter(r => r.status === 'picked' || r.status === 'dev' || r.status === 'test').length,
          done: sourcePool.filter(r => r.status === 'done').length,
          open: sourcePool.filter(r => r.status === 'open').length,
        };

        const q = projectSearch.trim().toLowerCase();
        const filteredProjects = sourcePool.filter(r => {
          if (projectStatusFilter === 'in_progress' && !['picked', 'dev', 'test'].includes(r.status)) return false;
          if (projectStatusFilter === 'done' && r.status !== 'done') return false;
          if (projectStatusFilter === 'open' && r.status !== 'open') return false;
          if (projectDeptFilter !== 'All' && r.dept !== projectDeptFilter) return false;
          if (q && !`${r.id} ${r.title} ${r.dept} ${r.submittedBy} ${r.pickedBy || ''}`.toLowerCase().includes(q)) return false;
          return true;
        });

        return (
          <div
            style={{
              position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 2000,
              display: 'flex', justifyContent: 'center', alignItems: 'center',
            }}
            onClick={closeProjectsModal}
          >
            <div
              style={{
                backgroundColor: 'var(--card-white)',
                width: activeModalProject ? 660 : 880,
                maxWidth: '95vw',
                maxHeight: '88vh',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-lg)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, background: 'linear-gradient(135deg, var(--primary-blue), var(--secondary-blue))', color: '#fff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  {activeModalProject && (
                    <button
                      type="button"
                      onClick={() => setActiveModalProject(null)}
                      style={{
                        color: '#fff',
                        background: 'rgba(255,255,255,0.18)',
                        borderRadius: 8,
                        padding: '6px 10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      <ArrowLeft size={15} /> Back
                    </button>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.9 }}>
                      {activeModalProject
                        ? `${activeModalProject.id} · ${activeModalProject.requestType || 'New Request'}${activeModalProject.parentRequestCode ? ` (Base: ${activeModalProject.parentRequestCode})` : ''}`
                        : `Showing ${filteredProjects.length} of ${sourcePool.length} Active Projects`}
                    </div>
                    <h3 style={{ margin: '2px 0 0', fontSize: '1.12rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeModalProject ? activeModalProject.title : 'Active Projects Tracker'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeProjectsModal}
                  style={{ color: '#fff', background: 'rgba(255,255,255,0.15)', borderRadius: '50%', padding: 6, flexShrink: 0 }}
                >
                  <X size={18} />
                </button>
              </div>

              {activeModalProject ? (
                <>
                  {renderProjectDetailBody(activeModalProject)}

                  <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: '0.84rem' }}
                        onClick={() => setActiveModalProject(null)}
                      >
                        <ArrowLeft size={14} /> Back to List
                      </button>
                      {activeModalProject.projectUrl && (
                        <a
                          href={formatUrl(activeModalProject.projectUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-primary"
                          style={{ backgroundColor: 'var(--success-green)', textDecoration: 'none', fontSize: '0.84rem' }}
                        >
                          <ExternalLink size={14} /> Open Deployed Project
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ fontSize: '0.84rem' }}
                        onClick={() => {
                          closeProjectsModal();
                          navigate('/browse');
                        }}
                      >
                        Open in Kanban Board <ArrowRight size={14} />
                      </button>
                    </div>
                    <button type="button" className="btn-secondary" onClick={closeProjectsModal}>Close</button>
                  </div>
                </>
              ) : (
                <>
                  {/* Filter Bar */}
                  <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      {[
                        { id: 'all', label: `All (${countByStatus.all})` },
                        { id: 'in_progress', label: `In Progress (${countByStatus.in_progress})` },
                        { id: 'done', label: `Completed (${countByStatus.done})` },
                        { id: 'open', label: `Open (${countByStatus.open})` },
                      ].map(tab => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setProjectStatusFilter(tab.id)}
                          style={{
                            padding: '5px 11px',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            borderRadius: 999,
                            border: `1px solid ${projectStatusFilter === tab.id ? 'var(--primary-blue)' : 'var(--border-color)'}`,
                            backgroundColor: projectStatusFilter === tab.id ? 'var(--primary-blue)' : 'var(--card-white)',
                            color: projectStatusFilter === tab.id ? '#fff' : 'var(--text-dark)',
                            cursor: 'pointer',
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                      {showScopeToggle && (
                        <select
                          value={projectScopeFilter}
                          onChange={(e) => setProjectScopeFilter(e.target.value)}
                          style={{ padding: '5px 10px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.78rem', fontWeight: 600, backgroundColor: 'var(--card-white)' }}
                        >
                          <option value="all">All Org</option>
                          <option value="team">My Team Only</option>
                        </select>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        value={projectDeptFilter}
                        onChange={(e) => setProjectDeptFilter(e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.8rem', backgroundColor: 'var(--card-white)' }}
                      >
                        {depts.map(d => (
                          <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Search ID, title, dev..."
                        value={projectSearch}
                        onChange={(e) => setProjectSearch(e.target.value)}
                        style={{ fontSize: '0.8rem', padding: '6px 10px', width: 200 }}
                      />
                    </div>
                  </div>

                  <div style={{ padding: 20, overflowY: 'auto', flex: 1 }}>
                    {filteredProjects.length === 0 ? (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', textAlign: 'center', padding: 28 }}>
                        No projects match the selected filters.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: 12 }}>
                        {filteredProjects.map(r => (
                          <div
                            key={r.id}
                            onClick={() => setActiveModalProject(r)}
                            style={{
                              padding: '12px 14px',
                              border: '1px solid var(--border-color)',
                              borderRadius: 8,
                              backgroundColor: 'var(--bg-color)',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                            title="Click for full project details"
                          >
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 6 }}>
                                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary-blue)' }}>{r.id}</span>
                                <span className={`badge ${r.status === 'done' ? 'badge-success' : ['picked', 'dev', 'test'].includes(r.status) ? 'badge-info' : 'badge-warning'}`}>
                                  {r.status === 'done' ? 'Completed' : r.status === 'test' ? 'Testing' : r.status === 'dev' ? 'In Dev' : r.status === 'picked' ? 'Picked' : (r.isApproved ? 'Open' : 'Awaiting')} ({r.progress ?? 0}%)
                                </span>
                              </div>
                              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 4 }}>{r.title}</div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                {r.dept} · By {r.submittedBy}
                              </div>
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, paddingTop: 6, borderTop: '1px dashed var(--border-color)' }}>
                              <span>Dev: <strong>{r.pickedBy || 'Unassigned'}</strong></span>
                              {r.projectUrl ? (
                                <a
                                  href={formatUrl(r.projectUrl)}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  style={{ color: 'var(--primary-blue)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                >
                                  URL <ExternalLink size={11} />
                                </a>
                              ) : (
                                <span>~{r.hours} hrs/yr</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ fontSize: '0.84rem' }}
                      onClick={() => {
                        closeProjectsModal();
                        navigate('/browse');
                      }}
                    >
                      Open Kanban Board <ArrowRight size={14} />
                    </button>
                    <button type="button" className="btn-secondary" onClick={closeProjectsModal}>Close</button>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Pending Approvals Single-Modal (Requests + Ideas) <-> Inline Review & Reject View */}
      {showApprovalsModal && (
        <div
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 2000,
            display: 'flex', justifyContent: 'center', alignItems: 'center',
          }}
          onClick={closeApprovalsModal}
        >
          <div
            style={{
              backgroundColor: 'var(--card-white)',
              width: (reviewRequest || reviewIdea) ? 660 : 740,
              maxWidth: '94vw',
              maxHeight: '88vh',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-lg)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, background: 'linear-gradient(135deg, var(--primary-blue), var(--secondary-blue))', color: '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                {(reviewRequest || reviewIdea) && (
                  <button
                    type="button"
                    onClick={() => { setReviewRequest(null); setReviewIdea(null); setShowRejectBox(false); setRejectReason(''); }}
                    style={{
                      color: '#fff',
                      background: 'rgba(255,255,255,0.18)',
                      borderRadius: 8,
                      padding: '6px 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    <ArrowLeft size={15} /> Back
                  </button>
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.9 }}>
                    {reviewRequest
                      ? `${reviewRequest.id} · ${reviewRequest.requestType || 'New Request'}`
                      : reviewIdea
                        ? `IDEA-${reviewIdea.id} · ${reviewIdea.tag}`
                        : `${pendingRequestsList.length} Requests · ${pendingIdeasList.length} Ideas Pending (${approvedTotalCount}/${totalRequestsCount} Req Approved)`}
                  </div>
                  <h3 style={{ margin: '2px 0 0', fontSize: '1.12rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {reviewRequest ? reviewRequest.title : reviewIdea ? reviewIdea.title : 'Pending Approvals (Ses Priye)'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={closeApprovalsModal}
                style={{ color: '#fff', background: 'rgba(255,255,255,0.15)', borderRadius: '50%', padding: 6, flexShrink: 0 }}
              >
                <X size={18} />
              </button>
            </div>

            {reviewIdea ? (
              <>
                <div style={{ padding: 22, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge badge-info">{reviewIdea.tag}</span>
                    <span className="badge badge-warning">Awaiting Ses Approval</span>
                    <span className="badge badge-success">+50 pts on Accept · +50 on Deploy</span>
                  </div>
                  <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.84rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Submitted By: </span>
                    <strong>{reviewIdea.author}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>IDEA DESCRIPTION</div>
                    <div style={{ padding: 12, borderRadius: 8, backgroundColor: 'var(--bg-color)', fontSize: '0.88rem', lineHeight: 1.55 }}>
                      {reviewIdea.desc || 'No description provided.'}
                    </div>
                  </div>
                  {isCentralApprover && showRejectBox && (
                    <div style={{ padding: 14, borderRadius: 8, backgroundColor: 'rgba(231,76,60,0.06)', border: '1px solid rgba(231,76,60,0.35)' }}>
                      <label className="form-label" style={{ color: '#C0392B', fontSize: '0.86rem', marginBottom: 6 }}>
                        Decline Reason <span style={{ color: '#E74C3C' }}>*</span>
                      </label>
                      <textarea
                        rows={3}
                        className="form-control"
                        placeholder="Please explain why this idea is being declined (min 3 characters)..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        autoFocus
                        style={{ fontSize: '0.86rem', borderColor: '#E74C3C' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.84rem' }}
                    onClick={() => { setReviewIdea(null); setShowRejectBox(false); setRejectReason(''); }}
                    disabled={actionSubmitting}
                  >
                    <ArrowLeft size={14} /> Back to List
                  </button>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {isCentralApprover && showRejectBox ? (
                      <>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => { setShowRejectBox(false); setRejectReason(''); }}
                          disabled={actionSubmitting}
                        >
                          Cancel Decline
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmIdeaDecline}
                          disabled={rejectReason.trim().length < 3 || actionSubmitting}
                          style={{
                            backgroundColor: '#E74C3C', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
                            padding: '8px 16px', fontWeight: 700, fontSize: '0.84rem',
                            cursor: rejectReason.trim().length >= 3 && !actionSubmitting ? 'pointer' : 'not-allowed',
                            opacity: rejectReason.trim().length >= 3 && !actionSubmitting ? 1 : 0.5,
                          }}
                        >
                          {actionSubmitting ? 'Declining...' : 'Confirm Decline'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="btn-secondary" onClick={closeApprovalsModal}>
                          Close
                        </button>
                        {isCentralApprover && (
                          <>
                            <button
                              type="button"
                              onClick={() => setShowRejectBox(true)}
                              disabled={actionSubmitting}
                              style={{
                                backgroundColor: 'transparent', color: '#E74C3C', border: '1px solid #E74C3C',
                                borderRadius: 'var(--radius-sm)', padding: '7px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer',
                              }}
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveIdea(reviewIdea.id)}
                              disabled={actionSubmitting}
                              className="btn-primary"
                              style={{ backgroundColor: 'var(--success-green)', fontSize: '0.84rem' }}
                            >
                              {actionSubmitting ? 'Accepting...' : 'Accept (+50 pts)'}
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </>
            ) : reviewRequest ? (
              <>
                <div style={{ padding: 22, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge badge-info">Priority: {reviewRequest.priority}</span>
                    <span className="badge badge-success">Est. ROI: ~{reviewRequest.hours} hrs/yr</span>
                    <span className="badge badge-warning">Awaiting</span>
                  </div>

                  {reviewRequest.requestType === 'Enhancement Request' && (
                    <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(114,19,234,0.06)', border: '1px solid rgba(114,19,234,0.2)', fontSize: '0.84rem' }}>
                      <div style={{ fontWeight: 700, color: 'var(--accent-purple)', marginBottom: 4 }}>
                        Enhancement {reviewRequest.parentRequestCode ? `(Base: ${reviewRequest.parentRequestCode})` : ''}
                      </div>
                      {reviewRequest.targetDeveloper && <div><strong>Suggested Developer:</strong> {reviewRequest.targetDeveloper}</div>}
                      {reviewRequest.whyNotEnough && <div style={{ marginTop: 4 }}><strong>Requested Change:</strong> {reviewRequest.whyNotEnough}</div>}
                    </div>
                  )}

                  {reviewRequest.isPotentialDuplicate && (
                    <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(231,76,60,0.08)', border: '1px solid rgba(231,76,60,0.25)', fontSize: '0.84rem', color: '#C0392B' }}>
                      <strong>Potential Duplicate:</strong> Similar to {reviewRequest.duplicateOf || 'an existing project'}.
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.84rem' }}>
                    <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Requested By</div>
                      <div style={{ fontWeight: 600 }}>{reviewRequest.submittedBy} ({reviewRequest.dept})</div>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>Frequency &amp; Time Before</div>
                      <div style={{ fontWeight: 600 }}>{reviewRequest.frequency} · {reviewRequest.timeBefore || `${reviewRequest.timeBeforeHrs} hrs`}</div>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>PROBLEM DESCRIPTION</div>
                    <div style={{ padding: 12, borderRadius: 8, backgroundColor: 'var(--bg-color)', fontSize: '0.88rem', lineHeight: 1.55 }}>
                      {reviewRequest.desc}
                    </div>
                  </div>

                  {reviewRequest.currentSteps && (
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>CURRENT STEPS</div>
                      <div style={{ padding: 12, borderRadius: 8, backgroundColor: 'var(--bg-color)', fontSize: '0.85rem', whiteSpace: 'pre-line' }}>
                        {reviewRequest.currentSteps}
                      </div>
                    </div>
                  )}

                  {(reviewRequest.idealSolution || reviewRequest.benefits) && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.84rem' }}>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem', marginBottom: 2 }}>Ideal Solution</div>
                        <div style={{ fontWeight: 500 }}>{reviewRequest.idealSolution || '—'}</div>
                      </div>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)' }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem', marginBottom: 2 }}>Expected Benefits</div>
                        <div style={{ fontWeight: 500 }}>{reviewRequest.benefits || '—'}</div>
                      </div>
                    </div>
                  )}

                  {isCentralApprover && showRejectBox && (
                    <div style={{ padding: 14, borderRadius: 8, backgroundColor: 'rgba(231,76,60,0.06)', border: '1px solid rgba(231,76,60,0.35)' }}>
                      <label className="form-label" style={{ color: '#C0392B', fontSize: '0.86rem', marginBottom: 6 }}>
                        Rejection Reason <span style={{ color: '#E74C3C' }}>*</span>
                      </label>
                      <textarea
                        rows={3}
                        className="form-control"
                        placeholder="Please explain why this request is being rejected (min 3 characters)..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        autoFocus
                        style={{ fontSize: '0.86rem', borderColor: '#E74C3C' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.84rem' }}
                    onClick={() => { setReviewRequest(null); setShowRejectBox(false); setRejectReason(''); }}
                    disabled={actionSubmitting}
                  >
                    <ArrowLeft size={14} /> Back to List
                  </button>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {isCentralApprover && showRejectBox ? (
                      <>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => { setShowRejectBox(false); setRejectReason(''); }}
                          disabled={actionSubmitting}
                        >
                          Cancel Reject
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmReject}
                          disabled={rejectReason.trim().length < 3 || actionSubmitting}
                          style={{
                            backgroundColor: '#E74C3C', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
                            padding: '8px 16px', fontWeight: 700, fontSize: '0.84rem',
                            cursor: rejectReason.trim().length >= 3 && !actionSubmitting ? 'pointer' : 'not-allowed',
                            opacity: rejectReason.trim().length >= 3 && !actionSubmitting ? 1 : 0.5,
                          }}
                        >
                          {actionSubmitting ? 'Rejecting...' : 'Confirm Reject'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="btn-secondary" onClick={closeApprovalsModal}>
                          Close
                        </button>
                        {isCentralApprover && (
                          <>
                            <button
                              type="button"
                              onClick={() => setShowRejectBox(true)}
                              disabled={actionSubmitting}
                              style={{
                                backgroundColor: 'transparent', color: '#E74C3C', border: '1px solid #E74C3C',
                                borderRadius: 'var(--radius-sm)', padding: '7px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer',
                              }}
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveTeamReq(reviewRequest.id)}
                              disabled={actionSubmitting}
                              className="btn-primary"
                              style={{ backgroundColor: 'var(--success-green)', fontSize: '0.84rem' }}
                            >
                              {actionSubmitting ? 'Approving...' : 'Approve Request'}
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', gap: 8 }}>
                  {[
                    { id: 'requests', label: `Requests (${pendingRequestsList.length})` },
                    { id: 'ideas', label: `Submitted Ideas (${pendingIdeasList.length})` },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setApprovalsTab(tab.id)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 999,
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: `1px solid ${approvalsTab === tab.id ? 'var(--primary-blue)' : 'var(--border-color)'}`,
                        backgroundColor: approvalsTab === tab.id ? 'var(--primary-blue)' : 'var(--card-white)',
                        color: approvalsTab === tab.id ? '#fff' : 'var(--text-dark)',
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {approvalsTab === 'requests' ? (
                    pendingRequestsList.length === 0 ? (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', textAlign: 'center', padding: 24 }}>
                        All automation requests have been reviewed.
                      </div>
                    ) : (
                      pendingRequestsList.map(r => (
                        <div key={r.id} style={{ padding: '12px 14px', border: '1px solid var(--border-color)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', backgroundColor: 'var(--bg-color)' }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span>{r.id}: {r.title}</span>
                              {r.requestType === 'Enhancement Request' && (
                                <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, backgroundColor: 'rgba(114,19,234,0.1)', color: 'var(--accent-purple)' }}>
                                  Enhancement {r.parentRequestCode ? `· ${r.parentRequestCode}` : ''}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                              By {r.submittedBy} · {r.dept} · ~{r.hours} hrs/yr
                              {r.targetDeveloper ? ` · Suggested: ${r.targetDeveloper}` : ''}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => openReviewModal(r, false)}
                              className="btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                            >
                              <Eye size={13} /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveTeamReq(r.id)}
                              disabled={actionSubmitting}
                              className="btn-primary"
                              style={{ padding: '5px 12px', fontSize: '0.78rem', backgroundColor: 'var(--success-green)' }}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => openReviewModal(r, true)}
                              disabled={actionSubmitting}
                              className="btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#E74C3C', borderColor: 'rgba(231,76,60,0.4)' }}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))
                    )
                  ) : pendingIdeasList.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', textAlign: 'center', padding: 24 }}>
                      All submitted ideas have been reviewed.
                    </div>
                  ) : (
                    pendingIdeasList.map(idea => (
                      <div key={idea.id} style={{ padding: '12px 14px', border: '1px solid var(--border-color)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', backgroundColor: 'var(--bg-color)' }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span>IDEA-{idea.id}: {idea.title}</span>
                            <span className="badge badge-info">{idea.tag}</span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            By {idea.author} · +50 pts awarded only after Accept
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => openIdeaReviewModal(idea, false)}
                            className="btn-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                          >
                            <Eye size={13} /> View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveIdea(idea.id)}
                            disabled={actionSubmitting}
                            className="btn-primary"
                            style={{ padding: '5px 12px', fontSize: '0.78rem', backgroundColor: 'var(--success-green)' }}
                          >
                            Accept (+50 pts)
                          </button>
                          <button
                            type="button"
                            onClick={() => openIdeaReviewModal(idea, true)}
                            disabled={actionSubmitting}
                            className="btn-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#E74C3C', borderColor: 'rgba(231,76,60,0.4)' }}
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn-secondary" onClick={closeApprovalsModal}>Close</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Points, Submissions & Activity Breakdown Modal */}
      {showPointsModal && (
        <div
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 2000,
            display: 'flex', justifyContent: 'center', alignItems: 'center',
          }}
          onClick={() => setShowPointsModal(false)}
        >
          <div
            style={{
              backgroundColor: 'var(--card-white)', width: 760, maxWidth: '95vw', maxHeight: '88vh',
              borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, var(--primary-blue), var(--secondary-blue))', color: '#fff' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.9 }}>
                  {pointsBreakdown?.badge || myStats.badge}{pointsBreakdown?.rank ? ` · Rank #${pointsBreakdown.rank}` : ''}
                </div>
                <h3 style={{ margin: '2px 0 0', fontSize: '1.14rem', color: '#fff' }}>
                  My Points Breakdown &amp; Submissions
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPointsModal(false)}
                style={{ color: '#fff', background: 'rgba(255,255,255,0.15)', borderRadius: '50%', padding: 6 }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Top Stats Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>TOTAL POINTS</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#D4AC0D', marginTop: 2 }}>
                    {(pointsBreakdown?.totalPoints ?? myStats.points).toLocaleString()} pts
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {pointsBreakdown?.hoursSaved ?? myStats.hoursSaved} hrs saved
                  </div>
                </div>

                <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>REQUESTS SUBMITTED</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-blue)', marginTop: 2 }}>
                    {pointsBreakdown?.requestsSummary?.total ?? mySubmittedRequests.length}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {pointsBreakdown?.requestsSummary?.completed ?? mySubmittedRequests.filter(r => r.status === 'done').length} Done ·{' '}
                    {pointsBreakdown?.requestsSummary?.inProgress ?? mySubmittedRequests.filter(r => ['picked', 'dev', 'test'].includes(r.status)).length} Active ·{' '}
                    {pointsBreakdown?.requestsSummary?.pending ?? mySubmittedRequests.filter(r => r.status === 'open' && !r.isApproved).length} Pending
                  </div>
                </div>

                <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>IDEAS SUBMITTED</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-purple)', marginTop: 2 }}>
                    {pointsBreakdown?.ideasSummary?.total ?? myIdeas.length}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {(pointsBreakdown?.ideasSummary?.accepted ?? myIdeas.filter(i => i.approved && !i.deployed).length) + (pointsBreakdown?.ideasSummary?.deployed ?? myIdeas.filter(i => i.deployed).length)} Accepted ·{' '}
                    {pointsBreakdown?.ideasSummary?.pending ?? myIdeas.filter(i => !i.approved && !i.rejected).length} Pending ·{' '}
                    {pointsBreakdown?.ideasSummary?.declined ?? myIdeas.filter(i => i.rejected).length} Declined
                  </div>
                </div>
              </div>

              {/* Points Ledger */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', color: 'var(--text-dark)' }}>
                    How &amp; Why You Earned Points
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Ideas earn +50 pts only after Ses Priye accepts them
                  </span>
                </div>

                {loadingPoints ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading points breakdown...
                  </div>
                ) : !(pointsBreakdown?.transactions?.length > 0) ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--bg-color)', borderRadius: 8 }}>
                    No points recorded yet. Submit an idea (awarded after Ses Priye accepts) or pick &amp; complete requests!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {pointsBreakdown.transactions.map((tx) => (
                      <div
                        key={tx.id}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-color)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                            <span className="badge badge-info">{tx.category}</span>
                            {tx.referenceCode && tx.referenceCode !== 'ARCHIVE' && (
                              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary-blue)' }}>{tx.referenceCode}</span>
                            )}
                            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-dark)' }}>{tx.title}</span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {tx.reason} · {tx.dateLabel}
                          </div>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--success-green)', flexShrink: 0 }}>
                          +{tx.points} pts
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ fontSize: '0.84rem' }}
                  onClick={() => {
                    setShowPointsModal(false);
                    navigate('/my-requests');
                  }}
                >
                  View My Requests &amp; Ideas <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: '0.84rem' }}
                  onClick={() => {
                    setShowPointsModal(false);
                    navigate('/home');
                  }}
                >
                  Ideas &amp; Leaderboard
                </button>
              </div>
              <button type="button" className="btn-secondary" onClick={() => setShowPointsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Time Saved Breakdown Single-Modal (Personal or Org YTD) <-> Inline Project Detail */}
      {showTimeModal && (() => {
        const me = (currentUserName || '').toLowerCase();
        const isPersonal = timeModalMode === 'personal';

        const myCompletedRows = allRequests
          .filter(r => r.status === 'done' && (
            r.pickedBy?.toLowerCase() === me ||
            (r.team || []).some(m => m.name?.toLowerCase() === me)
          ))
          .map(r => {
            const member = (r.team || []).find(m => m.name?.toLowerCase() === me);
            const sharePct = member ? member.share : 100;
            const creditedHrs = Math.round(((r.hours * sharePct) / 100) * 10) / 10;
            return { req: r, sharePct, creditedHrs };
          })
          .sort((a, b) => b.creditedHrs - a.creditedHrs);

        const myInProgressRows = allRequests
          .filter(r => ['picked', 'dev', 'test'].includes(r.status) && (
            r.pickedBy?.toLowerCase() === me ||
            (r.team || []).some(m => m.name?.toLowerCase() === me)
          ))
          .map(r => {
            const member = (r.team || []).find(m => m.name?.toLowerCase() === me);
            const sharePct = member ? member.share : 100;
            const estHrs = Math.round(((r.hours * sharePct) / 100) * 10) / 10;
            return { req: r, sharePct, estHrs };
          });

        const orgProjectRows = allRequests
          .filter(r => r.status !== 'duplicate' && r.status !== 'rejected')
          .slice()
          .sort((a, b) => (b.hours || 0) - (a.hours || 0));

        const displayTotalHrs = isPersonal ? (myStats.hoursSaved ?? 0) : (dashboard?.totalHoursSaved ?? 0);
        const estValuePounds = Math.round(displayTotalHrs * 38);

        return (
          <div
            style={{
              position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 2000,
              display: 'flex', justifyContent: 'center', alignItems: 'center',
            }}
            onClick={closeTimeModal}
          >
            <div
              style={{
                backgroundColor: 'var(--card-white)',
                width: timeModalProject ? 660 : 760,
                maxWidth: '95vw',
                maxHeight: '88vh',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-lg)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, background: 'linear-gradient(135deg, var(--primary-blue), var(--secondary-blue))', color: '#fff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  {timeModalProject && (
                    <button
                      type="button"
                      onClick={() => setTimeModalProject(null)}
                      style={{
                        color: '#fff',
                        background: 'rgba(255,255,255,0.18)',
                        borderRadius: 8,
                        padding: '6px 10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      <ArrowLeft size={15} /> Back
                    </button>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.9 }}>
                      {timeModalProject
                        ? `${timeModalProject.id} · ${timeModalProject.requestType || 'New Request'}`
                        : isPersonal
                          ? `${currentUserName} · Financial Year Impact`
                          : 'Organization YTD Time Saved'}
                    </div>
                    <h3 style={{ margin: '2px 0 0', fontSize: '1.14rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {timeModalProject ? timeModalProject.title : 'Time Saved Breakdown'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeTimeModal}
                  style={{ color: '#fff', background: 'rgba(255,255,255,0.15)', borderRadius: '50%', padding: 6, flexShrink: 0 }}
                >
                  <X size={18} />
                </button>
              </div>

              {timeModalProject ? (
                <>
                  {renderProjectDetailBody(timeModalProject)}

                  <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: '0.84rem' }}
                      onClick={() => setTimeModalProject(null)}
                    >
                      <ArrowLeft size={14} /> Back to Breakdown
                    </button>
                    <button type="button" className="btn-secondary" onClick={closeTimeModal}>Close</button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Summary Strip */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                      <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)' }}>
                        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>TOTAL HOURS SAVED</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-blue)', marginTop: 2 }}>
                          {displayTotalHrs.toLocaleString()} hrs
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Annualized ROI impact</div>
                      </div>

                      <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)' }}>
                        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>EST. VALUE SAVED</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--success-green)', marginTop: 2 }}>
                          £{estValuePounds.toLocaleString()}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Calculated at £38/hr</div>
                      </div>

                      <div style={{ padding: '12px 14px', borderRadius: 10, backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)' }}>
                        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {isPersonal ? 'COMPLETED BUILDS' : 'CONTRIBUTING PROJECTS'}
                        </div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-purple)', marginTop: 2 }}>
                          {isPersonal ? myCompletedRows.length : orgProjectRows.length}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {isPersonal
                            ? `${myInProgressRows.length} in progress`
                            : `${orgProjectRows.filter(r => r.status === 'done').length} completed`}
                        </div>
                      </div>
                    </div>

                    {/* How Calculation Works */}
                    <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(0,51,141,0.05)', border: '1px solid rgba(0,51,141,0.16)', fontSize: '0.8rem', color: 'var(--text-dark)' }}>
                      <strong>How Hours Are Calculated:</strong> Manual Time Before × Task Frequency (Daily ×250 · Weekly ×52 · Monthly ×12 · One-off ×1){isPersonal ? ' × Your Team Share % (credited when marked Completed)' : ''}.
                    </div>

                    {isPersonal ? (
                      <>
                        <div>
                          <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: 'var(--text-dark)' }}>
                            Hours Saved by Project
                          </h4>
                          {myCompletedRows.length === 0 ? (
                            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--bg-color)', borderRadius: 8, fontSize: '0.88rem' }}>
                              No completed automation builds yet. Hours are credited once a picked project is marked Completed!
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              {myCompletedRows.map(({ req: r, sharePct, creditedHrs }) => (
                                <div
                                  key={r.id}
                                  onClick={() => setTimeModalProject(r)}
                                  style={{
                                    padding: '10px 14px',
                                    borderRadius: 8,
                                    border: '1px solid var(--border-color)',
                                    backgroundColor: 'var(--bg-color)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 12,
                                    cursor: 'pointer',
                                  }}
                                  title="Click to inspect project details"
                                >
                                  <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary-blue)' }}>{r.id}</span>
                                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-dark)' }}>{r.title}</span>
                                      <span className="badge badge-info">{r.dept}</span>
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                      {r.frequency} · Before: <strong>{r.timeBefore || '—'}</strong> → After: <strong>{r.timeAfter || 'TBD'}</strong> · Share: <strong>{sharePct}%</strong>
                                    </div>
                                  </div>
                                  <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--success-green)', flexShrink: 0 }}>
                                    +{creditedHrs} hrs
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {myInProgressRows.length > 0 && (
                          <div>
                            <h4 style={{ margin: '0 0 8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                              In Progress (Will Credit Upon Completion)
                            </h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              {myInProgressRows.map(({ req: r, sharePct, estHrs }) => (
                                <div
                                  key={r.id}
                                  onClick={() => setTimeModalProject(r)}
                                  style={{
                                    padding: '10px 14px',
                                    borderRadius: 8,
                                    border: '1px dashed var(--border-color)',
                                    backgroundColor: 'var(--bg-color)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 12,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{r.id}: {r.title}</div>
                                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                      {r.frequency} · {r.timeBefore || '—'} before · Progress {r.progress ?? 0}% · Share {sharePct}%
                                    </div>
                                  </div>
                                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--primary-blue)', flexShrink: 0 }}>
                                    Est. +{estHrs} hrs
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div>
                        <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: 'var(--text-dark)' }}>
                          Project-Wise Hours Saved ({orgProjectRows.length})
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {orgProjectRows.map(r => (
                            <div
                              key={r.id}
                              onClick={() => setTimeModalProject(r)}
                              style={{
                                padding: '10px 14px',
                                borderRadius: 8,
                                border: '1px solid var(--border-color)',
                                backgroundColor: 'var(--bg-color)',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 12,
                                cursor: 'pointer',
                              }}
                              title="Click for full project details"
                            >
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary-blue)' }}>{r.id}</span>
                                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-dark)' }}>{r.title}</span>
                                  <span className={`badge ${r.status === 'done' ? 'badge-success' : 'badge-info'}`}>
                                    {r.status === 'done' ? 'Completed' : r.status === 'open' ? 'Open' : 'In Progress'}
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                  {r.dept} · {r.frequency} · Before: <strong>{r.timeBefore || '—'}</strong> → After: <strong>{r.timeAfter || 'TBD'}</strong> · Dev: <strong>{r.pickedBy || 'Unassigned'}</strong>
                                </div>
                              </div>
                              <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--success-green)', flexShrink: 0 }}>
                                {r.hours} hrs/yr
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ fontSize: '0.84rem' }}
                      onClick={() => {
                        closeTimeModal();
                        navigate(isPersonal ? '/my-tasks' : '/browse');
                      }}
                    >
                      {isPersonal ? 'Open My Picked Tasks' : 'Open Kanban Board'} <ArrowRight size={14} />
                    </button>
                    <button type="button" className="btn-secondary" onClick={closeTimeModal}>Close</button>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      <ShareIdeaModal
        isOpen={showIdeaModal}
        onClose={() => setShowIdeaModal(false)}
        currentUserName={currentUserName}
        onCreated={() => {
          showToast('Idea submitted for Ses Priye review! Points are awarded once accepted.', 'success');
          loadDashboard();
        }}
        onError={(msg) => showToast(msg, 'error')}
      />

      <Toast toast={toast} />
    </div>
  );
};

export default Dashboard;

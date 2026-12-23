import React, { useState, useEffect } from 'react';
import { MoreHorizontal, MessageSquare, User, X, Sparkles, Trash2, Plus, Users, ExternalLink } from 'lucide-react';
import { api } from '../api/client';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const BrowseRequests = () => {
  const { currentRole, currentUserName, user, selectedFy, isArchivedFy, ROLES } = useRole();

  const isCentralApprover =
    currentUserName?.toLowerCase() === 'ses priye' ||
    user?.email?.toLowerCase() === 'sespriye@kpmg.com';
  const [selectedTask, setSelectedTask] = useState(null);
  const [showAddTeammate, setShowAddTeammate] = useState(false);
  const [newMate, setNewMate] = useState({ name: '', share: '' });
  const [dupJustification, setDupJustification] = useState('');
  const [showPickAnyway, setShowPickAnyway] = useState(false);
  const [showFlagExisting, setShowFlagExisting] = useState(false);
  const [existingTeamDetails, setExistingTeamDetails] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const { toast, showToast } = useToast();
  
  // Filter States
  const [showMyBoard, setShowMyBoard] = useState(false);
  const [showMyTeamOnly, setShowMyTeamOnly] = useState(false);
  const [filterPriority, setFilterPriority] = useState('All');

  const [developers, setDevelopers] = useState([]);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    api.getRequests({ fy: selectedFy }).then(setTasks).catch(console.error);
    api.getUsers().then(users => setDevelopers(users.map(u => u.name))).catch(console.error);
  }, [selectedFy]);

  const replaceTask = (updatedTask) => {
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    if (selectedTask?.id === updatedTask.id) setSelectedTask(updatedTask);
  };

  const handlePickTask = async (justification = null) => {
    if (!selectedTask) return;
    try {
      const updated = await api.pickRequest(selectedTask.id, {
        developerName: currentUserName,
        dupJustification: justification,
      });
      replaceTask(updated);
      showToast(justification ? 'Task picked! Justification saved.' : `${selectedTask.id} picked!`);
      setSelectedTask(null);
      setShowPickAnyway(false);
      setDupJustification('');
    } catch (err) {
      showToast(err.message || 'Could not pick task', 'error');
    }
  };

  const handleApproveTask = async () => {
    if (!selectedTask) return;
    try {
      const updated = await api.approveRequest(selectedTask.id);
      replaceTask(updated);
      showToast(`${selectedTask.id} approved by Manager!`, 'success');
    } catch (err) {
      showToast(err.message || 'Approval failed', 'error');
    }
  };

  const handleRejectTask = async () => {
    if (!selectedTask) return;
    if (rejectReason.trim().length < 3) {
      showToast('Please enter a rejection reason (at least 3 characters).', 'warning');
      return;
    }
    try {
      const updated = await api.rejectRequest(selectedTask.id, rejectReason.trim());
      replaceTask(updated);
      showToast(`${selectedTask.id} rejected.`, 'warning');
      setSelectedTask(null);
      setShowRejectBox(false);
      setRejectReason('');
    } catch (err) {
      showToast(err.message || 'Rejection failed', 'error');
    }
  };

  const handleCloseDuplicate = async () => {
    if (!selectedTask) return;
    try {
      const updated = await api.closeDuplicate(selectedTask.id);
      replaceTask(updated);
      showToast(`${selectedTask.id} closed as duplicate.`, 'warning');
      setSelectedTask(null);
    } catch (err) {
      showToast(err.message || 'Failed to close duplicate', 'error');
    }
  };

  const handleRedirectExisting = async () => {
    if (!selectedTask || !existingTeamDetails.trim()) return;
    try {
      const updated = await api.redirectRequest(selectedTask.id, { redirectDetails: existingTeamDetails });
      replaceTask(updated);
      showToast('Request redirected to existing team.', 'info');
      setSelectedTask(null);
      setShowFlagExisting(false);
      setExistingTeamDetails('');
    } catch (err) {
      showToast(err.message || 'Redirect failed', 'error');
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (showMyBoard) {
      const isMine = t.team.some(m => m.name === currentUserName) || t.pickedBy === currentUserName;
      if (!isMine) return false;
    }
    if (showMyTeamOnly) {
      const isMyTeam = t.managerName?.toLowerCase() === currentUserName.toLowerCase();
      if (!isMyTeam) return false;
    }
    if (filterPriority !== 'All') {
      if (t.priority !== filterPriority) return false;
    }
    return true;
  });

  const columns = [
    { id: 'open', title: 'Open / Unassigned' },
    { id: 'picked', title: 'Picked / Planning' },
    { id: 'dev', title: 'Development' },
    { id: 'test', title: 'Testing / UAT' },
    { id: 'done', title: 'Completed' },
  ];

  const usedShares = (task) => task.team.reduce((sum, m) => sum + Number(m.share), 0);
  const remainingShare = (task) => 100 - usedShares(task);

  const handleAddTeammate = async () => {
    if (!newMate.name || !newMate.share || !selectedTask) return;
    const shareNum = Number(newMate.share);
    if (shareNum <= 0 || shareNum >= 100) return;

    try {
      const updatedTask = await api.addTeammate(selectedTask.id, { name: newMate.name, share: shareNum });
      replaceTask(updatedTask);
      setNewMate({ name: '', share: '' });
      setShowAddTeammate(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveTeammate = async (memberName) => {
    if (!selectedTask || memberName === selectedTask.pickedBy) return;
    try {
      const updatedTask = await api.removeTeammate(selectedTask.id, memberName);
      replaceTask(updatedTask);
    } catch (err) {
      console.error(err);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Critical': return 'badge-warning';
      case 'High': return 'badge-purple';
      case 'Medium': return 'badge-info';
      default: return 'badge-success';
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 8, color: 'var(--primary-blue)' }}>Browse Requests</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Pick tasks, manage development, and track progress.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <select 
            value={filterPriority} 
            onChange={(e) => setFilterPriority(e.target.value)}
            style={{ 
              padding: '6px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', 
              backgroundColor: filterPriority !== 'All' ? 'rgba(37,99,235,0.05)' : 'var(--card-white)', 
              color: filterPriority !== 'All' ? 'var(--primary-blue)' : 'var(--text-dark)',
              fontWeight: filterPriority !== 'All' ? 600 : 400,
              fontSize: '0.9rem', cursor: 'pointer' 
            }}
          >
            <option value="All">All Priorities</option>
            <option value="Critical">Critical Only</option>
            <option value="High">High Only</option>
            <option value="Medium">Medium Only</option>
          </select>
          {(currentRole === ROLES.LEADERSHIP || currentRole === ROLES.ADMIN) && (
            <button
              className={showMyTeamOnly ? "btn-primary" : "btn-secondary"}
              onClick={() => setShowMyTeamOnly(!showMyTeamOnly)}
            >
              {showMyTeamOnly ? "Viewing My Team" : "My Team"}
            </button>
          )}
          <button 
            className={showMyBoard ? "btn-primary" : "btn-secondary"} 
            onClick={() => setShowMyBoard(!showMyBoard)}
          >
            {showMyBoard ? "Viewing My Board" : "My Board"}
          </button>
        </div>
      </div>

      <div className="kanban-board">
        {columns.map(col => (
          <div key={col.id} className="kanban-column">
            <div className="kanban-column-header">
              <span>{col.title}</span>
              <span style={{ 
                backgroundColor: 'var(--border-color)', color: 'var(--text-muted)',
                padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem'
              }}>
                {filteredTasks.filter(t => t.status === col.id).length}
              </span>
            </div>
            
            <div className="kanban-cards">
              {filteredTasks.filter(t => t.status === col.id).map(task => (
                <div key={task.id} className="kanban-card" onClick={() => setSelectedTask(task)}
                  style={{ border: task.isPotentialDuplicate ? '1px solid rgba(231,76,60,0.4)' : undefined }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>{task.id}</span>
                    <button style={{ color: 'var(--text-muted)' }} onClick={(e) => e.stopPropagation()}><MoreHorizontal size={16} /></button>
                  </div>

                  {task.requestType === 'Enhancement Request' && (
                    <div style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 8,
                      backgroundColor: 'rgba(114, 19, 234, 0.08)', border: '1px solid rgba(114, 19, 234, 0.25)',
                      borderRadius: 6, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-purple)'
                    }}>
                      ✨ Enhancement {task.parentRequestCode ? `· ${task.parentRequestCode}` : ''}
                      {task.status === 'open' && task.targetDeveloper ? ` · Suggested: ${task.targetDeveloper}` : ''}
                    </div>
                  )}

                  {task.isPotentialDuplicate && task.duplicateOf && (
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8,
                      backgroundColor: 'rgba(231,76,60,0.08)', border: '1px solid rgba(231,76,60,0.25)',
                      borderRadius: 6, padding: '3px 8px', fontSize: '0.73rem', fontWeight: 600, color: '#C0392B'
                    }}>
                      ⚠️ Duplicate of <span style={{ textDecoration: 'underline', marginLeft: 2 }}>{task.duplicateOf}</span>
                    </div>
                  )}

                  <div className="card-title">{task.title}</div>
                  
                  {task.status === 'open' && task.isApproved && (
                    <div style={{ fontSize: '0.73rem', color: 'var(--success-green)', fontWeight: 600, marginBottom: 8 }}>
                      ✅ Approved
                    </div>
                  )}
                  {task.status === 'open' && task.isApproved === false && (
                    <div style={{ fontSize: '0.73rem', color: '#D68910', fontWeight: 600, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                      🔒 Awaiting
                    </div>
                  )}
                  
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                    <span className={`badge ${getPriorityColor(task.priority)}`}>{task.priority}</span>
                    {task.technologiesUsed && task.technologiesUsed.length > 0 ? (
                      <span className="badge badge-info">{task.technologiesUsed.join(', ')}</span>
                    ) : (
                      <span className="badge" style={{ backgroundColor: 'rgba(0,51,141,0.08)', color: 'var(--primary-blue)' }}>
                        {task.dept}
                      </span>
                    )}
                  </div>
                  
                  <div style={{ fontSize: '0.8rem', color: 'var(--success-green)', fontWeight: 500, marginBottom: 12 }}>
                    ~{task.hours} hrs/yr saved
                  </div>

                  <div className="card-meta">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                      <User size={14} /> 
                      {task.team.length > 0 ? task.team.map(m => m.name).join(', ') : 'Unassigned'}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}><MessageSquare size={14}/> 2</span>
                    </div>
                  </div>
                  
                  {col.id === 'open' && (
                    <button className="btn-primary" style={{ width: '100%', marginTop: 12, justifyContent: 'center' }} onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTask(task);
                    }}>
                      View Details
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Task Details Modal */}
      {selectedTask && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }} onClick={() => setSelectedTask(null)}>
          <div style={{
            backgroundColor: 'var(--card-white)', width: '680px', borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
            display: 'flex', flexDirection: 'column', maxHeight: '90vh',
            animation: 'fadeSlideUp 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>{selectedTask.id}</div>
                <h2 style={{ fontSize: '1.1rem', color: 'var(--primary-blue)', margin: 0 }}>{selectedTask.title}</h2>
              </div>
              <button onClick={() => setSelectedTask(null)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
            </div>

            <div style={{ padding: '16px 24px', overflowY: 'auto', maxHeight: '65vh' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <span className={`badge ${getPriorityColor(selectedTask.priority)}`}>Priority: {selectedTask.priority}</span>
                <span className="badge badge-info">Picked by: {selectedTask.pickedBy || 'Unassigned'}</span>
                <span className="badge badge-success">ROI: ~{selectedTask.hours} hrs/yr</span>
                {(selectedTask.approvedBy || selectedTask.managerName) && (
                  <span className="badge" style={{ backgroundColor: 'rgba(0,51,141,0.08)', color: 'var(--primary-blue)' }}>
                    Approver: {selectedTask.approvedBy || selectedTask.managerName}
                  </span>
                )}
              </div>

              {selectedTask.requestType === 'Enhancement Request' && (
                <div style={{
                  marginBottom: 14, padding: '10px 14px', borderRadius: 'var(--radius-md)',
                  backgroundColor: 'rgba(114, 19, 234, 0.06)', border: '1px solid rgba(114, 19, 234, 0.25)',
                  fontSize: '0.83rem', display: 'flex', flexDirection: 'column', gap: 4
                }}>
                  <div style={{ fontWeight: 700, color: 'var(--accent-purple)' }}>
                    ✨ Enhancement Request {selectedTask.parentRequestCode ? `(Base Project: ${selectedTask.parentRequestCode})` : ''}
                  </div>
                  {selectedTask.targetDeveloper && (
                    <div><strong>Suggested Developer (Original Author):</strong> {selectedTask.targetDeveloper}</div>
                  )}
                  {selectedTask.whyNotEnough && (
                    <div><strong>Requested Change / Why Needed:</strong> {selectedTask.whyNotEnough}</div>
                  )}
                </div>
              )}

              <h3 style={{ fontSize: '0.95rem', marginBottom: 6, color: 'var(--text-dark)' }}>Problem Description</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 16, padding: 12, backgroundColor: 'var(--bg-color)', borderRadius: 'var(--radius-md)' }}>
                "{selectedTask.desc}"
              </p>

              {/* Copilot Insights */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, color: 'var(--accent-purple)', fontSize: '0.88rem', fontWeight: 600 }}>
                <Sparkles size={14} /> Copilot Insights
              </div>
              <div style={{
                backgroundColor: 'rgba(114, 19, 234, 0.04)', borderLeft: '3px solid var(--accent-purple)',
                padding: '10px 14px', borderRadius: '0 var(--radius-md) var(--radius-md) 0',
                display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, fontSize: '0.82rem'
              }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>
                    {selectedTask.technologiesUsed?.length > 0 ? 'Technologies Used' : 'Suggested Tech'}
                  </div>
                  <div style={{ fontWeight: 600, color: 'var(--primary-blue)' }}>
                    {selectedTask.technologiesUsed?.length > 0
                      ? selectedTask.technologiesUsed.join(', ')
                      : (selectedTask.status === 'open'
                          ? 'TBD (Developer will select)'
                          : (selectedTask.aiTech || selectedTask.category))}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>Complexity</div>
                  <div style={{ fontWeight: 600 }}>{selectedTask.aiComp}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>Timeline</div>
                  <div style={{ fontWeight: 600 }}>{selectedTask.aiTime}</div>
                </div>
              </div>

              {/* Submission Details Grid */}
              <div style={{ marginTop: 14, border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden', fontSize: '0.82rem' }}>
                <div style={{ padding: '8px 14px', backgroundColor: 'var(--bg-color)', borderBottom: '1px solid var(--border-color)', fontWeight: 700, color: 'var(--text-dark)', fontSize: '0.83rem' }}>
                  📋 Submission Details (from requester)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
                  {[  
                    { label: 'Department', value: selectedTask.dept },
                    { label: 'Frequency', value: selectedTask.frequency },
                    { label: 'Time Before Automation', value: selectedTask.timeBefore },
                    { label: 'Expected Time After', value: selectedTask.timeAfter },
                  ].map((item, i) => (
                    <div key={i} style={{ padding: '8px 14px', borderBottom: '1px solid var(--border-color)', borderRight: i % 2 === 0 ? '1px solid var(--border-color)' : 'none' }}>
                      <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>{item.label}</div>
                      <div style={{ fontWeight: 600 }}>{item.value || '—'}</div>
                    </div>
                  ))}
                </div>
                <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>💡 Ideal Solution (suggested by user)</div>
                  <div style={{ fontWeight: 500 }}>{selectedTask.idealSolution || '—'}</div>
                </div>
                <div style={{ padding: '8px 14px' }}>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>✅ Expected Benefits</div>
                  <div style={{ fontWeight: 500 }}>{selectedTask.benefits || '—'}</div>
                </div>
              </div>

              {/* Co-Owners / Assigned Team Section - Only for picked tasks */}
              {selectedTask.status !== 'open' && (
                <div style={{ marginTop: 24, border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  
                  {/* Section Header */}
                  <div style={{ padding: '12px 16px', backgroundColor: 'var(--bg-color)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '0.95rem', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Users size={15} /> Assigned Team & Points Share
                    </h3>
                    {/* Only Lead can Add Teammate — always visible to lead */}
                    {selectedTask.pickedBy === currentUserName && (
                      <button 
                        className="btn-secondary" 
                        style={{ fontSize: '0.75rem', padding: '4px 12px', display: 'flex', alignItems: 'center', gap: 4 }}
                        onClick={() => { setShowAddTeammate(!showAddTeammate); setNewMate({ name: '', share: '' }); }}
                      >
                        <Plus size={12} /> {showAddTeammate ? 'Cancel' : 'Add Teammate'}
                      </button>
                    )}
                  </div>

                  {/* Team members list */}
                  <div style={{ padding: 16 }}>
                    {selectedTask.team.map((member, i) => (
                      <div key={i} style={{ 
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '8px 12px', marginBottom: 8, borderRadius: 'var(--radius-md)',
                        backgroundColor: member.name === currentUserName ? 'rgba(37,99,235,0.05)' : 'var(--bg-color)',
                        border: `1px solid ${member.name === currentUserName ? 'var(--primary-blue)' : 'var(--border-color)'}`
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--success-green)' }}></div>
                          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{member.name}</span>
                          {member.name === selectedTask.pickedBy && (
                            <span style={{ fontSize: '0.7rem', backgroundColor: 'rgba(37,99,235,0.1)', color: 'var(--primary-blue)', padding: '1px 6px', borderRadius: 8, fontWeight: 600 }}>Lead</span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 700, color: 'var(--success-green)', fontSize: '1rem' }}>{member.share}%</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              ~{Math.round(selectedTask.hours * member.share / 100)} pts earned
                            </div>
                          </div>
                          {/* Remove button - only Lead can remove, and can't remove themselves */}
                          {selectedTask.pickedBy === currentUserName && member.name !== currentUserName && (
                            <button onClick={() => handleRemoveTeammate(member.name)} style={{ color: '#E74C3C', background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Remaining share indicator */}
                    {remainingShare(selectedTask) > 0 && (
                      <div style={{ textAlign: 'center', padding: '6px', fontSize: '0.78rem', color: '#E74C3C', borderTop: '1px dashed var(--border-color)', marginTop: 8 }}>
                        ⚠️ {remainingShare(selectedTask)}% unallocated
                      </div>
                    )}

                    {/* Add Teammate Form */}
                    {showAddTeammate && selectedTask.pickedBy === currentUserName && (
                      <div style={{ marginTop: 12, padding: 12, backgroundColor: 'rgba(37,99,235,0.04)', border: '1px solid var(--primary-blue)', borderRadius: 'var(--radius-md)' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 10, color: 'var(--primary-blue)' }}>+ Add New Teammate</div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                          <div style={{ flex: 2 }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>Select Developer / Designer</div>
                            <select 
                              value={newMate.name} 
                              onChange={e => setNewMate({ ...newMate, name: e.target.value })}
                              style={{ width: '100%', padding: '6px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.85rem', backgroundColor: 'var(--card-white)' }}
                            >
                              <option value="">-- Select Person --</option>
                              {developers.filter(d => !selectedTask.team.find(m => m.name === d)).map(d => (
                                <option key={d} value={d}>{d}</option>
                              ))}
                            </select>
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>Their Share %</div>
                            <input 
                              type="number" 
                              min="1" 
                              max="99"
                              placeholder="e.g. 30"
                              value={newMate.share}
                              onChange={e => setNewMate({ ...newMate, share: e.target.value })}
                              style={{ width: '100%', padding: '6px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                            />
                          </div>
                          <button 
                            className="btn-primary"
                            style={{ padding: '7px 16px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
                            onClick={handleAddTeammate}
                          >
                            Confirm
                          </button>
                        </div>
                        {newMate.share && (() => {
                          const leadShare = selectedTask.team.find(m => m.name === selectedTask.pickedBy)?.share || 0;
                          const newLeadShare = leadShare - Number(newMate.share);
                          return newLeadShare < 1 ? (
                            <div style={{ color: '#E74C3C', fontSize: '0.75rem', marginTop: 6 }}>⚠️ Max allowed: {leadShare - 1}%</div>
                          ) : (
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 6 }}>Your share: {leadShare}% → {newLeadShare}%</div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer with Duplicate Actions & Justification */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              
              {/* Duplicate Text & Justification Input */}
              {selectedTask.status === 'open' && selectedTask.isPotentialDuplicate && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    🤖 <strong style={{ color: '#C0392B' }}>Duplicate Detected:</strong> Matches existing request
                    <span style={{ color: '#C0392B', fontWeight: 700, marginLeft: 4 }}>
                      {selectedTask.duplicateOf || 'an existing project'}
                    </span>
                  </div>
                  
                  {showPickAnyway && (
                    <div style={{ marginTop: 4 }}>
                      <textarea
                        rows={2}
                        placeholder="Why are you picking this despite the duplicate flag? (mandatory)"
                        value={dupJustification}
                        onChange={e => setDupJustification(e.target.value)}
                        style={{
                          width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                          border: '1px solid #E74C3C', fontSize: '0.83rem', resize: 'none',
                          fontFamily: 'inherit', boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Flag Existing Form — Ses Priye only */}
              {selectedTask.status === 'open' && isCentralApprover && showFlagExisting && (
                <div style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    🛑 <strong style={{ color: '#D68910' }}>Flag as Existing Solution:</strong> If another team already built this, provide details so we can redirect the user.
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Which team has this? Please provide any link or contact info..."
                    value={existingTeamDetails}
                    onChange={e => setExistingTeamDetails(e.target.value)}
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                      border: '1px solid #D68910', fontSize: '0.83rem', resize: 'none',
                      fontFamily: 'inherit', boxSizing: 'border-box'
                    }}
                  />
                </div>
              )}

              {/* Rejection Reason Form — Ses Priye only */}
              {selectedTask.status === 'open' && isCentralApprover && showRejectBox && (
                <div style={{ marginBottom: 8, padding: 12, borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(231,76,60,0.06)', border: '1px solid rgba(231,76,60,0.35)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#C0392B' }}>
                    Rejection Reason <span style={{ color: '#E74C3C' }}>*</span>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Enter reason for rejecting this request (min 3 characters)..."
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    autoFocus
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                      border: '1px solid #E74C3C', fontSize: '0.83rem', resize: 'none',
                      fontFamily: 'inherit', boxSizing: 'border-box'
                    }}
                  />
                </div>
              )}

              {/* Footer Buttons (All in one row) */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn-secondary" onClick={() => { setSelectedTask(null); setShowPickAnyway(false); setDupJustification(''); setShowFlagExisting(false); setExistingTeamDetails(''); setShowRejectBox(false); setRejectReason(''); }}>Close</button>

                {!isArchivedFy && selectedTask.status === 'open' && selectedTask.isApproved === false && (
                  isCentralApprover ? (
                    showRejectBox ? (
                      <>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => { setShowRejectBox(false); setRejectReason(''); }}
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          disabled={rejectReason.trim().length < 3}
                          onClick={handleRejectTask}
                          style={{
                            backgroundColor: '#E74C3C', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
                            padding: '7px 16px', fontWeight: 700, fontSize: '0.84rem',
                            cursor: rejectReason.trim().length >= 3 ? 'pointer' : 'not-allowed',
                            opacity: rejectReason.trim().length >= 3 ? 1 : 0.5,
                          }}
                        >
                          Confirm Reject
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setShowRejectBox(true)}
                          style={{ backgroundColor: 'transparent', color: '#E74C3C', border: '1px solid #E74C3C', borderRadius: 'var(--radius-sm)', padding: '7px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
                        >
                          ✕ Reject
                        </button>
                      {selectedTask.isPotentialDuplicate ? (
                        <button
                          style={{
                            backgroundColor: '#E74C3C', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
                            padding: '7px 16px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5
                          }}
                          onClick={handleCloseDuplicate}
                        >
                          <X size={14} /> Close as Duplicate
                        </button>
                      ) : showFlagExisting ? (
                        <button
                          disabled={!existingTeamDetails.trim()}
                          onClick={handleRedirectExisting}
                          className="btn-primary"
                          style={{ fontSize: '0.82rem', opacity: existingTeamDetails.trim() ? 1 : 0.5, backgroundColor: '#D68910', borderColor: '#D68910' }}
                        >
                          Confirm Redirect
                        </button>
                      ) : (
                        <button
                          style={{
                            backgroundColor: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-color)',
                            borderRadius: 'var(--radius-sm)', padding: '7px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer'
                          }}
                          onClick={() => setShowFlagExisting(true)}
                        >
                          Redirect / Already Exists
                        </button>
                      )}
                      <button
                        onClick={handleApproveTask}
                        className="btn-primary"
                        style={{ backgroundColor: 'var(--success-green)', fontSize: '0.84rem' }}
                      >
                        ✓ Approve Request
                      </button>
                    </>
                    )
                  ) : (
                    <button className="btn-primary" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }}>
                      🔒 Only Ses Priye Can Approve
                    </button>
                  )
                )}

                {!isArchivedFy && selectedTask.status === 'open' && selectedTask.isApproved && selectedTask.isPotentialDuplicate && !showPickAnyway && (
                  <>
                    <button
                      style={{
                        backgroundColor: 'transparent', color: 'var(--primary-blue)', border: '1px solid var(--primary-blue)',
                        borderRadius: 'var(--radius-sm)', padding: '7px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer'
                      }}
                      onClick={() => setShowPickAnyway(true)}
                    >
                      Pick Anyway
                    </button>
                    {isCentralApprover && (
                      <button
                        style={{
                          backgroundColor: '#E74C3C', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
                          padding: '7px 16px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5
                        }}
                        onClick={handleCloseDuplicate}
                      >
                        <X size={14} /> Close as Duplicate
                      </button>
                    )}
                  </>
                )}

                {!isArchivedFy && selectedTask.status === 'open' && selectedTask.isApproved && selectedTask.isPotentialDuplicate && showPickAnyway && (
                  <button
                    disabled={!dupJustification.trim()}
                    onClick={() => handlePickTask(dupJustification)}
                    className="btn-primary"
                    style={{ fontSize: '0.82rem', opacity: dupJustification.trim() ? 1 : 0.5 }}
                  >
                    Confirm Pick
                  </button>
                )}

                {!isArchivedFy && selectedTask.status === 'open' && selectedTask.isApproved && !selectedTask.isPotentialDuplicate && (
                  isCentralApprover && showFlagExisting ? (
                    <button
                      disabled={!existingTeamDetails.trim()}
                      onClick={handleRedirectExisting}
                      className="btn-primary"
                      style={{ fontSize: '0.82rem', opacity: existingTeamDetails.trim() ? 1 : 0.5, backgroundColor: '#D68910', borderColor: '#D68910' }}
                    >
                      Confirm Redirect
                    </button>
                  ) : (
                    <>
                      {isCentralApprover && (
                        <button
                          style={{
                            backgroundColor: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-color)',
                            borderRadius: 'var(--radius-sm)', padding: '7px 14px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer'
                          }}
                          onClick={() => setShowFlagExisting(true)}
                        >
                          Redirect / Already Exists
                        </button>
                      )}
                      <button className="btn-primary" onClick={() => handlePickTask(null)}>Pick This Task</button>
                    </>
                  )
                )}
                
                {selectedTask.status !== 'open' && (
                  selectedTask.status === 'done' && selectedTask.projectUrl ? (
                    <a
                      href={selectedTask.projectUrl.startsWith('http') ? selectedTask.projectUrl : `https://${selectedTask.projectUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary"
                      style={{ backgroundColor: 'var(--success-green)', textDecoration: 'none' }}
                    >
                      <ExternalLink size={15} /> Open Project URL
                    </a>
                  ) : (
                    <button className="btn-primary" disabled style={{ opacity: 0.6 }}>Already Assigned</button>
                  )
                )}
              </div>
            </div>

          </div>
        </div>
      )}
      <Toast toast={toast} />

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeSlideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default BrowseRequests;

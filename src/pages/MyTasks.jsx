import React, { useState, useMemo } from 'react';
import { Wrench, Users, Save, Lock, CheckCircle2 } from 'lucide-react';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const TECH_OPTIONS = ['Power Apps', 'Power Automate', 'SharePoint', 'Copilot', '.NET Core', 'SQL', 'Azure', 'Excel', 'VBA/VSTO', 'React'];

const MyTasks = () => {
  const { requests, users, currentUser, updateTaskProgress, isArchivedFy } = useRole();
  const { toast, showToast } = useToast();

  const myTasks = useMemo(() => {
    return requests.filter(r => {
      const isLead = r.pickedByEmail === currentUser?.email;
      const isMember = (r.teamSplits || []).some(m => m.email === currentUser?.email);
      return (isLead || isMember) && r.status !== 'declined';
    });
  }, [requests, currentUser]);

  const [selectedId, setSelectedId] = useState(null);
  const [drafts, setDrafts] = useState({});

  const activeTask = useMemo(() => {
    if (myTasks.length === 0) return null;
    return myTasks.find(t => t.id === selectedId) || myTasks[0];
  }, [myTasks, selectedId]);

  const getDraft = (req) => {
    return drafts[req.id] || {
      status: req.status,
      progress: req.progress || 0,
      timeAfterHrs: req.timeAfterHrs ?? 0,
      technologiesUsed: req.technologiesUsed || [],
      projectUrl: req.projectUrl || '',
      progressNotes: req.progressNotes || '',
      collaboratorEmails: (req.teamSplits || []).map(m => m.email),
    };
  };

  const setField = (req, field, value) => {
    const base = getDraft(req);
    setDrafts(prev => ({
      ...prev,
      [req.id]: { ...base, [field]: value },
    }));
  };

  const toggleTech = (req, tech) => {
    const base = getDraft(req);
    const exists = base.technologiesUsed.includes(tech);
    const next = exists ? base.technologiesUsed.filter(t => t !== tech) : [...base.technologiesUsed, tech];
    setField(req, 'technologiesUsed', next);
  };

  const toggleCollaborator = (req, email) => {
    if (email === req.pickedByEmail) return;
    const base = getDraft(req);
    const exists = base.collaboratorEmails.includes(email);
    const next = exists
      ? base.collaboratorEmails.filter(e => e !== email)
      : [...base.collaboratorEmails, email];
    setField(req, 'collaboratorEmails', next);
  };

  const handleSave = (req) => {
    const draft = getDraft(req);
    const res = updateTaskProgress(req.id, draft);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`${req.id} updated!`, 'success');
  };

  const potentialCollaborators = useMemo(() => {
    return users.filter(u => u.role === 'Developer' || u.role === 'Approver');
  }, [users]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: 'calc(100vh - 128px)', minHeight: 520 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', margin: '0 0 2px', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Wrench size={22} /> My Picked Tasks &amp; Team Collaboration
        </h1>
        <p style={{ color: '#64748b', margin: 0, fontSize: '0.86rem' }}>
          Select a task on the left to update status, URL, and teammates. <strong>Only Ses Priye sets each member&apos;s % work share.</strong>
        </p>
      </div>

      {myTasks.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: '#64748b', fontSize: '0.88rem' }}>
          You have no picked tasks in this Financial Year. Open <strong>Browse Requests</strong> to pick an approved request.
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '0.75fr 1.25fr', gap: 18 }}>
          {/* Left Task Selector List */}
          <div className="card" style={{ padding: 14, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {myTasks.map(req => {
              const selected = activeTask?.id === req.id;
              return (
                <div
                  key={req.id}
                  onClick={() => setSelectedId(req.id)}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: selected ? '2px solid #00338d' : '1px solid #dfe1e6',
                    background: selected ? '#eff6ff' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: '#00338d' }}>
                    <span>{req.id} · {req.dept}</span>
                    <span>{req.progress || 0}%</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', margin: '4px 0' }}>{req.title}</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    ~{req.hoursSaved} hrs/yr · {(req.teamSplits || []).length} team member(s)
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Task Editor Card (Fits Cleanly without Page Scroll) */}
          {activeTask && (() => {
            const draft = getDraft(activeTask);
            const hasMultiTeam = draft.collaboratorEmails.length > 1;
            const pendingSplit = (activeTask.teamSplits || []).some(m => m.sharePct === null) || !activeTask.splitApprovedBySes;

            return (
              <div className="card" style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#00338d' }}>
                      {activeTask.id} · Requested by {activeTask.submittedBy}
                    </div>
                    <h2 style={{ margin: '2px 0 4px', fontSize: '1.12rem', color: '#0f172a' }}>{activeTask.title}</h2>
                    <div style={{ fontSize: '0.8rem', color: '#475569' }}>{activeTask.desc}</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Annual Impact</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#098e7e' }}>~{activeTask.hoursSaved} hrs/yr</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Status</label>
                    <select
                      disabled={isArchivedFy}
                      value={draft.status}
                      onChange={(e) => setField(activeTask, 'status', e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                    >
                      <option value="picked">Picked</option>
                      <option value="dev">In Dev</option>
                      <option value="test">Testing</option>
                      <option value="done">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Progress ({draft.progress}%)</label>
                    <input
                      disabled={isArchivedFy}
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={draft.progress}
                      onChange={(e) => setField(activeTask, 'progress', Number(e.target.value))}
                      style={{ width: '100%', marginTop: 8 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Hrs After Auto</label>
                    <input
                      disabled={isArchivedFy}
                      type="number"
                      min="0"
                      step="0.05"
                      value={draft.timeAfterHrs}
                      onChange={(e) => setField(activeTask, 'timeAfterHrs', e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Deployed URL</label>
                    <input
                      disabled={isArchivedFy}
                      type="text"
                      value={draft.projectUrl}
                      onChange={(e) => setField(activeTask, 'projectUrl', e.target.value)}
                      placeholder="https://..."
                      style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Latest Status Note
                  </label>
                  <input
                    disabled={isArchivedFy}
                    type="text"
                    value={draft.progressNotes}
                    onChange={(e) => setField(activeTask, 'progressNotes', e.target.value)}
                    placeholder="What did you complete or what is pending?"
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                  />
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 6 }}>Technologies Used</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {TECH_OPTIONS.map(tech => {
                      const active = draft.technologiesUsed.includes(tech);
                      return (
                        <button
                          key={tech}
                          type="button"
                          disabled={isArchivedFy}
                          onClick={() => toggleTech(activeTask, tech)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            border: active ? '1px solid #00338d' : '1px solid #cbd5e1',
                            background: active ? '#00338d' : '#fff',
                            color: active ? '#fff' : '#475569',
                          }}
                        >
                          {tech}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Collaborators WITHOUT % Editing */}
                <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Users size={15} color="#00338d" /> Add Collaborators (Optional)
                    </div>
                    <div style={{ fontSize: '0.73rem', fontWeight: 600, color: '#92400e', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Lock size={13} /> % Work Share is set only by Ses Priye
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                    {potentialCollaborators.map(member => {
                      const selected = draft.collaboratorEmails.includes(member.email);
                      const isLead = member.email === activeTask.pickedByEmail;
                      return (
                        <button
                          key={member.email}
                          type="button"
                          disabled={isArchivedFy || isLead}
                          onClick={() => toggleCollaborator(activeTask, member.email)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 8,
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            border: selected ? '1px solid #00338d' : '1px solid #cbd5e1',
                            background: selected ? '#eff6ff' : '#fff',
                            color: selected ? '#00338d' : '#475569',
                            cursor: isLead ? 'default' : 'pointer',
                          }}
                        >
                          {member.name}{isLead ? ' (Lead)' : ''}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    {(activeTask.teamSplits || []).map(m => (
                      <span
                        key={m.email}
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: m.sharePct === null ? '#fef3c7' : '#dcfce7',
                          color: m.sharePct === null ? '#92400e' : '#166534',
                        }}
                      >
                        {m.name}: {m.sharePct === null ? 'Pending Ses Split' : `${m.sharePct}% (Approved)`}
                      </span>
                    ))}
                    {hasMultiTeam && pendingSplit && (
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        Saving teammates alerts Ses Priye to assign the 100% split.
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
                  <button type="button" disabled={isArchivedFy} onClick={() => handleSave(activeTask)} className="btn-primary">
                    {draft.status === 'done' ? <CheckCircle2 size={15} /> : <Save size={15} />}
                    Save Task Update
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
};

export default MyTasks;

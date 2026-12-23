import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertCircle, X, Save, ExternalLink } from 'lucide-react';
import { api } from '../api/client';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const MyTasks = () => {
  const { currentUserName, selectedFy, isArchivedFy } = useRole();
  const [tasks, setTasks] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [progress, setProgress] = useState(60);
  const [taskStatus, setTaskStatus] = useState('dev');
  const [comments, setComments] = useState('');
  const [timeAfterHrs, setTimeAfterHrs] = useState('');
  const [selectedTechs, setSelectedTechs] = useState([]);
  const [projectUrl, setProjectUrl] = useState('');
  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeUrl, setCompleteUrl] = useState('');
  const { toast, showToast } = useToast();

  const freqMultiplier = { 'Daily': 250, 'Weekly': 52, 'Monthly': 12, 'Ad-hoc': 1 };

  const getStatusLabel = (status) => {
    if (status === 'done') return 'Completed';
    if (status === 'test') return 'Testing / UAT';
    if (status === 'dev') return 'In Development';
    return 'Picked / Planning';
  };

  const formatActivityTime = (isoValue, fallbackLabel) => {
    if (!isoValue) return fallbackLabel || 'Recently';
    const d = new Date(isoValue);
    if (Number.isNaN(d.getTime())) return fallbackLabel || 'Recently';
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const recentTaskActivities = [...tasks]
    .sort((a, b) => {
      const timeA = new Date(a.lastUpdatedAt || a.submittedAt || 0).getTime() || 0;
      const timeB = new Date(b.lastUpdatedAt || b.submittedAt || 0).getTime() || 0;
      if (timeB !== timeA) return timeB - timeA;
      return (b.dbId || 0) - (a.dbId || 0);
    })
    .slice(0, 5);

  useEffect(() => {
    api.getRequests({ pickedBy: currentUserName, fy: selectedFy })
      .then(setTasks)
      .catch(console.error);
  }, [currentUserName, selectedFy]);

  const openModalFor = (task) => {
    setActiveTask(task);
    setProgress(task.progress ?? 50);
    setTaskStatus(task.status === 'open' ? 'picked' : task.status);
    setComments(task.progressNotes || '');
    setTimeAfterHrs(task.timeAfterHrs != null ? String(task.timeAfterHrs) : '');
    const isPlaceholderCat = !task.category || ['Pending Tech', 'TBD', 'TBD (Dev to select)'].includes(task.category);
    setSelectedTechs(task.technologiesUsed?.length ? task.technologiesUsed : (isPlaceholderCat ? [] : [task.category]));
    setProjectUrl(task.projectUrl || '');
    setShowProgressModal(true);
  };

  const timeBeforeHrs = activeTask?.timeBeforeHrs || 5;
  const frequency = activeTask?.frequency || 'Monthly';
  const netSaving = timeAfterHrs !== '' ? (timeBeforeHrs - parseFloat(timeAfterHrs)).toFixed(1) : null;
  const annualSaved = netSaving && parseFloat(netSaving) > 0
    ? (parseFloat(netSaving) * (freqMultiplier[frequency] || 0)).toFixed(0) : null;

  const handleSave = async () => {
    if (!activeTask) return;
    try {
      const updated = await api.updateProgress(activeTask.id, {
        status: taskStatus,
        progress: Number(progress),
        technologiesUsed: selectedTechs,
        timeAfterHrs: timeAfterHrs !== '' ? parseFloat(timeAfterHrs) : null,
        progressNotes: comments,
        projectUrl: projectUrl.trim(),
      });
      const enriched = {
        ...updated,
        lastUpdatedAt: updated.lastUpdatedAt || new Date().toISOString(),
        lastUpdatedBy: updated.lastUpdatedBy || currentUserName,
        lastActivitySummary: updated.lastActivitySummary || `Updated to ${getStatusLabel(updated.status)} (${updated.progress}%)${comments.trim() ? ` — ${comments.trim()}` : ''}`,
      };
      setTasks(prev => prev.map(t => t.id === enriched.id ? enriched : t));
      setShowProgressModal(false);
      showToast(`${enriched.id} updated in SQLite!`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update task.', 'error');
    }
  };

  const openCompleteModal = (task) => {
    setCompleteTarget(task);
    setCompleteUrl(task.projectUrl || '');
  };

  const handleConfirmComplete = async () => {
    if (!completeTarget) return;
    try {
      const updated = await api.updateProgress(completeTarget.id, {
        status: 'done',
        progress: 100,
        technologiesUsed: completeTarget.technologiesUsed?.length
          ? completeTarget.technologiesUsed
          : (completeTarget.category && !['Pending Tech', 'TBD', 'TBD (Dev to select)'].includes(completeTarget.category)
              ? [completeTarget.category]
              : []),
        timeAfterHrs: completeTarget.timeAfterHrs ?? 0.25,
        progressNotes: completeTarget.progressNotes || 'Completed and deployed',
        projectUrl: completeUrl.trim(),
      });
      const enriched = {
        ...updated,
        lastUpdatedAt: updated.lastUpdatedAt || new Date().toISOString(),
        lastUpdatedBy: updated.lastUpdatedBy || currentUserName,
        lastActivitySummary: updated.lastActivitySummary || `Updated to Completed (100%)${completeTarget.progressNotes ? ` — ${completeTarget.progressNotes}` : ' — Completed and deployed'}`,
      };
      setTasks(prev => prev.map(t => t.id === enriched.id ? enriched : t));
      setCompleteTarget(null);
      setCompleteUrl('');
      showToast(`${enriched.id} marked Completed & points awarded!`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to complete task.', 'error');
    }
  };

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: 8, color: 'var(--primary-blue)' }}>My Picked Tasks</h1>
        <p style={{ color: 'var(--text-muted)' }}>Update progress and ROI details for tasks assigned to {currentUserName}.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(290px, 1fr)', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {tasks.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 36 }}>
              No tasks picked by {currentUserName} yet. Visit <strong>Browse Requests</strong> to pick a task.
            </div>
          ) : (
            tasks.map(task => (
              <div key={task.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>{task.id}</span>
                      {task.requestType === 'Enhancement Request' && (
                        <span style={{
                          fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                          backgroundColor: 'rgba(114, 19, 234, 0.1)', color: 'var(--accent-purple)'
                        }}>
                          ✨ Enhancement {task.parentRequestCode ? `of ${task.parentRequestCode}` : ''}
                        </span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.2rem', marginTop: 4 }}>{task.title}</h3>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Requested by <strong>{task.submittedBy}</strong> ({task.dept})
                    </div>
                  </div>
                  <span className={`badge ${
                    task.status === 'done' ? 'badge-success' :
                    task.status === 'test' ? 'badge-warning' :
                    task.status === 'dev' ? 'badge-info' : 'badge-primary'
                  }`}>
                    {task.status === 'done' ? 'Completed' :
                     task.status === 'test' ? 'Testing / UAT' :
                     task.status === 'dev' ? 'In Development' : 'Picked / Planning'}
                  </span>
                </div>

                <p style={{ fontSize: '0.9rem', color: 'var(--text-dark)', marginBottom: task.whyNotEnough ? 12 : 16 }}>
                  {task.desc}
                </p>

                {task.requestType === 'Enhancement Request' && task.whyNotEnough && (
                  <div style={{
                    marginBottom: 16, padding: '10px 12px', borderRadius: 8,
                    backgroundColor: 'rgba(114, 19, 234, 0.05)', border: '1px solid rgba(114, 19, 234, 0.2)',
                    fontSize: '0.84rem', color: 'var(--text-dark)'
                  }}>
                    <strong style={{ color: 'var(--accent-purple)' }}>Requested Changes:</strong> {task.whyNotEnough}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: task.projectUrl ? 14 : 24 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <span style={{ fontWeight: 600 }}>Progress: {task.progress}%</span>
                    <span style={{ color: 'var(--text-muted)' }}>Target: {task.deadline}</span>
                  </div>
                  <div style={{ height: 8, backgroundColor: 'var(--border-color)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${task.progress}%`, height: '100%', backgroundColor: task.status === 'done' ? 'var(--success-green)' : 'var(--primary-blue)' }}></div>
                  </div>
                </div>

                {task.projectUrl && (
                  <div style={{ marginBottom: 16 }}>
                    <a
                      href={task.projectUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-blue)',
                        padding: '5px 10px', borderRadius: 6, backgroundColor: 'rgba(0,51,141,0.06)',
                        textDecoration: 'none',
                      }}
                    >
                      <ExternalLink size={13} /> Deployed Project URL
                    </a>
                  </div>
                )}

                {!isArchivedFy && (
                <div style={{ display: 'flex', gap: 12 }}>
                  <button className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => openModalFor(task)}>
                    Update Progress
                  </button>
                  {task.status !== 'done' && (
                    <button
                      className="btn-secondary"
                      style={{ backgroundColor: 'var(--success-green)', color: 'white', border: 'none' }}
                      onClick={() => openCompleteModal(task)}
                    >
                      <CheckCircle size={16} /> Mark Complete
                    </button>
                  )}
                </div>
                )}
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Upcoming Deadlines</h3>
            {tasks.filter(t => t.status !== 'done').length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                No upcoming deadlines — all picked tasks are completed.
              </div>
            ) : (
              tasks.filter(t => t.status !== 'done').map(task => (
                <div key={task.id} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: 'rgba(243, 156, 18, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F39C12', flexShrink: 0 }}>
                    <Clock size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{task.id}: {task.title}</div>
                    <div style={{ fontSize: '0.8rem', color: '#F39C12', fontWeight: 600 }}>Target: {task.deadline}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Recent Activity</h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Last Updates</span>
            </div>
            {recentTaskActivities.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                No task updates recorded yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {recentTaskActivities.map((task, idx) => {
                  const statusLabel = getStatusLabel(task.status);
                  const summary = task.lastActivitySummary
                    || `${statusLabel} (${task.progress}%)${task.progressNotes ? ` — ${task.progressNotes}` : ''}`;
                  return (
                    <div
                      key={task.id}
                      onClick={() => openModalFor(task)}
                      title="Click to view or update this task"
                      style={{
                        display: 'flex',
                        gap: 12,
                        cursor: 'pointer',
                        borderBottom: idx === recentTaskActivities.length - 1 ? 'none' : '1px solid var(--border-color)',
                        paddingBottom: idx === recentTaskActivities.length - 1 ? 0 : 14,
                      }}
                    >
                      <div style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        backgroundColor: 'var(--bg-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        {task.status === 'done' ? (
                          <CheckCircle size={18} color="var(--success-green)" />
                        ) : task.status === 'dev' || task.status === 'test' ? (
                          <Clock size={18} color="var(--secondary-blue)" />
                        ) : (
                          <AlertCircle size={18} color="var(--accent-purple)" />
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {task.id}: {task.title}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dark)', marginTop: 2, wordBreak: 'break-word' }}>
                          {summary}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          {task.lastUpdatedBy || task.pickedBy || currentUserName} • {formatActivityTime(task.lastUpdatedAt || task.submittedAt, task.date)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Update Progress Modal */}
      {showProgressModal && activeTask && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }} onClick={() => setShowProgressModal(false)}>
          <div style={{
            backgroundColor: 'var(--card-white)', width: '500px', borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
            display: 'flex', flexDirection: 'column', maxHeight: '90vh',
            animation: 'fadeSlideUp 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>

            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--primary-blue)', margin: 0 }}>Update {activeTask.id} Progress</h2>
              <button onClick={() => setShowProgressModal(false)} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            <div style={{ padding: '24px', overflowY: 'auto' }}>
              <div className="form-group" style={{ marginBottom: 24 }}>
                <label className="form-label" style={{ fontSize: '0.95rem', marginBottom: 8 }}>Current Status</label>
                <select
                  className="form-control"
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value)}
                  style={{ fontSize: '0.9rem', width: '100%' }}
                >
                  <option value="picked">Picked / Planning Phase</option>
                  <option value="dev">In Development</option>
                  <option value="test">Testing / UAT</option>
                  <option value="done">Completed & Deployed</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <label className="form-label" style={{ fontSize: '0.95rem', margin: 0 }}>Completion Progress</label>
                  <span style={{ fontWeight: 600, color: 'var(--primary-blue)' }}>{progress}%</span>
                </div>
                <input
                  type="range"
                  min="0" max="100" step="5"
                  value={progress}
                  onChange={(e) => setProgress(e.target.value)}
                  style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--primary-blue)' }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label" style={{ fontSize: '0.95rem', marginBottom: 8 }}>Technologies Used <span style={{ color: '#E74C3C' }}>*</span></label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {Array.from(new Set([
                    'Power Automate', 'Power Apps', 'Power BI', 'React', 'Vue.js',
                    'SharePoint', 'AI Builder', 'Copilot', '.NET Core', 'SQL',
                    'Azure', 'PPT', 'Word', 'Excel',
                    ...(activeTask.technologiesUsed || [])
                  ])).map(tech => (
                    <label key={tech} style={{
                      display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem',
                      padding: '6px 12px', border: '1px solid var(--border-color)', borderRadius: '20px',
                      backgroundColor: selectedTechs.includes(tech) ? 'rgba(114, 19, 234, 0.1)' : 'var(--bg-color)',
                      borderColor: selectedTechs.includes(tech) ? 'var(--accent-purple)' : 'var(--border-color)',
                      color: selectedTechs.includes(tech) ? 'var(--accent-purple)' : 'var(--text-dark)',
                      cursor: 'pointer', transition: 'all 0.2s'
                    }}>
                      <input
                        type="checkbox"
                        style={{ display: 'none' }}
                        checked={selectedTechs.includes(tech)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedTechs([...selectedTechs, tech]);
                          else setSelectedTechs(selectedTechs.filter(t => t !== tech));
                        }}
                      />
                      {tech}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label" style={{ fontSize: '0.95rem' }}>Time AFTER Automation (hrs) <span style={{ color: '#E74C3C' }}>*</span></label>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Requester stated this took <strong>{timeBeforeHrs} hrs</strong> per <strong>{frequency.toLowerCase()}</strong> run before automation.
                </div>
                <input
                  type="number"
                  className="form-control"
                  style={{ fontSize: '0.9rem' }}
                  placeholder="e.g. 0.25 (15 mins)"
                  min="0" step="0.25"
                  value={timeAfterHrs}
                  onChange={(e) => setTimeAfterHrs(e.target.value)}
                />

                {annualSaved && (
                  <div style={{ marginTop: 12, padding: '12px 16px', backgroundColor: 'rgba(0,184,148,0.08)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(0,184,148,0.25)', marginBottom: 20 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--success-green)', marginBottom: 8 }}>✅ Confirmed ROI (Oct–Sep FY)</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: '0.8rem' }}>
                      <div>
                        <div style={{ color: 'var(--text-muted)' }}>Net per Occurrence</div>
                        <div style={{ fontWeight: 700 }}>{netSaving} hrs saved</div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)' }}>Per Month</div>
                        <div style={{ fontWeight: 700 }}>{(parseFloat(netSaving) * freqMultiplier[frequency] / 12).toFixed(1)} hrs</div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-muted)' }}>Per Year</div>
                        <div style={{ fontWeight: 700, color: 'var(--success-green)', fontSize: '1rem' }}>{annualSaved} hrs</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label" style={{ fontSize: '0.95rem' }}>
                  Deployed Project URL (Optional)
                </label>
                <input
                  type="url"
                  className="form-control"
                  style={{ fontSize: '0.9rem' }}
                  placeholder="https://apps.powerapps.com/... or https://..."
                  value={projectUrl}
                  onChange={(e) => setProjectUrl(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.95rem' }}>Update Notes (Optional)</label>
                <textarea
                  className="form-control"
                  style={{ minHeight: '80px', fontSize: '0.9rem' }}
                  placeholder="e.g., Completed the API connection, working on the UI now."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                ></textarea>
              </div>
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button className="btn-secondary" onClick={() => setShowProgressModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>
                <Save size={16} style={{ marginRight: 6 }} /> Save Update
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Mark Complete & Add Deployed URL Modal */}
      {completeTarget && (
        <div
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1100,
            display: 'flex', justifyContent: 'center', alignItems: 'center',
          }}
          onClick={() => setCompleteTarget(null)}
        >
          <div
            style={{ backgroundColor: 'var(--card-white)', width: 460, maxWidth: '92vw', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>{completeTarget.id}</div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--primary-blue)' }}>Complete &amp; Add Project URL</h3>
              </div>
              <button onClick={() => setCompleteTarget(null)} style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
            </div>
            <div style={{ padding: 22 }}>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 0, marginBottom: 14 }}>
                Optionally add the live URL of <strong>{completeTarget.title}</strong> so team members can open it directly from search.
              </p>
              <label className="form-label">Deployed Project URL (Optional)</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://apps.powerapps.com/... or internal link"
                value={completeUrl}
                onChange={(e) => setCompleteUrl(e.target.value)}
              />
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn-secondary" onClick={() => setCompleteTarget(null)}>Cancel</button>
              <button className="btn-primary" style={{ backgroundColor: 'var(--success-green)' }} onClick={handleConfirmComplete}>
                <CheckCircle size={15} /> Complete Project
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
};

export default MyTasks;

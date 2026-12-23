import React, { useState, useMemo } from 'react';
import { Send, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole, FREQ_MULTIPLIER } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const DEPARTMENTS = ['Operations', 'Digital', 'Artworking', 'Design', 'Brand', 'Automation', 'PM & Resourcing', 'Marketing'];

const SubmitRequest = () => {
  const { currentUser, allRequests, submitRequest, isArchivedFy } = useRole();
  const navigate = useNavigate();
  const { toast, showToast } = useToast();

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [dept, setDept] = useState(currentUser?.department || 'Operations');
  const [priority, setPriority] = useState('Medium');
  const [frequency, setFrequency] = useState('');
  const [hoursBefore, setHoursBefore] = useState('');
  const [idealSolution, setIdealSolution] = useState('');
  const [benefits, setBenefits] = useState('');

  // Simple duplicate check using keyword matching (easy to mirror in Power Apps Search/Filter)
  const similarRequests = useMemo(() => {
    const text = `${title} ${desc}`.toLowerCase().trim();
    if (text.length < 4) return [];
    const words = Array.from(
      new Set(
        text
          .split(/\W+/)
          .filter(w => w.length >= 4 && !['with', 'that', 'this', 'from', 'have', 'manual', 'automation'].includes(w))
      )
    );
    if (words.length === 0) return [];

    return allRequests
      .filter(r => {
        const hay = `${r.title} ${r.desc} ${r.idealSolution || ''}`.toLowerCase();
        return words.some(w => hay.includes(w));
      })
      .slice(0, 3);
  }, [title, desc, allRequests]);

  const estimatedAnnualHours = useMemo(() => {
    const mult = FREQ_MULTIPLIER[frequency] || 0;
    const hrs = Number(hoursBefore) || 0;
    return Math.round(mult * hrs);
  }, [frequency, hoursBefore]);

  const isFormValid =
    !isArchivedFy &&
    title.trim().length >= 3 &&
    desc.trim().length >= 15 &&
    Boolean(frequency) &&
    Number(hoursBefore) > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    const res = submitRequest({
      title,
      desc,
      dept,
      priority,
      frequency,
      timeBeforeHrs: Number(hoursBefore),
      idealSolution,
      benefits,
    });

    if (!res.ok) {
      showToast(res.error || 'Submission failed.', 'error');
      return;
    }

    showToast(`${res.request.id} submitted and emailed to Ses Priye for approval!`, 'success');
    setTimeout(() => navigate('/my-requests'), 700);
  };

  return (
    <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', margin: '0 0 4px', color: '#00338d' }}>
          Submit Automation Request
        </h1>
        <p style={{ color: '#64748b', margin: 0, fontSize: '0.88rem' }}>
          Form 1 of 2 · Simple request form saved to SharePoint list <strong>Automation_Requests</strong> and routed to Ses Priye for approval.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(260px, 1fr)', gap: 18, alignItems: 'start' }}>
        <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: '1.05rem', margin: '0 0 12px', color: '#00338d' }}>1. Problem Overview</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Request Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekly Client Timesheet Reconciliation"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Problem Description *
                </label>
                <textarea
                  rows={4}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Explain the manual steps, pain points, and who faces this issue..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.88rem', resize: 'vertical' }}
                />
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
            <h2 style={{ fontSize: '1.05rem', margin: '0 0 12px', color: '#00338d' }}>2. Effort & Outcome</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Department *
                </label>
                <select
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                >
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Frequency *
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                >
                  <option value="">Select...</option>
                  <option value="Daily">Daily (250/yr)</option>
                  <option value="Weekly">Weekly (52/yr)</option>
                  <option value="Monthly">Monthly (12/yr)</option>
                  <option value="Ad-hoc">Ad-hoc (1/yr)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Current Manual Hrs *
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={hoursBefore}
                  onChange={(e) => setHoursBefore(e.target.value)}
                  placeholder="e.g., 2.5"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Ideal Solution (Optional)
                </label>
                <input
                  type="text"
                  value={idealSolution}
                  onChange={(e) => setIdealSolution(e.target.value)}
                  placeholder="e.g., Power Automate flow + SharePoint tracker"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Expected Benefits (Optional)
                </label>
                <input
                  type="text"
                  value={benefits}
                  onChange={(e) => setBenefits(e.target.value)}
                  placeholder="e.g., Faster client turnaround and fewer manual copy-paste errors"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: 14, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: '0.8rem', color: '#475569' }}>
              Estimated Annual Hours: <strong style={{ color: '#00338d' }}>~{estimatedAnnualHours} hrs/yr</strong>
            </div>

            <button
              type="submit"
              disabled={!isFormValid}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: isFormValid ? '#00338d' : '#cbd5e1',
                color: '#fff',
                borderRadius: 8,
                padding: '10px 18px',
                fontSize: '0.86rem',
                fontWeight: 700,
                cursor: isFormValid ? 'pointer' : 'not-allowed',
              }}
            >
              <Send size={15} /> Submit to Ses for Approval
            </button>
          </div>
        </form>

        {/* Right Side: Live Existing Project Check */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#00338d', fontWeight: 700, fontSize: '0.96rem' }}>
            <Info size={18} /> Existing Project Check
          </div>
          <p style={{ margin: 0, fontSize: '0.79rem', color: '#64748b', lineHeight: 1.45 }}>
            While you type, Power Apps filters <strong>Automation_Requests</strong> to check if a developer already built something similar.
          </p>

          {similarRequests.length === 0 ? (
            <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px dashed #cbd5e1', fontSize: '0.8rem', color: '#64748b' }}>
              <CheckCircle2 size={15} color="#16a34a" style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              {title.trim().length >= 3
                ? 'No overlapping existing project detected yet.'
                : 'Type your Request Title and Description to check existing projects.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: '#b45309' }}>
                <AlertTriangle size={15} /> Similar Project(s) Found — Connect Before Submitting
              </div>
              {similarRequests.map(match => (
                <div
                  key={match.id}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    fontSize: '0.79rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>
                    {match.id} · {match.title}
                  </div>
                  <div style={{ color: '#475569', marginBottom: 4 }}>
                    Developer: <strong>{match.pickedBy || 'Unassigned'}</strong> · Status: {match.status}
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.74rem' }}>
                    {match.desc}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  );
};

export default SubmitRequest;

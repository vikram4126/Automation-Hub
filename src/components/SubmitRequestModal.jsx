import React, { useState, useMemo } from 'react';
import { Send, X, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { useRole, FREQ_MULTIPLIER } from '../context/RoleContext';

const DEPARTMENTS = ['Operations', 'Digital', 'Artworking', 'Design', 'Brand', 'Automation', 'PM & Resourcing', 'Marketing'];

const SubmitRequestModal = ({ isOpen, onClose, onSubmitted }) => {
  const { currentUser, allRequests, submitRequest, isArchivedFy } = useRole();

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [dept, setDept] = useState(currentUser?.department || 'Operations');
  const [priority, setPriority] = useState('Medium');
  const [frequency, setFrequency] = useState('');
  const [hoursBefore, setHoursBefore] = useState('');
  const [idealSolution, setIdealSolution] = useState('');
  const [benefits, setBenefits] = useState('');
  const [error, setError] = useState('');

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
      .slice(0, 2);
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

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFormValid) {
      setError('Fill Title (3+ chars), Description (15+ chars), Frequency, and Manual Hours.');
      return;
    }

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
      setError(res.error || 'Could not submit request.');
      return;
    }

    setTitle('');
    setDesc('');
    setFrequency('');
    setHoursBefore('');
    setIdealSolution('');
    setBenefits('');
    setError('');
    if (onSubmitted) onSubmitted(res.request);
    onClose();
  };

  return (
    <div
      onClick={onClose}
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
          maxWidth: 760,
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#fff',
          borderRadius: 14,
          boxShadow: '0 24px 56px rgba(15,23,42,0.28)',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #00338d, #1e49e2)',
            color: '#fff',
            padding: '16px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>
              Submit Automation Request
            </h3>
            <div style={{ fontSize: '0.76rem', opacity: 0.88 }}>
              Saved to SharePoint Automation_Requests &amp; sent to Ses Priye for approval
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && (
            <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fee2e2', color: '#991b1b', fontSize: '0.8rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          {/* Live Existing Project Check Banner */}
          {similarRequests.length > 0 ? (
            <div style={{ padding: '10px 12px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: '#b45309', marginBottom: 4 }}>
                <AlertTriangle size={14} /> Similar Project Already Exists — Check Before Submitting
              </div>
              {similarRequests.map(m => (
                <div key={m.id} style={{ fontSize: '0.76rem', color: '#475569' }}>
                  <strong>{m.id}:</strong> {m.title} (Lead: <strong>{m.pickedBy || 'Unassigned'}</strong> · {m.status})
                </div>
              ))}
            </div>
          ) : title.trim().length >= 3 ? (
            <div style={{ padding: '7px 12px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '0.76rem', color: '#166534', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} /> No duplicate project detected in SharePoint.
            </div>
          ) : (
            <div style={{ padding: '7px 12px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="#7213ea" /> Type Title &amp; Description to check if a developer already built something similar.
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 16 }}>
            {/* Column 1: Problem & Process */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                  Request Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekly Email Generator"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.84rem', background: '#f8fafc' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                  Describe the Manual Task * (min 15 chars)
                </label>
                <textarea
                  rows={4}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Explain manual steps, pain point, and frequency..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.84rem', background: '#f8fafc', resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                  Ideal Solution (Optional)
                </label>
                <input
                  type="text"
                  value={idealSolution}
                  onChange={(e) => setIdealSolution(e.target.value)}
                  placeholder="e.g., Power Automate + SharePoint"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.84rem', background: '#f8fafc' }}
                />
              </div>
            </div>

            {/* Column 2: Effort & Outcome */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                    Department *
                  </label>
                  <select
                    value={dept}
                    onChange={(e) => setDept(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.83rem', background: '#fff' }}
                  >
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.83rem', background: '#fff' }}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                    Frequency *
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.83rem', background: '#fff' }}
                  >
                    <option value="">Select...</option>
                    <option value="Daily">Daily (250/yr)</option>
                    <option value="Weekly">Weekly (52/yr)</option>
                    <option value="Monthly">Monthly (12/yr)</option>
                    <option value="Ad-hoc">Ad-hoc (1/yr)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                    Manual Hours *
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={hoursBefore}
                    onChange={(e) => setHoursBefore(e.target.value)}
                    placeholder="e.g., 2.5"
                    style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.83rem', background: '#f8fafc' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, color: '#00338d', marginBottom: 4 }}>
                  Expected Benefits (Optional)
                </label>
                <input
                  type="text"
                  value={benefits}
                  onChange={(e) => setBenefits(e.target.value)}
                  placeholder="Save time, reduce errors, faster reporting..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.84rem', background: '#f8fafc' }}
                />
              </div>

              <div style={{ padding: '10px 12px', borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: '0.8rem', color: '#1e3a8a', marginTop: 'auto' }}>
                Estimated Impact: <strong>~{estimatedAnnualHours} hrs/yr</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isFormValid}
              className="btn-primary"
              style={{
                background: isFormValid ? '#00338d' : '#cbd5e1',
                cursor: isFormValid ? 'pointer' : 'not-allowed',
              }}
            >
              <Send size={15} /> Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubmitRequestModal;

import React, { useState, useMemo } from 'react';
import { Send, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole, FREQ_MULTIPLIER } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const DEPARTMENTS = ['Operations', 'Digital', 'Artworking', 'Design', 'Brand', 'Automation', 'PM & Resourcing', 'Marketing'];
const BENEFIT_CHIPS = ['Save Time', 'Reduce Errors', 'Better Reporting'];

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

  const toggleBenefitChip = (chip) => {
    const parts = benefits.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.includes(chip)) {
      setBenefits(parts.filter(p => p !== chip).join(', '));
    } else {
      setBenefits([...parts, chip].join(', '));
    }
  };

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
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16, height: 'calc(100vh - 128px)', minHeight: 520 }}>
      {/* Top Header matching Fullstack Submit Request */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', margin: '0 0 2px', color: '#00338d', fontWeight: 700 }}>
            Submit Automation Request
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.86rem' }}>
            Checks existing &amp; running projects as you type your Title and Description.
          </p>
        </div>

        <button
          type="submit"
          disabled={!isFormValid}
          className="btn-primary"
          style={{
            background: isFormValid ? '#00338d' : '#cbd5e1',
            cursor: isFormValid ? 'pointer' : 'not-allowed',
            padding: '10px 18px',
            fontWeight: 700,
          }}
        >
          <Send size={15} /> Submit Request
        </button>
      </div>

      {/* Exact Fullstack 3-Column Layout */}
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 0.9fr', gap: 18 }}>
        {/* Column 1: Problem & Process */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
          <h2 style={{ fontSize: '1.05rem', margin: 0, color: '#00338d', fontWeight: 700 }}>
            1. Problem &amp; Process
          </h2>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 5 }}>
              Request Title <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Web Banner Resizer or Weekly Email Gen"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem', background: '#f8fafc' }}
            />
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 5 }}>
              Describe the manual task <span style={{ color: '#dc2626' }}>*</span>{' '}
              <span style={{ fontWeight: 400, color: '#64748b', fontSize: '0.75rem' }}>(min 15 chars)</span>
            </label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Describe what you need automated — SharePoint checks existing & in-progress projects..."
              style={{
                flex: 1,
                minHeight: 160,
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: '0.86rem',
                background: '#f8fafc',
                resize: 'vertical',
              }}
            />
          </div>
        </div>

        {/* Column 2: Details & Expected Outcome */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
          <h2 style={{ fontSize: '1.05rem', margin: 0, color: '#00338d', fontWeight: 700 }}>
            2. Details &amp; Expected Outcome
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 5 }}>
                Department <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <select
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
              >
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 5 }}>
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 5 }}>
                Frequency <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
              >
                <option value="">Select...</option>
                <option value="Daily">Daily (250/yr)</option>
                <option value="Weekly">Weekly (52/yr)</option>
                <option value="Monthly">Monthly (12/yr)</option>
                <option value="Ad-hoc">Ad-hoc (1/yr)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 5 }}>
                Manual Hours <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={hoursBefore}
                onChange={(e) => setHoursBefore(e.target.value)}
                placeholder="e.g. 5"
                style={{ width: '100%', padding: '9px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem', background: '#f8fafc' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 5 }}>
              Ideal Solution (Optional)
            </label>
            <input
              type="text"
              value={idealSolution}
              onChange={(e) => setIdealSolution(e.target.value)}
              placeholder="e.g. Automated Dashboard"
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem', background: '#f8fafc' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#00338d', marginBottom: 6 }}>
              Expected Benefits
            </label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              {BENEFIT_CHIPS.map(chip => {
                const active = benefits.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleBenefitChip(chip)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: 999,
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      border: active ? '1px solid #00338d' : '1px solid #cbd5e1',
                      background: active ? '#eff6ff' : '#fff',
                      color: active ? '#00338d' : '#475569',
                    }}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={benefits}
              onChange={(e) => setBenefits(e.target.value)}
              placeholder="Or type custom expected benefits..."
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#f8fafc' }}
            />
          </div>

          <div style={{ marginTop: 'auto', padding: 10, borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: '0.8rem', color: '#1e3a8a' }}>
            Estimated Annual Hours: <strong>~{estimatedAnnualHours} hrs/yr</strong>
          </div>
        </div>

        {/* Column 3: Existing Project Check Panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#7213ea', fontWeight: 700, fontSize: '1rem' }}>
            <Sparkles size={18} /> Existing Project Check
          </div>
          <p style={{ margin: 0, fontSize: '0.79rem', color: '#64748b', lineHeight: 1.45 }}>
            Checks existing or running automations matching your <strong>Title &amp; Description</strong> so you can connect with the developer first.
          </p>

          {similarRequests.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 20, borderRadius: 10, background: '#f8fafc', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: '0.82rem', gap: 8 }}>
              <CheckCircle2 size={24} color={title.trim().length >= 3 ? '#16a34a' : '#94a3b8'} />
              <div>
                {title.trim().length >= 3
                  ? 'No overlapping existing project detected.'
                  : 'Enter a Request Title or Description to check if someone already built this.'}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: '#b45309' }}>
                <AlertTriangle size={15} /> Similar Project(s) Found
              </div>
              {similarRequests.map(match => (
                <div key={match.id} style={{ padding: 12, borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: '0.79rem' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{match.id} · {match.title}</div>
                  <div style={{ color: '#475569', marginBottom: 4 }}>Developer: <strong>{match.pickedBy || 'Unassigned'}</strong> · {match.status}</div>
                  <div style={{ color: '#64748b', fontSize: '0.74rem' }}>{match.desc}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Toast toast={toast} />
    </form>
  );
};

export default SubmitRequest;

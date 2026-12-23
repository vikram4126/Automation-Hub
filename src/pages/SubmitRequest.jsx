import React, { useState, useEffect } from 'react';
import {
  Check, Plus, Cpu, Loader, GitMerge, FileText, Mail, User, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { api } from '../api/client';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const SubmitRequest = () => {
  const { user, currentUserName } = useRole();
  const { toast, showToast } = useToast();

  const [title, setTitle] = useState('');
  const [dept, setDept] = useState(user?.department || 'Operations');
  const [priority, setPriority] = useState('Medium');
  const [selectedFreq, setSelectedFreq] = useState('');
  const [desc, setDesc] = useState('');
  const [steps, setSteps] = useState(['', '']);
  const [idealSolution, setIdealSolution] = useState('');
  const [selectedBenefits, setSelectedBenefits] = useState([]);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [requestType, setRequestType] = useState('new');
  const [enhancementReason, setEnhancementReason] = useState('');
  const [timeBeforeHrs, setTimeBeforeHrs] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const freqMultiplier = { 'Daily': 250, 'Weekly': 52, 'Monthly': 12, 'Ad-hoc': 1 };
  const annualHours = parseFloat(timeBeforeHrs || 0) > 0 && selectedFreq
    ? (parseFloat(timeBeforeHrs) * (freqMultiplier[selectedFreq] || 0)).toFixed(0)
    : null;
  const monthlyHours = parseFloat(timeBeforeHrs || 0) > 0 && selectedFreq
    ? (parseFloat(timeBeforeHrs) * (freqMultiplier[selectedFreq] || 0) / 12).toFixed(1)
    : null;

  useEffect(() => {
    const combined = `${title} ${desc}`.trim();
    if (combined.length < 4) {
      setAiSuggestion(null);
      setSelectedMatch(null);
      setIsTyping(false);
      return;
    }
    setIsTyping(true);
    const timer = setTimeout(() => {
      api.analyzeCopilot(title, desc)
        .then(res => {
          setAiSuggestion(res);
          const first = res?.similarProjects?.[0] || null;
          setSelectedMatch(first);
        })
        .catch(err => {
          console.error(err);
        })
        .finally(() => setIsTyping(false));
    }, 450);
    return () => clearTimeout(timer);
  }, [title, desc]);

  const toggleBenefit = (b) => {
    setSelectedBenefits(prev => prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]);
  };

  const similarProjects = aiSuggestion?.similarProjects || [];
  const hasDuplicate = similarProjects.length > 0 || Boolean(aiSuggestion?.duplicate);
  const activeDupTitle = selectedMatch?.title || aiSuggestion?.duplicate;
  const activeDupDev = selectedMatch?.developer || aiSuggestion?.duplicateDev;
  const activeDupRef = selectedMatch?.requestCode || aiSuggestion?.duplicateRef;
  const activeDupEmail = selectedMatch?.developerEmail || aiSuggestion?.duplicateDevEmail;

  // Form Validation
  const missingFields = [];
  if (title.trim().length < 3) missingFields.push('Request Title (3+ chars)');
  if (desc.trim().length < 15) missingFields.push('Description (15+ chars)');
  if (!dept) missingFields.push('Department');
  if (!selectedFreq) missingFields.push('Frequency');
  if (!(parseFloat(timeBeforeHrs) > 0)) missingFields.push('Hours Before Automation');
  if (hasDuplicate && enhancementReason.trim().length < 5) {
    missingFields.push('Reason vs Existing Project');
  }
  const isFormValid = missingFields.length === 0;

  const handleSubmit = async () => {
    if (!isFormValid) {
      showToast(`Please complete required fields: ${missingFields.join(', ')}`, 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const created = await api.createRequest({
        title: title.trim(),
        desc: desc.trim(),
        currentSteps: steps.filter(s => s.trim()).join('\n'),
        requestType,
        parentRequestCode: activeDupRef || null,
        whyNotEnough: enhancementReason.trim() || null,
        category: 'Pending Tech',
        priority,
        dept,
        frequency: selectedFreq,
        timeBeforeHrs: parseFloat(timeBeforeHrs),
        idealSolution,
        benefits: selectedBenefits.join(', '),
        attachments: 0,
        aiTech: aiSuggestion?.tech || 'TBD (Dev to select)',
        aiComp: aiSuggestion?.comp || 'Medium',
        aiTime: aiSuggestion?.time || '2-3 Weeks',
        isPotentialDuplicate: hasDuplicate,
        duplicateOf: activeDupRef || null,
        submittedBy: currentUserName,
        autoAssignTo: requestType === 'enhancement' ? activeDupDev : null,
      });

      showToast(
        created.isApproved
          ? `Submitted ${created.id} and saved!`
          : `Submitted ${created.id}! Sent to Ses Priye for approval.`,
        'success',
        4500
      );
      setTitle('');
      setDesc('');
      setSteps(['', '']);
      setIdealSolution('');
      setSelectedBenefits([]);
      setTimeBeforeHrs('');
      setSelectedFreq('');
      setEnhancementReason('');
      setRequestType('new');
      setAiSuggestion(null);
      setSelectedMatch(null);
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Failed to submit request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexShrink: 0, gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 4, color: 'var(--primary-blue)' }}>Submit Automation Request</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', margin: 0 }}>
            Copilot checks existing &amp; running projects as you type your title and description.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            className="btn-primary"
            onClick={handleSubmit}
            disabled={!isFormValid || submitting}
            title={!isFormValid ? `Missing: ${missingFields.join(', ')}` : 'Submit request'}
            style={{
              backgroundColor: isFormValid ? 'var(--success-green)' : '#cbd5e1',
              color: isFormValid ? '#ffffff' : '#475569',
              padding: '8px 18px',
              fontSize: '0.9rem',
              cursor: isFormValid && !submitting ? 'pointer' : 'not-allowed',
              opacity: submitting ? 0.7 : 1,
              boxShadow: isFormValid ? 'var(--shadow-sm)' : 'none',
            }}
          >
            {submitting ? 'Saving...' : (requestType === 'enhancement' ? 'Submit Enhancement' : 'Submit Request')} <Check size={16} />
          </button>
        </div>
      </div>

      {/* Request Type Toggle — shown only when similar project detected */}
      {hasDuplicate && (
        <div style={{
          display: 'flex', gap: 12, marginBottom: 14, padding: '12px 18px',
          backgroundColor: 'rgba(243,156,18,0.06)', border: '1px solid rgba(243,156,18,0.3)',
          borderRadius: 'var(--radius-md)', alignItems: 'center', flexShrink: 0, flexWrap: 'wrap',
          animation: 'fadeSlideUp 0.3s ease-out'
        }}>
          <span style={{ fontWeight: 600, fontSize: '0.86rem', color: '#D68910', marginRight: 6 }}>
            ⚠️ Similar project found ({activeDupRef || activeDupTitle}). Choose request type:
          </span>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '6px 14px', borderRadius: 8, border: `2px solid ${requestType === 'new' ? 'var(--primary-blue)' : 'var(--border-color)'}`, backgroundColor: requestType === 'new' ? 'rgba(0,51,141,0.07)' : 'white' }}>
            <input type="radio" name="reqType" value="new" checked={requestType === 'new'} onChange={() => setRequestType('new')} />
            <FileText size={15} /> <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>New Request</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '6px 14px', borderRadius: 8, border: `2px solid ${requestType === 'enhancement' ? 'var(--accent-purple)' : 'var(--border-color)'}`, backgroundColor: requestType === 'enhancement' ? 'rgba(114,19,234,0.07)' : 'white' }}>
            <input type="radio" name="reqType" value="enhancement" checked={requestType === 'enhancement'} onChange={() => setRequestType('enhancement')} />
            <GitMerge size={15} /> <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>Enhancement Request</span>
          </label>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 340px', gap: 22, flex: 1, minHeight: 0 }}>

        {/* Column 1: Problem & Process */}
        <div style={{ backgroundColor: 'var(--card-white)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', overflowY: 'auto' }}>
          <div style={{ padding: '20px 24px' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: 16, color: 'var(--primary-blue)' }}>1. Problem &amp; Process</h2>

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" style={{ fontSize: '0.92rem' }}>
                Request Title <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                className="form-control"
                style={{ fontSize: '0.9rem', padding: '10px 12px' }}
                placeholder="e.g. Web Banner Resizer or Weekly Email Generator"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 18 }}>
              <label className="form-label" style={{ fontSize: '0.92rem' }}>
                Describe the manual task <span style={{ color: '#dc2626' }}>*</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400, marginLeft: 6 }}>
                  (min 15 chars)
                </span>
              </label>
              <textarea
                className="form-control"
                style={{ minHeight: '120px', fontSize: '0.9rem' }}
                placeholder="Describe what you need automated — Copilot matches this with existing & in-progress projects..."
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              ></textarea>
            </div>

            {requestType === 'enhancement' && hasDuplicate && (
              <div style={{ marginBottom: 18, padding: 14, backgroundColor: 'rgba(114,19,234,0.04)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(114,19,234,0.18)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-purple)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <GitMerge size={14} /> Enhancement for: {activeDupTitle}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                  Developer: <strong>{activeDupDev}</strong>
                  {activeDupRef && <> &nbsp;|&nbsp; Ref: <strong>{activeDupRef}</strong></>}
                </div>
                {activeDupEmail && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--primary-blue)', marginBottom: 8 }}>
                    Email: <a href={`mailto:${activeDupEmail}`} style={{ fontWeight: 600 }}>{activeDupEmail}</a>
                  </div>
                )}
                <div style={{ fontSize: '0.76rem', color: '#15803d', fontWeight: 600, marginBottom: 10 }}>
                  {currentUserName?.toLowerCase() === 'ses priye'
                    ? `✓ Approved & opens for developers (+25 pts · Suggested: ${activeDupDev}) → +50 pts on completion`
                    : `Flow: 1. Ses Priye approves (+25 pts) → 2. Open for all to pick (Suggested: ${activeDupDev}) → +50 pts on completion`}
                </div>
                <label className="form-label" style={{ fontSize: '0.85rem' }}>
                  What feature/change do you need in the existing tool? <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <textarea
                  className="form-control"
                  style={{ minHeight: '76px', fontSize: '0.85rem' }}
                  placeholder="Required: Explain what extra features you discussed or need..."
                  value={enhancementReason}
                  onChange={(e) => setEnhancementReason(e.target.value)}
                ></textarea>
              </div>
            )}

            {requestType === 'new' && hasDuplicate && (
              <div style={{ marginBottom: 18 }}>
                <label className="form-label" style={{ fontSize: '0.9rem', color: '#b45309' }}>
                  Why doesn&apos;t the existing project fulfill your requirement? <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <textarea
                  className="form-control"
                  style={{ minHeight: '76px', fontSize: '0.9rem', borderColor: 'rgba(243,156,18,0.5)' }}
                  placeholder="Required (5+ chars): Explain what is missing after checking with the developer..."
                  value={enhancementReason}
                  onChange={(e) => setEnhancementReason(e.target.value)}
                ></textarea>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.92rem' }}>Current Steps (Optional)</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
                {steps.map((step, idx) => (
                  <input
                    key={idx}
                    type="text"
                    className="form-control"
                    style={{ fontSize: '0.9rem', padding: '10px 12px' }}
                    placeholder={`${idx + 1}. E.g. ${idx === 0 ? 'Download file' : 'Clean data'}`}
                    value={step}
                    onChange={(e) => setSteps(prev => prev.map((s, i) => i === idx ? e.target.value : s))}
                  />
                ))}
              </div>
              <button type="button" className="btn-secondary" style={{ fontSize: '0.85rem', padding: '6px 12px' }} onClick={() => setSteps(prev => [...prev, ''])}>
                <Plus size={14} /> Add Step
              </button>
            </div>
          </div>
        </div>

        {/* Column 2: Details & Outcome */}
        <div style={{ backgroundColor: 'var(--card-white)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', overflowY: 'auto' }}>
          <div style={{ padding: '20px 24px' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: 16, color: 'var(--primary-blue)' }}>2. Details &amp; Expected Outcome</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.92rem' }}>
                  Department <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select className="form-control" style={{ fontSize: '0.9rem', padding: '10px 12px' }} value={dept} onChange={(e) => setDept(e.target.value)}>
                  <option>Operations</option>
                  <option>Digital</option>
                  <option>Design</option>
                  <option>Artworking</option>
                  <option>Finance</option>
                  <option>HR</option>
                  <option>IT</option>
                  <option>Marketing</option>
                </select>
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.92rem' }}>Priority</label>
                <select className="form-control" style={{ fontSize: '0.9rem', padding: '10px 12px' }} value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.92rem' }}>
                  Frequency <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select className="form-control" style={{ fontSize: '0.9rem', padding: '10px 12px' }} value={selectedFreq} onChange={(e) => setSelectedFreq(e.target.value)}>
                  <option value="">Select...</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Ad-hoc">Ad-hoc</option>
                </select>
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.92rem', whiteSpace: 'nowrap' }}>
                  Manual Hours <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="number"
                  className="form-control"
                  style={{ fontSize: '0.9rem', padding: '10px 12px' }}
                  placeholder="e.g. 5"
                  min="0.1" step="0.5"
                  value={timeBeforeHrs}
                  onChange={(e) => setTimeBeforeHrs(e.target.value)}
                />
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>Hours spent per occurrence</div>
              </div>
            </div>

            {annualHours && (
              <div style={{ padding: '12px 16px', backgroundColor: 'rgba(0,184,148,0.08)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(0,184,148,0.3)', marginBottom: 16, animation: 'fadeSlideUp 0.3s ease-out' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--success-green)', marginBottom: 4 }}>⚡ Potential ROI Estimate (Oct–Sep FY)</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: '0.8rem' }}>
                  <div>
                    <div style={{ color: 'var(--text-muted)' }}>Per Occurrence</div>
                    <div style={{ fontWeight: 700 }}>{timeBeforeHrs} hrs</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)' }}>Per Month (max)</div>
                    <div style={{ fontWeight: 700 }}>{monthlyHours} hrs</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)' }}>Per Year (max)</div>
                    <div style={{ fontWeight: 700, color: 'var(--success-green)', fontSize: '1rem' }}>{annualHours} hrs</div>
                  </div>
                </div>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" style={{ fontSize: '0.92rem' }}>Ideal Solution (Optional)</label>
              <input type="text" className="form-control" style={{ fontSize: '0.9rem', padding: '10px 12px' }} placeholder="e.g. Automated Dashboard" value={idealSolution} onChange={(e) => setIdealSolution(e.target.value)} />
            </div>

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" style={{ fontSize: '0.92rem', marginBottom: 8 }}>Expected Benefits</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['Save Time', 'Reduce Errors', 'Better Reporting'].map(benefit => {
                  const selected = selectedBenefits.includes(benefit);
                  return (
                    <span
                      key={benefit}
                      onClick={() => toggleBenefit(benefit)}
                      style={{
                        padding: '6px 12px',
                        border: `1px solid ${selected ? 'var(--primary-blue)' : 'var(--border-color)'}`,
                        borderRadius: '20px',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        backgroundColor: selected ? 'rgba(0,51,141,0.1)' : 'var(--bg-color)',
                        color: selected ? 'var(--primary-blue)' : 'inherit',
                        fontWeight: selected ? 600 : 400
                      }}
                    >
                      {benefit}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Automation Copilot — Similar Project & Developer Matcher */}
        <div style={{ backgroundColor: 'var(--card-white)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', boxShadow: 'var(--shadow-sm)', overflowY: 'auto' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--primary-blue)', fontWeight: 700, position: 'sticky', top: 0, backgroundColor: 'var(--card-white)', zIndex: 1 }}>
            <Cpu size={20} color="var(--accent-purple)" /> Automation Copilot
          </div>

          <div style={{ padding: '18px', flex: 1 }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.5 }}>
              Checks existing or running automations matching your <strong>Title</strong> &amp; <strong>Description</strong> so you can connect with the developer first.
            </p>

            {isTyping ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-purple)', fontSize: '0.85rem', fontStyle: 'italic', padding: '12px 0' }}>
                <Loader size={16} className="spin-animation" /> Checking existing projects...
              </div>
            ) : similarProjects.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700, color: '#b45309' }}>
                  <AlertTriangle size={15} /> {similarProjects.length} Similar Project{similarProjects.length > 1 ? 's' : ''} Found
                </div>

                {similarProjects.map((proj) => {
                  const isDone = proj.status === 'done';
                  const badgeBg = isDone ? 'rgba(22, 163, 74, 0.12)' : 'rgba(30, 73, 226, 0.12)';
                  const badgeColor = isDone ? '#15803d' : 'var(--primary-blue)';
                  const isSelected = selectedMatch?.requestCode === proj.requestCode;

                  return (
                    <div
                      key={proj.requestCode}
                      style={{
                        border: isSelected ? '1.5px solid var(--primary-blue)' : '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        padding: 12,
                        backgroundColor: '#f8fafc',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        animation: 'fadeSlideUp 0.25s ease-out',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {proj.requestCode}
                        </span>
                        <span style={{
                          fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px',
                          borderRadius: 999, backgroundColor: badgeBg, color: badgeColor,
                        }}>
                          {proj.statusLabel}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                        {proj.title}
                      </div>

                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                        {proj.desc}
                      </div>

                      {/* Developer Contact Card */}
                      <div style={{
                        padding: '8px 10px',
                        borderRadius: 6,
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary-blue)' }}>
                          <User size={13} />
                          <span>
                            {proj.isAssignedDeveloper ? 'Developer:' : 'Requested By:'} {proj.developer}
                          </span>
                        </div>
                        {proj.developerEmail && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {proj.developerEmail}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {proj.developerEmail && (
                          <a
                            href={`mailto:${proj.developerEmail}?subject=${encodeURIComponent(`Automation Inquiry (${proj.requestCode}: ${proj.title})`)}&body=${encodeURIComponent(`Hi ${proj.developer},\n\nI saw your project "${proj.title}" (${proj.requestCode}) on Automation Hub. Before submitting a new request, I wanted to check if it already covers my requirement.\n\nThanks,\n${currentUserName}`)}`}
                            style={{
                              flex: 1,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5,
                              padding: '6px 10px',
                              borderRadius: 6,
                              backgroundColor: 'var(--primary-blue)',
                              color: '#ffffff',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              textDecoration: 'none',
                            }}
                          >
                            <Mail size={12} /> Connect with Developer
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMatch(proj);
                            setRequestType('enhancement');
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 6,
                            border: '1px solid var(--accent-purple)',
                            backgroundColor: requestType === 'enhancement' && isSelected ? 'var(--accent-purple)' : 'transparent',
                            color: requestType === 'enhancement' && isSelected ? '#ffffff' : 'var(--accent-purple)',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Enhance This
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : aiSuggestion ? (
              <div style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(22, 163, 74, 0.08)',
                border: '1px solid rgba(22, 163, 74, 0.25)',
                color: '#15803d',
                fontSize: '0.82rem',
                lineHeight: 1.5,
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
              }}>
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>No similar project found.</strong>
                  <div style={{ color: 'var(--text-dark)', marginTop: 4 }}>
                    No existing or in-progress project matched your title/description. Looks like a new request!
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '24px 10px' }}>
                <Cpu size={42} style={{ opacity: 0.28, marginBottom: 10 }} />
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Enter a Request Title or Description to check if someone already built this.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Toast toast={toast} />

      <style>{`
        .spin-animation { animation: spin 2s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        @keyframes fadeSlideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default SubmitRequest;

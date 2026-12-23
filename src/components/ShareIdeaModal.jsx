import React, { useState } from 'react';
import { Lightbulb, X } from 'lucide-react';
import { useRole } from '../context/RoleContext';

const ShareIdeaModal = ({ isOpen, onClose, onCreated }) => {
  const { submitIdea, isArchivedFy } = useRole();
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('Automation');
  const [desc, setDesc] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isArchivedFy) {
      setError('Archived FY is read-only. Switch to active FY first.');
      return;
    }
    if (title.trim().length < 3 || desc.trim().length < 10) {
      setError('Enter an idea title (3+ chars) and short description (10+ chars).');
      return;
    }

    const res = submitIdea({ title, tag, desc });
    if (!res.ok) {
      setError(res.error || 'Could not submit idea.');
      return;
    }
    setTitle('');
    setTag('Automation');
    setDesc('');
    setError('');
    if (onCreated) onCreated(res.idea);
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
        zIndex: 100,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          background: '#fff',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: '0 24px 56px rgba(15,23,42,0.28)',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #00338d, #005eb8)',
            color: '#fff',
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lightbulb size={18} />
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
              Share Automation Idea
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && (
            <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fee2e2', color: '#991b1b', fontSize: '0.8rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
              Idea Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Auto-rename client deliverables in SharePoint"
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
              Category Tag
            </label>
            <select
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
            >
              <option value="Automation">Automation</option>
              <option value="Power Apps">Power Apps</option>
              <option value="Power Automate">Power Automate</option>
              <option value="Copilot">Copilot</option>
              <option value="Reporting">Reporting</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
              What problem does it solve? *
            </label>
            <textarea
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Describe the manual pain point and simple idea..."
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem', resize: 'vertical' }}
            />
          </div>

          <div style={{ fontSize: '0.75rem', color: '#64748b', background: '#f8fafc', padding: 10, borderRadius: 8 }}>
            Saves directly to SharePoint list <strong>Automation_Ideas</strong> and sends an email notification to Ses Priye for approval. (No points system.)
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              onClick={onClose}
              style={{ background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ background: '#00338d', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Submit Idea
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ShareIdeaModal;

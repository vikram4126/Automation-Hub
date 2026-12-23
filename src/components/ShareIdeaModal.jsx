import React, { useState, useEffect } from 'react';
import { Sparkles, AlertCircle, X } from 'lucide-react';
import { api } from '../api/client';

/**
 * Reusable modal to submit a new automation idea with live duplicate detection.
 */
const ShareIdeaModal = ({
  isOpen,
  onClose,
  ideas = null,
  currentUserName,
  onCreated,
  onError,
}) => {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadedIdeas, setLoadedIdeas] = useState([]);

  useEffect(() => {
    if (!isOpen || ideas) return;
    api.getIdeas().then(setLoadedIdeas).catch(() => {});
  }, [isOpen, ideas]);

  if (!isOpen) return null;

  const pool = ideas || loadedIdeas;
  const text = title.toLowerCase().trim();
  const match = text
    ? pool.find(i =>
        i.title.toLowerCase().includes(text) ||
        (text.includes('chatbot') && i.title.toLowerCase().includes('chatbot')) ||
        (text.includes('helpdesk') && i.title.toLowerCase().includes('helpdesk')) ||
        (text.includes('expense') && i.title.toLowerCase().includes('expense')) ||
        (text.includes('receipt') && i.title.toLowerCase().includes('expense'))
      )
    : null;
  const duplicateWarning = match ? match.title : null;

  const handleClose = () => {
    setTitle('');
    setDesc('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const created = await api.createIdea({
        title: title.trim(),
        desc: desc.trim(),
        author: currentUserName,
        tag: 'New',
      });
      setTitle('');
      setDesc('');
      onCreated?.(created);
      onClose();
    } catch (err) {
      onError?.(err.message || 'Failed to submit idea.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(12, 35, 60, 0.6)', backdropFilter: 'blur(4px)', zIndex: 2000,
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={handleClose}
    >
      <div
        style={{
          backgroundColor: 'var(--card-white)', width: '550px', maxWidth: '94vw',
          borderRadius: 'var(--radius-xl)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          animation: 'fadeSlideUp 0.3s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{
          padding: '22px 24px', borderBottom: '1px solid var(--border-color)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'linear-gradient(to right, var(--bg-color), white)',
        }}>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--primary-blue)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={20} color="var(--accent-purple)" /> Share a New Idea
          </h2>
          <button
            type="button"
            onClick={handleClose}
            style={{ color: 'var(--text-muted)', background: 'rgba(0,0,0,0.05)', padding: 8, borderRadius: '50%' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '26px 24px' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
            backgroundColor: 'rgba(30,73,226,0.06)', borderRadius: 'var(--radius-md)',
            fontSize: '0.85rem', color: 'var(--primary-blue)', marginBottom: 20,
            borderLeft: '3px solid var(--primary-blue)',
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>Your idea will go to <strong>Ses Priye for review</strong> first. Points (+50) are awarded only after Ses accepts it.</span>
          </div>

          <div className="form-group" style={{ marginBottom: 18 }}>
            <label className="form-label">Idea Title</label>
            <input
              type="text"
              className="form-control"
              style={{ fontSize: '0.98rem', padding: '11px 14px' }}
              placeholder="e.g. Automate monthly reports..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {duplicateWarning && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px',
              backgroundColor: 'rgba(243, 156, 18, 0.1)', color: '#D68910',
              borderRadius: 'var(--radius-md)', fontSize: '0.88rem', marginBottom: 18,
              borderLeft: '4px solid #D68910',
            }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span><strong>Similar Idea Exists:</strong> &quot;{duplicateWarning}&quot;. Consider upvoting it!</span>
            </div>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              style={{ minHeight: '115px', fontSize: '0.96rem', padding: '11px 14px' }}
              placeholder="Explain how this will help the team..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
        </div>

        <div style={{
          padding: '18px 24px', backgroundColor: 'var(--bg-color)',
          display: 'flex', justifyContent: 'flex-end', gap: 12,
        }}>
          <button type="button" className="btn-secondary" onClick={handleClose} style={{ borderRadius: '30px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleSubmit}
            disabled={!title.trim() || submitting}
            style={{
              borderRadius: '30px',
              background: 'linear-gradient(to right, var(--primary-blue), var(--secondary-blue))',
              opacity: title.trim() && !submitting ? 1 : 0.5,
            }}
          >
            {submitting ? 'Submitting...' : 'Submit for Review'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareIdeaModal;

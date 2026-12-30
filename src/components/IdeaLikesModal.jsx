import React from 'react';
import { ThumbsUp, Users, X } from 'lucide-react';
import { useRole } from '../context/RoleContext';

const IdeaLikesModal = ({ idea, onClose }) => {
  const { users } = useRole();

  if (!idea) return null;

  const emails = idea.votedByEmails || [];
  const voters = emails.map(email => {
    const matched = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    return matched || { name: email, email, department: '', designation: '' };
  });
  const unrecordedCount = Math.max(0, (idea.votes || 0) - voters.length);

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
        zIndex: 120,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 440,
          background: '#fff',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: '0 24px 56px rgba(15,23,42,0.28)',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #00338d, #1e49e2)',
            color: '#fff',
            padding: '15px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={17} />
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', color: '#fff' }}>Liked By ({idea.votes || 0})</h3>
              <div style={{ fontSize: '0.73rem', opacity: 0.85 }}>{idea.title}</div>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ color: '#fff' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 18, maxHeight: 380, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {voters.length === 0 ? (
            <div style={{ fontSize: '0.84rem', color: '#64748b', textAlign: 'center', padding: 12 }}>
              {unrecordedCount > 0
                ? `${unrecordedCount} initial count from seed data; new likes will list names here.`
                : 'No likes yet.'}
            </div>
          ) : (
            <>
              {voters.map(v => (
                <div
                  key={v.email}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0f172a' }}>{v.name}</div>
                    <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                      {[v.department, v.designation].filter(Boolean).join(' · ') || v.email}
                    </div>
                  </div>
                  <ThumbsUp size={14} color="#00338d" />
                </div>
              ))}
              {unrecordedCount > 0 && (
                <div style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center', paddingTop: 4 }}>
                  + {unrecordedCount} earlier seed vote(s)
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default IdeaLikesModal;

import React, { useState, useMemo } from 'react';
import { Lightbulb, ThumbsUp, Check, X, Users } from 'lucide-react';
import { useRole } from '../context/RoleContext';
import ShareIdeaModal from '../components/ShareIdeaModal';
import IdeaLikesModal from '../components/IdeaLikesModal';
import Toast, { useToast } from '../components/Toast';

const Home = () => {
  const { ideas, currentUser, canApprove, canViewReports, toggleIdeaVote, reviewIdea, isArchivedFy } = useRole();
  const { toast, showToast } = useToast();

  const [filter, setFilter] = useState('All'); // All | Pending | Approved
  const [modalOpen, setModalOpen] = useState(false);
  const [likesIdea, setLikesIdea] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');

  const visibleIdeas = useMemo(() => {
    return ideas.filter(i => i.status !== 'Declined' || canApprove || i.authorEmail === currentUser?.email);
  }, [ideas, canApprove, currentUser]);

  const filteredIdeas = useMemo(() => {
    const list = visibleIdeas.filter(i => {
      if (filter === 'Pending') return i.status === 'Pending Approval';
      if (filter === 'Approved') return i.status === 'Approved';
      return true;
    });
    return [...list].sort((a, b) => (b.votes || 0) - (a.votes || 0));
  }, [visibleIdeas, filter]);

  const handleVote = (ideaId) => {
    if (isArchivedFy) {
      showToast('Archived FY is read-only.', 'warning');
      return;
    }
    const res = toggleIdeaVote(ideaId);
    if (!res.ok) {
      showToast(res.error || 'Already liked.', 'info');
    } else {
      showToast('Liked!', 'success');
    }
  };

  const handleAccept = (idea) => {
    const res = reviewIdea(idea.id, 'Approved');
    if (!res.ok) showToast(res.error, 'error');
    else showToast(`Idea "${idea.title}" approved!`, 'success');
  };

  const handleDeclineSubmit = () => {
    if (!declineTarget) return;
    const res = reviewIdea(declineTarget.id, 'Declined', declineReason);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast('Idea declined and reason sent to author.', 'warning');
    setDeclineTarget(null);
    setDeclineReason('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', margin: '0 0 2px', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lightbulb size={22} /> Idea Board
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.86rem' }}>
            Quick automation ideas — upvote ideas you support.
          </p>
        </div>

        <button
          type="button"
          disabled={isArchivedFy}
          onClick={() => setModalOpen(true)}
          className="btn-primary"
          style={{
            opacity: isArchivedFy ? 0.55 : 1,
            cursor: isArchivedFy ? 'not-allowed' : 'pointer',
          }}
        >
          <Lightbulb size={16} /> Share Idea
        </button>
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          { key: 'All', label: `All (${visibleIdeas.length})` },
          { key: 'Pending', label: `Awaiting (${ideas.filter(i => i.status === 'Pending Approval').length})` },
          { key: 'Approved', label: `Approved (${ideas.filter(i => i.status === 'Approved').length})` },
        ].map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            style={{
              padding: '6px 14px',
              borderRadius: 8,
              fontSize: '0.8rem',
              fontWeight: 600,
              background: filter === tab.key ? '#00338d' : '#fff',
              color: filter === tab.key ? '#fff' : '#475569',
              border: '1px solid #cbd5e1',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Clean Minimal Table */}
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        {filteredIdeas.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
            No ideas in this view yet.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569', fontSize: '0.78rem' }}>
                <th style={{ padding: '12px 16px', width: canViewReports ? 130 : 90 }}>Like</th>
                <th style={{ padding: '12px 16px' }}>Idea</th>
                <th style={{ padding: '12px 16px', width: 150 }}>Category</th>
                <th style={{ padding: '12px 16px', width: 130 }}>Status</th>
                {canApprove && <th style={{ padding: '12px 16px', width: 100, textAlign: 'right' }}>Review</th>}
              </tr>
            </thead>
            <tbody>
              {filteredIdeas.map(idea => {
                const hasVoted = (idea.votedByEmails || []).includes(currentUser?.email);
                const isPending = idea.status === 'Pending Approval';
                const isDeclined = idea.status === 'Declined';

                return (
                  <tr key={idea.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          disabled={isArchivedFy || hasVoted}
                          onClick={() => handleVote(idea.id)}
                          title={hasVoted ? 'Liked (cannot undo)' : 'Like idea'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 11px',
                            borderRadius: 8,
                            border: hasVoted ? '1px solid #00338d' : '1px solid #cbd5e1',
                            background: hasVoted ? '#00338d' : '#f8fafc',
                            color: hasVoted ? '#fff' : '#475569',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: isArchivedFy || hasVoted ? 'default' : 'pointer',
                          }}
                        >
                          <ThumbsUp size={14} />
                          <span>{idea.votes || 0}</span>
                        </button>
                        {canViewReports && (
                          <button
                            type="button"
                            onClick={() => setLikesIdea(idea)}
                            title="View who liked this idea"
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 7,
                              border: '1px solid #cbd5e1',
                              background: '#fff',
                              color: '#00338d',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Users size={13} />
                          </button>
                        )}
                      </div>
                    </td>

                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{idea.title}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{idea.desc}</div>
                      {isDeclined && idea.rejectionReason && (
                        <div style={{ fontSize: '0.74rem', color: '#991b1b', fontWeight: 600, marginTop: 3 }}>
                          Decline Reason: {idea.rejectionReason}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: '#e0f2fe',
                          color: '#0369a1',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {idea.tag}
                      </span>
                    </td>

                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: 999,
                          whiteSpace: 'nowrap',
                          background: isPending ? '#fef3c7' : isDeclined ? '#fee2e2' : '#dcfce7',
                          color: isPending ? '#92400e' : isDeclined ? '#991b1b' : '#166534',
                        }}
                      >
                        {isPending ? 'Awaiting' : idea.status}
                      </span>
                    </td>

                    {canApprove && (
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        {isPending && !isArchivedFy ? (
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => handleAccept(idea)}
                              title="Accept Idea"
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 7,
                                background: '#dcfce7',
                                color: '#166534',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeclineTarget(idea);
                                setDeclineReason('');
                              }}
                              title="Decline Idea"
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 7,
                                background: '#fee2e2',
                                color: '#991b1b',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '0.76rem' }}>—</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <ShareIdeaModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => showToast('Idea submitted to Ses Priye for approval!', 'success')}
      />

      <IdeaLikesModal idea={likesIdea} onClose={() => setLikesIdea(null)} />

      {declineTarget && (
        <div
          onClick={() => setDeclineTarget(null)}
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
            style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 12, padding: 20 }}
          >
            <h3 style={{ margin: '0 0 8px', color: '#991b1b', fontSize: '1rem' }}>
              Decline Idea: {declineTarget.title}
            </h3>
            <textarea
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Enter reason for declining..."
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button type="button" onClick={() => setDeclineTarget(null)} className="btn-secondary">Cancel</button>
              <button
                type="button"
                onClick={handleDeclineSubmit}
                style={{ background: '#dc2626', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: '0.8rem', fontWeight: 600 }}
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
};

export default Home;

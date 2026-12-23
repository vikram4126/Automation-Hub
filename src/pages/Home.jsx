import React, { useState, useEffect } from 'react';
import { Trophy, Award, Star, Info, ThumbsUp, Zap, X, Check, Ban } from 'lucide-react';
import { useRole } from '../context/RoleContext';
import { api } from '../api/client';
import Toast, { useToast } from '../components/Toast';
import ShareIdeaModal from '../components/ShareIdeaModal';

const Home = () => {
  const { currentUserName, user, selectedFy, isArchivedFy } = useRole();
  const isCentralApprover =
    currentUserName?.toLowerCase() === 'ses priye' ||
    user?.email?.toLowerCase() === 'sespriye@kpmg.com';
  const [showIdeaModal, setShowIdeaModal] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [activeTab, setActiveTab] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [declineIdea, setDeclineIdea] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [declining, setDeclining] = useState(false);
  const { toast, showToast } = useToast();
  const itemsPerPage = 4;

  const [ideas, setIdeas] = useState([]);
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    api.getIdeas(selectedFy).then(setIdeas).catch(console.error);
    api.getLeaderboard(selectedFy).then(data => setLeaders(data.slice(0, 5))).catch(console.error);
  }, [selectedFy]);

  // Tabs: All | Trending | Pending | Approved (declined ideas stay in My Requests -> Submitted Ideas)
  const visibleIdeas = ideas.filter(i => !i.rejected);
  const tabs = ['All', 'Trending', 'Pending', 'Approved'];
  const filteredIdeas = (() => {
    if (activeTab === 'Trending') return [...visibleIdeas].sort((a, b) => b.votes - a.votes);
    if (activeTab === 'Pending') return visibleIdeas.filter(i => !i.approved);
    if (activeTab === 'Approved') return visibleIdeas.filter(i => i.approved);
    return visibleIdeas;
  })();

  const getTabCount = (tabName) => {
    if (tabName === 'All') return visibleIdeas.length;
    if (tabName === 'Trending') return visibleIdeas.length;
    if (tabName === 'Pending') return visibleIdeas.filter(i => !i.approved).length;
    if (tabName === 'Approved') return visibleIdeas.filter(i => i.approved).length;
    return 0;
  };

  const handleVote = async (idea) => {
    if (isArchivedFy) {
      showToast('Archived Financial Year is read-only.', 'warning');
      return;
    }
    if (idea.hasVoted) {
      showToast('You have already voted on this idea.', 'warning');
      return;
    }
    try {
      const updated = await api.voteIdea(idea.id);
      setIdeas(prev => prev.map(i => i.id === idea.id ? updated : i));
      showToast('Vote recorded!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not vote on idea.', 'warning');
    }
  };

  const handleApprove = async (id) => {
    try {
      const updated = await api.approveIdea(id);
      setIdeas(prev => prev.map(i => i.id === id ? updated : i));
      api.getLeaderboard().then(data => setLeaders(data.slice(0, 5))).catch(console.error);
      showToast('Idea accepted! +50 pts awarded to author.', 'success');
    } catch (err) {
      showToast(err.message || 'Approval failed.', 'error');
    }
  };

  const handleConfirmDecline = async () => {
    if (!declineIdea) return;
    if (declineReason.trim().length < 3) {
      showToast('Please enter a decline reason (at least 3 characters).', 'warning');
      return;
    }
    setDeclining(true);
    try {
      const updated = await api.rejectIdea(declineIdea.id, declineReason.trim());
      setIdeas(prev => prev.map(i => i.id === declineIdea.id ? updated : i));
      setDeclineIdea(null);
      setDeclineReason('');
      showToast('Idea declined (0 pts awarded).', 'warning');
    } catch (err) {
      showToast(err.message || 'Failed to decline idea.', 'error');
    } finally {
      setDeclining(false);
    }
  };

  return (
    <div style={{ position: 'relative', height: '100%', animation: 'fadeIn 0.5s ease-out' }}>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
        
        {/* Left Column - Leadership Board */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.5rem', color: 'var(--dark-blue)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy color="#F1C40F" size={24} /> Top Innovators
            </h2>
            <button onClick={() => setShowGuide(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', backgroundColor: 'transparent', border: '2px solid var(--primary-blue)', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 600, color: 'var(--primary-blue)', fontSize: '0.9rem', transition: 'all 0.2s' }} className="outline-btn">
              <Info size={15} /> How Points Work
            </button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {leaders.length === 0 ? (
              <div style={{
                background: 'rgba(255, 255, 255, 0.75)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                padding: '28px 20px',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
              }}>
                No points earned yet. Approved ideas &amp; completed automations will appear here!
              </div>
            ) : leaders.map((leader, idx) => (
              <div key={leader.rank} style={{
                background: 'rgba(255, 255, 255, 0.75)',
                backdropFilter: 'blur(10px)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                boxShadow: 'var(--shadow-sm)',
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'pointer',
                animationDelay: `${idx * 0.08}s`,
                animation: 'fadeSlideUp 0.4s ease-out forwards'
              }} className="leader-card">
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: leader.rank === 1 ? '#F1C40F' : leader.rank === 2 ? '#BDC3C7' : leader.rank === 3 ? '#CD7F32' : 'var(--border-color)', minWidth: '38px' }}>
                  #{leader.rank}
                </div>
                <div className="user-avatar" style={{ backgroundColor: 'var(--primary-blue)', width: 44, height: 44, fontSize: '0.95rem', flexShrink: 0 }}>
                  {leader.name.split(' ').map(n=>n[0]).join('')}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '1.04rem', color: 'var(--text-dark)' }}>{leader.name}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{leader.title}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, color: 'var(--success-green)', fontSize: '1.14rem' }}>{leader.points} pts</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{leader.hrsSaved} hrs saved</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column - Innovation Board */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.5rem', color: 'var(--dark-blue)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <LightbulbIcon color="var(--primary-blue)" size={24} /> Idea Board
            </h2>
            {!isArchivedFy && (
              <button className="btn-primary" onClick={() => setShowIdeaModal(true)} style={{ padding: '8px 18px', fontSize: '0.9rem', borderRadius: 'var(--radius-md)' }}>
                <Zap size={15} /> Share Idea
              </button>
            )}
          </div>

          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {tabs.map(tab => (
              <button key={tab} onClick={() => { setActiveTab(tab); setCurrentPage(1); }} style={{
                padding: '6px 12px', borderRadius: 'var(--radius-md)', fontSize: '0.82rem', fontWeight: 600,
                border: '1px solid', cursor: 'pointer', transition: 'all 0.15s',
                backgroundColor: activeTab === tab ? 'var(--primary-blue)' : 'var(--bg-color)',
                color: activeTab === tab ? 'white' : 'var(--text-muted)',
                borderColor: activeTab === tab ? 'var(--primary-blue)' : 'var(--border-color)',
              }}>
                {tab} <span style={{ opacity: 0.8, fontSize: '0.75rem', marginLeft: 3 }}>({getTabCount(tab)})</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filteredIdeas.length === 0 && (
              <div style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)', background: 'var(--bg-color)', borderRadius: 'var(--radius-lg)' }}>
                No ideas in this category yet.
              </div>
            )}
            {filteredIdeas.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((idea, idx) => (
              <div key={idea.id} style={{
                background: !idea.approved ? 'rgba(243,156,18,0.03)' : 'rgba(255,255,255,0.75)',
                backdropFilter: 'blur(10px)',
                border: `1px solid ${!idea.approved ? 'rgba(243,156,18,0.5)' : 'var(--border-color)'}`,
                borderRadius: 'var(--radius-lg)',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                boxShadow: 'var(--shadow-sm)',
                transition: 'transform 0.2s, box-shadow 0.2s',
                animationDelay: `${idx * 0.08}s`,
                animation: 'fadeSlideUp 0.4s ease-out forwards'
              }} className="idea-card">

                {/* Vote Column matching left avatar proportions */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 44 }}>
                  <button
                    onClick={() => handleVote(idea)}
                    disabled={idea.hasVoted}
                    title={idea.hasVoted ? 'You already voted on this idea' : 'Vote for this idea'}
                    style={{
                      color: idea.hasVoted ? '#ffffff' : 'var(--primary-blue)',
                      backgroundColor: idea.hasVoted ? 'var(--primary-blue)' : 'rgba(30,73,226,0.1)',
                      width: 40,
                      height: 36,
                      borderRadius: 10,
                      transition: 'all 0.2s',
                      border: 'none',
                      cursor: idea.hasVoted ? 'not-allowed' : 'pointer',
                      opacity: idea.hasVoted ? 0.92 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    className={idea.hasVoted ? '' : 'vote-btn'}
                  >
                    <ThumbsUp size={17} />
                  </button>
                  <span style={{ fontWeight: 800, fontSize: '0.95rem', color: idea.hasVoted ? 'var(--primary-blue)' : 'var(--text-dark)', lineHeight: 1.1 }}>
                    {idea.votes}
                  </span>
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Title + badges */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
                    <h3 style={{ fontSize: '1.02rem', color: 'var(--text-dark)', margin: 0, flex: 1, lineHeight: 1.35 }}>{idea.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                      <span className="badge badge-info">{idea.tag}</span>
                      {idea.approved ? (
                        <span className="badge badge-success">Approved</span>
                      ) : (
                        <span style={{ fontSize: '0.73rem', padding: '3px 9px', borderRadius: 12, backgroundColor: 'rgba(243,156,18,0.14)', color: '#D68910', fontWeight: 600 }}>
                          Pending Approval
                        </span>
                      )}
                      {!idea.approved && isCentralApprover && !isArchivedFy && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApprove(idea.id)}
                            title="Accept idea (+50 pts)"
                            aria-label="Accept idea"
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 8,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: 'rgba(22, 163, 74, 0.12)',
                              color: 'var(--success-green)',
                              border: '1px solid rgba(22, 163, 74, 0.35)',
                              cursor: 'pointer',
                            }}
                          >
                            <Check size={14} strokeWidth={2.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => { setDeclineIdea(idea); setDeclineReason(''); }}
                            title="Decline idea"
                            aria-label="Decline idea"
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 8,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: 'rgba(231, 76, 60, 0.1)',
                              color: '#E74C3C',
                              border: '1px solid rgba(231, 76, 60, 0.35)',
                              cursor: 'pointer',
                            }}
                          >
                            <Ban size={14} strokeWidth={2.2} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>{idea.desc}</p>
                </div>
              </div>
            ))}

            {/* Pagination */}
            {filteredIdeas.length > itemsPerPage && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  style={{ padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1, fontWeight: 600, color: 'var(--primary-blue)' }}
                >
                  Previous
                </button>
                <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Page {currentPage} of {Math.ceil(filteredIdeas.length / itemsPerPage)}
                </span>
                <button
                  disabled={currentPage === Math.ceil(filteredIdeas.length / itemsPerPage)}
                  onClick={() => setCurrentPage(p => p + 1)}
                  style={{ padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', cursor: currentPage === Math.ceil(filteredIdeas.length / itemsPerPage) ? 'not-allowed' : 'pointer', opacity: currentPage === Math.ceil(filteredIdeas.length / itemsPerPage) ? 0.5 : 1, fontWeight: 600, color: 'var(--primary-blue)' }}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>


      </div>{/* end 2-col grid */}

      {/* Points Guide Modal */}
      {showGuide && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(12, 35, 60, 0.6)', backdropFilter: 'blur(4px)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }} onClick={() => setShowGuide(false)}>
          <div style={{
            backgroundColor: 'var(--card-white)', width: '780px', borderRadius: 'var(--radius-xl)',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow: 'hidden',
            display: 'flex', flexDirection: 'column', maxHeight: '90vh',
            animation: 'fadeSlideUp 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>

            {/* Modal Header */}
            <div style={{ padding: '20px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--primary-blue)', color: 'white' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Trophy size={22} />
                <h2 style={{ fontSize: '1.2rem', margin: 0, color: 'white' }}>How Points & Badges Work</h2>
              </div>
              <button onClick={() => setShowGuide(false)} style={{ color: 'white', background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '28px', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 28 }}>

                {/* Left: Earning Rules */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div>
                    <h3 style={{ fontSize: '1rem', color: 'var(--text-dark)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Star size={18} color="#F39C12" /> For Requesters
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {[['Submit an approved idea', '+50 pts'], ['When your idea is deployed', '+50 bonus']].map(([label, pts]) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--bg-color)', borderRadius: 8, fontSize: '0.9rem' }}>
                          <span style={{ fontWeight: 500 }}>{label}</span>
                          <span style={{ fontWeight: 700, color: 'var(--success-green)' }}>{pts}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 style={{ fontSize: '1rem', color: 'var(--text-dark)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Award size={18} color="var(--primary-blue)" /> For Developers
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {[['Base (Annual ROI)', '10 pts / hr saved'], ['Complexity (Simple)', '+100 bonus'], ['Complexity (Medium)', '+250 bonus'], ['Complexity (High)', '+500 bonus'], ['Team Projects', 'Split by %']].map(([label, pts]) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--bg-color)', borderRadius: 8, fontSize: '0.9rem' }}>
                          <span style={{ fontWeight: 500 }}>{label}</span>
                          <span style={{ fontWeight: 700, color: 'var(--success-green)' }}>{pts}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Badge Levels */}
                <div>
                  <h3 style={{ fontSize: '1rem', color: 'var(--text-dark)', marginBottom: 12 }}>Badge Levels</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                      { label: 'Automation Hero', pts: '5,000+ pts', color: '#F1C40F', icon: '🥇' },
                      { label: 'Flow Expert',      pts: '3,000+ pts', color: '#BDC3C7', icon: '🥈' },
                      { label: 'Rising Star',      pts: '1,000+ pts', color: '#CD7F32', icon: '🥉' },
                      { label: 'Innovator',         pts: '0+ pts',     color: 'var(--text-muted)', icon: '⭐' },
                    ].map(({ label, pts, color, icon }) => (
                      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', border: '1px solid var(--border-color)', borderRadius: 8 }}>
                        <span style={{ fontWeight: 700, color, fontSize: '0.95rem' }}>{icon} {label}</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.9rem' }}>{pts}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '16px 28px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn-primary" onClick={() => setShowGuide(false)}>Got it!</button>
            </div>
          </div>
        </div>
      )}

      <ShareIdeaModal
        isOpen={showIdeaModal}
        onClose={() => setShowIdeaModal(false)}
        ideas={ideas}
        currentUserName={currentUserName}
        onCreated={(created) => {
          setIdeas(prev => [created, ...prev]);
          showToast('Idea submitted for Ses Priye review! Points are awarded once accepted.', 'success');
        }}
        onError={(msg) => showToast(msg, 'error')}
      />

      {declineIdea && (
        <div
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(12, 35, 60, 0.6)', zIndex: 2000,
            display: 'flex', justifyContent: 'center', alignItems: 'center',
          }}
          onClick={() => { if (!declining) { setDeclineIdea(null); setDeclineReason(''); } }}
        >
          <div
            style={{
              backgroundColor: 'var(--card-white)', width: 480, maxWidth: '94vw',
              borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '16px 20px', background: '#C0392B', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.72rem', opacity: 0.9, fontWeight: 700 }}>DECLINE IDEA · IDEA-{declineIdea.id}</div>
                <h3 style={{ margin: '2px 0 0', fontSize: '1.05rem', color: '#fff' }}>{declineIdea.title}</h3>
              </div>
              <button type="button" onClick={() => { setDeclineIdea(null); setDeclineReason(''); }} style={{ color: '#fff' }}><X size={18} /></button>
            </div>
            <div style={{ padding: 20 }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                Submitted by <strong>{declineIdea.author}</strong>. Declining awards <strong>0 pts</strong> and records your reason visibly for the author.
              </div>
              <label className="form-label" style={{ color: '#C0392B' }}>
                Decline Reason <span style={{ color: '#E74C3C' }}>*</span>
              </label>
              <textarea
                rows={3}
                className="form-control"
                placeholder="Explain why this idea is being declined (min 3 characters)..."
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                autoFocus
                style={{ borderColor: '#E74C3C' }}
              />
            </div>
            <div style={{ padding: '12px 20px', backgroundColor: 'var(--bg-color)', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => { setDeclineIdea(null); setDeclineReason(''); }} disabled={declining}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDecline}
                disabled={declineReason.trim().length < 3 || declining}
                style={{
                  backgroundColor: '#E74C3C', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)',
                  padding: '8px 16px', fontWeight: 700, fontSize: '0.84rem',
                  cursor: declineReason.trim().length >= 3 && !declining ? 'pointer' : 'not-allowed',
                  opacity: declineReason.trim().length >= 3 && !declining ? 1 : 0.5,
                }}
              >
                {declining ? 'Declining...' : 'Confirm Decline'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeSlideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .leader-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: var(--primary-blue); }
        .idea-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: var(--pacific-blue); }
        .vote-btn:hover { background-color: var(--primary-blue) !important; color: white !important; }
      `}</style>
    </div>
  );
};

// Dummy component since Lightbulb isn't exported from lucide-react in some versions but I can just use a normal import or use Sparkles
const LightbulbIcon = ({ size, color }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.9 1.2 1.5 1.5 2.5"/>
    <path d="M9 18h6"/>
    <path d="M10 22h4"/>
  </svg>
);

export default Home;

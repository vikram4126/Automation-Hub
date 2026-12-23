import React, { useState, useEffect } from 'react';
import { ThumbsUp, MessageCircle, User, X, Sparkles, Search, AlertCircle } from 'lucide-react';
import { api } from '../api/client';
import { useRole } from '../context/RoleContext';

const Innovation = () => {
  const { currentUserName } = useRole();
  const [showIdeaModal, setShowIdeaModal] = useState(false);
  const [newIdeaTitle, setNewIdeaTitle] = useState('');
  const [newIdeaDesc, setNewIdeaDesc] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [commentInput, setCommentInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ideas, setIdeas] = useState([]);

  useEffect(() => {
    api.getIdeas().then(setIdeas).catch(console.error);
  }, []);

  useEffect(() => {
    const text = newIdeaTitle.toLowerCase().trim();
    if (!text) {
      setDuplicateWarning(null);
      return;
    }
    const match = ideas.find(i => i.title.toLowerCase().includes(text));
    setDuplicateWarning(match ? match.title : null);
  }, [newIdeaTitle, ideas]);

  const handlePostIdea = async () => {
    if (!newIdeaTitle.trim()) return;
    try {
      const created = await api.createIdea({
        title: newIdeaTitle,
        desc: newIdeaDesc,
        author: currentUserName,
        tag: 'New',
      });
      setIdeas(prev => [created, ...prev]);
      setShowIdeaModal(false);
      setNewIdeaTitle('');
      setNewIdeaDesc('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleVote = async (e, idea) => {
    e.stopPropagation();
    if (idea.hasVoted) return;
    try {
      const updated = await api.voteIdea(idea.id);
      setIdeas(prev => prev.map(i => i.id === idea.id ? updated : i));
      if (selectedIdea?.id === idea.id) setSelectedIdea(updated);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async () => {
    if (!selectedIdea || !commentInput.trim()) return;
    try {
      const updated = await api.addIdeaComment(selectedIdea.id, {
        author: currentUserName,
        text: commentInput,
      });
      setIdeas(prev => prev.map(i => i.id === selectedIdea.id ? updated : i));
      setSelectedIdea(updated);
      setCommentInput('');
    } catch (err) {
      console.error(err);
    }
  };

  const filteredIdeas = ideas.filter(i =>
    !searchQuery.trim() ||
    i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    i.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 8, color: 'var(--primary-blue)' }}>Innovation Board</h1>
          <p style={{ color: 'var(--text-muted)' }}>Share ideas, vote for the best ones, and spark new automations.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="search-bar" style={{ width: 250 }}>
            <Search size={16} />
            <input type="text" placeholder="Search ideas before posting..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <button className="btn-primary" onClick={() => setShowIdeaModal(true)}>Post an Idea</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filteredIdeas.map(idea => (
          <div key={idea.id} className="card" style={{ display: 'flex', gap: 24, cursor: 'pointer' }} onClick={() => setSelectedIdea(idea)}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 60 }}>
              <button
                onClick={(e) => handleVote(e, idea)}
                disabled={idea.hasVoted}
                title={idea.hasVoted ? 'You already voted' : 'Vote'}
                style={{
                  color: idea.hasVoted ? '#fff' : 'var(--primary-blue)',
                  backgroundColor: idea.hasVoted ? 'var(--primary-blue)' : 'rgba(30,73,226,0.1)',
                  padding: 12,
                  borderRadius: 8,
                  cursor: idea.hasVoted ? 'not-allowed' : 'pointer',
                }}
              >
                <ThumbsUp size={20} />
              </button>
              <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{idea.votes}</span>
            </div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 8 }}>{idea.title}</h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-dark)', marginBottom: 16 }}>{idea.desc}</p>
              <div style={{ display: 'flex', gap: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><User size={14} /> {idea.author}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MessageCircle size={14} /> {idea.comments} Comments</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Post an Idea Modal */}
      {showIdeaModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }} onClick={() => setShowIdeaModal(false)}>
          <div style={{
            backgroundColor: 'var(--card-white)', width: '500px', borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
            display: 'flex', flexDirection: 'column',
            animation: 'fadeSlideUp 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--primary-blue)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} /> Share a New Idea
              </h2>
              <button onClick={() => setShowIdeaModal(false)} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            <div style={{ padding: '24px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 20 }}>
                Have a great idea that could help the whole company? Share it here! If it gets enough votes, the team might build it.
              </p>

              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label" style={{ fontSize: '0.95rem' }}>Idea Title</label>
                <input 
                  type="text" 
                  className="form-control" 
                  style={{ fontSize: '0.9rem' }} 
                  placeholder='e.g. Try typing "Chatbot" or "Expense"' 
                  value={newIdeaTitle}
                  onChange={(e) => setNewIdeaTitle(e.target.value)}
                />
              </div>

              {duplicateWarning && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', backgroundColor: 'rgba(243, 156, 18, 0.1)', color: '#D68910', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', marginBottom: 16 }}>
                  <AlertCircle size={16} />
                  <span><strong>Similar Idea Exists:</strong> "{duplicateWarning}". Consider upvoting it!</span>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.95rem' }}>Description</label>
                <textarea 
                  className="form-control" 
                  style={{ minHeight: '100px', fontSize: '0.9rem' }}
                  placeholder="Explain your idea briefly..."
                  value={newIdeaDesc}
                  onChange={(e) => setNewIdeaDesc(e.target.value)}
                ></textarea>
              </div>
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button className="btn-secondary" onClick={() => setShowIdeaModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handlePostIdea}>Post to Board</button>
            </div>

          </div>
        </div>
      )}

      {/* View Idea & Comments Modal */}
      {selectedIdea && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }} onClick={() => setSelectedIdea(null)}>
          <div style={{
            backgroundColor: 'var(--card-white)', width: '600px', borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
            display: 'flex', flexDirection: 'column',
            maxHeight: '90vh',
            animation: 'fadeSlideUp 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 style={{ fontSize: '1.4rem', color: 'var(--primary-blue)', margin: '0 0 8px 0' }}>{selectedIdea.title}</h2>
                <div style={{ display: 'flex', gap: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><User size={14} /> {selectedIdea.author}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><ThumbsUp size={14} /> {selectedIdea.votes} Votes</span>
                </div>
              </div>
              <button onClick={() => setSelectedIdea(null)} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            <div style={{ padding: '24px', overflowY: 'auto' }}>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-dark)', lineHeight: 1.6, marginBottom: 24, padding: 16, backgroundColor: 'var(--bg-color)', borderRadius: 'var(--radius-md)' }}>
                {selectedIdea.desc}
              </p>

              <h3 style={{ fontSize: '1.1rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-dark)' }}>
                <MessageCircle size={18} /> Discussion ({selectedIdea.comments})
              </h3>
              
              {/* Comments */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
                {(selectedIdea.commentsList || []).length === 0 ? (
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No comments yet. Be the first to comment!</div>
                ) : (
                  (selectedIdea.commentsList || []).map((c) => (
                    <div key={c.id} style={{ display: 'flex', gap: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: 'var(--primary-blue)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 600 }}>
                        {c.author.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.02)', padding: '12px 16px', borderRadius: '0 var(--radius-md) var(--radius-md) var(--radius-md)' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: 4 }}>{c.author} <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 8 }}>{c.createdLabel}</span></div>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>{c.text}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Comment Input */}
              <div style={{ display: 'flex', gap: 12 }}>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Write a comment..." 
                  style={{ flex: 1 }}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddComment();
                  }}
                />
                <button className="btn-primary" onClick={handleAddComment}>Post</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
};

export default Innovation;

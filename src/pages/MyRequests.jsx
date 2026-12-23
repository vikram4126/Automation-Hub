import React, { useState, useEffect } from 'react';
import { Search, Eye, X, Sparkles, CheckCircle, Clock, Lightbulb, FileText } from 'lucide-react';
import { api } from '../api/client';
import { useRole } from '../context/RoleContext';

const MyRequests = () => {
  const { currentUserName, selectedFy } = useRole();
  const [activeTab, setActiveTab] = useState('requests'); // 'requests' | 'ideas'
  const [selectedReq, setSelectedReq] = useState(null);
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [requests, setRequests] = useState([]);
  const [myIdeas, setMyIdeas] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    api.getRequests({ submittedBy: currentUserName, fy: selectedFy })
      .then(data => {
        setRequests(data.map(r => ({
          ...r,
          owner: r.pickedBy || 'Unassigned',
          aiTime: r.aiTime,
          statusLabel: r.status === 'done'
            ? 'Completed'
            : r.status === 'rejected'
              ? 'Rejected'
              : r.status === 'duplicate'
                ? 'Closed (Duplicate)'
                : (r.status === 'open' ? 'Pending Review' : 'In Progress')
        })));
      })
      .catch(console.error);

    api.getIdeas(selectedFy)
      .then(ideas => {
        const mine = ideas.filter(i =>
          i.author?.toLowerCase() === currentUserName?.toLowerCase()
        );
        setMyIdeas(mine.map(i => ({
          ...i,
          statusLabel: i.rejected
            ? 'Declined'
            : i.deployed
              ? 'Deployed'
              : i.approved
                ? 'Accepted'
                : 'Pending Approval'
        })));
      })
      .catch(console.error);
  }, [currentUserName, selectedFy]);

  const filteredRequests = requests.filter(r => {
    if (statusFilter !== 'All' && r.statusLabel !== statusFilter) return false;
    if (searchQuery.trim() && !r.title.toLowerCase().includes(searchQuery.toLowerCase()) && !r.id.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredIdeas = myIdeas.filter(i => {
    if (statusFilter !== 'All' && i.statusLabel !== statusFilter) return false;
    if (searchQuery.trim() && !i.title.toLowerCase().includes(searchQuery.toLowerCase()) && !`idea-${i.id}`.includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    setStatusFilter('All');
  };

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 6, color: 'var(--primary-blue)' }}>My Requests &amp; Submitted Ideas</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Track your submitted automation requests, ideas, approval status, and earned points.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="search-bar" style={{ width: 240 }}>
            <Search size={16} />
            <input type="text" placeholder="Search title or ID..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <select
            className="btn-secondary"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '6px 12px', cursor: 'pointer' }}
          >
            <option value="All">All Status</option>
            {activeTab === 'requests' ? (
              <>
                <option value="Pending Review">Pending Review</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Rejected">Rejected</option>
              </>
            ) : (
              <>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Accepted">Accepted</option>
                <option value="Deployed">Deployed</option>
                <option value="Declined">Declined</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Summary Bar + Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'inline-flex', gap: 8, padding: 4, backgroundColor: 'var(--card-white)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <button
            type="button"
            onClick={() => handleSwitchTab('requests')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 6, fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer',
              backgroundColor: activeTab === 'requests' ? 'var(--primary-blue)' : 'transparent',
              color: activeTab === 'requests' ? '#fff' : 'var(--text-muted)',
            }}
          >
            <FileText size={15} /> Automation Requests ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('ideas')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 6, fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer',
              backgroundColor: activeTab === 'ideas' ? 'var(--primary-blue)' : 'transparent',
              color: activeTab === 'ideas' ? '#fff' : 'var(--text-muted)',
            }}
          >
            <Lightbulb size={15} /> Submitted Ideas ({myIdeas.length})
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 600 }}>
          <span className="badge badge-info">Requests: {requests.length} ({requests.filter(r => r.status === 'done').length} Done)</span>
          <span className="badge badge-success">Ideas Accepted: {myIdeas.filter(i => i.approved).length}/{myIdeas.length}</span>
          {myIdeas.filter(i => !i.approved && !i.rejected).length > 0 && (
            <span className="badge badge-warning">Pending Ideas: {myIdeas.filter(i => !i.approved && !i.rejected).length}</span>
          )}
        </div>
      </div>

      {activeTab === 'requests' ? (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-color)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Request ID</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Title</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Submitted On</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Status</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Owner</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No matching automation requests found.
                  </td>
                </tr>
              ) : filteredRequests.map((req, idx) => (
                <tr key={req.id} style={{ borderBottom: idx !== filteredRequests.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <td style={{ padding: '14px 20px', fontWeight: 600 }}>{req.id}</td>
                  <td style={{ padding: '14px 20px' }}>{req.title}</td>
                  <td style={{ padding: '14px 20px', color: 'var(--text-muted)' }}>{req.date}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <span
                      className={`badge ${req.statusLabel === 'Completed' ? 'badge-success' : req.statusLabel === 'In Progress' ? 'badge-info' : 'badge-warning'}`}
                      style={req.statusLabel === 'Rejected' ? { backgroundColor: 'rgba(231,76,60,0.12)', color: '#C0392B' } : undefined}
                    >
                      {req.statusLabel}
                    </span>
                  </td>
                  <td style={{ padding: '14px 20px' }}>{req.owner}</td>
                  <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                    <button className="btn-secondary" style={{ padding: '6px 12px' }} onClick={() => setSelectedReq(req)}>
                      <Eye size={14} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-color)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Idea ID</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Idea Title</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Status</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Points Earned</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)' }}>Linked Request</th>
                <th style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-muted)', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredIdeas.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No submitted ideas found yet. Share an idea from the Dashboard or Ideas &amp; Innovators page!
                  </td>
                </tr>
              ) : filteredIdeas.map((idea, idx) => (
                <tr key={idea.id} style={{ borderBottom: idx !== filteredIdeas.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <td style={{ padding: '14px 20px', fontWeight: 600 }}>IDEA-{idea.id}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ fontWeight: 600 }}>{idea.title}</div>
                    {idea.rejected && idea.rejectionReason && (
                      <div style={{ fontSize: '0.76rem', color: '#C0392B', marginTop: 3 }}>
                        Decline Reason: {idea.rejectionReason}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <span
                      className={`badge ${idea.statusLabel === 'Accepted' || idea.statusLabel === 'Deployed' ? 'badge-success' : 'badge-warning'}`}
                      style={idea.statusLabel === 'Declined' ? { backgroundColor: 'rgba(231,76,60,0.12)', color: '#C0392B' } : undefined}
                    >
                      {idea.statusLabel}
                    </span>
                  </td>
                  <td style={{ padding: '14px 20px', fontWeight: 700, color: idea.approved ? 'var(--success-green)' : idea.rejected ? '#C0392B' : 'var(--text-muted)' }}>
                    {idea.approved ? `+${idea.pts} pts` : '0 pts'}
                  </td>
                  <td style={{ padding: '14px 20px', color: 'var(--text-muted)' }}>
                    {idea.linkedRequestCode || '—'}
                  </td>
                  <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                    <button className="btn-secondary" style={{ padding: '6px 12px' }} onClick={() => setSelectedIdea(idea)}>
                      <Eye size={14} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View Request Modal */}
      {selectedReq && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }} onClick={() => setSelectedReq(null)}>
          <div style={{
            backgroundColor: 'var(--card-white)', width: '600px', borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
            display: 'flex', flexDirection: 'column',
            animation: 'fadeSlideUp 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4 }}>{selectedReq.id}</div>
                <h2 style={{ fontSize: '1.4rem', color: 'var(--primary-blue)', margin: 0 }}>{selectedReq.title}</h2>
              </div>
              <button onClick={() => setSelectedReq(null)} style={{ color: 'var(--text-muted)' }}><X size={24} /></button>
            </div>

            <div style={{ padding: '24px', overflowY: 'auto', maxHeight: '60vh' }}>
              
              <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
                <span
                  className={`badge ${selectedReq.statusLabel === 'Completed' ? 'badge-success' : selectedReq.statusLabel === 'In Progress' ? 'badge-info' : 'badge-warning'}`}
                  style={selectedReq.statusLabel === 'Rejected' ? { backgroundColor: 'rgba(231,76,60,0.12)', color: '#C0392B' } : undefined}
                >
                  {selectedReq.statusLabel === 'Completed' ? <CheckCircle size={14} style={{marginRight: 4}}/> : <Clock size={14} style={{marginRight: 4}}/>}
                  Status: {selectedReq.statusLabel}
                </span>
                <span className="badge badge-info">Owner: {selectedReq.owner}</span>
              </div>

              {selectedReq.status === 'rejected' && selectedReq.rejectionReason && (
                <div style={{ marginBottom: 18, padding: '12px 14px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(231,76,60,0.08)', border: '1px solid rgba(231,76,60,0.28)', color: '#C0392B', fontSize: '0.88rem' }}>
                  <strong>Rejection Reason:</strong> {selectedReq.rejectionReason}
                </div>
              )}

              {selectedReq.statusLabel !== 'Pending Review' && selectedReq.status !== 'rejected' && (
                <div style={{ marginBottom: 24, padding: 16, border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 8 }}>
                    <span style={{ fontWeight: 600 }}>Development Progress: {selectedReq.progress}%</span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Target: {selectedReq.deadline}</span>
                  </div>
                  <div style={{ height: 8, backgroundColor: 'var(--bg-color)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${selectedReq.progress}%`, height: '100%', backgroundColor: selectedReq.statusLabel === 'Completed' ? 'var(--success-green)' : 'var(--primary-blue)', borderRadius: 4 }}></div>
                  </div>
                </div>
              )}

              <h3 style={{ fontSize: '1.1rem', marginBottom: 8, color: 'var(--text-dark)' }}>My Original Request</h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 24, padding: 16, backgroundColor: 'var(--bg-color)', borderRadius: 'var(--radius-md)' }}>
                "{selectedReq.desc}"
              </p>

              <h3 style={{ fontSize: '1.1rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-purple)' }}>
                <Sparkles size={18} /> Copilot Insights Saved
              </h3>
              <div style={{
                backgroundColor: 'rgba(114, 19, 234, 0.04)', borderLeft: '3px solid var(--accent-purple)',
                padding: '16px', borderRadius: '0 var(--radius-md) var(--radius-md) 0',
                display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16
              }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Approved Technology</div>
                  <div style={{ fontWeight: 600, color: 'var(--primary-blue)' }}>{selectedReq.aiTech}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Complexity</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-dark)' }}>{selectedReq.aiComp}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Target Timeline</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-dark)' }}>{selectedReq.aiTime}</div>
                </div>
              </div>

            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn-secondary" onClick={() => setSelectedReq(null)}>Close</button>
            </div>

          </div>
        </div>
      )}

      {/* View Idea Modal */}
      {selectedIdea && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
        }} onClick={() => setSelectedIdea(null)}>
          <div style={{
            backgroundColor: 'var(--card-white)', width: 560, maxWidth: '94vw',
            borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden',
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>IDEA-{selectedIdea.id} · {selectedIdea.tag}</div>
                <h2 style={{ fontSize: '1.28rem', color: 'var(--primary-blue)', margin: '4px 0 0' }}>{selectedIdea.title}</h2>
              </div>
              <button onClick={() => setSelectedIdea(null)} style={{ color: 'var(--text-muted)' }}><X size={22} /></button>
            </div>
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span
                  className={`badge ${selectedIdea.approved ? 'badge-success' : 'badge-warning'}`}
                  style={selectedIdea.rejected ? { backgroundColor: 'rgba(231,76,60,0.12)', color: '#C0392B' } : undefined}
                >
                  Status: {selectedIdea.statusLabel}
                </span>
                <span className="badge badge-info">
                  Points: {selectedIdea.approved ? `+${selectedIdea.pts} pts` : '0 pts'}
                </span>
                {selectedIdea.linkedRequestCode && (
                  <span className="badge badge-success">Linked Request: {selectedIdea.linkedRequestCode}</span>
                )}
              </div>

              {selectedIdea.rejected && selectedIdea.rejectionReason && (
                <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: 'rgba(231,76,60,0.08)', border: '1px solid rgba(231,76,60,0.28)', color: '#C0392B', fontSize: '0.86rem' }}>
                  <strong>Declined by {selectedIdea.rejectedBy || 'Ses Priye'}:</strong> {selectedIdea.rejectionReason}
                </div>
              )}

              {!selectedIdea.approved && !selectedIdea.rejected && (
                <div style={{ padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(243,156,18,0.08)', border: '1px solid rgba(243,156,18,0.28)', color: '#9A6B00', fontSize: '0.84rem' }}>
                  Awaiting Ses Priye&apos;s approval. Points (+50) are awarded only after acceptance.
                </div>
              )}

              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>Idea Description</div>
                <div style={{ padding: 12, borderRadius: 8, backgroundColor: 'var(--bg-color)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                  {selectedIdea.desc}
                </div>
              </div>
            </div>
            <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn-secondary" onClick={() => setSelectedIdea(null)}>Close</button>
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

export default MyRequests;

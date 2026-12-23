import React, { useState, useMemo } from 'react';
import { ListChecks, Lightbulb } from 'lucide-react';
import { useRole } from '../context/RoleContext';

const STATUS_LABEL = {
  open: 'Approved · Open',
  picked: 'Picked',
  dev: 'In Dev',
  test: 'Testing',
  done: 'Completed',
  declined: 'Declined',
};

const MyRequests = () => {
  const { requests, ideas, currentUser } = useRole();
  const [tab, setTab] = useState('requests'); // 'requests' | 'ideas'

  const myRequests = useMemo(() => {
    return requests.filter(r => r.submittedByEmail === currentUser?.email);
  }, [requests, currentUser]);

  const myIdeas = useMemo(() => {
    return ideas.filter(i => i.authorEmail === currentUser?.email);
  }, [ideas, currentUser]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', margin: '0 0 4px', color: '#00338d' }}>
          My Submissions
        </h1>
        <p style={{ color: '#64748b', margin: 0, fontSize: '0.88rem' }}>
          Track your submitted automation requests and ideas with Ses Priye approval status and live developer progress.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setTab('requests')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 8,
            fontSize: '0.82rem',
            fontWeight: 700,
            background: tab === 'requests' ? '#00338d' : '#fff',
            color: tab === 'requests' ? '#fff' : '#475569',
            border: '1px solid #cbd5e1',
          }}
        >
          <ListChecks size={15} /> Automation Requests ({myRequests.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('ideas')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 8,
            fontSize: '0.82rem',
            fontWeight: 700,
            background: tab === 'ideas' ? '#00338d' : '#fff',
            color: tab === 'ideas' ? '#fff' : '#475569',
            border: '1px solid #cbd5e1',
          }}
        >
          <Lightbulb size={15} /> Submitted Ideas ({myIdeas.length})
        </button>
      </div>

      {tab === 'requests' ? (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          {myRequests.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
              You have not submitted any automation requests in this FY yet.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: '12px 14px' }}>ID</th>
                  <th style={{ padding: '12px 14px' }}>Title</th>
                  <th style={{ padding: '12px 14px' }}>Ses Approval</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px' }}>Assigned Team</th>
                  <th style={{ padding: '12px 14px' }}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {myRequests.map(req => (
                  <tr key={req.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#00338d' }}>{req.id}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{req.title}</div>
                      {req.rejectionReason && (
                        <div style={{ fontSize: '0.75rem', color: '#991b1b', marginTop: 2 }}>
                          Decline Reason: {req.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: req.approvalStatus === 'Approved' ? '#dcfce7' : req.approvalStatus === 'Declined' ? '#fee2e2' : '#fef3c7',
                          color: req.approvalStatus === 'Approved' ? '#166534' : req.approvalStatus === 'Declined' ? '#991b1b' : '#92400e',
                        }}
                      >
                        {req.approvalStatus}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 600, color: '#334155' }}>
                      {req.approvalStatus === 'Pending' ? 'Awaiting Approval' : (STATUS_LABEL[req.status] || req.status)}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>
                      {req.teamSplits?.length > 0
                        ? req.teamSplits.map(m => `${m.name}${m.sharePct === null ? ' (Pending %)' : ` (${m.sharePct}%)`}`).join(', ')
                        : (req.pickedBy || 'Unassigned')}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#00338d' }}>{req.progress || 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          {myIdeas.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
              You have not submitted any ideas in this FY yet.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: '12px 14px' }}>Idea</th>
                  <th style={{ padding: '12px 14px' }}>Category</th>
                  <th style={{ padding: '12px 14px' }}>Votes</th>
                  <th style={{ padding: '12px 14px' }}>Ses Review</th>
                </tr>
              </thead>
              <tbody>
                {myIdeas.map(idea => (
                  <tr key={idea.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{idea.title}</div>
                      {idea.rejectionReason && (
                        <div style={{ fontSize: '0.75rem', color: '#991b1b', marginTop: 2 }}>
                          Decline Reason: {idea.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px' }}>{idea.tag}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700 }}>{idea.votes}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: idea.status === 'Approved' ? '#dcfce7' : idea.status === 'Declined' ? '#fee2e2' : '#fef3c7',
                          color: idea.status === 'Approved' ? '#166534' : idea.status === 'Declined' ? '#991b1b' : '#92400e',
                        }}
                      >
                        {idea.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default MyRequests;

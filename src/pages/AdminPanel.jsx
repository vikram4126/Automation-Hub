import React, { useState, useEffect } from 'react';
import { Settings, Users, Database, Plus, Trash2, X } from 'lucide-react';
import { api } from '../api/client';

const AdminPanel = () => {
  const [activeModal, setActiveModal] = useState(null); // 'rules' | 'users' | 'settings'
  const [rules, setRules] = useState([]);
  const [users, setUsers] = useState([]);
  const [newRule, setNewRule] = useState({
    ruleName: '',
    keywords: '',
    ruleType: 'TechRecommendation',
    suggestedTech: 'Power Automate (Cloud Flow)',
    complexity: 'Medium',
    timeline: '2 Weeks',
    message: '',
  });
  const [newUser, setNewUser] = useState({ name: '', role: 'Developer' });

  useEffect(() => {
    api.getCopilotRules().then(setRules).catch(console.error);
    api.getUsers().then(setUsers).catch(console.error);
  }, []);

  const handleAddRule = async () => {
    if (!newRule.ruleName.trim() || !newRule.keywords.trim()) return;
    try {
      const created = await api.createCopilotRule(newRule);
      setRules(prev => [...prev, created]);
      setNewRule({
        ruleName: '',
        keywords: '',
        ruleType: 'TechRecommendation',
        suggestedTech: 'Power Automate (Cloud Flow)',
        complexity: 'Medium',
        timeline: '2 Weeks',
        message: '',
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteRule = async (id) => {
    try {
      await api.deleteCopilotRule(id);
      setRules(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddUser = async () => {
    if (!newUser.name.trim()) return;
    try {
      const created = await api.createUser(newUser);
      setUsers(prev => [...prev, created]);
      setNewUser({ name: '', role: 'Developer' });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: 8, color: 'var(--primary-blue)' }}>Admin Panel</h1>
        <p style={{ color: 'var(--text-muted)' }}>System configuration and SQLite rule management.</p>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Database size={20} color="var(--primary-blue)" /> Copilot Rules ({rules.length} active in SQLite)
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 16 }}>
          Manage the keywords that trigger the "Rule-Based Engine" for the Automation Copilot panel.
        </p>
        <button className="btn-secondary" onClick={() => setActiveModal('rules')}>Manage Rules List</button>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={20} color="var(--secondary-blue)" /> User Management ({users.length} users)
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 16 }}>
          Assign developers to the Automation Team group and manage Leadership access.
        </p>
        <button className="btn-secondary" onClick={() => setActiveModal('users')}>Manage Team Users</button>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1.1rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Settings size={20} color="var(--accent-purple)" /> System Settings
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 16 }}>
          View ROI calculation multipliers and SQLite database status.
        </p>
        <button className="btn-secondary" onClick={() => setActiveModal('settings')}>Open Settings Panel</button>
      </div>

      {/* Rules Modal */}
      {activeModal === 'rules' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setActiveModal(null)}>
          <div style={{ backgroundColor: 'var(--card-white)', width: '760px', maxHeight: '85vh', borderRadius: 'var(--radius-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--primary-blue)', margin: 0 }}>Copilot Rules (SQLite)</h2>
              <button onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div style={{ padding: 24, overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 12 }}>
                <input className="form-control" placeholder="Rule Name" value={newRule.ruleName} onChange={e => setNewRule({ ...newRule, ruleName: e.target.value })} />
                <input className="form-control" placeholder="Keywords (comma-separated)" value={newRule.keywords} onChange={e => setNewRule({ ...newRule, keywords: e.target.value })} />
                <input className="form-control" placeholder="Suggested Tech" value={newRule.suggestedTech} onChange={e => setNewRule({ ...newRule, suggestedTech: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                <input className="form-control" placeholder="Copilot recommendation message..." value={newRule.message} onChange={e => setNewRule({ ...newRule, message: e.target.value })} />
                <button className="btn-primary" onClick={handleAddRule} style={{ whiteSpace: 'nowrap' }}><Plus size={16} /> Add Rule</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rules.map(rule => (
                  <div key={rule.id} style={{ padding: 12, border: '1px solid var(--border-color)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{rule.ruleName} <span className="badge badge-info" style={{ marginLeft: 8 }}>{rule.ruleType}</span></div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Keywords: {rule.keywords} · Tech: {rule.suggestedTech}</div>
                    </div>
                    <button onClick={() => handleDeleteRule(rule.id)} style={{ color: '#E74C3C', cursor: 'pointer' }}><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Modal */}
      {activeModal === 'users' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setActiveModal(null)}>
          <div style={{ backgroundColor: 'var(--card-white)', width: '600px', maxHeight: '85vh', borderRadius: 'var(--radius-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--primary-blue)', margin: 0 }}>Team Users</h2>
              <button onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div style={{ padding: 24, overflowY: 'auto' }}>
              <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                <input className="form-control" placeholder="Full Name" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} />
                <select className="form-control" style={{ maxWidth: 160 }} value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value })}>
                  <option>Developer</option>
                  <option>Employee</option>
                  <option>Leadership</option>
                </select>
                <button className="btn-primary" onClick={handleAddUser}><Plus size={16} /> Add</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {users.map(u => (
                  <div key={u.id} style={{ padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: 8, display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>{u.name}</strong> ({u.role})</span>
                    <span style={{ color: 'var(--success-green)', fontWeight: 600 }}>{u.points} pts · {u.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {activeModal === 'settings' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setActiveModal(null)}>
          <div style={{ backgroundColor: 'var(--card-white)', width: '500px', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--primary-blue)', margin: 0 }}>System Settings</h2>
              <button onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div style={{ padding: 24, fontSize: '0.9rem', lineHeight: 1.7 }}>
              <div><strong>Backend Engine:</strong> ASP.NET Core Web API (.NET 11)</div>
              <div><strong>Database:</strong> SQLite (<code>backend/automationhub.db</code>)</div>
              <div><strong>ROI Multipliers:</strong> Daily ×250, Weekly ×52, Monthly ×12, Ad-hoc ×1</div>
              <div><strong>Gamification:</strong> 10 pts/hr saved + Complexity Bonus (100 / 250 / 500)</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;

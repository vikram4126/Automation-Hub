import React, { useState, useEffect } from 'react';
import { Settings, Database, Plus, Trash2, Upload, GitBranch, Shield } from 'lucide-react';
import { api } from '../api/client';
import OrgChartTree from '../components/OrgChartTree';
import { useRole } from '../context/RoleContext';
import Toast, { useToast } from '../components/Toast';

const AdminPanel = () => {
  const { currentRole, ROLES } = useRole();
  const isAdmin = currentRole === ROLES.ADMIN;

  const [activeTab, setActiveTab] = useState('org'); // 'org' | 'import' | 'rules' | 'settings'
  const [rules, setRules] = useState([]);
  const [csvText, setCsvText] = useState('');
  const [defaultPwd, setDefaultPwd] = useState('Wecome@123');
  const [importStatus, setImportStatus] = useState(null);
  const { toast, showToast } = useToast();

  const [newRule, setNewRule] = useState({
    ruleName: '',
    keywords: '',
    ruleType: 'TechRecommendation',
    suggestedTech: 'Power Automate (Cloud Flow)',
    complexity: 'Medium',
    timeline: '2 Weeks',
    message: '',
  });

  useEffect(() => {
    api.getCopilotRules().then(setRules).catch(console.error);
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
      showToast('Copilot rule added!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to add rule', 'error');
    }
  };

  const handleDeleteRule = async (id) => {
    try {
      await api.deleteCopilotRule(id);
      setRules(prev => prev.filter(r => r.id !== id));
      showToast('Rule deleted.', 'warning');
    } catch (err) {
      showToast(err.message || 'Failed to delete rule', 'error');
    }
  };

  const handleImportCsv = async () => {
    if (!csvText.trim()) return;
    setImportStatus({ message: 'Importing...', type: 'info' });
    try {
      const res = await api.importUsers(csvText, defaultPwd);
      setImportStatus({ message: res.message, type: 'success' });
      showToast(res.message, 'success');
    } catch (err) {
      const msg = err.message || 'Import failed';
      setImportStatus({ message: msg, type: 'error' });
      showToast(msg, 'error');
    }
  };

  const handleCsvFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCsvText(String(ev.target?.result || ''));
    reader.readAsText(file);
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: 4, color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Shield size={22} /> Admin Panel
        </h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Manage organization tree, employee roles, Excel imports, and Copilot rules.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { id: 'org', label: 'Org Chart & Roles', icon: GitBranch },
          { id: 'import', label: 'Excel / CSV Bulk Import', icon: Upload },
          { id: 'rules', label: `Copilot Rules (${rules.length})`, icon: Database },
          { id: 'settings', label: 'System Settings', icon: Settings },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '8px 16px', fontSize: '0.88rem' }}
          >
            <tab.icon size={15} /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'org' && <OrgChartTree canEdit={isAdmin} />}

      {activeTab === 'import' && (
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>Bulk Import Employees from Excel / CSV</h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 16 }}>
            Copy rows directly from Excel (including header row) and paste below, or upload a <code>.csv</code> file.
            Supported headers: <code>Employee Name</code>, <code>India Email</code>, <code>IN username</code>, <code>IND Emp ID</code>, <code>BU</code>, <code>PM 1</code>, <code>Designation</code>, <code>Role</code>.
          </p>
          <div style={{ display: 'flex', gap: 12, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <label className="btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> Choose .CSV File
              <input type="file" accept=".csv,.txt,.tsv" style={{ display: 'none' }} onChange={handleCsvFileUpload} />
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Default Password:</span>
              <input className="form-control" style={{ width: 160 }} value={defaultPwd} onChange={e => setDefaultPwd(e.target.value)} />
            </div>
          </div>
          <textarea
            className="form-control"
            style={{ minHeight: 220, fontFamily: 'monospace', fontSize: '0.8rem', marginBottom: 14 }}
            placeholder="Paste copied Excel table rows here..."
            value={csvText}
            onChange={e => setCsvText(e.target.value)}
          />
          {importStatus?.message && (
            <div style={{
              padding: '10px 14px', borderRadius: 8, fontWeight: 600, fontSize: '0.88rem', marginBottom: 14,
              backgroundColor: importStatus.type === 'error' ? 'rgba(220,38,38,0.1)' : importStatus.type === 'info' ? 'rgba(0,51,141,0.08)' : 'rgba(22,163,74,0.1)',
              color: importStatus.type === 'error' ? '#dc2626' : importStatus.type === 'info' ? 'var(--primary-blue)' : '#16a34a',
            }}>
              {importStatus.message}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn-primary" onClick={handleImportCsv} disabled={!csvText.trim()}>
              Import Employees to SQLite
            </button>
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: 14 }}>Copilot Rules Engine (SQLite)</h3>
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
                <button onClick={() => handleDeleteRule(rule.id)} style={{ color: '#E74C3C', cursor: 'pointer', background: 'none', border: 'none' }}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="card" style={{ fontSize: '0.92rem', lineHeight: 1.9 }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>System Configuration</h3>
          <div><strong>Backend Engine:</strong> ASP.NET Core Web API + JWT Authentication</div>
          <div><strong>Database:</strong> SQLite (<code>backend/automationhub.db</code>)</div>
          <div><strong>File Uploads:</strong> Stored in <code>backend/uploads/</code> + SQLite metadata</div>
          <div><strong>Default Onboarding Password:</strong> <code>Wecome@123</code> (forced reset on first login)</div>
          <div><strong>ROI Multipliers:</strong> Daily ×250, Weekly ×52, Monthly ×12, Ad-hoc ×1</div>
          <div><strong>Gamification:</strong> 10 pts/hr saved + Complexity Bonus (100 / 250 / 500)</div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
};

export default AdminPanel;

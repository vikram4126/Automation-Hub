import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Clock, CheckCircle, AlertCircle, Zap, Users, TrendingUp, Trophy } from 'lucide-react';
import { useRole } from '../context/RoleContext';
import { api } from '../api/client';

const Dashboard = () => {
  const { currentRole, currentUserName, ROLES } = useRole();
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    api.getDashboard(currentUserName).then(setDashboard).catch(console.error);
  }, [currentUserName]);

  const handleExport = async () => {
    try {
      const report = await api.getReports();
      const rows = (report?.tableData || []).map(r => `${r.project},${r.dept},${r.dev},${r.tech},${r.hours}`);
      const csvContent = ["Project Name,Department,Developer,Technology,Hours Saved (Annual)", ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'Leadership_Overview_Report.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
    }
  };

  const executiveData = dashboard?.executiveData || [];
  const deptData = dashboard?.deptData || [];
  const COLORS = ['#00338d', '#00b8f5', '#7213ea', '#fd349c', '#00b894', '#f39c12']; // KPMG Brand Colors
  const recentActivity = dashboard?.recentActivity || [];
  const myStats = dashboard?.myStats || { openRequests: 0, inDevelopment: 0, ideasSubmitted: 0, approvedIdeas: 0, hoursSaved: 45, points: 450, badge: 'Innovator' };

  const renderExecutiveView = () => (
    <>
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="card kpi-card">
          <div className="kpi-title">Total Hours Saved (YTD)</div>
          <div className="kpi-value">{(dashboard?.totalHoursSaved ?? 0).toLocaleString()}</div>
          <div className="kpi-trend up"><TrendingUp size={14}/> ↑ 15% vs FY Last Year</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-title">Est. Financial Value</div>
          <div className="kpi-value" style={{ color: 'var(--success-green)' }}>${dashboard?.estFinancialValue ?? 0}K</div>
          <div className="kpi-trend">Calculated at $40/hr average</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-title">Active Projects</div>
          <div className="kpi-value">{dashboard?.activeProjects ?? 0}</div>
          <div className="kpi-trend up">Across {dashboard?.deptCount ?? 0} Departments (Oct–Jun)</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-title">Avg. Time to Market</div>
          <div className="kpi-value" style={{ fontSize: '1.5rem', marginTop: 8 }}>2.5 Weeks</div>
          <div className="kpi-trend">From Idea to Deployment</div>
        </div>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginBottom: 24 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h2 style={{ fontSize: '1.1rem', margin: 0 }}>ROI Trend — Hours Saved (Oct–Sep FY)</h2>
            <button className="btn-secondary" style={{ fontSize: '0.85rem' }} onClick={handleExport}>Export</button>
          </div>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={executiveData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                <Bar dataKey="roi" fill="var(--success-green)" radius={[4, 4, 0, 0]} name="Hours Saved" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: 24 }}>ROI by Department</h2>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={deptData} cx="50%" cy="45%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {deptData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value} hrs`} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );

  const renderStandardView = () => (
    <>
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="card kpi-card">
          <div className="kpi-title">My Open Requests</div>
          <div className="kpi-value">{myStats.openRequests}</div>
          <div className="kpi-trend up">{myStats.inDevelopment} in Development</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-title">Ideas Submitted</div>
          <div className="kpi-value">{myStats.ideasSubmitted}</div>
          <div className="kpi-trend up">{myStats.approvedIdeas} Approved by Manager</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-title">My Time Saved</div>
          <div className="kpi-value">{myStats.hoursSaved} hrs</div>
          <div className="kpi-trend up">This Financial Year</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-title">My Points & Badge</div>
          <div className="kpi-value" style={{ color: '#F1C40F', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={28} /> {myStats.points} pts
          </div>
          <div className="kpi-trend up">⭐ {myStats.badge}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginBottom: 24 }}>
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: 24 }}>Automation Pipeline (Oct–Sep FY)</h2>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={executiveData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                <Bar dataKey="requests" fill="var(--primary-blue)" radius={[4, 4, 0, 0]} name="New Requests" />
                <Bar dataKey="completed" fill="var(--success-green)" radius={[4, 4, 0, 0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: 24 }}>Recent Activity</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {recentActivity.map(activity => (
              <div key={activity.id} style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%', backgroundColor: 'var(--bg-color)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-blue)'
                }}>
                  {activity.status === 'Completed' ? <CheckCircle size={20} color="var(--success-green)" /> : 
                   activity.status === 'In Progress' ? <Clock size={20} color="var(--secondary-blue)" /> :
                   <AlertCircle size={20} color="var(--accent-purple)" />}
                </div>
                <div>
                  <div style={{ fontWeight: 500, fontSize: '0.95rem' }}>{activity.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {activity.user} • {activity.time}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', color: 'var(--primary-blue)' }}>
          {currentRole === ROLES.LEADERSHIP ? 'Executive Dashboard' : 'Automation Dashboard'}
        </h1>
        {currentRole === ROLES.LEADERSHIP && (
          <button className="btn-primary" onClick={handleExport}>
            <Zap size={16} /> Export Report
          </button>
        )}
      </div>

      {currentRole === ROLES.LEADERSHIP ? renderExecutiveView() : renderStandardView()}
    </div>
  );
};

export default Dashboard;

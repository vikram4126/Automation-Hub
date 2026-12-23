import React, { useMemo } from 'react';
import { BarChart3, Download, Clock, PoundSterling, CheckCircle2, Users } from 'lucide-react';
import { useRole, formatFyRange } from '../context/RoleContext';

const HOURLY_RATE_GBP = 38;
const FY_MONTHS = [
  { idx: 9, label: 'Oct' },
  { idx: 10, label: 'Nov' },
  { idx: 11, label: 'Dec' },
  { idx: 0, label: 'Jan' },
  { idx: 1, label: 'Feb' },
  { idx: 2, label: 'Mar' },
  { idx: 3, label: 'Apr' },
  { idx: 4, label: 'May' },
  { idx: 5, label: 'Jun' },
  { idx: 6, label: 'Jul' },
  { idx: 7, label: 'Aug' },
  { idx: 8, label: 'Sep' },
];

const Reports = () => {
  const { requests, ideas, selectedFy } = useRole();

  const analytics = useMemo(() => {
    const approved = requests.filter(r => r.approvalStatus === 'Approved');
    const completed = approved.filter(r => r.status === 'done');
    const active = approved.filter(r => ['picked', 'dev', 'test'].includes(r.status));
    const totalHoursSaved = completed.reduce((s, r) => s + (r.hoursSaved || 0), 0);
    const totalValueGbp = totalHoursSaved * HOURLY_RATE_GBP;
    const completionRate = approved.length > 0 ? Math.round((completed.length / approved.length) * 100) : 0;

    // Monthly Oct-Sep distribution
    const monthlyMap = Object.fromEntries(FY_MONTHS.map(m => [m.idx, 0]));
    completed.forEach(r => {
      const dt = new Date(r.lastUpdatedAt || r.submittedAt);
      const mIdx = Number.isNaN(dt.getTime()) ? 0 : dt.getMonth();
      monthlyMap[mIdx] = (monthlyMap[mIdx] || 0) + (r.hoursSaved || 0);
    });
    const monthlySeries = FY_MONTHS.map(m => ({ label: m.label, hours: monthlyMap[m.idx] || 0 }));
    const maxMonthHours = Math.max(...monthlySeries.map(m => m.hours), 10);

    // Dept breakdown
    const deptMap = {};
    requests.forEach(r => {
      if (!deptMap[r.dept]) deptMap[r.dept] = { count: 0, done: 0, hours: 0 };
      deptMap[r.dept].count += 1;
      if (r.status === 'done') {
        deptMap[r.dept].done += 1;
        deptMap[r.dept].hours += r.hoursSaved || 0;
      }
    });
    const depts = Object.entries(deptMap)
      .map(([dept, stats]) => ({ dept, ...stats }))
      .sort((a, b) => b.hours - a.hours || b.count - a.count);

    // Tech stack counts
    const techMap = {};
    approved.forEach(r => {
      (r.technologiesUsed || []).forEach(t => {
        techMap[t] = (techMap[t] || 0) + 1;
      });
    });
    const technologies = Object.entries(techMap)
      .map(([tech, count]) => ({ tech, count }))
      .sort((a, b) => b.count - a.count);

    // Team Collaboration & Ses-Approved % Split contribution table
    const memberMap = {};
    completed.forEach(r => {
      const splits = r.teamSplits || [];
      splits.forEach(m => {
        if (!memberMap[m.email]) {
          memberMap[m.email] = { name: m.name, projects: 0, creditedHours: 0, pendingSplitCount: 0 };
        }
        memberMap[m.email].projects += 1;
        if (m.sharePct !== null && m.sharePct !== undefined && r.splitApprovedBySes) {
          memberMap[m.email].creditedHours += Math.round(((r.hoursSaved || 0) * m.sharePct) / 100);
        } else {
          memberMap[m.email].pendingSplitCount += 1;
        }
      });
    });
    const teamContrib = Object.values(memberMap).sort((a, b) => b.creditedHours - a.creditedHours);

    return {
      approved,
      completed,
      active,
      totalHoursSaved,
      totalValueGbp,
      completionRate,
      monthlySeries,
      maxMonthHours,
      depts,
      technologies,
      teamContrib,
    };
  }, [requests]);

  const exportCsv = () => {
    const header = ['RequestID', 'Title', 'Department', 'Status', 'ProgressPct', 'AnnualHoursSaved', 'ValueGBP', 'LeadDeveloper', 'TeamAndSesSplit', 'FinancialYear'];
    const rows = requests.map(r => [
      r.id,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      r.dept,
      r.status,
      r.progress || 0,
      r.hoursSaved || 0,
      (r.hoursSaved || 0) * HOURLY_RATE_GBP,
      `"${r.pickedBy || 'Unassigned'}"`,
      `"${(r.teamSplits || []).map(m => `${m.name}:${m.sharePct === null ? 'Pending' : `${m.sharePct}%`}`).join('; ')}"`,
      r.financialYear,
    ]);
    const csv = [header.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Automation_Hub_${selectedFy.replace(/\s+/g, '_')}_Report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', margin: '0 0 4px', color: '#00338d', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={22} /> Executive Automation Reports
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.88rem' }}>
            Sol, Kumaran &amp; Ses Overview · {selectedFy} ({formatFyRange(selectedFy)}) · Zero points, focused on hours saved, ROI (£{HOURLY_RATE_GBP}/hr), and Ses-approved % team splits.
          </p>
        </div>

        <button type="button" onClick={exportCsv} className="btn-primary">
          <Download size={15} /> Export {selectedFy} CSV
        </button>
      </div>

      {/* Executive Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
            <Clock size={14} color="#00338d" /> Delivered Hours Saved
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#00338d', marginTop: 4 }}>
            {analytics.totalHoursSaved.toLocaleString()} hrs
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
            <PoundSterling size={14} color="#098e7e" /> Financial Impact
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#098e7e', marginTop: 4 }}>
            £{analytics.totalValueGbp.toLocaleString()}
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
            <CheckCircle2 size={14} color="#16a34a" /> Delivery Rate
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#16a34a', marginTop: 4 }}>
            {analytics.completionRate}% ({analytics.completed.length}/{analytics.approved.length})
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>
            <Users size={14} color="#1e40af" /> Active &amp; Ideas
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#1e40af', marginTop: 4 }}>
            {analytics.active.length} Running · {ideas.length} Ideas
          </div>
        </div>
      </div>

      {/* Oct - Sep Financial Year Monthly Impact Bar Chart */}
      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 4px', fontSize: '1.02rem', color: '#00338d' }}>
          Hours Saved by Financial Month ({formatFyRange(selectedFy)})
        </h2>
        <div style={{ fontSize: '0.77rem', color: '#64748b', marginBottom: 16 }}>
          October through September cycle for completed automations.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 8, alignItems: 'end', height: 180, paddingTop: 18 }}>
          {analytics.monthlySeries.map(item => {
            const pct = Math.max(4, Math.round((item.hours / analytics.maxMonthHours) * 100));
            return (
              <div key={item.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#334155' }}>
                  {item.hours > 0 ? item.hours : ''}
                </div>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 34,
                    height: item.hours > 0 ? `${Math.max(12, pct)}%` : 4,
                    background: item.hours > 0 ? 'linear-gradient(180deg, #00338d, #0091da)' : '#e2e8f0',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.2s',
                  }}
                />
                <div style={{ fontSize: '0.73rem', fontWeight: 600, color: '#475569' }}>{item.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        {/* Department Impact */}
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#00338d' }}>By Department</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {analytics.depts.map(d => (
              <div key={d.dept} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', paddingBottom: 8, borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{d.dept}</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{d.done} completed of {d.count} total</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, color: '#098e7e' }}>{d.hours.toLocaleString()} hrs</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>£{(d.hours * HOURLY_RATE_GBP).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Team Contribution Credited by Ses-Approved % Splits */}
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 4px', fontSize: '1rem', color: '#00338d' }}>
            Team Contribution (Credited via Ses % Split)
          </h2>
          <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: 12 }}>
            Hours saved per person based on Ses Priye&apos;s approved % shares.
          </div>

          {analytics.teamContrib.length === 0 ? (
            <div style={{ fontSize: '0.83rem', color: '#64748b' }}>No completed projects in this FY yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {analytics.teamContrib.map(member => (
                <div key={member.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', paddingBottom: 8, borderBottom: '1px solid #f1f5f9' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{member.name}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      {member.projects} completed project(s)
                      {member.pendingSplitCount > 0 ? ` · ${member.pendingSplitCount} awaiting Ses %` : ''}
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, color: '#00338d' }}>
                    {member.creditedHours.toLocaleString()} hrs
                  </div>
                </div>
              ))}
            </div>
          )}

          {analytics.technologies.length > 0 && (
            <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: 8 }}>
                Technologies Deployed
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {analytics.technologies.map(t => (
                  <span
                    key={t.tech}
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      padding: '4px 9px',
                      borderRadius: 999,
                      background: '#eff6ff',
                      color: '#1e40af',
                    }}
                  >
                    {t.tech} ({t.count})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;

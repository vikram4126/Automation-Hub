import React from 'react';
import { GitBranch } from 'lucide-react';
import OrgChartTree from '../components/OrgChartTree';
import { useRole } from '../context/RoleContext';

const OrgChart = () => {
  const { currentRole, ROLES } = useRole();
  const isAdmin = currentRole === ROLES.ADMIN;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: 6, color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <GitBranch size={22} /> Organization Chart
        </h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          {isAdmin
            ? 'Interactive reporting tree — click ✎ on any person to manage their role or manager.'
            : 'Explore team reporting lines across Digital, Design, Artworking, and Operations.'}
        </p>
      </div>

      <OrgChartTree canEdit={isAdmin} />
    </div>
  );
};

export default OrgChart;

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Edit2, KeyRound, X, UserPlus, Users, Check, Minus, Plus, ZoomIn, ZoomOut, Trash2
} from 'lucide-react';
import { api } from '../api/client';
import Toast, { useToast } from './Toast';

const OrgChartTree = ({ canEdit = false }) => {
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [focusManager, setFocusManager] = useState('All');
  const [collapsed, setCollapsed] = useState({});
  const [viewStyle, setViewStyle] = useState('compact'); // 'compact' | 'cards'
  const [zoomPct, setZoomPct] = useState(90);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ role: 'Employee', managerName: '', department: '', designation: '' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '', email: '', username: '', department: 'Digital', managerName: '', role: 'Employee'
  });
  const { toast, showToast } = useToast();

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error);
  }, []);

  const userNamesList = useMemo(() => users.map(u => u.name).sort(), [users]);

  const childrenMap = useMemo(() => {
    const map = {};
    users.forEach(u => {
      const mgr = (u.managerName || '').trim();
      if (!map[mgr]) map[mgr] = [];
      map[mgr].push(u);
    });
    return map;
  }, [users]);

  const managerUsers = useMemo(() => {
    return users
      .filter(u => (childrenMap[u.name] || []).length > 0)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [users, childrenMap]);

  const rootUsers = useMemo(() => {
    if (focusManager !== 'All') {
      const found = users.find(u => u.name === focusManager);
      return found ? [found] : [];
    }
    const nameSet = new Set(users.map(u => u.name.toLowerCase()));
    return users
      .filter(u => !u.managerName || !nameSet.has(u.managerName.toLowerCase()) || u.managerName.toLowerCase() === u.name.toLowerCase())
      .sort((a, b) => {
        const aKids = (childrenMap[a.name] || []).length;
        const bKids = (childrenMap[b.name] || []).length;
        if (bKids !== aKids) return bKids - aKids;
        return a.name.localeCompare(b.name);
      });
  }, [users, childrenMap, focusManager]);

  const toggleNode = (e, id) => {
    e.stopPropagation();
    setCollapsed(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const collapseAll = () => {
    const next = {};
    managerUsers.forEach(m => {
      next[m.id] = true;
    });
    // Keep top roots expanded so level-1 leaders remain visible
    rootUsers.forEach(r => {
      delete next[r.id];
    });
    setCollapsed(next);
  };

  const openEditModal = (e, person) => {
    e.stopPropagation();
    if (!canEdit) return;
    setConfirmDelete(false);
    setEditingUser(person);
    setEditForm({
      role: person.role || 'Employee',
      managerName: person.managerName || '',
      department: person.department || 'Operations',
      designation: person.designation || '',
    });
  };

  const handleSaveEdit = async () => {
    if (!editingUser || !canEdit) return;
    try {
      const updated = await api.updateUser(editingUser.id, editForm);
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      showToast(`Updated ${updated.name} (${updated.role})`);
      setEditingUser(null);
    } catch (err) {
      showToast(err.message || 'Update failed', 'error');
    }
  };

  const handleDeleteUser = async () => {
    if (!editingUser || !canEdit) return;
    try {
      const res = await api.deleteUser(editingUser.id);
      const fresh = await api.getUsers();
      setUsers(fresh);
      setEditingUser(null);
      setConfirmDelete(false);
      showToast(
        res.reassignedCount > 0
          ? `Removed ${res.deletedName}; moved ${res.reassignedCount} report(s) under ${res.reassignedManager || 'Top Level'}`
          : `Removed ${res.deletedName} from directory`,
        'warning'
      );
    } catch (err) {
      showToast(err.message || 'Failed to delete user', 'error');
      setConfirmDelete(false);
    }
  };

  const handleResetPwd = async (person) => {
    if (!canEdit) return;
    try {
      const res = await api.resetUserPassword(person.id);
      showToast(res.message);
    } catch (err) {
      showToast(err.message || 'Failed to reset password', 'error');
    }
  };

  const handleAddUser = async () => {
    if (!newUser.name.trim() || !canEdit) return;
    try {
      const created = await api.createUser(newUser);
      setUsers(prev => [...prev, created]);
      setNewUser({ name: '', email: '', username: '', department: 'Digital', managerName: '', role: 'Employee' });
      setShowAddModal(false);
      showToast(`Added ${created.name} (Password: Wecome@123)`);
    } catch (err) {
      showToast(err.message || 'Failed to add user', 'error');
    }
  };

  const matchesSearch = (person) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return false;
    return `${person.name} ${person.designation || ''} ${person.jobRole || ''} ${person.department || ''} ${person.role} ${person.email || ''}`
      .toLowerCase()
      .includes(q);
  };

  const getHeaderColor = (person, level, hasChildren) => {
    if (level === 0) return 'var(--dark-blue)';
    if (person.role === 'System Admin') return 'var(--accent-purple)';
    if (hasChildren || person.role === 'Leadership') {
      return level === 1 ? 'var(--primary-blue)' : 'var(--secondary-blue)';
    }
    if (person.role === 'Developer') return '#0080b8';
    return '#475569';
  };

  // Compact Two-Tone Box Card (Colored title strip top + crisp white name bottom)
  const renderCompactCard = (person, level, hasChildren) => {
    const headerBg = getHeaderColor(person, level, hasChildren);
    const isHit = matchesSearch(person);
    const shortTitle = person.designation || person.jobRole || person.role;

    return (
      <div
        onClick={(e) => (canEdit ? openEditModal(e, person) : null)}
        title={`${person.name}\n${shortTitle} (${person.role}) · ${person.department}`}
        style={{
          width: level === 0 ? 140 : 114,
          borderRadius: 5,
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          border: isHit ? '2px solid var(--accent-purple)' : '1px solid #cbd5e1',
          boxShadow: isHit
            ? '0 0 0 3px rgba(114,19,234,0.22)'
            : level === 0
              ? '0 3px 10px rgba(0, 51, 141, 0.16)'
              : '0 1px 4px rgba(15, 23, 42, 0.08)',
          cursor: canEdit ? 'pointer' : 'default',
          textAlign: 'center',
          position: 'relative',
          flexShrink: 0,
        }}
      >
        {/* Top Colored Header Strip */}
        <div
          style={{
            backgroundColor: headerBg,
            color: '#ffffff',
            fontSize: '0.62rem',
            fontWeight: 700,
            padding: '3px 6px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            letterSpacing: '0.01em',
          }}
        >
          {shortTitle}
        </div>

        {/* Bottom White Name Section */}
        <div
          style={{
            padding: '4px 6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            minHeight: 24,
          }}
        >
          <span
            style={{
              fontSize: '0.69rem',
              fontWeight: 700,
              color: 'var(--text-dark)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              flex: 1,
            }}
          >
            {person.name}
          </span>

          {canEdit && (
            <button
              type="button"
              onClick={(e) => openEditModal(e, person)}
              title="Edit Role / Manager"
              style={{
                width: 15,
                height: 15,
                borderRadius: '50%',
                backgroundColor: 'rgba(0, 51, 141, 0.1)',
                color: 'var(--primary-blue)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Edit2 size={9} />
            </button>
          )}
        </div>
      </div>
    );
  };

  // Compact Grouped Team Box for Leaf Employees (Image 1 style)
  const renderGroupedTeamBox = (leaves) => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: 1.5, height: 8, backgroundColor: '#94a3b8' }} />
        <div
          style={{
            position: 'relative',
            width: 118,
            borderRadius: 6,
            border: '1px solid #93c5fd',
            backgroundColor: '#f8fafc',
            padding: '10px 5px 5px',
            boxShadow: '0 1px 4px rgba(15, 23, 42, 0.06)',
          }}
        >
          {/* Top Count Badge */}
          <div
            style={{
              position: 'absolute',
              top: -8,
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'var(--primary-blue)',
              color: '#ffffff',
              fontSize: '0.6rem',
              fontWeight: 800,
              padding: '1px 7px',
              borderRadius: 999,
              lineHeight: 1.3,
            }}
          >
            {leaves.length}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {leaves.map(leaf => {
              const isHit = matchesSearch(leaf);
              const dotColor = leaf.role === 'Developer' ? 'var(--pacific-blue)' : '#64748b';
              return (
                <div
                  key={leaf.id}
                  onClick={(e) => (canEdit ? openEditModal(e, leaf) : null)}
                  title={`${leaf.name} · ${leaf.designation || leaf.jobRole || leaf.role} (${leaf.role})`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 4px',
                    borderRadius: 4,
                    backgroundColor: isHit ? 'rgba(114, 19, 234, 0.12)' : '#ffffff',
                    border: isHit ? '1px solid var(--accent-purple)' : '1px solid #e2e8f0',
                    cursor: canEdit ? 'pointer' : 'default',
                  }}
                >
                  <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: dotColor, flexShrink: 0 }} />
                  <span
                    style={{
                      fontSize: '0.63rem',
                      fontWeight: 600,
                      color: 'var(--text-dark)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      flex: 1,
                      textAlign: 'left',
                    }}
                  >
                    {leaf.name}
                  </span>
                  {canEdit && <Edit2 size={8} color="var(--primary-blue)" style={{ flexShrink: 0 }} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // 2-Column Hanging Leaf Grid (Image 2 style)
  const renderTwoColumnLeafGrid = (leaves, level) => {
    if (leaves.length === 1) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ width: 1.5, height: 10, backgroundColor: '#94a3b8' }} />
          {renderCompactCard(leaves[0], level + 1, false)}
        </div>
      );
    }

    const pairs = [];
    for (let i = 0; i < leaves.length; i += 2) {
      pairs.push(leaves.slice(i, i + 2));
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 2 }}>
        {pairs.map((pair, rowIdx) => {
          const isLastRow = rowIdx === pairs.length - 1;
          return (
            <div
              key={pair[0].id}
              style={{
                display: 'flex',
                alignItems: 'center',
                position: 'relative',
                paddingTop: 6,
              }}
            >
              {/* Left Card */}
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {renderCompactCard(pair[0], level + 1, false)}
                <div style={{ width: 8, height: 1.5, backgroundColor: '#94a3b8' }} />
              </div>

              {/* Center Vertical Spine */}
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  top: 0,
                  bottom: isLastRow ? '50%' : 0,
                  width: 1.5,
                  backgroundColor: '#94a3b8',
                }}
              />

              {/* Right Card (or spacer if odd count) */}
              <div style={{ display: 'flex', alignItems: 'center', width: 122 }}>
                {pair[1] ? (
                  <>
                    <div style={{ width: 8, height: 1.5, backgroundColor: '#94a3b8' }} />
                    {renderCompactCard(pair[1], level + 1, false)}
                  </>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Recursive Top-Down Compact Tree
  const renderBranch = (person, level = 0, visited = new Set()) => {
    if (visited.has(person.id)) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(person.id);

    const children = (childrenMap[person.name] || [])
      .filter(c => !nextVisited.has(c.id))
      .sort((a, b) => {
        const aSub = (childrenMap[a.name] || []).length;
        const bSub = (childrenMap[b.name] || []).length;
        if (bSub !== aSub) return bSub - aSub;
        return a.name.localeCompare(b.name);
      });

    const hasChildren = children.length > 0;
    const isCollapsed = Boolean(collapsed[person.id]);

    const isLeaderBranch = (c) =>
      (childrenMap[c.name] || []).length > 0 ||
      c.role === 'Leadership' ||
      /partner|director/i.test(c.designation || '');
    const managerKids = children.filter(isLeaderBranch);
    const leafKids = children.filter(c => !isLeaderBranch(c));

    return (
      <div key={person.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {renderCompactCard(person, level, hasChildren)}

        {/* Small (-) / (+) Collapse Circle Button directly on stem */}
        {hasChildren && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: 1.5, height: 6, backgroundColor: '#94a3b8' }} />
            <button
              type="button"
              onClick={(e) => toggleNode(e, person.id)}
              title={isCollapsed ? `Expand ${children.length} direct reports` : 'Collapse team'}
              style={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                backgroundColor: isCollapsed ? 'var(--primary-blue)' : '#ffffff',
                color: isCollapsed ? '#ffffff' : 'var(--primary-blue)',
                border: '1.5px solid var(--primary-blue)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 0,
                fontSize: '0.6rem',
                fontWeight: 700,
              }}
            >
              {isCollapsed ? <Plus size={10} /> : <Minus size={10} />}
            </button>
          </div>
        )}

        {hasChildren && !isCollapsed && (
          <>
            <div style={{ width: 1.5, height: 8, backgroundColor: '#94a3b8' }} />

            {/* Sub-managers horizontal bus */}
            {managerKids.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
                {managerKids.map((child, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === managerKids.length - 1;
                  const single = managerKids.length === 1 && leafKids.length === 0;
                  return (
                    <div
                      key={child.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        padding: '0 4px',
                        position: 'relative',
                      }}
                    >
                      {!single && (
                        <div style={{
                          position: 'absolute',
                          top: 0,
                          left: isFirst ? '50%' : 0,
                          right: isLast && leafKids.length === 0 ? '50%' : 0,
                          height: 1.5,
                          backgroundColor: '#94a3b8',
                        }} />
                      )}
                      <div style={{ width: 1.5, height: 10, backgroundColor: '#94a3b8' }} />
                      {renderBranch(child, level + 1, nextVisited)}
                    </div>
                  );
                })}

                {/* If parent has BOTH sub-managers AND direct leaf reports, place leaves beside the sub-managers on the same bus */}
                {leafKids.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 4px', position: 'relative' }}>
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: '50%',
                      height: 1.5,
                      backgroundColor: '#94a3b8',
                    }} />
                    <div style={{ width: 1.5, height: 10, backgroundColor: '#94a3b8' }} />
                    {viewStyle === 'compact'
                      ? renderGroupedTeamBox(leafKids)
                      : renderTwoColumnLeafGrid(leafKids, level)}
                  </div>
                )}
              </div>
            )}

            {/* If parent has ONLY leaf reports */}
            {managerKids.length === 0 && leafKids.length > 0 && (
              viewStyle === 'compact'
                ? renderGroupedTeamBox(leafKids)
                : renderTwoColumnLeafGrid(leafKids, level)
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Compact Toolbar */}
      <div className="card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 190, padding: '5px 10px' }}>
          <Search size={14} />
          <input
            type="text"
            placeholder="Find employee or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ fontSize: '0.82rem' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Users size={14} color="var(--primary-blue)" />
          <select
            value={focusManager}
            onChange={(e) => setFocusManager(e.target.value)}
            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: '0.8rem', fontWeight: 500 }}
          >
            <option value="All">Full Org ({users.length})</option>
            {managerUsers.map(m => (
              <option key={m.id} value={m.name}>{m.name} ({(childrenMap[m.name] || []).length})</option>
            ))}
          </select>
        </div>

        {/* View Style Switch: Compact List vs 2-Col Cards */}
        <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 6, overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setViewStyle('compact')}
            style={{
              padding: '5px 10px', fontSize: '0.76rem', fontWeight: 600, border: 'none', cursor: 'pointer',
              backgroundColor: viewStyle === 'compact' ? 'var(--primary-blue)' : '#fff',
              color: viewStyle === 'compact' ? '#fff' : 'var(--text-muted)',
            }}
          >
            Compact
          </button>
          <button
            type="button"
            onClick={() => setViewStyle('cards')}
            style={{
              padding: '5px 10px', fontSize: '0.76rem', fontWeight: 600, border: 'none', cursor: 'pointer',
              backgroundColor: viewStyle === 'cards' ? 'var(--primary-blue)' : '#fff',
              color: viewStyle === 'cards' ? '#fff' : 'var(--text-muted)',
            }}
          >
            Cards
          </button>
        </div>

        {/* Zoom Controls */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: '1px solid var(--border-color)', borderRadius: 6, padding: '2px 6px' }}>
          <button type="button" onClick={() => setZoomPct(z => Math.max(65, z - 10))} title="Zoom Out" style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex' }}>
            <ZoomOut size={13} color="var(--text-muted)" />
          </button>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, minWidth: 34, textAlign: 'center', color: 'var(--text-dark)' }}>{zoomPct}%</span>
          <button type="button" onClick={() => setZoomPct(z => Math.min(120, z + 10))} title="Zoom In" style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex' }}>
            <ZoomIn size={13} color="var(--text-muted)" />
          </button>
        </div>

        <button className="btn-secondary" style={{ fontSize: '0.76rem', padding: '5px 10px' }} onClick={() => setCollapsed({})}>
          Expand All
        </button>
        <button className="btn-secondary" style={{ fontSize: '0.76rem', padding: '5px 10px' }} onClick={collapseAll}>
          Top Only
        </button>

        {canEdit && (
          <button className="btn-primary" style={{ fontSize: '0.78rem', padding: '5px 12px' }} onClick={() => setShowAddModal(true)}>
            <UserPlus size={14} /> Add
          </button>
        )}
      </div>

      {/* Compact Legend */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 10, flexWrap: 'wrap', fontSize: '0.74rem', color: 'var(--text-muted)', alignItems: 'center' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: 'var(--dark-blue)', display: 'inline-block' }} /> Partner / Director
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: 'var(--secondary-blue)', display: 'inline-block' }} /> Manager / Lead
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: '#0080b8', display: 'inline-block' }} /> Developer
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: '#475569', display: 'inline-block' }} /> Employee
        </span>
        <span style={{ marginLeft: 'auto', fontStyle: 'italic' }}>
          {canEdit ? 'Admin: Click any card or ✎ to edit Role / Manager.' : 'Click (-) or (+) to collapse/expand teams.'}
        </span>
      </div>

      {/* Compact Tree Canvas */}
      <div
        className="card"
        style={{
          padding: '20px 14px',
          overflowX: 'auto',
          backgroundColor: 'var(--card-white)',
          minHeight: 380,
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 20,
            justifyContent: 'center',
            alignItems: 'flex-start',
            minWidth: 'max-content',
            margin: '0 auto',
            zoom: `${zoomPct}%`,
          }}
        >
          {rootUsers.map(root => renderBranch(root, 0))}
        </div>
      </div>

      {/* Admin-Only Edit Modal */}
      {canEdit && editingUser && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setEditingUser(null)}>
          <div style={{ backgroundColor: 'var(--card-white)', width: 460, borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, var(--primary-blue), var(--secondary-blue))', color: 'white' }}>
              <div>
                <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>Manage Team Member</div>
                <h3 style={{ margin: 0, color: 'white', fontSize: '1.1rem' }}>{editingUser.name}</h3>
              </div>
              <button onClick={() => setEditingUser(null)} style={{ color: 'white' }}><X size={18} /></button>
            </div>
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="form-label">Reports To (Manager)</label>
                <select
                  className="form-control"
                  value={editForm.managerName}
                  onChange={(e) => setEditForm({ ...editForm, managerName: e.target.value })}
                >
                  <option value="">— Top Level (No Manager) —</option>
                  {userNamesList.filter(n => n !== editingUser.name).map(mgr => (
                    <option key={mgr} value={mgr}>{mgr}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">App Role</label>
                <select
                  className="form-control"
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                >
                  <option value="Employee">Employee</option>
                  <option value="Developer">Developer</option>
                  <option value="Leadership">Leadership</option>
                  <option value="System Admin">System Admin</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Department / BU</label>
                  <input
                    className="form-control"
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Designation / Title</label>
                  <input
                    className="form-control"
                    value={editForm.designation}
                    placeholder="e.g. Senior, Team Leader"
                    onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                  />
                </div>
              </div>

              {confirmDelete && (
                <div style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}>
                  <div style={{ fontSize: '0.8rem', color: '#991b1b', fontWeight: 600 }}>
                    Remove {editingUser.name} from the organization?
                    {(childrenMap[editingUser.name] || []).length > 0 && (
                      <span style={{ fontWeight: 400, display: 'block', marginTop: 2 }}>
                        Their {(childrenMap[editingUser.name] || []).length} direct report(s) will move under {editingUser.managerName || 'Top Level'}.
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" className="btn-secondary" style={{ fontSize: '0.76rem', padding: '5px 10px' }} onClick={() => setConfirmDelete(false)}>
                      Keep Employee
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteUser}
                      style={{
                        fontSize: '0.76rem', padding: '5px 12px', borderRadius: 6, border: 'none',
                        backgroundColor: '#dc2626', color: 'white', fontWeight: 600, cursor: 'pointer',
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                      }}
                    >
                      <Trash2 size={13} /> Confirm Delete
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--border-color)', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => handleResetPwd(editingUser)}
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                    title="Reset Password to Wecome@123"
                  >
                    <KeyRound size={13} /> Reset Pwd
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    style={{
                      fontSize: '0.78rem', padding: '6px 10px', borderRadius: 6,
                      border: '1px solid rgba(220, 38, 38, 0.35)', backgroundColor: 'rgba(220, 38, 38, 0.06)',
                      color: '#dc2626', fontWeight: 600, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                    }}
                    title="Delete Employee"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn-secondary" onClick={() => setEditingUser(null)}>Cancel</button>
                  <button type="button" className="btn-primary" onClick={handleSaveEdit}>
                    <Check size={15} /> Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin-Only Add Employee Modal */}
      {canEdit && showAddModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setShowAddModal(false)}>
          <div style={{ backgroundColor: 'var(--card-white)', width: 480, borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.15rem', color: 'var(--primary-blue)', margin: 0 }}>Add New Employee</h2>
              <button onClick={() => setShowAddModal(false)}><X size={20} /></button>
            </div>
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input className="form-control" placeholder="Full Name *" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} />
              <input className="form-control" placeholder="Office Email (e.g. name@kpmg.com)" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} />
              <input className="form-control" placeholder="IN Username" value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} />
              <input className="form-control" placeholder="Department / BU" value={newUser.department} onChange={e => setNewUser({ ...newUser, department: e.target.value })} />
              <select className="form-control" value={newUser.managerName} onChange={e => setNewUser({ ...newUser, managerName: e.target.value })}>
                <option value="">— Reports To (No Manager / Top Level) —</option>
                {userNamesList.map(mgr => <option key={mgr} value={mgr}>{mgr}</option>)}
              </select>
              <select className="form-control" value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value })}>
                <option value="Employee">Employee</option>
                <option value="Developer">Developer</option>
                <option value="Leadership">Leadership</option>
                <option value="System Admin">System Admin</option>
              </select>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Initial password: <strong>Wecome@123</strong> (forced reset on first login).
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button className="btn-primary" onClick={handleAddUser}><Check size={15} /> Add Employee</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
};

export default OrgChartTree;

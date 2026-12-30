import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import {
  ROLES,
  FREQ_MULTIPLIER,
  formatFyRange,
  buildInitialData,
  loadStore,
  saveStore,
} from '../data/sharePointStore';

export { ROLES, FREQ_MULTIPLIER, formatFyRange };

const ACTIVE_EMAIL_KEY = 'ah_powerapp_active_email';

const RoleContext = createContext(null);

const calcAnnualHoursSaved = (frequency, timeBeforeHrs, timeAfterHrs = 0) => {
  const mult = FREQ_MULTIPLIER[frequency] || 1;
  const before = Math.max(0, Number(timeBeforeHrs) || 0);
  const after = Math.max(0, Number(timeAfterHrs) || 0);
  return Math.max(0, Math.round((before - after) * mult));
};

export const RoleProvider = ({ children }) => {
  const [store, setStore] = useState(() => loadStore());
  const [activeEmail, setActiveEmail] = useState(() => {
    try {
      return localStorage.getItem(ACTIVE_EMAIL_KEY) || 'sespriye@kpmg.com';
    } catch {
      return 'sespriye@kpmg.com';
    }
  });
  const [selectedFy, setSelectedFy] = useState(() => loadStore().currentFy);
  const [flowLog, setFlowLog] = useState([
    {
      id: 'flow-init-1',
      time: 'Just now',
      flowName: 'M365 Auto-SignIn',
      recipient: 'Session',
      summary: 'Signed in automatically via Microsoft 365 User().Email — no password screen required.',
    },
  ]);

  const appendFlow = useCallback((flowName, recipient, summary) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setFlowLog(prev => [
      { id: `flow-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time, flowName, recipient, summary },
      ...prev.slice(0, 24),
    ]);
  }, []);

  const persistStore = useCallback((updater) => {
    setStore(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveStore(next);
      return next;
    });
  }, []);

  const users = store.users;

  const currentUser = useMemo(() => {
    return users.find(u => u.email.toLowerCase() === activeEmail.toLowerCase()) || users[0];
  }, [users, activeEmail]);

  const currentRole = currentUser?.role || ROLES.EMPLOYEE;
  const canApprove = currentRole === ROLES.APPROVER; // Only Ses Priye
  const canViewReports = currentRole === ROLES.APPROVER || currentRole === ROLES.LEADERSHIP; // Ses, Sol, Kumaran, Senior Leadership
  const isArchivedFy = selectedFy !== store.currentFy;

  const availableFys = useMemo(() => {
    const fySet = new Set([store.currentFy]);
    store.requests.forEach(r => { if (r.financialYear) fySet.add(r.financialYear); });
    store.ideas.forEach(i => { if (i.financialYear) fySet.add(i.financialYear); });
    return Array.from(fySet).sort((a, b) => b.localeCompare(a));
  }, [store.currentFy, store.requests, store.ideas]);

  const fyRequests = useMemo(() => {
    return store.requests.filter(r => r.financialYear === selectedFy);
  }, [store.requests, selectedFy]);

  const fyIdeas = useMemo(() => {
    return store.ideas.filter(i => i.financialYear === selectedFy);
  }, [store.ideas, selectedFy]);

  const switchM365User = useCallback((email) => {
    setActiveEmail(email);
    try {
      localStorage.setItem(ACTIVE_EMAIL_KEY, email);
    } catch {
      // ignore storage errors
    }
    const target = store.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (target) {
      appendFlow('M365 User Context Switched', target.email, `Power Apps User().Email = ${target.email} (${target.role})`);
    }
  }, [store.users, appendFlow]);

  // Form 1: Submit New Automation Request
  const submitRequest = useCallback((payload) => {
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };
    const nextNum = store.requests.reduce((max, r) => {
      const m = String(r.id).match(/REQ-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;
    const id = `REQ-${String(nextNum).padStart(3, '0')}`;
    const now = new Date();
    const dateLabel = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const hoursSaved = calcAnnualHoursSaved(payload.frequency, payload.timeBeforeHrs, 0);

    const created = {
      id,
      title: payload.title.trim(),
      desc: payload.desc.trim(),
      dept: payload.dept || currentUser.department || 'Digital',
      priority: payload.priority || 'Medium',
      frequency: payload.frequency || 'Weekly',
      timeBeforeHrs: Number(payload.timeBeforeHrs) || 1,
      timeAfterHrs: 0,
      hoursSaved,
      idealSolution: (payload.idealSolution || '').trim(),
      benefits: (payload.benefits || '').trim(),
      submittedBy: currentUser.name,
      submittedByEmail: currentUser.email,
      submittedAt: now.toISOString(),
      dateLabel,
      financialYear: store.currentFy,
      approvalStatus: 'Pending',
      approvedBy: '',
      rejectionReason: '',
      status: 'open',
      progress: 0,
      pickedBy: null,
      pickedByEmail: null,
      technologiesUsed: [],
      projectUrl: '',
      progressNotes: '',
      deadline: 'TBD',
      teamSplits: [],
      splitApprovedBySes: false,
      lastUpdatedAt: now.toISOString(),
      lastUpdatedBy: currentUser.name,
    };

    persistStore(prev => ({
      ...prev,
      requests: [created, ...prev.requests],
    }));

    appendFlow(
      'Power Automate: New Request Alert',
      'sespriye@kpmg.com',
      `${id} "${created.title}" submitted by ${currentUser.name}. Sent to Ses Priye for approval.`
    );
    return { ok: true, request: created };
  }, [isArchivedFy, store.requests, store.currentFy, currentUser, persistStore, appendFlow]);

  // Ses-Only: Approve or Decline Request
  const reviewRequest = useCallback((id, decision, rejectionReason = '') => {
    if (!canApprove) return { ok: false, error: 'Only Ses Priye can approve or decline requests.' };
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };
    if (decision === 'Declined' && !rejectionReason.trim()) {
      return { ok: false, error: 'Please provide a reason when declining.' };
    }

    const target = store.requests.find(r => r.id === id);
    if (!target) return { ok: false, error: 'Request not found.' };

    const now = new Date().toISOString();
    persistStore(prev => ({
      ...prev,
      requests: prev.requests.map(r => {
        if (r.id !== id) return r;
        if (decision === 'Approved') {
          return {
            ...r,
            approvalStatus: 'Approved',
            approvedBy: currentUser.name,
            rejectionReason: '',
            status: 'open',
            lastUpdatedAt: now,
            lastUpdatedBy: currentUser.name,
          };
        }
        return {
          ...r,
          approvalStatus: 'Declined',
          approvedBy: currentUser.name,
          rejectionReason: rejectionReason.trim(),
          status: 'declined',
          lastUpdatedAt: now,
          lastUpdatedBy: currentUser.name,
        };
      }),
    }));

    appendFlow(
      `Power Automate: Request ${decision}`,
      target.submittedByEmail,
      decision === 'Approved'
        ? `${id} approved by Ses Priye and opened in Browse & Pick queue.`
        : `${id} declined by Ses Priye. Reason sent to ${target.submittedBy}.`
    );
    return { ok: true };
  }, [canApprove, isArchivedFy, store.requests, currentUser.name, persistStore, appendFlow]);

  // Anyone (Approved Requests Only): Pick Task
  const pickRequest = useCallback((id) => {
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };
    const target = store.requests.find(r => r.id === id);
    if (!target) return { ok: false, error: 'Request not found.' };
    if (target.approvalStatus !== 'Approved') {
      return { ok: false, error: 'Only Ses-approved requests can be picked.' };
    }
    if (target.pickedBy) {
      return { ok: false, error: `Already picked by ${target.pickedBy}.` };
    }

    const now = new Date().toISOString();
    persistStore(prev => ({
      ...prev,
      requests: prev.requests.map(r => {
        if (r.id !== id) return r;
        return {
          ...r,
          status: 'picked',
          progress: Math.max(r.progress || 0, 15),
          pickedBy: currentUser.name,
          pickedByEmail: currentUser.email,
          teamSplits: [{ name: currentUser.name, email: currentUser.email, sharePct: 100 }],
          splitApprovedBySes: true,
          lastUpdatedAt: now,
          lastUpdatedBy: currentUser.name,
        };
      }),
    }));

    appendFlow(
      'Power Automate: Task Picked',
      `${target.submittedByEmail}, sespriye@kpmg.com`,
      `${currentUser.name} picked ${id} "${target.title}".`
    );
    return { ok: true };
  }, [isArchivedFy, store.requests, currentUser, persistStore, appendFlow]);

  // Developer / Team Member Updates Status, Hours After, Technologies, URL, Collaborators (NO % editing by Dev!)
  const updateTaskProgress = useCallback((id, updates) => {
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };
    const target = store.requests.find(r => r.id === id);
    if (!target) return { ok: false, error: 'Request not found.' };

    const nextAfter = updates.timeAfterHrs !== undefined ? Number(updates.timeAfterHrs) : target.timeAfterHrs;
    const nextHoursSaved = calcAnnualHoursSaved(target.frequency, target.timeBeforeHrs, nextAfter);

    // Collaborator list passed as array of member emails or objects
    let nextSplits = target.teamSplits || [];
    let nextSplitApproved = target.splitApprovedBySes;

    if (Array.isArray(updates.collaboratorEmails)) {
      const uniqueEmails = Array.from(
        new Set(
          [target.pickedByEmail, ...updates.collaboratorEmails].filter(Boolean)
        )
      );

      if (uniqueEmails.length <= 1) {
        const solo = users.find(u => u.email === uniqueEmails[0]);
        nextSplits = solo ? [{ name: solo.name, email: solo.email, sharePct: 100 }] : [];
        nextSplitApproved = true;
      } else {
        // Check if membership set changed
        const prevEmailSet = (target.teamSplits || []).map(m => m.email).sort().join(',');
        const nextEmailSet = [...uniqueEmails].sort().join(',');
        const membershipChanged = prevEmailSet !== nextEmailSet;

        nextSplits = uniqueEmails.map(email => {
          const user = users.find(u => u.email === email);
          const existing = (target.teamSplits || []).find(m => m.email === email);
          return {
            name: user?.name || existing?.name || email,
            email,
            // If team membership changed, reset % so Ses decides fairly!
            sharePct: membershipChanged ? null : (existing?.sharePct ?? null),
          };
        });

        if (membershipChanged) {
          nextSplitApproved = false;
        }
      }
    }

    const nextStatus = updates.status || target.status;
    let nextProgress = updates.progress !== undefined ? Number(updates.progress) : target.progress;
    if (nextStatus === 'done') nextProgress = 100;
    else if (nextStatus === 'picked' && nextProgress < 10) nextProgress = 15;
    else if (nextStatus === 'dev' && nextProgress < 30) nextProgress = 45;
    else if (nextStatus === 'test' && nextProgress < 75) nextProgress = 85;

    const now = new Date().toISOString();
    persistStore(prev => ({
      ...prev,
      requests: prev.requests.map(r => {
        if (r.id !== id) return r;
        return {
          ...r,
          status: nextStatus,
          progress: nextProgress,
          timeAfterHrs: nextAfter,
          hoursSaved: nextHoursSaved,
          technologiesUsed: updates.technologiesUsed !== undefined ? updates.technologiesUsed : r.technologiesUsed,
          projectUrl: updates.projectUrl !== undefined ? updates.projectUrl.trim() : r.projectUrl,
          progressNotes: updates.progressNotes !== undefined ? updates.progressNotes : r.progressNotes,
          deadline: updates.deadline !== undefined ? updates.deadline : r.deadline,
          teamSplits: nextSplits,
          splitApprovedBySes: nextSplitApproved,
          lastUpdatedAt: now,
          lastUpdatedBy: currentUser.name,
        };
      }),
    }));

    if (nextSplits.length > 1 && !nextSplitApproved) {
      appendFlow(
        'Power Automate: Collaborators Nominated -> Ses Split Needed',
        'sespriye@kpmg.com',
        `${currentUser.name} added team members on ${id}. Only Ses Priye can decide their % work split.`
      );
    } else if (nextStatus === 'done' && target.status !== 'done') {
      appendFlow(
        'Power Automate: Project Completed',
        `${target.submittedByEmail}, sespriye@kpmg.com`,
        `${id} "${target.title}" marked Completed (~${nextHoursSaved} hrs/yr saved).`
      );
    }

    return { ok: true };
  }, [isArchivedFy, store.requests, users, currentUser.name, persistStore, appendFlow]);

  // SES-ONLY: Decide Team % Split (Must sum to 100%)
  const updateTeamSplitsBySes = useCallback((id, splitsWithPct) => {
    if (!canApprove) {
      return { ok: false, error: 'Restricted: Only Ses Priye can decide team % shares.' };
    }
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };

    const target = store.requests.find(r => r.id === id);
    if (!target) return { ok: false, error: 'Request not found.' };

    const cleaned = splitsWithPct.map(m => ({
      name: m.name,
      email: m.email,
      sharePct: Number(m.sharePct) || 0,
    }));
    const total = cleaned.reduce((sum, m) => sum + m.sharePct, 0);
    if (total !== 100) {
      return { ok: false, error: `Team % Split must total 100% (currently ${total}%).` };
    }

    const now = new Date().toISOString();
    persistStore(prev => ({
      ...prev,
      requests: prev.requests.map(r => {
        if (r.id !== id) return r;
        return {
          ...r,
          teamSplits: cleaned,
          splitApprovedBySes: true,
          lastUpdatedAt: now,
          lastUpdatedBy: currentUser.name,
        };
      }),
    }));

    const teamEmails = cleaned.map(m => m.email).join(', ');
    appendFlow(
      'Power Automate: Team % Split Finalized by Ses',
      teamEmails,
      `${id} split approved by Ses Priye: ${cleaned.map(m => `${m.name} (${m.sharePct}%)`).join(' · ')}`
    );
    return { ok: true };
  }, [canApprove, isArchivedFy, store.requests, currentUser.name, persistStore, appendFlow]);

  // Form 2: Submit Simple Idea (No Points)
  const submitIdea = useCallback((payload) => {
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };
    const nextNum = store.ideas.reduce((max, i) => Math.max(max, Number(i.id) || 0), 0) + 1;
    const newIdea = {
      id: nextNum,
      title: payload.title.trim(),
      desc: payload.desc.trim(),
      tag: payload.tag || 'Automation',
      author: currentUser.name,
      authorEmail: currentUser.email,
      votes: 1,
      votedByEmails: [currentUser.email],
      status: 'Pending Approval',
      rejectionReason: '',
      financialYear: store.currentFy,
      createdAt: new Date().toISOString(),
    };

    persistStore(prev => ({
      ...prev,
      ideas: [newIdea, ...prev.ideas],
    }));

    appendFlow(
      'Power Automate: New Idea Alert',
      'sespriye@kpmg.com',
      `Idea "${newIdea.title}" submitted by ${currentUser.name} -> sent to Ses Priye.`
    );
    return { ok: true, idea: newIdea };
  }, [isArchivedFy, store.ideas, store.currentFy, currentUser, persistStore, appendFlow]);

  const toggleIdeaVote = useCallback((ideaId) => {
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };
    const target = store.ideas.find(i => i.id === ideaId);
    if (!target) return { ok: false, error: 'Idea not found.' };
    const alreadyVoted = (target.votedByEmails || []).includes(currentUser.email);
    if (alreadyVoted) {
      return { ok: false, error: 'You already liked this idea.' };
    }
    persistStore(prev => ({
      ...prev,
      ideas: prev.ideas.map(idea => {
        if (idea.id !== ideaId) return idea;
        if ((idea.votedByEmails || []).includes(currentUser.email)) return idea;
        return {
          ...idea,
          votedByEmails: [...(idea.votedByEmails || []), currentUser.email],
          votes: (idea.votes || 0) + 1,
        };
      }),
    }));
    return { ok: true };
  }, [isArchivedFy, store.ideas, currentUser.email, persistStore]);

  // Ses-Only: Accept or Decline Idea
  const reviewIdea = useCallback((ideaId, decision, rejectionReason = '') => {
    if (!canApprove) return { ok: false, error: 'Only Ses Priye can review ideas.' };
    if (isArchivedFy) return { ok: false, error: 'Archived Financial Year is read-only.' };
    if (decision === 'Declined' && !rejectionReason.trim()) {
      return { ok: false, error: 'Please provide a decline reason.' };
    }

    const target = store.ideas.find(i => i.id === ideaId);
    if (!target) return { ok: false, error: 'Idea not found.' };

    persistStore(prev => ({
      ...prev,
      ideas: prev.ideas.map(i => {
        if (i.id !== ideaId) return i;
        return {
          ...i,
          status: decision === 'Approved' ? 'Approved' : 'Declined',
          rejectionReason: decision === 'Declined' ? rejectionReason.trim() : '',
        };
      }),
    }));

    appendFlow(
      `Power Automate: Idea ${decision}`,
      target.authorEmail,
      `Idea "${target.title}" ${decision.toLowerCase()} by Ses Priye.`
    );
    return { ok: true };
  }, [canApprove, isArchivedFy, store.ideas, persistStore, appendFlow]);

  // Admin / SharePoint App_Roles maintenance
  const updateUserRole = useCallback((userEmail, nextRole) => {
    if (!canApprove && currentRole !== ROLES.LEADERSHIP) {
      return { ok: false, error: 'Only Ses Priye or Leadership can edit App_Roles.' };
    }
    persistStore(prev => ({
      ...prev,
      users: prev.users.map(u => (u.email === userEmail ? { ...u, role: nextRole } : u)),
    }));
    appendFlow('SharePoint App_Roles Updated', userEmail, `Role set to ${nextRole}`);
    return { ok: true };
  }, [canApprove, currentRole, persistStore, appendFlow]);

  const resetDemoData = useCallback(() => {
    const fresh = buildInitialData();
    saveStore(fresh);
    setStore(fresh);
    setSelectedFy(fresh.currentFy);
    appendFlow('POC Reset', 'Local SharePoint Mirror', 'Demo SharePoint lists reset to clean starter data.');
  }, [appendFlow]);

  const value = {
    ROLES,
    users,
    currentUser,
    currentRole,
    canApprove,
    canViewReports,
    currentFy: store.currentFy,
    selectedFy,
    setSelectedFy,
    availableFys,
    isArchivedFy,
    allRequests: store.requests,
    requests: fyRequests,
    ideas: fyIdeas,
    flowLog,
    switchM365User,
    submitRequest,
    reviewRequest,
    pickRequest,
    updateTaskProgress,
    updateTeamSplitsBySes,
    submitIdea,
    toggleIdeaVote,
    reviewIdea,
    updateUserRole,
    resetDemoData,
  };

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
};

export const useRole = () => {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used within a RoleProvider');
  return ctx;
};

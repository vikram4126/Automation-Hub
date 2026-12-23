import React, { createContext, useState, useContext, useEffect } from 'react';
import { api, getToken, setToken } from '../api/client';

const RoleContext = createContext();

export const ROLES = {
  USER: 'Employee',
  DEVELOPER: 'Developer',
  LEADERSHIP: 'Leadership',
  ADMIN: 'System Admin'
};

const getClientCurrentFy = () => {
  const now = new Date();
  const startYear = now.getMonth() >= 9 ? now.getFullYear() : now.getFullYear() - 1;
  return `FY ${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
};

export const formatFyRange = (fy) => {
  if (!fy) return '';
  const match = fy.match(/(\d{4})/);
  if (!match) return fy;
  const startYear = parseInt(match[1], 10);
  return `Oct ${startYear} – Sep ${startYear + 1}`;
};

export const RoleProvider = ({ children }) => {
  const initialFy = getClientCurrentFy();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentFy, setCurrentFy] = useState(initialFy);
  const [selectedFy, setSelectedFy] = useState(initialFy);
  const [availableFys, setAvailableFys] = useState([initialFy]);

  useEffect(() => {
    if (!user) return;
    api.getFinancialYears()
      .then((res) => {
        if (res?.currentFy) {
          setCurrentFy(res.currentFy);
          setSelectedFy((prev) =>
            res.availableFys?.includes(prev) ? prev : res.currentFy
          );
        }
        if (Array.isArray(res?.availableFys) && res.availableFys.length > 0) {
          setAvailableFys(res.availableFys);
        }
      })
      .catch(console.error);
  }, [user]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    api.me()
      .then(u => setUser(u))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    const onUnauth = () => setUser(null);
    window.addEventListener('ah-unauthorized', onUnauth);
    return () => window.removeEventListener('ah-unauthorized', onUnauth);
  }, []);

  const login = async (identifier, password) => {
    const data = await api.login(identifier, password);
    setToken(data.token);
    setUser(data.user);
    setSelectedFy(currentFy);
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setSelectedFy(currentFy);
  };

  const updateAuthState = (token, updatedUser) => {
    if (token) setToken(token);
    if (updatedUser) setUser(updatedUser);
  };

  const currentRole = user?.role || ROLES.USER;
  const currentUserName = user?.name || 'User';
  const isArchivedFy = Boolean(selectedFy && currentFy && selectedFy !== currentFy);

  return (
    <RoleContext.Provider value={{
      user,
      authLoading,
      currentRole,
      currentUserName,
      currentFy,
      selectedFy,
      setSelectedFy,
      availableFys,
      isArchivedFy,
      login,
      logout,
      updateAuthState,
      ROLES
    }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => useContext(RoleContext);

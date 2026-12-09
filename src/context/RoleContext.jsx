import React, { createContext, useState, useContext } from 'react';

const RoleContext = createContext();

export const ROLES = {
  USER: 'Employee',
  LEADERSHIP: 'Leadership',
  ADMIN: 'System Admin'
};

export const getUserNameForRole = (role) => {
  switch (role) {
    case ROLES.USER: return 'Rahul Sharma';
    case ROLES.LEADERSHIP: return 'Amit Kumar';
    case ROLES.ADMIN: return 'Neha Gupta';
    default: return 'User';
  }
};

export const RoleProvider = ({ children }) => {
  const [currentRole, setCurrentRole] = useState(ROLES.USER);
  const currentUserName = getUserNameForRole(currentRole);

  return (
    <RoleContext.Provider value={{ currentRole, setCurrentRole, currentUserName, ROLES }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => useContext(RoleContext);

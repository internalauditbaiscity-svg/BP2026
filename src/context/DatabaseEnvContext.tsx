import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { DatabaseEnv } from '../types';
import { useAuth } from './AuthContext';
import { logAuditEvent } from '../utils/audit';

export const isPracticeDefaultPeriod = (): boolean => {
  // From here on until December 9, 2026 23:59:59, all users login shall be directed into the practice database first
  const cutoff = new Date('2026-12-09T23:59:59');
  return new Date() <= cutoff;
};

interface DatabaseEnvContextType {
  env: DatabaseEnv;
  setEnv: (env: DatabaseEnv) => void;
  isLive: boolean;
  toggleEnv: () => void;
}

const DatabaseEnvContext = createContext<DatabaseEnvContextType>({
  env: 'practice',
  setEnv: () => {},
  isLive: false,
  toggleEnv: () => {},
});

export const DatabaseEnvProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const prevUserRef = useRef<string | null>(null);

  const [env, setEnvState] = useState<DatabaseEnv>(() => {
    if (isPracticeDefaultPeriod()) {
      const saved = localStorage.getItem('bais_bp2026_env');
      return saved === 'live' ? 'live' : 'practice';
    }
    const saved = localStorage.getItem('bais_bp2026_env');
    return (saved === 'practice' || saved === 'live') ? saved : 'live';
  });

  // From here on until December 9 2026, all users log-in shall be directed into the practice database first
  useEffect(() => {
    if (currentUser && currentUser.id !== prevUserRef.current) {
      prevUserRef.current = currentUser.id;
      if (isPracticeDefaultPeriod()) {
        setEnvState('practice');
        localStorage.setItem('bais_bp2026_env', 'practice');
      }
    } else if (!currentUser) {
      prevUserRef.current = null;
    }
  }, [currentUser]);

  // Any switch between and to and from the live database shall be logged in the audit trail
  const setEnv = (newEnv: DatabaseEnv) => {
    if (newEnv === env) return;
    const prev = env;
    setEnvState(newEnv);
    localStorage.setItem('bais_bp2026_env', newEnv);

    logAuditEvent(
      currentUser?.email || 'system',
      currentUser?.fullName || 'Anonymous User',
      currentUser?.role || 'Delegation Official',
      'SWITCH_ENV',
      `Active database switched from ${prev.toUpperCase()} to ${newEnv.toUpperCase()} (${newEnv === 'practice' ? 'Practice Rehearsal Sandbox' : 'Official Competition Live Database'})`,
      'DATABASE_ENV',
      newEnv
    ).catch((err) => console.error('Failed to log database environment switch to audit trail:', err));
  };

  const toggleEnv = () => {
    setEnv(env === 'live' ? 'practice' : 'live');
  };

  return (
    <DatabaseEnvContext.Provider value={{ env, setEnv, isLive: env === 'live', toggleEnv }}>
      {children}
    </DatabaseEnvContext.Provider>
  );
};

export const useDatabaseEnv = () => useContext(DatabaseEnvContext);

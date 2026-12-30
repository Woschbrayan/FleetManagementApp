import { createContext, useContext } from 'react';

/** `user`: { code, name, level, levelName }. Kept in memory only: each start asks for the password. */
export const SessionContext = createContext({ user: null, signIn: () => {}, signOut: () => {} });

export const useSession = () => useContext(SessionContext);

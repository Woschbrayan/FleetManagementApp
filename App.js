import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Navigation } from './src/navigation';
import { SessionContext } from './src/session';

export default function App() {
  const [user, setUser] = useState(null);
  const signOut = useCallback(() => setUser(null), []);
  const session = useMemo(() => ({ user, signIn: setUser, signOut }), [user, signOut]);

  return (
    <SafeAreaProvider>
      <SessionContext.Provider value={session}>
        <StatusBar style="dark" />
        <Navigation />
      </SessionContext.Provider>
    </SafeAreaProvider>
  );
}

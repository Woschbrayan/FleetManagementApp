import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import { notify } from './dialogs';

/** Loads data when the screen gains focus. `load` must be stable (module function or useCallback). */
export function useLoad(load) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const call = (latest.current += 1);
    setState((previous) => ({ ...previous, error: null, loading: true }));
    try {
      const data = await load();
      if (call === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (call === latest.current) setState((previous) => ({ ...previous, error, loading: false }));
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      reload();
      return () => {
        latest.current += 1;
      };
    }, [reload]),
  );

  return { ...state, reload };
}

/** Runs one operation at a time, so a double tap cannot send it twice. */
export function useSubmit() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  const submit = useCallback(async (operation) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    try {
      await operation();
      return true;
    } catch (error) {
      notify('Não foi possível concluir', error.message);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return [submit, busy];
}

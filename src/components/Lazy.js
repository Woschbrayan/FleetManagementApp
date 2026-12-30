import { useEffect, useState } from 'react';

import { Expandable, LoadError, Loading } from './ui';

function LazyContent({ load, render }) {
  const [state, setState] = useState({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setState({ data }),
      (error) => active && setState({ error }),
    );
    return () => {
      active = false;
    };
    // Loads when the section opens and on each retry, not when the parent renders again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const retry = () => {
    setState({});
    setAttempt(attempt + 1);
  };

  if (state.error) return <LoadError error={state.error} onRetry={retry} />;
  return state.data ? render(state.data) : <Loading />;
}

/** Section that fetches its content only when opened. */
export const Lazy = ({ title, load, render }) => (
  <Expandable title={title}>
    <LazyContent load={load} render={render} />
  </Expandable>
);

import React, { useEffect, useState } from 'react';
import { IoMusicalNotes } from 'react-icons/io5';

import {
  armLoopAutoStart,
  getLoopEnabled,
  initLoop,
  preloadLoop,
  setLoopEnabled,
  subscribeLoop,
} from '../lib/loop';

const LoopToggle = () => {
  const [active, setActive] = useState(false);

  useEffect(() => {
    initLoop();
    preloadLoop();
    armLoopAutoStart();
    // Red/grey follows the user's on/off preference (not transient play state).
    setActive(getLoopEnabled());

    const update = () => {
      setActive(getLoopEnabled());
    };

    return subscribeLoop(update);
  }, []);

  const handleToggle = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const next = !getLoopEnabled();
    // Optimistic UI so mobile sticky-hover can't mask the pressed state.
    setActive(next);
    setLoopEnabled(next);
  };

  return (
    <button
      type="button"
      className="loop-toggle"
      onClick={handleToggle}
      onMouseEnter={preloadLoop}
      onFocus={preloadLoop}
      aria-label={active ? 'Stop background music' : 'Play background music'}
      aria-pressed={active}
    >
      <IoMusicalNotes />
    </button>
  );
};

export default LoopToggle;

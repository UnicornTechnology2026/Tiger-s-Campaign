import { useCallback, useEffect, useState } from "react";

const KEY = "admin_login_throttle";
const MAX_ATTEMPTS = 3; // failures allowed before the first lockout
const BASE_LOCK_MS = 60_000; // 1 minute, doubles on every further lockout
const MAX_LOCK_MS = 15 * 60_000; // never lock for more than 15 minutes

interface State {
  fails: number; // failed attempts in the current streak
  lockedUntil: number; // epoch ms, 0 = not locked
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<State>;
      return {
        fails: Number(p.fails) || 0,
        lockedUntil: Number(p.lockedUntil) || 0,
      };
    }
  } catch {
    /* storage unavailable or corrupted */
  }
  return { fails: 0, lockedUntil: 0 };
}

function save(s: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function useLoginThrottle() {
  const [state, setState] = useState<State>(load);
  const [now, setNow] = useState(() => Date.now());

  // Tick once a second, only while locked.
  const locked = state.lockedUntil > now;
  useEffect(() => {
    if (!locked) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [locked]);

  const update = (s: State) => {
    save(s);
    setState(s);
    setNow(Date.now());
  };

  /** Call after a wrong password. Pass `serverLimited` for HTTP 429 responses. */
  const recordFailure = useCallback(
    (serverLimited = false) => {
      const fails = state.fails + 1;
      if (serverLimited || fails >= MAX_ATTEMPTS) {
        const over = Math.max(0, fails - MAX_ATTEMPTS); // 0 for the first lockout
        const ms = serverLimited
          ? BASE_LOCK_MS
          : Math.min(BASE_LOCK_MS * 2 ** over, MAX_LOCK_MS);
        update({ fails, lockedUntil: Date.now() + ms });
      } else {
        update({ fails, lockedUntil: 0 });
      }
    },
    [state.fails],
  );

  const recordSuccess = useCallback(
    () => update({ fails: 0, lockedUntil: 0 }),
    [],
  );

  return {
    locked,
    secondsLeft: locked ? Math.ceil((state.lockedUntil - now) / 1000) : 0,
    attemptsLeft: Math.max(0, MAX_ATTEMPTS - state.fails),
    recordFailure,
    recordSuccess,
  };
}

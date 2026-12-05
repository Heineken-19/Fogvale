/** Time as the Room Server sees it; injectable so tests can move time by hand. */
export interface Clock {
  now(): number;
  /** Runs the task after the delay; the returned function cancels it. */
  schedule(ms: number, run: () => void): () => void;
}

export const systemClock: Clock = {
  now: () => Date.now(),
  schedule(ms, run) {
    const handle = setTimeout(run, ms);
    return () => clearTimeout(handle);
  },
};

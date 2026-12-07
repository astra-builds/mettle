/** Keeps the screen on while sound is playing, because a sleeping phone can silence the web view. */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let released = false;
  const acquire = async () => {
    try {
      if (!released && document.visibilityState === 'visible') lock = (await navigator.wakeLock?.request('screen')) ?? null;
    } catch {
      /* Not allowed here: the sound simply follows the phone's own sleep setting. */
    }
  };
  const again = () => { if (document.visibilityState === 'visible') void acquire(); };
  document.addEventListener('visibilitychange', again);
  void acquire();
  return () => {
    released = true;
    document.removeEventListener('visibilitychange', again);
    void lock?.release();
  };
}

let context: AudioContext | null = null;

/** One audio context for the whole app, so chimes and soundscapes share a volume and a lifetime. */
export function audioContext(): AudioContext | null {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

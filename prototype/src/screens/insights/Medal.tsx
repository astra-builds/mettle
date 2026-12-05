/** A struck token. Unearned ones stay as unpolished blanks with their rim filling in. */
export function Medal({ mark, earned, progress, large }: { mark: string; earned: boolean; progress: number; large?: boolean }) {
  return (
    <span className={`medal${earned ? ' is-earned' : ''}${large ? ' medal--large' : ''}`} style={{ '--p': Math.min(1, progress) } as React.CSSProperties} aria-hidden="true">
      <span>{mark}</span>
    </span>
  );
}

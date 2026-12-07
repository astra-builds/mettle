import type { JourneyStage } from '../../state/types';

/** Each stage drawn as what it is: a ring being struck, a ring being polished, a still surface. */
export function StageMark({ stage, size = 30 }: { stage: JourneyStage; size?: number }) {
  return (
    <svg className={`stage-mark stage-mark--${stage}`} width={size} height={size} viewBox="0 0 32 32" fill="none" strokeLinecap="round" aria-hidden="true">
      {stage === 'forging' && (
        <>
          <path d="M16 4.5a11.5 11.5 0 0 1 11.2 8.8" strokeWidth="2.2" />
          <path d="M16 9a7 7 0 0 1 6.8 5.4" strokeWidth="2.2" />
          <path d="M16 13.5a2.5 2.5 0 0 1 2.4 1.9" strokeWidth="2.2" />
          <path d="M6 24.5a11.5 11.5 0 0 1-1.1-5.6" strokeWidth="1.4" opacity=".45" />
        </>
      )}
      {stage === 'refinement' && (
        <>
          <circle cx="16" cy="16" r="11.5" strokeWidth="2" />
          <circle cx="16" cy="16" r="6" strokeWidth="2" />
          <path d="M9.2 7.4a11 11 0 0 1 4.6-2.2" strokeWidth="2.2" stroke="currentColor" opacity=".55" />
        </>
      )}
      {stage === 'equilibrium' && (
        <>
          <circle cx="16" cy="16" r="11.5" strokeWidth="2" />
          <path d="M8.5 16.5h15" strokeWidth="2" />
          <path d="M11.5 20.5h9" strokeWidth="1.6" opacity=".5" />
        </>
      )}
    </svg>
  );
}

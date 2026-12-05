import { useEffect, useState, type ReactNode } from 'react';
import { useNow } from '../screens/sessions/useNow';
import { clock } from '../lib/time';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { Bridge } from '../platform/Bridge';
import { isNative } from '../platform/platform';
import type { Writer } from '../data/writer';
import { Guide } from './Guide';

const FRAMED = '(min-width: 600px) and (min-height: 480px)';

function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

function useScale(framed: boolean) {
  const fit = () => Math.min(1.08, (window.innerHeight - 40) / 868);
  const [scale, setScale] = useState(fit);
  useEffect(() => {
    const on = () => setScale(fit());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return framed ? scale : 1;
}

export function resolveTheme(theme: 'auto' | 'day' | 'night', now = new Date()) {
  if (theme !== 'auto') return theme;
  return now.getHours() >= 6 && now.getHours() < 18 ? 'day' : 'night';
}

/** On a computer the app sits inside an Android phone; on a phone it simply fills the screen. */
export function DeviceFrame({ writer, children }: { writer: Writer; children: ReactNode }) {
  const { data } = useStore();
  const { phase, layers } = useNav();
  const framed = useMedia(FRAMED) && !isNative();
  const scale = useScale(framed);
  const now = useNow(10_000);
  const theme = resolveTheme(data.settings.theme);
  const top = [...layers].reverse().find((l) => !l.leaving)?.screen.type;
  const darkTop = phase === 'splash' || top === 'rideOut' || top === 'weeklyReview' || top === 'celebrate';

  useEffect(() => { document.documentElement.dataset.appTheme = theme; }, [theme]);

  const app = (
    <div className="app" data-theme-app={theme} data-text={data.settings.textSize} data-status={darkTop ? 'light' : undefined}>
      {framed && (
        <div className="statusbar" aria-hidden="true">
          <span>{clock(now)}</span>
          <i className="statusbar__camera" />
          <span className="statusbar__icons">
            <svg width="44" height="12" viewBox="0 0 44 12" fill="currentColor"><path d="M0 11 11 0v11zM15 3.500c3.500-3 8.500-3 12 0L21 11z" /><rect x="33" y="2" width="9" height="9" rx="1.500" /><rect x="35.500" y="0" width="4" height="2" /></svg>
          </span>
        </div>
      )}
      <div className="viewport">{children}</div>
      <Bridge writer={writer} lightBars={darkTop || theme === 'night'} />
      {framed && <div className="gesture" aria-hidden="true" />}
    </div>
  );

  if (!framed) return app;
  return (
    <div className="desk">
      <div className="phone-box" style={{ width: 410 * scale, height: 868 * scale }}>
        <div className="phone" style={{ transform: `scale(${scale})` }}>{app}</div>
      </div>
      {import.meta.env.DEV && <Guide />}
    </div>
  );
}

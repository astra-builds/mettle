import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/marcellus/latin-400.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-400-italic.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/today.css';
import './styles/screens.css';
import './styles/immersive.css';
import './styles/features.css';
import { App } from './App';
import { openRecords } from './data/open';
import { SAVE_FAILED } from './platform/events';
import { NavProvider } from './state/nav';
import { StoreProvider } from './state/store';

const root = createRoot(document.getElementById('root')!);

openRecords((error) => {
  console.error('Saving failed', error);
  window.dispatchEvent(new Event(SAVE_FAILED));
}).then(({ initial, writer }) => {
  const persist = (data: typeof initial) => void writer.save(data);
  root.render(
    <StrictMode>
      <StoreProvider initial={initial} persist={persist}>
        <NavProvider initialPhase={initial.onboarded ? 'app' : 'splash'}>
          <App writer={writer} />
        </NavProvider>
      </StoreProvider>
    </StrictMode>,
  );
}).catch((error: unknown) => {
  console.error(error);
  // Never reset or overwrite here: whatever is on disk is the person's own record.
  root.render(
    <main className="boot-error" role="alert">
      <h1>Mettle couldn’t open your records</h1>
      <p>Nothing has been changed or removed. Close the app and open it again.</p>
      <p className="boot-error__detail">{error instanceof Error ? error.message : String(error)}</p>
      <button type="button" onClick={() => location.reload()}>Try again</button>
    </main>,
  );
});

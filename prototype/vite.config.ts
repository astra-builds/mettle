import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained HTML file: open it directly, or send it to a phone.
export default defineConfig({
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
});

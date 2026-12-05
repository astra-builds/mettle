import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.astrabuilds.mettle',
  appName: 'Mettle',
  webDir: 'dist',
  backgroundColor: '#0e232d',
  plugins: {
    SystemBars: { insetsHandling: 'css' },
    CapacitorSQLite: { androidIsEncryption: false },
    LocalNotifications: { smallIcon: 'ic_stat_mettle', iconColor: '#3C5A98' },
  },
};

export default config;

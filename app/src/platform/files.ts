import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { isNative } from './platform';

const PREFIX = 'mettle-backup';

/** Hands the backup to the person: the Android share sheet on a phone, a download in a browser. */
export async function saveBackup(contents: string, now = new Date()): Promise<void> {
  const name = `${PREFIX}-${now.toISOString().slice(0, 10)}.json`;
  if (isNative()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: contents, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'Mettle backup', files: [uri] });
    return;
  }
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

/** Removes the copies left in the cache by sharing, so erasing really erases. */
export async function clearSharedBackups(): Promise<void> {
  if (!isNative()) return;
  const { files } = await Filesystem.readdir({ path: '', directory: Directory.Cache });
  await Promise.all(files.filter((f) => f.name.startsWith(PREFIX)).map((f) => Filesystem.deleteFile({ path: f.name, directory: Directory.Cache })));
}

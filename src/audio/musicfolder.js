/* A folder with songs on your computer, for the list in Settings. The browser only asks when you click, never by itself.
   Chrome and Edge can do this. The others pick one file at a time */
import { KINDS, store } from './ownsong.js';

let dir = null,
  songs = [];
export const folderName = () => (dir ? dir.name : '');
export const folderSongs = () => songs;
export const canFolder = () => 'showDirectoryPicker' in window;
/* from the last visit */
export async function findFolder() {
  try {
    dir = dir || (await store('readonly', s => s.get('folder'))) || null;
  } catch (e) {}
}
/* false when you closed the window of the browser without picking one */
export async function pickFolder() {
  try {
    dir = await window.showDirectoryPicker({ id: 'dn-music', startIn: 'music', mode: 'read' });
  } catch (e) {
    return false;
  }
  await store('readwrite', s => s.put(dir, 'folder')).catch(() => {});
  return true;
}
/* may: after a click, so the browser may ask whether we can still look. Says whether we could */
export async function lookInFolder(may) {
  if (!dir) return false;
  try {
    let ok = await dir.queryPermission({ mode: 'read' });
    if (ok !== 'granted' && may) ok = await dir.requestPermission({ mode: 'read' });
    if (ok !== 'granted') return false;
    const found = [];
    for await (const f of dir.values()) if (f.kind === 'file' && KINDS[f.name.split('.').pop().toLowerCase()]) found.push(f);
    songs = found.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).slice(0, 500);
    return true;
  } catch (e) {
    /* the folder is gone or was renamed */
    songs = [];
    return false;
  }
}

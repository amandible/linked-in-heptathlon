// Writes a player's files to tmp/: bookmarklet-<name>.txt (Firefox, iPhone Safari),
// iphone-<name>.txt (setup steps), and the Chrome extension folder extension-<name>/.
// The key is only in these files (the database keeps a hash), so give the player what they
// need and then delete them all.
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildBookmarklet, iphoneInstructions } from './bookmarklet.js';
import { extensionFiles } from './extension.js';

export function writePlayerFiles({ name, key, siteUrl }) {
  const safeName = name.replace(/[^\w-]/g, '_');
  const tmp = new URL('../tmp/', import.meta.url);
  mkdirSync(tmp, { recursive: true });

  const bookmarklet = new URL(`bookmarklet-${safeName}.txt`, tmp);
  writeFileSync(bookmarklet, buildBookmarklet({ key, siteUrl }) + '\n');

  const iphone = new URL(`iphone-${safeName}.txt`, tmp);
  writeFileSync(iphone, iphoneInstructions({ name, siteUrl }));

  const dir = new URL(`extension-${safeName}/`, tmp);
  mkdirSync(dir, { recursive: true });
  for (const [filename, contents] of Object.entries(extensionFiles({ name, key, siteUrl }))) {
    writeFileSync(new URL(filename, dir), contents);
  }

  console.log(`Bookmarklet (Firefox, iPhone): ${bookmarklet.pathname}`);
  console.log(`iPhone setup steps (send with the bookmarklet): ${iphone.pathname}`);
  console.log(`Extension folder (Chrome): ${dir.pathname}`);
}

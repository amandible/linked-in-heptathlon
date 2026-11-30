// Adds a player and writes their bookmarklet, iPhone steps, and Chrome extension to tmp/
// (see lib/player-files.js). Give the player what they need, then delete the files.
// Usage: node --env-file=.env.local scripts/add-player.js <name> <site-url>
import { neon } from '@neondatabase/serverless';
import { addPlayer, newKey } from '../lib/db.js';
import { writePlayerFiles } from '../lib/player-files.js';

const [name, siteUrl] = process.argv.slice(2);
if (!name || !siteUrl) {
  console.error('Usage: node --env-file=.env.local scripts/add-player.js <name> <site-url>');
  process.exit(1);
}

const key = newKey();
const player = await addPlayer(neon(process.env.DATABASE_URL), name, key);
console.log(`Added ${player.name} (id ${player.id}).`);
writePlayerFiles({ name, key, siteUrl });

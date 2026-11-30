// Gives an existing player a new key and fresh files in tmp/ (see lib/player-files.js),
// keeping their results. Use when their bookmarklet or extension is lost, or out of date
// (e.g. LinkedIn added a game). Their old bookmarklet or extension stops working.
// Usage: node --env-file=.env.local scripts/new-key.js <name> <site-url>
import { neon } from '@neondatabase/serverless';
import { newKey, setKey } from '../lib/db.js';
import { writePlayerFiles } from '../lib/player-files.js';

const [name, siteUrl] = process.argv.slice(2);
if (!name || !siteUrl) {
  console.error('Usage: node --env-file=.env.local scripts/new-key.js <name> <site-url>');
  process.exit(1);
}

const key = newKey();
const player = await setKey(neon(process.env.DATABASE_URL), name, key);
if (!player) {
  console.error(`No player named ${name}.`);
  process.exit(1);
}
console.log(`New key for ${player.name} (id ${player.id}).`);
writePlayerFiles({ name, key, siteUrl });

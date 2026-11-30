// Probe: paste into the DevTools console on any linkedin.com page while logged in.
// Fetches each game page (same as visiting it) and pulls today's edition and solve time
// from the data embedded in the HTML. Prototype for the bookmarklet.
//
// LinkedIn currently serves the games from two different page stacks (seen 2026-10-26):
//   new stack (queens, tango, zip, patches, wend):
//     "gameBoardTimeElapsed" ... "signedLongValue":"$n<milliseconds>", "todaysGameEditionText":"<n>"
//   old stack (crossclimb, mini-sudoku):
//     "entityUrn":"urn:li:fsd_game:(<member>,<gameTypeId>,<edition>)",
//     "gameStoredRecord":{"timeElapsed":<seconds>, ...}
// Unplayed (seen 2026-10-28): new stack has time $n0 and "mostRecentGameState":"$undefined";
// old stack has "timeElapsed":null. Both show seconds as null below.
// Unknown yet: what either stack shows for a game that's in progress.
// Each row also shows which stack matched (or "none") and the page title, to help add new games.

const GAMES = ['queens', 'wend', 'patches', 'zip', 'mini-sudoku', 'tango', 'crossclimb', 'sumbreak'];

async function probe() {
  const results = {};
  for (const slug of GAMES) {
    const raw = await fetch('/games/' + slug + '/', { credentials: 'include' }).then(r => r.text());
    const title = (raw.match(/<title>([^<]*)<\/title>/) || [])[1];
    const html = raw
      .replace(/&quot;/g, '"')
      .replace(/\\+"/g, '"');
    const newMs = html.match(/"gameBoardTimeElapsed"\}\}\},"value":\{"\$case":"signedLongValue","signedLongValue":"\$n(\d+)"/);
    const newEdition = html.match(/"todaysGameEditionText":"(\d+)"/);
    const old = html.match(/"entityUrn":"urn:li:fsd_game:\([^,]+,\d+,(\d+)\)","gameStoredRecord":\{"timeElapsed":(\d+)/);
    if (newMs && newEdition) {
      const unplayed = /"mostRecentGameState":"\$undefined"/.test(html) || Number(newMs[1]) === 0;
      results[slug] = { stack: 'new', title, edition: Number(newEdition[1]), seconds: unplayed ? null : Number(newMs[1]) / 1000 };
    } else if (old) {
      results[slug] = { stack: 'old', title, edition: Number(old[1]), seconds: Number(old[2]) };
    } else {
      const unplayedOld = html.match(/"entityUrn":"urn:li:fsd_game:\([^,]+,\d+,(\d+)\)","gameStoredRecord":\{"timeElapsed":null/);
      results[slug] = { stack: unplayedOld ? 'old' : 'none', title, edition: unplayedOld ? Number(unplayedOld[1]) : null, seconds: null };
    }
  }
  return results;
}

probe().then(r => console.table(r));

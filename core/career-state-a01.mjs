// ELEVOS 2.0 A01 — immutable, read-only career projection.
// Accepts already-existing in-memory values; never reads storage, invokes render(),
// buildCareerSave(), currentLineup(), squadGroups() or writes to legacy state.
const validId = v => Number.isSafeInteger(v) && v >= 0;
const finite = v => typeof v === 'number' && Number.isFinite(v);
const text = v => typeof v === 'string' ? v : '';
const number = (v, fallback = 0) => finite(v) ? v : fallback;
const freeze = o => Object.freeze(o);
function playerView(p) {
  return freeze({
    id:p.id, clubId:p.club, name:text(p.name), position:text(p.pos),
    level:number(p.level,1), xp:number(p.xp), pts:number(p.pts),
    fitness:number(p.fitness,100),
    // Source enhancement identifiers are preserved; these are display facts,
    // not recalculated enhancements or OVR values.
    enhancementLevel:p.enhancementLevel ?? null,
    image:text(p.faceImage || p.faceUrl || p.portraitImage || p.portraitUrl || p.photoUrl)
  });
}
export function projectCareerState(raw) {
  if (!raw || typeof raw !== 'object') throw new TypeError('Career state is required');
  const managerId = raw.managerId === null ? null : raw.managerId;
  if (managerId !== null && !validId(managerId)) throw new TypeError('Invalid manager ID');
  if (!Array.isArray(raw.players)) throw new TypeError('Missing player array');
  const club = managerId === null ? null : raw.club;
  if (club != null && (!validId(club.id) || club.id !== managerId))
    throw new TypeError('Manager club mismatch');
  const seen = new Set(), roster = [];
  if (managerId !== null) for (const p of raw.players) {
    if (!p || p.club !== managerId) continue;
    if (!validId(p.id) || seen.has(p.id)) throw new TypeError('Invalid or duplicated owned player ID');
    seen.add(p.id);
    roster.push(playerView(p));
  }
  const r = raw.record && typeof raw.record === 'object' ? raw.record : {};
  const record = freeze({w:number(r.w),d:number(r.d),l:number(r.l)});
  const clubView = club ? freeze({
    id:club.id,name:text(club.name),league:club.league ?? null,
    country:text(club.country),tier:club.tier ?? null
  }) : null;
  return freeze({
    version:1,managerId,club:clubView,
    season:raw.season ?? null,round:raw.round ?? null,
    formation:text(raw.formation),page:text(raw.page),
    walletGBP:finite(raw.walletGBP) ? raw.walletGBP : null,
    matchRunning:raw.matchRunning === true,rewardPending:raw.rewardPending === true,
    record,roster:freeze(roster),rosterCount:roster.length,
    // Counts never reveal card objects or mutate card records.
    cardCount:Array.isArray(raw.cards) ? raw.cards.length : null
  });
}
export function createCareerReader(readLegacy) {
  if (typeof readLegacy !== 'function') throw new TypeError('Read callback required');
  return freeze({read() { return projectCareerState(readLegacy()); }});
}

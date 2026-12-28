// Pip's wardrobe and the "12 Days of Christmas" event (port of Events.swift). All stored locally.
import { P, save, dayKey, practicedToday, ownSet, equipSet } from './state.js';
import { CHRISTMAS, setNamed } from './tilesets.js';

export const PIP_ITEMS = {
  santa: ['Santa hat', 'hat'], candyScarf: ['Candy-cane scarf', 'neck'], elfHat: ['Elf hat', 'hat'], bellCollar: ['Jingle bell collar', 'neck'],
  antlers: ['Reindeer antlers', 'hat'], hollyBow: ['Holly bow tie', 'neck'], beanie: ['Pom-pom beanie', 'hat'], greenScarf: ['Evergreen scarf', 'neck'],
  topHat: ['Snowman top hat', 'hat'], earmuffs: ['Fluffy earmuffs', 'hat'], starBopper: ['Star headband', 'hat'], tinselScarf: ['Gold tinsel scarf', 'neck'],
  goldSanta: ['Golden Santa hat', 'hat'],
};
export const itemName = id => PIP_ITEMS[id][0];
export const itemSlot = id => PIP_ITEMS[id][1];

/** One gift per day of practice, in this order. Day 6 is the Holly Jolly tile set. */
export const GIFTS = ['candyScarf', 'elfHat', 'bellCollar', 'antlers', 'hollyBow', 'tiles:' + CHRISTMAS, 'greenScarf', 'topHat', 'earmuffs', 'starBopper', 'tinselScarf', 'goldSanta'];
export const giftTiles = g => g.startsWith('tiles:') ? setNamed(g.slice(6)) : null;
export const giftName = g => giftTiles(g) ? giftTiles(g).name + ' tiles' : itemName(g);

/** December 14 through January 6, every year. ?xmas=0 or 1 forces it off or on for testing. */
export function xmasActive(d = new Date()) {
  const f = new URLSearchParams(location.search).get('xmas');
  if (f != null) return f === '1';
  const m = d.getMonth() + 1, day = d.getDate();
  return (m === 12 && day >= 14) || (m === 1 && day <= 6);
}
/** "2026:" for both Dec 2026 and Jan 2027, so one season's gifts are counted together. */
const season = () => { const d = new Date(); return `${d.getFullYear() - (d.getMonth() === 0 ? 1 : 0)}:`; };
export const giftsOpened = () => P.xmasGifts.filter(g => g.startsWith(season())).length;
export const openedGiftToday = () => P.xmasGifts.includes(season() + dayKey());
/** Ready once you've practiced today and haven't opened one yet today. */
export const giftReady = () => xmasActive() && practicedToday() && !openedGiftToday() && giftsOpened() < GIFTS.length;

export function openGift() {
  if (!giftReady()) return null;
  const g = GIFTS[giftsOpened()];
  P.xmasGifts.push(season() + dayKey());
  const set = giftTiles(g);
  if (set) { ownSet(set.id); save(); equipSet(set.id); }
  else {
    if (!P.wardrobe.includes(g)) P.wardrobe.push(g);
    P[itemSlot(g) === 'hat' ? 'pipHat' : 'pipNeck'] = g;   // put it on straight away; it's the fun part
    save();
  }
  return g;
}

export const ownsItem = id => P.wardrobe.includes(id) || (id === 'santa' && xmasActive());
export function wear(id, slot) { P[slot === 'hat' ? 'pipHat' : 'pipNeck'] = id || 'none'; save(); }
const worn = v => (v && v !== 'none' && PIP_ITEMS[v] ? v : null);
/** During the event Pip wears the Santa hat unless another hat (or none) was picked. */
export const currentLook = () => ({ hat: P.pipHat ? worn(P.pipHat) : xmasActive() ? 'santa' : null, neck: worn(P.pipNeck) });
export const canDress = () => xmasActive() || P.wardrobe.length > 0;

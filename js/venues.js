// The places you can play: a ladder from a folding table in the garage up to a hotel ballroom
// (port of Venues.swift). Each has three regulars (the bots), a skill level and the points needed
// to sit down. Win games to earn points and unlock fancier parlors.

export const START_RATING = 100;

export const VENUES = [
  {
    id: 'garage', name: "The Garage", rank: "Beginner",
    tagline: "Folding table, space heater, oldies on the radio.",
    hello: "Pull up a crate. Coffee's on the workbench.",
    minRating: 0, skill: 1, color: '#8A6F8C',
    regulars: [
      { name: 'Sal', skin: '#E8B48F', hair: 'bald', hairColor: '#8A8F98', shirt: '#4F7CAC', backdrop: '#F6D27A', extra: 'cap' },
      { name: 'Dottie', skin: '#F2C9A5', hair: 'curly', hairColor: '#B7432F', shirt: '#E08A5C', backdrop: '#F4B9A8', extra: 'glasses' },
      { name: 'Benny', skin: '#8D5A3B', hair: 'short', hairColor: '#2B211D', shirt: '#6FAF7B', backdrop: '#BFE3CF', extra: 'none' },
    ],
    feltTop: '#3E7A52', feltBottom: '#24492F', rimLight: '#8C8C86', rimDark: '#55554F', skyTop: '#9FB4C2', skyBottom: '#6F8797', accent: '#F5B100',
  },
  {
    id: 'rec', name: "The Rec Room", rank: "Regular",
    tagline: "Tuesday league at the community center. Bring a snack.",
    hello: "Ooh, fresh blood. Sit, sit! We play fast.",
    minRating: 250, skill: 2, color: '#D07A68',
    regulars: [
      { name: 'Ruthie', skin: '#F4CDB0', hair: 'bun', hairColor: '#C9C9CF', shirt: '#7DB07A', backdrop: '#F7DC8C', extra: 'glasses' },
      { name: 'Hal', skin: '#C88E68', hair: 'quiff', hairColor: '#E8E4DA', shirt: '#5C6FB5', backdrop: '#B9D4F2', extra: 'bowtie' },
      { name: 'June', skin: '#6B4430', hair: 'bob', hairColor: '#1E1714', shirt: '#D9667B', backdrop: '#F4C0C8', extra: 'earrings' },
    ],
    feltTop: '#2F7C6A', feltBottom: '#1A4D41', rimLight: '#B88A55', rimDark: '#7A5631', skyTop: '#A8D5BA', skyBottom: '#6FAE8D', accent: '#E5484D',
  },
  {
    id: 'tea', name: "The Tea House", rank: "Club player",
    tagline: "Paper lanterns, jasmine tea and very quiet concentration.",
    hello: "The tea is ready. So are we.",
    minRating: 450, skill: 3, color: '#B84D73',
    regulars: [
      { name: 'Mrs. Lin', skin: '#F0CDA8', hair: 'bun', hairColor: '#2A2525', shirt: '#C0392B', backdrop: '#F6D9A8', extra: 'earrings' },
      { name: 'Kenji', skin: '#E6BE96', hair: 'short', hairColor: '#1F1A1A', shirt: '#34495E', backdrop: '#CFE0D4', extra: 'glasses' },
      { name: 'Mei', skin: '#F3D2B3', hair: 'long', hairColor: '#3A2A22', shirt: '#16A085', backdrop: '#F4C7C3', extra: 'none' },
    ],
    feltTop: '#8E2F2A', feltBottom: '#5A1B18', rimLight: '#6B3E26', rimDark: '#3D2112', skyTop: '#F2C48D', skyBottom: '#D9844E', accent: '#E5484D',
  },
  {
    id: 'club', name: "The Country Club", rank: "Shark",
    tagline: "Pearls on, phones off. They remember every discard.",
    hello: "Darling, we've saved you the good chair.",
    minRating: 700, skill: 4, color: '#4E8C7E',
    regulars: [
      { name: 'Bunny', skin: '#F5D0B5', hair: 'bob', hairColor: '#E9C66B', shirt: '#F08FB0', backdrop: '#FBE3A2', extra: 'pearls' },
      { name: 'Margot', skin: '#A8714F', hair: 'curly', hairColor: '#3B2A20', shirt: '#2E8B7A', backdrop: '#C8E6D9', extra: 'pearls' },
      { name: 'Chip', skin: '#F1C7A2', hair: 'quiff', hairColor: '#A0703F', shirt: '#F2F2EC', backdrop: '#BFD7EA', extra: 'bowtie' },
    ],
    feltTop: '#1F6B8C', feltBottom: '#123F55', rimLight: '#C9A36A', rimDark: '#8A6A3B', skyTop: '#BFE0C9', skyBottom: '#86BFA0', accent: '#F5B100',
  },
  {
    id: 'ballroom', name: "The Grand Ballroom", rank: "Master",
    tagline: "Chandeliers, tournament rules and a trophy with your name on it.",
    hello: "Tournament rules tonight. Shall we?",
    minRating: 1000, skill: 5, color: '#6F51A3',
    regulars: [
      { name: 'Vivian', skin: '#7A4B32', hair: 'long', hairColor: '#15100E', shirt: '#8C5CF6', backdrop: '#F5D27A', extra: 'earrings' },
      { name: 'Rex', skin: '#F0C8A6', hair: 'short', hairColor: '#9AA0A8', shirt: '#1D2433', backdrop: '#C9B8F2', extra: 'bowtie' },
      { name: 'Odette', skin: '#F7D7BE', hair: 'bun', hairColor: '#B0473A', shirt: '#B8325B', backdrop: '#F4C0D2', extra: 'pearls' },
    ],
    feltTop: '#3B2A6B', feltBottom: '#221843', rimLight: '#E2B756', rimDark: '#9C7425', skyTop: '#4A3B7A', skyBottom: '#261D45', accent: '#F5B100',
  },
];
VENUES.forEach((v, i) => {
  v.tier = i + 1;
  v.seatNames = ['You', ...v.regulars.map(r => r.name)];   // names around the table, seat 0 first
  v.mistakeRate = [0.45, 0.3, 0.18, 0.08, 0][v.skill - 1]; // chance a bot makes a loose play
});

export const venueNamed = id => VENUES.find(v => v.id === id) || null;
export const isOpen = (v, rating) => rating >= v.minRating;
/** The fanciest table you can sit at. */
export const bestVenue = rating => [...VENUES].reverse().find(v => isOpen(v, rating)) || VENUES[0];
export const nextVenue = v => VENUES.find(x => x.minRating > v.minRating) || null;
export const rankFor = rating => bestVenue(rating).rank;

/** Points change after a game. Harder tables pay more for a win and cost a little for a loss. */
export function ratingChange({ won, wallGame, venue, full }) {
  const mult = full ? 2 : 1;
  if (won) return (20 + venue.skill * 6) * mult;
  if (wallGame) return 3;
  return -(venue.skill - 1) * 3 * mult || 0;
}

// ---------- seeded deals ----------
const M64 = (1n << 64n) - 1n, GOLD = 0x9E3779B97F4A7C15n;
/** SplitMix64, the same generator as the iOS app, so the daily deal is the same tiles on both. */
export function seededRandom(seed) {
  let state = seed === 0n ? GOLD : seed;
  return () => {
    state = (state + GOLD) & M64;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & M64;
    z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & M64;
    z ^= z >> 31n;
    return Number(z >> 11n) / 2 ** 53;
  };
}
/** A day's seed ("2026-12-17"), mixed with a salt so American and Riichi deals differ. */
export const daySeed = (day, salt) => (BigInt(day.replace(/\D/g, '') || '1') * 0x100000001B3n + BigInt(salt)) & M64;
export const SALT = { american: 7, riichi: 11, fan: 3 };

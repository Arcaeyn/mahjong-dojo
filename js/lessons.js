// Course content. Tile notation: 1-9 + m/p/s (characters/dots/bamboo), 1-7z = E S W N White Green Red, 0 = red five.
const isPin = t => t >= 9 && t < 18;
const isSou = t => t >= 18 && t < 27;

export const UNITS = [
  {
    id: 'u1', title: 'The Tiles', color: '#13866f', lessons: [
      {
        id: 'suits', title: 'Three suits', icon: '5p', steps: [
          { type: 'info', title: '136 tiles. Don\'t panic.', text: 'Most are just numbers 1–9 in three suits.', rows: [
            { label: 'Characters', tiles: '123456789m' }, { label: 'Dots', tiles: '123456789p' }, { label: 'Bamboo', tiles: '123456789s' }] },
          { type: 'info', title: 'Characters', text: 'Red 萬 on the bottom = Characters. The top symbol is the number.', tiles: '1357m', size: 'lg', note: 'The small corner number helps you while learning.' },
          { type: 'info', title: 'Dots', text: 'Count the circles.', tiles: '2468p', size: 'lg' },
          { type: 'info', title: 'Bamboo', text: 'Count the sticks. The 1 is a bird.', tiles: '1369s', size: 'lg' },
          { type: 'pick', title: 'Tap every Dots tile', tiles: '3m5p7s2p9m6p1s4s', match: isPin, explain: 'Dots tiles have circles.' },
          { type: 'pick', title: 'Tap every 7', tiles: '7m3p7s5m7p2s9p', match: t => t < 27 && t % 9 === 6 },
          { type: 'info', title: 'Four of each', text: 'Every tile exists 4 times. Remember that: it matters later.', tiles: '5p5p5p5p', size: 'lg' },
          { type: 'choice', title: 'Which is 8 Bamboo?', options: [{ tiles: '6s' }, { tiles: '8p' }, { tiles: '8s' }, { tiles: '8m' }], answer: 2, explain: 'Eight green sticks.' },
        ],
      },
      {
        id: 'honors', title: 'Honor tiles', icon: '7z', steps: [
          { type: 'info', title: 'Winds', text: 'East, South, West, North. No numbers.', tiles: '1234z', size: 'lg' },
          { type: 'info', title: 'Dragons', text: 'White, Green, Red. White is the blank one.', tiles: '567z', size: 'lg' },
          { type: 'info', title: 'Simples vs. edges', text: '2–8 are simples. 1s, 9s and honors are edge tiles: harder to use.', rows: [
            { label: 'Simples', tiles: '2345678p' }, { label: 'Terminals', tiles: '19m19p19s' }, { label: 'Honors', tiles: '1234567z' }] },
          { type: 'pick', title: 'Tap the dragons', tiles: '3z5z2m6z1z7z9s', match: t => t >= 31 },
          { type: 'pick', title: 'Tap the simples', text: 'Numbers 2 through 8.', tiles: '1m4p9s7m2z5s8p1p', match: t => t < 27 && t % 9 > 0 && t % 9 < 8 },
          { type: 'choice', title: 'Which is the Red Dragon?', options: [{ tiles: '5z' }, { tiles: '7z' }, { tiles: '6z' }, { tiles: '1z' }], answer: 1, explain: '中 in red. The Red Dragon.' },
        ],
      },
      {
        id: 'sets', title: 'Making sets', icon: '3s', steps: [
          { type: 'info', title: 'Sequence', text: '3 in a row, same suit.', tiles: '345p 678s', size: 'lg' },
          { type: 'info', title: 'Triplet', text: '3 identical tiles. Honors can only do this.', tiles: '777s 666z', size: 'lg' },
          { type: 'set', title: 'Make a sequence', tiles: '2m4m7p3m9s', need: 'sequence' },
          { type: 'set', title: 'Make a triplet', tiles: '6p1z6p6s6p3m', need: 'triplet' },
          { type: 'choice', title: 'Is this a set?', tiles: '89s 1s', options: [{ label: 'Yes' }, { label: 'No' }], answer: 1, explain: 'No wrapping: 9 doesn\'t connect to 1.' },
          { type: 'choice', title: 'Is this a set?', tiles: '123z', options: [{ label: 'Yes' }, { label: 'No' }], answer: 1, explain: 'Winds don\'t form sequences. Only triplets.' },
          { type: 'set', title: 'Find any set', tiles: '1m5s3p5s4p7z5s2p', need: 'any' },
          { type: 'info', title: 'Pair', text: '2 identical tiles. You\'ll need exactly one.', tiles: '55m 22z', size: 'lg' },
        ],
      },
    ],
  },
  {
    id: 'u2', title: 'Winning', color: '#2357a6', lessons: [
      {
        id: 'winhand', title: 'The winning hand', icon: '9m', steps: [
          { type: 'info', title: '4 sets + 1 pair', text: '14 tiles. That\'s the whole goal.', tiles: '123m 456p 777s 999m 11z', size: 'sm' },
          { type: 'group', title: 'Sort it', text: 'Tap 3 tiles to make a set. Last 2 make the pair.', tiles: '234m678m345p999s55z' },
          { type: 'group', title: 'Another', text: 'Hint: two sequences can be identical.', tiles: '112233p456s777m88s' },
          { type: 'choice', title: 'Is this a winning hand?', tiles: '123m 456m 789m 123p 45s', size: 'sm', options: [{ label: 'Yes' }, { label: 'No' }], answer: 1, explain: '45s isn\'t a set or a pair, and there\'s no pair at all.' },
          { type: 'choice', title: 'Is this a winning hand?', tiles: '112233m 456p 789s 99s', size: 'sm', options: [{ label: 'Yes' }, { label: 'No' }], answer: 0, explain: '123m + 123m + 456p + 789s + pair of 9s.' },
          { type: 'info', title: 'Exception: Seven Pairs', text: 'Seven different pairs also wins.', tiles: '11m 33m 77p 99p 22s 55s 66z', size: 'xs' },
        ],
      },
      {
        id: 'turns', title: 'Draw & discard', icon: '2s', steps: [
          { type: 'info', title: 'Your turn', text: 'Draw 1, discard 1. You always end your turn with 13.', flow: [
            { tiles: '12m', label: '' }, { tiles: '3m', label: 'draw', glow: true }, { tiles: '1z', label: 'discard' }] },
          { type: 'info', title: 'Ready = Tenpai', text: 'One tile from winning? You\'re "ready".', tiles: '123m 456p 789s 11z 45m', size: 'sm', note: 'Waiting on 3 Characters or 6 Characters.' },
          { type: 'discard', title: 'Toss the loner', text: 'One tile connects to nothing. Discard it.', tiles: '234m456p789s45m67p1z' },
          { type: 'discard', title: 'Edges go early', text: 'Which tile is least useful?', tiles: '1699m 334557p 3789s' },
          { type: 'drill', title: 'Get ready', text: 'Draw and discard until you\'re one tile from winning.', goal: 'tenpai', start: 2, draws: 14 },
          { type: 'drill', title: 'Now win it', text: 'Draw your winning tile. Hit Tsumo!', goal: 'win', start: 1, draws: 20 },
        ],
      },
      {
        id: 'waits', title: 'Waiting', icon: '6p', steps: [
          { type: 'info', title: 'Two-sided wait', text: 'The best shape: either end completes it.', flow: [{ tiles: '45p', label: 'you hold' }, { tiles: '36p', label: 'wins', glow: true }] },
          { type: 'info', title: 'Weak waits', text: 'Middle gap or edge: only one tile works.', flow: [{ tiles: '46p', label: 'gap' }, { tiles: '5p', label: 'wins', glow: true }, { tiles: '12p', label: 'edge' }, { tiles: '3p', label: 'wins', glow: true, arrow: '' }] },
          { type: 'info', title: 'Pair waits', text: 'Two pairs: either can become a triplet.', flow: [{ tiles: '22s 88s', label: 'you hold' }, { tiles: '2s8s', label: 'wins', glow: true }] },
          { type: 'waits', title: 'What wins?', tiles: '123m456p789s11z45m' },
          { type: 'waits', title: 'What wins?', tiles: '123m456p789s55m79p' },
          { type: 'waits', title: 'What wins?', tiles: '234m567p22s88s345s' },
          { type: 'waits', title: 'Bonus: big wait', text: 'Look for more than two.', tiles: '23456m567p789s11z' },
        ],
      },
    ],
  },
  {
    id: 'u3', title: 'Real Rules', color: '#c8372d', lessons: [
      {
        id: 'yaku', title: 'Yaku: the catch', icon: '6z', steps: [
          { type: 'info', title: 'You need a yaku', text: 'Shape alone isn\'t enough. You need at least one scoring pattern: a yaku.' },
          { type: 'info', title: 'All Simples', text: 'Only 2–8. No terminals, no honors.', tiles: '234m 567p 345s 678s 22p', size: 'sm', note: 'Tanyao: the easiest yaku.' },
          { type: 'info', title: 'Dragon triplet', text: 'Any triplet of dragons. Your seat wind or the round wind also counts.', tiles: '777z 555z', size: 'lg', note: 'Yakuhai: works even with called tiles.' },
          { type: 'info', title: 'Riichi & Tsumo', text: 'With a closed hand: declare Riichi when ready, or win by self-draw. Each is a yaku.' },
          { type: 'info', title: 'Pinfu', text: 'All sequences + plain pair + two-sided wait, closed.', tiles: '123m 456m 678p 234s 99s', size: 'sm' },
          { type: 'choice', title: 'Yaku?', text: 'Won off someone\'s discard. No riichi.', tiles: '234m 567p 345s 678s 22p', size: 'sm', options: [{ label: 'Yes' }, { label: 'No' }], answer: 0, explain: 'All Simples.' },
          { type: 'choice', title: 'Yaku?', text: 'Won off a discard. No riichi.', tiles: '123m 456p 789s 111s 99m', size: 'sm', options: [{ label: 'Yes' }, { label: 'No' }], answer: 1, explain: 'No yaku! It has terminals and a triplet. Riichi would have saved it.' },
          { type: 'info', title: 'Beginner plan', text: 'Aim for one: Riichi, All Simples, or a dragon triplet. Decide early.' },
        ],
      },
      {
        id: 'riichi', title: 'Riichi!', icon: '1z', steps: [
          { type: 'info', title: 'Declare Riichi', text: 'Closed and ready? Bet 1,000 points and lock your hand.', bullets: ['+1 yaku, guaranteed', 'Bonus chances: Ippatsu & ura-dora', 'Your hand locks: you discard whatever you draw'] },
          { type: 'info', title: 'Closed means closed', text: 'If you\'ve called a tile from anyone, Riichi is off the table.' },
          { type: 'choice', title: 'Riichi now?', context: 'Turn 6. Ready with a two-sided wait. Closed hand.', options: [{ label: 'Riichi!' }, { label: 'Wait' }], answer: 0, explain: 'Early + good wait = riichi. Almost always.' },
          { type: 'choice', title: 'After Riichi…', context: 'You draw a tile you\'d love to keep (but it doesn\'t win).', options: [{ label: 'Keep it' }, { label: 'Discard it' }], answer: 1, explain: 'Locked: discard what you draw unless it wins.' },
          { type: 'info', title: 'Rule update', text: 'EMA 2025 (effective Jan 2026) allows Riichi as long as at least 1 tile is left in the wall.' },
        ],
      },
      {
        id: 'calls', title: 'Calling tiles', icon: '3p', steps: [
          { type: 'info', title: 'Pon', text: 'Take anyone\'s discard to finish a triplet.', flow: [{ tiles: '77s', label: 'you hold' }, { tiles: '7s', label: 'any discard', glow: true }] },
          { type: 'info', title: 'Chi', text: 'Take a discard to finish a sequence, but only from the player on your LEFT.', flow: [{ tiles: '45p', label: 'you hold' }, { tiles: '6p', label: 'left player', glow: true }] },
          { type: 'info', title: 'Ron & Kan', text: 'Ron: win off anyone\'s discard. Kan: four of a kind; you draw a replacement.' },
          { type: 'info', title: 'The cost', text: 'Calling opens your hand. No Riichi, no Pinfu, and some yaku shrink.', note: 'Calls are fine when you already have a yaku, like a dragon triplet.' },
          { type: 'choice', title: 'Can you call?', context: 'Left player discards 6p. You hold 4p 5p.', options: [{ label: 'Chi' }, { label: 'Pon' }, { label: 'No' }], answer: 0, explain: 'Left player + sequence = Chi.' },
          { type: 'choice', title: 'Can you call?', context: 'Player across discards 6p. You hold 4p 5p.', options: [{ label: 'Chi' }, { label: 'Pon' }, { label: 'No' }], answer: 2, explain: 'Chi only works from your left.' },
          { type: 'choice', title: 'Should you Pon?', context: 'You hold a pair of Red Dragons. Someone discards one.', tiles: '77z', options: [{ label: 'Pon!' }, { label: 'Pass' }], answer: 0, explain: 'Instant yaku. Great call.' },
        ],
      },
      {
        id: 'furiten', title: 'Furiten', icon: '9s', steps: [
          { type: 'info', title: 'The trap', text: 'If any tile you\'re waiting on is in your own discards, you can\'t Ron.', note: 'You can still win by self-draw.' },
          { type: 'choice', title: 'Can you Ron?', context: 'You discarded 6m earlier. Now someone discards 3m.', tiles: '123m 456p 789s 11z 45m', size: 'sm', options: [{ label: 'Ron!' }, { label: 'No' }], answer: 1, explain: 'You wait on 3m/6m and 6m is in your discards. Furiten.' },
          { type: 'info', title: 'Passing has a cost', text: 'Skip a Ron and you\'re furiten until your next discard. In Riichi: for the rest of the hand.' },
        ],
      },
      {
        id: 'dora', title: 'Dora', icon: '0m', steps: [
          { type: 'info', title: 'Bonus tiles', text: 'One tile is flipped as an indicator. The NEXT tile is dora: +1 han each.', flow: [{ tiles: '3p', label: 'indicator' }, { tiles: '4p', label: 'dora', glow: true }] },
          { type: 'info', title: 'It wraps', text: '9 → 1. North → East. Red → White.', flow: [{ tiles: '9m', label: '' }, { tiles: '1m', glow: true }, { tiles: '4z', label: '', arrow: ' ' }, { tiles: '1z', glow: true }] },
          { type: 'choice', title: 'Indicator: 9 Bamboo', text: 'Which tile is dora?', options: [{ tiles: '8s' }, { tiles: '1s' }, { tiles: '9s' }, { tiles: '1p' }], answer: 1, explain: '9 wraps to 1, same suit.' },
          { type: 'choice', title: 'Indicator: Green Dragon', text: 'Which tile is dora?', options: [{ tiles: '5z' }, { tiles: '7z' }, { tiles: '1z' }], answer: 1, explain: 'White → Green → Red → White.' },
          { type: 'info', title: 'Red fives', text: 'Each red 5 is also a dora.', tiles: '0m0p0s', size: 'lg' },
          { type: 'info', title: 'Dora ≠ yaku', text: 'Dora add value, but you still need a yaku to win.' },
        ],
      },
    ],
  },
  {
    id: 'u4', title: 'Strategy', color: '#b8860b', lessons: [
      {
        id: 'efficiency', title: 'Efficient discards', icon: '4m', steps: [
          { type: 'info', title: 'Discard order', text: 'Toss the least connected tiles first.', flow: [{ tiles: '4z', label: 'lone honor' }, { tiles: '9m', label: 'lone 1/9' }, { tiles: '2p', label: 'lone 2/8' }, { tiles: '5s', label: 'keep middles' }], size: 'sm' },
          { type: 'info', title: 'Shape ranking', text: 'Two-sided beats gap and edge: 8 winning tiles vs. 4.', flow: [{ tiles: '56s', label: 'great' }, { tiles: '57s', label: 'okay', arrow: '>' }, { tiles: '89s', label: 'weak', arrow: '>' }] },
          { type: 'info', title: 'Count the tiles', text: 'Best discard = the one that leaves the most tiles that help you.' },
          { type: 'discard', title: 'Best discard?', text: 'Look for the loneliest tile.', tiles: '29m 127789p 34555s 7z' },
          { type: 'discard', title: 'Best discard?', text: 'No honors this time.', tiles: '222368m 156p 23489s' },
          { type: 'discard', title: 'Tricky one', text: 'Everything connects. Which shape is weakest?', tiles: '46677888m 234568s' },
          { type: 'info', title: 'Pro tip', text: 'Early on, middle tiles (3–7) are gold. Edges and lone honors go first.' },
        ],
      },
      {
        id: 'defense', title: 'Defense', icon: '2z', steps: [
          { type: 'info', title: 'Someone declared Riichi', text: 'They\'re one tile from winning. Feeding them that tile costs you big.' },
          { type: 'info', title: 'Genbutsu: 100% safe', text: 'A tile they already discarded can\'t win for them (furiten!).' },
          { type: 'info', title: 'Suji: fairly safe', text: 'They discarded a 4? Then 1 and 7 can\'t win on a two-sided wait.', flow: [{ tiles: '4p', label: 'their discard' }, { tiles: '1p7p', label: 'safer', glow: true }] },
          { type: 'safe', title: 'Pick the safe tile', river: '1z9m6s2z9p', riichiAt: 4, tiles: '234m567m45p6s678p35s', answer: '6s', explain: 'They already threw 6s. It can\'t hit them.' },
          { type: 'safe', title: 'No genbutsu…', text: 'Use suji.', river: '4m1z9p2s5z', riichiAt: 2, tiles: '1m23p56p678p34s56s99s', answer: '1m', explain: '1m is suji of their 4m: it can\'t win on a two-sided wait.' },
          { type: 'info', title: 'When to fold', text: 'Far from ready when someone riichis? Discard safe tiles. Winning less > losing big.' },
        ],
      },
      {
        id: 'scoring', title: 'Scoring basics', icon: '5m', steps: [
          { type: 'info', title: 'Han & Fu', text: 'Han = yaku + dora. Fu = small details. Han matter most.' },
          { type: 'info', title: 'What it\'s worth', text: 'Ron by a non-dealer (dealer gets 1.5×):', table: [
            ['1 han', '1,000'], ['2 han', '2,000'], ['3 han', '3,900'], ['Mangan (5 han)', '8,000', 1], ['Haneman (6–7)', '12,000'], ['Baiman (8–10)', '16,000'], ['Yakuman', '32,000', 1]] },
          { type: 'choice', title: 'Count the han', context: 'Riichi + Tsumo + 1 dora', options: [{ label: '2' }, { label: '3' }, { label: '4' }], answer: 1, explain: '1 + 1 + 1 = 3 han.' },
          { type: 'info', title: '2025 rule updates', bullets: ['4 han 30 fu & 3 han 60 fu now round up to Mangan', 'Pair of the seat+round wind = 2 fu, not 4', 'Riichi OK with 1+ tile left in the wall'], note: 'EMA 2025 rules, aligned with WRC 2025.' },
          { type: 'choice', title: 'Which pays more?', context: 'Under 2025 rules:', options: [{ label: 'Mangan' }, { label: '4 han 30 fu' }, { label: 'Same' }], answer: 2, explain: 'Rounded up: both 8,000.' },
        ],
      },
      {
        id: 'firstgame', title: 'Your first game', icon: '1s', steps: [
          { type: 'info', title: 'Time to play', text: 'One full hand vs. three bots. Coach mode will guide you.', bullets: ['Glowing dot = coach\'s suggested discard', 'Green dot = safe vs. Riichi', 'Buttons appear for Pon, Chi, Ron, Riichi'] },
          { type: 'game', title: 'East 1', text: 'Good luck!' },
        ],
      },
    ],
  },
];

export const ALL_LESSONS = UNITS.flatMap(u => u.lessons.map(l => ({ ...l, unit: u })));

export const YAKU_GUIDE = [
  { group: '1 han', items: [
    { name: 'Riichi', han: '1', closed: true, tiles: '', desc: 'Declare when ready with a closed hand.' },
    { name: 'Menzen Tsumo', han: '1', closed: true, desc: 'Self-draw win with a closed hand.' },
    { name: 'All Simples (Tanyao)', han: '1', tiles: '234m 567p 345s 678s 22p', desc: 'Only 2–8. Open allowed.' },
    { name: 'Yakuhai', han: '1 each', tiles: '555z', desc: 'Triplet of dragons, your seat wind, or the round wind.' },
    { name: 'Pinfu', han: '1', closed: true, tiles: '123m 456m 678p 234s 99s', desc: 'All sequences, non-scoring pair, two-sided wait.' },
    { name: 'Pure Double Sequence', han: '1', closed: true, tiles: '223344m', desc: 'Two identical sequences.' },
    { name: 'Ippatsu', han: '1', closed: true, desc: 'Win within one go-around of declaring riichi.' },
    { name: 'Haitei / Houtei', han: '1', desc: 'Win on the very last tile or last discard.' },
  ] },
  { group: '2 han', items: [
    { name: 'Seven Pairs', han: '2', closed: true, tiles: '11m 33m 77p 99p 22s 55s 66z', desc: 'Seven different pairs.' },
    { name: 'Mixed Triple Sequence', han: '2 (1 open)', tiles: '345m 345p 345s', desc: 'Same sequence in all three suits.' },
    { name: 'Pure Straight (Ittsu)', han: '2 (1 open)', tiles: '123456789p', desc: '1-9 in one suit.' },
    { name: 'Half Outside Hand', han: '2 (1 open)', tiles: '123m 789p 111z 99s', desc: 'Every set and the pair has a terminal or honor.' },
    { name: 'All Triplets (Toitoi)', han: '2', tiles: '222m 555p 888s 777z', desc: 'Four triplets.' },
    { name: 'Three Concealed Triplets', han: '2', desc: 'Three triplets you made without calling.' },
    { name: 'Triple Triplets', han: '2', tiles: '444m 444p 444s', desc: 'Same number triplet in each suit.' },
    { name: 'Little Three Dragons', han: '2', tiles: '555z 666z 77z', desc: 'Two dragon triplets + dragon pair.' },
    { name: 'All Terminals & Honors', han: '2', desc: 'Only 1s, 9s and honors.' },
  ] },
  { group: '3+ han', items: [
    { name: 'Half Flush (Honitsu)', han: '3 (2 open)', tiles: '123345789s 111z', desc: 'One suit plus honors.' },
    { name: 'Fully Outside Hand', han: '3 (2 open)', desc: 'Terminal in every set and the pair; no honors.' },
    { name: 'Twice Pure Double Seq.', han: '3', closed: true, desc: 'Two pairs of identical sequences.' },
    { name: 'Full Flush (Chinitsu)', han: '6 (5 open)', tiles: '1112345678999m', desc: 'One suit only. Huge.' },
  ] },
  { group: 'Yakuman', items: [
    { name: 'Thirteen Orphans', han: '★', closed: true, tiles: '19m19p19s1234567z', desc: 'One of each terminal and honor, plus one more.' },
    { name: 'Four Concealed Triplets', han: '★', closed: true, desc: 'Four triplets, no calls.' },
    { name: 'Big Three Dragons', han: '★', tiles: '555z 666z 777z', desc: 'Triplets of all three dragons.' },
    { name: 'All Honors', han: '★', desc: 'Only winds and dragons.' },
    { name: 'Little / Big Four Winds', han: '★', desc: 'Three wind triplets + wind pair, or all four.' },
    { name: 'All Green', han: '★', tiles: '234s 666s 888s 666z 22s', desc: '2,3,4,6,8 bamboo and Green Dragon.' },
    { name: 'All Terminals', han: '★', desc: 'Only 1s and 9s.' },
    { name: 'Nine Gates', han: '★', closed: true, tiles: '1112345678999p', desc: '1112345678999 of one suit + any.' },
  ] },
];

// Course content. Tile notation: 1-9 + m/p/s, 1-7z = E S W N White Green Red, 8z Flower, 9z Joker, 0 = red five.
// (American: m = Crak, p = Dot, s = Bam; 5z Soap, 6z Green, 7z Red.)

const isPin = t => t >= 9 && t < 18;
const isBam = t => t >= 18 && t < 27;

// Small builders to keep the content readable (they produce plain step objects).
const opt = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const info = (title, text, o = {}) => ({ type: 'info', title, ...opt({ text }), ...o });
const quiz = pool => ({ type: 'quiz', title: "What's this tile?", pool });
const find = pool => ({ type: 'find', title: 'Find the tile', pool });
const matchCard = () => ({ type: 'cardMatch', title: 'Does it match?', text: 'Compare the tiles with the card line.' });
const order = (title, a, b) => b === undefined
  ? { type: 'order', title, items: a }
  : { type: 'order', title, text: a, items: b };
const choice = (title, o, options, answer, explain) => ({ type: 'choice', title, ...opt(o), options, answer, ...opt({ explain }) });
const pick = (title, text, tiles, match, explain) => ({ type: 'pick', title, ...opt({ text }), tiles, match, ...opt({ explain }) });
const amGroup = (title, text, tiles, need) => ({ type: 'amGroup', title, ...opt({ text }), tiles, need });
const charleston = (title, text, hand, keep, card, direction) => ({ type: 'charleston', title, ...opt({ text }), hand, keep, card, direction });
const charlestonRandom = (title, text, direction) => ({ type: 'charleston', title, ...opt({ text }), direction });
const discardRandom = (title, text) => ({ type: 'discard', title, ...opt({ text }) });
const wait = (title, text, tiles) => ({ type: 'waits', title, ...opt({ text }), ...opt({ tiles }) });
const L = (...xs) => xs.map(label => ({ label }));
const O = (...xs) => xs.map(tiles => ({ tiles }));
const YESNO = () => L('Yes', 'No');
const F = (tiles, label, glow, arrow) => ({ tiles, ...opt({ label, glow: glow || undefined, arrow }) });
const R = (label, tiles) => ({ label, tiles });
const lesson = (id, title, icon, steps) => ({ id, title, icon, steps });

// Practice islands (endless; a random step each round)
const practiceRiichi = {
  u1: lesson('practice-ri-tiles', 'Tile reading', '5p', [quiz('suits'), quiz('suits'), quiz('honors'), find('suits'), find('all')]),
  u2: lesson('practice-ri-waits', 'Shapes & waits', '6p', [wait('What wins?'), discardRandom('Best discard?')]),
  u3: lesson('practice-ri-honors', 'Honors & dora', '6z', [quiz('honors'), find('honors'), quiz('all')]),
  u4: lesson('practice-ri-discards', 'Discard drills', '4m', [discardRandom('Best discard?')]),
};
const practiceAmerican = {
  a1: lesson('practice-am-tiles', 'Tile reading', '5s', [quiz('suits'), quiz('suits'), quiz('honors'), quiz('specials'), find('suits'), find('all')]),
  a2: lesson('practice-am-card', 'Card reading', '2p', [matchCard(), matchCard(), { type: 'amGroup', title: 'Build the group' }]),
  a3: lesson('practice-am-charleston', 'Charleston', '1z', [charlestonRandom('Pass 3 tiles', undefined, 'right')]),
  a4: lesson('practice-am-mixed', 'Jokers & lines', '9z', [{ type: 'amGroup', title: 'Build the group' }, matchCard(), charlestonRandom('Pass 3 tiles', undefined, 'left')]),
};

export const RIICHI_UNITS = [
  { id: 'u1', title: 'The Tiles', subtitle: 'Meet the 136 tiles', palette: 'jade', practice: practiceRiichi.u1, lessons: [
    lesson('suits', 'Three suits', '5p', [
      info("136 tiles. Don't panic.", 'Most are just numbers 1–9 in three suits.', { rows: [
        R('Characters', '123456789m'), R('Dots', '123456789p'), R('Bamboo', '123456789s')] }),
      info('Characters', 'Red 萬 on the bottom = Characters. The top symbol is the number.', { tiles: '1357m', size: 'lg', note: 'The small corner number helps you while learning.' }),
      info('Dots', 'Count the circles.', { tiles: '2468p', size: 'lg' }),
      info('Bamboo', 'Count the sticks. The 1 is a bird.', { tiles: '1369s', size: 'lg' }),
      quiz('suits'),
      pick('Tap every Dots tile', undefined, '3m5p7s2p9m6p1s4s', isPin, 'Dots tiles have circles.'),
      find('suits'),
      pick('Tap every 7', undefined, '7m3p7s5m7p2s9p', t => t < 27 && t % 9 === 6),
      info('Four of each', 'Every tile exists 4 times. Remember that: it matters later.', { tiles: '5p5p5p5p', size: 'lg' }),
      choice('Which is 8 Bamboo?', {}, O('6s', '8p', '8s', '8m'), 2, 'Eight green sticks.'),
      quiz('suits'),
      find('suits'),
    ]),
    lesson('honors', 'Honor tiles', '7z', [
      info('Winds', 'East, South, West, North. No numbers.', { tiles: '1234z', size: 'lg' }),
      info('Dragons', 'White, Green, Red. White is the blank one.', { tiles: '567z', size: 'lg' }),
      info('Simples vs. edges', '2–8 are simples. 1s, 9s and honors are edge tiles: harder to use.', { rows: [
        R('Simples', '2345678p'), R('Terminals', '19m19p19s'), R('Honors', '1234567z')] }),
      pick('Tap the dragons', undefined, '3z5z2m6z1z7z9s', t => t >= 31),
      pick('Tap the simples', 'Numbers 2 through 8.', '1m4p9s7m2z5s8p1p', t => t < 27 && t % 9 > 0 && t % 9 < 8),
      choice('Which is the Red Dragon?', {}, O('5z', '7z', '6z', '1z'), 1, '中 in red. The Red Dragon.'),
      quiz('honors'),
      find('honors'),
      quiz('all'),
    ]),
    lesson('sets', 'Making sets', '3s', [
      info('Sequence', '3 in a row, same suit.', { tiles: '345p 678s', size: 'lg' }),
      info('Triplet', '3 identical tiles. Honors can only do this.', { tiles: '777s 666z', size: 'lg' }),
      { type: 'set', title: 'Make a sequence', tiles: '2m4m7p3m9s', need: 'sequence' },
      { type: 'set', title: 'Make a triplet', tiles: '6p1z6p6s6p3m', need: 'triplet' },
      choice('Is this a set?', { tiles: '89s 1s' }, YESNO(), 1, "No wrapping: 9 doesn't connect to 1."),
      choice('Is this a set?', { tiles: '123z' }, YESNO(), 1, "Winds don't form sequences. Only triplets."),
      { type: 'set', title: 'Find any set', tiles: '1m5s3p5s4p7z5s2p', need: 'any' },
      { type: 'set', title: 'Make a sequence', text: "Honors can't be in a sequence.", tiles: '7s1z8s2z9s4p', need: 'sequence' },
      info('Pair', "2 identical tiles. You'll need exactly one.", { tiles: '55m 22z', size: 'lg' }),
    ]),
  ] },
  { id: 'u2', title: 'Winning', subtitle: '4 sets and a pair', palette: 'blue', practice: practiceRiichi.u2, lessons: [
    lesson('winhand', 'The winning hand', '9m', [
      info('4 sets + 1 pair', "14 tiles. That's the whole goal.", { tiles: '123m 456p 777s 999m 11z', size: 'sm' }),
      { type: 'group', title: 'Sort it', text: 'Tap 3 tiles to make a set. Last 2 make the pair.', tiles: '234m678m345p999s55z' },
      { type: 'group', title: 'Another', text: 'Hint: two sequences can be identical.', tiles: '112233p456s777m88s' },
      { type: 'group', title: 'One more', text: 'Honors can only be triplets or the pair.', tiles: '123456789s111z99p' },
      choice('Is this a winning hand?', { tiles: '123m 456m 789m 123p 45s', size: 'sm' }, YESNO(), 1, "45s isn't a set or a pair, and there's no pair at all."),
      choice('Is this a winning hand?', { tiles: '112233m 456p 789s 99s', size: 'sm' }, YESNO(), 0, '123m + 123m + 456p + 789s + pair of 9s.'),
      info('Exception: Seven Pairs', 'Seven different pairs also wins.', { tiles: '11m 33m 77p 99p 22s 55s 66z', size: 'xs' }),
    ]),
    lesson('setup', 'Setting up the table', '4z', [
      info('Four players', 'Four players sit around a square table. The dealer is East.', { art: 'square' }),
      info('1. Wash the tiles', 'Turn all 136 tiles face down and mix them.', { art: 'wash' }),
      info('2. Build your wall', 'Each player builds a wall 17 tiles long and 2 high in front of them.', { note: '17 × 2 × 4 = 136 tiles.', art: 'wall17' }),
      info('3. Break the wall', 'The dealer rolls two dice, counts around to a wall, and splits it there.', { art: 'dice' }),
      info('4. The dead wall', 'The 7 stacks after the split are set aside: the dead wall. Flip the 3rd top tile to show the dora indicator.', { art: 'deadWall' }),
      info('5. Deal', 'Take 4 tiles at a time, three times around, then 1 more each. The dealer takes one extra: 14 tiles.', { art: 'deal' }),
      info('Your discards', 'Discard in neat rows of 6 in front of you, so everyone can read your river.', { art: 'discards' }),
      order('Put setup in order', ['Wash the tiles face down', 'Build a wall 17 long, 2 high', 'Dealer rolls dice and breaks the wall', 'Set aside the dead wall and flip the dora indicator', 'Deal 4 at a time, then 1 each']),
      choice('How many tiles does the dealer start with?', {}, L('13', '14', '16'), 1, 'The dealer has 14 and discards first.'),
      choice("What's the dead wall for?", {}, L('Dora indicators and kan draws', 'Extra discards', 'Nothing'), 0, 'It holds the dora indicators and replacement tiles after a kan.'),
    ]),
    lesson('turns', 'Draw & discard', '2s', [
      info('Your turn', 'Draw 1, discard 1. You always end your turn with 13.', { flow: [
        F('12m'), F('3m', 'draw', true), F('1z', 'discard')] }),
      info('Ready = Tenpai', 'One tile from winning? You\'re "ready".', { tiles: '123m 456p 789s 11z 45m', size: 'sm', note: 'Waiting on 3 Characters or 6 Characters.' }),
      { type: 'discard', title: 'Toss the loner', text: 'One tile connects to nothing. Discard it.', tiles: '234m456p789s45m67p1z' },
      { type: 'discard', title: 'Edges go early', text: 'Which tile is least useful?', tiles: '1699m 334557p 3789s' },
      { type: 'drill', title: 'Get ready', text: "Draw and discard until you're one tile from winning.", goal: 'tenpai', start: 2, draws: 14 },
      { type: 'drill', title: 'Now win it', text: 'Draw your winning tile. Hit Tsumo!', goal: 'win', start: 1, draws: 20 },
    ]),
    lesson('waits', 'Waiting', '6p', [
      info('Two-sided wait', 'The best shape: either end completes it.', { flow: [F('45p', 'you hold'), F('36p', 'wins', true)] }),
      info('Weak waits', 'Middle gap or edge: only one tile works.', { flow: [
        F('46p', 'gap'), F('5p', 'wins', true), F('12p', 'edge', false, ''), F('3p', 'wins', true)] }),
      info('Pair waits', 'Two pairs: either can become a triplet.', { flow: [F('22s 88s', 'you hold'), F('2s8s', 'wins', true)] }),
      wait('What wins?', undefined, '123m456p789s11z45m'),
      wait('What wins?', undefined, '123m456p789s55m79p'),
      wait('What wins?', undefined, '234m567p22s88s345s'),
      wait('Bonus: big wait', 'Look for more than two.', '23456m567p789s11z'),
      wait('What wins?', 'A random ready hand.'),
      wait('What wins?', 'One more.'),
    ]),
  ] },
  { id: 'u3', title: 'Real Rules', subtitle: 'Yaku, riichi and calls', palette: 'red', practice: practiceRiichi.u3, lessons: [
    lesson('yaku', 'Yaku: the catch', '6z', [
      info('You need a yaku', "Shape alone isn't enough. You need at least one scoring pattern: a yaku."),
      info('All Simples', 'Only 2–8. No terminals, no honors.', { tiles: '234m 567p 345s 678s 22p', size: 'sm', note: 'Tanyao: the easiest yaku.' }),
      info('Dragon triplet', 'Any triplet of dragons. Your seat wind or the round wind also counts.', { tiles: '777z 555z', size: 'lg', note: 'Yakuhai: works even with called tiles.' }),
      info('Riichi & Tsumo', 'With a closed hand: declare Riichi when ready, or win by self-draw. Each is a yaku.'),
      info('Pinfu', 'All sequences + plain pair + two-sided wait, closed.', { tiles: '123m 456m 678p 234s 99s', size: 'sm' }),
      choice('Yaku?', { text: "Won off someone's discard. No riichi.", tiles: '234m 567p 345s 678s 22p', size: 'sm' }, YESNO(), 0, 'All Simples.'),
      choice('Yaku?', { text: 'Won off a discard. No riichi.', tiles: '123m 456p 789s 111s 99m', size: 'sm' }, YESNO(), 1, 'No yaku! It has terminals and a triplet. Riichi would have saved it.'),
      info('Beginner plan', 'Aim for one: Riichi, All Simples, or a dragon triplet. Decide early.'),
    ]),
    lesson('riichi', 'Riichi!', '1z', [
      info('Declare Riichi', 'Closed and ready? Bet 1,000 points and lock your hand.', { bullets: ['+1 yaku, guaranteed', 'Bonus chances: Ippatsu & ura-dora', 'Your hand locks: you discard whatever you draw'] }),
      info('Closed means closed', "If you've called a tile from anyone, Riichi is off the table."),
      choice('Riichi now?', { context: 'Turn 6. Ready with a two-sided wait. Closed hand.' }, L('Riichi!', 'Wait'), 0, 'Early + good wait = riichi. Almost always.'),
      choice('After Riichi…', { context: "You draw a tile you'd love to keep (but it doesn't win)." }, L('Keep it', 'Discard it'), 1, 'Locked: discard what you draw unless it wins.'),
      info('Rule update', 'EMA 2025 (effective Jan 2026) allows Riichi as long as at least 1 tile is left in the wall.'),
    ]),
    lesson('calls', 'Calling tiles', '3p', [
      info('Pon', "Take anyone's discard to finish a triplet.", { flow: [F('77s', 'you hold'), F('7s', 'any discard', true)] }),
      info('Chi', 'Take a discard to finish a sequence, but only from the player on your LEFT.', { flow: [F('45p', 'you hold'), F('6p', 'left player', true)] }),
      info('Ron & Kan', "Ron: win off anyone's discard. Kan: four of a kind; you draw a replacement."),
      info('The cost', 'Calling opens your hand. No Riichi, no Pinfu, and some yaku shrink.', { note: 'Calls are fine when you already have a yaku, like a dragon triplet.' }),
      choice('Can you call?', { context: 'Left player discards 6p. You hold 4p 5p.' }, L('Chi', 'Pon', 'No'), 0, 'Left player + sequence = Chi.'),
      choice('Can you call?', { context: 'Player across discards 6p. You hold 4p 5p.' }, L('Chi', 'Pon', 'No'), 2, 'Chi only works from your left.'),
      choice('Should you Pon?', { tiles: '77z', context: 'You hold a pair of Red Dragons. Someone discards one.' }, L('Pon!', 'Pass'), 0, 'Instant yaku. Great call.'),
    ]),
    lesson('furiten', 'Furiten', '9s', [
      info('The trap', "If any tile you're waiting on is in your own discards, you can't Ron.", { note: 'You can still win by self-draw.' }),
      choice('Can you Ron?', { tiles: '123m 456p 789s 11z 45m', size: 'sm', context: 'You discarded 6m earlier. Now someone discards 3m.' }, L('Ron!', 'No'), 1, 'You wait on 3m/6m and 6m is in your discards. Furiten.'),
      info('Passing has a cost', "Skip a Ron and you're furiten until your next discard. In Riichi: for the rest of the hand."),
    ]),
    lesson('dora', 'Dora', '0m', [
      info('Bonus tiles', 'One tile is flipped as an indicator. The NEXT tile is dora: +1 han each.', { flow: [F('3p', 'indicator'), F('4p', 'dora', true)] }),
      info('It wraps', '9 → 1. North → East. Red → White.', { flow: [F('9m'), F('1m', undefined, true), F('4z', undefined, false, ' '), F('1z', undefined, true)] }),
      choice('Indicator: 9 Bamboo', { text: 'Which tile is dora?' }, O('8s', '1s', '9s', '1p'), 1, '9 wraps to 1, same suit.'),
      choice('Indicator: Green Dragon', { text: 'Which tile is dora?' }, O('5z', '7z', '1z'), 1, 'White → Green → Red → White.'),
      info('Red fives', 'Each red 5 is also a dora.', { tiles: '0m0p0s', size: 'lg' }),
      info('Dora ≠ yaku', 'Dora add value, but you still need a yaku to win.'),
    ]),
  ] },
  { id: 'u4', title: 'Strategy', subtitle: 'Play like you mean it', palette: 'gold', practice: practiceRiichi.u4, lessons: [
    lesson('efficiency', 'Efficient discards', '4m', [
      info('Discard order', 'Toss the least connected tiles first.', { size: 'sm', flow: [
        F('4z', 'lone honor'), F('9m', 'lone 1/9'), F('2p', 'lone 2/8'), F('5s', 'keep middles')] }),
      info('Shape ranking', 'Two-sided beats gap and edge: 8 winning tiles vs. 4.', { flow: [
        F('56s', 'great'), F('57s', 'okay', false, '>'), F('89s', 'weak', false, '>')] }),
      info('Count the tiles', 'Best discard = the one that leaves the most tiles that help you.'),
      { type: 'discard', title: 'Best discard?', text: 'Look for the loneliest tile.', tiles: '29m 127789p 34555s 7z' },
      { type: 'discard', title: 'Best discard?', text: 'No honors this time.', tiles: '222368m 156p 23489s' },
      { type: 'discard', title: 'Tricky one', text: 'Everything connects. Which shape is weakest?', tiles: '46677888m 234568s' },
      discardRandom('Best discard?', 'A random hand.'),
      discardRandom('Best discard?', 'Another.'),
      info('Pro tip', 'Early on, middle tiles (3–7) are gold. Edges and lone honors go first.'),
    ]),
    lesson('defense', 'Defense', '2z', [
      info('Someone declared Riichi', "They're one tile from winning. Feeding them that tile costs you big."),
      info('Genbutsu: 100% safe', "A tile they already discarded can't win for them (furiten!)."),
      info('Suji: fairly safe', "They discarded a 4? Then 1 and 7 can't win on a two-sided wait.", { flow: [F('4p', 'their discard'), F('1p7p', 'safer', true)] }),
      { type: 'safe', title: 'Pick the safe tile', river: '1z9m6s2z9p', riichiAt: 4, tiles: '234m567m45p6s678p35s', answer: '6s', explain: "They already threw 6s. It can't hit them." },
      { type: 'safe', title: 'No genbutsu…', text: 'Use suji.', river: '4m1z9p2s5z', riichiAt: 2, tiles: '1m23p56p678p34s56s99s', answer: '1m', explain: "1m is suji of their 4m: it can't win on a two-sided wait." },
      info('When to fold', 'Far from ready when someone riichis? Discard safe tiles. Winning less > losing big.'),
    ]),
    lesson('scoring', 'Scoring basics', '5m', [
      info('Han & Fu', 'Han = yaku + dora. Fu = small details. Han matter most.'),
      info("What it's worth", 'Ron by a non-dealer (dealer gets 1.5×):', { table: [
        ['1 han', '1,000'], ['2 han', '2,000'], ['3 han', '3,900'], ['Mangan (5 han)', '8,000', 1], ['Haneman (6–7)', '12,000'], ['Baiman (8–10)', '16,000'], ['Yakuman', '32,000', 1]] }),
      choice('Count the han', { context: 'Riichi + Tsumo + 1 dora' }, L('2', '3', '4'), 1, '1 + 1 + 1 = 3 han.'),
      info('2025 rule updates', undefined, { bullets: ['4 han 30 fu & 3 han 60 fu now round up to Mangan', 'Pair of the seat+round wind = 2 fu, not 4', 'Riichi OK with 1+ tile left in the wall'], note: 'EMA 2025 rules, aligned with WRC 2025.' }),
      choice('Which pays more?', { context: 'Under 2025 rules:' }, L('Mangan', '4 han 30 fu', 'Same'), 2, 'Rounded up: both 8,000.'),
    ]),
    lesson('firstgame', 'Your first game', '1s', [
      info('Time to play', 'One full hand vs. three bots. Coach mode will guide you.', { bullets: ["Glowing dot = coach's suggested discard", 'Green dot = safe vs. Riichi', 'Buttons appear for Pon, Chi, Ron, Riichi'] }),
      { type: 'game', title: 'East 1', text: 'Good luck!' },
    ]),
  ] },

  // Advanced strategy (Riichi)
  { id: 'u5', title: 'Efficiency & Value', subtitle: 'Count tiles, build shapes, weigh points', palette: 'navy', advanced: true, lessons: [
    lesson('adv-ukeire', 'Counting tiles', '6p', [
      info('Live tiles', "A wait is only as good as the tiles still out there. Strong players count the copies they can't see.",
        { note: 'Each tile has 4 copies. Every one in a river, a called set or the dora indicator is gone.' }),
      info('Two-sided = 8 tiles', 'A 4-5 wins on 3 or 6: up to 8 tiles. Subtract every copy you can see.', { flow: [F('45p', 'you hold'), F('36p', '8 tiles', true)] }),
      choice('How many are left?', { context: 'You wait on 3p/6p. One 3p and two 6p are already in the rivers.' }, L('5', '6', '8'), 0, '8 − 3 visible = 5 winning tiles left.'),
      choice('Which wait is better?', { context: 'Option A: two-sided 3-6m, but four of them are visible. Option B: gap wait on 5s, none visible.' }, L('A', 'B', 'The same'), 2,
        "Both have exactly 4 live tiles. Shape names don't matter: live tiles do."),
      info('Ukeire', 'The number of tiles that improve your hand is called ukeire. Best discard = most ukeire, counting live tiles.'),
      discardRandom('Best discard?', 'Maximize the tiles that help.'),
      discardRandom('Best discard?', 'Another.'),
      wait('What wins?', 'Then count them in your head.'),
    ]),
    lesson('adv-shapes', 'Shapes that grow', '4s', [
      info('Shape strength', undefined, { rows: [R('Two-sided · up to 8', '45m'), R('Gap · up to 4', '46m'),
        R('Edge · up to 4', '12m'), R('Pair + pair · up to 4', '22m 55p')] }),
      info('Keep a spare pair', 'One-away hands with an extra pair accept more tiles: the pair can become your head or a triplet.'),
      info('Floating tiles', "A lone 4, 5 or 6 can grow into a two-sided shape from either side. A lone 1 or 9 can't. Toss the edge first.",
        { tiles: '5p 9p', size: 'lg' }),
      choice('Strongest shape to keep?', {}, O('46p', '45p', '12p'), 1, '4-5 is two-sided: 8 possible winning tiles.'),
      info('Gap shapes can upgrade', 'A 3-5 gap becomes two-sided when you draw a 2 or 6, and 3-5-7 waits on two tiles at once.', { tiles: '357s', size: 'lg' }),
      discardRandom('Best discard?', 'Think about which shapes can still grow.'),
      discardRandom('Best discard?', 'One more.'),
    ]),
    lesson('adv-value', 'Speed vs. value', '0p', [
      info('Han add up fast', undefined, { table: [['Riichi + 1 dora (2 han)', '2,000'], ['Riichi + 2 dora (3 han)', '3,900'],
        ['Riichi + All Simples + 2 dora', '8,000', 1]],
        note: 'That last one is 4 han 30 fu: a mangan under the 2025 rules.' }),
      info('Every hand is a trade', 'Faster hands win more often. Bigger hands win more points. The best players ask: which choice wins the most on average?'),
      choice('Which tile goes?', { context: 'Early, 2 away. Your loneliest tiles: a lone 9m and a lone red 5p (a dora).' }, L('9m', 'Red 5p'), 0,
        'The red five is a dora and a middle tile. Keep it; the 9 is weak in every way.'),
      choice('Late game choice', { context: 'Turn 14, you can be ready either with a gap wait that keeps a dora, or a two-sided wait without it.' }, L('Keep the dora', 'Take the two-sided wait'), 1,
        'Late, speed matters most. A winning hand beats a pretty one.'),
      choice('Riichi or stay quiet?', { context: 'Ready with a two-sided wait, a dragon triplet and 2 dora: already a mangan without riichi.' }, L('Riichi', 'Stay quiet (dama)'), 1,
        'Already big and with a yaku: staying quiet keeps opponents from folding against you. With a cheap hand, riichi is usually right.'),
      choice('Riichi or stay quiet?', { context: 'Turn 5, ready with a two-sided wait, no yaku, no dora.' }, L('Riichi', 'Stay quiet (dama)'), 0,
        'No yaku means no Ron without riichi. Early with a good wait: riichi.'),
    ]),
    lesson('adv-calls', 'When to call', '7z', [
      info('Calling trades value for speed', undefined, { bullets: ['Calls skip a draw: you get closer faster', 'Your hand opens: no riichi, smaller yaku', 'Everyone can see part of your hand'] }),
      info('Good calls', undefined, { bullets: ['Pon a dragon, your seat wind or the round wind: instant yaku', 'Calling toward All Simples when you already have dora', 'Calls that make you ready late in the hand'] }),
      choice('Call it?', { context: 'You hold a pair of Red Dragons and 2 dora. Someone discards a Red Dragon.' }, L('Pon!', 'Pass'), 0, 'Instant yaku plus 2 dora: 3 han, fast.'),
      choice('Call it?', { context: 'Closed, 2 away, no yaku possible if you open. The left player discards a tile for a sequence.' }, L('Chi', 'Pass'), 1,
        'Opening without a yaku means you can never win this hand. Stay closed and aim for riichi.'),
      choice('Call it?', { context: "Final hand, you're in 4th and need a mangan to move up. A cheap call would make you ready." }, L('Call', 'Stay closed for value'), 1,
        'A cheap win changes nothing in the standings. Play for the points you need.'),
    ]),
  ] },
  { id: 'u6', title: 'Push, Fold & Read', subtitle: 'Decisions the pros make every hand', palette: 'crimson', advanced: true, lessons: [
    lesson('adv-pushfold', 'Push or fold', '1z', [
      info('The big decision', 'Someone declares riichi. Do you keep going for your hand (push) or play safe (fold)?'),
      info('Think in expected value', "Push when your chance to win × your hand's value beats your chance to deal in × what you'd pay.",
        { note: 'A dangerous tile against riichi deals in roughly 1 time in 10. Over a game, that adds up.' }),
      info('Rules of thumb', undefined, { bullets: ['Ready with a good wait: push', 'Ready and the hand is a mangan or more: push', 'Ready but cheap with a bad wait: usually fold', 'Two or more away: fold'] }),
      choice('Push or fold?', { context: 'Your mangan is ready with a two-sided wait. An opponent declares riichi.' }, L('Push', 'Fold'), 0, 'Big hand, good wait: the reward outweighs the risk.'),
      choice('Push or fold?', { context: '1,000-point hand, ready on a gap wait, and your next discard would be a dangerous middle tile.' }, L('Push', 'Fold'), 1,
        'Small reward, big risk. Fold with a safe tile and wait for a better chance.'),
      choice('Push or fold?', { context: 'Two away and the dealer declares riichi.' }, L('Push', 'Fold'), 1, 'Far from ready against the dealer (who wins 1.5×): fold.'),
      { type: 'safe', title: 'Pick the safe tile', river: '3s7m2z8p6m', riichiAt: 4, tiles: '126m45p678p66s789s', answer: '6m8p',
        explain: '6m and 8p are genbutsu: they already discarded them, so neither can win for them.' },
    ]),
    lesson('adv-reading', 'Reading discards', '8p', [
      info('Suji, again', "They discarded a 5? Then 2 and 8 can't win on a two-sided wait (2-5-8 suji).", { flow: [F('5s', 'their discard'), F('2s8s', 'safer', true)] }),
      choice('Safer tile?', { context: 'Their river shows 5s. You must pick between these.' }, O('2s', '3s', '4s'), 0, '2s is suji of 5s.'),
      info('Walls (kabe)', "If you can see all four 7s, nobody holds a 6-7 or 7-8, so 8 and 9 can't win on a two-sided wait.", { tiles: '7p7p7p7p', size: 'md' }),
      choice('All four 4m are visible', { text: 'Which tile is safest against a two-sided wait?' }, O('3m', '6m', '7m'), 0,
        "No 4s means no 3-4 or 4-5 shapes, so 2m and 3m can't win on a two-sided wait."),
      info('Early discards tell stories', undefined, { bullets: ['Middle tiles thrown early: they may be going for honors, a flush or triplets', 'Lots of one suit missing from their river: watch for a flush', "A sudden middle-tile discard after riichi-like quiet: they're likely ready"] }),
      { type: 'safe', title: 'No genbutsu…', text: 'Use suji.', river: '4m1z9p2s5z', riichiAt: 2, tiles: '1m23p56p678p34s56s99s', answer: '1m',
        explain: "1m is suji of their 4m: it can't win on a two-sided wait." },
    ]),
    lesson('adv-placement', 'Playing for placement', '5z', [
      info("It's about rank", 'In a full game, finishing 1st matters more than any single hand. Adjust to the scores.'),
      info('By position', undefined, { bullets: ['Leading late: play safe; cheap, fast wins end the game', 'Behind late: you need value, so build bigger hands', 'Final hand: know exactly what you need before you start'] }),
      choice('Final hand', { context: 'You lead by 12,000. Someone declares riichi.' }, L('Push', 'Fold'), 1, 'Only a deal-in can hurt you. Fold.'),
      choice('Final hand', { context: "You're in 4th, 9,000 behind 3rd. A quick 1,000-point win is available." }, L('Take it', 'Build a bigger hand'), 1,
        "1,000 doesn't change your rank. Aim for a hand that does."),
      choice('Middle of the game', { context: 'Scores are close and you have a cheap hand ready early with a good wait.' }, L('Riichi', 'Fold'), 0,
        'Early and ready with a good wait: go for it. Placement thinking matters most near the end.'),
    ]),
  ] },
];

export const AMERICAN_UNITS = [
  { id: 'a1', title: 'The Tiles', subtitle: 'Meet all 152 tiles', palette: 'jade', practice: practiceAmerican.a1, lessons: [
    lesson('am-suits', 'Three suits', '5s', [
      info("152 tiles. Don't panic.", 'Most are numbers 1–9 in three suits. Learn the suits and you know 108 of them.', { rows: [
        R('Craks', '123456789m'), R('Bams', '123456789s'), R('Dots', '123456789p')] }),
      info('Craks', 'A red 萬 on the bottom means Crak. The character on top is the number.', { tiles: '1357m', size: 'lg',
        note: 'Most sets print a small number in the corner. Ours do too: you can turn it off in Settings later.' }),
      info('Reading Crak numbers', 'The top characters, 1 to 9:', { rows: [R('1  2  3', '123m'), R('4  5  6', '456m'), R('7  8  9', '789m')] }),
      quiz('suits'),
      info('Bams', 'Count the green sticks. The 1 Bam is a bird, not a stick.', { tiles: '1369s', size: 'lg' }),
      pick('Tap every Bam', undefined, '3m5p7s2p9m6s1s4p', isBam, 'Bams have sticks (and the bird is 1 Bam).'),
      info('Dots', 'Count the circles. Dots are sometimes called Circles.', { tiles: '2468p', size: 'lg' }),
      find('suits'),
      pick('Tap every 4', undefined, '4m3p4s5m4p2s9p', t => t < 27 && t % 9 === 3),
      quiz('suits'),
      choice('Which is 8 Bam?', {}, O('6s', '8p', '8s', '8m'), 2, 'Eight green sticks.'),
      choice('How many of each tile?', { text: 'There are four 5 Dots, four 5 Bams, and so on.' }, L('2', '4', '8'), 1, 'Four of each number tile. It matters when you plan a hand.'),
    ]),
    lesson('am-honors', 'Winds & Dragons', '7z', [
      info('Winds', 'North, East, West, South. Look for the letter in the corner.', { tiles: '4132z', size: 'lg', note: 'Card lines write them as N E W S.' }),
      find('honors'),
      info('Dragons', 'Red, Green and White. The White Dragon is called Soap.', { tiles: '765z', size: 'lg' }),
      info('Each dragon has a suit', 'Some card lines ask for a dragon that matches your suit.', { rows: [
        R('Red goes with Craks', '7z 123m'), R('Green goes with Bams', '6z 123s'), R('Soap goes with Dots', '5z 123p')] }),
      choice('Which dragon goes with Bams?', {}, O('7z', '6z', '5z'), 1, 'Green Dragon pairs with Bams.'),
      choice('Which dragon goes with Craks?', {}, O('6z', '5z', '7z'), 2, 'Red Dragon pairs with Craks: both have red.'),
      info('Soap can be zero', 'In year hands like 2026, Soap plays the 0.', { tiles: '2m5z2m6m', size: 'lg' }),
      pick('Tap the dragons', undefined, '5z3z2m6z1z7z9s', t => t >= 31 && t <= 33),
      quiz('honors'),
      quiz('honors'),
      choice('How many winds in the set?', {}, L('4', '12', '16'), 2, '4 winds × 4 copies = 16 tiles.'),
    ]),
    lesson('am-specials', 'Flowers & Jokers', '9z', [
      info('Flowers', 'There are 8 Flowers. Pictures vary between sets, but they all count as the same tile.', { tiles: '8888z', size: 'lg' }),
      pick('Tap the Flowers', undefined, '8z3s5z8z1p8z7z', t => t === 34),
      info('Jokers', 'There are 8 Jokers. A Joker can stand in for any tile…', { tiles: '99z', size: 'lg', note: '…but only in a group of 3 or more of the same tile.' }),
      pick('Tap the Jokers', undefined, '9z8z3s9z5p8z9z', t => t === 35, 'Jokers have the star and the word JOKER.'),
      info('The full count', undefined, { table: [
        ['Suits (3 × 9 × 4)', '108'], ['Winds', '16'], ['Dragons', '12'],
        ['Flowers', '8'], ['Jokers', '8'], ['Total', '152', 1]] }),
      choice('Can a Joker complete this pung?', { tiles: '5p5p9z' }, YESNO(), 0, 'Yes: two 5 Dots + a Joker make a pung.'),
      choice('Can a Joker be part of a pair?', { tiles: '5p9z' }, YESNO(), 1, 'Never. Jokers only work in groups of 3 or more.'),
      amGroup('Make a pung', 'Use the Joker if you need it.', '7m9z7m2p5s', 'pung'),
      quiz('specials'),
      choice('How many Jokers are in the set?', {}, L('4', '8', '10'), 1, "8 Jokers. They're the most valuable tiles you can hold."),
    ]),
  ] },
  { id: 'a2', title: 'Groups & the Card', subtitle: 'Read the card like a pro', palette: 'blue', practice: practiceAmerican.a2, lessons: [
    lesson('am-groups', 'Pairs, pungs, kongs', '3s', [
      info('The groups', undefined, { rows: [
        R('Pair · 2', '55p'), R('Pung · 3', '777s'),
        R('Kong · 4', '2222m'), R('Quint · 5', '8888s9z')],
        note: 'There are only 4 of each tile, so a quint always needs a Joker.' }),
      info('Same tile, same suit', 'Every tile in a group must be identical. Three 4s in different suits are not a pung.', { tiles: '444s', size: 'lg' }),
      choice('Is this a pung?', { tiles: '4s4s4p' }, YESNO(), 1, 'The last tile is a 4 Dot. All three must be 4 Bam.'),
      info('No runs as groups', "Unlike other mahjong, 1-2-3 isn't a group. Card lines spell out every tile.", { tiles: '123p', size: 'lg' }),
      amGroup('Make a pung', undefined, '4s7p4s1m4s9s', 'pung'),
      amGroup('Make a kong', 'Use the Joker.', '6m6m3p6m9z2s', 'kong'),
      amGroup('Make a quint', 'Five of a kind needs Jokers.', '9z1p1p8z1p9z1p3m', 'quint'),
      amGroup('Make a pair', 'Careful with Jokers.', '3m9z5s3m7p', 'pair'),
      choice('A kong of Flowers?', { text: 'Can a kong be made of 4 Flowers?', tiles: '8888z' }, YESNO(), 0, 'Yes. All Flowers count as the same tile, so FFFF is a kong.'),
      { type: 'amGroup', title: 'Build the group' },
    ]),
    lesson('am-card', 'Reading the card', '2p', [
      info('The card', 'Each year the National Mah Jongg League prints a new card of about 50–70 hands. To win, match one line exactly.',
        { note: 'Buy the real card each spring at nationalmahjonggleague.org.' }),
      info('One line = one hand', 'Every line is 14 tiles. Read it group by group.', { tiles: '88z 2222s 4444s 6666s', size: 'sm', card: ['FF 2222a 4444a 6666a|X|25'] }),
      info('Colors = suits', 'One color means one suit. Different colors mean different suits. Which suit is up to you.', { tiles: '88z 2222m 4444s 6666p', size: 'sm', card: ['FF 2222a 4444b 6666c|X|25'] }),
      info('Any suits you like', 'This line works in Craks too, or in Dots. The colors only say same or different.', { tiles: '88z 2222p 4444p 6666p', size: 'sm', card: ['FF 2222a 4444a 6666a|X|25'] }),
      info('X, C and points', undefined, { bullets: ['X: you may call discards and show groups', 'C: concealed. Build it from your own draws (except the winning tile)', 'The number is what the hand is worth'] }),
      choice('How many suits?', { card: '333a 666a 9999b DDDDb|X|25' }, L('1', '2', '3'), 1, 'Two colors, so two different suits.'),
      choice('Does it match?', { tiles: '222s 4444s 666s 8888s', size: 'sm', card: '222a 4444a 666a 8888a|X|25' }, YESNO(), 0, 'All Bams, with the right count in every group.'),
      choice('Does it match?', { tiles: '222s 4444p 666s 8888s', size: 'sm', card: '222a 4444a 666a 8888a|X|25' }, YESNO(), 1, 'The 4s are Dots. One color means every group is the same suit.'),
      matchCard(),
      matchCard(),
      choice('Concealed hand', { text: 'This line is marked C. You have the tiles except one pung. Someone discards a tile that would finish it.', card: 'FF 11a 22a 33b 44b 55c DDc|C|50' },
        L('Call it and show the pung', 'Only take it if it wins'), 1, "C hands can't show groups. You can only take a discard for Mah Jongg."),
    ]),
    lesson('am-families', 'Hand families', '8z', [
      info('Families', 'The card sorts hands into families, each with a theme.', { bullets: [
        'Year hands: this year\'s digits, like 2026', '2468: even numbers only', 'Like numbers: one number in every suit',
        'Consecutive run: numbers in a row', '13579: odd numbers only', '369: threes, sixes and nines',
        'Winds & Dragons', 'Singles & Pairs: no Jokers at all'] }),
      info('Like numbers', 'The same number, three suits.', { tiles: '88z 5555m 5555s 5555p', size: 'sm', card: ['FF 5555a 5555b 5555c|X|25'] }),
      info('Year hands', 'Soap plays the 0 in 2026.', { tiles: '2m5z2m6m 2222s 6666p 88z', size: 'sm',
        note: 'Single tiles (like each digit of 2026) can never be Jokers.', card: ['2026a 2222b 6666c FF|X|25'] }),
      info('Consecutive runs', "Numbers in a row. Most run lines let you pick which numbers, as long as they're consecutive.", { tiles: '11s 222s 3333s 444s 55s', size: 'sm', card: ['11a 222a 3333a 444a 55a|X|25'] }),
      choice('Which family?', { card: '11a 333a 5555a 777a 99a|X|25' }, L('13579', '2468', '369'), 0, 'Only odd numbers.'),
      choice('Which family?', { card: '333a 666a 9999a DDDDa|X|25' }, L('Consecutive run', '369', 'Like numbers'), 1, 'Threes, sixes and nines, plus a matching dragon.'),
      choice('Which family?', { card: 'NNN EEEE WWWW SSS|X|25' }, L('Winds & Dragons', 'Year', 'Quints'), 0, 'All winds.'),
      choice('Which family?', { card: 'FF 2222a 4444b 6666c|X|25' }, L('Like numbers', '2468', '13579'), 1, '2, 4 and 6: even numbers.'),
      info('Singles & Pairs', 'Only pairs and single tiles, so Jokers can\'t be used anywhere. These hands are worth more.', { card: ['FF 11a 22a 33b 44b 55c DDc|C|50'] }),
      matchCard(),
    ]),
  ] },
  { id: 'a3', title: 'How a Game Goes', subtitle: 'Setup, Charleston, calls and Mah Jongg', palette: 'red', practice: practiceAmerican.a3, lessons: [
    lesson('am-setup', 'Setting up the table', '4z', [
      info('Four players, four racks', 'Everyone sits around a square table with a rack in front of them. One player is East: the dealer.', { art: 'square' }),
      info('1. Wash the tiles', 'Turn every tile face down and mix them on the table. This is called the wash.', { art: 'wash' }),
      info('2. Build your wall', 'Each player builds a wall 19 tiles long and 2 tiles high, right in front of their rack.', { note: '19 × 2 × 4 players = 152 tiles.', art: 'wall' }),
      info('3. Make a square', 'Push the four walls together so they form a square in the middle of the table.', { art: 'square' }),
      info('4. Break the wall', 'East rolls the dice, counts that many stacks along their own wall, and splits it there. Dealing starts from the split.', { art: 'dice' }),
      info('5. Deal', 'Players take 4 tiles at a time, East first, going around three times. Then East takes 2 more and everyone else takes 1.', { note: 'East ends with 14 tiles, everyone else with 13.', art: 'deal' }),
      info('6. Set up your rack', 'Stand your tiles on the rack facing you. Groups you call go face up on top of the rack.', { art: 'rack' }),
      info('Where discards go', 'Discard face up in the middle of the table and say the tile out loud, like “4 Bam”.', { art: 'discards' }),
      order('Put setup in order', 'Tap the steps from first to last.', ['Wash the tiles face down', 'Build a wall 19 long, 2 high', 'Push the walls into a square', 'East rolls dice and breaks the wall', 'Deal 4 at a time, three rounds', 'East takes 2 more, others 1']),
      choice('How many tiles does East start with?', {}, L('13', '14', '16'), 1, 'East has 14 and starts by discarding.'),
      choice('Where do called groups go?', {}, L('In the middle', 'On top of your rack, face up', 'Face down in front of you'), 1, 'Called groups (exposures) sit on top of your rack where everyone can see them.'),
    ]),
    lesson('am-charleston', 'The Charleston', '1z', [
      info('Before play: swap tiles', "Everyone passes unwanted tiles in a set pattern. It's called the Charleston."),
      info('First Charleston', 'Required for everyone.', { bullets: ['Pass 3 tiles to your right', 'Pass 3 across', 'Pass 3 to your left'],
        note: "Pass face down. Pick up the tiles you receive only after you've passed yours." }),
      order('First Charleston order', ['Pass 3 to your right', 'Pass 3 across', 'Pass 3 to your left']),
      info('Blind pass', 'On the last pass of a Charleston you may “blind pass”: send on 1–3 of the tiles you just received, without looking.'),
      info('Second Charleston', 'Optional. Anyone can stop it.', { bullets: ['Pass 3 left', 'Pass 3 across', 'Pass 3 right'] }),
      info('Courtesy pass', 'Last of all, you and the player across may swap 0–3 tiles. You both have to agree on how many.'),
      info('The golden rule', 'Never pass a Joker.', { tiles: '99z', size: 'lg' }),
      charleston('Pass 3 to the right', "You're aiming for this line. Pass 3 tiles you don't need.",
        '2s2s4s4s6s8s8s9z1m5p7m3z9p', '2s2s4s4s6s8s8s9z', '222a 4444a 666a 8888a|X|25', 'right'),
      charleston('Pass 3 across', 'Now going for the 369 line.', '3p3p6p6p9p9p9p5z1s5m8s2z4m', '3p3p6p6p9p9p9p5z',
        '333a 666a 9999a DDDDa|X|25', 'across'),
      choice('Pass a Joker?', { context: "You have 2 Jokers and haven't picked a hand yet." }, L('Pass one', 'Keep both'), 1, "Jokers can't be passed. And you'd never want to."),
      choice("Who's in the courtesy pass?", {}, L('The player on your right', 'The player across', 'Everyone'), 1, 'Only you and the player across.'),
    ]),
    lesson('am-turns', 'Turns & calling', '6p', [
      info('East starts', 'East has 14 tiles, so East begins by discarding. Everyone else has 13.'),
      info('Your turn', 'Draw a tile from the wall, then discard one. Play moves to the right.', { note: 'Say your discard out loud, like “3 Bam”.' }),
      choice('Which way does play move?', {}, L('To the left', 'To the right', 'Across'), 1, 'Play moves to the right (counterclockwise).'),
      info('Calling a discard', 'Want a discard? Call it, even out of turn, to finish a pung, kong or quint. Then show that group face up.',
        { tiles: '555p', size: 'lg', note: "You can't call a tile for a pair or a single, unless it's your winning tile." }),
      info('After you call', "Show the group on your rack, then discard. You don't draw. Play continues to your right, so players in between lose their turn."),
      choice('Can you call it?', { context: 'Someone discards 7 Crak. You hold one 7 Crak and a Joker.' }, L('Call for a pung', 'No'), 0,
        '7 Crak + 7 Crak + Joker = pung. Call it and show the group.'),
      choice('Can you call it?', { context: 'Someone discards 3 Dot. Your hand needs a pair of 3 Dots.' }, L('Call it', 'No'), 1,
        "Not for a pair, unless it's the tile that wins you the game."),
      choice('You just called a pung. Now what?', {}, L('Draw a tile', 'Discard a tile'), 1, 'Calling replaces your draw: show the group, then discard.'),
      choice('Out of turn?', { context: "It's not your turn, but someone discards the tile you need for a kong." }, L('Call it now', 'Wait for my turn'), 0,
        'You can call any discard right away, out of turn.'),
    ]),
    lesson('am-jokers', 'Jokers in play', '9z', [
      info('Joker swap', 'On your turn, if someone has shown a group with a Joker and you hold the real tile, trade it for their Joker.', { flow: [
        F('5p5p9z', 'their pung'), F('5p', 'you give'), F('9z', 'you take', true)] }),
      info('When you can swap', undefined, { bullets: ['Only on your own turn', 'After you draw, before you discard', "From anyone's shown group, even your own"] }),
      info('Dead Jokers', "A discarded Joker can't be called by anyone.", { note: 'So throwing a Joker away is almost always a mistake.' }),
      choice('Swap?', { context: 'Kai has shown 8 Bam, 8 Bam, Joker. You drew an 8 Bam.' }, L('Swap for the Joker', 'Keep the 8 Bam'), 0,
        "Trade it: a Joker can go anywhere, an 8 Bam can't."),
      choice('Can you call it?', { context: "Mei discards a Joker. You'd love one." }, YESNO(), 1, 'Discarded Jokers are dead. Nobody can take them.'),
      amGroup('Joker or not?', 'Build a kong. Jokers are allowed.', '2s9z2s7m9z4p', 'kong'),
      { type: 'amGroup', title: 'Build the group' },
    ]),
    lesson('am-win', 'Mah Jongg!', '5m', [
      info('Winning', 'Match a card line exactly and call “Mah Jongg!” Then show all your tiles.'),
      info('Winning on a discard', 'You can take any discard, even for a pair or a single, if it completes your hand.'),
      info('Who pays', undefined, { table: [
        ['Won on a discard: discarder', '2×'], ['Won on a discard: others', '1×'],
        ['Self-drawn: everyone', '2×'], ['No Jokers in your hand', '×2', 1]],
        note: "The jokerless bonus doesn't apply to Singles & Pairs." }),
      choice('Who pays what?', { context: 'Your hand is worth 25. You win on Mei\'s discard.' }, L('Mei 25, others 25', 'Mei 50, others 25', 'Everyone 50'), 1,
        'The discarder pays double: 50. The others pay 25 each.'),
      choice('Self-drawn', { context: 'Same 25 hand, but you drew the winning tile yourself.' }, L('Everyone 25', 'Everyone 50', 'Only East pays'), 1,
        'Self-drawn: everyone pays double.'),
      choice('Jokerless', { context: "A 25 hand with no Jokers, won on Kai's discard. What does Kai pay?" }, L('50', '75', '100'), 2,
        'Jokerless doubles the value to 50, and the discarder pays double: 100.'),
      info('Wall games & dead hands', undefined, { bullets: ['The wall runs out with no winner: a wall game. Nobody pays.',
        "Your shown groups can't fit any card line: your hand is dead. Keep discarding, but you can't win."] }),
    ]),
  ] },
  { id: 'a4', title: 'Strategy', subtitle: 'Win more often', palette: 'gold', practice: practiceAmerican.a4, lessons: [
    lesson('am-pick', 'Pick your hand', '3m', [
      info("Don't decide too fast", "After the first Charleston, find 2–3 card lines you're close to. Narrow it down as you play."),
      info('Count what you have', undefined, { bullets: ["Pairs and pungs are gold: they're hard to collect", 'Jokers make kong and quint hands easier',
        'Singles & Pairs need perfect tiles: save them for lucky deals'] }),
      choice('Which line to aim for?', { tiles: '2s2s4s4s4s6s8s2m2m9z5z1p3z', size: 'sm' }, L('2468', 'Winds & Dragons', '13579'), 0,
        'Lots of even Bams, even Craks and a Joker: 2468 fits.'),
      choice('Which line to aim for?', { tiles: '4z4z4z1z1z3z2z2z9z5m7p8s6m', size: 'sm' }, L('369', 'Winds & Dragons', 'Like numbers'), 1,
        'Eight winds and a Joker already.'),
      choice('Which line to aim for?', { tiles: '1m1m3m3m5m5p5p7s9s9s9z8z2z', size: 'sm' }, L('13579', '2468', 'Winds & Dragons'), 0,
        'Almost every number is odd: 13579.'),
      info('Keep two doors open', 'Hold tiles that fit more than one line early on. Commit when the draws tell you which way to go.'),
      choice('Switch hands?', { context: 'Halfway through, the tiles you need keep showing up in the discards.' }, L('Stay the course', 'Switch to a backup line'), 1,
        "If your tiles are being thrown away, others don't need them, but you may not get them either. Switch while you can."),
    ]),
    lesson('am-passing', 'Smart passing', '4p', [
      info('Pass the orphans', 'Tiles that fit none of your possible lines go first: odd singles, lone honors, far-off numbers.'),
      charleston('Pass 3 across', "Aiming for odds. Pass what doesn't fit.", '1m1m3m5m5m7m9m9z2p4s6m8s4z', '1m1m3m5m5m7m9m9z',
        '11a 333a 5555a 777a 99a|X|25', 'across'),
      charleston('Pass 3 left', 'Going for winds. Watch the Jokers.', '4z4z1z1z3z2z9z9z5m6p7s2s8p', '4z4z1z1z3z2z9z9z',
        'NNN EEEE WWWW SSS|X|25', 'left'),
      info('Read what you get', 'Tiles passed to you hint at what others are NOT collecting.'),
      charlestonRandom('Pass 3 tiles', 'A random hand. Find the 3 tiles that don\'t fit.', 'right'),
      charlestonRandom('Pass 3 tiles', 'One more.', 'left'),
    ]),
    lesson('am-defense', 'Defense', '2z', [
      info('Watch the table', 'Shown groups tell you what others are building.'),
      info('Late in the game', "When the wall is short, don't throw a tile that fits someone's shown groups.", { note: 'If your discard lets someone win, you pay double.' }),
      choice('Safest discard?', { context: "Rin has shown 2222 Bam and 4444 Bam. You're far from winning." }, O('6s', '1m', '8s'), 1,
        "Rin looks like a 2468 Bam hand. 1 Crak doesn't fit it."),
      choice('Safest discard?', { context: 'Kai has shown NNNN and EEE.' }, O('3z', '5p', '2z'), 1,
        'Kai is collecting winds. A 5 Dot is much safer than West or South.'),
      choice('Push or play safe?', { context: 'The wall is almost empty and you still need 3 tiles.' }, L('Push for the win', 'Play safe'), 1,
        "Too far to win. Don't hand someone else Mah Jongg."),
      choice('Push or play safe?', { context: 'You need 1 tile and the wall still has 40 tiles.' }, L('Push for the win', 'Play safe'), 0,
        'One away with plenty of wall left: go for it.'),
    ]),
    lesson('am-firstgame', 'Your first game', '1s', [
      info('Time to play', 'One full hand vs. three bots, Charleston included. Coach mode will guide you.', { bullets: [
        'The strip above your hand shows your closest card line', "Glowing dot = coach's suggested discard", 'Buttons appear to call, swap a Joker or declare Mah Jongg'] }),
      { type: 'game', title: 'Your first hand', text: 'Good luck!' },
    ]),
  ] },

  // Advanced strategy (American)
  { id: 'a5', title: 'Smarter Hands', subtitle: 'Charleston and Joker strategy', palette: 'navy', advanced: true, lessons: [
    lesson('am-adv-charleston', 'Charleston strategy', '1z', [
      info('Decide early', 'By the end of the first Charleston, know your 2–3 target lines. Pass for those lines, not for your current tiles.'),
      info('What to keep', undefined, { bullets: ["Pairs: they're the hardest thing to collect, and Jokers can't help", 'Flowers: many lines use them', 'Tiles that fit more than one of your lines'] }),
      info('Stopping the second Charleston', "If you're already close to a hand, you can refuse the second Charleston and keep what you have. Anyone can stop it."),
      info('Blind passing', 'Unhappy with what you were just passed? On the last pass of a Charleston, send it straight on without breaking up your hand.'),
      choice('Second Charleston?', { context: "After the first Charleston you're just 3 tiles away from a line." }, L('Stop it', 'Go ahead'), 0,
        "You're in great shape. Another round of passing could break it up."),
      choice('What to pass?', { context: "You're going for 2468. You hold a pair of 5 Dots, a lone North and a lone 9 Bam." }, L('The 5 Dot pair', 'North and 9 Bam'), 1,
        'The loners fit nothing. Even an unused pair is worth more: it might fit a backup line.'),
      charlestonRandom('Pass 3 tiles', 'A random hand: keep what fits the line.', 'right'),
      charlestonRandom('Pass 3 tiles', 'Another.', 'across'),
    ]),
    lesson('am-adv-jokers', 'Joker strategy', '9z', [
      info('Lines that love Jokers', "Jokers only work in groups of 3+. Kong and quint lines turn every Joker into a free tile.", { card: ['FF 4444a 5555b 6666c|X|25'] }),
      info('Lines that waste them', "Singles & Pairs hands can't use a single Joker. Holding 2+ Jokers? Pick something else.", { card: ['FF 11a 22a 33b 44b 55c DDc|C|50'] }),
      choice('Which line?', { text: 'You hold 3 Jokers.' }, L('A kong line', 'Singles & Pairs'), 0, 'Every Joker counts in a kong line.'),
      info('The jokerless bonus', 'A hand with no Jokers at all is worth double (except Singles & Pairs). If you\'re close without any, it can be worth staying natural.'),
      choice('Swap or keep?', { context: 'Someone shows a pung of 6 Dots with a Joker. You hold one 6 Dot, but your line needs a pair of 6 Dots.' }, L('Swap for the Joker', 'Keep my 6 Dot'), 1,
        "A Joker can't sit in a pair. You need that real 6 Dot."),
      choice('Swap timing', { context: "You can swap for a Joker now, and you don't need the real tile." }, L('Swap now', 'Wait'), 0,
        'Swap right away: otherwise another player can take that Joker first.'),
      info('Discarded Jokers are dead', 'Nobody can claim a discarded Joker, not even for Mah Jongg. That makes it perfectly safe to throw, but you lose your best tile.'),
      { type: 'amGroup', title: 'Build the group' },
    ]),
  ] },
  { id: 'a6', title: 'Reading the Table', subtitle: 'Track hands, play defense', palette: 'crimson', advanced: true, lessons: [
    lesson('am-adv-reading', 'Reading the table', '2p', [
      info('Exposures reveal lines', 'Every group someone shows narrows down which card line they\'re playing. Match their groups against the card.'),
      choice('What are they building?', { context: 'Kai has shown 2222 Bam and 4444 Dot.' }, L('2468', '13579', 'Winds & Dragons'), 0, 'Even numbers in two suits: almost certainly 2468.'),
      choice('What are they building?', { context: 'Mei has shown NNN and a pung of Flowers.' }, L('369', 'Winds & Dragons', 'Consecutive run'), 1, 'Winds and Flowers point to a Winds & Dragons line.'),
      info('Dead lines', "If every copy of a tile you need is visible (discarded or shown), that line can't be finished. Switch early."),
      choice('Keep going?', { context: "Your line needs a pair of 9 Dots. Three 9 Dots are in the discards and another is in Rin's exposure." }, L('Keep going', 'Switch lines'), 1,
        'All four 9 Dots are gone. That line is dead for you.'),
      info('Count the wall', 'Fewer than about 20 tiles left? Others are probably close. Start checking every discard against their exposures.'),
      matchCard(),
    ]),
    lesson('am-adv-defense', 'Defense & denial', '2z', [
      info('What a deal-in costs', 'If your discard gives someone Mah Jongg, you pay double their hand. Holding a dangerous tile only costs you a little speed.'),
      info('Safest discards', undefined, { bullets: ['Tiles already thrown several times', 'Tiles no shown group or likely line can use', 'Late game: anything else is a risk'] }),
      choice('Safest discard?', { context: 'Rin has shown 3333 Crak and 6666 Crak.' }, O('9m', '2s', '9s'), 1, 'Rin looks like 369 in Craks. A 2 Bam fits neither.'),
      choice('Hold or throw?', { context: "Late game. You're 3 away. You drew a tile that would complete Kai's shown kong line." }, L('Throw it', 'Hold it and discard something else'), 1,
        "You're far from winning. Don't hand Kai the game."),
      choice('Hold or throw?', { context: "You're 1 away and the wall is still big. The tile you'd discard is only slightly risky." }, L('Throw it', 'Hold it'), 0,
        'One away with time left: keep pushing. Defense is for when you\'re far behind.'),
      choice('Joker as defense?', { context: "Very late, everything you hold is dangerous, and you can't win this hand." }, L('Throw a Joker', 'Throw a risky tile'), 0,
        'A discarded Joker can never be claimed, so it\'s 100% safe. Use it when you can\'t win anyway.'),
    ]),
  ] },
];

export const unitsFor = v => v === 'american' ? AMERICAN_UNITS : RIICHI_UNITS;
export const lessonsFor = v => unitsFor(v).flatMap(u => u.lessons.map(l => ({ ...l, unit: u })));

export const TRAINERS = {
  charleston: lesson('trainer-charleston', 'Charleston trainer', '8z', [charlestonRandom('Pass 3 tiles', undefined, 'right')]),
  jokers: lesson('trainer-jokers', 'Joker trainer', '9z', [{ type: 'amGroup', title: 'Build the group' }]),
  discard: lesson('trainer-discard', 'Discard trainer', '4m', [discardRandom('Best discard?')]),
  waits: lesson('trainer-waits', 'Wait trainer', '6p', [wait('What wins?')]),
};

export const YAKU_GUIDE = [
  { group: '1 han', items: [
    { name: 'Riichi', han: '1', closed: true, desc: 'Declare when ready with a closed hand.' },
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

/* ============================================================
   data.js  数值与文案
   ============================================================ */
const LANES = [
  [[-16, 3.6], [-13.4, 3.7], [-10.6, 4.4], [-8.0, 2.6], [-5.6, .5], [-3.0, 2.2], [-1.4, 5.0], [1.8, 5.4], [4.2, 3.2], [3.6, .2], [5.4, -2.3], [8.4, -2.4], [9.2, -4.0], [9.2, -6.2]],
  [[-16, -4.6], [-13.4, -4.6], [-10.8, -3.6], [-8.2, -5.0], [-5.2, -5.4], [-2.8, -3.4], [-.4, -2.2], [1.8, -1.6], [3.7, -1.0], [5.4, -2.3], [8.4, -2.4], [9.2, -4.0], [9.2, -6.2]],
  [[16, 5.0], [13.4, 5.0], [10.8, 4.2], [9.6, 1.8], [11.4, -.4], [10.6, -2.0], [9.4, -3.4], [9.2, -6.2]],
];
const BLOCKS = [[-11.2, -.7, .95], [7.05, .95, 1.15], [4.35, -6.6, .7], [13.5, -5.6, .7], [13.1, -3.4, .6], [-13.2, .1, .6], [-6.3, -7.6, .7], [2.3, -7.7, 1], [-11.9, -7.6, 1.1], [-2.2, -7.9, .6]];

/* 两张图。home=祟要去的门口，light=屋里透出的光，stones=石灯，kick=扫中时往回滑的力道 */
const MAPS = [
  { id: 'yard', n: 'Courtyard House', d: 'The Sui wind along stone paths toward the main hall', lanes: LANES, blocks: BLOCKS, stones: [[-2.2, -.2], [-10.9, 7.0], [11.9, 7.0]], home: [9.2, -4.6], light: [9.2, 1.2, -5.4], gates: [[-12.6, 3.6], [-12.6, -4.6], [12.6, 5]], mat: 0, kick: 0, v: 1, hp: 1,
    keep: (x, z) => x > 4.4 && z < -5.3 ? 'Keep the door clear' : '', demo: [['tiger', 1.3, 1.6, 2], ['bamboo', 6.6, 4.6, 1], ['guard', -.6, -5.6, 2], ['rooster', 11.6, 1.9, 1], ['peach', 5.9, -5.0, 0], ['carp', -4.4, -2.5, 1]], orbit: [3.2, -.2, 5.6, 4.2] },
  { id: 'lake', n: 'Lake Pavilion', d: 'Slippery ice: Sui slide back when swept', stones: [[0, 4.1], [-4.7, -2.3], [12.3, 6.4]], home: [0, 1.2], light: [0, 1.3, -.4], gates: [[-12.6, 2.6], [12.6, -4.4], [12.6, 3.2]], mat: 1, kick: 1, v: 1.12, hp: 1.2,
    lanes: [
      [[-16, 2.4], [-13.2, 2.9], [-10.4, 4.7], [-6.2, 6.1], [-1.6, 6.5], [3.2, 6.0], [6.2, 4.4], [5.4, 2.6], [2.8, 2.5], [.6, 2.5], [0, .8]],
      [[16, -4.4], [13.2, -4.6], [10.0, -5.8], [5.4, -6.5], [.4, -5.9], [-4.4, -5.6], [-7.8, -3.4], [-7.9, -.2], [-5.4, 1.9], [-2.4, 2.4], [-.6, 2.4], [0, .8]],
      [[16, 3.2], [13.2, 2.8], [10.7, .8], [9.4, -2.0], [6.4, -3.4], [3.5, -2.9], [3.2, -.6], [3.0, 1.6], [1.3, 2.5], [0, .8]],
    ],
    blocks: [[-11.4, -.6, 1.7], [10.4, -7.6, 1.6], [-10.6, 7.6, 1.0], [13.4, -1.2, .9]],
    keep: (x, z) => Math.hypot(x, z + .6) < 2.35 ? 'Keep the pavilion clear' : '', demo: [['tiger', -2.6, 4.1, 2], ['bamboo', 6.2, .2, 1], ['guard', -4.9, -.2, 2], ['rooster', 2.4, -4.6, 1], ['peach', 8.6, 5.8, 0], ['horse', 2.6, 4.2, 1]], orbit: [1.6, .8, 5.6, 4.4] },
];
const TOWERS = {
  bamboo: { name: 'Bamboo', cost: 45, col: '#5fdc9d', dps: 6, sweep: 20, slow: .35, desc: 'The tallest cut, with the longest shadow. Sui inside it move 35% slower, and lantern sweeps hit extra hard.',
    up: [{ n: 'Mottled Bamboo', d: 'Slow rises to 60%; Sui that enter are snared for 0.9 s' }, { n: 'Bamboo Blade', d: 'Lantern sweep damage ×2.6' }] },
  tiger: { name: 'Tiger', cost: 70, col: '#ffa62e', dps: 17, sweep: 16, desc: 'A broad, heavy shadow that keeps mauling every Sui inside it. Your main damage dealer.',
    up: [{ n: 'White-Browed Tiger', d: 'Instantly mauls Sui below 20% health (not bosses)' }, { n: 'Mountain Roar', d: 'Roars every 5 s: heavy damage and a 0.7 s stun in its shadow' }] },
  carp: { name: 'Carp', cost: 60, col: '#58d8f0', dps: 6, sweep: 11, desc: '“Abundance every year.” Sui banished in its shadow drop 50% more coins, plus a bonus after each wave.',
    up: [{ n: 'Treasure Bowl', d: 'Coin bonus and wave bonus both doubled' }, { n: 'Dragon Gate', d: 'The carp becomes a dragon: shadow 40% larger, damage ×6' }] },
  peach: { name: 'Peach', cost: 65, col: '#ff8fb0', dps: 6, sweep: 11, mark: .28, desc: 'Peach wood wards off evil. Sui in its shadow take 28% more damage from everything, lasting 2.5 s after they leave.',
    up: [{ n: 'Peach Charm', d: 'Damage bonus rises to 55%' }, { n: 'Blossom Miasma', d: 'Sui keep taking poison damage for 4 s after leaving' }] },
  rooster: { name: 'Rooster', cost: 90, col: '#ffd24d', dps: 8, sweep: 13, cd: 7, fear: 1.6, desc: 'Crows every 7 s, scaring the Sui in its shadow into turning back.',
    up: [{ n: 'Golden Crow', d: 'Longer fear; fleeing Sui take 50% more damage' }, { n: 'Dawn Herald', d: 'Crows every 4.5 s, and each crow charges Lights Out' }] },
  cracker: { name: 'Firecracker', cost: 95, col: '#ff7a45', dps: 0, sweep: 6, cd: 2.8, blast: 44, r: 1.5, desc: 'The fuse lights as soon as a Sui steps into its shadow, blasting the front-most Sui every 2.8 s.',
    up: [{ n: 'Double Kicker', d: 'Every blast goes off twice' }, { n: 'Red Carpet', d: 'Much bigger blasts; red paper scraps burn for 3 s' }] },
  horse: { name: 'Horse Lamp', cost: 110, col: '#ffe08a', dps: 6, sweep: 9, light: 4.6, ls: .5, max: 4, desc: 'A glowing zoetrope lantern. Every paper-cut within 4.5 steps casts an extra shadow from its light. Up to 4 per yard.',
    up: [{ n: 'Galloping Light', d: '40% more light range; borrowed shadows 50% darker' }, { n: 'Spellbound Crowd', d: 'Sui in its light stop to stare: 30% slower, take 25% more damage' }] },
  guard: { name: 'Door God', cost: 160, col: '#b79bff', dps: 16, sweep: 30, hold: 3, holdT: 1.8, desc: 'Its shadow blocks the road, pinning 3 Sui in place for 1.8 s. Tall, with high damage.',
    up: [{ n: 'Qin Qiong', d: 'Pins 6 Sui at a time for 2.8 s' }, { n: 'Yuchi Gong', d: 'Lantern sweeps deal ×2.6 and stun for 0.5 s' }] },
};
const TORDER = ['bamboo', 'tiger', 'carp', 'peach', 'rooster', 'cracker', 'horse', 'guard'];
const LV = { dmg: [1, 1.75, 2.9, 3.5], size: [1, 1.09, 1.18, 1.24], cost: [1, .9, 1.5, 2.3] };

/* 叠影：两种影子盖在同一只祟身上 */
const COMBOS = [
  { id: 'wind', a: 'bamboo', b: 'tiger', name: 'Tiger Wind', line: 'Clouds follow the dragon, wind follows the tiger', zh: '云从龙，风从虎', src: 'I Ching', fx: 'Tiger damage ×1.6' },
  { id: 'peachy', a: 'peach', b: 'cracker', name: 'New Charms', line: 'Every home swaps old peach charms for new', zh: '总把新桃换旧符', src: 'Wang Anshi, New Year\'s Day', fx: 'Firecracker damage ×1.7' },
  { id: 'crack', a: 'bamboo', b: 'cracker', name: 'Crackling Year', line: 'Amid firecrackers, the old year is gone', zh: '爆竹声中一岁除', src: 'Wang Anshi, New Year\'s Day', fx: 'Firecracker fuse 40% faster' },
  { id: 'spring', a: 'carp', b: 'peach', name: 'Blossom Stream', line: 'Peach petals on the stream, the fish grow fat', zh: '桃花流水鳜鱼肥', src: 'Zhang Zhihe, Fisherman\'s Song', fx: 'Carp coin bonus ×2' },
  { id: 'dawn', a: 'rooster', b: 'guard', name: 'Cock\'s Crow', line: 'One crow of the rooster, and the world turns white', zh: '雄鸡一声天下白', src: 'Li He, A Toast', fx: 'Fear and pin time ×1.5' },
  { id: 'gate', a: 'tiger', b: 'guard', name: 'Crouching Tiger', line: 'The dragon coils on the mountain, the tiger crouches at the wall', zh: '钟山龙盘，石城虎踞', src: 'Zhuge Liang, in Taiping Yulan', fx: 'Door God damage ×1.6' },
  { id: 'lantern', a: 'carp', b: 'horse', name: 'Dancing Fish-Dragons', line: 'All night the fish and dragon lanterns dance', zh: '一夜鱼龙舞', src: 'Xin Qiji, Lantern Festival', fx: 'Carp damage ×4' },
  { id: 'jichu', a: 'rooster', b: 'tiger', name: 'Rise at Cockcrow', line: 'At midnight he heard the rooster and rose', zh: '中夜闻荒鸡鸣', src: 'Book of Jin, Zu Ti', fx: 'Tiger deals ×2 to fleeing Sui' },
];

const FOES = {
  imp: { name: 'Imp', hp: 34, v: 1.22, coin: 4, leak: 1, s: 1.08, h: 1.15, desc: 'Black body, white hands. It creeps in to touch sleeping children\'s foreheads.' },
  dash: { name: 'Dasher', hp: 26, v: 2.25, coin: 5, leak: 1, s: 1.0, h: 1.2, desc: 'Very fast. Slow it down with Bamboo shadows.' },
  brute: { name: 'Brute', hp: 150, v: .78, coin: 12, leak: 2, s: 1.45, h: 1.35, dot: .55, swp: 1.35, desc: 'Thick-skinned: takes only about half damage from steady shadows. Lantern sweeps hurt it more.' },
  glow: { name: 'Ghost-Lamp', hp: 82, v: .98, coin: 12, leak: 1, s: 1.2, h: 1.2, lamp: 2.5, desc: 'Carries a ghost fire that fades nearby shadows. Raise your lantern and move close to overpower it with dark shadows.' },
  para: { name: 'Parasol', hp: 74, v: 1.05, coin: 11, leak: 1, s: 1.12, h: 1.95, umb: true, desc: 'Its paper umbrella blocks shadows from above. Lower the lantern so shadows slant in under it.' },
  moth: { name: 'Lamp Moth', hp: 16, v: 3.0, coin: 3, leak: 0, s: .95, h: .4, fly: true, desc: 'Flies straight at your lantern and eats the flame. Swing the lantern fast to shake them off.' },
  tri: { name: 'Stack', hp: 120, v: .92, coin: 8, leak: 3, s: 1.1, h: 1.75, split: 3, desc: 'Three Imps standing on each other. Break it and three Imps scatter out.' },
  thief: { name: 'Ingot Thief', hp: 210, v: 1.75, coin: 10, leak: 0, s: 1.05, h: 1.3, bag: true, desc: 'Runs off with the New Year goods but never hurts the child. Every hit spills coins; banish it and it drops them all.' },
  mare: { name: 'Nightmare', hp: 1900, v: .56, coin: 120, leak: 8, s: 2.0, h: 1.8, boss: true, desc: 'Boss of Watch III. It reaches out to grab your lantern.' },
  nian: { name: 'Nian', hp: 9000, v: .52, coin: 0, leak: 99, s: 1.75, h: 2.2, boss: true, desc: 'Boss of Watch V. Its roar whips up wind and weakens your flame. Afraid of firecrackers.' },
};

/* 每更三波。组：[祟, 数量, 间隔秒, 路(0/1/2), 延迟秒] */
const WAVES = [
  [['imp', 8, 1.5, 0, 0]],
  [['imp', 9, 1.1, 0, 0], ['dash', 4, 1.2, 0, 9]],
  [['imp', 10, .9, 0, 0], ['brute', 2, 5, 0, 5], ['dash', 4, .9, 0, 15]],
  [['imp', 8, 1.1, 1, 0], ['imp', 8, 1.1, 0, 3], ['moth', 5, .7, 1, 8]],
  [['para', 4, 2.2, 1, 0], ['dash', 7, .9, 0, 5], ['imp', 8, .9, 1, 12]],
  [['glow', 2, 5, 0, 1], ['imp', 13, .85, 0, 0], ['brute', 3, 3, 1, 4], ['moth', 6, .5, 1, 14]],
  [['tri', 4, 2.8, 1, 0], ['dash', 9, .65, 0, 6], ['para', 5, 1.5, 0, 14]],
  [['glow', 4, 3, 1, 0], ['para', 6, 1.4, 1, 2], ['brute', 5, 2.4, 0, 3], ['moth', 8, .5, 0, 15]],
  [['mare', 1, 1, 0, 2], ['imp', 16, 1.2, 1, 0], ['glow', 3, 5, 0, 8]],
  [['imp', 10, .8, 2, 0], ['tri', 5, 2, 0, 2], ['dash', 12, .55, 1, 10]],
  [['brute', 5, 2, 2, 0], ['para', 9, 1, 0, 2], ['glow', 4, 2.5, 1, 5], ['moth', 10, .4, 2, 14]],
  [['tri', 8, 1.6, 1, 0], ['brute', 6, 2, 0, 3], ['dash', 14, .5, 2, 12], ['glow', 4, 2, 1, 6]],
  [['para', 10, .9, 2, 0], ['tri', 7, 1.6, 0, 1], ['brute', 7, 1.6, 1, 4], ['moth', 12, .4, 0, 14]],
  [['glow', 8, 1.6, 0, 0], ['brute', 9, 1.6, 1, 1], ['dash', 16, .45, 2, 8], ['tri', 6, 1.5, 0, 14], ['para', 8, 1, 1, 16]],
  [['nian', 1, 1, 0, 4], ['imp', 24, 1.1, 1, 0], ['para', 8, 2, 2, 8], ['glow', 5, 4, 0, 10], ['moth', 12, 1, 1, 22]],
];
const GENG = ['Watch I', 'Watch II', 'Watch III', 'Watch IV', 'Watch V'];

/* 每更结束，三选一的年礼 */
const GIFTS = [
  { id: 'moon', n: 'Three with My Shadow', d: 'The moon casts shadows too: every paper-cut gains a fixed moon shadow at 45% power', rare: 1 },
  { id: 'oil', n: 'More Oil', d: 'Fast swinging burns half as much flame' },
  { id: 'floor', n: 'Trim the Wick', d: 'Long shadows stay dark: minimum darkness rises from 35% to 60%' },
  { id: 'tall', n: 'Three Feet of Red', d: 'All paper-cuts 12% taller, with longer, wider shadows' },
  { id: 'sweep', n: 'Sleeve Wind', d: 'Lantern sweep damage +60%' },
  { id: 'still', n: 'Quiet Night Thoughts', d: 'After the lantern is still for 1.2 s, steady damage +45%' },
  { id: 'stack', n: 'Layer on Layer', d: 'Each extra shadow layer adds 35% damage instead of 20%' },
  { id: 'under', n: 'Dark Under the Lamp', d: 'Sui within 3 steps under the lantern take damage every second, growing each Watch' },
  { id: 'rich', n: 'Lucky Money', d: 'Gain 45 coins at the start of each wave' },
  { id: 'thrift', n: 'Nimble Hands', d: 'Upgrades and Awakenings cost 22% less' },
  { id: 'night', n: 'Endless Night', d: 'Lights Out lasts 1.6 s longer' },
  { id: 'drum', n: 'Watch Drum', d: 'Lights Out charges 50% faster' },
  { id: 'heal', n: 'Calming Incense', d: 'The child sleeps deeper: restore 6 Sleep', repeat: 1 },
  { id: 'pack', n: 'Red Envelope', d: 'Gain another envelope: next time a Sui reaches the door, golden light pushes every Sui back', repeat: 1 },
  { id: 'stone', n: 'Fuel the Stones', d: 'Stone lanterns burn 80% longer and cool down twice as fast' },
  { id: 'chain', n: 'In One Breath', d: 'Each extra hit in a sweep chain adds 14% damage instead of 8%' },
  { id: 'fire', n: 'Fire Trees, Silver Flowers', d: 'Every later wave sets off three extra fireworks' },
  { id: 'cold', n: 'Auspicious Snow', d: 'All Sui move 12% slower' },
];
/* 夜事：每波开打前定好，写在左上角 */
const EVENTS = {
  fire: { n: 'Fireworks', d: 'Each firework burst makes every paper-cut cast another shadow' },
  wind: { n: 'North Wind', d: 'The wind pushes your lantern, but sweeps deal 40% more' },
  snow: { n: 'Heavy Snow', d: 'Sui move 18% slower, and your flame recovers slowly' },
  fog: { n: 'Thick Fog', d: 'Sui far from the lantern are hard to see, but drop 30% more coins' },
  gold: { n: 'Ingot Thieves', d: 'A Sui carrying gold ingots sneaks in. Don\'t let it escape' },
};
/* 连扫的叫法 */
const CHAIN = [[5, 'Clean Cut'], [9, 'Flowing Clouds'], [14, 'Whirlwind'], [22, 'Sweep the Army'], [34, 'Shadows Shake the Land']];
const DIFF = {
  easy: { n: 'Quiet Night', hp: .75, coin: 1.15, life: 25, d: 'Weaker Sui. Best for your first night' },
  norm: { n: 'Vigil', hp: 1.22, coin: 1, life: 20, d: 'Standard difficulty' },
  hard: { n: 'Long Night', hp: 1.6, coin: .95, life: 12, d: 'Fiercer Sui, lighter sleep' },
};
const HP_SCALE = w => 1 + .06 * w + .006 * w * w + .0042 * w * w * w;      // w 从 0 起

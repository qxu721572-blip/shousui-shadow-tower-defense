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
  { id: 'yard', n: both('四合院', 'Courtyard House'), d: both('祟绕着石径，直奔正房', 'The Sui wind along stone paths toward the main hall'), lanes: LANES, blocks: BLOCKS, stones: [[-2.2, -.2], [-10.9, 7.0], [11.9, 7.0]], home: [9.2, -4.6], light: [9.2, 1.2, -5.4], gates: [[-12.6, 3.6], [-12.6, -4.6], [12.6, 5]], mat: 0, kick: 0, v: 1, hp: 1,
    keep: (x, z) => x > 4.4 && z < -5.3 ? both('别挡着房门', 'Keep the door clear') : '', demo: [['tiger', 1.3, 1.6, 2], ['bamboo', 6.6, 4.6, 1], ['guard', -.6, -5.6, 2], ['rooster', 11.6, 1.9, 1], ['peach', 5.9, -5.0, 0], ['carp', -4.4, -2.5, 1]], orbit: [3.2, -.2, 5.6, 4.2] },
  { id: 'lake', n: both('湖心亭', 'Lake Pavilion'), d: both('冰面滑，扫中的祟会往回滑', 'Slippery ice: Sui slide back when swept'), stones: [[0, 4.1], [-4.7, -2.3], [12.3, 6.4]], home: [0, 1.2], light: [0, 1.3, -.4], gates: [[-12.6, 2.6], [12.6, -4.4], [12.6, 3.2]], mat: 1, kick: 1, v: 1.12, hp: 1.2,
    lanes: [
      [[-16, 2.4], [-13.2, 2.9], [-10.4, 4.7], [-6.2, 6.1], [-1.6, 6.5], [3.2, 6.0], [6.2, 4.4], [5.4, 2.6], [2.8, 2.5], [.6, 2.5], [0, .8]],
      [[16, -4.4], [13.2, -4.6], [10.0, -5.8], [5.4, -6.5], [.4, -5.9], [-4.4, -5.6], [-7.8, -3.4], [-7.9, -.2], [-5.4, 1.9], [-2.4, 2.4], [-.6, 2.4], [0, .8]],
      [[16, 3.2], [13.2, 2.8], [10.7, .8], [9.4, -2.0], [6.4, -3.4], [3.5, -2.9], [3.2, -.6], [3.0, 1.6], [1.3, 2.5], [0, .8]],
    ],
    blocks: [[-11.4, -.6, 1.7], [10.4, -7.6, 1.6], [-10.6, 7.6, 1.0], [13.4, -1.2, .9]],
    keep: (x, z) => Math.hypot(x, z + .6) < 2.35 ? both('别挡着亭子', 'Keep the pavilion clear') : '', demo: [['tiger', -2.6, 4.1, 2], ['bamboo', 6.2, .2, 1], ['guard', -4.9, -.2, 2], ['rooster', 2.4, -4.6, 1], ['peach', 8.6, 5.8, 0], ['horse', 2.6, 4.2, 1]], orbit: [1.6, .8, 5.6, 4.4] },
  /* river=河心，rw=半宽，bridges=[x, z, 桥的走向 dx, dz, 半长, 半宽] */
  { id: 'river', n: both('灯河渡口', 'Lantern River'), d: both('河灯替您扫影，桥上扫中会落水', 'Drifting lanterns sweep for you; swept Sui fall off bridges'), stones: [[-9.4, 2.3], [5.6, -1.4], [12.7, 3.0]], home: [9.2, -4.5], light: [9.2, 1.2, -5.2], gates: [[-12.6, 5.2], [-12.6, -4.4], [12.6, 5.4]], mat: 0, kick: 0, v: 1.06, hp: 1.22, hg: .028,
    river: [[-10.4, -11], [-8.0, -7.0], [-5.0, -4.2], [-2.0, -1.7], [.4, 1.2], [2.8, 3.9], [5.4, 6.2], [7.6, 8.4], [9.4, 11]], rw: 1.45, bridges: [[-3.3, -2.8, .643, -.766, 1.75, 1.05], [1.65, 2.62, .745, -.667, 1.75, 1.05]],
    lanes: [
      [[-16, 5.2], [-13.4, 5.2], [-10.6, 5.6], [-8.0, 4.2], [-6.4, 1.8], [-4.2, 1.9], [-2.6, 4.2], [-.9, 4.9], [.35, 3.78], [1.65, 2.62], [2.95, 1.46], [4.6, .5], [6.6, 1.3], [8.4, 1.2], [9.5, -.6], [9.2, -2.8], [9.2, -5.6]],
      [[-16, -4.4], [-13.4, -4.4], [-11.4, -3.2], [-9.6, -1.4], [-7.0, -.6], [-5.2, -.9], [-4.4, -1.49], [-3.3, -2.8], [-2.2, -4.11], [-.6, -5.6], [1.8, -5.7], [3.8, -4.4], [6.0, -3.6], [8.2, -3.4], [9.2, -4.4], [9.2, -5.6]],
      [[16, 5.4], [13.4, 5.4], [11.4, 4.6], [10.6, 2.8], [12.0, 1.0], [12.2, -1.0], [10.6, -2.0], [9.4, -3.0], [9.2, -5.6]],
    ],
    blocks: [[-7.0, -8.0, .7], [-12.6, 1.0, .7], [3.9, 8.6, .7], [12.9, -2.8, .6], [1.4, -8.3, .7], [6.6, 5.0, 1.2], [8.1, 3.5, .8]],
    keep: (x, z) => x > 5.7 && x < 12.7 && z < -5.1 ? say('别挡着房门', 'Keep the door clear') : River.near(x, z)[0] < 1.95 ? say('这里是河', 'That is the river') : '', demo: [['tiger', -1.3, 2.0, 2], ['bamboo', 4.6, 3.4, 1], ['guard', -6.2, -2.6, 2], ['rooster', -.5, -3.4, 1], ['peach', 7.6, -1.2, 0], ['carp', -4.4, 6.2, 1]], orbit: [2.0, .4, 5.8, 4.2] },
];
const TOWERS = {
  bamboo: { name: both('竹影', 'Bamboo'), cost: 45, col: '#5fdc9d', dps: 6, sweep: 20, slow: .35, desc: both('身量最高，影子最长。影中的祟走得慢三成半，甩灯横扫尤其疼。', 'The tallest cut, with the longest shadow. Sui inside it move 35% slower, and lantern sweeps hit extra hard.'),
    up: [{ n: both('湘妃竹', 'Mottled Bamboo'), d: both('减速提到六成，祟刚入影时被缠住 0.9 秒', 'Slow rises to 60%; Sui that enter are snared for 0.9 s') }, { n: both('竹篾刃', 'Bamboo Blade'), d: both('甩灯横扫的伤害变为 2.6 倍', 'Lantern sweep damage ×2.6') }] },
  tiger: { name: both('虎影', 'Tiger'), cost: 70, col: '#ffa62e', dps: 17, sweep: 16, desc: both('影子宽厚，持续撕咬影中每一只祟，是伤害主力。', 'A broad, heavy shadow that keeps mauling every Sui inside it. Your main damage dealer.'),
    up: [{ n: both('白额虎', 'White-Browed Tiger'), d: both('影中血量低于两成的祟直接咬散（首领除外）', 'Instantly mauls Sui below 20% health (not bosses)') }, { n: both('啸山林', 'Mountain Roar'), d: both('每 5 秒一声虎啸，影中的祟受重创并愣住 0.7 秒', 'Roars every 5 s: heavy damage and a 0.7 s stun in its shadow') }] },
  carp: { name: both('鱼影', 'Carp'), cost: 60, col: '#58d8f0', dps: 6, sweep: 11, desc: both('年年有余。在鱼影里散去的祟多掉一半铜钱，每波结束另有分红。', '“Abundance every year.” Sui banished in its shadow drop 50% more coins, plus a bonus after each wave.'),
    up: [{ n: both('聚宝盆', 'Treasure Bowl'), d: both('掉钱加成与分红都翻倍', 'Coin bonus and wave bonus both doubled') }, { n: both('跃龙门', 'Dragon Gate'), d: both('鲤鱼化龙：影子大四成，伤害变为 6 倍', 'The carp becomes a dragon: shadow 40% larger, damage ×6') }] },
  peach: { name: both('桃影', 'Peach'), cost: 65, col: '#ff8fb0', dps: 6, sweep: 11, mark: .28, desc: both('桃木辟邪。影中的祟受到的一切伤害加两成八，离开后还留 2.5 秒。', 'Peach wood wards off evil. Sui in its shadow take 28% more damage from everything, lasting 2.5 s after they leave.'),
    up: [{ n: both('桃符', 'Peach Charm'), d: both('伤害加成提到五成五', 'Damage bonus rises to 55%') }, { n: both('桃花瘴', 'Blossom Miasma'), d: both('离开影子后继续中毒 4 秒', 'Sui keep taking poison damage for 4 s after leaving') }] },
  rooster: { name: both('鸡影', 'Rooster'), cost: 90, col: '#ffd24d', dps: 8, sweep: 13, cd: 7, fear: 1.6, desc: both('每 7 秒一声鸡鸣，把影中的祟吓得掉头往回跑。', 'Crows every 7 s, scaring the Sui in its shadow into turning back.'),
    up: [{ n: both('金鸡唱', 'Golden Crow'), d: both('惊吓更久，逃跑中的祟多受五成伤害', 'Longer fear; fleeing Sui take 50% more damage') }, { n: both('报五更', 'Dawn Herald'), d: both('鸡鸣间隔缩到 4.5 秒，每声还替灭灯蓄势', 'Crows every 4.5 s, and each crow charges Lights Out') }] },
  cracker: { name: both('爆竹', 'Firecracker'), cost: 95, col: '#ff7a45', dps: 0, sweep: 6, cd: 2.8, blast: 44, r: 1.5, desc: both('影中一有祟就引信点燃，每 2.8 秒在最靠前的祟脚下炸开一片。', 'The fuse lights as soon as a Sui steps into its shadow, blasting the front-most Sui every 2.8 s.'),
    up: [{ n: both('二踢脚', 'Double Kicker'), d: both('每次连炸两响', 'Every blast goes off twice') }, { n: both('满地红', 'Red Carpet'), d: both('爆炸范围大半，红纸屑继续灼烧 3 秒', 'Much bigger blasts; red paper scraps burn for 3 s') }] },
  horse: { name: both('马灯', 'Horse Lamp'), cost: 110, col: '#ffe08a', dps: 6, sweep: 9, light: 4.6, ls: .5, max: 4, desc: both('自己会发光的走马灯。四步半以内的剪纸，都借它的光再投一道影子。满院最多四盏。', 'A glowing zoetrope lantern. Every paper-cut within 4.5 steps casts an extra shadow from its light. Up to 4 per yard.'),
    up: [{ n: both('跑马千里', 'Galloping Light'), d: both('照得更远四成，借光的影子浓一半', '40% more light range; borrowed shadows 50% darker') }, { n: both('万人空巷', 'Spellbound Crowd'), d: both('祟走进光圈就看呆：慢三成，受伤多两成五', 'Sui in its light stop to stare: 30% slower, take 25% more damage') }] },
  guard: { name: both('门神', 'Door God'), cost: 160, col: '#b79bff', dps: 16, sweep: 30, hold: 3, holdT: 1.8, desc: both('影子能拦路：同时把 3 只祟定在原地 1.8 秒。身形高大，伤害也高。', 'Its shadow blocks the road, pinning 3 Sui in place for 1.8 s. Tall, with high damage.'),
    up: [{ n: both('秦琼', 'Qin Qiong'), d: both('一次拦 6 只，每次 2.8 秒', 'Pins 6 Sui at a time for 2.8 s') }, { n: both('尉迟恭', 'Yuchi Gong'), d: both('甩灯横扫伤害 2.6 倍，并打愣 0.5 秒', 'Lantern sweeps deal ×2.6 and stun for 0.5 s') }] },
};
const TORDER = ['bamboo', 'tiger', 'carp', 'peach', 'rooster', 'cracker', 'horse', 'guard'];
const LV = { dmg: [1, 1.75, 2.9, 3.5], size: [1, 1.09, 1.18, 1.24], cost: [1, .9, 1.5, 2.3] };

/* 叠影：两种影子盖在同一只祟身上 */
const COMBOS = [
  { id: 'wind', a: 'bamboo', b: 'tiger', name: both('虎啸风生', 'Tiger Wind'), line: both('云从龙，风从虎', 'Clouds follow the dragon, wind follows the tiger'), src: both('《易·乾·文言》', 'I Ching'), fx: both('虎影持续伤害 ×1.6', 'Tiger damage ×1.6'), zh: '云从龙，风从虎' },
  { id: 'peachy', a: 'peach', b: 'cracker', name: both('新桃旧符', 'New Charms'), line: both('总把新桃换旧符', 'Every home swaps old peach charms for new'), src: both('王安石《元日》', 'Wang Anshi, New Year\'s Day'), fx: both('爆竹伤害 ×1.7', 'Firecracker damage ×1.7'), zh: '总把新桃换旧符' },
  { id: 'crack', a: 'bamboo', b: 'cracker', name: both('爆竹声中', 'Crackling Year'), line: both('爆竹声中一岁除', 'Amid firecrackers, the old year is gone'), src: both('王安石《元日》', 'Wang Anshi, New Year\'s Day'), fx: both('爆竹引信快四成', 'Firecracker fuse 40% faster'), zh: '爆竹声中一岁除' },
  { id: 'spring', a: 'carp', b: 'peach', name: both('桃花流水', 'Blossom Stream'), line: both('桃花流水鳜鱼肥', 'Peach petals on the stream, the fish grow fat'), src: both('张志和《渔歌子》', 'Zhang Zhihe, Fisherman\'s Song'), fx: both('鱼影的铜钱加成 ×2', 'Carp coin bonus ×2'), zh: '桃花流水鳜鱼肥' },
  { id: 'dawn', a: 'rooster', b: 'guard', name: both('雄鸡一声', 'Cock\'s Crow'), line: both('雄鸡一声天下白', 'One crow of the rooster, and the world turns white'), src: both('李贺《致酒行》', 'Li He, A Toast'), fx: both('惊吓与拦路时间 ×1.5', 'Fear and pin time ×1.5'), zh: '雄鸡一声天下白' },
  { id: 'gate', a: 'tiger', b: 'guard', name: both('虎踞龙盘', 'Crouching Tiger'), line: both('钟山龙盘，石城虎踞', 'The dragon coils on the mountain, the tiger crouches at the wall'), src: both('诸葛亮语，见《太平御览》', 'Zhuge Liang, in Taiping Yulan'), fx: both('门神伤害 ×1.6', 'Door God damage ×1.6'), zh: '钟山龙盘，石城虎踞' },
  { id: 'lantern', a: 'carp', b: 'horse', name: both('一夜鱼龙舞', 'Dancing Fish-Dragons'), line: both('一夜鱼龙舞', 'All night the fish and dragon lanterns dance'), src: both('辛弃疾《青玉案·元夕》', 'Xin Qiji, Lantern Festival'), fx: both('鱼影伤害 ×4', 'Carp damage ×4'), zh: '一夜鱼龙舞' },
  { id: 'jichu', a: 'rooster', b: 'tiger', name: both('闻鸡起舞', 'Rise at Cockcrow'), line: both('中夜闻荒鸡鸣', 'At midnight he heard the rooster and rose'), src: both('《晋书·祖逖传》', 'Book of Jin, Zu Ti'), fx: both('虎影咬逃跑的祟，伤害 ×2', 'Tiger deals ×2 to fleeing Sui'), zh: '中夜闻荒鸡鸣' },
];

const FOES = {
  imp: { name: both('小祟', 'Imp'), hp: 34, v: 1.22, coin: 4, leak: 1, s: 1.08, h: 1.15, desc: both('黑身白手，专摸熟睡孩子的额头。', 'Black body, white hands. It creeps in to touch sleeping children\'s foreheads.') },
  dash: { name: both('疾祟', 'Dasher'), hp: 26, v: 2.25, coin: 5, leak: 1, s: 1.0, h: 1.2, desc: both('跑得飞快，靠竹影拖慢它。', 'Very fast. Slow it down with Bamboo shadows.') },
  brute: { name: both('墩祟', 'Brute'), hp: 150, v: .78, coin: 12, leak: 2, s: 1.45, h: 1.35, dot: .55, swp: 1.35, desc: both('皮厚，持续伤害只吃一半多。甩灯横扫对它更疼。', 'Thick-skinned: takes only about half damage from steady shadows. Lantern sweeps hurt it more.') },
  glow: { name: both('提灯祟', 'Ghost-Lamp'), hp: 82, v: .98, coin: 12, leak: 1, s: 1.2, h: 1.2, lamp: 2.5, desc: both('自带鬼火，会冲淡身边的影子。把灯抬高靠近，用浓影压过去。', 'Carries a ghost fire that fades nearby shadows. Raise your lantern and move close to overpower it with dark shadows.') },
  para: { name: both('伞祟', 'Parasol'), hp: 74, v: 1.05, coin: 11, leak: 1, s: 1.12, h: 1.95, umb: true, desc: both('撑着纸伞，头顶来的影子打不到。把灯压低，让影子斜着扫进伞下。', 'Its paper umbrella blocks shadows from above. Lower the lantern so shadows slant in under it.') },
  moth: { name: both('灯蛾', 'Lamp Moth'), hp: 16, v: 3.0, coin: 3, leak: 0, s: .95, h: .4, fly: true, desc: both('不走路，直扑您的灯，趴上去啃灯焰。快速甩灯就能把它们甩下来。', 'Flies straight at your lantern and eats the flame. Swing the lantern fast to shake them off.') },
  tri: { name: both('串祟', 'Stack'), hp: 120, v: .92, coin: 8, leak: 3, s: 1.1, h: 1.75, split: 3, desc: both('三只叠罗汉，打散了会变成三只小祟。', 'Three Imps standing on each other. Break it and three Imps scatter out.') },
  thief: { name: both('元宝祟', 'Ingot Thief'), hp: 210, v: 1.75, coin: 10, leak: 0, s: 1.05, h: 1.3, bag: true, desc: both('偷了年货往外跑，不伤孩子。每挨一下就漏几文钱，打散了全掉出来。', 'Runs off with the New Year goods but never hurts the child. Every hit spills coins; banish it and it drops them all.') },
  mare: { name: both('魇', 'Nightmare'), hp: 1900, v: .56, coin: 120, leak: 8, s: 2.0, h: 1.8, boss: true, desc: both('三更首领。会伸手拽您的灯。', 'Boss of Watch III. It reaches out to grab your lantern.') },
  nian: { name: both('年兽', 'Nian'), hp: 9000, v: .52, coin: 0, leak: 99, s: 1.75, h: 2.2, boss: true, desc: both('五更首领。一吼起风，灯焰骤弱。怕爆竹。', 'Boss of Watch V. Its roar whips up wind and weakens your flame. Afraid of firecrackers.') },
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
const GENG = [both('一更', 'Watch I'), both('二更', 'Watch II'), both('三更', 'Watch III'), both('四更', 'Watch IV'), both('五更', 'Watch V')];

/* 每更结束，三选一的年礼 */
const GIFTS = [
  { id: 'moon', n: both('对影成三人', 'Three with My Shadow'), d: both('月亮也来照影：每张剪纸多出一道月影，威力四成五，方向固定', 'The moon casts shadows too: every paper-cut gains a fixed moon shadow at 45% power'), rare: 1 },
  { id: 'oil', n: both('添灯油', 'More Oil'), d: both('快速甩灯时，灯焰消耗减半', 'Fast swinging burns half as much flame') },
  { id: 'floor', n: both('挑灯芯', 'Trim the Wick'), d: both('影子再长也不会太淡：浓度下限由三成五提到六成', 'Long shadows stay dark: minimum darkness rises from 35% to 60%') },
  { id: 'tall', n: both('红纸三尺', 'Three Feet of Red'), d: both('所有剪纸高大一成二，影子随之变长变宽', 'All paper-cuts 12% taller, with longer, wider shadows') },
  { id: 'sweep', n: both('袖底风', 'Sleeve Wind'), d: both('甩灯横扫的伤害增加六成', 'Lantern sweep damage +60%') },
  { id: 'still', n: both('静夜思', 'Quiet Night Thoughts'), d: both('灯静止 1.2 秒后，持续伤害增加四成五', 'After the lantern is still for 1.2 s, steady damage +45%') },
  { id: 'stack', n: both('重重叠叠', 'Layer on Layer'), d: both('每多叠一层影子，增伤由两成提到三成五', 'Each extra shadow layer adds 35% damage instead of 20%') },
  { id: 'under', n: both('灯下黑', 'Dark Under the Lamp'), d: both('灯的正下方三步之内，祟每秒受到伤害，随更数增长', 'Sui within 3 steps under the lantern take damage every second, growing each Watch') },
  { id: 'rich', n: both('压岁钱', 'Lucky Money'), d: both('每波开始时得 45 文', 'Gain 45 coins at the start of each wave') },
  { id: 'thrift', n: both('巧手', 'Nimble Hands'), d: both('升级与点睛便宜两成二', 'Upgrades and Awakenings cost 22% less') },
  { id: 'night', n: both('夜未央', 'Endless Night'), d: both('灭灯持续时间增加 1.6 秒', 'Lights Out lasts 1.6 s longer') },
  { id: 'drum', n: both('更鼓', 'Watch Drum'), d: both('灭灯蓄势快五成', 'Lights Out charges 50% faster') },
  { id: 'heal', n: both('安神香', 'Calming Incense'), d: both('孩子睡得更沉：安眠回复 6 点', 'The child sleeps deeper: restore 6 Sleep'), repeat: 1 },
  { id: 'pack', n: both('压祟包', 'Red Envelope'), d: both('再得一只红包：下次有祟闯门时，金光把全场的祟推回去', 'Gain another envelope: next time a Sui reaches the door, golden light pushes every Sui back'), repeat: 1 },
  { id: 'stone', n: both('添油加芯', 'Fuel the Stones'), d: both('石灯烧得久八成，凉得快一半', 'Stone lanterns burn 80% longer and cool down twice as fast') },
  { id: 'chain', n: both('一气呵成', 'In One Breath'), d: both('连扫每多中一下，增伤由八分提到一成四', 'Each extra hit in a sweep chain adds 14% damage instead of 8%') },
  { id: 'fire', n: both('火树银花', 'Fire Trees, Silver Flowers'), d: both('往后每一波都会额外放三朵烟花', 'Every later wave sets off three extra fireworks') },
  { id: 'cold', n: both('瑞雪', 'Auspicious Snow'), d: both('所有祟的脚步慢一成二', 'All Sui move 12% slower') },
];
/* 夜事：每波开打前定好，写在左上角 */
const EVENTS = {
  fire: { n: both('放烟花', 'Fireworks'), d: both('每朵烟花炸开时，满院剪纸再投一重影子', 'Each firework burst makes every paper-cut cast another shadow') },
  wind: { n: both('刮北风', 'North Wind'), d: both('灯会被吹着走；借着风势，甩灯横扫多疼四成', 'The wind pushes your lantern, but sweeps deal 40% more') },
  snow: { n: both('下大雪', 'Heavy Snow'), d: both('祟走得慢一成八，灯焰也回得慢', 'Sui move 18% slower, and your flame recovers slowly') },
  fog: { n: both('起大雾', 'Thick Fog'), d: both('离灯远的祟看不清，不过掉的铜钱多三成', 'Sui far from the lantern are hard to see, but drop 30% more coins') },
  gold: { n: both('元宝祟出没', 'Ingot Thieves'), d: both('背着元宝的祟会混进来，别让它溜了', 'A Sui carrying gold ingots sneaks in. Don\'t let it escape') },
};
/* 连扫的叫法 */
const CHAIN = [[5, both('干净利落', 'Clean Cut')], [9, both('行云流水', 'Flowing Clouds')], [14, both('风卷残云', 'Whirlwind')], [22, both('横扫千军', 'Sweep the Army')], [34, both('影动山河', 'Shadows Shake the Land')]];
const DIFF = {
  easy: { n: both('闲夜', 'Quiet Night'), hp: .75, coin: 1.15, life: 25, d: both('祟较弱，适合第一次掌灯', 'Weaker Sui. Best for your first night') },
  norm: { n: both('守夜', 'Vigil'), hp: 1.22, coin: 1, life: 20, d: both('标准难度', 'Standard difficulty') },
  hard: { n: both('长夜', 'Long Night'), hp: 1.6, coin: .95, life: 12, d: both('祟更凶，安眠更浅', 'Fiercer Sui, lighter sleep') },
};
const HP_SCALE = w => 1 + .06 * w + .006 * w * w + .0042 * w * w * w;      // w 从 0 起
[MAPS, TOWERS, COMBOS, FOES, GIFTS, EVENTS, CHAIN, DIFF, GENG].forEach(live);

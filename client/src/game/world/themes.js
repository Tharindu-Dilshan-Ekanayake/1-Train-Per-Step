/**
 * What each stage looks like: its ground, road and sky, and what stands along it (props.js).
 * `far` are the hills on the horizon, `big` what lines the road beyond the grass you can run
 * on, `small` what lies about on it. Each entry is `[prop, how many share the picking, colours]`.
 */
export const THEMES = [
  // Green Hills
  { ground: '#5fd22c', road: '#9a4a2a', sky: '#19b4f2', haze: '#b4f0f6', far: [['hill', 3], ['peak', 1]], big: [['tree', 4, { fruit: '#ff2f3f' }], ['tree', 2], ['house', 0.5], ['bunting', 1], ['signpost', 1]], small: [['flowers', 3], ['bush', 2], ['rock', 1, { color: '#3f62b8' }], ['grass', 3], ['fence', 1], ['cart', 0.6]] },
  // Sunflower Plains
  { ground: '#f2ae2a', road: '#a4522a', sky: '#38a8e8', haze: '#ffd9a0', far: [['peak', 2, { color: '#a08a9a' }], ['hill', 1]], big: [['tree', 2, { leaf: '#6fc02a', top: '#a8e03a' }], ['cart', 1, { load: '#ffd03a' }], ['windmill', 0.5], ['hay', 2]], small: [['sunflower', 5], ['wheat', 4], ['mossy', 1], ['hay', 1], ['fence', 1, { color: '#c8843e' }]] },
  // Pinewood Valley
  { ground: '#d8f4f6', road: '#8a5a2a', sky: '#2fb4e8', haze: '#d8f6ff', far: [['peak', 3, { color: '#8fb0d8' }]], big: [['pine', 6, { snow: '#ffffff' }], ['cabin', 0.7], ['lantern', 1.4]], small: [['rock', 2, { color: '#a8c4dc' }], ['bush', 1, { color: '#ffffff' }], ['grass', 1, { color: '#2f8a5a' }], ['crates', 0.6]] },
  // Wild West
  { ground: '#e08a3a', road: '#9a4a22', sky: '#38a4d8', haze: '#ffd0a0', far: [['mesa', 3]], big: [['cactus', 4], ['saloon', 0.8], ['cart', 1, { load: '#c8a06a' }], ['mesa', 0.5]], small: [['cactus', 2, { color: '#5abf4a' }], ['barrel', 2], ['rock', 2, { color: '#b8602f' }], ['crates', 1], ['signpost', 1], ['grass', 1, { color: '#c8a03a' }]] },
  // Windmill Village
  { ground: '#74e03a', road: '#8f5230', sky: '#24b8f6', haze: '#c4f4f0', far: [['hill', 3, { color: '#52c83a', top: '#a4f04a' }]], big: [['windmill', 1.4], ['house', 1.6, { roof: '#e2582a' }], ['house', 1, { roof: '#8a4dd8' }], ['tree', 3]], small: [['flowers', 3, { color: '#ff5f5f' }], ['fence', 2], ['stall', 0.4, { a: '#ffd21f' }], ['bush', 2], ['cart', 0.8]] },
  // Golden Desert
  { ground: '#f6c23a', road: '#a8662f', sky: '#3cb0e6', haze: '#ffe8b0', far: [['pyramid', 1.4], ['dune', 3]], big: [['palm', 4], ['pyramid', 0.5], ['dune', 1], ['pillar', 0.7]], small: [['rock', 2, { color: '#d89a3a' }], ['cactus', 1.4], ['barrel', 1], ['castle', 0.6], ['grass', 1, { color: '#a8b03a' }]] },
  // Oasis
  { ground: '#5ce0a0', road: '#8a5a34', sky: '#1fc0ee', haze: '#c0fbf0', far: [['mesa', 2, { color: '#e88a3a', top: '#5ed03a' }], ['fall', 1.4]], big: [['palm', 5], ['fall', 0.9], ['pool', 1.2]], small: [['rock', 2, { color: '#f09a4a' }], ['flowers', 2, { color: '#ff8a3a' }], ['bush', 2, { color: '#2fb87a' }], ['pool', 0.5]] },
  // Red Canyon
  { ground: '#d8602c', road: '#8a3f22', sky: '#4a9ad8', haze: '#ffb88a', far: [['mesa', 4, { color: '#b8401f', top: '#e0703a' }]], big: [['mesa', 1.6, { color: '#c24a24', top: '#f0884a' }], ['dead', 1.4, { color: '#6a3420' }], ['cactus', 1.4], ['totem', 0.7]], small: [['rock', 4, { color: '#a83c1c' }], ['grass', 1, { color: '#d8a03a' }], ['torch', 1], ['barrel', 0.8]] },
  // Candy Land
  { ground: '#ffa8d8', road: '#a86a3c', sky: '#6ad4ff', haze: '#ffe0f4', far: [['hill', 3, { color: '#ff8ac8', top: '#ffffff' }]], big: [['lollipop', 3], ['lollipop', 2, { color: '#38c8ff' }], ['cane', 2.4], ['cake', 1.2], ['tree', 1.4, { leaf: '#ff8ad0', top: '#ffc0e8', trunk: '#ffffff' }]], small: [['cane', 1.4], ['lollipop', 1, { color: '#ffb02e' }], ['flowers', 2, { color: '#8a6cff' }], ['rock', 1.4, { color: '#8a4d2c' }]] },
  // Coral Beach
  { ground: '#ffe09a', road: '#b8794a', sky: '#12b4f0', haze: '#c0f6ff', far: [['dune', 1], ['peak', 1.4, { color: '#4ab86a', top: '#8ee05a' }]], big: [['palm', 4], ['parasol', 2], ['pool', 1, { color: '#2fc8f6', rim: '#ffd07a' }], ['ship', 0.4]], small: [['coral', 2.4], ['coral', 1.4, { color: '#ffb02e' }], ['castle', 1.4], ['parasol', 1, { a: '#38c8ff' }], ['anchor', 0.7]] },
  // Mushroom Marsh
  { ground: '#4aa86a', road: '#6d4a34', sky: '#4fa8b8', haze: '#b8e4c4', far: [['hill', 3, { color: '#2f8a5a', top: '#5ac06a' }]], big: [['mushroom', 3], ['mushroom', 2, { color: '#8a5cff' }], ['mushroom', 1.4, { color: '#ff9a2e' }], ['dead', 1.2], ['pool', 1, { color: '#3fae8a', rim: '#5a4a34' }]], small: [['mushroom', 1.6, { color: '#38b8d8' }], ['grass', 3, { color: '#2a7a44' }], ['mossy', 1.6], ['lantern', 0.8]] },
  // Cherry Blossom
  { ground: '#8edc6a', road: '#9a6a5a', sky: '#6cc8f8', haze: '#ffe4f0', far: [['peak', 2, { color: '#a8a0d8' }], ['hill', 1, { color: '#ff9ac8', top: '#ffc8e0' }]], big: [['tree', 5, { leaf: '#ff8ac0', top: '#ffc0dc', trunk: '#6a3a34' }], ['torii', 1], ['house', 0.7, { roof: '#3a3f58', door: '#c22a24' }]], small: [['flowers', 3, { color: '#ff9ac8' }], ['lantern', 1.4, { light: '#ff8a4a' }], ['rock', 1.4, { color: '#8a94a8' }], ['bush', 1.6, { color: '#ff9ac8' }]] },
  // Frozen Peaks
  { ground: '#b0e4fa', road: '#5f7a9a', sky: '#2a8ae0', haze: '#d4f0ff', far: [['peak', 4, { color: '#5f9ae0' }]], big: [['spike', 3.4], ['pine', 2, { leaf: '#2a7a9a', snow: '#ffffff' }], ['peak', 0.2]], small: [['spike', 2, { color: '#d8f6ff', light: '#8fdcff' }], ['rock', 2, { color: '#7fb4e0' }], ['lantern', 0.8, { light: '#8ff0ff' }]] },
  // Pumpkin Patch
  { ground: '#c87a2a', road: '#6d4024', sky: '#e8843a', haze: '#ffcf8a', far: [['hill', 3, { color: '#b8602a', top: '#e89a3a' }]], big: [['tree', 3, { leaf: '#e8702a', top: '#ffb03a', trunk: '#5a3420' }], ['scarecrow', 1.6], ['barn', 0.3], ['dead', 1]], small: [['pumpkin', 5], ['hay', 1.4], ['wheat', 1.6], ['fence', 1, { color: '#8a5426' }], ['cart', 0.8, { load: '#ff7a14' }]] },
  // Crystal Caves
  { ground: '#5a48a0', road: '#3a3468', sky: '#2a1a68', haze: '#8a6ad8', far: [['peak', 3, { color: '#4a3a90', top: '#c86bff' }]], big: [['crystal', 4], ['crystal', 2, { color: '#38a8ff', light: '#8ff0ff' }], ['rock', 1, { color: '#4a3f80' }]], small: [['crystal', 1.6, { color: '#ff5fb8', light: '#ffc0e8' }], ['rock', 2, { color: '#6a5cb0' }], ['mushroom', 0.8, { color: '#38e0ff' }], ['lantern', 0.8, { light: '#c88aff' }]] },
  // Lava Fields
  { ground: '#4a302c', road: '#2f2422', sky: '#8a2a1c', haze: '#ff8a4a', far: [['peak', 3, { color: '#4a2a28', top: '#ff6a1c' }]], big: [['lava', 3], ['spike', 2, { color: '#3a2624', light: '#5a3a34' }], ['dead', 1, { color: '#241a1a' }]], small: [['rock', 3, { color: '#3a2826' }], ['pool', 1, { color: '#ff7a1c', rim: '#2a1c1a', style: 8 }], ['torch', 1], ['lava', 0.5]] },
  // Jungle Ruins
  { ground: '#3a9a3a', road: '#7a6a44', sky: '#38a8a0', haze: '#c0ecb0', far: [['hill', 3, { color: '#257a34', top: '#4ab03a' }]], big: [['tree', 3, { leaf: '#1f8a34', top: '#4ec03a', trunk: '#5a3a20' }], ['palm', 2.4], ['ruin', 1.6], ['totem', 1]], small: [['mossy', 2.4], ['grass', 3, { color: '#1f7a2a' }], ['torch', 1], ['flowers', 1.4, { color: '#ff5f3a' }], ['bush', 1.6, { color: '#1f8a3a' }]] },
  // Neon City
  { ground: '#2c2458', road: '#1c1a34', sky: '#120a3a', haze: '#7a3ad0', far: [['block', 4, { tall: 26 }], ['block', 2, { tall: 20, light: '#35f0ff' }]], big: [['block', 2.4], ['block', 2, { light: '#35f0ff', tall: 10 }], ['sign', 2], ['sign', 1, { color: '#ffe53b', light: '#ff3bd4' }]], small: [['lantern', 2.4, { light: '#35f0ff' }], ['lantern', 1.4, { light: '#ff3bd4' }], ['crates', 1, { color: '#4a3f8a' }], ['barrel', 1, { color: '#3a2c72', band: '#ff3bd4' }]] },
  // Pirate Cove
  { ground: '#f0cc7a', road: '#8a5a34', sky: '#2a9ad0', haze: '#c8f0f0', far: [['peak', 2, { color: '#5a8a6a', top: '#8ac06a' }], ['dune', 1]], big: [['ship', 1.6], ['palm', 3.4], ['tower', 0.4, { wall: '#c8a06a', trim: '#8a5a2c', roof: '#23252d' }], ['pool', 0.8, { color: '#1fa8e0', rim: '#e8c06a' }]], small: [['barrel', 2.4], ['chest', 1.4], ['crates', 1.6], ['anchor', 1.2], ['rock', 1, { color: '#8a8a94' }]] },
  // Haunted Woods
  { ground: '#4a4a6a', road: '#38304a', sky: '#241a48', haze: '#7a6aa8', far: [['peak', 2, { color: '#3a345a', top: '#5a5080' }], ['hill', 1, { color: '#38405a', top: '#4a5a6a' }]], big: [['dead', 4.4], ['house', 0.6, { wall: '#5a5078', roof: '#2a2440', door: '#1c1828' }], ['pine', 1.4, { leaf: '#2a4a4a' }]], small: [['grave', 3.4], ['pumpkin', 1.8], ['lantern', 1.6, { light: '#9aff6a' }], ['grass', 1.4, { color: '#5a5a80' }]] },
  // Cloud Kingdom
  { ground: '#f0f8ff', road: '#f2c86a', sky: '#2a9af6', haze: '#ffffff', far: [['cloud', 2], ['hill', 1.4, { color: '#ffffff', top: '#e0f0ff' }]], big: [['pillar', 2.4], ['cloud', 3], ['tower', 1.2, { wall: '#ffffff', trim: '#ffd84a', roof: '#38a8ff' }], ['arch', 0.4]], small: [['cloud', 1.4], ['flowers', 1.4, { color: '#ffd84a' }], ['banner', 1.2, { color: '#38a8ff' }], ['pillar', 0.6]] },
  // Toxic Swamp
  { ground: '#5a8a2a', road: '#4a4434', sky: '#5a8a3a', haze: '#c8f08a', far: [['hill', 3, { color: '#3f6a24', top: '#8ac03a' }]], big: [['dead', 2.4, { color: '#4a4a2a' }], ['slime', 2.4], ['pool', 2, { color: '#8dff2a', rim: '#4a4a2a', style: 8 }], ['mushroom', 1.4, { color: '#a8ff3a' }]], small: [['slime', 1.6], ['barrel', 2, { color: '#ffd21f', band: '#23252d' }], ['grass', 2, { color: '#8ac02a' }], ['rock', 1, { color: '#5a6a3a' }]] },
  // Royal Castle
  { ground: '#5ac83a', road: '#a8a8b8', sky: '#3a9af0', haze: '#d8ecff', far: [['tower', 2], ['hill', 2]], big: [['tower', 2.4], ['wall', 2], ['tree', 2.4], ['tower', 1, { roof: '#3b6fd8' }]], small: [['banner', 2.4], ['banner', 1.6, { color: '#3b6fd8' }], ['bush', 2], ['torch', 1.2], ['flowers', 1.4, { color: '#ff3b5c' }]] },
  // Moon Base
  { ground: '#a8acc0', road: '#6a6f86', sky: '#0a0c24', haze: '#4a5080', far: [['peak', 3, { color: '#7a7f98', top: '#c8ccdc' }]], big: [['dome', 1.8], ['rocket', 1.6], ['crater', 2.4], ['rock', 1.4, { color: '#8a8fa6' }]], small: [['crater', 1], ['rock', 3, { color: '#c0c4d4' }], ['lantern', 1.6, { light: '#8fe3ff' }], ['crates', 0.8, { color: '#d8dde8' }]] },
  // Rainbow Finish
  { ground: '#7ae85a', road: '#f07ab8', sky: '#3ab0ff', haze: '#fff0fa', far: [['hill', 2, { color: '#8a6cff', top: '#c8a8ff' }], ['hill', 2, { color: '#ff8a3a', top: '#ffd84a' }]], big: [['arch', 1.8], ['tree', 2, { leaf: '#ff5f8a', top: '#ffb0c8' }], ['tree', 2, { leaf: '#38b8ff', top: '#a0e4ff' }], ['tree', 1.4, { leaf: '#ffc21f', top: '#fff08a' }], ['lollipop', 1.4]], small: [['flowers', 3], ['bunting', 1], ['crystal', 1, { color: '#38e0ff', light: '#c0fbff' }], ['banner', 1.4, { color: '#ff3bd4' }]] },
]

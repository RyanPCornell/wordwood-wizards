/* Game data: elements, spells, creatures, zones, shop items */
(function () {
  const ELEMENTS = {
    fire:  { name: 'Fire',  color: '#ff6a2b', light: '#ffd166', dark: '#c2340f', beats: 'leaf',  spell: ['Fire Spark', 'Fireball', 'Flame Tornado', 'Phoenix Blaze'] },
    water: { name: 'Water', color: '#2f9bff', light: '#9fe0ff', dark: '#1659b8', beats: 'fire',  spell: ['Splash', 'Bubble Blast', 'Tidal Wave', 'Mega Tsunami'] },
    leaf:  { name: 'Leaf',  color: '#3fcf5a', light: '#c4f48a', dark: '#1f8a3a', beats: 'storm', spell: ['Leaf Toss', 'Vine Whip', 'Petal Storm', 'Ancient Oak'] },
    storm: { name: 'Storm', color: '#b26bff', light: '#fff27a', dark: '#6a2fd1', beats: 'water', spell: ['Zap', 'Thunder Bolt', 'Lightning Storm', 'Sky Dragon'] }
  };
  // word count, damage multiplier and level needed for each spell tier
  const TIERS = [
    { words: 2, mult: 1.0, lvl: 1 },
    { words: 3, mult: 1.6, lvl: 1 },
    { words: 4, mult: 2.25, lvl: 4 },
    { words: 5, mult: 3.0, lvl: 8 }
  ];

  const CREATURES = {
    sproutle:  { name: 'Sproutle',  el: 'leaf',  desc: 'A sleepy seedling that loves sunbeams.' },
    mossbun:   { name: 'Mossbun',   el: 'leaf',  desc: 'A fluffy bunny with a mossy coat and a flower behind its ear.' },
    thornhog:  { name: 'Thornhog',  el: 'leaf',  desc: 'Its spikes are covered in tiny blossoms.' },
    bubbit:    { name: 'Bubbit',    el: 'water', desc: 'A bubbly fish that floats through the air in its own bubble.' },
    squibble:  { name: 'Squibble',  el: 'water', desc: 'A tiny squid that squirts glittery ink when excited.' },
    puddlepup: { name: 'Puddlepup', el: 'water', desc: 'A playful seal pup that splashes everyone.' },
    emberkit:  { name: 'Emberkit',  el: 'fire',  desc: 'A fox kit with a flickering flame tail.' },
    wickling:  { name: 'Wickling',  el: 'fire',  desc: 'A little candle spirit that giggles when it crackles.' },
    magmoss:   { name: 'Magmoss',   el: 'fire',  desc: 'A sturdy lava turtle with a glowing shell.' },
    zappuff:   { name: 'Zappuff',   el: 'storm', desc: 'A grumpy storm cloud that sparks when it sneezes.' },
    gustowl:   { name: 'Gustowl',   el: 'storm', desc: 'A wise owl that rides the wind.' },
    voltbat:   { name: 'Voltbat',   el: 'storm', desc: 'A bat with lightning-bolt wings.' },
    snapcrab:  { name: 'Snapcrab',  el: 'water', desc: 'A ticklish crab that waves its claws to say hello.' },
    glimmerjelly: { name: 'Glimmerjelly', el: 'water', desc: 'A glowing jellyfish that lights up the deep sea.' },
    cumulamb:  { name: 'Cumulamb',  el: 'storm', desc: 'A fluffy cloud lamb. Its wool crackles with tiny sparks.' },
    cometpup:  { name: 'Cometpup',  el: 'fire',  desc: 'A puppy that zooms across the night sky with a blazing tail.' },
    moonmoth:  { name: 'Moonmoth',  el: 'leaf',  desc: 'A gentle moth with leafy wings that glow in the moonlight.' }
  };
  const STARTERS = ['sproutle', 'bubbit', 'emberkit', 'zappuff'];

  // zone levels: creatures are lvl .. lvl+2, boss is lvl+3
  const ZONES = [
    { id: 'meadow',   name: 'Lollipop Meadow',   lvl: 1,  music: 'meadow', creatures: ['sproutle', 'mossbun', 'bubbit'],
      boss: { id: 'mossbun',   name: 'Queen Clover',    title: 'Queen of the Meadow' },
      sky: ['#8fe3ff', '#d9f7ff'], ground: ['#7ddc5a', '#4fb846'], path: '#f4d99a', decor: ['lolliTree', 'roundTree', 'flowers', 'bush', 'grass', 'mushroomRed', 'rock'] },
    { id: 'hollow',   name: 'Mushroom Hollow',   lvl: 4,  music: 'hollow', creatures: ['thornhog', 'zappuff', 'wickling'],
      boss: { id: 'thornhog',  name: 'Baron Bramble',   title: 'Lord of the Hollow' },
      sky: ['#6f6bd8', '#c7a8ff'], ground: ['#6fbf6a', '#3f8f55'], path: '#d8b98a', decor: ['mushroomBig', 'mushroomBlue', 'mushroomRed', 'pineTree', 'grass', 'fireflies', 'rock'] },
    { id: 'bay',      name: 'Bubblewater Bay',   lvl: 7,  music: 'bay', creatures: ['squibble', 'puddlepup', 'bubbit'],
      boss: { id: 'squibble',  name: 'Captain Inkwell', title: 'Terror of the Tides' },
      sky: ['#4fc3ff', '#c9f3ff'], ground: ['#ffe3a3', '#f4c876'], path: '#fff2cc', decor: ['palmTree', 'shell', 'coral', 'starfish', 'rock', 'umbrella', 'grass'] },
    { id: 'caverns',  name: 'Crystal Caverns',   lvl: 10, music: 'caverns', creatures: ['voltbat', 'magmoss', 'thornhog'],
      boss: { id: 'voltbat',   name: 'Duchess Glimmer', title: 'Keeper of the Crystals' },
      sky: ['#2a1d5c', '#5a3fa8'], ground: ['#6b5aa8', '#45397a'], path: '#9d8fd6', decor: ['crystal', 'crystalPink', 'stalagmite', 'rock', 'glowMushroom', 'crystal'] },
    { id: 'peaks',    name: 'Thunder Peaks',     lvl: 13, music: 'peaks', creatures: ['gustowl', 'zappuff', 'voltbat'],
      boss: { id: 'gustowl',   name: 'Old Stormbeak',   title: 'Ruler of the Skies' },
      sky: ['#5b6fb5', '#b8c6f0'], ground: ['#c6d0e6', '#8c9bc4'], path: '#eef2fb', decor: ['pineSnow', 'snowRock', 'cloudPuff', 'pineTree', 'snowman', 'rock'] },
    { id: 'volcano',  name: 'Ember Volcano',     lvl: 16, music: 'volcano', creatures: ['emberkit', 'magmoss', 'wickling'],
      boss: { id: 'magmoss',   name: 'King Cinderback', title: 'Heart of the Volcano' },
      sky: ['#7a1f3d', '#ff8a5b'], ground: ['#6b3b3b', '#47262f'], path: '#d77a4a', decor: ['lavaRock', 'deadTree', 'lavaPool', 'rock', 'ventSmoke', 'lavaRock'] },
    { id: 'coral',    name: 'Coral Kingdom',     lvl: 19, music: 'reef', creatures: ['snapcrab', 'glimmerjelly', 'squibble'],
      boss: { id: 'snapcrab',  name: 'Admiral Pinch',   title: 'Guardian of the Reef' },
      sky: ['#1677c9', '#7fe0ff'], ground: ['#f2d08c', '#d9a95f'], path: '#fff0c9', decor: ['seaweed', 'coral', 'shell', 'starfish', 'bubbleCluster', 'seaweed', 'rock'], flat: ['shell', 'starfish', 'bubbleCluster'] },
    { id: 'clouds',   name: 'Cloudtop Castle',   lvl: 22, music: 'sky', creatures: ['cumulamb', 'gustowl', 'zappuff'],
      boss: { id: 'cumulamb',  name: 'Princess Nimbus', title: 'Ruler of the Clouds' },
      sky: ['#ffb3d9', '#e3f3ff'], ground: ['#ffffff', '#dfe4ff'], path: '#ffe9a8', decor: ['cloudTree', 'castleTower', 'rainbow', 'cloudPuff', 'cloudTree'], flat: ['cloudPuff', 'flowers'] },
    { id: 'summit',   name: 'Starlight Summit',  lvl: 25, music: 'summit', creatures: ['cometpup', 'moonmoth', 'wickling'],
      boss: { id: 'cometpup',  name: 'The Comet King',  title: 'Keeper of the Stars' }, stars: true,
      sky: ['#0f0a3d', '#4a2f9e'], ground: ['#4c3f8f', '#2e2566'], path: '#b9a8ff', decor: ['lantern', 'crystalPink', 'moonFlower', 'crystal', 'glowMushroom', 'rock'], flat: ['moonFlower', 'glowMushroom'] }
  ];

  const HATS = [
    { id: 'pointy',   name: 'Classic Wizard Hat', price: 0 },
    { id: 'beanie',   name: 'Pom-Pom Beanie',     price: 60 },
    { id: 'flower',   name: 'Flower Crown',       price: 90 },
    { id: 'star',     name: 'Starry Night Hat',   price: 140 },
    { id: 'tophat',   name: 'Fancy Top Hat',      price: 180 },
    { id: 'pirate',   name: 'Pirate Hat',         price: 220 },
    { id: 'crown',    name: 'Royal Crown',        price: 400 },
    { id: 'dragon',   name: 'Dragon Helm',        price: 600 }
  ];
  const ROBES = [
    { id: 'violet', color: '#8b5cff', trim: '#ffd93b', price: 0 },
    { id: 'ruby',   color: '#ff4d6d', trim: '#ffe3a3', price: 40 },
    { id: 'ocean',  color: '#2f9bff', trim: '#9fe0ff', price: 40 },
    { id: 'forest', color: '#2fbf71', trim: '#d9ff8a', price: 40 },
    { id: 'sunny',  color: '#ffb800', trim: '#fff6e0', price: 60 },
    { id: 'bubble', color: '#ff7eb6', trim: '#ffffff', price: 60 },
    { id: 'night',  color: '#3b4060', trim: '#b9c7ff', price: 90 },
    { id: 'rainbow', color: 'rainbow', trim: '#ffffff', price: 300 }
  ];
  const WANDS = [
    { id: 'twig',    name: 'Twig Wand',      power: 0,  price: 0,   tip: '#ffe14d' },
    { id: 'oak',     name: 'Oak Wand',       power: 3,  price: 80,  tip: '#7cffb2' },
    { id: 'crystal', name: 'Crystal Wand',   power: 7,  price: 220, tip: '#9fe0ff' },
    { id: 'star',    name: 'Shooting Star',  power: 12, price: 480, tip: '#fff27a' },
    { id: 'dragon',  name: 'Dragon Scepter', power: 18, price: 900, tip: '#ff6a2b' },
    { id: 'rainbow', name: 'Rainbow Staff',  power: 26, price: 1500, tip: '#ff7eb6' }
  ];
  const POTIONS = [
    { id: 'small', name: 'Berry Potion',  heal: .4, price: 25 },
    { id: 'big',   name: 'Golden Potion', heal: 1,  price: 70 }
  ];
  const SKINS = ['#ffe0c7', '#f6c9a0', '#d9a273', '#a86f47', '#6e4529'];
  const HAIRS = ['#2a1a12', '#6b3e1f', '#c9772e', '#f2cf5b', '#e85a4f', '#9b6bff', '#3fa7ff', '#f5f5f5'];
  const HAIR_STYLES = ['short', 'long', 'curly', 'pigtails', 'spiky', 'bun'];

  window.Data = { ELEMENTS, TIERS, CREATURES, STARTERS, ZONES, HATS, ROBES, WANDS, POTIONS, SKINS, HAIRS, HAIR_STYLES };
})();

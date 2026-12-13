// Five bright level themes for Lantern Labyrinth.
// Each theme keeps the floor pale and the walls saturated so the maze,
// the keys and the gate read instantly even in a small screenshot.
export const THEMES = [
  {
    name: 'Verdant Court',
    icon: '🌿',
    floor: '#e8f7d9',
    floorAlt: '#d8efc0',
    wall: '#1e8a4c',
    wallEdge: '#0f5c30',
    accent: '#ffb703',
    sky: '#cdeffd',
  },
  {
    name: 'Ember Arcade',
    icon: '🔥',
    floor: '#fff1d6',
    floorAlt: '#ffe3ae',
    wall: '#d9480f',
    wallEdge: '#8a2a05',
    accent: '#ffd43b',
    sky: '#ffe8cc',
  },
  {
    name: 'Tide Vault',
    icon: '🌊',
    floor: '#e0f4ff',
    floorAlt: '#c4e9ff',
    wall: '#1565c0',
    wallEdge: '#0a3d75',
    accent: '#ffcf3f',
    sky: '#d3f2ff',
  },
  {
    name: 'Violet Chapel',
    icon: '🔮',
    floor: '#f3e8ff',
    floorAlt: '#e6d4ff',
    wall: '#6d28c9',
    wallEdge: '#42157f',
    accent: '#ffe066',
    sky: '#eadcff',
  },
  {
    name: 'Solar Keep',
    icon: '☀️',
    floor: '#fff8d6',
    floorAlt: '#ffef9e',
    wall: '#b8860b',
    wallEdge: '#6e4f02',
    accent: '#ff5d5d',
    sky: '#fff3bf',
  },
];

// Difficulty grows for a reason: bigger mazes, more sentinels, a tighter
// lantern radius, and hunters that actually chase from level two onward.
export const LEVELS = [
  { cols: 19, rows: 11, sentinels: 1, hunting: false, lantern: 5.2 },
  { cols: 21, rows: 12, sentinels: 2, hunting: true, lantern: 4.8 },
  { cols: 23, rows: 13, sentinels: 2, hunting: true, lantern: 4.4 },
  { cols: 25, rows: 14, sentinels: 3, hunting: true, lantern: 4.0 },
  { cols: 27, rows: 15, sentinels: 4, hunting: true, lantern: 3.7 },
];

export function themeForLevel(levelIndex) {
  return THEMES[levelIndex % THEMES.length];
}

export function levelSpec(levelIndex) {
  return LEVELS[Math.min(levelIndex, LEVELS.length - 1)];
}

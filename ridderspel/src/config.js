// ===== Instellingen (pas hier de balans van het spel aan) =====

const W = 960, H = 540;
const PX = 3;               // grootte van één "pixel" in de pixel-art (in schermpixels)

const DAY_LENGTH = 240;     // seconden per volledige dag (dag + nacht)
const NIGHT_START = 0.7;    // deel van de dag waarop de nacht begint
const MEAT_PER_DAY = 5;     // verplicht aantal stukken vlees per dag
const WATER_PER_DAY = 1;    // verplicht aantal glazen water per dag
const HUNGER_DMG = 8;       // HP-straf per ontbrekend stuk vlees bij zonsopgang
const THIRST_DMG = 25;      // HP-straf per ontbrekend glas water bij zonsopgang

const FONT_FAMILY = '"Pixelify Sans", "Courier New", monospace';
function font(size, weight = 500) { return weight + ' ' + size + 'px ' + FONT_FAMILY; }

const COL = {
  gold: '#e8bd3a', goldDark: '#8a6414', parchment: '#f3e3b5', ink: '#2a1d10',
  red: '#ff6a5a', green: '#6fdc6f', blue: '#7fc4ff', grey: '#9a9a9a', white: '#ffffff',
};

// ===== Invoer =====
const keys = {};
const pressed = {};
const mouse = { x: 0, y: 0, clicked: false, right: false };

// ===== Instellingen (pas hier de balans van het spel aan) =====

const W = 960, H = 540;

const DAY_LENGTH = 240;     // seconden per volledige dag (dag + nacht)
const NIGHT_START = 0.7;    // deel van de dag waarop de nacht begint
const MEAT_PER_DAY = 5;     // verplicht aantal stukken vlees per dag
const WATER_PER_DAY = 1;    // verplicht aantal glazen water per dag
const HUNGER_DMG = 8;       // HP-straf per ontbrekend stuk vlees bij zonsopgang
const THIRST_DMG = 25;      // HP-straf per ontbrekend glas water bij zonsopgang

// ===== Invoer =====
const keys = {};
const pressed = {};
const mouse = { x: 0, y: 0, clicked: false };

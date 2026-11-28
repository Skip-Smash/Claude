# De Laatste Ridder: eerste opzet

Een side-scroller over overleven, met een ridder. Het draait in de browser (HTML5 canvas, puur JavaScript, geen installatie nodig).

**Starten:** open `index.html` in een browser.

## Besturing
| Toets | Actie |
|---|---|
| A / D (of pijltjes) | Lopen |
| W / Spatie | Springen |
| S | Door een platform naar beneden vallen |
| J of linkermuisknop | Aanvallen |
| E | Water putten / kist openen |
| I of Tab | Inventaris (het spel staat dan stil) |
| 1 | Vlees eten |
| 2 | Water drinken |
| K | Opslaan |

### Op telefoon of tablet
Zodra je het scherm aanraakt, verschijnen er knoppen. Houd je telefoon liggend (staand pauzeert het spel).
- Links: ◀ ▶ lopen (je kunt met je duim van de ene naar de andere pijl schuiven), ▼ om door een platform te vallen
- Rechts: zwaard = aanvallen, ▲ = springen, E = put of kist gebruiken (de knop licht op als er iets in de buurt is)
- Onderin: tik op vlees of water om te eten/drinken, **Tas** = inventaris
- In de inventaris: tik één keer op een item om de info te zien, tik nog een keer om het te gebruiken, tik naast het venster om te sluiten
- Rechtsboven: **Opslaan**

Om het op je telefoon te spelen moet het spel online staan, bijvoorbeeld via GitHub Pages. Het bestand openen vanaf je telefoon werkt meestal niet.

## Wat er al in zit
- **Overleven:** elke dag moet je 5 stukken vlees eten en 1 glas water drinken. Bij zonsopgang wordt dat gecontroleerd. Heb je het niet gehaald, dan kost elk ontbrekend stuk vlees 8 HP en ontbrekend water 25 HP. Heb je het wel gehaald, dan krijg je +20 HP.
- **Dag/nacht:** één dag duurt 4 minuten. 's Nachts wordt het donker en komen er skeletten. Die zijn sterker en kunnen uitrusting laten vallen.
- **Wezens:** de wolf laat 1 vlees vallen, het zwijn 2 (pas op, die stormt op je af) en het skelet (alleen 's nachts) heeft 25% kans op een wapen of harnas.
- **Water:** putten staan verspreid door de wereld. Elke put geeft 1 glas per dag.
- **Inventaris:** 20 vakjes, items stapelen. Klik op een item om het te eten, te drinken of uit te rusten. Met de tooltip vergelijk je het met wat je nu draagt.
- **Uitrusting:** er zijn 4 zwaarden (hout → ijzer → staal → runen) en 3 harnassen (leer → maliën → plaat). Je vindt ze in kisten en bij skeletten. Hoe verder naar rechts, hoe beter de buit, maar ook hoe sterker de wezens.
- **Opslaan & laden:** het spel slaat automatisch op: elke 30 seconden, bij zonsopgang en als je het tabblad sluit of wegklikt. Met K sla je zelf op. In het startscherm kies je ENTER om verder te spelen of N voor een nieuw spel. **Ga je dood, dan wordt de opslag gewist** (anders kun je eindeloos herladen vlak voor je dood). De opslag staat in de browser (localStorage), dus niet in een bestand en niet op een andere computer.
- **Levels:** met XP van verslagen wezens krijg je meer max-HP en schade.

## Balans aanpassen
Alle belangrijke getallen staan in `src/config.js` (daglengte, vlees/water per dag, straffen). Wezens staan in `src/entities.js` (`CREATURES`) en items in `src/items.js` (`ITEMS`).

## Bestanden
- `src/config.js`: instellingen en invoer
- `src/items.js`: items, inventaris en iconen
- `src/world.js`: wereldgeneratie (platforms, putten, kisten)
- `src/entities.js`: ridder en wezens (beweging, AI)
- `src/render.js`: tekenen van wereld en figuren
- `src/ui.js`: HUD, inventarisscherm en tooltips
- `src/save.js`: opslaan en laden
- `src/main.js`: spellogica, dag/nacht, gevechten en de hoofdlus

## Mogelijke volgende stappen
- Koken: rauw vlees bij een kampvuur bakken
- Een veldfles, zodat je water kunt bewaren
- Een smid om uitrusting te verbeteren met gevonden materialen
- Eindbaas aan het einde van de wereld
- Echte sprites en geluid in plaats van getekende vormen

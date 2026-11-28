# De Laatste Ridder

Een pixel-art side-scroller over overleven, met een ridder. Gemaakt door Hugo en Skip.
Het spel draait in de browser (HTML5 canvas, puur JavaScript, geen installatie nodig).

**Online spelen:** https://skip-smash.github.io/Claude/
**Lokaal:** open `index.html` in een browser.

## Hoe het begint
1. **Welkomstscherm:** "Welkom bij De Laatste Ridder, een spel gemaakt door Hugo en Skip".
2. **Wie speelt er?** Hier typ je je naam. Iedere speler heeft een eigen opslag (maximaal 5 spelers per apparaat).
3. **Menu:** *Ga verder* (als je een opgeslagen spel hebt), *Nieuw spel*, *Regels* en *Speler wisselen*.

## Besturing
| Wat | Computer | Telefoon |
|---|---|---|
| Lopen | A / D of pijltjes | pijlknoppen links |
| Springen | W / pijl omhoog / Spatie | pijl omhoog |
| Door een platform zakken | S / pijl omlaag | pijl omlaag |
| Aanvallen | J of linkermuisknop | zwaardknop |
| Blokkeren (vasthouden) | L of rechtermuisknop | schildknop |
| Put, kist, handelaar | E | E-knop |
| Tas (inventaris) | I of Tab | Tas |
| Eten / drinken / genezen | 1 / 2 / 3 | vakjes onderin |
| Opslaan | K | Opslaan |
| Menu (slaat ook op) | Esc of MENU | MENU |

## Spelregels
- **Elke dag 5 vlees + 1 water.** Dat wordt bij zonsopgang gecontroleerd. Een tekort kost 8 HP per stuk vlees en 25 HP voor water. Haal je het wel, dan krijg je +20 HP.
- **Vlees** krijg je van wolven (1) en zwijnen (2). **Water** haal je bij putten (1 glas per put per dag). **Brood, appels en kaas** geven HP, maar tellen niet als vlees.
- **'s Nachts** komen er skeletten: sterker, met kans op uitrusting.
- **Kisten** bevatten goud, eten, drankjes (genezing of kracht) en uitrusting.
- **Handelaars** (bij de start en verderop) verkopen eten, water, drankjes en uitrusting voor goud.
- **Uitrusting:** 4 zwaarden, 3 harnassen en 3 schilden. Met een schild blokkeer je aanvallen van voren. Blok je een stormend zwijn, dan raakt het even versuft.
- **Tas:** kies een item en daarna *Eet op*, *Drink op*, *Draag* of *Gooi weg* (steeds 1 stuk).
- **Opslaan** gaat automatisch (elke 30 seconden, bij zonsopgang, bij MENU en als je het tabblad sluit). Ga je dood, dan wordt je opslag gewist.

## Balans aanpassen
De belangrijke getallen staan in `src/config.js`. Wezens staan in `src/entities.js` (`CREATURES`), items, prijzen en kist-buit in `src/items.js`.

## Bestanden
- `src/config.js`: instellingen, lettertype, invoer
- `src/world.js`: wereldgeneratie (platforms, putten, kisten, handelaars)
- `src/sprites.js`: alle pixel-art (ridder, wezens, objecten, achtergrond, panelen)
- `src/items.js`: items, buit, winkelvoorraad, inventaris, iconen
- `src/entities.js`: ridder en wezens (beweging, blokkeren, AI)
- `src/ui.js`: HUD, knoppen, tas, winkel, bevestigingsvenster
- `src/save.js`: spelers (namen) en opslaan/laden
- `src/screens.js`: welkomstscherm, spelerskeuze, menu, regels
- `src/main.js`: spellogica, dag/nacht, gevechten, hoofdlus
- `src/touch.js`: aanraakknoppen voor telefoon/tablet

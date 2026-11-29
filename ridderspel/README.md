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
| Springen (in de lucht nog eens = dubbele sprong met laarzen) | W / pijl omhoog / Spatie | pijl omhoog |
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
- **Landschap:** heuvels en treden op verschillende hoogtes. Elke trede is met een gewone sprong te halen.
- **Handelaars en putten zijn schaars:** er zijn 2 handelaars (bij de start en heel ver weg) en maar een paar putten. Neem water mee!
- **Springlaarzen** (uit kisten) geven een dubbele sprong. Daarmee haal je de hoge stenen platforms, waar betere kisten staan.
- **Reuzen:** heel soms verschijnt een reuzenwolf, -zwijn of -skelet, twee keer zo groot en veel sterker. Alleen reuzen kunnen **legendarische regenboog-items** laten vallen (40% kans).
- **Uitrusting in 5 niveaus:** hout → ijzer → staal → runen → legendarisch (regenboog). Er zijn zwaarden, harnassen, schilden en laarzen. Het Regenboogschild blokkeert alles, en met de Regenbooglaarzen spring je drie keer. Met een schild blokkeer je aanvallen van voren. Blok je een stormend zwijn, dan raakt het even versuft.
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

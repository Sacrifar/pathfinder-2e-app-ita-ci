# QA archetipi, lotto 2/3 (godling → rose-warden)

Data: 2026-11-08. HEAD con fix E1 committati ed E2 non committati. Solo report, nessuna modifica al codice.
Dev server su porta **5197** (la 5192 era occupata dal server di un altro worktree). Playwright (Chromium 1228 in cache), 1366x768, lingua IT, un solo browser.

## Metodo e limiti (leggere)
Per ogni archetipo (85, i file `docs/audit/overrides/archetype-*.json` dal n. 85 al 169) uno script nel browser ha:
1. creato un personaggio (Mago, o Guerriero per l'archetipo Wizard; nessuno nel lotto) al livello massimo dei talenti, aggiunto la Dedizione e **tutti** i talenti dell'archetipo con lo stesso percorso della UI (`parseFeatChoices` + `calculateDedicationAdditionalChoices` + `parseGrantedItems` + `applyFeatSelection`, prima scelta disponibile per ogni scelta), salvato in `localStorage` (`pf2e-characters`);
2. verificato nel modello: talenti presenti, abilita con rango >= valore delle regole Foundry non condizionate, sensi, velocita, resistenze, nomi IT dei talenti (`nameIt`), NaN;
3. aperto `/sheet/<id>` in IT: pagina renderizzata (>500 caratteri), errori console/pageerror, chiavi grezze (`@UUID`, `[object Object]`, `undefined`, `NaN`, `{x|y}`);
4. builder-mode: livello max→1→max e max→2→max, confronto di talenti/scelte;
5. rimozione Dedizione: i talenti non-archetipo (di classe) restano e quelli dell'archetipo spariscono.

**Non verificato**: l'aggiunta dei talenti tramite i modali della UI cliccando (le scelte sono prese programmaticamente dalle stesse funzioni della UI); l'ispezione visiva dei pannelli della scheda (solo testo e console); competenze nelle armi/armature, incantesimi/focus, lingue (verificati solo dalla matrice E0, non ricontrollati qui); le prerequisiti di livello/classe sono ignorati (base Mago).

## Esito: 77 OK su 85; 3 BUG HIGH (stesso difetto), 5 non testabili

## Bug

### B-L2-1 [HIGH] Scheda in schermata vuota con scelte di grado numerico (Linguist, Kitharodian Actor, Red Mantis Assassin)
- Sintomo: aprendo `/sheet/<id>` la pagina resta vuota; console: `TypeError: value.toLowerCase is not a function` e "The above error occurred in the <DesktopCharacterLayout2> component". Tutta la scheda e inutilizzabile.
- Passi: personaggio con `Linguist Dedication` (o `Kitharodian Actor Dedication`, `Red Mantis Assassin Dedication`), scelta `rank` = 1 (grado Società/Perform), poi aprire la scheda.
- Causa: `src/utils/featPlanChoices.ts` (funzione `optionLabel`, ~riga 195: `skills.find(s => s.name.toLowerCase() === value.toLowerCase() ...)`). Le regole `ChoiceSet` con `value` numerico (1/2, flag `rank`) generano opzioni di tipo number, e `value.toLowerCase` lancia eccezione. Stack: `getFeatPlanChoices` → `optionLabel`. Riprodotto con il solo `getFeatPlanChoices(character)` (nessun render necessario). Fix suggerito: `String(value)` in `optionLabel`/confronti (e nei filtri skill a ~riga 160).
- Nota: probabilmente colpisce anche i lotti 1 e 3 (qualsiasi Dedizione con `ChoiceSet` rank numerico, es. Linguist-like); gli altri archetipi del lotto non lo hanno.

### B-L2-2 [MEDIUM-LOW] Dedizioni mythic non riconosciute come archetipi (Godling, Heroic Scion, Prophesied Monarch)
- `Godling Dedication`, `Heroic Scion Dedication`, `Prophesied Monarch Dedication` hanno tratti `destiny, mythic` e **non** `archetype`: `isArchetypeDedication()` e false, quindi il tracciamento dedizioni (limite dei 2 talenti, rimozione dedizione) non si applica e la matrice E0 non li copre (non figurano tra i 234). I talenti restano utilizzabili come talenti generici. Decisione di design da prendere (mythic fuori scope?).

### D-L2-3 [LOW, dati] Archetipi senza Dedizione nei dati
- `gray-gardener` (11 talenti, nessun `*-dedication.json`) e `hellknight-signifer` (solo `Signifer Armor Expertise`): non testabili come archetipo; i talenti non hanno Dedizione a cui legarsi.

## Una riga per archetipo
(talenti = Dedizione + talenti archetipo; livello = livello di test)

| Archetipo | Talenti | Livello | Esito |
|---|---|---|---|
| godling | - | - | MEDIUM-LOW: Godling Dedication mythic (tratti destiny/mythic, senza archetype): non riconosciuta come archetipo, non testabile |
| golden-league-xun | 5 | 10 | OK |
| golden-legionnaire | 12 | 18 | OK |
| golem-grafter | 5 | 14 | OK |
| gray-gardener | - | - | DATI: nessuna Dedication nei dati (cartella con 11 talenti ma niente *-dedication.json): non testabile |
| guardian | 9 | 12 | OK |
| guerrilla | 12 | 18 | OK |
| gunslinger | 7 | 12 | OK |
| halcyon-speaker | 16 | 20 | OK |
| hallowed-necromancer | 7 | 14 | OK |
| harrower | 8 | 8 | OK |
| hedge-mage | 12 | 18 | OK |
| hellbound-aspirant | 10 | 16 | OK |
| hellbreaker | 11 | 12 | OK |
| hellknight-signifer | - | - | DATI: solo Signifer Armor Expertise, nessuna Dedication: non testabile |
| hellknight | 22 | 16 | OK |
| herbalist | 6 | 6 | OK |
| heroic-scion | - | - | MEDIUM-LOW: Dedication mythic (tratti destiny/mythic, senza trait archetype): non riconosciuta come archetipo (isArchetypeDedication=false), non testabile col percorso archetipi |
| horizon-walker | 7 | 12 | OK |
| infernal-pactbreaker | 14 | 18 | OK |
| inventor | 6 | 8 | OK |
| investigator | 7 | 12 | OK |
| iridian-choirmaster | 15 | 16 | OK |
| jalmeri-heavenseeker | 7 | 20 | OK |
| juggler | 6 | 16 | OK |
| kineticist | 7 | 12 | OK |
| kitharodian-actor | 10 | 16 | BUG HIGH B-L2-1 |
| knight-reclaimant | 17 | 20 | OK |
| knight-vigilant | 21 | 20 | OK |
| lastwall-sentry | 25 | 20 | OK |
| lepidstadt-surgeon | 10 | 14 | OK |
| lich | 7 | 18 | OK |
| linguist | 7 | 8 | BUG HIGH B-L2-1 |
| lion-blade | 11 | 14 | OK |
| living-monolith | 7 | 14 | OK |
| living-nexus | 12 | 14 | OK |
| living-vessel | 7 | 16 | OK |
| loremaster | 5 | 10 | OK |
| magaambyan-attendant | 34 | 20 | OK |
| magic-warrior | 4 | 6 | OK |
| magus | 8 | 18 | OK |
| mammoth-lord | 11 | 14 | OK |
| marine-marauder | 13 | 12 | OK |
| marshal | 22 | 14 | OK |
| martial-artist | 9 | 18 | OK |
| mauler | 5 | 16 | OK |
| medic | 6 | 16 | OK |
| midnight-illusionist | 9 | 14 | OK |
| mind-smith | 11 | 16 | OK |
| monk | 8 | 14 | OK |
| mortal-herald | 29 | 20 | OK |
| mummy | 12 | 12 | OK |
| munitions-master | 6 | 10 | OK |
| nantambu-chime-ringer | 5 | 16 | OK |
| necrologist | 12 | 14 | OK |
| necromancer | 15 | 18 | OK |
| nidalese-horselord | 11 | 16 | OK |
| oatia-skysage | 12 | 16 | OK |
| oozemorph | 8 | 14 | OK |
| oracle | 8 | 18 | OK |
| ostilli-host | 12 | 12 | OK |
| overwatch | 9 | 16 | OK |
| pactbinder | 15 | 18 | OK |
| pactbound-initiate | - | - | OK (rieseguito come Pactbound Dedication, 6 talenti) |
| palatine-detective | 9 | 12 | OK |
| pathfinder-agent | 30 | 16 | OK |
| pirate | 13 | 10 | OK |
| pistol-phenom | 7 | 14 | OK |
| poisoner | 6 | 18 | OK |
| prophesied-monarch | - | - | idem heroic-scion (mythic) |
| prophet-of-kalistrade | 9 | 18 | OK |
| provocator | 6 | 16 | OK |
| psychic-duelist | 4 | 12 | OK |
| psychic | 10 | 18 | OK |
| pure-legion-enforcer | 10 | 20 | OK |
| ranger | 5 | 12 | OK |
| razmiran-priest | 5 | 20 | OK |
| reanimator | 15 | 20 | OK |
| red-mantis-assassin | 11 | 18 | BUG HIGH B-L2-1 |
| ritualist | 6 | 14 | OK |
| rivethun-emissary | 8 | 12 | OK |
| rivethun-invoker | 7 | 16 | OK |
| rivethun-involutionist | 6 | 18 | OK |
| rogue | 7 | 12 | OK |
| rose-warden | 7 | 12 | OK |

Nessun errore console né chiave grezza negli altri 77. Tutti i talenti hanno nome IT (`nameIt`) e descrizione IT; nessun NaN; builder-mode e rimozione Dedizione OK in tutti i testati.

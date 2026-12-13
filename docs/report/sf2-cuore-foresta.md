# sf2-cuore-foresta: le radici di Cuore della Foresta non prendono dadi di striking nel tiro

Branch `lavoro/sf2-cuore-foresta` (base `lavoro/seguiti-finali-2`), nessun push.

## Esito

1. **Urgente, test rosso dopo l'unione di sf2-breakdown-dado** (commit 29c35b56a, già inviato al coordinatore): `weaponCustomOptionsIntegration.test.ts` si aspettava il piatto extra personalizzato nel `total`. Prove: l'unico lettore di produzione di `.total` dei breakdown è `DamageBreakdown.tsx`, non importato da nessuna parte; ripristinato comunque il comportamento precedente (la finestra dadi aggiunge l'extra al tiro: `total` = il piatto che si tira davvero). Vedi la sezione «Correzione dopo l'unione» di `docs/report/sf2-breakdown-dado.md`. `tsc -b` rieseguito dopo (0 errori).
2. **Cuore della Foresta**: `calculateWeaponDamage` (`pf2e-math.ts`) non aggiunge più dadi di striking, né dalla runa né dalla progressione automatica, ai Colpi `stance-forest-roots` (nuova `weaponGainsStrikingDice`). Il tiro ora dà `4d8` come la riga (prima: `6d8` con greater striking e con la progressione a 16°).

## La riga di Foundry

- `src/data/pf2e/feats/class/animist/level-16/forests-heart.json`: `system.rules` è vuoto, Foundry non automatizza le radici; il testo del talento dice: «Attacks made with these unarmed attacks don't gain additional damage from striking runes, but can benefit from the item bonus to attack rolls and property runes of Handwraps of Mighty Blows you wear».
- `src/data/module/item/weapon/document.ts:433-444` (preparazione dell'arma): `const inherentDiceNumber = this.system.damage.die ? this._source.system.damage.dice : 0;` e `const strikingDice = ABP.isEnabled(actor) ? ABP.getStrikingDice(actor?.level ?? 0) : this.system.runes.striking;` poi `this.system.damage.dice = inherentDiceNumber === 1 && !battleForm ? Math.max(gradeData.dice, inherentDiceNumber + strikingDice) : this.system.damage.dice;`. Il commento di Foundry: «Only increase damage dice from ABP if the dice number is 1». Cioè i dadi di striking, **della runa o della progressione automatica** (la stessa variabile `strikingDice`), si aggiungono solo se l'arma ha un dado proprio. Le radici hanno `4d8`: **né la runa né la progressione** le aumentano. Decisione: escluse entrambe, come Foundry.
- Livello: Forest's Heart è un talento di 16° livello, quindi la progressione ha lì il livello a tre dadi (striking 2): «la progressione al 12°» del brief vale a 16°, dove il tiro era `6d8` (con greater striking o con la progressione) e ora è `4d8`.

## Prove

- Dopo la revisione: sesto test, il Pugno prende `3d4` anche con la posizione attiva (greater striking e progressione). Con la posizione le radici sostituiscono i Colpi della lista (il Pugno non c'è tra le righe): il test verifica che la posizione sia davvero attiva (la lista contiene solo le radici) e poi calcola il Pugno con tiro e riepilogo.
- Test sul percorso vero (`sf2CuoreForesta.test.ts`, 6): Animista 16° con Forest's Heart attivo e Fasce investite → `getEquippedStrikeItems` → `getStrikeLine` → tiro con le rune risolte della riga (`resolveUnarmedRunes`). Casi: Fasce greater striking, progressione automatica, entrambe, e le guardie su quello che il talento lascia (bonus di attacco delle Fasce +2 e runa di proprietà «flaming» che compare nella riga) e sugli altri Colpi dello stesso personaggio (il Pugno prende `3d4` da greater striking e dalla progressione). **Rossi prima: 3 su 5, solo il tiro** (`6d8`); la riga era già `4d8` e le due guardie verdi.
- `resolveUnarmedRunes` (`fistStrike.ts`) non è stata toccata: l'esclusione sta dove il tiro calcola i dadi di striking (la progressione non passa dalle rune, quindi togliere la runa lì non avrebbe risolto il caso).

## Altre differenze trovate, NON corrette

1. **Regola generale di Foundry (domanda)**: la guardia di Foundry è generale: nessun dado di striking (runa o progressione) a un'arma con più di un dado proprio. Qui il tiro li aggiunge: probe su armi del catalogo con la progressione automatica a 12° o greater striking: Alchemist's Fire (moderato) `2d8` → `4d8`; Ankylostar `3d6` → `5d6 + 1`. Non l'ho applicata di mia iniziativa (cambierebbe bombe e altre armi a più dadi, 105 nel catalogo): da decidere se generalizzare la regola.
2. **Duplicati dell'eccezione delle radici**: dopo questa correzione l'eccezione locale in `damageBreakdown.ts` (`if (weapon.id === 'stance-forest-roots') strikingBonus = 0`) e quella in `WeaponsPanel.tsx:236` (dadi di classe) sono ridondanti: il profilo dei dadi del tiro dà già striking 0 per le radici. Non toccate (file fuori elenco): da togliere in un lavoro a parte, usando `weaponGainsStrikingDice`.
3. **Altri punti che calcolano i dadi di striking da soli** (grep `getStrikingDiceBonus(` / `getABPBonuses(` su `src`, senza test): `weaponOptionalModifiers.ts:114-122` (conteggio dei dadi per le spunte per dado: Vigorosa, Giostra, Surface Tension, passa `baseDice + striking` anche per le radici), `fighterStrikeModifiers.ts:30-31` (`getWeaponDamageDiceCount`: Advantageous Assault, Dual-Handed Assault), `eldritchArcherFeats.ts:22` (archi), `WeaponsPanel.tsx:236-238` (già a zero per le radici). Le radici non hanno questi talenti nei casi d'uso del Guerriero/Arciere; le spunte per dado dell'Animista sulle radici non esistono. Elenco per un'eventuale unificazione su `weaponGainsStrikingDice`.

## File toccati

`src/utils/pf2e-math.ts` (`weaponGainsStrikingDice`, `FOREST_ROOTS_STRIKE_ID`), `src/utils/sf2CuoreForesta.test.ts` (nuovo, 5), report; più, per il punto urgente, `damageBreakdown.ts`, `sf2BreakdownDado.test.ts` e il report del breakdown. Nessun tipo, nessun CSS.

## Comandi eseguiti

`npm install`, `npm run generate:pf2e-data`; `tsc -b` 0 errori (dopo il commit urgente e a fine lavoro); vitest (3 fork), un comando alla volta: weaponCustomOptions*, damageBreakdown*, sf2Breakdown*, baseRunes (99 verdi, punto urgente); sf2CuoreForesta + grantedUnarmedStrikes + damageBreakdown + sf2Breakdown + importCycles (66 verdi); batch mirato finale (vedi il messaggio al coordinatore); `eslint`; `check:delegato`.

## Non verificato

Browser e suite completa. La parte «Radici e Rampicanti» a schermo con le Fasce non è stata vista: provata sul percorso di calcolo (riga e tiro), non sulla finestra dadi.

## Da ricontrollare nel browser

1. Animista 16° con Forest's Heart attivo e Fasce investite con greater striking: nella scheda armi le radici dicono `4d8` e il tiro nella finestra dadi è `4d8` (non `6d8`); il bonus di attacco include l'oggetto delle Fasce; accesa una runa di proprietà compare il suo dado. Stesso con la progressione automatica attiva.
2. Lo stesso personaggio senza la posizione: il Pugno prende i dadi di striking (`3d4`).

## Advisor

1 consultazione, prima di scrivere il codice (dopo il commit urgente, già inviato): Foundry: solo se i dadi propri sono uno, quindi escluse runa e progressione; esclusione nel tiro e non in `resolveUnarmedRunes`; test sul percorso vero; la regola generale da riportare e non applicare; elenco degli altri siti; `tsc` dopo il commit urgente. Nessuna consultazione in chiusura (lavoro piccolo e già verificato dai test): lacuna dichiarata.

`check:delegato --base lavoro/seguiti-finali-2 --allow` (6 file) VERDE: il commit urgente era già stato unito dal coordinatore, quindi rispetto alla base cambiano 3 file (`pf2e-math.ts`, `sf2CuoreForesta.test.ts`, questo report). Batch mirato a stato combinato: 142 file / 3345 test verdi.

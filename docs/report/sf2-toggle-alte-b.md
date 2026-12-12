# sf2 toggle alte B: Tiger Slash, Agile Shield Grip, Dragon Roar

## Esito
Fatto. Branch `lavoro/sf2-toggle-alte-b` (da `lavoro/seguiti-finali-2`), niente push. Tre righe uscite dal «da implementare (alta)» di `KNOWN_MISSING`:
- **Agile Shield Grip**: nuova spunta nel pannello situazionale che applica davvero (die d4 + agile su umbone/punte); riga tolta.
- **Tiger Slash** e **Dragon Roar**: **già implementati come spunte sul tiro dell'arma** in `monkStrikeAlterations.ts` (`getMonkActionStrikeModifiers`, passa da `weaponOptionalModifiers.ts`). Il brief li dava per «selettore non letto»: non è così, il selettore `tiger-claw-damage` è coperto da quel codice, non dal pannello. Metterli ANCHE nel pannello sarebbe un duplicato (regola utente: niente righe duplicate di una spunta che vive altrove) e sarebbe sbagliato per la regola (dipendono dal Colpo/dal bersaglio). La riga di `KNOWN_MISSING` è quindi passata a «eccezione: gestito altrove (src/utils/monkStrikeAlterations.ts…)», come le altre ~100 dello stesso tipo, non cancellata. Per Tiger Slash ho aggiunto il pezzo che mancava (Str al sanguinamento sul critico).

## Correttivo (1 MEDIA + 3 BASSE del reviewer): sostituisce le parti sotto dove in contrasto
1. **MEDIA, Tiger Slash**: il «+For al sanguinamento persistente» non entra più nel tiro immediato (era una componente fissa bleed: sbagliato, il persistente si tira a ogni round). Ora è un **promemoria** sotto la spunta Tiger Slash (`reminderText`/`reminderTextIt`, campo nuovo di `OptionalRollModifier` reso da `OptionalModifierTicks.tsx`, come `reminderKey` ma con testo calcolato): «Se è un colpo critico: sanguinamento persistente 1d4+For …, non nel totale del tiro». Compare solo con la spunta Tiger Slash accesa (BASSA 2: voce unica, dadi + promemoria; sparita `monk-tiger-slash-bleed`); Forza 0 nessun promemoria, Forza −1 → «1d4-1». Culvert's Collapse (stesso difetto) NON toccato, come da indicazione.
2. **BASSA 3, agile sul dado finale**: la presa è ora in due passi. `applyAgileShieldGrip` (in `applyMonkStrikeAlterations`) imposta il d4; `applyAgileShieldGripTrait` (dopo `applyWeaponCustomOptions`, in `strikeData.ts` e nell'anteprima di `WeaponsPanel.tsx`) aggiunge `agile` solo se il dado FINALE di `calculateWeaponDamage` è d4: contano i passi di dado personalizzati dell'arma, Shield Warfare, Everstand Stance, Humble Strikes, Magus. Test: umbone con +1 passo personalizzato → d6, niente agile, MAP −5/−10.
3. **BASSA 4, test MAP**: ora passa dal Colpo dell'umbone (`getEquippedStrikeItems` → `getStrikeLine`): −4/−8 con la spunta accesa, −5/−10 spenta o senza il talento o con dado alzato.
4. Prova a mano della mutazione (agile sempre aggiunto a prescindere dal dado): fallivano i due test del dado finale; ripristinato.
5. Verifiche del correttivo (dopo un secondo merge di `lavoro/seguiti-finali-2`, avanzato nel frattempo): `tsc -b` pulito, eslint pulito, 80 file / 730 test pertinenti verdi (audit toggle incluso), `audit:effects` 20 file / 117 test verdi, `check:delegato` ESITO VERDE (NOTA «aspetto toccato»: nessun `.css` toccato; il file di aspetto è `OptionalModifierTicks.tsx`, una riga di testo nello stesso span già stilato `optional-tick-reminder`, da guardare a 1440 e 375 px). Un primo giro di `audit:effects` era rosso su `featSlugOnly` («clericDivineFont.ts: debito dichiarato 1, casi ora 0»): deriva della base (non toccavo quel file), sparito dopo il merge.
Da ricontrollare in più nel browser: aprire un Colpo con Tiger Slash accesa e un critico: il promemoria compare sotto la spunta e il totale del danno non contiene il sanguinamento.

## File e comportamento

Frasi della `description` implementate (verificate in Player Core 2, p. 121-122, e Lost Omens: Knights of Lastwall, p. 82; coincidono con la description Foundry):

- **Tiger Slash** (Monaco 6, 2 azioni, requisito Posizione della Tigre): «Make a tiger claw Strike. It deals two extra weapon damage dice (three extra dice if you're 14th level or higher), and you can push the target 5 feet away as if you had successfully Shoved them. If the attack is a critical success and deals damage, add your Strength modifier to the persistent bleed damage from your tiger claw.» Già c'erano i dadi extra (2 / 3 da 14° livello), solo sul Colpo `stance-tiger-claw`, solo in Posizione della Tigre; i dadi sono dadi d'arma, il critico li raddoppia. **Nuovo**: spunta `monk-tiger-slash-bleed`, valore = modificatore di Forza, `critical: true` (si somma solo sul critico, dopo il raddoppio), tipo bleed, etichetta «+For al sanguinamento persistente». Forza 0: nessuna spunta; Forza negativa: il valore negativo si somma (dice «add your Strength modifier»). Il 1d4 persistente della Posizione della Tigre e la spinta di 1,5 m restano testo (non modellati: fuori ambito).
- **Dragon Roar** (Monaco 6, 1 azione, requisito Posizione del Drago): «Your first attack that hits a frightened creature after you roar and before the end of your next turn gains a +4 circumstance bonus to damage.» Già presente come spunta sul tiro, +4 circostanza al danno, solo in Posizione del Drago e con il talento: dipende dal bersaglio spaventato, quindi spunta sul tiro e mai sempre attivo. Provato sul valore, nessuna modifica al codice.
- **Agile Shield Grip** (Campione/Guerriero 1, 1 azione, requisito scudo con umbone o punte in una mano): «You reduce your shield boss and shield spikes weapon damage die to 1d4. As long as the weapon damage die is 1d4, your shield boss and shield spike Strikes gain the agile weapon trait. You can use Agile Shield Grip again to switch to a normal grip, returning the damage to the usual amount and removing the agile trait.» Non è un bonus ma uno stato scelto dal giocatore con l'azione: **spunta nel pannello** (gruppo `agile-shield-grip`, riga «Umbone e Punte dello Scudo: dado di danno d4, tratto agile»). Accesa: il Colpo di Shield Boss / Shield Spikes passa al dado d4 (stesso numero di dadi) e prende `agile` (MAP −4/−8 e mezza Furia come per ogni arma agile); spenta: Colpo normale. Il resto (colpo di scudo, altre armi) non cambia.
  - Caso limite voluto dalla frase «as long as the die is 1d4»: Shield Warfare (+1 passo) ed Everstand Stance (+1 passo) alzano il dado sopra il d4 base; con uno dei due il dado è d6 (o d8) e il tratto agile **non** viene dato. L'ordine è quello di Foundry: prima l'override a d4, poi i passi.
  - Il talento conta solo se attivo (non in slot archetipo con Archetipo Gratuito spento, `getActiveFeats`) e al livello giusto.

Codice:
- [agileShieldGrip.ts](../../src/utils/agileShieldGrip.ts) (nuovo): `hasAgileShieldGrip`, `isAgileShieldGripOn`, `applyAgileShieldGrip(weapon, character)`.
- [monkStrikeAlterations.ts](../../src/utils/monkStrikeAlterations.ts): `applyMonkStrikeAlterations` applica prima `applyAgileShieldGrip` (è il passo di alterazione del Colpo che usano la lista dei Colpi in `strikeData.ts` e l'anteprima di `WeaponsPanel.tsx`: nessun nuovo punto di chiamata); spunta del sanguinamento di Tiger Slash.
- [situationalEffects.ts](../../src/utils/situationalEffects.ts): gruppo del pannello `agile-shield-grip` (effetto `damage-alteration`, proprietà `shield-grip`), con lo stesso schema di Rune Ward / Guard's Fury.
- [SituationalEffectsPanel.tsx](../../src/components/desktop/SituationalEffectsPanel.tsx): riga descrittiva dell'effetto `shield-grip`.
- `en.ts` / `it.ts`: `situational.situation.agile-shield-grip`, `situational.kind.damage-alteration-shield-grip` (Italiano: «Presa Agile dello Scudo» è il nome già in `feats.it.json`; «Umbone»/«Punte dello Scudo» da `equipment.it.json`).
- [situationalToggleCoverage.audit.test.ts](../../src/utils/situationalToggleCoverage.audit.test.ts): `agile-shield-grip` tolta; `tiger-slash` e `dragon-roar` da «da implementare» a «eccezione: gestito altrove».
- Test: [sf2ToggleAlteB.test.ts](../../src/utils/sf2ToggleAlteB.test.ts), 11 test: Agile Shield Grip spenta/accesa su umbone e punte (d6 → d4, agile, danno calcolato d4, MAP agile ≠ non agile), rovescio (colpo di scudo, pugnale, senza talento), con Shield Warfare (d6 e niente agile), talento in slot archetipo FA spento/acceso, talento sopra il livello, gruppo del pannello (spento/acceso/assente senza talento); Tiger Slash (2d8 a 13°, 3d8 a 14°, solo in Posizione della Tigre, sanguinamento +4 con Forza 18 solo critico, nessuna spunta con Forza 10, −1 con Forza 8, non sul pugno né senza il talento); Dragon Roar (+4 circostanza solo in Posizione del Drago e con il talento).

## Comandi eseguiti (con risultato)
- `git checkout -B lavoro/sf2-toggle-alte-b lavoro/seguiti-finali-2`.
- `npx tsc -b`: 0 errori (primo giro: `calculateMAP` importato dal modulo sbagliato, `abilityScores.str` non `strength`: corretti).
- `npx eslint` sui file toccati: 0 errori; 1 warning preesistente (`react-refresh/only-export-components`, riga 45 di `SituationalEffectsPanel.tsx`, non toccata).
- `npx vitest run situational monk guardian weapon strike featAdjust i18n archetypeLabels damageBreakdown fighter sf2 --maxWorkers=2`: 95 file, 844 test verdi (incluso l'audit `situationalToggleCoverage` e `monkStrikeAlterations.test.ts`).
- `npm run audit:effects`: 17 file, 97 test verdi (exit 0).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow <i 9 file>`: ESITO VERDE.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda Campione o Guerriero con Presa Agile dello Scudo e uno Scudo con Umbone (o Punte): pannello situazionale, riga «Scudo impugnato in modo agile (Presa Agile dello Scudo)» con testo «Umbone e Punte dello Scudo: dado di danno d4, tratto agile»; accendendo, nella lista dei Colpi l'Umbone passa da 1d6 a 1d4 e compare il tratto agile (MAP −4/−8); spegnendo torna 1d6 senza agile. Controllare anche il modale delle opzioni dell'arma (anteprima).
- Con Shield Warfare (Guardiano) sulla stessa scheda: accendere la presa: dado d6 e niente tratto agile.
- Monaco in Posizione della Tigre con Fendente della Tigre, Colpo di artiglio di tigre: tra le spunte dell'arma «Tiger Slash» (dadi extra) e «Tiger Slash (+For al sanguinamento persistente, colpo critico)»: quest'ultima somma il modificatore di Forza solo sul tiro critico.
- Monaco in Posizione del Drago con Ruggito del Drago: spunta «Dragon Roar» +4 circostanza al danno sull'arma (nessuna riga nuova nel pannello, per scelta).

## Non verificato
- Nessun browser aperto. Suite completa non lanciata.
- Agile Shield Grip: non è controllato che l'umbone/le punte siano davvero montati su uno scudo impugnato in una mano (requisito dell'azione): la spunta è la dichiarazione del giocatore e il Colpo di umbone/punte esiste già solo se c'è l'arma.
- Tiger Slash: la spinta di 1,5 m e il 1d4 persistente della Posizione della Tigre non sono modellati (testo).
- `classFeatureStrikes.ts` non toccato come da brief.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato hook: `cd <dir> && cmd` in Bash sposta la cartella di lavoro anche per le chiamate dopo (mi è successo di nuovo con `cd src/data/pf2e/feats`) → subshell `( cd dir && cmd )` o percorsi assoluti.
- Candidato strumento: l'audit `situationalToggleCoverage` segna «da implementare» anche spunte il cui effetto vive già sulla carta dell'arma (Tiger Slash, Dragon Roar): un controllo che cerchi l'id dell'opzione/talento nei modificatori opzionali dell'arma (`getMonkActionStrikeModifiers`, ecc.) li classificherebbe da solo come «gestito altrove» e il brief non li darebbe per mancanti.

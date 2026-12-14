# sf2-culvert: Culvert's Collapse, danno persistente fuori dal totale

## Esito
Fatto. Branch `lavoro/sf2-culvert` (da `lavoro/seguiti-finali-2`), un commit, niente push.

## File e comportamento
- `src/utils/monkStrikeAlterations.ts` (`getMonkActionStrikeModifiers`, ex riga ~173): Culvert's Collapse non aggiunge più `dice: '1d8'` al tiro. Resta la spunta sul Colpo «flooded river» (Posizione del Flusso/Flood Stance attiva + talento posseduto: «mostrato solo quando si applica»), ma è un promemoria: `bonus 0`, nessun dado, `degreeNote`/`degreeNoteIt` con il valore calcolato: «+1d8 persistent bleed damage (2d8 on a critical hit), taken at the end of the target's turns: not part of this roll's total» / «+1d8 danni persistenti da sanguinamento (2d8 con un colpo critico), subiti a fine turno del bersaglio: non fanno parte del totale di questo tiro». `sourceIt` = «Crollo del Canale» (nome già in `feats.it.json`). Stesso meccanismo del promemoria di Wolf Drag (`degreeNote` finisce nell'etichetta del tiro, la formula non cambia).
- Blazing Talon Surge NON toccato (stesso difetto, vedi sotto): resta nel ciclo com'era. Righe di Tiger Slash non toccate.
- `src/utils/monkStanceEffects.test.ts`: test nuovo «sf2: Culvert's Collapse…».

Description (JSON `culverts-collapse`): «Make a flooded river Strike against the enemy who dealt damage to you since your previous turn. That Strike deals an additional 1d8 bleed damage.» Regola `DamageDice` con `category: "persistent"`, `damageType: "bleed"`, `1d8`, selettore `flooded-river-damage`.

Regola (Player Core, «Persistent Damage Rules», e Condizioni): «Unlike with normal damage, when you are subject to persistent damage, you don't take it right away. Instead, you take the specified damage at the end of your turns, after which you attempt a DC 15 flat check to see if you recover». Immunità/resistenze si applicano separatamente al danno iniziale e al persistente. Sullo stesso testo: «Like normal damage, it can be doubled or halved based on the results of an attack roll or saving throw»: quindi con colpo critico il persistente raddoppia (2d8). **Il vecchio commento del codice («persistent damage is not doubled on a critical hit») e `undoubled: true` erano in contrasto con questo testo**; per Culvert's il promemoria dice 2d8 sul critico. Casi limite: critico → 2d8; colpo non critico → 1d8; resistenza/immunità al sanguinamento e CS 15 per finire: restano al tavolo (testo della nota); stance spenta, altro Strike o talento assente → nessuna spunta.

Prova (test, scritto prima del fix, rosso sul vecchio codice: `dice` era `'1d8'`): spunta presente solo con Flood Stance + talento + Strike `stance-flooded-river`; `dice` e `undoubled` assenti, `bonus 0`; note EN/IT con `1d8`, «persistent bleed» / «danni persistenti da sanguinamento», `2d8`; armata, la formula del danno resta `1d6+2` sia su colpo normale sia critico (`criticalExtra` vuoto) e l'etichetta contiene `1d8`; con stance spenta o altro Strike la voce manca.

## Seconda tornata (decisione del coordinatore): Blazing Talon Surge e Bloody
**Blazing Talon Surge** (stesso ciclo, stesso difetto): ora promemoria. Ho tolto il ciclo e introdotto in `getMonkActionStrikeModifiers` un helper locale `persistentDamageReminder(id, feat, featIt, dice, type, typeIt)` usato da Blazing e Culvert's (nessun helper comune esisteva per le spunte; `PersistentDamageReminder.tsx` è il promemoria GM di fine turno, un'altra cosa). Valore: 1d4 fuoco persistente (2d4 sul critico); `sourceIt` = «Impeto dell'Artiglio Ardente» (già in `feats.it.json`). Righe di Tiger Slash intatte. Il test esistente `monkStanceEffects.test.ts` («Blazing Talon Surge, Culvert Collapse…») asserisce ora il promemoria e non più `dice: '1d4'` + `undoubled: true`: l'asserzione vecchia fissava il comportamento che contraddice la regola (Player Core, «Persistent Damage Rules»: il persistente non si subisce subito ma a fine turno del bersaglio; come il danno normale può essere raddoppiato). Aggiunta anche la prova che la formula resta `1d4+2` su colpo normale e critico.
Description (JSON `blazing-talon-surge`): «you can make a fire talon Strike against that enemy that deals an additional @Damage[1d4[persistent,fire]] damage», `DamageDice` `category: persistent`.

**Bloody Debilitation** (`rogueDebilitations.ts`): corretto, perché la regola lo dice. Player Core, Bloody Debilitation: «Debilitation: The target takes 3d6 persistent bleed damage». Debilitating Strike è un'azione gratuita il cui trigger è «Your Strike hits an off-guard creature and deals damage»: la debilitazione è un effetto separato a valore fisso, non fa parte del danno del Colpo, quindi non raddoppia con un critico e non va nel totale. Prima: `dice: '3d6'` + `undoubled: true` nel tiro. Ora: nessun dado, `degreeNote`/`degreeNoteIt` («3d6 persistent bleed damage from the debilitation… not doubled on a critical hit, not part of this roll's total»), campo `persistentDice` al posto di `diceType: 'bleed'`; etichetta della debilitazione ora «3d6 persistent bleed damage» / «3d6 danni persistenti da sanguinamento». Precise (2d6 precisione) invariata: fa parte del danno del Colpo. Test nuovo in `rogueSneakAttack.test.ts` (rosso prima: `dice` era `'3d6'`).
DISCORDANZA DATI/MANUALE da segnalare: la description Foundry (pf2e 8.6.1) dice `@Damage[3d6[bleed]]` (non persistente); il manuale dice «3d6 persistent bleed damage». Ho seguito il manuale (ogni dubbio di regole si verifica lì); i JSON non si toccano (errata se si vuole allineare).

## Comandi eseguiti (con risultato)
- `npx vitest run monkStanceEffects situationalToggleCoverage.audit`: 19/19 verdi. `npx tsc -b` 0 errori, `npx eslint` sui 2 file pulito. `npm run check:delegato -- --base lavoro/seguiti-finali-2 …`: vedi messaggio.

## Da ricontrollare nel browser
- Scheda monaco con Flood Stance attiva e Culvert's Collapse: sulla card del Colpo «flooded river» la spunta «Crollo del Canale» (a 1440 e 375 px) non aggiunge 1d8 al tiro: armarla e tirare il danno → totale = solo il danno del Colpo, e nell'etichetta del tiro compare la nota sul persistente. Con Flood Stance spenta la spunta non c'è.

## Non verificato
- Rendering reale della nota nel tiro (vale la prova per Wolf Drag, stesso campo).
- Suite completa.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: lo stesso difetto esiste dove danno persistente è modellato come `dice` + `undoubled`: `monkStrikeAlterations.ts` Blazing Talon Surge (1d4 fuoco persistente, stesso ciclo, non toccato; il test esistente `monkStanceEffects.test.ts` ne asserisce `dice`/`undoubled`) e `rogueDebilitations.ts:92` (Bloody: bleed `undoubled`). Un test/audit che segnali ogni `OptionalRollModifier` con `undoubled` e un tipo persistente/bleed nel nome li troverebbe.
- Decisione richiesta al coordinatore: estendere lo stesso rimedio a Blazing Talon Surge (e verificare Bloody) e correggere il commento sul raddoppio.

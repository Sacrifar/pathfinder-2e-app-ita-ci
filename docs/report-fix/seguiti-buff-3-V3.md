# Seguiti buff 3, Lotto V3: impulsi, tiri a parte

Branch `claude/audit-testmatrix-eae6eb` (worktree `audit-testmatrix-eae6eb`), nato da `fix/seguiti-buff-3` e riunito con la punta (lotti V e Y inclusi, `d748e29a`). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito per punto

### 1. Buff ai danni sui tiri a parte: FATTO
- **Regola (decisione utente 2026-11-13)**: i bonus ai danni valgono su ogni tiro per i danni. Consume Power vale solo per l'impulso usato, quindi non sui tiri a parte.
- **Causa**: i bottoni "Danno terreno" / "Danno al mantenimento" aprivano la finestra con la formula nuda (`secondary.formula`).
- **Fix**: `getImpulseSecondaryDamage(parts, flat)` applica `flat` (`getImpulseDamageBuffs(character)`, cioè lo stesso pool tipizzato del tiro iniziale ma senza Consume Power) alle parti di danno; non alle cure né al danno persistente. `appendImpulseDamageFlat` ora somma un numero piatto (`6` + 1 = `7`, non `6+1`). `ImpulsePanel` passa il flat a card e finestra (i bottoni mostrano già la formula con il buff).
- **Limite**: la spunta dell'Inno Coraggioso (modificatore armato, non buff sempre attivo) resta solo sul tiro iniziale; i tiri a parte non portano `optionalModifiers`. Il brief chiedeva i buff sempre attivi.
- **Prove**: Inferno di 1.000.000 Aghi L18 con +1 di stato → mantenimento `3d12+1`, terreno `7` (senza buff `3d12` e `6`); Pioggia di Rasoi L14 → terreno `4`, con +1 `5`; Consume Power (9) sul tiro iniziale `13d6+9` mentre il mantenimento resta `3d12+1`; Pizzico d'Erbe (cura alternativa) invariata `3d10+4`; persistente invariato; Rovo di Spine (solo terreno = danno principale) L10 `3` → `4`, nessun tiro a parte.

### 2. Accendere il Sole (L18): FATTO
- **Frase** (description): "You and each of your allies within the sun's light deal an additional @Damage[1d6[fire]] damage with all Strikes, spells that deal fire damage, and impulses that deal fire damage (except for Ignite the Sun itself)." → danno dei Colpi degli alleati, non del sole. Il danno del sole è `7d6` ("A creature takes @Damage[7d6[fire]] damage any time it's in the miniature sun").
- **Fix**: `extractImpulseDamageParts` scarta le frasi `EXTRA_FOR_OTHER_ROLLS_SENTENCE` (`with all Strikes` o `Elemental Blasts deal an additional`). Card e tiro: `7d6` (`7d6+1` con +1 di stato).
- **Esteso a un secondo impulso, stesso schema**: la Corona della Furia della Tempesta (L18) ha "Your air Elemental Blasts deal an additional @Damage[1d12[electricity]]": è un extra delle Esplosioni (già gestito dalla spunta `tempestFury` in `ImpulsePanel`), non dell'aura; card e tiro ora `2d12` e non `2d12 + 1d12`. Un test a elenco chiuso fissa che solo questi due impulsi hanno quella frase con un `@Damage`.
- **Non toccato, da decidere**: il Falò Vivente (L4) ha "This blast deals an additional @Damage[…]" (stessa natura: extra di un'Esplosione, spunta `livingBonfire`) ma la frase è diversa ("This blast"): oggi la card mostra quel danno come danno del falò. Lo segnalo come seguito, non l'ho cambiato.
- **Prove**: Accendere il Sole L18 → parti `[{7d6}]`, formula `7d6`, con flat 1 `7d6+1`, nessun tiro a parte; Corona → `['2d12']`.

### 3. Test Pizzico d'Erbe: FATTO
Con +3 ai danni attivo, la cura base è `3d8+4` e la cura alternativa (ferite) `3d10+4` (L8: `floor((8-6)/2)+2` = 3 dadi), entrambe senza +N. In questa prova è emerso un difetto di visualizzazione vero: le formule uscivano come `(3d8+4)` (parentesi esterne inutili sulla card). `cleanImpulseFormula` ora toglie le parentesi che racchiudono tutta la formula (non quelle parziali: `(2d6)+3` resta); test dedicato.

### 4. Cura fuori dal tiro del danno: FATTO
- **Regola**: danno e cura vanno a bersagli diversi e non si sommano.
- **Fix**: `buildImpulseDamageFormula`/`splitImpulseDamage` usano `mainRolledParts`: se l'impulso ha anche danno (anche solo persistente) la cura esce dal tiro principale; se cura soltanto, è il tiro principale (Balsamo, Prodotto Fresco, Pizzico d'Erbe, Albero della Dualità come prima). `getImpulseSecondaryDamage` aggiunge la cura come tiro a parte (`kind: 'healing'`, senza bonus ai danni). `ImpulsePanel`: bottone "Cura · 1d8" accanto agli altri tiri a parte (card e dettaglio), titolo finestra "<Impulso> (Cura)".
- **Ordine**: card e tiro mostrano danno e cura separati nello stesso ordine (prima il danno, poi i bottoni di cura), anche con la cura scritta prima nel testo (minore dalla revisione di Y).
- **Stringhe nuove**: `impulse.healing` ("Healing" / "Cura"), en+it. Nessun impulso reale oggi ha danno e cura insieme (la prova è su descrizioni di prova); il caso è coperto per i futuri dati.
- **Prove**: danno 2d6 + cura 1d8, +1 di stato → tiro danno `2d6+1`, tiro cura `1d8`; cura scritta per prima → stesso risultato; solo cura → tiro principale `2d8`, nessun bottone doppio; danno + persistente + cura → `2d6+1 + 1d4`, la cura fuori; con Inno armato → `2d6+1`. I test "danno e cura nella stessa descrizione" (`2d6+1 + 1d8`), "cura scritta per prima" e quello misto sono aggiornati alla nuova regola.

## Giro 2 (revisione opus)

1. **Falò Vivente: FATTO.** Frase (description): "When you make a wood ranged Elemental Blast, you can have it come from the bonfire instead of you, flinging burning logs. This blast deals an additional @Damage[…[fire]] damage." → extra delle Esplosioni, già dato dalla spunta `livingBonfire` (`ImpulsePanel.tsx` ~517-523), non danno dell'impulso. `EXTRA_FOR_OTHER_ROLLS_SENTENCE` ora comprende `This blast deals an additional`; `isDamageImpulse` dipende dalle parti estratte (`extractImpulseDamageParts(...).length > 0`) e non da `includes('@Damage')`, quindi nessuna card resta con "Tira" e formula vuota. Prova: Falò Vivente L4 → nessuna parte, formula `''`, nessun tiro a parte; la spunta delle Esplosioni non è toccata (codice a parte). Il test "tutti gli impulsi con @Damage hanno un tiro iniziale non vuoto" esclude il Falò Vivente (con commento).
2. **Titolo del test (~355): FATTO.** Ora "il bonus ai danni va sul danno iniziale (tiro principale) e, con lo stesso flat, anche sul tiro a parte del terreno": asserisce `2d6+1` e il tiro a parte `4` (3 + 1).
3. **Elenco chiuso (~460): FATTO.** Nuova `hasDiscardedExtraDamage(description)` (stesse frasi e stessa regola di `extractImpulseDamageParts`); il test la usa invece di una regex propria. Elenco: Corona della Furia della Tempesta, Accendere il Sole, Falò Vivente.
4. **Tiro di cura senza modificatori ai danni armati: FATTO** (semplice, senza toccare i tipi). Una finestra senza `scopeKey` usa le spunte armate non legate a uno scope (`getArmedForScope`), quindi una spunta `impulse-damage` armata altrove poteva entrare nella cura. Nuova `healingRollFormula(formula)` (`damage` + `initialDamage: ''` + `otherDamage`): "nessun danno iniziale", per cui `armImpulseDamage` non applica né consuma nulla. Usata da `handleOpenImpulseSecondaryDiceBox` per le cure (anche l'alternativa). Prova: spunta +1 armata, tiro di cura `1d8` → `1d8`, spunta ancora armata; critico `2d8`. I tiri a parte di danno (terreno, mantenimento) non sono cambiati.

Comandi giro 2: `npx vitest run src/utils/impulseRollModifiers.test.ts src/utils/courageousAnthem.test.ts` → 89 verdi; `npx tsc -b` pulito; eslint: solo il warning già presente (`ImpulsePanel.tsx:298`).

Da ricontrollare nel browser (aggiunte): scheda Cinetista con Falò Vivente (legno, L4+): la card non ha bottone di danno né "Tira" vuoto; con la spunta "Falò Vivente" l'Esplosione a distanza porta ancora il suo danno extra. Impulso che cura + Inno armato su un altro impulso: il tiro "Cura" non porta il +1 e la spunta resta armata.

## File
`src/utils/impulseRollModifiers.ts`, `src/utils/impulseRollModifiers.test.ts` (77 test al giro 1, più quelli del giro 2), `src/components/desktop/ImpulsePanel.tsx`, `src/i18n/en.ts`, `src/i18n/it.ts` (1 chiave), questo report, `docs/LEZIONI-AGENTI.md`. Non toccati `optionalRollStore.ts`, `GlobalDiceDisplay.tsx`, `SpellsPanel.tsx`, `conditionModifiers.ts`.

## Comandi e risultati
- `npx vitest run src/utils/impulseRollModifiers.test.ts`: 77/77 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori, 1 warning già presente (`ImpulsePanel.tsx:298`, `useMemo` e `character`).
- `npm run check:delegato -- --base fix/seguiti-buff-3`: vedi messaggio di chiusura.

## Non verificato
- Nessun browser: i bottoni "Cura", "Danno terreno" ecc. e la loro disposizione non sono stati provati a schermo. Suite completa non lanciata (la fa il coordinatore).

## Da ricontrollare nel browser
- Cinetista L18 con +1 di stato ai danni attivo: Inferno di 1.000.000 Aghi → card `13d6`, bottoni "Danno al mantenimento · 3d12+1" e "Danno terreno · 7"; aprendoli, la finestra dadi tira esattamente quella formula (titolo "Inferno di 1.000.000 Aghi (Danno al mantenimento)"). A 1440 e 375 px i bottoni non si sovrappongono.
- Stesso PG: Pioggia di Rasoi → "Danno terreno" con il +1; con Consume Power attivo il tiro iniziale ha il suo bonus e il terreno solo il +1.
- Accendere il Sole (L18): card e finestra dadi `7d6` (non `7d6 + 1d6`); Corona della Furia della Tempesta: `2d12` e, con la spunta "Furia della Tempesta" sulle Esplosioni d'aria, l'Esplosione porta ancora il suo +1d12.
- Pizzico d'Erbe: card senza parentesi `3d8+4` e bottone "Cura alternativa · 3d10+4".
- Impulsi che curano soltanto (Balsamo dell'Oceano): un solo tiro (la cura), senza bottone "Cura" aggiuntivo.

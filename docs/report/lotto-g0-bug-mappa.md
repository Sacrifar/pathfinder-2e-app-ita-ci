# Lotto G0 · correzione degli 8 bug confermati dalla mappa (B1, B3-B9)

## Esito

Fatto: B1, B3, B4, B5, B6, B7, B8, B9 corretti, ciascuno con il test sul risultato che vede il giocatore. B2 escluso su richiesta (la corregge #163). Debito tecnico e codice morto della mappa non toccati. Un bug nuovo trovato e **non** corretto (B10, Pathfinder Agent Dedication). Branch `claude/lotto-g0-bug-mappa`, base `lavoro/migliorie-6`. `firestore.rules` **non** modificato.

Controlli: `test:guardie`: tutto verde in 120 s (36 + 8 + 1 file; 3179 + 73 + 2 test), lanciato sul codice finale (dopo di lui solo documenti). `tsc -b` pulito, eslint sui file toccati senza errori (restano due avvisi preesistenti: `capitalizeFirst` inutilizzato nel modale Psichico). Suite completa, audit e build non lanciati qui (CI a mano, regola del repo).

## File e comportamento

| Bug | Cosa vede ora il giocatore | File |
|---|---|---|
| B1 | La carta, la stampa e l'anteprima mostrano gli stessi dadi che la finestra tira (Envenom Strike acceso: `+2d6 poison`; Offensive Boost dal 9°: `+1d6 fire`), con il nome italiano della fonte | nuovo `src/utils/strikeRuleDice.ts` (`getStrikeRuleDice`), `damageBreakdown.ts`, `weaponStrikeView.ts` |
| B3 | Il +1 di Rivethun Disciple arriva anche con il Maldestro della maledizione dell'Oracolo (stesso numero del Maldestro messo a mano) | `activeRules.ts` (`buildSheetFacts` legge `getEffectiveConditions`) |
| B4 | Con due paia di Bendaggi il Pugno usa le rune del paio investito | `fistStrike.ts` (`getHandwrapsItem`) |
| B5 | La spunta della runa elementale vale solo per l'arma su cui si preme; le schede già salvate restano com'erano finché non si tocca quella runa | nuovo `src/utils/conditionalDamage.ts`, `strikeData.ts`, `WeaponsPanel.tsx` |
| B6 | In una sessione senza GM il tiro «solo GM» del danno persistente parte come pubblico e non resta più in coda; i tiri `gm` già in coda di chi non è il GM escono come pubblici | `services/gmSessionLogic.ts` (`resolveRollVisibility`, `sessionRollForSender`), `services/gmSession.ts` |
| B7 | Untrained Improvisation (+livello) si somma a un bonus di circostanza (anche l'aiuto armato sul tiro) | `recalcModifiers.ts` (`processFeatFlatModifiers`) |
| B8 | Il modale dell'archetipo Psichico mostra la riserva vera (`spellcasting.focusPool`); «Rifocalizza» tolto dal modale (resta la finestra Riposo) | `psychicArchetype.ts` (`getFocusPoints`; tolte `spendFocusPoint` e `refocus`, senza chiamanti), `PsychicArchetypeModal.tsx` |
| B9 | «Cineticista» al posto di «Cinetico» nei tag | `src/i18n/it.ts` |

Dettagli di design:
- **B1**: una sola funzione per i dadi di regole e privilegi; `weaponStrikeView` la usa al posto del calcolo locale, quindi non possono più divergere. Un'arma con danno piatto senza dado (bombe) non riceve i dadi di regola sulla carta (ramo anticipato di `calculateDamageBreakdown`): limite dichiarato nella mappa (D1).
- **B5**: voci `<chiave arma>|<runa>` in `activeConditionalDamage`, chiave = `itemKey` della voce. Una voce vecchia senza arma vale per ogni arma con la runa; alla prima pressione sulla runa viene sostituita da voci per arma (`toggleRuneOf` riceve le chiavi delle altre armi con la stessa runa). Nessuna migrazione dei dati salvati. Il corpo di `getElementalDamage`/`getActiveElementalTypes` è spostato in `conditionalDamage.ts` per poterlo provare sulla formula tirata.
- **B6**: nessuna modifica alle regole. In una sessione senza GM nessuno passa `gm(code)`, quindi `gmRolls` non si può scrivere né leggere: la scelta giusta è mandare il tiro in `rolls`. `PersistentDamageReminder` legge il totale dai tiri locali (`dice.rolls`), non da Firestore: nessun effetto. Decisione in `flushSessionRolls`: il confronto per togliere dalla coda usa la voce com'è in coda, non quella convertita.
- **B7**: solo Untrained Improvisation diventa senza tipo (`'penalty'`, che nel codice è il «senza tipo» che si somma); Martial Experience, Tales of the Road e Pathfinder Agent restano `circumstance` (vedi B10).
- **B8**: decisione presa con l'advisor: il modale legge la riserva comune e non ha un percorso di rifocalizzazione proprio, perché `RestModal.handleRefocus` contiene le regole per classe e il tempo di attesa. `psychicArchetype.focusPool` resta nel tipo salvato ma nessuno lo legge. Il testo del modale (IT/EN inline) rimanda alla finestra Riposo.

## Altri lettori controllati

- **B1**: lettori di `calculateDamageBreakdown`: `getStrikeLine` (carta, stampa via `getStrikeRows`), anteprima del modale (`WeaponsPanel.getPreview`), `DamageBreakdown.tsx` (elenco righe, nessun filtro che escluda il nuovo tipo di riga). `getElementalRuneDisplays` filtra per `conditionalId`: le righe nuove non diventano spunte. `weaponStrikeView` usa lo stesso helper.
- **B3**: altri lettori di `facts.conditions`/`conditionValues`: `pruneOrphanedToggles`, `computeRequiredToggleAtoms` (stessi `buildSheetFacts`); PF massimi e velocità non li toccano (usano `withDerivedConditions` direttamente, ed Oracolo/Giant/Large non influiscono su PF o velocità). Provati `grantedConditions`, `oracleCurseEffects`, `importCycles`.
- **B4**: `getHandwrapsRunes` (Pugno, `battleFormView`), il pulsante a ingranaggio di `WeaponsPanel` (`getHandwrapsItem`); gli altri usi di `HANDWRAPS_ID` (`ChampionModal`, `rangerFeatEffects`, `championBlessingSystem`, `strikeData`) filtrano per id e restano validi per entrambe le copie.
- **B5**: lettori di `activeConditionalDamage`: `getStrikeLine`, `WeaponsPanel` (carta, spunta, anteprima, finestra, colori dei dadi), `formatDamageInline`, `getElementalRuneDisplays`; test vecchio `sf2CuoreForesta` (voce senza arma) ancora verde. Mobile: stesso pannello. Stampa: via `getStrikeLine`.
- **B6**: lettori di `visibility`: `writeSessionRoll`, `watchRolls` (pubblico e segreto), `SessionPanel` (divide per `visibility`); `PersistentDamageReminder` (totale dai tiri locali).
- **B7**: lettori del buff `feat:Untrained Improvisation`: `calculateSkills` (filtro per sorgente, Eclectic Skill, effetti), `initiativeSkill`, CombatColumn (armato sul tiro: `applyArmedModifiers`); `sheetStats.test`, `initiativeSkill.test`, `__reference__/stacking.test`, `formulaEvaluator.test` verdi.
- **B8**: lettori di `psychicArchetype.focusPool`/`getFocusPoints`: solo `getArchetypeSummary` → modale; `spendFocusPoint`/`refocus` non avevano altri chiamanti (grep).
- **B9**: `localizeTrait` (chiave `t('traits.kineticist')` ha la precedenza su `TRAIT_IT`, già «Cineticista»).

## Unione con `lavoro/migliorie-6` (dopo #163 e #167)

Merge (non rebase) di `origin/lavoro/migliorie-6` nel branch. Conflitti veri solo in due file; gli altri toccati da #163 si sono uniti da soli e li ho controllati.

- `src/utils/strikeData.ts` (import): tenute entrambe le righe: `activeRunesOf` e `itemKey` (B5) e `hasSecondGlovePair` (#163, avviso `secondGloves`) nello stesso import da `fistStrike`.
- `docs/MAPPA-APP.md` (sezione bug aperti): #163 aveva tolto B1 e B2 dai bug aperti (B2 è nel suo «Risolti», con `deriveRuleExtraDamage` in `getPreview`) e lasciato B3; il mio ramo aveva tolto B3 e aggiunto B10. Risultato: tenuto B10; B3 resta tolto perché corretto qui (sta in «Risolti nel lotto G0»); B2 resta nella sezione «Risolti» di #163. Le righe del 2.1 di entrambi sono rimaste (rune dei Bendaggi con `betterRuneSet`/Bloodknuckles di #163 e `getHandwrapsItem` investito di B4).
- `src/utils/fistStrike.ts`: unione automatica senza conflitto. `getHandwrapsItem` (B4: copia investita) alimenta `getHandwrapsRunes`, che alimenta `betterRuneSet` di #163 (un solo set intero tra le rune proprie e quelle dei Bendaggi): la scelta del set usa quindi le rune del paio investito. `hasSecondGlovePair` guarda già i Bendaggi investiti. Aggiunto un test di integrazione (`lottoG0Bendaggi.test.ts`): Bloodknuckles +1 con due paia di Bendaggi (vecchi +1 non investiti, nuovi +2 investiti) → +2; senza i nuovi investiti → +1.
- `WeaponsPanel.tsx`, `recalcModifiers.ts`, `src/i18n/it.ts`: uniti da soli; ricontrollati con `tsc -b` (pulito) e con i test mirati.

## Comandi eseguiti (con risultato)

- `npm ci`, `npm run generate:pf2e-data`.
- vitest mirato (`maxForks=2`, uno alla volta): tutti i file `lottoG0*.test.ts`; più `weaponStrikeView`, `damageBreakdown`, `strikeData.distance`, `strikeData.versatile`, `importCycles`, `grantedConditions`, `oracleCurseEffects`, `sf2CuoreForesta`, `activeEffects`, `formulaEvaluator`, `initiativeSkill`, `sheetStats`, `__reference__/stacking`, `gmSessionLogic`, `gmSession`, `gmSessionMonsterRolls`: verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori.
- `npm run test:guardie`: «tutto verde in 120 s», exit 0 (config principale, audit, isolata). Rilanciato dopo l'unione con `lavoro/migliorie-6` (#163, #167): «tutto verde in 116 s», stessi conteggi (36 + 8 + 1 file).
- Dopo l'unione: `tsc -b` pulito; test mirati (`lottoG0Bendaggi`, `fistStrike`, `strikeData.distance`, `lottoG0RuneElementali`, `lottoG0DadiCarta`, `importCycles`) verdi.

## Checklist

1. **Test rosso prima del fix**: sì per B1, B3, B4, B5 (3 su 4 nella prima stesura), B7, B8, B9; B6 rosso solo perché la funzione non esiste (il bug è nella riga vecchia di `shareSessionRoll`, provata leggendo `firestore.rules`). Dettaglio sotto.
2. **Stringhe in entrambe le lingue**: sì; la nota nuova del modale Psichico è inline in IT e EN; il nome della fonte nel dettaglio danno passa da `localizeSourceName` (provato «Potenziamento Offensivo»).
3. **Nomi inglesi nell'interfaccia italiana**: i nomi dei dadi di regola tradotti da `localizeSourceName`; il nome di un talento senza traduzione nota resta inglese (limite del resolver condiviso).
4. **Slug e `_id`**: B7 provato con slug e `_id`; B3/B4/B5 non hanno registri di talenti nuovi.
5. **Livello**: B7 provato sotto e sopra la soglia (talento al 9° in un PG di 7°, poi 9°: torna a valere); B1 provato all'8° e al 9° (Offensive Boost).
6. **Righe inerti nel pannello situazionale**: n.a. (nessuna riga di pannello toccata).
7. **Dati calcolati non salvati nell'inventario**: sì: `getStrikeRuleDice` calcola a ogni lettura; `activeConditionalDamage` salva solo la scelta del giocatore.
8. **Desktop e mobile**: `WeaponsPanel` e il modale Psichico sono gli stessi componenti nelle due schede; schermate in «Da ricontrollare».
9. **Doppia applicazione**: B1: `weaponStrikeView` e `damageBreakdown` leggono lo stesso helper; non si sommano due volte perché il totale numerico della carta (`total`) non include i dadi e i dadi stanno nelle righe `runes` (come i dadi extra del giocatore).
10. **Il report dice quello che fa il codice**: conteggi e file controllati con grep/test; ciò che non è coperto è in «Non verificato».
11. **Regola dal manuale**: n.a. per B3-B6, B8, B9. B7: frase di Untrained Improvisation (descrizione del talento): «proficiency bonus = level per le abilità non addestrate». Sorgente: `src/data/pf2e/feats/…/untrained-improvisation.json` e Player Core: bonus di competenza e di circostanza sono tipi diversi e si sommano.
12. **Advisor**: 2 consultazioni (prima di B8/B6 e dopo i primi sei fix): ha deciso B8 (modale sulla riserva comune, senza percorso proprio di rifocalizzazione), B6 (correzione alla riga unica di visibilità, regole Firestore intatte), e ha chiesto test sulla formula tirata per B5, il caso del tick armato e `_id` per B7, l'etichetta italiana di B1.

## Test visti rossi prima del fix

- `src/utils/lottoG0DadiCarta.test.ts › Envenom Strike acceso …` (`1d8+3 slashing` senza `2d6 poison`) e `› Offensive Boost … il Pugno mostra 1d6 fuoco` (`1d4+3 bludgeoning`).
- `src/utils/lottoG0CondizioniFatti.test.ts › Oracolo Antenati con cursebound 2 …` (`'fail'` al posto di `'pass'`) e `› stesso risultato di un Maldestro messo a mano`.
- `src/utils/lottoG0Bendaggi.test.ts › i vecchi Bendaggi +1 nello zaino …` (`'vecchi'` al posto di `'nuovi'`).
- `src/utils/lottoG0RuneElementali.test.ts`: i primi 3 test (voci per arma non lette dalla carta: `1d4+1 piercing` senza fuoco). Il test «la formula che si tira» è stato scritto dopo il fix (spostato `getElementalDamage`): non l'ho visto rosso; la stessa condizione sulla carta era rossa.
- `src/utils/lottoG0Improvvisazione.test.ts › Artigianato non addestrato …` (7 al posto di 8) e `› al tavolo l'aiuto è un tick di circostanza …` (7 al posto di 8): visti rossi anche una seconda volta ripristinando temporaneamente il vecchio tipo. Non rossi per costruzione: i casi `_id`/slug/livello e «abilità addestrata».
- `src/utils/lottoG0RiservaPsichico.test.ts › spesi con un amp …` (`{current:1,max:1}` al posto di `{0,1}`), visto rosso rimettendo per un momento la vecchia `getFocusPoints`. Gli altri due test del file passano anche prima.
- `src/services/gmSession.test.ts › B6: a member of a session with no GM … writes it to rolls, never to gmRolls` e `› B6: a GM-only roll already stuck in the outbox … flushSessionRolls`: percorso reale (`shareSessionRoll`/`flushSessionRolls` con `setDoc` simulato, coda in localStorage). Visti rossi rimettendo temporaneamente la vecchia riga di visibilità e il vecchio invio della coda (`setDoc` chiamato su `gmRolls`); fix ripristinato, diff di `gmSession.ts` vuoto rispetto al commit precedente. Il secondo test («il GM mantiene il segreto») passa anche prima: documenta che il GM non cambia.
- `src/utils/lottoG0RiservaPsichico.test.ts`: il terzo test ora asserisce il valore esplicito (`max` 0 nella scheda e `{current: 0, max: 0}` nel modale) invece di confrontare un numero con se stesso.
- `src/utils/lottoG0Traduzione.test.ts` (`'Cinetico'` al posto di `'Cineticista'`).
- `src/services/lottoG0VisibilitaTiri.test.ts`: rosso perché le funzioni non esistevano (`resolveRollVisibility is not a function`); il comportamento vecchio (`'gm'` per chi non è il GM) è nella riga eliminata di `shareSessionRoll`.
- Non rossi, scritti insieme al codice: B1 «Envenom spento», «livello 8», «etichetta italiana»; B4 «una sola copia»; B5 «le voci di un'arma non si leggono per un'altra».

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Nessun browser usato. Per ogni voce a 1440 e 375 px:
- Colpi → un Inventore al 9° (armatura) e un Combattente con Envenom Strike acceso (pannello situazionale): la riga danno della carta ha `+1d6 fuoco` / `+2d6 veleno`, e aprendo la finestra dei dadi la formula tirata ha gli stessi dadi; Opzioni dell'arma → anteprima.
- Colpi → due armi con la stessa runa (fiammeggiante): accendere il fuoco su una non lo accende sull'altra; ricaricare la pagina; la finestra dei dadi colora i dadi giusti.
- Equipaggiamento → due paia di Bendaggi, solo il secondo investito: il Pugno mostra le rune del secondo.
- Archetipo Psichico (modale) con Psi Development: la riserva è quella del pannello incantesimi dopo aver speso un punto con un amp; nessun pulsante «Rifocalizza», c'è la nota; il Riposo rifocalizza.
- Sessione senza GM: aprire l'iniziativa di un mostro con danno persistente, tirare il danno persistente: nessun errore di sessione, il tiro compare nel registro pubblico.
- Un Oracolo con la maledizione ad alto valore e Rivethun Disciple (Nano): Artigianato ha il +1.
- Tag dei talenti da Cineticista (browser talenti, italiano): «Cineticista».

## Non verificato

- **B1**: le armi con danno piatto senza dado (bombe) non mostrano sulla carta i dadi di regola.
- **B5**: non provato il flusso di clic della spunta (solo la logica pura, la carta e la formula tirata).
- **B6**: non provata la scrittura reale su Firestore (nessun emulatore): provata la decisione di visibilità e il filtro della coda.
- **B8**: la cancellazione del pulsante «Rifocalizza» non ha un test di interfaccia.
- **B10 (nuovo, non corretto)**: Pathfinder Agent Dedication aggiunge +livello di circostanza a ogni abilità; provato per le non addestrate (Atletica 1→6, Artigianato 0→5 al 5°), per le addestrate letto nel codice (`calculateSkills`: il selettore `skill-check` vale per ogni abilità). Scenario e causa nella mappa.

## Advisor

Due consultazioni: (1) decisioni B8 e B6, test delle lacune (B5 sulla formula tirata, B7 tick armato e `_id`, B1 etichetta italiana e livello 8), commit per bug, `test:guardie` subito; (2) vedi checklist. Cosa hanno cambiato: la riserva dello Psichico si legge dal pool comune senza un secondo percorso di rifocalizzazione; il fix di B6 sta nella sola riga di visibilità senza toccare `firestore.rules`.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: «due pipeline per lo stesso numero (carta e finestra del Colpo) → un test di parità che confronti i termini dado di `getStrikeLine().damageText` e `buildWeaponStrikeViews().view.damage` per un insieme di fixture (Envenom, Offensive Boost, rune elementali, extra del giocatore)»: `lottoG0DadiCarta.test.ts` ne è il primo esempio, ma va esteso a più fonti.
- Candidato hook: Bash con `cp`/`git show … > file` verso un file del repo viene bloccato (redirezione): per un confronto prima/dopo usare Edit e ripristinare.

# sf2 Feverish Enzymes (Ghoul 6): spunta nel pannello, tipo di danno void e promemoria «cure dimezzate»

## Esito
Branch `lavoro/sf2-feverish-enzymes` (da `lavoro/seguiti-finali-2`), niente push. Spunta nel pannello (sul modello di Wolf Drag) che porta a **void** il tipo di danno dei Colpi di artiglio e fauci, promemoria «cure dimezzate» sul Colpo, azione singola (si spende col Colpo). Riga dell'audit tolta (coperta dal pannello).

## Description (Foundry, Ghoul 6, archetipo, due azioni)
«Your claws and fangs exude an infectious enzyme... Strike with your claw or jaws. This attack deals void damage instead of its normal type; on a hit, the target halves any healing it receives until the start of your next turn. The target or an adjacent ally can spend two interact actions to squeeze the enzymes from the wound and remove the effect. If you are satiated, when you hit you can choose to end your satiation and boost your enzymes, increasing the duration to 1 minute.»
- **Azione**: costa **due azioni** (Foundry `actions: 2`, confermato da Book of the Dead; correzione della revisione: nel primo giro avevo scritto 1), un Colpo per attivazione → la spunta si **spende col Colpo** (come Follow-Up Assault e Wolf Drag), non e' uno stato che dura; la spesa singola resta com'e'. Nessuna frequenza.
- **Durata** (sul bersaglio): fino all'inizio del tuo prossimo turno; 1 minuto se sei sazio e scegli di terminare la sazieta'. Resta **testo** nel promemoria: nessun automatismo termina la sazieta' (c'e' il toggle `ghoul-satiated`, che non si tocca).
- **Regole Foundry**: `DamageDice` con `override: { damageType: 'void' }` sui selettori `claw-damage` e `jaws-damage` con predicato `feverish-enzymes` (la RollOption toggleable dello stesso talento).

## Via riusata (niente meccanismo nuovo per il tipo di danno)
Il lettore degli override dei Colpi dati da regole ([grantedStrikeAlterations.ts](../../src/utils/grantedStrikeAlterations.ts), lotto Colpi di stirpe) leggeva gia' i `DamageDice` con `override` sul selettore `<slug>-damage` (dado): ora legge anche `override.damageType`, fuori dal conteggio dei passi di dado. Il predicato `feverish-enzymes` si risolve gia' con la spunta (RollOption toggleable). Quindi il tipo di danno cambia **dal ricalcolo dei Colpi**, e di conseguenza riga del Colpo, danno e tiro (`weaponData.damageType`) lo vedono senza toccare `WeaponsPanel` per il tipo.

## Cosa ho aggiunto
- [strikeTraitToggles.ts](../../src/utils/strikeTraitToggles.ts): voce `feverish-enzymes` (`traits: []`, `singleUse`), campo nuovo `weaponSlugs` (`['claw', 'jaws']`) e un solo punto `appliesToWeapon` condiviso tra tratti e spesa (prima il filtro era scritto due volte); `weaponSlugOf` (lo `ruleSlug` del Colpo, altrimenti lo slug del nome: nessun id scritto a mano).
- [situationalEffects.ts](../../src/utils/situationalEffects.ts): nessuna modifica (il ciclo generico di `STRIKE_TRAIT_TOGGLES` crea il gruppo del pannello). [strikeTraitSpend.ts](../../src/utils/strikeTraitSpend.ts): tipo dell'arma esteso (nome, slug). `WeaponsPanel.tsx`: nessuna modifica (passa gia' l'arma intera).
- [strikeActionTicks.ts](../../src/utils/strikeActionTicks.ts): il promemoria «cure dimezzate» sul Colpo (durata, Interagire due volte, sazieta' = 1 minuto, non nel totale), solo con la spunta accesa e solo su artiglio/fauci.
- i18n en/it: riga del pannello e situazione. Nomi IT in uso: «Enzimi Febbrili» (`feats.it.json`), «vuoto» (void), «sazio»/«sazieta'» (toggle `ghoul-satiated` gia' presente).
- Audit toggle: la riga `feverish-enzymes|feverish-enzymes` e' **tolta** (il pannello la copre).
- **File fuori dall'elenco** (segnalati al coordinatore a lavoro iniziato): `grantedStrikeAlterations.ts` (la via esistente) e `strikeActionTicks.ts` (il promemoria).

## Scelta di ambito (da confermare)
**Per selettore, come Foundry**: vale per **qualunque** Colpo con slug `claw` o `jaws` (il testo dice «your claw or jaws»), non solo per quelli della Ghoul Dedication. Esempio che li distingue: un Lucertoloide che prende la Ghoul Dedication ha due artigli (il proprio e quello del Ghoul): con la spunta accesa **entrambi** diventano void (test). Le fauci del Goblin Razortooth (slug `razortooth-jaws`) restano perforanti. Pugno e armi impugnate (Spada lunga) non cambiano.

## Aggiunte dopo l'ok del coordinatore (19 test in tutto)
- **File fuori elenco approvati** (e nell'`--allow`): `grantedStrikeAlterations.ts`, `strikeActionTicks.ts`. **Ambito per selettore claw/jaws come in Foundry**: dichiarato sopra («Scelta di ambito»), approvato.
- **Test: la spunta tocca SOLO i Colpi con quei selettori**: Minotauro (Corna `horns` restano perforanti; artiglio e fauci del Ghoul void), Tengu (Becco `beak` perforante), Sarangay (corna), pugno invariato; unico caso «dentro» per selettore: i denti dei Ratfolk (Colpo `jaws`) diventano void, come da Foundry. Mutazione: senza il controllo del selettore `<slug>-damage` cadono 5 test.
- **Test: `override.damageType` non cambia il conteggio dei passi di dado** (`alterStrike`, regole sintetiche): solo tipo → dado invariato (1d4, void); tipo + un upgrade di DamageDice → un passo (d6) e void; con l'aumento dell'oggetto → d6 (una volta) e void; override con dado e tipo → entrambi (d8, void); selettore di un altro Colpo → nessun effetto. Mutazione: contando il tipo come un upgrade cade il test.

## Correttivo dopo la revisione (3 BASSE)
1. **Costo dell'azione**: due azioni (non una), corretto nel report e nel commento di `strikeTraitToggles.ts`; la spesa singola resta com'e'.
2. **Test dalla riga del Colpo**: la Spada lunga non e' piu' un dato grezzo: Ghoul con la spunta accesa e la Spada lunga impugnata, la riga del Colpo resta `slashing` (e non `void`), con le fauci del Ghoul void a prova che la spunta e' accesa. Il test «senza la Ghoul Dedication» passa ora dall'elenco dei Colpi del pannello (`getEquippedStrikeItems`: nessun Colpo `granted-*`, solo il pugno, anche con la spunta accesa).
3. **Spesa con l'artiglio del Lucertoloide** (slug `claw`): dopo il Colpo con quell'artiglio la spunta si spegne (`strikeTraitTogglesSpentBy` e `spendSingleUseStrikeToggles`), entrambi gli artigli tornano `slashing`, il pugno non la spende.
4. Verifiche (3 fork, un comando per blocco): 21 test nel file; eslint e `check:delegato`: vedi il messaggio.

## Test (scritti prima: 7 rossi su 11)
[sf2FeverishEnzymes.test.ts](../../src/utils/sf2FeverishEnzymes.test.ts), 11 test, dalla riga del Colpo (`getStrikeLine`):
- spunta spenta: artiglio tagliente, fauci perforanti; accesa: void su artiglio e fauci (`damageText`);
- non sugli altri Colpi: pugno bludgeoning, fauci Razortooth piercing, Spada lunga; ambito per selettore (Lucertoloide: due artigli void);
- pannello: la riga c'e' (spenta) con la Dedication e il talento a livello 6; **sopra il livello** (livello 5) nessuna riga e, anche con il toggle rimasto nei dati, il tipo resta slashing;
- **archetipo gratuito spento**: la Ghoul Dedication in uno slot di classe (attiva: gli artigli ci sono, il test non passa per forza) e Feverish Enzymes in uno slot d'archetipo con l'archetipo gratuito spento: niente riga, niente effetto neanche col toggle rimasto; con l'archetipo gratuito acceso: riga e void;
- senza la Ghoul Dedication non ci sono artigli/fauci;
- **uso singolo**: artiglio e fauci spendono la spunta, il pugno no (`spendSingleUseStrikeToggles` null); dopo la spesa la spunta e' spenta, il tipo torna slashing;
- promemoria: su artiglio e fauci con la spunta accesa (testo EN/IT, nome «Enzimi Febbrili», senza bonus ne' dadi), non con la spunta spenta, non sul pugno.
Prova della mutazione: senza la lettura di `override.damageType` cadono 4 test.

## Comandi eseguiti (un comando per blocco, vitest `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=3`)
- Worktree `sf2-feverish-enzymes` gia' presente; `npm install`, `generate:pf2e-data`.
- `npx vitest run src/utils/sf2FeverishEnzymes.test.ts`: 7 rossi / 4 verdi prima del codice; poi 11/11.
- `npx vitest run situational granted strike weapon sf2 importCycles activeRules optional damage ghoul i18n archetypeLabels trait`: 136 file, 1405 test verdi (audit toggle e importCycles inclusi).
- `npx tsc -b`: 0 errori. `npx eslint` sui 6 file toccati: 0 problemi.
- `audit:effects`: 24 file, 153 test verdi. `check:delegato --allow`: vedi il messaggio.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda con Dedizione del Ghoul e Enzimi Febbrili (livello 6+): pannello situazionale con la riga «Enzimi Febbrili…»; accesa, i Colpi di artiglio e fauci mostrano danno da vuoto e, sul tiro di danno, compare la spunta «Enzimi Febbrili» col promemoria delle cure; aprendo la finestra dadi di un artiglio o delle fauci la spunta nel pannello si spegne (il pugno non la spende).

## Non verificato
- Nessun browser; suite completa non lanciata.
- «Cure dimezzate» e' un promemoria sul bersaglio (la scheda non ha un modello delle cure del bersaglio); il potenziamento con la sazieta' e' testo (nulla termina la sazieta').

## Advisor
**Una consultazione, PRIMA dell'approccio** (come chiede DELEGA.md). Ha cambiato: (1) il riuso del lettore degli override (aggiungere `override.damageType` a `overrideOf`) con la segnalazione immediata dei due file fuori elenco; (2) l'ambito per selettore (claw/jaws di qualunque Colpo, come Foundry) da dichiarare, con test negativi su pugno, spada e Razortooth; (3) una sola voce in `STRIKE_TRAIT_TOGGLES` con `weaponSlugs` riconosciuti dallo slug (`ruleSlug`) e non da un id scritto a mano, e il test «il pugno non spende la spunta»; (4) la riga dell'audit da togliere (non riclassificare); (5) il test dell'archetipo non tautologico (Dedication in uno slot di classe), il livello 5 e le prove dalla riga del Colpo, tutti rossi prima del codice; (6) la ricerca dei termini italiani esistenti.

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna.

# SF2 basse H1: livello dei talenti concessi (parte A)

## Esito
Fatto: 4 casi verificati, 3 corretti con test scritto prima (rossi, poi verdi), 1 già giusto. Branch `lavoro/sf2-basse-h1` (base `lavoro/seguiti-finali-2`), commit `4a2451f92` (Leap the Falls), `d041ad863` (Shield Block taumaturgo), `2f7c3cd77` (Reactive Strike).

## File e comportamento

| # | Punto | Livello a cui arriva la concessione | Esito |
|---|---|---|---|
| 1a | `fighterWarriorOfLegend.ts:46` Diehard | 1 (privilegio «Warrior of Legend», livello 1 nel JSON) | **Giusto, nessuna modifica** |
| 1b | `thaumaturgeImplement.ts:546` Shield Block | 1 / 5 / 15 secondo la posizione dello Scudo tra gli implementi | **Corretto** (livello salvato) |
| 2a | `exemplarImmanence.ts:318` Leap the Falls | quello del talento sorgente (≥ 2) | **Corretto** (livello salvato + concessione prima del livello) |
| 2b | `clericDomainSystem.ts:889` `want.level ?? 1` | 1 per tutti tranne Reactive Strike (9) | **Corretto**: Reactive Strike veniva concesso già a livello 1 |

**1a, Warrior of Legend.** `class-features/warrior-of-legend.json` ha `system.level = 1`; testo: «You gain Diehard as a bonus feat, but you become Doomed 2 whenever you take damage from your cursed weakness». Il privilegio è del livello 1 (la Dedica arriva al 2°, ma Diehard no), quindi `level: 1` è esatto; la concessione sparisce solo se si toglie Warrior of Legend (`!type`), non per livello. Nessuna modifica, i test esistenti (`fighterWarriorOfLegend.test.ts:20-32`) coprono presenza/assenza.

**1b, Taumaturgo Scudo.** `initiate-benefit-shield.json` (livello 1): «You gain the Shield Block general feat.» Il beneficio arriva con l'implemento: il primo al 1° livello, il secondo (Second Implement) al 5°, il terzo al 15° (`getMaxImplements`). L'effetto era già ben limitato (`hasImplement` taglia gli implementi oltre il tetto di livello e `ensureThaumaturgeShieldBlock` toglie il talento se `want` è falso), ma il livello salvato era sempre 1. Ora è `[1, 5, 15][posizione dello Scudo]`. Test: `thaumaturgeShieldBlock.test.ts` (5): primo implemento → 1; secondo → niente a 4, livello 5 a 5; terzo → niente a 14, 15 a 15; tornando sotto sparisce e resta idempotente; niente doppione se Shield Block è già preso a mano. Rossi prima del fix: secondo e terzo implemento (livello 1 invece di 5/15).

**2a, Leap the Falls.** `feats/class/exemplar/level-2/leap-the-falls.json`: «Immanence: You gain the Powerful Leap and Quick Jump skill feats». `getOwnedImbueFeats` usa il livello della definizione (2), non quello della voce salvata: un Leap the Falls preso al 4° livello concedeva Powerful Leap e Quick Jump già a livello 3 e li salvava a livello 2. Ora `ensureExemplarLeapFeats` concede solo se il livello della voce del talento sorgente ≤ livello del personaggio e salva quel livello (minimo 2). Test (`exemplarImmanence.test.ts`): talento preso a 4, personaggio a 3 → niente; a 4 → i due talenti con livello 4; riscendendo a 3 spariscono. Rosso prima del fix.

**2b, Rito/dottrine.** Letti `first-doctrine-warpriest` (1: Shield Block, Deadly Simplicity), `initial-creed` (1: Deadly Simplicity), `moderate-creed` (9: «You gain Reactive Strike as a cleric feat»), `vindicator` (1: Deadly Simplicity del Vindicator). `want.level ?? 1` è giusto per tutti tranne il Credo di Battaglia moderato: la voce era salvata con livello 9 ma veniva creata anche a livello 1-8 (rilevatori come `feats.some(f => f.featId === 'reactive-strike')` la vedevano). Ora il grant si crea solo se `(want.level ?? 1) <= livello` ed è tolto scendendo sotto. Test (`clericDomainSystem.test.ts`, 3): a 8 assente, a 9 presente con livello 9; da 9 a 8 sparisce, idempotente; Deadly Simplicity (livello 1) resta. Rossi prima del fix.

## Correttivo (revisione pf2e-reviewer: 2 medie + 2 basse)
Il livello della voce concessa era calcolato solo alla creazione: se la voce esisteva già restava col livello vecchio. Ora `ensureThaumaturgeShieldBlock` e `ensureExemplarLeapFeats` riconciliano: se una voce con `grantedBy` ha livello ≠ livello corretto, viene sostituita immutabilmente (stessa voce, `level` nuovo, nessun doppione); invariato il comportamento idempotente (stesso oggetto se non cambia nulla).
- **Media 1 (Shield Block)**: `thaumaturgeImplement.ts` (`grantLevel` calcolato sempre, riconciliazione se `want && has`). Scenario: Amuleto+Scudo a livello 5 (Shield Block a 5) → Scudo primo implemento a livello 3 → voce a livello 1, attiva.
- **Media 2 (Leap the Falls)**: `exemplarImmanence.ts` (riconciliazione delle voci concesse prima di aggiungere le mancanti). Scenario: Leap the Falls spostato dallo slot 4 allo slot 2 a livello 3 → Powerful Leap e Quick Jump a livello 2, attivi.
- **Bassa 3 (salvataggi vecchi)**: coperti dalla stessa riconciliazione (voce salvata a livello 1 con Scudo secondo implemento → 5; talenti Leap a 1 con sorgente a 4 → 4).
- **Bassa 4 (test)**: 5 test nuovi, rossi prima del fix (`thaumaturgeShieldBlock.test.ts`: riordino secondo→primo, primo→secondo con sparizione a 4, salvataggio vecchio; `exemplarImmanence.test.ts`: slot 4→2 a livello 3, salvataggio vecchio a livello 1). Un sesto test (sorgente spostata più in alto: a 3 spariscono, a 4 tornano a livello 4) era già verde e blocca la regressione.
- Verifiche: `vitest` dei 3 file (58 verdi), `tsc -b` e `eslint` sui 4 file toccati: puliti.

## Comandi eseguiti
- `npx vitest run src/utils/exemplarImmanence.test.ts` (24), `thaumaturgeShieldBlock.test.ts` + `thaumaturgeFeatRules.test.ts` (28), `clericDomainSystem.test.ts` + `classSpells.test.ts` + `classArchetypeDedication.test.ts` (105): verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 6 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "…"`: vedi sotto.

## Da ricontrollare nel browser
Nessuna schermata toccata.

## Non verificato
- Suite completa (compete al coordinatore). Nessun CSS toccato.
- **Fuori ambito, da segnalare:** `getOwnedImbueFeats` in `exemplarSpark.ts:60-69` usa `def.level <= livello` invece del livello della voce salvata: un talento «ikon» preso a un livello più alto resta attivo (immanenza, tratti, dadi) scendendo sotto quel livello. Ho corretto solo la concessione dei talenti di abilità in `exemplarImmanence.ts`; il resto richiede di toccare `exemplarSpark.ts`.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i granted-feat `ensureX` salvano un `level` fisso → un test generico che, per ogni `ensure*` che aggiunge voci con `grantedBy`, controlli che a livello (livello_della_voce − 1) la voce non esista e a livello_della_voce sì (stesso schema visto in B599 e in questi tre casi).

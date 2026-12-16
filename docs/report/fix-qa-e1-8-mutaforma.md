# Fix QA E1-8: la forma del Mutaforma

Rilievi di `docs/report/qa-e1-8.md` (branch `claude/qa-e1-8`), «Fuori lista» 2 e 3, più il seguito di `fix-qa-e1-7.md` sul menù della forma. Base: `origin/lavoro/migliorie-6`.

## Esito

Fatti i tre punti. **Due cose da vedere subito:**
- **Audit delle spunte:** è verde senza eccezioni nuove in `KNOWN_MISSING`, ma **ho cambiato il suo riconoscimento**: ora conta anche le spunte delle sotto-opzioni (`change-shape:animal`). Prima non le vedeva, e la riga del Mutaforma passava solo grazie al menù che ho tolto.
- **La Velocità della forma sostituisce quella del personaggio per tutti i nove tipi**, non solo per lo squalo (un Umano pipistrello mannaro cammina a 10 piedi). Se non si vuole: in `recalculateSpeed` togliere il ramo `ar.rule.force === true`.

**Il menù della forma è tolto** (punto c). Per rimetterlo: la riga `if (feat.id === 'werecreature-dedication') continue;` in `listFeatDailyPicks`, ma il menù andrebbe anche collegato a `getCurrentForm` e `changeShape`.

**Base aggiornata:** unita #332, ho portato `origin/lavoro/migliorie-6` in questo branch; l'unico conflitto era in `src/utils/featChoiceMigration.ts` (due passi di migrazione e i loro import) e l'ho risolto tenendo entrambe le righe. #332 era stata unita prima del mio ultimo commit di documentazione: la riga di `check:delegato` rimasta col segnaposto in `fix-qa-e1-8-inventore.md` è completata qui.

## File e comportamento

### a) Squalo in forma animale: sbagliava la scheda, la riga era giusta

**Fonti.** *Pathfinder Howl of the Wild*, tabella «Werecreature Types» (nel testo del manuale subito prima della pagina 77), riga *Wereshark*: «In your animal shape, you lose your land Speed and your Swim speed increases to 35 feet, and you gain the aquatic trait». Stesso libro, *Change Shape*: «You gain a movement speed, unarmed attacks, and potentially other abilities based on your werecreature type». Nel JSON della Dedizione la `BaseSpeed` di terra dello squalo animale vale 0, con `force: true`.

**Causa:** `recalculateSpeed` prendeva la più alta fra la Velocità della stirpe e quelle delle regole, senza leggere `force`.

**Ora** una `BaseSpeed` di terra con `force` sostituisce la Velocità della stirpe, anche se più bassa; fra più regole forzate vale la più alta. Con 0 i bonus non creano una Velocità (e ingombro, armatura e posture la lasciano a 0).

**Tutte le `BaseSpeed` con `force`** in `src/data/pf2e/` e `src/data/custom-items/` (script che legge ogni JSON): **10 regole in 4 file**. La prima stesura di questo report diceva che stavano solo nel Mutaforma: era **sbagliato** (una ricerca con un filtro che non trovava nessun file).

| File | Regole | Trattamento |
|---|---|---|
| `feats/archetype/werecreature/werecreature-dedication.json` | 5 (pipistrello 10; orso, coccodrillo, alce, ratto, tigre 25; cinghiale, lupo 30; squalo ibrido 15; squalo animale 0) | sostituiscono la Velocità |
| `feats/archetype/werecreature/animal-fleetness.json` | 3 (20; 35; 40, in forma animale) | sostituiscono la Velocità |
| `equipment/supramarine-chair.json` | 1: `min(20, nuoto)` con `in-the-chair` | **errata: `force` tolto** |
| `equipment/land-delvers-chair.json` | 1: la stessa | **errata: `force` tolto** |

**Le due sedie** (*Howl of the Wild*; `description`: «You increase your Speed to 20 feet or your swim Speed, whichever is lower»). È un aumento: con la sostituzione introdotta qui un Umano sulla sedia scendeva al valore del Nuoto (al massimo 20), o a 0 senza Nuoto. In `fixKnownRuleTypos` (`errataSystem.ts`, da cui passano le regole degli oggetti) la `BaseSpeed` con predicato `in-the-chair` perde `force`: vale di nuovo la più alta, come prima di questo lotto.

**Le sedie, altri due difetti che c'erano già** (soglia «zero rilievi», chiesti dal coordinatore):

a) **Il Nuoto del calcolo precedente.** La Velocità di terra si calcola per prima, e la formula `min(20, nuoto)` leggeva `character.speed.swim` salvato: una scheda nuova non saliva, un Nuoto cambiato valeva solo dal ricalcolo dopo. Scambiare l'ordine non si può (il Nuoto di alcune regole dipende dalla terra). `recalculateSpeed` ora fa **due passate**: le regole di terra che leggono un'altra Velocità aspettano; si calcolano terra e altre Velocità; poi quelle regole leggono le Velocità appena calcolate; se la terra è salita, le altre si ricalcolano una volta. La sedia dà una **base**: bonus di terra, armatura, posture e Ingombrato si applicano sopra, una volta sola (il Nuoto si legge senza i modificatori che ha anche la terra). Senza Nuoto non dà niente. Nei dati solo le due sedie leggono un'altra Velocità. **Decisione:** lo squalo mannaro in forma animale resta a 0 anche sulla sedia (la forma **sostituisce** la Velocità, la sedia è un aumento).

b) **La spunta accesa di partenza.** La regola generale c'è già ed è del lotto H2 (`lotto-h2-armature.md`): il «default acceso» vale per le spunte che cambiano CA dello scudo, Durezza o Ingombro dell'oggetto (`itemToggleStats.ts`, `getItemToggleRows`), e per gli altri oggetti «il default acceso va deciso **oggetto per oggetto** sulla description, non qui». Decise ora le **due sedie, accese** (deciso con l'advisor): una sedia indossata è quella su cui si sta seduti, la spunta si può togliere (`off:in-the-chair`, come per il Calderone) e dopo l'errata può solo alzare la Velocità. Sono in un elenco esplicito (`DEFAULT_ON_BY_DESCRIPTION`), valgono solo con la sedia indossata e solo se i dati hanno `value: true`. **Gli altri 13 oggetti con `value: true` restano spenti apposta**, in attesa della stessa decisione uno per uno (luci, stati dell'oggetto, danni dell'arma, resistenze: elenco nel report di H2); non li ho toccati. Lo stesso valore in talenti, retaggi e privilegi non passa da questa funzione.

| Sedia | `description` | Accesa di partenza | Test |
|---|---|---|---|
| Supramarine Chair | «You increase your Speed to 20 feet or your swim Speed, whichever is lower» (funziona come una *Wheelchair*) | sì | `speedChairs.test.ts` (sette casi), pannello montato |
| Land-delver's Chair | la stessa frase (funziona come una *Traveler's Chair*) | sì | `speedChairs.test.ts` (sette casi) |

**Estensione, una riga per tipo.** Il testo del manuale dice «You gain a movement speed»: non dice «replaces». La base per sostituire è la tabella, che dà al pipistrello 10 piedi e allo squalo ibrido 15 (meno di qualunque stirpe: come «la più alta» non servirebbero mai), insieme al `force` dei dati.

| Tipo | Regola (`description` e tabella) | Terreno in forma | Test (`WerecreatureShape.dom.test.tsx`) |
|---|---|---|---|
| Pipistrello | «10 feet, fly 15 feet» | 10 al posto di quello della stirpe | Umano, animale e ibrida: 10 |
| Orso | «25 feet» | 25 | Elfo (30), animale: 25 |
| Cinghiale | «30 feet» | 30 | Nano (20), animale: 30 |
| Coccodrillo | «25 feet, swim 15 feet» | 25 | stessa regola di Orso (un solo blocco nei dati); nessun caso suo sulla Velocità |
| Alce | «25 feet» | 25 | idem |
| Ratto | «25 feet» | 25 | idem |
| Tigre | «25 feet» | 25 | idem |
| Lupo | «30 feet» | 30 | Nano, ibrida: 30; con Animal Fleetness in forma animale 40 |
| Squalo | ibrida «15 feet, swim 25 feet»; animale: perde il terreno, nuoto 35 | ibrida 15, animale 0 | 15 e 0; con Fleet 20 e 0; Ingombrato 0; con Animal Fleetness 0 e nuoto 45 |

*Animal Fleetness* («the Speeds granted by that shape increases by 10 feet»): anche le sue regole di terra hanno `force`; per lo squalo non ne ha, quindi resta 0.

**Lo 0 a schermo:** l'intestazione (`formatSpeedLine`, `StatsHeader`), la scheda mobile e la stampa scrivono la Velocità di terra senza saltare lo zero; provati la riga di `formatSpeedLine` e la stampa («0 m»).

**Finestra:** tolto il «+» davanti alle Velocità, nelle carte dei tipi e nella scheda «Trasformazione»: sono le Velocità della forma, non bonus.

### b) Un solo stato, un solo lettore

- **Stato salvato:** la spunta del pannello (`activeToggles`: `change-shape:animal` o `change-shape:hybrid`). È l'unico posto che già alimentava Velocità, Crescita Terribile e le forme di Beastkin e Anadi.
- **Lettore unico:** `getCurrentForm` (finestra, Colpi, riepilogo).
- **Scrittori:** le spunte (`setSituationToggle`) e i pulsanti della finestra (`changeShape`, che passa dallo stesso scrittore: una forma alla volta; Crescita Terribile si spegne lasciando la forma animale).
- **Schede salvate** (`migrateWerecreatureShape`, a ogni ricalcolo, la seconda volta non fa niente): la forma salvata dalla finestra (`currentForm`) o dal vecchio menù (`choiceMap` del talento) diventa la spunta, e il vecchio valore si cancella. **Se i posti non concordano vale il menù, poi la spunta, poi la finestra**, cioè quello che la scheda di prima mostrava: le regole leggevano la scelta del menù **prima** della spunta (`choiceOptions` in `atomOutcome`, `activeRules.ts`), tanto che la spunta spariva dal pannello; la finestra dava solo i Colpi.
- `setArchetypeType` e la scelta del tipo dallo slot non scrivono più in `currentForm` la forma letta (`savedWerecreatureState`): altrimenti spegnendo la spunta tornava.
- **Pannello:** con la forma ibrida accesa la spunta «Forma animale» **spariva** per i tipi senza regole solo animali (per esempio il lupo): la regola dice «ibrida o animale» e il controllo si fermava alla prima vera. C'era anche prima, ma senza menù era l'unica strada dal pannello. Ora il pannello elenca tutte le forme che la regola nomina (modifica solo in `collectSituationalEffects`, non nel valutatore dei predicati). Nei dati di talenti, retaggi e privilegi nessuna regola mette un atomo `change-shape:` sotto `not` o `nor` (17 file che lo usano, controllati).
- I pulsanti della finestra e le forme di Beastkin e «Hybrid Shape» restano.

**Colpi:** con un solo stato si attivano insieme le regole `Strike` della Dedizione e la tabella scritta a mano: gli identificativi coincidono e ogni tipo ha una carta per attacco (due per orso, tigre e ratto), provato per tutti i tipi.

**Altri lettori controllati** (`git grep` di `werecreatureArchetype`, `currentForm`, `getCurrentForm`, `changeShape`): finestra, `grantedUnarmedStrikes` (via `getUnarmedStrikes`), `activeRules` (usa il solo tipo), `featDailyPicks`, `featPlanChoices`, `featChoiceMigration`, `dropRemovedWerecreatureChoices` (invariato: tolta la Dedizione cancella tipo e forma). `ClassModalHost` e la pagina della scheda ricalcolano dopo ogni modifica.

### c) Il menù della forma: tolto

Deciso con l'advisor. Dopo b) il menù tra le «Opzioni dei talenti» mostrerebbe lo stesso stato delle due spunte, nello stesso pannello: è il doppione che la regola dell'utente esclude. Le spunte devono restare (Beastkin, Anadi), quindi tolto il menù, solo per la Dedizione del Mutaforma.

Di conseguenza due righe della prova attesa nel brief («il menù mostra la forma», «animale dal menù») non esistono più sullo schermo: al loro posto ci sono la prova che il menù non c'è, che le spunte restano con una forma accesa, e che la scelta salvata dal vecchio menù diventa la spunta.

**Audit** (`situationalToggleCoverage.audit.test.ts`): confrontate le 523 righe prima e dopo il nuovo riconoscimento (`TOGGLE_AUDIT_OUT`): cambia solo `werecreature-dedication|change-shape`, da mancante a presente. Aggiunto un caso: tolte le spunte della forma, la riga torna mancante.

**`docs/MAPPA-APP.md`:** completata la riga `BaseSpeed` con `force` e con lo stato unico della forma.

## Test visti rossi prima del fix

- `WerecreatureShape.dom.test.tsx` (montati: finestra e pannello sulla stessa scheda): **17 rossi su 28** prima della correzione. Gli 11 verdi sono controlli: i Colpi per tipo (otto casi), due Velocità che «la più alta» dava già giuste e il livello. Il primo avvio era rosso per un mock sbagliato del test, corretto prima di contare.
- Dopo la prima correzione è rimasto rosso «da una forma all'altra» (la spunta che spariva nel pannello): verde dopo la modifica in `collectSituationalEffects`.
- L'ordine «menù, spunta, finestra»: **1 rosso su 28** con l'ordine di prima, poi verde.
- Il caso sullo 0 a schermo e in stampa è stato scritto **dopo** il codice: non visto rosso.
- Il caso nuovo dell'audit non è stato lanciato col vecchio riconoscimento; la riga era mancante nel confronto qui sopra.
- `speedChairs.test.ts` (dopo la revisione di #333): **4 rossi su 6** prima dell'errata, per le due sedie (Umano con Nuoto 20 sceso a 20; Umano senza Nuoto a 0); verdi i due casi del Merfolk (5 → 20), che restano verdi dopo.
- Nuoto corrente e spunta di partenza: `speedChairs.test.ts` riscritto (le prime sei prove salvavano il Nuoto o accendevano la spunta a mano, e non potevano vedere questi due difetti) e `SituationalEffectsPanel.chair.dom.test.tsx`: **9 rossi su 15** prima della correzione (primo ricalcolo, Nuoto salvato vecchio, bonus, spunta accesa di partenza, pannello); verdi i controlli (Umano, sedia non indossata, squalo).
- **Test riscritti perché è cambiato il requisito:** `WerecreatureNoType.test.tsx` (quattro casi chiedevano il menù); `werecreatureArchetype.state.test.ts` (dopo `changeShape` chiedeva `currentForm`; lo stato ora è la spunta).

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| Gruppo di test del Mutaforma, Velocità, scelte dei talenti, spunte e import (`maxForks=2`), dopo la prima correzione | 71 file: 7 rossi (cinque attesi, i due analizzati sopra), 2518 passati, 11 saltati |
| Dopo la richiesta del coordinatore, **un file alla volta** con `maxForks=1`: i 4 file che erano rossi, `direGrowth`, `situationalEffects`, `importCycles`, `i1Colpi` e altri 29 file di spunte, pannello, scelte, archetipi, Velocità, fixture QA e letture di `feats` | tutti verdi |
| ESLint sui file toccati | 0 errori (un avviso `capitalizeFirst` nella finestra, che c'era già) |
| Con il PC libero: `npx tsc -b` | 0 errori |
| `npm run lint` | 0 errori, 62 avvisi (il limite è 62) |
| Gruppo di test dell'area, tutto insieme, sul codice finale (`maxForks=2`; compresi Inventore, blocco statistiche e armi specifiche dopo l'unione di #332) | 97 file, 2834 passati, 11 saltati |
| `npm run test:guardie` | **test:guardie: esito** tutto verde in 174 s (63 file, 3694 passati e 11 saltati; audit 9 file, 78; isolati 1 file, 2) |
| `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`) | verde VERDE alla consegna: 15 file cambiati, `tsc -b` 0, ESLint 0 su 12 file, 20 file di test verdi |
| Correzioni dopo la revisione di #333 (il coordinatore faceva i controlli completi: **solo file singoli, `maxForks=1`**): `speedChairs`, `recalcMovementSenses`, `WerecreatureShape`, `featOptionPicks`, `situationalToggles`, `situationalRowNames`, `qaFixtures`, `importCycles`, `errataSystem`, `errataArcaneLocomotion`, `flatModifierTypeErrata`; ESLint sui tre file toccati | tutti verdi; ESLint 0 errori (un avviso in `errataSystem.ts` su una riga non toccata) |
| **Controlli finali**, con il PC libero, dopo l'unione di #331 e le due correzioni delle sedie: gruppo di test dell'area (`maxForks=2`) | 82 file, 2569 passati, 11 saltati |
| `npx tsc -b` | 0 errori |
| `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`) | VERDE: 19 file cambiati, ESLint 0 su 16 file, 24 file di test verdi |
| `npm run test:guardie` | **test:guardie: esito** tutto verde in 177 s (63 file, 3694 passati e 11 saltati; audit 9 file, 78; isolati 1 file, 2) |
| `npm run lint` | 0 errori, 62 avvisi (il limite è 62) |

Non eseguiti in locale, come da brief: suite completa, audit completo degli effetti, build.

## Checklist

1. **Test rosso prima del fix:** sì, con le eccezioni scritte sopra.
2. **Stringhe in entrambe le lingue:** non applicabile (nessun testo nuovo).
3. **Nomi inglesi nell'interfaccia italiana:** nessuna riga nuova; le Velocità restano in metri.
4. **Slug e `_id`:** sì, la voce della Dedizione si riconosce con `featIdMatches`; il test montato salva il talento per `_id`.
5. **Livello:** sì, Dedizione sopra il livello: niente forma sulla scheda, risalendo torna.
6. **Righe inerti nel pannello situazionale:** sì, tolto il doppione; la spunta che ora resta visibile attiva davvero la forma.
7. **Dati calcolati non salvati nell'inventario:** non applicabile.
8. **Desktop e mobile:** stessi componenti; righe in «Da ricontrollare nel browser».
9. **Doppia applicazione:** sì, i Colpi della tabella e quelli delle regole non si raddoppiano (provato per tipo); la Velocità passa da un solo punto.
10. **Il report dice quello che fa il codice:** sì.
11. **Regola dal manuale:** sì, frasi qui sopra.
12. **Advisor:** sì (vedi «Advisor»).
13. **Estensione ad altri oggetti:** sì, tabella per tipo e *Animal Fleetness*.
14. **Test di tutta l'area:** sì (vedi «Comandi eseguiti»).
15. **Tutte le strade dello stesso dato:** sì: forma (finestra, spunte, vecchi salvataggi, Colpi, Velocità, Crescita Terribile); Velocità 0 (ingombro, bonus).
16. **Collisioni e doppioni:** sì: `change-shape:` è condiviso con Beastkin, Anadi e Kitsune (una forma alla volta, come prima); tolta la Dedizione, la forma ibrida di un Beastkin resta.

## Da ricontrollare nel browser

A 1440 e a 375, Umano con la Dedizione del Mutaforma:
1. Scelto «Ibrido» nella finestra: nel pannello «Forma ibrida» è accesa, «Forma animale» c'è ed è spenta; Velocità e Colpi della forma.
2. Con la spunta «Forma animale» accesa la finestra segna «Animale»; spenta, torna «Umanoide».
3. Fra le «Opzioni dei talenti» non c'è il menù della Dedizione.
4. Squalo in forma animale: Velocità di terra 0 m nell'intestazione e Nuoto 10,5 m; in forma ibrida 4,5 m e 7,5 m. Con velocità 0 controllare l'intestazione e la stampa.
5. Pipistrello in forma: 3 m a terra e 4,5 m in volo.
6. Una scheda salvata con la forma accesa dalla finestra o dal vecchio menù: si apre con la spunta accesa.
7. Merfolk con la Supramarine Chair indossata: Velocità 6 m con la spunta accesa nel pannello; tolta, 1,5 m, e resta tolta ricaricando.

## Non verificato

- Nessuna prova nel browser.
- Suite completa, audit completo degli effetti, build.
- Coccodrillo, alce, ratto e tigre: nessun caso proprio sulla Velocità (stessa regola dell'orso).
- Un personaggio Beastkin con la Dedizione: le due forme ibride, che il manuale dice separate, condividono la stessa spunta, come prima.

## Seguiti (non toccati)


- La finestra del Mutaforma scrive le Velocità dalla tabella a mano: con *Animal Fleetness* mostra quelle senza il +10, che invece la scheda applica. Per lo squalo in forma animale non mostra «terra 0».

## Decisioni richieste

Nessuna in sospeso. Da confermare, se si vuole: la sostituzione della Velocità per tutti i tipi e il menù tolto (come annullarli è scritto in «Esito»).

## Lezione nuova / Candidato hook

- **Candidato hook:** `Edit` con `new_string` che finisce con uno spazio → lo spazio si perde. La lezione c'è già (`docs/lezioni/modificare-file.md`); è ricapitata due volte in #332. Rimedio: chiudere `old_string` e `new_string` su un carattere che non sia uno spazio. È successo anche con un a capo: togliendo un import si sono unite due righe (`featDailyPicks.ts`).
- **Candidato hook:** `Grep` con `glob` a graffe che risponde «nessun file» → non aver cercato. La lezione c'è già (`docs/lezioni/shell-comandi.md`); ripetuto qui, e ha prodotto la frase sbagliata sul `force`. Rimedio: ripetere senza glob o leggere i JSON con uno script.

## Advisor

Consultato **quattro volte** per questo lotto.
1. **Prima del codice:** stato unico in `activeToggles` con lettore e scrittore unici; menù nascosto; controllare i Colpi doppi, il ricalcolo e il livello; per lo squalo leggere se `force` vale per tutti i tipi, e far reggere lo 0 ai bonus. Aveva proposto per i vecchi salvataggi «spunta, menù, finestra» e dato le spunte per sufficienti all'audit: **sbagliate tutte e due** (vedi sotto). Contava tre consultazioni per #332; il registro delle chiamate ne mostra due.
2. **Con 7 rossi** (l'audit contraddiceva il suo consiglio): tenere il menù nascosto e correggere il riconoscimento dell'audit, confrontando le righe prima e dopo; correggere la spunta che spariva solo dove il pannello raccoglie gli stati richiesti.
3. **A lavoro committato:** leggere l'ordine di `atomOutcome` (ha rovesciato la regola per i vecchi salvataggi), seguire lo 0 fino allo schermo, cercare atomi di forma negati, togliere i segnaposto dai report.
4. **Sulle due correzioni delle sedie:** due passate invece di scambiare l'ordine, con la seconda che sostituisce la prima (niente voci doppie né modificatori contati due volte); decidere il caso dello squalo; test su schede mai ricalcolate; accendere di partenza solo le due sedie, con un elenco esplicito e senza toccare le righe che cambiano i numeri dell'oggetto.

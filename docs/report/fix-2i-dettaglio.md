# Lotto 2I «DetailModal, meccanico» (ondata 2, giro 2)

## Esito
Fatto: T10, T11, T12, T13 e T28. Branch `claude/fix-2i-dettaglio` da `origin/lavoro/migliorie-6` `4ebf2b704`, un commit per causa. Nessun subagente. **`DetailModal.tsx` non è stato toccato:** 2J lo trova com'era sulla base.

## File e comportamento
- `InventorModal.tsx`: la tendina «Arma base» dell'innovazione scrive la categoria tradotta (`weaponProficiency.*`): «Accetta (Marziale)».
- `EsotericPolymathModal.tsx`, `WitchModal.tsx`, `FeatsPanel.tsx`: tratti, tradizione, rarità e il `title` del costo del talento passano da `localizeTrait` / `actions.*`. Erano queste le righe che l'audit attribuiva a «DetailModal»: il file `DetailModal.tsx` usava già `localizeTrait`.
- `ChampionModal.tsx` + `traitLabel.ts`: le opzioni del tratto del servitore (Forma Celestiale e Immonda) sono etichette. Rese in `TRAIT_IT`, già presenti nell'app: Arconte (`translations.ts`, glossario), Angelo (testi italiani «tratto angelo»), Azata invariato. Immondi: Diavolo, Demone e Daemon (glossario; vedi «Dopo la revisione»). Le sei voci in `TRAIT_IT` valgono per ogni distintivo di tratto.
- `saveDegreeUpgrades.ts` (con `DesktopCharacterLayout.tsx` e `MobileCharacterSheet.tsx`): `describeSaveAdjustment(adj, t, language)` traduce i nomi con `localizeSourceName`. `adj.sources` resta in inglese, perché lo legge la finestra del tiro, che traduce da sé.
- `ImpulseDetailModal.tsx`: `aria-label` col nome mostrato; l'elemento dell'azione base è tradotto.
- `it.ts` `ui.profShort`: «Prof» → «Comp», la resa già usata (`stats.proficiency`). La chiave è letta anche dalla scomposizione di `SpellsPanel`. Tolta da `IDENTICHE_VOLUTE`.
- `traitLabel.ts` (T28): in inglese `localizeTrait` rende sempre l'etichetta («Deadly d10»); lo slug solo con `capitalizeEn = false` (nessun chiamante oggi). I chiamanti non cambiano.

## Chiavi: prima → dopo
`testoIt.known.ts`, 172 righe tolte (le assegnazioni vengono dallo script del piano):

| causa | righe | prima → dopo |
|---|---|---|
| T10, «… (martial/simple/advanced/unarmed)» | 98 | note → tolte |
| T11, tratti e rarità grezzi (26 in `DetailModal`, `uncommon` e `action` in `FeatsPanel`) | 28 | note → tolte |
| `ARCANE`, `DIVINE`, `OCCULT`, `PRIMAL` (non erano di T11: stessa riga di `WitchModal`; **2J non le troverà più**) | 4 | note → tolte |
| T12, blocco `SurvivalHeader` | 27 | note → tolte |
| T13, blocco `ImpulseDetailModal` (14) e «Prof +#» | 15 | note → tolte |
| `inglese\|free` e `inglese\|reaction` (blocco `Icon`): il secondo caso era il `title` del pannello talenti | 2 | 2 casi → 1 (campione invariato) |

`testoItEn.known.ts`, T28: le 9 righe `tratto-slug|*` tolte (ActionDetailContent 12, BaseActionCard 5, BlastCard 5, BrowseItemDetailBody 5, BrowsePage 1, DetailModal 49, ImpulseDetailModal 15, ImpulseElementGroup 10, ItemActivationsSection 7 casi → 0) con la costante `TRATTI`. `KNOWN_CASES` di entrambi deriva dalle righe.

`testoIt.eccezioni.ts`: aggiunta in `FRASI` la frase «Gatto a Nove Code» (plurale di «coda»), che la nuova resa «(Marziale)» faceva vedere come «Code» inglese. Nessun'altra modifica sotto `src/audit`. Nessuna fotografia riscritta.

## Comandi eseguiti (con risultato)
- Prove nuove prima dei fix: rosse. Dopo: verdi.
- 50 file di test collegati (tratti e componenti toccati): verdi. Il primo giro ha trovato 3 vecchie prove sullo slug inglese, riscritte.
- `testoIt` e `testoItEn` completi: inglese verde; italiano con 1 difetto nuovo («Code») e 2 conteggi, corretti.
- `testoIt` completo dopo la correzione: verde (12 prove, 1 saltata). Il codice consegnato è quello di quel giro (una prova in `TRAIT_IT` per i tratti immondi è stata ritirata).
- Sul codice consegnato: prove del lotto e `traitLabel` 28 verdi; campione di `testoIt` e `testoItEn` 17 verdi e 4 saltati; eslint 0.
- Altri 221 file di test dei chiamanti di `localizeTrait`: 220 verdi; 6 prove rosse in `SpellsPanel.spellshapeEffects.dom.test.tsx` si aspettavano lo slug inglese nel titolo del tiro e in «+water»: riscritte su C2, file 25/25 verde.
- `situationalNoChange.test.ts` (dentro quel giro): identico al riferimento.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): area, residui, i18n, `tsc -b` 0 errori, eslint 0 su 19 file, fixture QA, 18 file di test verdi. L'unico KO erano le sezioni di questo report.
- test:guardie: esito verde (63 + 12 + 1 file; 3.870 test, 11 saltati; circa 5 minuti).
- `npm run audit:effects` (`maxForks=2`): 61 file, 686 test verdi, 5 saltati (13 minuti).

`docs/MAPPA-APP.md`: aggiornata la riga «Tratti» (inglese come etichetta; `TRAIT_IT` arriva alle righe del pannello situazionale).

## Checklist
1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in entrambe le lingue: sì; nessuna chiave nuova, cambiato solo il valore italiano di `ui.profShort`.
3. Nomi inglesi nell'interfaccia italiana: sì per le cause del lotto; i resti visti sono in «Non verificato».
4. Slug e `_id`: n.a., nessun rilevatore o registro nuovo.
5. Livello: n.a., solo testo (le prove usano la soglia 18 del Campione).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì; i title dei tiri salvezza passano da una funzione comune, con i due lettori aggiornati.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; conteggi presi dal diff (172 righe italiane, 9 inglesi).
11. Regola dal manuale: n.a., nessuna regola di gioco cambiata.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì; riscritte sulla regola C2 le prove in `traitLabel.test.ts` (3), `ClassModalsCr13Texts.test.tsx` (1), `SpellSlotIcons.test.tsx` (1) e `SpellsPanel.spellshapeEffects.dom.test.tsx` (6), che fissavano lo slug in inglese.
15. Tutte le strade dello stesso dato: sì; lettori di `describeSaveAdjustment` (desktop, mobile) e della finestra del tiro (`saveSourceLabel`, già tradotta); `localizeTrait` cambia solo l'inglese per tutti i chiamanti (schede, Sfoglia, GM, stampa, tiri).
16. Collisioni e doppioni: sì; nessuna chiave React o di deduplica cambia (le `key` restano lo slug).

Altri lettori controllati: `describeSaveAdjustment` (2), `staticSaveDegreeRules` e `saveRollDegree`, `ui.profShort` (`ImpulseProficiencyHeader`, `SpellsPanel`), chiamanti di `localizeTrait` (nessuno confronta il risultato con lo slug).

## Test visti rossi prima del fix
Tutti in `src/components/desktop/lotto2iDettaglio.dom.test.tsx`:
- › T10 › è nella lingua dell'interfaccia
- › T11 › repertorio esoterico; strega; catalogo del pannello dei talenti (la prima versione di quest'ultima passava a vuoto, riscritta e rivista rossa)
- › T12 › il privilegio ha il nome italiano
- › T13 › aria-label; azione base; «Comp»
- › T28 › localizeTrait; il dettaglio di un'azione in inglese; tratto del servitore (en e it)

«anche le fonti che non sono privilegi di classe hanno un nome italiano» è nata dopo il fix: copre le fonti che usano la stessa funzione, e non è mai stata rossa.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
A 1440 e 375 px:
- Inventore con innovazione d'arma, scheda «Innovazione»: la tendina «Arma base» con «(Marziale)» / «(Semplice)»; le voci lunghe non allargano la finestra.
- Bardo, Esoteric Polymath, «Aggiungi incantesimo»: i tratti accanto ai nomi sono italiani e la riga non va a capo male.
- Strega: tradizione e rarità del patrono (panoramica e scheda Patrono).
- Pannello Talenti, catalogo: rarità «Non comune» e `title` del costo.
- Campione 18 con Forma Celestiale: tendina del tratto del servitore.
- Tiri salvezza: `title` (desktop) e «privilegi dei tiri salvezza» (telefono) con i nomi italiani.
- Impulsi: intestazione «Comp» e dettaglio di un'azione base («Generale»).
- In inglese: tratti con la maiuscola nelle schede, in Sfoglia e nei dettagli dove il CSS non metteva le maiuscole.

## Non verificato
- Nessuna prova nel browser. `lingua-layout-noti.json` e `flussi-noti.json` non toccati. Il controllo di lingua nel browser non l'ho provato.
- Nei title dei tiri salvezza il ripiego `'Class feature'` (classe assente da `FEATURE_NAMES`) resterebbe inglese.
- Grezzi visti nel codice, fuori dalle mie righe e lasciati com'erano: `ChampionModal.tsx` «tratti dell'attore» (`actorTraits.join`, riga nota «celestial, fiend», per 2J); `InventorModal.tsx`, tratti degli attacchi del costrutto; `KineticistImpulseBrowser.tsx` e `KineticistJunctionBrowser.tsx` (`traits.join`); `WeaponOptionsModal.tsx`, etichetta del tratto scelto; `ExemplarModal.tsx`, che in inglese scrive di proposito lo slug in due tendine (nessuna riga di `testoItEn`).

## Dopo la revisione (0 alte, 0 medie, 2 basse: corrette)
1. L'omografa `code` spegneva «code» in tutto l'audit: tolta, al suo posto la frase intera in `FRASI`.
2. Tendina del servitore immondo: `devil`, `demon`, `daemon` in `TRAIT_IT` (prova in `lotto2iDettaglio.dom.test.tsx`, vista rossa in italiano). Merge di `origin/claude/fix-2g-condizioni` (`051f351c9`) senza conflitti: le due righe «Avvocato del Diavolo…Devil» restano tolte (le ha tolte 2G).

Sul codice unito: prove del lotto e di 2G 242 verdi; `testoIt` e `testoItEn` completi verdi (20, 1 saltata); `test:guardie` e `check:delegato` (base `origin/claude/fix-2g-condizioni`) nel messaggio al coordinatore. `audit:effects` intero non rilanciato dopo il merge.

## Decisioni richieste
Nessun termine nuovo.

## Advisor
2 consultazioni. La prima: i file del brief non erano i punti veri di T11, T12 localizza nella funzione comune, T28 cambia solo `localizeTrait`, ordine delle verifiche. La seconda, a PR aperta: lanciare i test degli altri chiamanti (trovate le 6 prove vecchie) e `situationalNoChange`, leggere `MAPPA-APP.md`, completare il report.

## Candidato strumento
L'audit del testo attribuisce a `DetailModal` i testi dei modali montati dentro, e i file «probabili» del piano erano sbagliati per T11 → scrivere in `audit-out/testoIt.json` anche il componente più interno e il selettore dell'elemento.

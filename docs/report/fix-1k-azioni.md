# Lotto 1K: azioni e Beastkin (N13, N18)

## Esito

**Fatto.** N13 (BE-15, BE-16, tre chiavi K16) e N18 (BE-12) chiuse; le due voci dei flussi vanno tolte dopo il giro nel browser. Branch `claude/fix-1k-azioni` (base `lavoro/migliorie-6`, 5286114a9), PR in bozza verso la base; ultimo commit di codice dell'app ab5e12696 (dopo la revisione della #376; poi solo un test e il report).

## Chiavi: prima → dopo

| Elenco | Chiave | Prima | Dopo |
|---|---|---|---|
| BG `backgroundHeritage.known.ts` | BE-12 (3 regole del Beastkin) | aperta | tolta |
| BG | BE-15 (6 Doni Stagionali + 35 azioni di background: 41 chiavi) | aperta | tolta |
| BG | BE-16 (4 azioni Surki) | aperta | tolta |
| K16 `k16Occorrenze.known.ts` + `k16OccorrenzeGruppi.ts` | `concessione:hunt-prey` | 1 | gruppo tolto |
| K16 | `concessione:shift-immanence` | 1 | gruppo tolto |
| K16 | `concessione:energy-shot` | 1 | gruppo tolto |
| FL `flussi-noti.json` | le 2 voci `mutaforma-tipi` | aperte | **non toccate**: da togliere dopo il giro nel browser |

Le due voci dei flussi che devono sparire:
- `mutaforma-tipi@1440|Beastkin con la Dedizione: due forme ibride separate (C10)|…due comandi distinti`;
- `mutaforma-tipi@1440|Beastkin senza Dedizione: la sua forma ibrida si può scegliere|…`.

## File e comportamento

### N13
- `utils/featGrantedActions.ts`:
  - `getBackgroundGrantedActionNames` (nuovo);
  - i 4 atomi `evolution:*` in `EVOLUTION_ACTIONS_READ`;
  - `avenger` e `divine-spark-and-ikons` tra i privilegi le cui azioni entrano nella lista; la Via dello Spellshot si legge con `getGunslingerWay` (`getChosenClassFeatures` non la conosce, e non l'ho allargata: cambierebbe tutte le regole lette).
- `scripts/generate-pf2e-data.mjs`. **Perché serve:** le azioni «Seasonal Boon» stanno nel pacchetto delle azioni d'avventura, che il generatore non include per intero: senza il loro nome in elenco la scheda non le può mostrare. L'elenco ora si chiama `ADVENTURE_ACTIONS_GRANTED` (talenti e background). **Che cosa cambia nel blob:** categorie invariate; `actions` passa da 594 a 600 file; circa +4,9 KB su 28,1 MB (+0,02%). Detto al coordinatore prima del push.
- `data/i18n/actions.it.json`: 6 nomi «Dono Stagionale (nome del background)» (schema già approvato) e le 6 descrizioni italiane. Le altre 35 azioni avevano già nome e testo.
- Azione passiva di background (oggi solo Host Spirit, background Ospite Volontario): senza icona né costo nel pannello, nel dettaglio e in stampa; non risponde al filtro per costo (`ActionsPanel`, `DetailModal`, `DesktopCharacterLayout`, `PrintPage3`, `printActions`). Prima di questo lotto non compariva. Vale **solo** per la cartella `actions/background/`: le altre azioni passive restano come prima (vedi «Seguiti»). La carta compatta è un `flex` con `gap`, senza colonne: senza icona il nome parte da sinistra (letto in `desktop.css`, non visto a schermo). La stampa emette ancora `data-cost`, che nessuna regola di `print-sheet.css` usa.

### N18
- La forma ibrida naturale del Beastkin ha una spunta sua, `change-shape:natural-hybrid`, «Forma ibrida (Bestiale)» (approvato dall'utente 2026-11-29, in glossario). Spenta di partenza, come la «Forma di ragno» di 1I.
- La riga viene dal `RollOption` dell'eredità: c'è anche senza Dedizione e senza regole numeriche. Con la Dedizione la «Forma ibrida» del Mutaforma viene prima (il pannello ordina per atomo, per questo il nome dell'atomo).
- `data/errataSystem.ts` (`toBeastkinShape`): le Fauci valgono in tutte e due le ibride; Animal Swiftness e Dire Form solo in quella naturale. Werecreature Dedication, Special (*Howl of the Wild*): «If you're a beastkin, you can use unarmed attacks from your hybrid shape while you're in your werecreature hybrid shape. These forms are otherwise separate.»
- Schede salvate: un Beastkin con la vecchia `change-shape:hybrid`, senza nessuna voce di Dedizione (nemmeno sopra il livello) e senza Hybrid Shape, passa alla spunta naturale. Con la Dedizione la spunta salvata resta quella del Mutaforma (che dà anche le Fauci del Beastkin, come prima).
- Togliendo la Dedizione, un Beastkin che era in forma ibrida resta nella propria.
- Il pulsante «umanoide» della finestra del Mutaforma spegne anche la forma naturale. La finestra, in forma naturale, mostra «umanoide»: è la forma del Mutaforma.
- Con la Dedizione sopra il livello e la `change-shape:hybrid` ancora accesa, la riga «Forma ibrida» resta per poterla spegnere.
- «Cambiare Forma» ha il tratto primevo anche in stampa (prima solo nel dettaglio del pannello).

## Dopo la revisione della #376 (1 media, 2 basse: tutte corrette)

Commit di codice: ab5e12696. File: `utils/outskirtDwellerBoon.ts` (nuovo), `utils/situationalEffects.ts`, `utils/featGrantedActions.ts`, `data/pf2e-loader.ts`.

**Doppia applicazione:** nessun altro produttore del bonus («Effect: Seasonal Boon (Outskirt Dweller)» non è nella libreria degli effetti). **Sul tiro vero** (`getInitiativeCheck` + `applyArmedModifiers`, la strada di `useInitiativeRoll`): al 7° la spunta accesa dà +3; con un bonus di stato +1 già sulla scheda aggiunge 2, con +4 niente. Questi tre casi sono aggiunti dopo il codice, **non visti rossi**.

1. **Media, Dono Stagionale di Abitante della Periferia:** modificatore opzionale di stato sul solo tiro d'iniziativa, «Dono Stagionale (Abitante della Periferia)», offerto solo con quel background (`utils/outskirtDwellerBoon.ts`, una riga in `listAllOptionalRollModifiers`). Valore dal livello, come l'effetto di Foundry «Effect: Seasonal Boon (Outskirt Dweller)» (`campaign-effects/season-of-ghosts/`): 1-3 +1, 4-6 +2, 7-9 +3, dal 10° +4 (ai confini vale la stagione nuova, decisione del coordinatore). «Una volta per stagione» e il bonus agli alleati restano nel testo.
2. **Bassa, Shift Immanence ai Comandanti:** `getActionsByClass` scarta quel file (`MISFILED_CLASS_ACTIONS` in `pf2e-loader.ts`): è dell'Esemplare (tratto `exemplar`).
3. **Bassa, gesta dello Spellshot:** Recall Ammunition dal 9° e Dispelling Bullet dal 15° (*Guns & Gears Remastered*, Way of the Spellshot), dai campi `advancedDeed` e `greaterDeed` della Via.

Visti rossi prima del fix (`grantedActions1k.test.ts`, 12 su 12): i due «Spellshot: … dal N° livello», «il Comandante non ha Spostare l'Immanenza», gli 8 valori del Dono e lo stacking di stato. Il test «senza quel background non c'è nessuna spunta» era verde dall'inizio (controllo).

Blob dei dati: invariato rispetto a prima della revisione. **K16 invariato** (nessuna chiave né base riscritta).

Comandi su ab5e12696: test dell'area 84 file, 4804 verdi e 12 saltati; test:guardie: esito **tutto verde in 223 s** (63 + 12 + 1 file; 3709 + 159 + 2 test, 11 saltati); `npm run audit:effects` completo **61 file su 61, 685 verdi e 5 saltati**; `check:delegato` (senza `--audit`) verde. L'audit BG con `AUDIT_FULL=1` non è stato rilanciato dopo la revisione; mirato su Abitante della Periferia (`BH_ONLY`) è verde (6 test, 1 file saltato dal filtro), e dopo il test sul tiro d'iniziativa sono verdi `grantedActions1k` con `situationalNoChange` (39 su 39) e `check:delegato`.

Da ricontrollare nel browser: background «Abitante della Periferia», tiro d'iniziativa: la spunta «Dono Stagionale (Abitante della Periferia)» col valore del livello, applicata al tiro quando è accesa; Spellshot di 15°: tra le Azioni le due gesta; Comandante: niente «Spostare l'Immanenza».

Altri lettori controllati: `getActionsByClass` ha un solo chiamante (`getCharacterActions`); il modificatore passa dalla stessa lista di Dieci Passi (finestra dei tiri e carta dell'iniziativa).

## Modifiche sotto `src/audit`

- `backgroundHeritage.known.ts`: tolte BE-12, BE-15, BE-16 e il costruttore `backgroundActions`.
- `backgroundHeritageLib.ts`: la superficie «concessioni» confronta anche i tratti di Change Shape (come già il testo di Energy Emanation).
- `k16Occorrenze.known.ts`, `k16OccorrenzeGruppi.ts`: tolti i tre gruppi.
- `ruleCoverage.json`: tolte le sei eccezioni `pack:adventure-specific-actions` dei background (ora lette).
- `k16ConcessioniPossessori.audit.test.ts`: tolte da `KNOWN_MISSING` le voci `Rogue|Avenger#2` ed `Exemplar|Divine Spark and Ikons#0` (−2).

## Test esistenti riscritti

Si aspettavano il difetto C10 (forma del Beastkin = `change-shape:hybrid`):
- `situationalRowNames.test.ts` › «le schede dei talenti applicano davvero la scelta (Animal Swiftness)»: ora la riga è `change-shape:natural-hybrid`.
- `WerecreatureNoType.test.tsx` › «le forme di altre fonti restano…»: ora due casi (partendo dall'una o dall'altra ibrida), e dopo aver tolto la Dedizione il Beastkin è nella forma naturale.

## Test visti rossi prima del fix

- `grantedActions1k.test.ts` (primo giro 20 rossi su 22): tutti i BE-15 (13), BE-16 (4 casi con le evoluzioni), K16 «Esemplare». I due K16 «Ladro Vendicatore» e «Pistolero Spellshot» erano rossi per un errore dell'aiuto del test, corretto insieme al fix: **non visti rossi per il motivo giusto** (le loro chiavi K16 erano aperte). Verdi dall'inizio i due controlli negativi.
- `beastkin1k.test.ts` (10 rossi su 13): senza Dedizione (pannello, Fauci, migrazione, Animal Swiftness e Dire Form), due righe, forma naturale, una alla volta, pulsante umanoide, Dire Form, tratto primevo. Verdi dall'inizio i 3 di controllo.
- Guardia nuova in `featGrantedActions.adventure.test.ts` (azioni d'avventura dei background): vista rossa togliendo per prova il Dono di Monello di Willowshore dall'elenco del generatore (poi rimesso e rigenerato).
- «Dedizione sopra il livello con la sua forma ibrida accesa» (`beastkin1k.test.ts`): aggiunto dopo il codice, **non visto rosso**.

## Comandi eseguiti

Vitest con 2 processi, un comando pesante alla volta (aspettando che sul PC non girassero altri vitest, tsc, build o Playwright).

- `npm run generate:pf2e-data`: ok.
- Test di tutta l'area (60 file che nominano Beastkin, Mutaforma, lista delle azioni, Surki, errata): 2957 verdi, 11 saltati, **3 rossi**. Uno (`h7SeguitiColpi`, Disarm) era del mio primo approccio (tratti dentro la lista comune): ora i tratti li aggiunge la stampa e il test è invariato. Gli altri due sono quelli riscritti. I 5 file coinvolti rilanciati: verdi.
- test:guardie: esito **tutto verde in 218 s** su 58ec9c9ab (63 file, 3709 test e 11 saltati; audit 12 file, 159 test; isolati 2 test). Il primo giro era rosso per due cose mie: due termini vietati dal glossario nei testi dei Doni e sei eccezioni superate in `ruleCoverage.json`.
- `npm run audit:effects` completo su 6c9ef77b1: 59 file verdi su 61, 683 test verdi e 5 saltati, **2 rossi attesi** (`k16Occorrenze` e `k16ConcessioniPossessori`, per le tre azioni ora presenti). Aggiornati base e `KNOWN_MISSING`, i due file rilanciati su 5ea40f699: 7 su 7. Dopo quel commit il codice dell'app è cambiato solo in una riga di `characterActions.ts` (il limite alle passive di background).
- `AUDIT_FULL=1`, `backgroundHeritage` (tutti i background e le eredità) su 58ec9c9ab: **7 su 7**.
- `situationalNoChange`: verde, base invariata.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): tsc 0 errori, eslint 0 problemi, fixture QA e test dei file cambiati verdi; giro finale su 5143a1b3b: **ESITO VERDE** (29 file). `eslint` dentro `check:delegato`; build e suite completa non lanciate.

## Fotografie riscritte

- `src/audit/k16Occorrenze.baseline.json`, **a mano**: 3 righe da `atteso-assente` ad `atteso` (`class-features:Avenger#2`, `Divine Spark and Ikons#0`, `Way of the Spellshot#2`, tutte `GrantItem`). `inventario` e `KNOWN_SPLIT` invariati.
- Nessuna fixture QA, nessun valore di riferimento.

## Altri lettori controllati

- Lista delle azioni: `ActionsPanel` (lista, filtri, dettaglio), `printActions` → `PrintPage3` e `printPages`, `isOwnedClassFeatAction`; nell'audit `backgroundHeritageLib` e `k16OccorrenzeLib`. `getGrantedActionRows` (piano dei livelli) non legge i background: invariato.
- Forma: `getCurrentForm`, `changeShape`, `migrateWerecreatureShape`, `dropRemovedWerecreatureChoices` (invariata: il passaggio alla forma naturale lo fa la migrazione), `setSituationToggle` (una forma alla volta vale già per ogni atomo `change-shape:`), `getRuleGrantedStrikes`.

## Decisioni richieste

Nessuna nuova dopo la revisione. Scelte già dette al coordinatore:

1. **Due attese di test riscritte** (vedi sopra): seguono le due forme separate.
2. **Azione passiva senza icona** (Host Spirit): scelta mia, invece di mostrare «1 azione».
3. **Forma naturale del Beastkin spenta di partenza**, come la «Forma di ragno», anche se il testo la chiama forma naturale.

## Da ricontrollare nel browser (1440 e 375, italiano)

- Background «Monello di Willowshore»: tra le Azioni «Dono Stagionale (Monello di Willowshore)», azione gratuita, testo italiano nel dettaglio; la stampa lo riporta.
- Background «Ospite Volontario»: l'azione passiva è in lista senza icona di costo; allineamento della carta senza icona; nel dettaglio nessun costo; in stampa riquadro del costo vuoto.
- Esemplare: «Spostare l'Immanenza»; Ladro Vendicatore: «Cacciare la Preda»; Pistolero Spellshot: «Colpo di Energia».
- Beastkin senza Dedizione: nel pannello «Forma ibrida (Bestiale)»; accesa, in Armi le «Fauci».
- Beastkin lupo mannaro: «Forma ibrida» e poi «Forma ibrida (Bestiale)»; con la prima due «Fauci», con la seconda una; una sola accesa alla volta.
- Flusso `mutaforma-tipi`: le due voci note devono sparire.
- Lingua e layout: la riga nuova del pannello e le azioni nuove possono cambiare l'elenco noto.

## Non verificato

- Browser: non provato.
- *Howl of the Wild* nei .txt ha solo lo «Special» della Dedizione: la sezione dell'eredità Beastkin non c'è; per il resto vale la description Foundry («A beastkin's hybrid form is their natural shape»). La frase «forma naturale» non accende la spunta di partenza: scelta mia.
- Studente dell'Apoteosi: con una vocazione mitica il testo sostituisce l'azione con «Eco Mitico»; la scheda non ha la vocazione mitica come scelta, quindi resta sempre «La Mia Leggenda Deve Essere Raccontata».
- Favorito: se si offende il patrono l'azione si perde (resta testo).

## Seguiti (fuori ambito)

- Le gesta delle **altre Vie** stanno nella cartella di classe del Pistolero: dal percorso, un Pistolero le avrebbe tutte, qualunque sia la Via e il livello (c'era già; non provato sulla scheda).
- Le azioni concesse da background non compaiono nelle righe del piano dei livelli (`getGrantedActionRows` legge talenti e privilegi).
- Le carte delle azioni di background portano l'etichetta di fonte dei talenti (`source: 'feat'`).
- **Altre azioni passive** nella lista mostrano ancora «1 azione» (c'era già): quelle di abilità (Costringere, Coprire le Tracce, Fabbricare, Raccogliere Informazioni, Impersonare, Mentire, Fare Impressione, Riparare, Percepire la Direzione, Infilarsi, Sopravvivere, Seguire le Tracce, Curare Malattie, Curare Ferite) e quelle concesse da talenti, privilegi o eredità (Assume a Role, Enter Seat Of Power, Enter Runewell, Call Companion, Settle Emotions, Influence Rumor, Spread Propaganda, Royal Grace, Bond with Spirit, Impromptu Investment, Affix a Talisman, Cast a Spell, Pursue a Lead, Nudging Whisper, Psychometric Assessment). Nomi inglesi qui dai file; a schermo quelli italiani dell'app.

## Checklist

1. Test rosso prima del fix: **sì**, con le tre eccezioni dichiarate sopra.
2. Stringhe in entrambe le lingue: **sì** (spunta nuova in `en.ts`/`it.ts`; nomi e testi italiani dei sei Doni).
3. Nomi inglesi nell'interfaccia italiana: **no** per le voci nuove; resta «Spellshot» nei nomi già dell'app.
4. Slug e `_id`: **sì**, i talenti dei test sono per `_id`; le concessioni di background e privilegi non passano da id salvati.
5. Livello: **sì** per le evoluzioni Surki (8° no, 9° sì, ritorno), per la Dedizione sopra il livello, per le gesta dello Spellshot (sotto, al livello, ritorno) e per i valori del Dono ai confini.
6. Righe inerti nel pannello: **no**; la riga nuova accende le Fauci.
7. Dati calcolati nell'inventario: **n.a.**
8. Desktop e mobile: **non verificato a schermo**; stesse fonti di righe.
9. Doppia applicazione: **sì**, 2 Fauci nella forma del Mutaforma (lupo e Beastkin) e 1 in quella naturale; `getActionTraits` nel dettaglio non raddoppia il tratto; il bonus del Dono ha un solo produttore.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **parziale** (nei .txt c'è lo «Special» della Dedizione, non la sezione dell'eredità).
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **sì**: i tre lettori del Beastkin (Fauci, Animal Swiftness, Dire Form; elenco da una scansione dei dati) con i loro test; le 35 azioni di background sono coperte una per una dall'audit BG completo; le passive sono limitate ai background.
14. Test di tutta l'area: **sì** (60 file; dopo la revisione 84).
15. Tutte le strade dello stesso dato: **sì** (pannello, dettaglio, stampa).
16. Collisioni e doppioni: **sì**: l'atomo nuovo comincia con `change-shape:`, quindi vale «una forma alla volta»; si ordina dopo `change-shape:hybrid`.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: un ciclo di attesa con `sleep` in un Bash con `run_in_background` è bloccato come in primo piano → usare Monitor con `until`.
- Candidato strumento: un'azione passiva mostrata come «1 azione» non la vede nessun controllo → un test che confronta il costo mostrato con `actionType` del file.

## Advisor

3 consultazioni. La terza (dopo la revisione): Dono da provare sul tiro d'iniziativa vero, doppia applicazione, righe superate del report. La prima: atomo distinto per la forma del Beastkin, non allargare il lettore delle «forme» a tutti i `change-shape:*`, la stampa tra i lettori dei tratti, la guardia del generatore. La seconda: audit BG completo, `test:guardie` da rifare sull'ultimo commit, test della Dedizione sopra il livello, conteggio corretto (35), azioni passive da elencare (da qui il limite ai soli background).

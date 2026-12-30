# Seguiti delle rune: Tremolante, Misericordiosa, Straziante, benefici sul critico

Branch `claude/fix-rune-seguiti`, base `lavoro/migliorie-6` (42a6b1462). PR #753 in bozza.

## Esito

Fatti i 4 punti, in una sola PR.

1. **Tremolante**: l'attivazione **c'era già** (riga dell'oggetto tra gli incantesimi, Offuscamento una volta al giorno, `itemSpells/held.ts`, provata in `itemSpells.held.test.ts`). Fatti il testo IT ed EN dalla `description` e l'«Abbagliato 1 round» sotto il critico del tiro.
2. **Misericordiosa**: nome al femminile (runa e pietra runica; non era in nessun elenco di nomi approvati né nel glossario). Inglese con l'Affascinato e la scelta con la specializzazione critica; riga sotto il critico del tiro.
3. **Straziante**: la specializzazione critica mostrata (carta e stampa) ha i suoi numeri per tutti i 16 gruppi. **La specializzazione critica delle armi da fuoco mancava del tutto**: aggiunta (Stordito 1, Tempra contro la CD di classe).
4. **Empia**: «Spargimento di Sangue Empio» è un tiro «Danno persistente (solo su colpo critico)», 1d8 da sanguinamento per ogni dado di danno dell'arma. **Vitalizzante** (e Superiore) e **Cenerina** (e Superiore): condizioni sotto l'esito del tiro. La Cenerina, per la sua `description`, vale a **ogni colpo**, non solo sul critico.

> **Corretto poi in `fix-rune-3.md`:** il tiro di Spargimento di Sangue Empio sul costrutto è stato tolto (reazione; il minion ne ha 0). Restano le note sotto l'esito. Ciò che qui sotto dice di quel tiro sul costrutto non vale più.

**Aggiunta chiesta dal coordinatore: Costrutto** (Chiave di Volta Runica: «a weapon property rune grants whatever properties it would normally grant to a weapon to your innovation's unarmed attacks»). Sui Colpi del costrutto ora ci sono le stesse note sotto l'esito e il tiro di Empia, con i dadi del Colpo (1 da prototipo, 2 avanzato e incredibile, 3 supremo); il tiro di Empia è scritto anche sulla stampa dei compagni. Il tiro per colpire del costrutto apre il riquadro dell'esito (CA da digitare) solo se la runa ha note: senza, resta com'era.

## File cambiati e comportamento

| File | Cosa |
|---|---|
| `src/data/weaponRunes.ts` | testi di Tremolante e Misericordiosa; `outcomeNotes` (Tremolante, Misericordiosa, Vitalizzante ×2, Cenerina ×2); `activationPersistent` su Empia; `nameIt` «Misericordiosa» |
| `src/data/weaponCriticalSpecialization.ts` | tabella della Straziante; gruppo `firearm`; spada: «Impreparato» (prima «colto in contropiede») |
| `src/utils/strikeData.ts` | sceglie il testo Straziante dalle rune risolte (incise o dell'Armamento Benedetto) |
| `src/utils/runePersistent.ts` | `runeOutcomeNotes`; il tiro dell'attivazione, che non segue la spunta del danno |
| `src/utils/weaponStrikeView.ts` | unisce le note delle rune a quelle del tiro |
| `src/utils/weaponOptionalModifiers.ts`, `src/utils/printStrikes.ts` | passano i dadi dell'arma per l'attivazione |
| `src/utils/inventorConstruct.ts` | `runeStrikeNotes`; il tiro di Empia con i dadi del Colpo |
| `src/components/common/PetAttackRolls.tsx`, `src/components/desktop/InventorModal.tsx` | le note della runa nel tiro per colpire del costrutto |
| `src/data/i18n/equipment.it.json` | nome «Misericordiosa» |
| `docs/MAPPA-APP.md` §4 | i nuovi produttori |
| Test | `runeSeguiti.test.ts` (nuovo); `weaponCriticalSpecialization.test.ts` (chiedeva «contropiede» e nessuna voce per le armi da fuoco); `GlobalDiceDisplay.notesLiveRegion.dom.test.tsx` (una prova: note dell'arma disegnate senza CA) |

## Regola

| Cosa | Fonte |
|---|---|
| Straziante, tutti i gruppi | GM Core, «Grievous» (manuale `.txt`), uguale alla `description` di Foundry. Archives of Nethys: la pagina delle rune non si è lasciata leggere (elenco caricato in JavaScript) |
| Armi da fuoco | Guns & Gears, «Firearm» (manuale) e Archives of Nethys, pagina dei gruppi d'arma: uguali |
| Dardi, Coltelli, Balestre, Picconi, Spade di base | Archives of Nethys, pagina dei gruppi: uguali all'app |
| Tremolante, Misericordiosa, Empia, Vitalizzante, Cenerina | `description` di Foundry |

## Comandi eseguiti

| Comando | Esito |
|---|---|
| test nuovi prima di ogni correzione | rossi: Tremolante 2, Misericordiosa 3, Straziante 19, Empia e condizioni 9 |
| `npx vitest run` di 226 file (tutti quelli sui moduli toccati e di glossario, maiuscole, testi, cicli tra moduli), a quattro gruppi | 4157 prove verdi |
| `gameDataModuleScan` (config isolata) | verde |
| `npx tsc -b` | pulito |
| `npm run lint` | 0 errori, 60 avvisi preesistenti |
| dopo le due prove aggiunte alla fine: i due file, `tsc -b`, eslint sui due file | 39 verdi, puliti |
| dopo il Costrutto: 53 file su costrutto, compagni, stampa dei compagni, rune persistenti e cicli tra moduli; `tsc -b`; `npm run lint` | 931 verdi; pulito; 0 errori, 60 avvisi preesistenti |

`test:guardie`, `check:delegato`, suite completa, audit e build non lanciati: il brief li affida alla CI.

## Test visti rossi prima del fix

- `runeSeguiti.test.ts` › «Tremolante: …»: 2 rossi (testo e «Abbagliato»).
- `runeSeguiti.test.ts` › «Misericordiosa: …»: 3 rossi (nome, inglese, riga sotto il critico).
- `runeSeguiti.test.ts` › «Straziante: la specializzazione critica cambia i numeri»: 19 rossi (i 16 gruppi, la stampa, le armi da fuoco, «Impreparato»).
- `runeSeguiti.test.ts` › «Empia: …» (5) e «condizioni sul bersaglio: …» (4): 9 rossi.
- `InventorModal.runaCritico.dom.test.tsx` › «Empia: …», «Cenerina: …», «Vitalizzante: …» sul costrutto: 3 rossi. «runa senza note (Infuocata)» è verde anche prima: fissa che il tiro non cambia.
- Mai rossi, aggiunti a codice scritto: «Straziante data dall'Armamento Benedetto» (fissa che il testo segue le rune risolte) e «le note dell'arma si vedono anche senza CA» (il disegno c'era già: fissa che la nota della Cenerina si vede nel tiro senza CA).

## Checklist

1. Test rosso prima del fix: sì, salvo le due prove di copertura qui sopra.
2. Due lingue: sì, ogni testo nuovo ha EN e IT; provate le righe in italiano.
3. Nomi inglesi in italiano: sì, nomi e condizioni italiani, distanze in metri.
4. Slug e `_id`: n.a., le rune hanno un solo identificativo (gli alias passano dal catalogo).
5. Livello: n.a., nessuna soglia nuova.
6. Pannello situazionale: n.a., nessuna riga nuova lì.
7. Dati calcolati non salvati: sì, nulla finisce nell'inventario.
8. Desktop e mobile: carta e finestra dei dadi sono le stesse; aspetto a 375 non verificato (ricette sotto).
9. Doppia applicazione: sì, il tiro di Empia nasce solo da `runePersistentModifiers`; le rune incise non hanno attivazioni tra le carte.
10. Il report dice quello che fa il codice: sì.
11. Regola: tabella «Regola»; per i casi limite, Cenerina «A creature hit by an attack» (ogni colpo) ha il suo test.
12. Advisor: sì, prima del codice e alla fine.
13. Estensione ad altri oggetti: sì, le versioni superiori hanno righe e test propri; `disrupting` è un alias.
14. Test di tutta l'area: sì, 226 file.
15. Tutte le strade: carta, finestra dei dadi, stampa e Costrutto.
16. Collisioni: sì, il tiro dell'attivazione ha la sua chiave (`activation`).

## Cosa NON è verificato

- Niente nel browser. Audit, `test:guardie`, suite completa, build e CI non lanciati.
- Le note sotto l'esito si vedono anche senza CA (elenco con l'esito accanto a ogni riga); inserita la CA restano solo quelle dell'esito. Disegno provato in happy-dom, non nel browser.
- Sul **Costrutto** la Straziante non cambia nulla: i suoi Colpi non hanno specializzazione critica.
- La «una volta al giorno» di Spargimento di Sangue Empio è scritta sul tiro, non contata.
- La specializzazione critica resta **testo**: l'app non la tira (né il sanguinamento di coltelli, dardi e balestre, né il danno extra dei picconi), con o senza Straziante.

## Da ricontrollare nel browser

A 1440 e 375, IT ed EN. Guerriero di livello 12, arma impugnata con potenza +2.

1. **Tremolante**, Spada Lunga: scheda Incantesimi, riga «Flickering (Longsword)» con Offuscamento 1/giorno (c'era già). Opzioni dell'arma: la descrizione finisce con «lancia Offuscamento come decidi tu» / «casts Blur to your specification». Tiro per colpire con critico: sotto l'esito «Il bersaglio è Abbagliato per 1 round (effetto visivo) - Tremolante».
2. **Misericordiosa**: il nome nella scelta delle rune, nel nome dell'arma e nel negozio è al femminile. Critico: «Il bersaglio è Affascinato da te per 1 minuto…». Colpo non critico: niente.
3. **Straziante**, Dardo con «Specializzazione critica» spuntata nelle opzioni: sulla carta «1d6 … sanguinamento»; incisa la Straziante «2d6». Stampa (`/sheet/:id/print`): come la carta. Senza la spunta: nessun testo.
4. **Straziante**, Pistola a Pietra Focaia e Spada Lunga con la spunta: «Stordito 1» con «penalità di circostanza -4»; spada «Impreparato fino alla fine del tuo prossimo turno». A 375 il testo lungo (Balestra) non sfora la carta.
5. **Empia**, Spada Lunga con runa di colpo: sotto la carta e nella finestra «Danno persistente (solo su colpo critico) 2d8 [sanguinamento] - Empio (solo se: il bersaglio è sacro; reazione, una volta al giorno (…))», con la spunta del danno spirituale accesa o spenta. Con la Misericordiosa: sparisce. A 375 il tasto con la riga lunga non sfora.
6. **Vitalizzante** e **Superiore**: critico, sotto l'esito Infiacchito 1 (la superiore anche Stupefatto 1).
7. **Cenerina**: a ogni colpo andato a segno e sul critico, «TS su Volontà CD 25 o è Confuso per 1 round» (superiore CD 35).
8. **Costrutto**: Inventore di livello 15, Innovazione Costrutto, modifica Chiave di Volta Runica, finestra Inventore, scheda Innovazione. Runa Empia: **nessun** tiro di sanguinamento sotto i Colpi né in stampa (vedi `fix-rune-3.md`). Runa Cenerina: tiro per colpire del costrutto, nella finestra dei dadi campo CA e nota del TS su Volontà. Runa Infuocata: nessun campo CA, come prima. A 375 il tasto lungo non sfora la scheda.

## Visto di passaggio

Non corretti.

- `Empio` e `Sacro` sono al maschile nel catalogo, le altre rune al femminile.
- La descrizione di catalogo di Empia e Sacro è una riga sola: non nomina le attivazioni né l'Infiacchito 2 per chi è dell'allineamento opposto. «Guarigione Sacra» (PF pari al doppio del livello sul critico) non ha un tasto.
- L'attivazione della runa Incisiva (`impactful`, spinta sul critico con TS su Tempra CD 27) è solo testo.

## Decisioni

1. Condizioni sul bersaglio: note sotto l'esito del tiro, non tasti (non c'è nulla da tirare); è la forma già usata dagli altri effetti sul critico.
2. Aggiunte allo stesso modo anche Abbagliato (Tremolante) e Affascinato (Misericordiosa), non chiesti dal punto 4.
3. Cenerina anche sul colpo non critico, come dice la `description`.
4. Attivazione di Empia: tiro sempre presente con la sua condizione, indipendente dalla spunta del danno spirituale; con la Misericordiosa sparisce come gli altri persistenti.
5. Straziante: il testo del gruppo è sostituito, non accodato, così si legge un solo numero.
6. Armi da fuoco e «Impreparato»: corretti perché la Straziante li usa.

## Revisione (revisione-753.md)

B1: la Straziante sul Randello perdeva «in linea retta, nella direzione che scegli». Corretta, con 4 prove viste rosse (`runeSeguiti.test.ts` › «randello: …»); «nella direzione che scegli» aggiunto anche al testo di base, che ne era privo (Player Core, «Club»). Dopo la correzione: 7 file sulla specializzazione critica e glossario, 187 verdi; `tsc -b` pulito.

B2: sul costrutto la Misericordiosa diceva «Affascinato da te»; chi impugna è il costrutto. Ora «Il bersaglio è Affascinato dal costrutto per 1 minuto (effetto mentale)», in inglese coerente, senza la frase sulla specializzazione critica (lì non c'è): campo `construct` sulla nota della runa e `runeOutcomeNotes(…, 'construct')`; 1 prova vista rossa (`InventorModal.runaCritico.dom.test.tsx` › «Misericordiosa: …»). C1: lo spazio tra i due attributi in `InventorModal.tsx`. Dopo: 6 file su costrutto, rune, glossario e cicli, 214 verdi; `tsc -b` ed eslint sui file toccati puliti.

**Ricetta QA in più** (costrutto come alla 8): runa Misericordiosa, tiro per colpire: «…è Affascinato dal costrutto…» / «…Fascinated with the construct…».

## Advisor

Consultato prima di scrivere il codice; accolti: verificare che l'attivazione della Tremolante esistesse, scelta del testo in `strikeData` sulle rune risolte, attivazione di Empia fuori dalla spunta e dentro `runePersistentModifiers`, note con `OutcomeNote`, un commit per punto.

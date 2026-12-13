# Fix QA ondata 3, giro 2, gruppo H (F3): linguetta Incantesimi per gli oggetti, bastone a 0 cariche, ricette

## Esito
Fatto. Branch `claude/fix-qa-o3-g2-f3` (base `lavoro/migliorie-6`, 7c1d698b2), PR in bozza verso `lavoro/migliorie-6`.

## File e comportamento
1. **DIF-1 (alta): linguetta «Incantesimi» per chi ha solo oggetti con incantesimi.**
   - Nuovo [spellsTabVisibility.ts](../../src/utils/spellsTabVisibility.ts): `hasItemSpellContent` (bastoni attivi: lo stesso test di `hasStaves` in `InnateSpellsTab`; righe di `getItemGrantedSpellEntries`: bacchette, pergamene, oggetti investiti; azioni delle bacchette rotte `getBrokenWandActions`) e `showSpellsTab(character, 'desktop' | 'mobile')` = `characterHasAnySpells` o oggetti; sul telefono anche i riti (`hasRitualsTab`, come prima: lì non c'è la linguetta «Rituali»).
   - `DesktopCharacterLayout.tsx` (`hasSpells` di `CharacterTabs`) e `MobileCharacterSheet.tsx` (`hasSpells`) usano `showSpellsTab`: un solo criterio.
   - `SpellsPanel.tsx`, `getInitialTab`: chi non incanta e ha oggetti parte da «Incantesimi innati» (dove stanno le righe), non dai «Rituali» vuoti.
   - `characterHasAnySpells` resta invariata (la usano anche i test di forma animale/dedica e le fixture: «tab Incantesimi»); senza oggetti la linguetta non compare, quindi nessuna sezione vuota.
2. **Fuori lista (bassa): bastone «preparato da un altro» riportato a 0 dopo un successo.**
   - `staves.ts`, `setStaffExternalCharges`: a 0 cariche toglie anche il successo di Trick Magic Item del turno (`clearTrickReady`): l'oggetto non è più in uso, quindi «Fine turno» sparisce; fallimento e fallimento critico restano.
   - `staves.ts`, nuova `staffRowReasonKey(view, row)`: il motivo di ogni riga. Oltre ai sei di prima, su un bastone a 0 cariche (non preparato da te, nessuna carica di un altro) le righe che prima erano spente senza testo dicono: `no-caster` (chi non incanta: Q24, BP3 con il campo a 0) → «nessuna carica»; `not-prepared` (chi incanta: Q21, Q22, Q23 prima di «Prepara») → la chiave esistente «Prepara prima il bastone.», che è il motivo vero, anche su un trucchetto.
   - `StaffSection.tsx` usa `staffRowReasonKey`. Nuova chiave `staff.status.zero-charges`: EN «no charges», IT «nessuna carica».
   - `StaffSection.tsx`, campo «Cariche (preparato da un altro)»: un campo vuoto (mentre si riscrive il numero) non vale più 0, altrimenti toglierebbe il successo del turno.
   - `spellsTabVisibility.ts` conta le righe come il pannello (`getItemSpellList` con `getSpellByStoredId`): un incantesimo che non si risolve non apre una linguetta vuota.
3. **Ricette** in `fix-bastoni.md` (righe 1, 5, 8, 9 e nota di aggiornamento (e)-(h)) e `fix-bacchette-pergamene.md` (nota in testa, righe 4 e 6):
   - B8: la finestra di Dolore Fantasma mostra solo «CD incantesimo 19», e l'attacco +9 si legge sulla riga; dopo il fallimento critico non c'è «Fine turno».
   - A 375 il riposo si apre dalla linguetta «Difesa» con il pulsante «Riposo e recupero degli slot».
   - B9, W3-W8: ora si eseguono anche a 1440.

4. **Stampa (C, FA5): i bastoni nella pagina degli incantesimi.**
   - Bacchette, pergamene e oggetti investiti **erano già stampati**: `getItemSpellList` → `printSpells.itemSpells` → sezione «Incantesimi da oggetti», con l'uso (`1/1`, copie della pergamena).
   - Mancavano i bastoni. Ora ci sono: `printSpells.ts` `staves` (da `getStaffViews`, la stessa fonte del gruppo «Bastoni»).
   - `printSpellPage.ts`, nella stessa sezione: una riga `item-name` «<nome> · Cariche x/y» (oppure «· Cariche non preparato»), poi una riga per incantesimo e rango con il rango e il costo («gratis», «1 carica», «N cariche»). Le chiavi i18n sono quelle del pannello (`staff.*`).
   - `hasContent` conta anche i bastoni, quindi un Ladro con il solo bastone ha la pagina 4.
   - Nessun tipo di riga nuovo, nessun CSS: si riusano `item-name` e `spell`.
5. **`DamageBreakdown.tsx` (C, fuori lista): codice morto, tolto.**
   - Nessun import in `src`.
   - Il dettaglio del danno sulla carta è `formatDamageInline(calculateDamageBreakdown(...))` in `WeaponsPanel` (carta e anteprima del modale); la finestra dei dadi usa `buildWeaponStrikeViews`. Nessun «Danno Base…» manca: il componente non è mai stato montato.
   - Tolti: il file, la voce di `NON_MONTATI` (`src/audit/testoItComponenti.ts`), le 6 chiavi `damage.base|runes|modifiers|buffs|conditional|total` (usate solo lì) da `en.ts` e `it.ts`, e `damage.base` dalla lista `IDENTICHE_VOLUTE` di `itDictionaryEnglishScan.test.ts`. Aggiornato anche un commento in `sf2BreakdownDado.test.ts`.
   - `utils/damageBreakdown.ts` resta: lo usano carta e stampa.

Altri lettori controllati: `characterHasAnySpells` (grep): `DesktopCharacterLayout`, `MobileCharacterSheet` (cambiati), `bloodragerSpellFeatures.test`, `classArchetypeDedication.test`, `qaFixturesB/F` (invariati: funzione non toccata); motivi delle righe del bastone: solo `StaffSection`; `setStaffExternalCharges`: solo `StaffSection`.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/spellsTabVisibility.test.ts`: con lo stub 3 rossi, dopo il fix 5/5 verdi.
- `npx vitest run src/utils/staffZeroCharges.test.ts`: senza il fix 2 rossi («expected true to be false» su `trickActive`, `staffRowReasonKey is not a function`); dopo 2/2.
- Test dell'area (grep su `setStaffExternalCharges|StaffSection|MobileCharacterSheet|DesktopCharacterLayout|trickMagicItem|InnateSpellsTab|characterHasAnySpells`): 18 file, 410 test verdi; `RestModal.staff.dom`, `ItemSpellAccess.dom`, `StaffSection.dom` (11 con il nuovo): verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (1 avviso già presente in `DesktopCharacterLayout.tsx:113`).
- `printStaves.test.ts` più i test di stampa (`printSpellPage`, `printSpells`, `printSpellsPanelParity`, `PrintPage4`, `printPages`, `printSheet`): 7 file, 85 test verdi.
- Test DOM nuovi e toccati (`DesktopCharacterLayout.spellsTab.dom`, `StaffSection.dom`, `itDictionaryEnglishScan`, `sf2BreakdownDado`): verdi.
- test:guardie: primo giro (dopo DIF-1 e le cariche) verde, 63 + 12 + 1 file, circa 4,5 min. Secondo giro sullo stato finale: verde (63 + 12 + 1 file), 347 s.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "<i 23 file del diff>"`, senza `--audit`: ESITO VERDE (area, residui, i18n, tsc, eslint su 18 file, fixture QA, 32 file di test).
- Dopo la revisione della PR #444: tolti i commenti «matches DamageBreakdown» in `GlobalDiceDisplay.tsx`. Una prima sostituzione in blocco aveva unito 7 voci colore ai commenti delle righe sopra (poison, force, vitality, holy, unholy, negative, bleed), e il commit 9af34899d le ha portate sul branch. Il `check:delegato` successivo era rosso (`GlobalDiceDisplay.typedDice.test.ts`). Ripristinato il file dalla base e tolti solo i 10 commenti; `check:delegato` è tornato VERDE (57 file di test vicini, tsc, eslint su 19 file). `test:guardie` non è stato rilanciato: c'erano altri 4 processi vitest sul PC.
- Incidente: durante la verifica del rosso ho lanciato per errore un `git stash push -m f3-red-check-x9` su due file. L'ho riapplicato subito per SHA (`git stash apply`) e cancellato per nome; `git diff --stat` dopo l'apply mostrava solo le mie modifiche. Lo stato senza fix l'ho usato per vedere rosso `staffZeroCharges.test.ts`.

## Checklist
1. Test rosso prima del fix: sì per `spellsTabVisibility.test.ts` e `staffZeroCharges.test.ts`; il caso DOM nuovo di `StaffSection.dom.test.tsx` è nato dopo il fix (vedi sotto).
2. Stringhe in entrambe le lingue: sì, `staff.status.zero-charges` in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun nome nuovo a schermo oltre a «nessuna carica».
4. Slug e `_id`: n.a., i controlli sono sull'id dell'oggetto di catalogo, come il codice esistente.
5. Livello: n.a., nessun effetto legato al livello.
6. Righe inerti del pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, il motivo è calcolato a ogni lettura; si salva solo l'azzeramento del successo, che è uno stato scelto dal giocatore.
8. Desktop e mobile: sì, stesso criterio (`showSpellsTab`) e stesso `StaffSection` per i due.
9. Doppia applicazione: n.a.
10. Il report dice ciò che fa il codice: sì, file e test controllati sul diff.
11. Regola dal manuale: GM Core, Staves (16702: «only the preparer can use the staff») e Trick Magic Item (Player Core: il successo vale finché usi l'oggetto in quel turno). A 0 cariche l'oggetto non è più in uso, quindi il successo cade. Casi limite coperti dai test: successo poi 0, fallimento che resta (invariato), riga lanciabile senza motivo.
12. Advisor: vedi «Advisor».
13. Estensione ad altri oggetti: n.a. Il criterio della linguetta copre tutti gli oggetti già mostrati in «Innati»: bastoni, bacchette, pergamene, oggetti investiti, bacchette rotte.
14. Test di tutta l'area: sì, sopra (18 file più 3 DOM).
15. Tutte le strade dello stesso dato: la linguetta passa per desktop, mobile e sottoscheda iniziale. Il motivo della riga passa solo per `StaffSection`. Ora la stampa elenca i bastoni (stessa `getStaffViews`; MAPPA-APP 2.2 aggiornata).
16. Collisioni e doppioni: le chiavi `staff.*` sono riusate nella stampa; nessuna riga del bastone doppia, perché i bastoni non stanno in `itemSpells`. Tolte 6 chiavi `damage.*` orfane.

## Test visti rossi prima del fix
- `src/utils/spellsTabVisibility.test.ts` › Q24 / BP3 / BP4 «linguetta su desktop e su mobile»: rossi con lo stub che restituiva solo `characterHasAnySpells`.
- `src/utils/staffZeroCharges.test.ts` › «dopo il successo … a 0 cariche sparisce …»: rosso sul codice di base (`trickActive` true).
- `src/components/desktop/DesktopCharacterLayout.spellsTab.dom.test.tsx` › Q24 / BP3 / BP4 «desktop»: 3 rossi con `showSpellsTab` riportato al criterio vecchio. I tre casi «telefono» erano già verdi: sulla base il telefono mostrava la linguetta grazie ai rituali, quindi il caso mobile della prova unitaria era rosso solo contro lo stub.
- `src/utils/printStaves.test.ts` › BP3 e Q21: rossi prima del fix (nessuna riga del bastone), verdi dopo. Il caso «senza oggetti → nessuna pagina» era già verde.
- `src/components/desktop/spells/StaffSection.dom.test.tsx` › «BP3: … campo a 0 …», «Q24 senza clic …», «Q23 prima di Prepara …» e le righe «nessuna carica» di Q24: **non visti rossi**, perché sono stati scritti dopo il fix. Provano sullo schermo ciò che i test unitari rossi qui sopra provano sulla logica.
- DamageBreakdown: nessun test (rimozione di codice morto); `tsc -b` e il test di parità e di scansione i18n verdi.

## Misure CSS
nessun CSS toccato

## Da ricontrollare nel browser
Fixture in `scripts/qa/fixtures`, lingua italiana, scheda aperta da «Personaggi» → «Importa da file».
1. **Q24, 1440.** `Q24-ladro-ingannare-oggetto-magico-L5.json`. Linguette: «Armi, Difesa, Equipaggiamento, Risorse, **Incantesimi**, Rituali, Dettagli, Talenti, Azioni, Note» (ordine di `CharacterTabs.tsx:29-43`; prima mancava «Incantesimi»). Clic: è già selezionata «Incantesimi innati». Gruppo «Bastoni»: striscia «Bastone del Mentalista · Cariche non preparato · Cariche (preparato da un altro) [0] · Prepara», con «Prepara» spento. Righe Stordimento, Legame Mentale, Dolore Fantasma… con «Lancia» spento e «· nessuna carica» accanto al nome. Stesso esito a 375.
2. **BP3, 1440.** `BP3-ladro-ingannare-oggetti-L5.json`: linguetta «Incantesimi» presente, aperta su «Incantesimi innati». «Concessi da oggetti» ha la riga della bacchetta con «Ingannare un Oggetto Magico: Arcano +11 contro CD 18» e quella della pergamena con «Arcano +11 contro CD 15». «Bastoni» ha la striscia «Bastone del Fuoco (Superiore) · Cariche (preparato da un altro) [3] 3/3». Poi le ricette 3-6 di `fix-bacchette-pergamene.md` a 1440.
3. **BP4, 1440.** `BP4-guerriero-senza-talento-L5.json`: linguetta «Incantesimi» presente, poi la ricetta 7 di `fix-bacchette-pergamene.md` (righe con «non hai una lista di incantesimi»; bastone con «preparato da un altro: senza Ingannare un Oggetto Magico … non puoi usarlo»).
4. **BP3, bastone a 0 dopo un successo (1440 e 375).** Gruppo «Bastoni», riga «Palla di Fuoco»: «Ingannare» → «Successo»: nella striscia compare «Fine turno». Nel campo «Cariche (preparato da un altro)» scrivi `0`. Atteso: striscia «Cariche non preparato · Cariche (preparato da un altro) [0]», nessun «Fine turno», ognuna delle sei righe (Accensione, Soffiare Fuoco, Soffiare Fuoco (2), Fiamma Fluttuante, Fiamma Fluttuante (3), Palla di Fuoco) con «Lancia» spento e «· nessuna carica».
5. **Q21, 1440 e 375.** `Q21-mago-bastone-del-fuoco-L5.json` → Incantesimi → «Incantesimi innati» → «Bastoni» prima di «Prepara»: ognuna delle sei righe ha «· Prepara prima il bastone.» (era senza testo). «Prepara» → «Cariche 3/3», nessun motivo sulle righe, «Lancia» attivi.
6. **Campo delle cariche svuotato (1440).** BP3, gruppo «Bastoni»: «Ingannare» → «Successo» su «Palla di Fuoco»; nel campo «Cariche (preparato da un altro)» cancella il 3: il campo resta **vuoto** (non torna 3) e «Fine turno» resta. Scrivi 4: il campo mostra `4` (non `34`), la striscia diventa `4/4`, «Fine turno» c'è ancora e «Palla di Fuoco» ha «Lancia» attivo senza nuova prova. Variante: svuota il campo e clicca fuori; il campo torna al valore salvato (`4`, oppure `3` se non avevi scritto altro).
7. **Stampa con il bastone, 1440 (anteprima).** `BP3-ladro-ingannare-oggetti-L5.json`, lingua italiana. Menu (in alto) → «Stampa / Salva come PDF» → si apre l'anteprima di stampa della scheda; NON premere il pulsante di stampa della barra. Scorri fino alla pagina degli incantesimi. Atteso, sotto il titolo «Incantesimi da oggetti»:
   - riga «Bacchetta Magica (Incantesimo di 1° Rango)» (nome su una riga sua, perché supera i 24 caratteri della nota), poi «Sbarramento di Forza» rango 1 senza nota accanto e con una casella d'uso;
   - riga «Pergamena di Incantesimo di 1° rango», poi «Soffiare Fuoco» rango 1 senza nota e con una casella;
   - riga «Bastone del Fuoco (Superiore) · Cariche 3/3»;
   - sotto, sei righe: «Accensione» con «gratis»; «Soffiare Fuoco» rango 1 con «1 carica»; «Soffiare Fuoco» rango 2 con «2 cariche»; «Fiamma Fluttuante» rango 2 con «2 cariche»; «Fiamma Fluttuante» rango 3 con «3 cariche»; «Palla di Fuoco» rango 3 con «3 cariche».
   - Con `Q21-mago-bastone-del-fuoco-L5.json` la riga del bastone è «Bastone del Fuoco (Superiore) · Cariche non preparato». Se prima di aprire la stampa premi «Prepara» negli Innati, diventa «· Cariche 3/3».
8. **Carta dell'arma dopo la rimozione di `DamageBreakdown.tsx` (1440).** Qualsiasi fixture con un'arma, per esempio `BP4-guerriero-senza-talento-L5.json` → linguetta «Armi». Atteso: la carta mostra il danno in linea come prima, nessun errore nella console. Nessun cambiamento visibile: il componente non era montato.

(Il caso «nessun oggetto → nessuna linguetta» è provato solo dal test `spellsTabVisibility.test.ts`, senza ricetta.)

## Non verificato
- Nessuna prova nel browser (il brief non la chiede): righe sopra.
- Oggetti personalizzati con incantesimi (`getCustomItemInnateSpells`): hanno righe innate, quindi passano da `characterHasAnySpells`. Nessun test proprio.
- Revisione della PR #444, rilievo medio: il campo delle cariche non si poteva svuotare, perché l'input controllato tornava a «3» e scrivendo 4 diventava «34». Ora ha una bozza locale in stringa (`ExternalChargesInput` in `StaffSection.tsx`): si riallinea quando cambia il valore salvato, salva solo il testo non vuoto e al blur, se il campo è vuoto, rimette il valore salvato. Test `StaffSection.dom.test.tsx` › «il campo delle cariche si svuota e si riscrive»: **visto rosso** prima della correzione («expected '3' to be ''»), poi verde; più il test del blur. Il blur è provato solo in happy-dom.
- Stampa: la pagina 4 piena con molti bastoni (capienza, «+N altri») non è provata; le righe usano gli stessi tipi e altezze delle altre.

## Advisor
Una consultazione prima di chiudere DIF-1 e il punto delle cariche. Cosa ha cambiato:
- per chi incanta, il motivo resta «Prepara prima il bastone.» invece di «nessuna carica»; ricette e note corrette di conseguenza;
- test DOM della linguetta e della sottoscheda iniziale;
- la linguetta conta le righe come il pannello (`getItemSpellList` con il risolutore);
- un campo cariche vuoto non vale più 0;
- ordine esatto delle linguette nella ricetta 1, MAPPA-APP aggiornata, report più onesto: caso mobile già verde sulla base, stash dichiarato.

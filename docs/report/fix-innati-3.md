# Fix: incantesimi innati, terzo giro

## Esito

Fatti gli otto punti del brief. Branch `claude/fix-innati-3` (base `origin/lavoro/migliorie-6`, fa21c0bd4), PR in bozza verso `lavoro/migliorie-6`. `check:delegato` e `test:guardie` (con audit) verdi dopo la revisione.

**Da sapere prima di unire: la base ha un test rosso.** `src/data/innateSlugResolution.test.ts` (2 casi) fallisce su fa21c0bd4: il commit 68de20749 scarta le scelte che non sono incantesimi, e il test usava un id finto. Corretto qui nel test (ora usa Bless).

| # | Punto | Esito |
|---|---|---|
| 1 | «Una volta all'ora» degli oggetti creati | «Disponibile di nuovo» sulla riga, e tornano anche col riposo, come gli oggetti ufficiali |
| 2 | Form of the Beloved Mother | Riga a sé di Strisciare al 5°, con uso e condizione |
| 3 | Shape of the Cloud Dragon | Attacchi e soffio del talento nella linguetta Forma |
| 4 | Nomi dei draghi | `DRAGON_TYPES` usa quelli approvati: Nuvole, Raffica, Gioia, Runico |
| 5 | Contatore dei PG mitici | «Punti Mitici» in scheda e stampa |
| 6 | Competenza mitica del Runelord | CD e attacco = caratteristica + 10 + livello, striscia a sé; aggiunta Advanced Runelord Magic (mancava) e i ranghi 8° e 9° dei peccati |
| 7 | Accidia e Teletrasporto | Errata sulla descrizione del privilegio (EN) e testo IT |
| 8 | Condizioni di lancio | 99 fonti con la condizione sulla riga (le 17 del brief e le altre trovate dalla guardia), blocco o spunta per tre stati, forme limitate bloccate in linguetta Forma |

## File e comportamento

- **Condizioni** (punto 8): `data/innateSpellConditions.ts` (nuovo, tabella unica per fonte e incantesimo), applicata da `getInnateSpellsFromSource` a ogni riga, anche scelta o variante; campi nuovi `InnateSpell.requiresEffectId` e `stateToggle`; `InnateSpellsTab` (condizione, spunta, Lancia spento); `BattleFormTab` e `battleFormTab.innateFormConditions` (condizione anche nella linguetta Forma); stampa invariata (leggeva già `conditionKey`); i18n EN e IT.
- **Forme limitate** (punto 8): `formOnly` su Ancestor's Rage (canide), Night Magic (lupo = canide), Ancestral Form (coccodrillo), Trickster Tengu (uccello).
- **Sprite** (trovato dalla guardia): il retaggio Kirakor (Grig) e Fey Cantrips davano Suono Fantasma, il testo dice Figment; Fey Cantrips ora dà anche Individuare il Magico (Kirakor) e Prestidigitazione (Draxie).
- **Mitico** (5, 6): `utils/mythic.ts` (nuovo), `CombatColumn`, `printSheet`, `PrintSheet`, `innateSpellStats`, `spellStats`, `spellPanelStats.getInnateOwnStripRows`, `printSpells`, `printSpellPage`, `buildSpellRollData`, `SpellsPanel`, `innateSpellPools`, `innateSpellSourcesFeats`.
- **Oggetti creati** (1): `utils/customItems.ts` (`restoreCustomItemSpell`; il riposo ridà gli incantesimi orari), `InnateSpellsTab`.
- **Forme** (2, 3): `data/featBattleForms.ts`, `utils/featBattleFormGrants.ts`, `utils/battleFormView.ts`, `utils/characterSpellIds.ts` (nuovo, per non creare un ciclo di import), `BattleFormTab`.
- **Nomi e testi** (4, 7): `utils/dragonDisciple.ts`, `data/errataSystem.ts`, `data/classFeatureDescriptionsIt/wizard.ts`.
- **Guardia e mappa**: `data/innateSpellConditions.test.ts` in `scripts/test-guardie.mjs`; riga «Innati» di `docs/MAPPA-APP.md`.

## Comandi eseguiti (con risultato)

- Test pertinenti, un file alla volta o a blocchi con `maxForks=2`: i file nuovi del lotto e circa 280 file correlati (innati, forme, incantesimi, oggetti, i18n, stampa): 5.842 verdi, 1 saltato; i 2 rossi trovati (glossario: «+2 di status», «eredità») corretti e rilanciati (66/66).
- `src/utils/qaFixtures.test.ts`: 2.875 verdi, 31 saltati. Con `QA_FIXTURES_WRITE=1` nate le fixture `I3a`-`I3d` e aggiornate Q08, Q09, QFA-02 (campo `conditionKey`).
- `npx tsc -b`: pulito. `eslint` sui file toccati: 0 errori, 1 avviso preesistente (`errataSystem.ts:630`).
- Poi unita la base fino a cd7aa28f4 (scudi e oggetti «altri»), con conflitti in `qaFixtures.ts` e `itemSpellFrequency.dom.test.tsx` risolti tenendo entrambe le parti; rigenerati i dati e rilanciati 10 file del lotto: 3.116 verdi, 32 saltati; `tsc -b` pulito.
Dopo la revisione (approvata) e il via del coordinatore, sulla punta a12b00f81 con la base non avanzata:

- `npx tsc -b`: 0 errori.
- check:delegato `--base origin/lavoro/migliorie-6`: **VERDE** (58 file cambiati, eslint 0 problemi su 48 file, fixture QA verdi, 63 file di test verdi; area saltata perché senza `--allow`).
- test:guardie, con audit: **tutto verde in 622 s** (principale 94 file, 5.327 verdi e 32 saltati; audit 13 file, 185 verdi; isolati 3 file, 14 verdi).

## Checklist

1. Test rosso prima del fix: **no per il punto 2**, sì per gli altri (sotto).
2. Stringhe in entrambe le lingue: **sì** (la guardia controlla EN e IT di ogni condizione).
3. Nomi inglesi nell'interfaccia italiana: **sì**, nessuno slug a schermo.
4. Slug e `_id`: **sì** (la tabella è per `_id` della fonte, come il registro, che risolve anche lo slug).
5. Livello: **sì**; Advanced Runelord Magic e i ranghi 8°-9° seguono il livello.
6. Righe inerti nel pannello situazionale: **n.a.**, il pannello non è toccato; le spunte nuove stanno sulla riga dell'innato e bloccano davvero il Lancia.
7. Dati calcolati non salvati: **sì**; si salva solo la spunta (`activeToggles`).
8. Desktop e mobile: **sì** (stessi componenti), non provato nel browser.
9. Doppia applicazione: **n.a.**
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale o dalla description: **sì** per i punti 3, 6 e 7 (manuale); il punto 8 è verificato **solo sulle description** (vedi «Non verificato»).
12. Advisor: **sì**.
13. Estensione ad altri casi: **sì**, la guardia legge tutte le fonti del registro.
14. Test di tutta l'area: **sì** (sopra). Aspettative cambiate: `battleFormInnateLimits` (la riga di Forma Animale ora ha la condizione), `SpellsPanel.innateSources.dom` (nome + condizione), `innateSpellFeatsCoverage` e `featPlanChoices.innatePools` (Advanced Runelord, ranghi 8°-9°, Strisciare), `customItemSpells` (il riposo ridà gli orari), `innateSlugResolution` (id vero).
15. Tutte le strade dello stesso dato: **sì**, «Altri lettori controllati».
16. Collisioni e doppioni: **sì**, due righe dello stesso incantesimo a volontà con e senza condizione restano due.

## Test visti rossi prima del fix

- Punto 5: `mythicPoints.dom.test.tsx` (etichetta «Punti Eroe»).
- Punto 7: `slothSinSpells.test.ts`.
- Punto 4: `dragonNames.test.ts`.
- Punto 1: `customItemSpells.test.ts`, `itemSpellFrequency.dom.test.tsx`.
- Punto 3: `battleFormInnateLimits.test.ts` (3 rossi disattivando `innateFormStatistics`, test scritti insieme al codice).
- Punto 6: `runelordMythic.test.ts` (il calcolo di CD e attacco, rosso disattivando il ramo mitico).
- Punto 8: la guardia `innateSpellConditions.test.ts` ha trovato Suono Fantasma al posto di Figment; `innateRequiredEffect.dom.test.tsx` è rosso quando l'effetto richiesto non è in libreria (così è emerso).
- Punto 2: il test nuovo non è stato lanciato prima del fix.

## Regole

- Punto 6, War of Immortals: «Your proficiency bonus when using mythic proficiency is 10 plus your level.»; descrizione dei tre talenti: «Use mythic proficiency to determine any attack rolls or spell DCs.» Elenchi dei peccati: Lost Omens Rival Academies, p. 115.
- Punto 7, Rival Academies p. 115: «6th: collective transposition, teleport».
- Punto 3, Pathfinder #171 Hurricane's Howl, descrizione del talento.
- Punto 8: ogni voce viene dalla description del talento o del retaggio (guardia). Esempi: «You can target only yourself with these spells.» (Fade Presence), «but only while within your curse maelstrom state» (Accursed Magic), «you can cast the spell only while in a Daydream Trance» (Dream Magic), «only while in sentinel form» (Desperate Wish).
- Sprite, Fey Cantrips: «You gain Figment and Light as primal innate cantrips. If you have the kirakor sprite heritage, you also gain Detect Magic […] draxie sprite heritage, you also gain Prestidigitation.»

## Da ricontrollare nel browser

Tutte a 1440 e a 375, in italiano e in inglese. Le quattro fixture `I3*` sono nuove, in questo branch (`scripts/qa/fixtures`).

Import: Personaggi → importa il JSON → apri la scheda. Etichette qui in italiano.

**`I3a-guerriero-runelord-mitico-L18`**

1. Testata della scheda: il contatore si chiama «Punti Mitici» (EN «Mythic Points»); i suoi pallini «Punto Mitico 1 di …».
2. Incantesimi → Innati: tre righe (Indebolire, Duplicare il Nemico, Preveggenza), tutte di rango 9. Striscia «Incantesimi innati (competenza mitica)» con CD **38**, attacco **+28**, «Mitico»; nessuna altra striscia degli innati con numeri diversi per queste righe.
3. Lancia Indebolire: la finestra dei dadi/del lancio dà CD 38. Stampa (anteprima): stessi 38 e +28, e «Punti Mitici».

**`I3b-guerriero-innati-condizioni-L20`**

4. Incantesimi → Innati: Invisibilità e Silenzio dicono «solo su di te»; Respiro di Vita «solo in forma di sentinella; lanciarlo la fa finire»; Forma Animale «solo la forma di canide»; Forma Mostruosa «solo la fenice; il famiglio dev’essere adiacente a te»; Guarigione (Amuleto dell’ora) senza condizione. In inglese: «only on yourself», «only the canine form», «only a phoenix; your familiar must be adjacent to you».
5. Reclamare Maledizione, Sigillare il Destino, Disastro Inevitabile: «Lancia» spento e spunta «solo nello stato di Vortice della Maledizione». Metti la spunta a una riga: si accendono tutte e tre. Ricarica la pagina: la spunta resta.
6. Respiro di Vita: «Lancia» spento, riga «attiva l’effetto «Trasformazione Stellare» per lanciarlo». Aggiungi l'effetto Trasformazione Stellare dalla libreria degli effetti: «Lancia» si accende; toglilo: si rispegne.
7. Guarigione dell'Amuleto: Lancia → compare «Disponibile di nuovo» → premilo: l'uso torna. Lancia di nuovo → Riposo: l'uso torna.
8. Linguetta Forma → Forma Animale: solo il canide, con l'avviso «solo la forma di canide». Forma Mostruosa: solo la fenice, con l'avviso del famiglio adiacente.
9. A 375: le condizioni lunghe e la spunta vanno a capo dentro la riga, senza scorrimento orizzontale, e «Lancia» resta toccabile.

**`I3c-guerriero-drago-delle-nuvole-L16`**

10. Linguetta Forma → Forma di Drago, tipo di drago solo «Nuvole», rango 8 → «Attiva forma»: Artiglio +28 3d10+12 taglienti; Fauci +28 2d10+12 perforanti + 1d12 elettricità; Coda +28 3d10+12 contundenti; Corno +28 3d8+12 perforanti. Avviso del soffio: cono di 9 m, 6d12+4d6 da elettricità, CD 30 su Riflessi (EN «30-foot cone»), e «Puoi camminare su nuvole e nebbia».

**`I3d-guerriero-madre-diletta-L17`**

11. Beloved Mother (punto 2): Incantesimi → Innati: Forma Animale e una riga Strisciare di rango 5 con «solo lanciando Forma Animale (1 azione in più); non ti colpisce; finisce se Congedi la forma» (EN «only while casting Animal Form (1 more action); …»), ognuna col suo uso 1/1; «Lancia» attivo su Strisciare. Linguetta Forma → Forma Animale: solo il serpente.

**Senza fixture**

12. Draghi (punto 4): un PG con Dedizione del Discepolo del Drago → l'elenco dei tipi mostra Nuvole, Raffica, Gioia, Runico (mai Nuvola, Sbarramento, Diletto, Runa).
13. Accidia (punto 7): Mago con la scuola runica dell'Accidia → descrizione del privilegio: al 6° rango c'è anche Teletrasporto (EN «teleport»).

## Misure CSS

Nessun CSS toccato.

## Non verificato

- Niente è stato visto nel browser. Da guardare in particolare: righe innate con condizioni lunghe a 375 (Strident Command, Nodal Regeneration, Azarketi) e la spunta nella cella del nome.
- Suite completa, `test:isolated`, audit degli effetti completo, build: non lanciati (solo la parte compresa in `test:guardie`).
- Le condizioni coprono le frasi che il filtro della guardia riconosce; una restrizione scritta in modo diverso può sfuggire.
- Le condizioni del punto 8 sono state lette dalle description JSON, non confrontate coi manuali in txt.

## Visto di passaggio

- La base ha `innateSlugResolution.test.ts` rosso (vedi Esito).
- Le *attivazioni* orarie degli oggetti creati dal giocatore e dei materiali non hanno «Disponibile di nuovo» e il riposo non le ridà.
- `StatsHeader.tsx` non è usato da nessuno e scrive ancora «Punti Eroe».
- Le trance e il vortice di maledizione non sono nella libreria effetti: i loro bonus e penalità (Trance dei Sogni a Occhi Aperti: -1 a Percezione, +1 su Volontà) non si possono accendere sulla scheda.
- Soul Vessel Mount usa la competenza mitica per i Colpi della cavalcatura: non modellata.
- Form of the Dragon: la forma non è bloccata all'esemplare draconico (c'è solo la condizione scritta; i talenti di stirpe Sangue di Drago la allargano).
- Con Fey Cantrips un Kirakor può creare anche visioni, ma la riga del Figment del retaggio resta «solo suoni» (la riga del talento è senza limite).

- Pest Form di Cat Sith e Cursed Bluebird (gatto, uccellino) e Form of the Dragon: la forma ammessa è solo scritta, la linguetta Forma offre anche le altre.
- Commandeer Hellmouth: l'alternativa dopo 8 ore (Teletrasporto Interplanare) non è tracciata, come prima.
- Kitsune Spell Familiarity offre ancora Suono Fantasma perché la sua description lo nomina (nel Remaster sarebbe Figment): non toccato.

## Decisioni

- **Esclusioni della guardia** (la frase sembra una restrizione ma non è una condizione di lancio): Bone Investiture, Transcend the Azimuth, Borrow Memories, Cunning Tinker, Dominating Gaze, Call the Mob!, Homing Drake, Reimagine, Storyteller's Mask, Vigilant Benediction; il motivo di ognuna è in `innateSpellConditions.test.ts`.
- **Punto 1**: il brief diceva che gli orari tornavano solo col riposo; in realtà non tornavano nemmeno col riposo (solo con «Ripristina usi» nell'equipaggiamento). Ora fanno come gli oggetti ufficiali: pulsante e riposo.
- **Punto 2**: Strisciare ha un uso suo, non condiviso con la forma, e non è bloccato.
- **Punto 3**: le statistiche del talento valgono per la fonte «incantesimo» quando Forma di Drago si ha solo come innato; se la si conosce anche altrimenti compare la fonte del talento da scegliere. Il soffio è una riga di testo (senza pulsante di tiro).
- **Punto 4**: le etichette singole dei draghi sono i nomi approvati senza preposizione.
- **Punto 5**: «mitico» = il PG ha un talento effettivo col tratto mythic (non c'è la scelta della Chiamata).
- **Punto 8, blocco o spunta**: Desperate Wish aspetta l'effetto «Trasformazione Stellare» (è in libreria); Accursed Magic e Dream Magic (Sonno) hanno la spunta sulla riga, perché i loro effetti non sono in libreria. Tutte le altre condizioni dipendono dal bersaglio, dal luogo o da uno stato che la scheda non conosce: testo, senza blocco (scheda da tavolo). Per Phoenix's Flight l'adiacenza del famiglio non è verificabile: testo.
- **Punto 8, ampliamento**: oltre alle 17 ho dato la condizione a tutte le fonti trovate dalla guardia, così la guardia non ha una lista di arretrati.
- **Nomi italiani nuovi, da confermare**: «competenza mitica», «Mitico»; «gemma sulla fronte» (head gem), «Sede del Potere», «Trance dei Sogni a Occhi Aperti» e «Vortice della Maledizione» (già usati altrove nell'app), «verme purpureo», «Fray» lasciato in inglese, «identità da vigilante» / «identità sociale», «forma di falso sacerdote», «forma di sentinella»; i testi `spells.innate.condition.*`, `spells.innate.needsEffect`, `battleForm.warn.cloudDragon`.

## Altri lettori controllati

- `conditionKey`: riga innata, stampa (`printSpells`), `audit/visibleSheet`, `spellListData` (le righe a volontà con una condizione non si fondono più con quelle senza: voluto).
- `formOnly`: `battleFormTab` (famiglie, ranghi, scelte).
- `mythicProficiency`: strisce, righe, finestra dei dadi, stampa, `visibleSheet`.
- Il lancio di un innato passa solo da `InnateSpellsTab` (`onConsumeInnateUse` ha un chiamante).

## Advisor

Consultato all'inizio (un commit per punto; guardia che legge le description; blocco solo se lo stato è verificabile) e prima di chiudere.

## Lezione nuova / Candidato hook / Candidato strumento

Candidato strumento: un test generale che ogni effetto richiamato per `_id` dal codice sia nella libreria degli effetti (per le condizioni degli innati c'è ora in `innateSpellConditions.test.ts`; due dei tre effetti che volevo usare non c'erano).

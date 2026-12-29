# Seguiti dell'Apocalypse Rider, terzo giro

## Esito

Fatti i nove punti. Branch `claude/fix-apocalypse-rider-3`, da `origin/lavoro/migliorie-6` (d07ccb50a), PR in bozza verso `lavoro/migliorie-6`.
La base è avanzata durante il lavoro (17b867e14, con la #716): unita nel branch senza conflitti (sette file in comune, tutti fusi da git).
Dopo la revisione (#722 approvata senza rilievi) e il via del coordinatore: unito `origin/lavoro/migliorie-6` con la #709 e la #720 (a26df3221, senza conflitti); `tsc -b`, `check:delegato` e `test:guardie` verdi.

## File e comportamento

1. **Specializzazione del compagno di classe.** `utils/animalCompanion.ts`: nuova `toggleClassCompanionSpecialization(pg, fonte, id)`, che passa a `toggleCompanionSpecialization` il compagno stesso come scope. `ClassCompanionPanel.tsx` la usa. Con «Ecco, un Cavallo Pallido» un compagno di classe che non è la cavalcatura non accetta più una specializzazione oltre i suoi posti. Dall'interfaccia il caso era già chiuso dai bottoni disattivati (`CompanionSpecializations` conta i posti con lo scope): il buco era nella funzione chiamata dal pannello.
2. **Rovina Immortale, promemoria.** `data/pets.ts`: nuova capacità `ac-immortal-ruin` «Rovina Immortale» nell'elenco delle capacità della cavalcatura apocalittica, sulla carta Compagni e nelle finestre di classe, come «Cavalcatura Apocalittica» e «Terrore Notturno». Testo: «Finché sei cosciente ed entro 9 m, non può essere uccisa. A 0 Punti Ferita si stabilizza subito e la sua condizione di Morente non può aumentare; la condizione di Condannato non può aumentare a 4 o più. Se ti allontani oltre 9 m o diventi Privo di Sensi, perde questi benefici e potrebbe morire.» Solo la cavalcatura, solo col talento al livello.
3. **Guarigione rapida: vale la più alta.** `utils/recalcDefenses.ts`: finché Rubare la Morte dura, la sua guarigione rapida è una fonte di `character.fastHealing` (`derived:feat:steal-death`), quindi l'elenco delle Difese e la stampa tengono solo la più alta, come per le altre fonti. `utils/stealDeath.ts`: `riderFastHealing` dà il valore che vale per il cavaliere e l'eventuale fonte più alta; il bottone «Inizio del turno» cura quel valore. `StealDeathControl.tsx`: per il cavaliere, quando un'altra fonte è più alta, una riga in più: «Hai una guarigione rapida più alta ({fonte}, {valore}): per te vale quella, non si sommano.» (chiave nuova `pets.stealDeath.higher`, EN e IT). La cavalcatura non cambia: ha solo Rubare la Morte. `stealDeathFastHealing` è passata in `companionStage.ts` (riesportata da `stealDeath.ts`) per non creare un ciclo di import.
4. **Velocità coi nomi.** In italiano «volo», «nuoto», «scalata», «scavo» al posto dei verbi:
   - righe delle creature (`utils/monsterTextIt.ts`, `SPEED_KINDS_IT`) e dettagli della tabella B3 (`utils/monsterRowsIt.ts`: «scavo solo nella sabbia», «scavo solo nel ghiaccio», «scalata solo sulla pietra», «scalata solo sul ghiaccio»);
   - forme di battaglia (`battleForm.speed.climb` «Scalata», `.burrow` «Scavo»; volo e nuoto erano già nomi);
   - pacchetti (`customPackUi.opt.swim/fly/climb/burrow`: «Nuoto», «Volo», «Scalata», «Scavo»);
   - estensioni (stesso difetto fuori dall'elenco del brief, vedi Checklist 13): Schiavi Mobili del Necromante (`necromancer.move.*`), Incantesimo Sovraccarico (`necromancer.overburdening`: «({b} m alle Velocità di scalata, volo e nuoto)»), costrutto dell'inventore (`InventorModal.tsx`, «nuoto»).
   - **testi tradotti** (stesso difetto, trovato dopo la revisione dell'advisor): 119 corrispondenze in incantesimi (le forme: «Velocità 9 m, volo 27 m», «Velocità di scavo»), oggetti, talenti, azioni, creature (capacità, evocazioni, Monster Core), Inventore e specializzazioni di classe. 22 file di dati; uno script di sola lettura ha confrontato ogni file con HEAD: cambia solo il verbo in nome (più una maiuscola, «una Velocità di volo»).
   - Le azioni restano verbi: Volare, Nuotare, Scalare, Scavare (`translations.ts`, note delle abilità «+4 a Scalare o Nuotare», testi dei talenti).
   - `docs/GLOSSARIO-IT.md`: una riga con la regola; `i18n/glossario-vietati.json`: regola nuova `velocita-col-verbo` (verbo + distanza, «Velocità di» + verbo).
5. **Audit dell'Apocalypse Rider.** `docs/audit/overrides/archetype-apocalypse-rider.json`: Dedizione da D/H a P/L, «Behold, a Pale Horse» da B ad A, Night Terror da B a P, Soul Vessel Mount da B ad A; note di Steal Death e Immortal Ruin aggiornate. `docs/audit/archetype-apocalypse-rider.md`, `INDEX.md` e `RIEPILOGO-APERTI.md` rigenerati con `node scripts/audit-class.mjs --archetype apocalypse-rider` (non a mano). Ora: 16 voci, A 2, B 6, C 2, D 2, P 4.
6. **«To War!».** `data/i18n/feats.it.json` (`1fH3M3XaUWWOJZFM`): «qualsiasi nemico sul tuo cammino che sia più piccolo della tua cavalcatura apocalittica di almeno una taglia». Originale: «any foes in your path up to one size smaller than your apocalypse mount» (stesso senso di Travolgere: creature più piccole di almeno una taglia).
7. **Tratti sulla carta.** `data/pets.ts`: campo `cardTraits` sul tipo di compagno, l'unicorno ha `beast`, `fey`, `holy`. `utils/companionStats.ts`: `addedTraits` è l'unione senza doppioni di tratti del tipo, tratti dell'auspicio (solo con la specializzazione auspicio e il «Tratto dei servitori» scelto: celestiale e sacro, immondo ed empio, monitor) e tratti di Rovina Immortale. La riga «Tratti» esisteva già in `PetsPanel` e `ClassCompanionPanel`: ora si riempie anche per questi casi.
8. **«Empio» per unholy.** `i18n/it.ts` (`champion.companion.note`: «sacro o empio»); `utils/championBlessingSystem.ts` (due testi dell'Armamento Radiante: «sacra/empia», «empia se sei empio»); `data/i18n/equipment.it.json` (8 oggetti: Catena Sacra, Simbolo del Conflitto nei tre gradi, runa Sacro, Piuma di Balisse, Cero della Santificazione, Simbolo Splendente); `data/i18n/feats.it.json` (Armamento Radiante, Replica Divina). Ogni voce confrontata con l'originale inglese: cambiate solo quelle dove l'inglese dice «unholy». Regola nuova `empio-non-profano` in `i18n/glossario-vietati.json` (25 corrispondenze prima, 0 dopo).
9. **Stile della riga «Tratti».** `PetsPanel.tsx`: le righe della griglia delle statistiche usano le classi `pet-stat-line`, `pet-stat-wide`, `pet-stat-note` al posto degli stili inline; regole in `styles/class-companion.css`, con gli stessi valori di prima.

Di contorno: `docs/MAPPA-APP.md` §2.14 (Rubare la Morte in `character.fastHealing`, tratti sulla carta, promemoria di Rovina Immortale), commento di `utils/petStats.ts`.

### Regole

- **Guarigione rapida.** Player Core (txt, riga ~31514) dice solo che i Punti Ferita tornano ogni round all'inizio del turno. Una frase «non si somma, vale la più alta» nei manuali non l'ho trovata (cercato «fast healing» con highest, stack, more than one): mi baso sul brief e sul comportamento che l'app aveva già per le altre fonti (`recalculateResistances` tiene la più alta). Nessuna pagina inventata.
- **Rubare la Morte** (War of Immortals, description JSON): «For the next minute, you and your apocalypse mount gain fast healing 5 as long as you are within 10 feet of each other.»
- **Rovina Immortale** (description JSON): «While you are conscious and within 30 feet of your apocalypse mount, it can't be killed. If your apocalypse mount is reduced to 0 Hit Points, it immediately stabilizes and its dying condition can't increase. If its doomed condition would increase to 4 or more, it doesn't increase. However, if you move more than 30 feet away from your apocalypse mount or go Unconscious during this time, your apocalypse mount loses these benefits and might die.»
- **Unicorno** (Feybound, p. 24; txt riga ~2170): «UNCOMMON BEAST FEY HOLY».
- **Cavalcatura Auspicale** (Player Core 2, txt riga 6137, uguale alla description JSON): «It gains the celestial, fiend, or monitor trait […] It also gains the holy trait if it's a celestial or the unholy trait if it's a fiend.»
- **Ecco, un Cavallo Pallido** (description JSON): «Your apocalypse mount gains one specialization of your choice.»

### Altri lettori controllati

- `character.fastHealing`: `DefensePanel` (elenco), `PrintSheet` / `printSheet` / `printLayout` (stampa), `effectDescribe`, `NecromancerModal` (usa un testo suo, non il campo del PG). Tutti leggono l'elenco già ridotto alla più alta: nessuno somma.
- `PetCombatStats.addedTraits`: `PetsPanel` e `ClassCompanionPanel` (riga «Tratti»); prodotto solo da `calculateCompanionStats`.
- `monsterSpeedsTextIt`: `GMMonsterStatBlock` (bestiario del GM ed evocazioni). `SPEED_DETAILS_IT`: solo `monsterTextIt`.
- `battleForm.speed.*`: `BattleFormTab`.
- `customPackUi.opt.*` (swim, fly, climb, burrow): `CustomEffectEditor` (menu «Tipo di movimento» dell'effetto Velocità), unico lettore di queste quattro chiavi; gli altri lettori di `customPackUi.opt.*` (`CustomClassEditor`, `CustomItemModal`, `CustomPackModal`, `customItems.ts`) passano abilità, gradi e categorie, mai un tipo di movimento. Nessuno le usa per l'azione.
- `necromancer.move.*`: `NecromancerModal`, riga «Schiavi Mobili (Velocità aggiuntiva)».
- Dopo l'unione della base: `InventorModal.tsx` tiene «nuoto» (riga 590).

## Comandi eseguiti

Tutti con `--poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`.

- Punti 1, 2, 7, 9: test dei compagni, 34 file, 655 verdi e 2 saltati; `npx tsc -b` ed eslint puliti.
- Punto 3: 8 file (Rubare la Morte, pannello Difesa, cicli di import, andata e ritorno dello stato, ricalcolo idempotente) con 87 test verdi; poi 33 file dell'area difese e riposo con 582 test verdi; `npx tsc -b` ed eslint puliti.
- Punto 4: 28 file (testi delle creature, scheda del mostro, forme di battaglia, pacchetti, Necromante, Inventore) con 419 test verdi; `vitest.isolated.config.ts` su `monsterRowsItScan.test.ts`: 7 verdi; eslint pulito.
- Punti 6 e 8: `glossarioVietati`, `formeTestiIt`, `caratteriSospetti`, `creatureNameLots`, Campione: 5 file, 109 test verdi; i due JSON si leggono (`JSON.parse`).
- Punto 5: `node scripts/audit-class.mjs --archetype apocalypse-rider`, poi `--index` (nessun'altra differenza).
- Sullo stato unito con la base (cef8cc86f): `npx tsc -b` pulito; test dell'area (compagni, Rubare la Morte, difese e riposo, testi delle creature, scheda del mostro, forme di battaglia, pacchetti, Necromante, Inventore, Campione, glossario, fixture QA, cicli di import, ricalcolo idempotente): 141 file, 5038 verdi e 32 saltati, 139 s.
- **Controlli finali** (via del coordinatore, sullo stato unito a26df3221): `generate:pf2e-data`; `npx tsc -b` 0 errori; `check:delegato --base origin/lavoro/migliorie-6` VERDE (55 file; residui, stili, i18n, dati, eslint su 26 file, fixture QA, 18 file di test vicini; note: area saltata senza `--allow`, aspetto toccato in 2 file); `test:guardie` senza `--skip-audit` verde: 94 file, 5660 verdi e 32 saltati; isolati 14 file, 195 verdi e 3 saltati; audit 3 file, 14 verdi.
- Dopo i testi tradotti (ee63f34f3), a un fork perché il PC era occupato dai controlli di un'altra sessione: `glossarioVietati`, `formeTestiIt`, `caratteriSospetti`, 3 file, 72 verdi (40 s); i JSON si leggono. Non rilanciati `tsc` (nei due `.ts` cambiano solo stringhe) né i test che caricano i dati di gioco.
- test:guardie: verde, vedi «Controlli finali».

## Checklist

1. Test rosso prima del fix: sì, vedi sotto; il punto 9 è uno spostamento di stile senza test.
2. Stringhe in due lingue: sì; `pets.stealDeath.higher` in `en.ts` e `it.ts`; la capacità «Rovina Immortale» ha nome e testo in inglese e in italiano.
3. Niente inglese in italiano: sì; distanze in metri (9 m); i tratti nuovi passano dalle etichette dei tratti già tradotte (Bestia, Fata, Sacro, Celestiale, Immondo, Empio, Monitor).
4. Slug e `_id`: sì; Rovina Immortale e Rubare la Morte usano la tabella di `companionStage.ts` (slug e `_id`), il promemoria è provato con tutti e due.
5. Livello: sì; i rilevatori passano da `getEffectiveFeats`, sotto la soglia promemoria e tratti non compaiono (test già presenti per i tratti, nuovo per il promemoria).
6. Pannello situazionale: non applicabile, niente di nuovo lì.
7. Dati calcolati non salvati: sì; la voce di guarigione rapida è `origin: 'derived'` e si ricostruisce a ogni ricalcolo; si salva solo il conteggio degli usi, come prima. I tratti sono derivati.
8. Desktop e mobile: stessi componenti nelle due schede (`PetsPanel`, `ClassCompanionPanel`, `DefensePanel`, `StealDeathControl`); schermate in «Da ricontrollare nel browser» a 1440 e 375.
9. Doppia applicazione: sì; il bottone del cavaliere cura un solo valore (il più alto), non Rubare la Morte più l'altra fonte; provato con un test. La cavalcatura cura solo il suo.
10. Report = codice: sì; conteggi presi da git e dai test.
11. Regola dal manuale: sì dove c'è (sopra); per «vale la più alta» dichiaro che la frase nei manuali non l'ho trovata.
12. Advisor: sì (sotto).
13. Estensione ad altri oggetti, una riga per ognuno:
    - `necromancer.move.climb/swim/fly` («scalata», «nuoto», «volo»): la riga «Schiavi Mobili (Velocità aggiuntiva)» elenca Velocità, non azioni. Test: `monsterTextIt.test.ts` › «anche le etichette delle Velocità…».
    - `necromancer.overburdening`: la penalità è «alle Velocità di scalata, volo e nuoto» (inglese: «for climb, fly, swim» Speeds). Stesso test.
    - `InventorModal.tsx`, riga Velocità del costrutto: «nuoto 6 m». Nessun test suo (stringa nel componente): in «Da ricontrollare».
    - «Roadkill» / «Investito» (`feats.it.json`, `ts2A1XeuPRzaCZgA`): stessa frase sgrammaticata di «To War!» («fino a una taglia più piccole del veicolo»), originale «up to one Size smaller than the vehicle»; ora «creature più piccole del veicolo di almeno una taglia».
    - «empio»: le tredici voci del punto 8 (1 in `it.ts`, 2 in `championBlessingSystem.ts`, 8 oggetti, 2 talenti), ognuna letta con l'originale accanto.
    - Testi tradotti coi verbi di Velocità: è la stessa sostituzione, un atomo alla volta (verbo + distanza, «Velocità di» + verbo); non riletti uno per uno con l'originale, perché cambia solo la parola del tipo di Velocità. Test: la regola `velocita-col-verbo`.
14. Test dell'area: sì sullo stato unito, vedi «Comandi eseguiti»; dopo i testi tradotti solo le tre guardie leggere. Con grep sui `*.test.ts(x)` nessun test aspetta il testo vecchio dei dati (restano titoli di test, azioni e input di funzioni); i sei file che citano i verbi (`SituationalHeritageChoices`, `activeEffects`, `beastkin1k`, `checkRollDegree`, `featChoicePending`, `recalcMovementSenses`) stanno nei filtri già lanciati solo in parte: li coprono i controlli del coordinatore. Attese cambiate per ordine del brief (verbi → nomi): `monsterTextIt.test.ts`, `monsterRowsIt.test.ts`, `creatureQaN241.test.ts`, `GMMonsterStatBlock.test.tsx`. Nessuna attesa allentata.
15. Strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni: sì; chiave i18n nuova unica; id `ac-immortal-ruin` unico fra le capacità; `derived:feat:steal-death` unico fra le voci di guarigione rapida; classi CSS nuove col prefisso `.pets-panel`.

## Test visti rossi prima del fix

- Punto 1: `apocalypseMount.test.ts` › «compagno di classe che non è la cavalcatura…» (scritto prima senza lo scope per vederlo rosso).
- Punto 2: `apocalypseMount.test.ts` › «%s: il promemoria che la cavalcatura non muore entro 9 m, dal 20°» (slug e `_id`); `ClassCompanionPanel.apocalypse.test.tsx` › «Rovina Immortale: il promemoria…».
- Punto 3: i quattro test nuovi di `stealDeath.test.ts` («senza altre fonti è nelle Difese…», «una più bassa o uguale non si somma…», «una più alta vale al posto di Rubare la Morte…», «al secondo uso Rubare la Morte (6) supera il 5 dell'altra…»; Tonico Lenitivo 1 / 3 / 5 / 10) e `DefensePanel.stealDeath.dom.test.tsx` › «è nell'elenco delle Difese; con una guarigione rapida più alta vale quella e il bottone lo dice».
- Punto 4: `monsterTextIt.test.ts` (tre test, compreso quello nuovo sulle etichette), `monsterRowsIt.test.ts` › «velocità: capacità, incantesimi e tabella B3», `creatureQaN241.test.ts` › «FL8 Vermlek Centauro…», `GMMonsterStatBlock.test.tsx` › «riga Velocità: coccodrillo…».
- Punto 7: `apocalypseMount.test.ts` › «il tratto dei servitori scelto…», «con Rovina Immortale i tratti si uniscono…», «l'unicorno ha sempre…»; `ClassCompanionPanel.apocalypse.test.tsx` › «destriero auspicale e unicorno: la riga «Tratti» in italiano». Il test «niente senza la scelta…» non è mai stato rosso (fissa il caso negativo).
- Punto 8: la regola `empio-non-profano` trovava 25 corrispondenze prima delle correzioni (1 in `it.ts`, 20 in `equipment.it.json`, 2 in `feats.it.json`, 2 in `championBlessingSystem.ts`, contate con uno script sul testo di HEAD) e 0 dopo. Il test `glossarioVietati` non l'ho lanciato con la regola e senza le correzioni: la prova del rosso è il conteggio.
- Punto 4, testi tradotti: la regola `velocita-col-verbo` trovava 121 corrispondenze nei 22 file prima delle correzioni (contate su HEAD) e 0 dopo (`glossarioVietati` verde).
- Punti 5, 6 e 9: nessun test (documenti generati, una frase tradotta, spostamento di stile).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in `class-companion.css` perché lo importa solo `PetsPanel`, che è l'unico a usare queste righe. Nessun `!important`, nessuno stile inline rimasto su quelle righe.
- Elementi toccati: `.pets-panel .pet-stat-line`, `.pets-panel .pet-stat-wide`, `.pets-panel .pet-stat-note` (griglia delle statistiche della carta del compagno, linguetta Compagni). Valori uguali agli stili inline di prima (colore secondario, riga su tutta la larghezza, nota a 11 px): atteso prima = dopo.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.pets-panel .pet-stat-line` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| `.pets-panel .pet-stat-wide` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| `.pets-panel .pet-stat-note` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser

Ogni riga a 1440 e a 375, in italiano e in inglese dove c'è un testo.

1. **Promemoria di Rovina Immortale.** Fixture `AR5-ranger-rovina-immortale-L20`, linguetta Compagni, carta del cavallo. Atteso nell'elenco delle capacità: «Rovina Immortale» col testo «Finché sei cosciente ed entro 9 m, non può essere uccisa. A 0 Punti Ferita si stabilizza subito e la sua condizione di Morente non può aumentare; la condizione di Condannato non può aumentare a 4 o più. Se ti allontani oltre 9 m o diventi Privo di Sensi, perde questi benefici e potrebbe morire.» In inglese «Immortal Ruin», con «within 30 feet». Stessa voce nella finestra del Ranger, linguetta del compagno.
2. **Stesso PG, livello 19.** La voce «Rovina Immortale» e la riga «Tratti» spariscono; al 20 tornano.
3. **Rubare la Morte da sola.** `AR5`, linguetta Difese: «Usa Rubare la Morte (guarigione rapida 5)». Dopo il clic, nell'elenco delle Difese: «Guarigione rapida 5» con fonte «Rubare la Morte»; bottone «Inizio del turno: +5 PF a te».
4. **Con una fonte più alta.** `AR5`, Rubare la Morte accesa (5); nel riquadro degli effetti attivi, campo «Cerca effetti…», aggiungi «Tonico Lenitivo» e nella scelta prendi la voce del Tonico Lenitivo (Maggiore), guarigione rapida 10. Atteso: nell'elenco delle Difese una sola riga «Guarigione rapida 10» (fonte Tonico Lenitivo), nessuna riga da 5; sopra, «Hai una guarigione rapida più alta (Tonico Lenitivo, 10): per te vale quella, non si sommano.»; bottone «Inizio del turno: +10 PF a te». Togli 20 PF al PG e premi: +10, non +15.
5. **Con una fonte più bassa.** Come sopra ma con la voce (Inferiore), guarigione rapida 1: elenco «Guarigione rapida 5» (Rubare la Morte), nessuna riga «più alta», bottone «+5 PF a te».
6. **La cavalcatura non cambia.** Nei casi 4 e 5, sulla carta del cavallo: «Inizio del turno: +5 PF alla cavalcatura».
7. **Tratti dell'unicorno.** Fixture `A-guerriero-unicorn-rider-L2`, linguetta Compagni: riga «Tratti: Bestia, Fata, Sacro» (inglese «Traits: Beast, Fey, Holy»).
8. **Tratti dell'auspicio.** Fixture `AR4-campione-destriero-auspicale-L18`, carta del destriero: senza «Tratto dei servitori» scelto nessuna riga «Tratti»; scegli celestiale → «Tratti: Celestiale, Sacro»; immondo → «Tratti: Immondo, Empio»; monitor → «Tratti: Monitor». Stesso controllo nella finestra del Campione.
9. **Aspetto della griglia della carta.** Qualsiasi compagno animale: le righe delle statistiche (Percezione, tiri salvezza, Velocità, «Tratti», nota piccola) hanno lo stesso aspetto di prima: colore secondario, le righe larghe occupano tutta la larghezza, la nota è più piccola. Nessuno sbordo a 375.
10. **Velocità delle creature.** GM, bestiario del Monster Core, riga «Velocità» in italiano (tra parentesi l'inglese, invariato):
    - Coccodrillo: «6 m, nuoto 7,5 m» (20 ft, swim 25 ft);
    - Aquila: «3 m, volo 18 m» (10 ft, fly 60 ft);
    - Formica Gigante: «12 m, scalata 6 m» (40 ft, climb 20 ft);
    - Ankhrav: «7,5 m, scavo 6 m» (25 ft, burrow 20 ft).
11. **Forme di battaglia.** Fixture `Q16-druido-forme-ordini-L12`, linguetta «Forma», forma «Forma Animale», variante «Serpente»: la riga «Velocità» contiene «Scalata 6 m» e «Nuoto 6 m» (inglese «Climb 20 ft», «Swim 20 ft»).
12. **Pacchetti.** Editor di un oggetto o pacchetto personalizzato, «Aggiungi effetto» → «Velocità di movimento», menu «Tipo di movimento»: le quattro voci «Nuoto», «Volo», «Scalata», «Scavo» (inglese «Swim», «Fly», «Climb», «Burrow»).
13. **Necromante.** Fixture `Q08b-necromante-widespread-fascination-L4`: aggiungi il talento di classe di 4° «Schiavi Mobili», poi finestra del Necromante, linguetta «Schiavi»: riga «Schiavi Mobili (Velocità aggiuntiva)» con «scalata / nuoto» (sotto l'8° non c'è il volo; inglese «climb / swim»). Con «Incantesimo Sovraccarico» (dal livello del talento) la riga finisce con «alle Velocità di scalata, volo e nuoto).»
14. **Inventore.** Fixture `DCP1-inventore-costrutto-L3`, finestra dell'Inventore, al costrutto aggiungi la modifica «Costruzione Anfibia»: «Velocità 7,5 m, nuoto 7,5 m» (con «Mobilità Accelerata» già presa la terrestre è 12 m).
15. **Testi tradotti.** Descrizione dell'incantesimo «Forma Animale», riga del serpente: «Velocità 6 m, Velocità di scalata 6 m, Velocità di nuoto 6 m»; in una forma con la riga breve: «Velocità 12 m, scavo 9 m, nuoto 6 m» (descrizione del talento «Forma di Verme», Worm Form). Nessun «volare», «nuotare», «scalare», «scavare» davanti a una distanza.
16. **«To War!».** Descrizione del talento in italiano: «…muovendosi attraverso lo spazio di qualsiasi nemico sul tuo cammino che sia più piccolo della tua cavalcatura apocalittica di almeno una taglia.»
17. **«Empio».** Finestra del Campione, nota del Destriero Fedele: «Se hai il tratto sacro o empio…»; Armamento Radiante: «sacra/empia», «empia se sei empio»; descrizione del Simbolo del Conflitto: «sacro o empio», «effetti sacri ed empi».

Non raggiungibile coi clic: il punto 1 (i bottoni erano già disattivati), coperto dal test.

## Non verificato

- Niente nel browser (ordine del brief): tutte le righe sopra, e le misure CSS.
- Suite completa, `test:isolated` intero, audit degli effetti, build: non lanciati (controlli del coordinatore).
- La frase del manuale per «la guarigione rapida non si somma»: non trovata.
- `RIEPILOGO-APERTI.md`: il generatore ha tolto dalla sezione dei bug aperti da più cicli sette righe (B201, B092, B107, B108, B109, B110, B122). Nel registro risultano tutti corretti o risolti, quindi la sezione era vecchia; non ho controllato altro di quel file.
- I testi italiani delle creature (descrizioni e capacità) con «profano»: letti con l'originale accanto solo per decidere se toccarli; dove l'inglese dice «profane» o «desecrate/defile» sono rimasti. Non ho riletto le frasi per altro.

## Decisioni

1. **Punto 1:** una funzione sola per il compagno di classe (`toggleClassCompanionSpecialization`) invece di passare lo scope dal pannello: il pannello non deve sapere come si costruisce.
2. **Punto 2:** il promemoria è una capacità della carta (`PetAbility`), come «Cavalcatura Apocalittica» e «Terrore Notturno»: niente interruttori, perché non cambia numeri (l'immortalità si gestisce al tavolo).
3. **Punto 3:** Rubare la Morte entra in `character.fastHealing`, così elenco e stampa mostrano una riga sola, la più alta. A parità di valore resta in elenco la fonte della scheda. Il bottone del cavaliere cura la più alta e lo dice. Le voci situazionali (con una condizione) non contano nel confronto: non si sa se valgono in quel momento. La cavalcatura resta com'era.
4. **Punto 4:** esteso a Necromante e Inventore (stesso difetto); i nomi delle azioni e le note delle abilità («a Scalare o Nuotare») restano verbi, come da glossario.
5. **Punto 6:** «più piccolo … di almeno una taglia» e non «fino a una taglia più piccolo»: il senso dell'originale è «di una taglia in meno o ancora più piccoli». Corretto anche «Roadkill» («Investito»), che aveva la stessa frase.
6. **Punto 7:** i tratti dell'auspicio si vedono solo con la specializzazione auspicio presa e il tratto scelto; un solo produttore (`calculateCompanionStats`) per tutte le fonti di tratti.
7. **Punto 8:** aggiunta la regola di glossario perché l'errore non torni; «profano» resta dove l'originale dice «profane» (Patto Profano, Silenziare il Profano, «influenze sacre o profane» di Consultare gli Spiriti, Camminatore Diurno, Diritto di Retribuzione, la Fratellanza Blasfema, creature).
8. **Punto 5:** stati scelti leggendo il codice: Dedizione P (anatema solo testo), Cavallo Pallido A, Terrore Notturno P (il fallimento critico che diventa fallimento è solo testo), Soul Vessel A.
9. **Base avanzata:** unita nel branch invece di lasciare alla revisione un diff su una base vecchia; nessun conflitto.

## Visto di passaggio (non fatto)

- Il drago da sella (tratto drago) e lo squalo (acquatico) non mostrano tratti sulla carta: il brief chiedeva unicorni e cavalcature auspicali. Con `cardTraits` basta una riga per tipo.
- Un unicorno come cavalcatura apocalittica con Rovina Immortale mostrerebbe insieme «Sacro» ed «Empio» (unione dei tratti). Caso di regole da decidere.
- La debolezza della cavalcatura auspicale (sacro o empio, secondo il tratto) non compare fra le difese sulla carta.
- Il testo italiano di Rovina Immortale dice «daimon» mentre l'etichetta del tratto è «Daemon».
- Due oggetti hanno il nome e la descrizione che non concordano: «Catena Sacra» (nome) e «cotta sacra» (nel testo); «Cero della Santificazione» (nome) e «candela di santificazione» (nel testo).
- Nei testi tradotti la maiuscola di «Velocità» non è uniforme («velocità di volo» in diversi incantesimi): lasciata com'era.
- La runa Sacra / Empia: il nome dell'oggetto è al maschile («Sacro», «Empio»), i testi del Campione la chiamano al femminile («sacra/empia»). Lasciato com'era.
- `src/audit/ruleCoverage.json` (nota di `BaseSpeed`) scrive «scalare, scavare» parlando di Velocità: è una nota interna, non a schermo.
- `necromancerThrallModel.ts`, commento: «Velocita' di scalare/nuoto».
- Descrizioni italiane delle creature: due rese diverse della stessa frase inglese in più punti (per esempio «tulipano profano» / «profano tulipano», zuishin «forze empie» / «ogni potere malvagio»). Non toccate.

## Advisor

Consultato durante il lavoro e a lavoro finito, prima della PR. L'ultima consultazione ha chiesto: togliere il segnaposto di questa sezione; ricette 10-14 con fixture e testi esatti; cercare i verbi di Velocità anche nei JSON tradotti (trovati 119, corretti, con la regola di glossario); contare 13 e non 12 le voci «empio»; dire che i sei file di test non sono stati rilanciati da soli. Il controllo dello stile inline dopo l'unione della base: nella griglia resta solo lo `style` del contenitore, che il diff non tocca.

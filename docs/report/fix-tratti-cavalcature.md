# Tratti delle cavalcature e coerenza dei testi

## Esito

Fatto, stampa del compagno compresa (aggiunta dopo l'unione della #723: vedi Decisioni, punto 1). Branch `claude/fix-tratti-cavalcature`, da `origin/lavoro/migliorie-6` (9a95eb716). `check:delegato` e `test:guardie` **non eseguiti**: il brief li vuole al via del coordinatore, dopo la revisione.

Commit: `273ac8592` (compagni), `77221b6b3` (daemon, Catena Sacra, Cero), `cbf11075f` (rune Sacro/Empio), `091c6f193` (Velocità), `84acca25e` (descrizioni delle creature, più il commento sugli schiavi e la nota di `ruleCoverage.json`), `d09eded1f` (correzioni dopo l'advisor), `270136160` (revisione, B1). Poi l'unione di `lavoro/migliorie-6` a 7458831fc (`77d7de289`, senza conflitti) e `82898660e` (debolezza nella stampa).

## File e comportamento

1. **Tratti propri dei compagni.** `data/pets.ts`: `cardTraits` per Draghetto da Sella (`dragon`), squalo (`aquatic`), virgulto arboreo (`plant`); l'unicorno c'era già. `utils/companionStats.ts`: la Mascotte Impareggiabile aggiunge `beast`.
2. **Debolezza della cavalcatura auspicale.** `utils/companionStats.ts`: nuovo campo `weaknesses` (celestiale: empio 5; immondo: sacro 5; monitor: niente), solo con la specializzazione auspicio attiva. Riga «Debolezza» in `PetsPanel` e `ClassCompanionPanel`; tipo in `utils/petStats.ts`. Nella stampa (`utils/printCompanions.ts`, pagina dei compagni) riga «Debolezze: Empio 5» sotto i tratti, dallo stesso campo.
3. **Daemon.** La creatura è «daemon», come il tratto: corretti i testi con «daimon» (talenti, una descrizione, una capacità di creatura), «daimonion» e «lacridaimon», «leucodaimon», «meladaimon», «venedaimon» nel testo di *Forma Daimonica* (Daemon Form), e «daimoni» nelle righe delle creature (`monsterRowsIt.ts`). Nuova regola di glossario `daemon-non-daimon`, che prende anche i composti e non l'aggettivo.
4. **Nomi nei testi.** «cotta sacra» → «catena sacra» (testo di Holy Chain), «candela di santificazione» → «cero della santificazione» (testo di Taper of Sanctification). Visti e corretti nelle stesse righe: «cotta di maglia risonante +2» → «resiliente +2» (inglese «resilient chain mail»), «i Colpire» → «i Colpi».
5. **«Velocità».** Maiuscola come termine di gioco in `it.ts`, testi di talenti, incantesimi, oggetti, azioni, capacità delle creature, `pets.ts`, `pf2e-loader.ts`, `translations.ts`, frasi dei prerequisiti e moduli di classe. Restano minuscole: velocità di viaggio, andatura dell'esplorazione («a metà velocità»), velocità di oggetti e cadute, parola comune («scatto di velocità»), descrizioni narrative. Regola di glossario `velocita-tipi-maiuscola` e due righe in `docs/GLOSSARIO-IT.md`.
6. **Rune Sacra/Empia.** Nei testi del Campione (`championBlessingSystem.ts`, Armamento Benedetto in `feats.it.json`) le rune hanno il nome di catalogo, «Sacro» ed «Empio». In `data/weaponRunes.ts` le due descrizioni dicevano «bersagli non santi» / «santi»: ora «bersagli empi» / «sacri».
7. **Verbi al posto dei nomi.** Commento di `necromancerThrallModel.ts` («scalata/nuoto») e nota di `BaseSpeed` in `audit/ruleCoverage.json`.
8. **Descrizioni delle creature.** Stessa frase inglese, stessa resa (`creatures-descriptions/n*.it.json`, famiglie daemon, demoni, succube, troll, otyugh, glabrezu, goblin, corvi), più «tulipano profano». Restano il termine approvato «gemma dell'anima» e, nella frase dei demoni, «sé stesse» in tutte le sue copie. Due errori veri in `n6b-03` (Goblin Warrior e Goblin Commando BB): una frase era il doppione della precedente e quella inglese corrispondente mancava; ora c'è.

## Comandi eseguiti (con risultato)

- `npx vitest run champion weaponRune monk alchemist druid swashbuckler inventor prerequisite necromancer werecreature Werecreature ompanion petStats apocalypse blessing --poolOptions.forks.maxForks=2`: 84 file, tutti verdi.
- `npx vitest run Pet pet …`: 26 file verdi.
- `npx vitest run` su `glossarioVietati`, `formeTestiIt`, `caratteriSospetti`, `scansioneIt`, `condizioniMaiuscoleUi`, `dictionaries`, `i18nParity`: 7 file, 96 verdi. `prerequisitesL4It`, `activeEffects`, `rangeEffetti`, `apocalypseMount`: 238 verdi insieme al glossario.
- `vitest.isolated.config.ts src/utils/creatureDescriptions.orphans.test.ts`: 2 verdi.
- Dopo le correzioni dell'advisor (`d09eded1f`): `glossarioVietati`, `formeTestiIt`, `caratteriSospetti`, `scansioneIt`, `monsterRows*`, `rituals.testoIt`, `prerequisitesL4It`: 119 verdi; `creatureDescriptions.orphans` e `monsterRowsItScan` (isolati): 9 verdi; dopo le ultime due «Velocità», i quattro test dei testi: 85 verdi.
- `npx tsc -b`: pulito (prima delle correzioni dell'advisor, che toccano solo testi, un JSON, un test e una stringa). `npx eslint` sui 25 file TS toccati: 0 errori, 4 avvisi già presenti (`WerecreatureArchetypeModal.tsx`, `pf2e-loader.ts`).
- Dopo l'unione della base e la debolezza nella stampa: `npm test -- --run` su compagni, stampa dei compagni, i due test delle maiuscole, `qaFixtures` e `strikeDamageCaratterizzazione`: 27 file verdi. Poi `printCompanions`, `glossarioVietati`, `formeTestiIt`, `scansioneIt`, `caratteriSospetti` (in `src/i18n/`, fuori dal primo filtro): 5 file, 119 verdi. `eslint` sui due file toccati: pulito.
- **test:guardie: esito** non eseguita. `check:delegato`: idem (il coordinatore lancia la CI). Suite completa, build, audit: non eseguiti; `tsc -b` non rilanciato dopo l'unione.

## Checklist

1. Test rosso prima del fix: **parziale**. Sì per i test dei compagni e per l'allargamento della regola `daemon-non-daimon`; no per la regola «Velocità» e le attese aggiornate (vedi sotto); le correzioni di solo testo non hanno test propri.
2. Stringhe in entrambe le lingue: sì. Nessuna chiave nuova; la riga «Debolezza» usa `defense.weakness` e `damage.*`, già in EN e IT.
3. Nomi inglesi nell'interfaccia italiana: sì. La debolezza passa da `localizeDefenseType`, i tratti da `localizeTrait`.
4. Slug e `_id`: n.a. Nessun rilevatore nuovo; `auspice` è la specializzazione già usata.
5. Livello: sì. Sotto il 16° nessuna debolezza (test).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì. Tratti e debolezze sono calcolati in `calculateCompanionStats`, mai scritti sul personaggio.
8. Desktop e mobile: sì. `PetsPanel` è condiviso (`sheetPanels.tsx`, `SheetTabContent.tsx`); ricette a 1440 e 375.
9. Doppia applicazione: sì. I tratti passano da un insieme unico, senza doppioni.
10. Il report dice quello che fa il codice: sì. Conteggi presi da `git` e dagli esiti dei test.
11. Regola dal manuale: sì. Player Core (`.txt`), compagni animali: il virgulto ha il tratto plant (circa riga 16016), il draghetto da sella il tratto dragon (circa 16206), lo squalo il tratto aquatic (circa 16283). Battlecry! riga 2188: la mascotte «gains the beast trait». Player Core 2 righe 6121-6142, Auspicious Mount (talento 16): debolezza 5 a unholy se celestiale, a holy se immondo; coincide con la `description` di `feats/class/champion/level-16/auspicious-mount.json`.
12. Advisor: sì (vedi sotto).
13. Estensione ad altri oggetti: n.a. Nessun meccanismo allargato a oggetti o talenti.
14. Test di tutta l'area: sì (righe dei comandi).
15. Tutte le strade dello stesso dato: sì. Vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì. La riga della debolezza ha chiave React per tipo; `glossario-vietati.json` ha id univoci (test).

## Test visti rossi prima del fix

- `src/utils/apocalypseMount.test.ts` › «censimento: hanno tratti propri solo draghetto, squalo, virgulto e unicorno»
- `src/utils/apocalypseMount.test.ts` › «la Mascotte Impareggiabile ha il tratto bestia»
- `src/utils/apocalypseMount.test.ts` › «la debolezza 5 della cavalcatura auspicale: empio se celestiale, sacro se immondo, niente se monitor»
- `src/components/desktop/ClassCompanionPanel.apocalypse.test.tsx` › «destriero auspicale: la debolezza nella finestra e sulla carta, in italiano e in inglese»
- `src/utils/printCompanions.test.ts` › «la debolezza della cavalcatura auspicale si stampa come sulla carta; senza debolezze la riga non c'è»
- `src/i18n/glossarioVietati.test.ts` › «"Velocità" maiuscola nei tipi di Velocità e "daemon" per il nome della creatura»: rosso su «una forma di daimonion Grande» prima di allargare la regola.
- Mai rossi: «niente debolezza senza la scelta, sotto il 16°…» (caso negativo); la parte «Velocità» del caso di glossario (scritta insieme alla regola); le attese aggiornate in `prerequisitesL4It.test.ts` e `activeEffects.test.ts` (cambiate dopo il testo).

## Misure CSS

nessun CSS toccato

## Da ricontrollare nel browser

A 1440 e 375. Fixture in `scripts/qa/fixtures`.

1. `DCP11-druido-alberello-agile-L8`, scheda Compagni, carta del virgulto arboreo: riga «Tratti: Pianta» (EN «Traits: Plant»).
2. `DCP6-druido-squalo-rinoceronte-L8`, Compagni, carta dello squalo: «Tratti: Acquatico» (EN «Traits: Aquatic»).
3. Stessa fixture, Compagni, «+ Aggiungi famiglio» → «Compagno animale», un nome, «Draghetto da Sella» (il «non comune» non lo nasconde): la sua carta mostra «Tratti: Drago» (EN «Traits: Dragon»).
4. `AR4-campione-destriero-auspicale-L18`, Compagni, carta del destriero: la fixture non ha il «Tratto dei servitori», quindi nessuna riga «Debolezza». Scegli «Celestiale»: «Debolezza Empio 5» (EN «Weakness Unholy 5»). Stessa riga nella finestra del Campione, linguetta della cavalcatura. Cambiando in immondo: «Debolezza Sacro 5»; in monitor la riga sparisce.
5. Stessa fixture, Compagni, carta del destriero: le capacità dicono «Velocità di volo pari alla Velocità sul terreno» (Terrore Notturno) e «ali con Velocità di volo pari alla Velocità sul terreno» (Cavalcatura auspicale).
6. Sfoglia, talenti, «Armamento Radiante»: la descrizione dice «la runa *Sacro*», mai «runa sacra».
7. Un'arma, finestra delle opzioni, rune di proprietà «Sacro» ed «Empio»: le descrizioni finiscono con «ai bersagli empi.» e «ai bersagli sacri.».
8. Sfoglia, oggetti: «Catena Sacra» dice «catena sacra»; «Cero della Santificazione» dice «cero della santificazione».
9. Sfoglia, incantesimi, «Forma Daimonica»: «forma da battaglia di daemon Grande», «lacridaemon», «leukodaemon»; nessun «daimonion».
10. Bestiario del GM, Goblin Warrior (Beginner Box): la descrizione contiene «che chiamano «gambelunghe»»; Goblin Commando (BB): «In pratica, i commando goblin raramente continuano…». Il percorso nell'app non è stato provato: se le schede non sono raggiungibili, dirlo.
11. Mascotte Impareggiabile, tratto «Bestia»: nessuna fixture del Comandante con quel talento; coperto solo dal test.
12. `AR4-campione-destriero-auspicale-L18`, dopo aver scelto il «Tratto dei servitori» celestiale (ricetta 4), stampa della scheda (`/sheet/<id>/print`), pagina dei compagni, carta del destriero: sotto «Tratti» la riga «Debolezze: Empio 5» (EN «Weaknesses: Unholy 5»).
13. Bestiario del GM, Goblin Rigger: la descrizione contiene «La maggior parte elude le proprie responsabilità per gettarsi nella mischia e ottenere più gloria dai compagni di tribù.», una volta sola «I combattenti in prima linea» non compare. Il percorso nell'app non è stato provato.

## CI rossa sulle frasi condivise (dopo l'unione)

La CI pubblica (run 48991758340) ha trovato 14 frasi inglesi con rese diverse (`creatureDescriptionsShared`). Causa: durante il lavoro non avevo lanciato quel test, e il mio confronto divideva le frasi in modo diverso dal repo.

- L'italiano non spezzava dove spezza l'inglese (dopo `"goblin dogs,"` e `"specialized"`): «cani goblin». Attaccano… e «specializzate» senza virgola. 13 voci, di cui 9 prima non erano confrontate.
- `n3c-04/goblin-rigger` aveva un errore vero: al posto di «Most shirk their responsibilities…» c'era una frase che l'inglese non ha. Corretto.
- Le altre rese diverse (immondi: brimorak, succubi, marilith, depravazioni) sono portate a quella del file di ordine più basso con `allinea-creature-lot.mjs --tutti`, come vuole la regola del repo.
- Esito: `--verifica` 0 conflitti; `creatureDescriptionsShared`, `glossarioVietati`, `formeTestiIt`, `scansioneIt`, `caratteriSospetti`, i test delle maiuscole (10 file, 118) e `creatureDescriptions.orphans` (isolato, 2) verdi.
- Candidato hook: lezione già scritta in `docs/lezioni/testi-creature.md` e non applicata → dopo una modifica a `creatures-descriptions`, lanciare `creatureDescriptionsShared` (per esempio dentro `test:guardie`).

## Non verificato

- Nessuna prova nel browser (come da brief).
- `check:delegato`, `test:guardie`, suite completa, `test:isolated` (salvo il file indicato), audit, build.
- Megafauna della Tundra Ardente: il manuale non è fra i `.txt`; nessun tratto aggiunto.
- Eidolon e famigli: fuori dal censimento (non usano `cardTraits`).
- La maiuscola di «Velocità» sugli usi da statistica diversi dai tipi (volo, nuoto, scalata, scavo, terrestre) è stata controllata a mano: nessuna regola automatica la sorveglia.
- Le frasi delle descrizioni si confrontano solo dove inglese e italiano hanno lo stesso numero di frasi: per lo script del repo 219 voci non sono allineabili (possono nascondere rese doppie o frasi mancanti).

## Altri lettori controllati

- Debolezza e tratti del compagno: `PetsPanel`, `ClassCompanionPanel`. La stampa dei compagni (`printCompanions.ts`) legge le stesse funzioni della carta. `DefensePanel` legge le debolezze del personaggio, non del compagno.
- Nomi delle rune: `championBlessingSystem.ts`, `weaponRunes.ts`, `feats.it.json`.

## Decisioni

1. **Stampa dei compagni.** Al primo giro la stampa non aveva una sezione compagni; è arrivata con la #723. La debolezza ci sta in una riga a sé, con l'etichetta «Debolezze» che la pagina usa già per le evocazioni.
2. La Mascotte Impareggiabile ha il tratto bestia (Battlecry!), anche se non era fra gli esempi.
3. La debolezza segue la scelta dell'auspicio, non i tratti mostrati: il sacro dell'unicorno e l'empio di Rovina Immortale non ne danno.
4. «daemon» solo per il nome; «daimonico/a» resta nei nomi approvati.
5. Nomi usati nei testi: «Catena Sacra» (Holy Chain), «Cero della Santificazione» (Taper of Sanctification).
6. Rune: «Sacro» (Holy), «Empio» (Unholy), solo nei testi del Campione come da brief.
7. «Velocità»: maiuscola quando è la statistica (anche «piena Velocità» nelle capacità); minuscola per viaggio, esplorazione, oggetti e parola comune.
8. Zuishin «forze empie» / «ogni potere malvagio»: **non toccato**, l'inglese è diverso («unholy powers» / «any evil powers»). «Tulipano profano» invece è uniformato: il paragone inglese è identico, anche se la frase intorno cambia («Their mouth» / «Its mouth»).
9. Frasi uniformate sulla resa più frequente, salvo dove contrastava un termine approvato («gemma dell'anima») o la grafia più diffusa nel repo («sé stesse»). Dopo la revisione (B1): lo Sciame di Corvi dice «corvi» e «corvo», come Raven e Trained Raven; «Once formed…» ha una resa sola anche dove l'inglese usa il trattino corto. Dove la regola del repo (vince il file di ordine più basso) e la resa più frequente non coincidono, dopo la CI vale la regola del repo.

## Visto di passaggio

- «runa sacra» / «runa empia» restano nei testi di altre fonti (creature, Arma Castigatrice del chierico, Curare Condizione del medico): il brief chiedeva i testi del Campione.
- I tratti che l'utente scrive per un compagno personalizzato (`CustomPetEditor`) non compaiono sulla carta.
- `WerecreatureArchetypeModal.tsx` ha un import inutilizzato (`capitalizeFirst`).
- La Velocità sul terreno ha ancora quattro forme («terrestre», «sul terreno», «a terra», «di terra»).
- «se stesso/a/e» senza accento e «sé stesso/a/e» convivono nel repo (circa un terzo e due terzi).
- «leucodaemon» in tre punti, contro «leukodaemon» altrove.
- Il pulsante dei Compagni dice «+ Aggiungi famiglio» anche per gli altri compagni.
- Le descrizioni dei potenziamenti del Campione (`BLESSING_ENHANCEMENTS`) non vengono mostrate: la finestra ne scrive solo nome e livello.

## Candidato strumento

- Nessuno nuovo: il confronto delle frasi esiste già nel repo (`allinea-creature-lot.mjs --verifica`), andava usato quello.

## Advisor

Consultato prima della modifica dei testi (stampa mancante in cima alle Decisioni, extra segnalati: fatto) e prima della consegna. Il secondo controllo ha trovato: «gemma dell'anima» sostituita dalla resa di maggioranza e l'accento di «sé stesse» perso (corretti), ricette del QA senza schermata o testo esatto (riscritte), da ricercare le stringhe vecchie anche fuori dai test (da lì i «daimonion» e «daimoni» rimasti, corretti).

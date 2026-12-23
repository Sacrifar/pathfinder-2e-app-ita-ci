# Fix dei rilievi del QA E1-3

Base: `lavoro/migliorie-6` a 332987a1d. Branch `claude/fix-qa-e1-3`. Rilievi in [qa-e1-3.md](qa-e1-3.md) (G–L), tutti corretti.

## G. Nomi delle fonti in inglese nei modificatori facoltativi

**Causa, provata con una sonda sui dati.** Il modificatore facoltativo portava solo il nome inglese della fonte, non il suo tipo. La riga del pannello lo cercava come talento (`'feat'`); pulsante e titolo del tiro lo cercavano «per nome», e la ricerca per nome non guardava le tabelle dei background e delle stirpi.

| Tipo di fonte | Cosa usciva sbagliato cercando per nome |
|---|---|
| background | tutti i 152 con regole: inglese |
| stirpe | Automaton, Awakened Animal, Fleshwarp, Merfolk: inglese (oggi nessuna stirpe dà un modificatore facoltativo) |
| oggetto | nessuno in inglese; 2 omonimi di un talento col nome sbagliato: Lucky Keepsake («Portafortuna» invece di «Ricordo Fortunato»), Pilgrim's Token («Simbolo del Pellegrino» invece di «Segno del Pellegrino») |
| retaggio | nessuno |

**Correzione.**
- `listAllOptionalRollModifiers` scrive `sourceIt` e `nameIt` per background, stirpe, retaggio e oggetto, presi dalla tabella del loro tipo (`localizeSourceByKind`, `sourceNameLabel.ts`). `source` resta in inglese: fa da chiave.
- La riga del pannello usa `sourceIt` se c'è. La funzione che il pannello aveva per sé è diventata quella comune.
- La ricerca per solo nome ora arriva, per ultime, anche a background e stirpi (velocità e sensi condizionati, note dei tiri). L'ordine di prima non cambia.

**Confronto prima/dopo sulle 196 schede di `scripts/qa/fixtures`** (185 modificatori facoltativi; per il «prima» la sonda usava una copia della vecchia ricerca): cambia **una sola etichetta** in 3 righe. Nella riga del pannello «Blood Magic» diventa «Magia del Sangue»: il modificatore aveva già il nome italiano, ma il pannello non lo leggeva. Su queste schede nessuna etichetta di background, stirpe, retaggio o oggetto cambia (non ho contato se ce ne siano): per quei quattro tipi la prova è la guardia sul catalogo.

**Guardia** (`backgroundSourceNames.test.tsx`, in `test:guardie`): tutti i background, i retaggi e gli oggetti che danno un modificatore facoltativo devono avere in italiano il nome della tabella del loro tipo (soglie minime: 19 background, 20 retaggi, 20 oggetti). Per le stirpi, che oggi non ne danno, controlla la tabella per tipo.

## H. Talenti concessi con la scelta già fissata

**Regola.** Descrizione del Conservatore (*Pathfinder Sky King's Tomb Player's Guide*, non presente fra i manuali in .txt): «If you chose Thievery, you gain the Assurance (Thievery) skill feat». I dati hanno la scelta fissa in `GrantItem.preselectChoices`, che leggevano solo i talenti concessi da altri talenti. Non era solo il Conservatore: mancava a **tutti i 22 background e ai 2 retaggi** che ce l'hanno. Ogni valore è stato confrontato con la descrizione della fonte.

| Origine | Talento concesso | Scelta fissa | Frase della `description` |
|---|---|---|---|
| Abadar's Avenger | Assurance | Religione | «Assurance skill feat with Religion» |
| Alloysmith | Specialty Crafting | Forgiatura | «Specialty Crafting skill feat with the blacksmithing specialty» |
| Clown (chiave dati corretta) | Virtuosic Performer | Commedia | «Virtuosic Performer (Comedy) skill feat» |
| Conservator, con Furto | Assurance | Furto (con Artigianato, Quick Repair non chiede nulla) | «If you chose Thievery, you gain the Assurance (Thievery) skill feat» |
| Dedicated Delver, con Sopravvivenza (chiave dati corretta) | Terrain Expertise | Sotterraneo | «Terrain Expertise (Underground) skill feat» |
| Dendrologist | Terrain Expertise | Foresta | «Terrain Expertise skill feat for forests» |
| Eldritch Anatomist | Assurance | Medicina | «Assurance skill feat with Medicine» |
| Farmhand | Assurance | Atletica | «Assurance skill feat with Athletics» |
| Firebrand Follower | Assurance | l'abilità scelta nel background | «Assurance skill feat in your chosen skill» |
| Friend of Greensteeples | Assurance | l'abilità scelta nel background | «Assurance skill feat with your chosen skill» |
| Goblinblood Orphan | Assurance | Sopravvivenza | «Assurance skill feat with Survival» |
| Lumber Consortium Laborer | Assurance | Atletica | «Assurance skill feat with Athletics» |
| Mantis Scion | Assurance | Furtività | «Assurance skill feat with Stealth» |
| Merabite Prodigy | Specialty Crafting | Alchimia | «Specialty Crafting skill feat with alchemy» |
| Nomad | Assurance | Sopravvivenza | «Assurance skill feat with Survival» |
| Outskirt Dweller | Terrain Expertise | Foresta | «Terrain Expertise (forest) skill feat» |
| Scholar | Assurance | l'abilità scelta nel background | «Assurance skill feat in your chosen skill» |
| Star Athlete | Assurance | Atletica | «Assurance skill feat with Athletics» |
| Stargazer | Assurance | l'abilità scelta nel background | «Assurance skill feat in your chosen skill» |
| Tapestry Refugee | Assurance | l'abilità scelta nel background | «with the skill you chose to become trained in (Medicine or Stealth)» |
| Toymaker | Specialty Crafting | la specialità scelta nel background | «choosing Artistry, […] or Woodworking as your specialty» |
| Witchlight Follower | Terrain Expertise | Palude (il talento ha un solo campo) | «both swamp terrain and subterranean bodies of water» |
| retaggio Deep Orc | Terrain Expertise | Sotterraneo | «Terrain Expertise skill feat for underground terrain» |
| retaggio Woodstalker Lizardfolk (chiave dati corretta) | Terrain Stalker | Sottobosco | «you must choose underbrush as your chosen terrain» |

Test: una riga per origine nella tabella di `originPresetChoices.test.ts` (più i casi dedicati per Conservator, Dedicated Delver e i due retaggi); una guardia diventa rossa se nei dati compare un'altra origine con una scelta fissa.

**Correzione.** Modulo nuovo `originFeatPresets.ts`, un solo lettore per le tre strade (regole del background o del retaggio, abilità scelta nel background, talenti fissi del background). Il ricalcolo scrive il valore sulla voce e il piano non lo chiede. Se l'abilità del background non è ancora scelta, non si chiede e non si salva nulla. Le tre chiavi sbagliate nei dati sono corrette in `errataSystem.ts` (`PRESELECT_KEY_FIXES`).

- Un'Assicurazione presa in un normale posto di talento resta da scegliere.
- **Schede già salvate:** la scelta della regola **sostituisce** quella fatta a mano sulla voce concessa (per esempio un'Assicurazione del Conservatore messa su Arcano torna su Furto).

## I. Pulsanti col nome del talento

Nei background «abilità e talento» (Conservatore, Cercatore di Bestie) i pulsanti del piano dicono ora «Artigianato (Riparazione Veloce)», «Furto (Assicurazione)»: la stessa etichetta che la finestra di scelta usava già (funzione spostata in `originOptionLabel.ts`). Ho preferito abilità **e** talento alla sola abilità, perché il talento dice che cosa si ottiene. Le opzioni che sono solo un talento (Corpse Stitcher) non cambiano.

## J. Contatore «5/4» verde

Oltre il limite il valore di «Selezionate» prende la classe `over`, con l'oro del tema (`--desktop-accent-gold`, a schermo `rgb(212,175,55)`; quello delle scelte richieste del piano). Non il rosso pieno: sullo sfondo scuro ha contrasto 3,09.

## K. «Abilità del background» lontana dal background

La scheda ora sta subito sotto la riga del background e le sue sotto-scelte rientrate. Vale per **tutti i background con una scelta di abilità**, non solo per il Sabotatore. Resta una scelta a sé nel conteggio di quelle da fare.

## L. Due caselle «Esperimento Magico — Scelta»

Era l'unica origine con due titoli uguali (tre con Pelle Resistente). La guardia nuova in `originChoiceVariants.test.ts` lo controlla su tutti i background e retaggi, in italiano e in inglese, in tutte le combinazioni di scelte.

| Casella | Italiano | Inglese |
|---|---|---|
| primo gruppo | Beneficio | Benefit |
| senso | Senso | Sense |
| Pelle Resistente, primo tipo | Primo tipo di danno | First damage type |
| Pelle Resistente, secondo tipo | Secondo tipo di danno | Second damage type |

## Nomi nuovi (approvati dall'utente il 2026-11-26, riferito dal coordinatore)

- «**Beneficio**» (Benefit);
- «**Senso**» (Sense);
- «**Primo tipo di danno**» e «**Secondo tipo di danno**», dall'esistente «Tipo di danno».

Sono anche in [GLOSSARIO-IT.md](../GLOSSARIO-IT.md). Per G, H, I, J e K nessun nome nuovo.

## Revisione di #321: M1, scelta fissa in inglese nel pannello dei talenti

**Difetto, introdotto dal fix di H.** La scelta fissata non ha più una casella nel piano. Il pannello dei talenti prendeva le etichette dalle caselle e, senza, ripiegava sul valore salvato con l'iniziale maiuscola: «Forest», «Blacksmithing», «Comedy». Le abilità invece erano già tradotte.

**Correzione.** `getFeatChoiceDisplayLabels`, quando non c'è la casella, legge l'etichetta dalle opzioni delle scelte del talento (`parseFeatChoices`) e la traduce con la parte di `foundryChoiceLabel` che conosce le chiavi (`knownFoundryChoiceLabel`, estratta senza cambiare `foundryChoiceLabel`). Per una chiave che l'app non conosce, o un'etichetta che non è una chiave, resta il ripiego di prima (che traduce abilità, tipi di danno e tratti).

**La correzione è più larga delle dieci origini:** vale per ogni scelta salvata senza casella nel piano. Dal codice, dovrebbe riguardare anche l'Esperienza del Terreno fissata dagli svincoli del Cineteico e i talenti concessi da altri talenti con una scelta fissa. Questi casi passano dalla stessa strada ma **non li ho provati**.

**Perché non la casella fissata in sola lettura.** La lettura dalle opzioni è un punto solo, non aggiunge al piano una riga che non chiede niente, e vale anche per un valore salvato senza casella in una scheda vecchia.

| Origine | Italiano | Inglese |
|---|---|---|
| Dendrologist | Foresta | Forest |
| Outskirt Dweller | Foresta | Forest |
| Dedicated Delver con Sopravvivenza | Sotterraneo | Underground |
| retaggio Deep Orc | Sotterraneo | Underground |
| Witchlight Follower | Palude | Swamp |
| retaggio Woodstalker Lizardfolk | Sottobosco | Underbrush |
| Alloysmith | Forgiatura | Blacksmithing |
| Merabite Prodigy | Alchimia | Alchemy |
| Toymaker (con Sartoria) | Sartoria | Tailoring |
| Clown | Commedia | Comedy |

Tutti i nomi italiani c'erano già (`ranger.terrain.*` in `it.ts`, le chiavi di Terrain Stalker, Specialty Crafting e Virtuosic Performer in `translations.ts`): nessuna proposta nuova. Delle sei specialità del Toymaker è provata la Sartoria; le altre usano le stesse chiavi.

**Test visti rossi prima del fix:** `src/components/desktop/FeatsPanel.originFixed.test.tsx` monta il vero pannello dei talenti, in italiano e in inglese. Le dieci righe erano rosse (`expected ['(Forest)'] to include '(Foresta)'`, e così le altre); «le abilità restano col loro nome» era verde già prima.

**Lettori seguiti.** Il testo delle scelte di un talento lo scrive solo `FeatsPanel` (riga e nota del dettaglio in sola lettura, desktop e telefono); in stampa e nelle altre schermate non ho trovato un secondo lettore con una ricerca nei sorgenti.

**Verifiche di questo giro.** Test pertinenti (18 file che toccano le etichette delle scelte): 209 su 209. `test:guardie`: verde in 133 s (principale 54 file, 3525 passati e 11 saltati; audit 78; isolati 2). `check:delegato` senza audit: verde, `tsc -b` 0 errori, eslint 0 problemi su 21 file, 39 file di test verdi. Nel browser, scheda «Talenti»: a 1440 Dendrologo «Esperienza del Terreno (Foresta)»; a 375 Pagliaccio «Esecutore Virtuoso (Commedia)», senza scorrimento orizzontale. Dati di prova cancellati. Nessun CSS toccato in questo giro.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. La regola sta in `desktop.css`, subito dopo quelle di `.skill-info-row.selected`, che governano la finestra a entrambe le larghezze.
- Elementi toccati: `.skill-info-row.selected.over .info-value` (finestra «Addestramento abilità»), solo il colore.
- «Prima» = stessa finestra oltre il limite con la classe `over` tolta dal DOM (la regola nuova è l'unica che la usa).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.skill-info-row.selected` | 152×48 | 152×48 | 69×64 | 69×64 |
| il suo contenitore | 666×104 | 666×104 | 335×121 | 335×121 |

- Colore del valore: entro il limite verde `rgb(76,175,80)` (invariato); oltre il limite oro `rgb(212,175,55)` invece del verde. Sfondo `rgb(37,37,37)`, contrasto circa 7:1. A 1440 il verde è letto a «4/4», a 375 togliendo la classe e aspettando la transizione di 0,3 s. A 375 nessuno scorrimento orizzontale.

## Test visti rossi prima del fix

Prima delle correzioni: **43 rossi su 92** nei cinque file qui sotto.

- `src/utils/originPresetChoices.test.ts` › «talenti concessi da background e retaggio con la scelta già fissata» (la tabella dei background, Conservatore, Dedicated Delver, i due retaggi, abilità che cambia, scheda salvata) e «opzioni «abilità e talento»: il pulsante dice l'abilità».
- `src/components/desktop/backgroundSourceNames.test.tsx` › «Ricercatore di Deformazioni e Navigatore Notturno: il nome è italiano dove si legge» e la guardia dei background.
- `src/components/desktop/levelSectionsBackgroundSkill.test.ts` › «la scelta dell’abilità del background sta sotto il background».
- `src/components/desktop/skillTrainingOverLimit.dom.test.tsx` › il controllo della classe `over` del contatore.
- `src/utils/originChoiceVariants.test.ts` › «piano livelli: caselle di retaggi e background distinguibili» e «Magical Experiment: …».

**Verdi già prima** (proteggono il comportamento che non doveva cambiare): le guardie di retaggi e oggetti, Corpse Stitcher, l'Assicurazione in un posto di talento, «senza scelta di abilità la scheda non c'è». I casi su Lucky Keepsake e Pilgrim's Token e il controllo delle stirpi sono stati aggiunti **dopo** la correzione, quando la sonda li ha trovati: non li ho visti rossi.

**Test riscritti, dichiarati:**
- `originChoiceVariants.test.ts`: un'asserzione scritta da me in #319 si aspettava `['Scelta', 'Scelta']`, cioè proprio il difetto L. Ora si aspetta «Beneficio», «Senso».
- stesso file, «il talento già concesso resta la stessa voce»: ora la voce di Outskirt Dweller ha in più la sua scelta fissa (foresta).

## Verifiche

- **Test pertinenti** (408 file trovati con grep sui moduli toccati, a gruppi di 60, `maxForks=2`): 408 file verdi, 8614 test passati, 12 saltati. Dopo questa corsa ho aggiunto un caso a `originPresetChoices.test.ts` (talento salvato con l'id Foundry): il file rilanciato da solo dà 33 su 33.
- **test:guardie: esito** verde in 138 s (principale 54 file, 3523 passati e 11 saltati; audit 9 file, 78 test; isolati 2 test). Ho aggiunto all'elenco `originPresetChoices.test.ts` e `backgroundSourceNames.test.tsx` (quest'ultimo dura circa 16 s, quasi tutti sugli oggetti).
- **check:delegato** `--base origin/lavoro/migliorie-6` (senza `--audit`): verde, con `tsc -b` 0 errori, eslint 0 problemi su 19 file e 37 file di test verdi. La prima corsa era rossa su `tsc`: due test nuovi chiamavano `applyBackgroundSelection` con meno argomenti.
- Suite completa, `test:isolated` per intero, audit completo e build: non lanciati in locale.
- **Browser** (server di sviluppo di questo worktree, italiano, dati di prova poi cancellati):

| Rilievo | 1440 | 375 |
|---|---|---|
| G, Ricercatore di Deformazioni: riga del modificatore e titolo del tiro | in italiano | in italiano |
| G, Navigatore Notturno: riga e titolo del tiro | in italiano | non riprovato |
| H, Conservatore con Furto: Assicurazione senza domanda, Furto salvato sul talento | sì | sì (piano) |
| I, «Furto (Assicurazione)» | piano e finestra | piano |
| J, contatore oltre il limite in oro | sì | sì |
| K, «Abilità del background» sotto il background (Sabotatore Anti-Trono) | sì | sì |
| L, tre caselle di Pelle Resistente con titoli diversi | sì | sì |

In console non c'erano errori alla lettura finale; il pannello aveva però scartato i messaggi più vecchi senza che li leggessi.

## Checklist

1. **Test rosso prima del fix:** sì, salvo i casi dichiarati sopra e il caso con l'id Foundry, aggiunto per ultimo e verde da subito.
2. **Stringhe in entrambe le lingue:** sì, le 4 domande nuove hanno inglese (`featChoiceLabels.ts`) e italiano (`translations.ts`).
3. **Nomi inglesi nell'interfaccia italiana:** sì, con la guardia nuova sulle fonti dei modificatori facoltativi.
4. **Slug e `_id`:** sì, provato anche con il talento salvato con il `_id` Foundry (percorso dei talenti fissi e delle regole).
5. **Livello:** le concessioni sono di 1° livello; un'Assicurazione presa al 2° in un posto di talento resta da scegliere. Nessun talento o scelta viene cancellato per il livello.
6. **Righe inerti nel pannello:** non applicabile, nessuna riga nuova.
7. **Dati calcolati nell'inventario:** non applicabile per l'inventario. La scelta fissa è scritta sulla voce concessa, come le altre scelte, e il ricalcolo la rimette in base alla regola.
8. **Desktop e mobile:** sì, vedi la tabella del browser.
9. **Doppia applicazione:** il lettore già esistente di `preselectChoices` (`featSelection.ts`) vale per i talenti concessi da talenti; quello nuovo solo per le voci di background e retaggio. Nel browser c'è una sola voce Assicurazione.
10. **Il report dice quello che fa il codice:** sì.
11. **Regola dal manuale:** frasi delle `description` nella tabella di H. La Player's Guide del Conservatore non è fra i manuali in .txt.
12. **Advisor:** consultato durante il lavoro; il secondo parere finale è indicato nel messaggio di consegna.
13. **Estensione ad altri oggetti:** sì, una riga per origine nella tabella di H.
14. **Test di tutta l'area:** sì, 408 file.
15. **Tutte le strade dello stesso dato:** G: riga del pannello, spunte del tiro (`OptionalModifierTicks`), titolo del tiro, ricerca per solo nome. H: ricalcolo, piano, caricamento di una scheda salvata. I: piano e finestra di scelta.
16. **Collisioni e doppioni:** `source` resta la chiave in inglese. Omonimie trovate: vedi sotto.

## Non verificato e seguiti

- Telefono vero; interfaccia inglese nel browser (coperta solo dai test); per H, nel browser solo il Conservatore; schede salvate prima del fix solo nei test.
- **Omonimie dei background:** quattro background hanno il nome di un talento o di un'azione con un italiano diverso: Gossip («Spettegolare» invece di «Pettegolo»), Once Bitten («Già Morso» / «Scottato»), Scout («Perlustrare» / «Esploratore»), Stargazer («Osservastelle» / «Osservatore delle Stelle»). Oggi non toccano G: nei dati Gossip, Once Bitten e Scout non hanno regole, e Stargazer ha solo la scelta dell'abilità, l'addestramento e il talento concesso. Nessuno dei quattro produce quindi velocità o sensi condizionati, note dei tiri o interruttori, cioè le righe dove si conosce solo il nome. Resta una trappola se i dati cambiano.
- **Seguito, preesistente:** sulle schede di prova il titolo del tiro «Blood Magic — Call the Storm» resta in inglese nell'interfaccia italiana. È un nome del modificatore, non della fonte: non l'ho toccato.
- **Seguito, glossario:** Lucky Keepsake e Pilgrim's Token hanno due rese italiane, una come talento e una come oggetto.
- **Witchlight Follower:** la descrizione dà palude e acque sotterranee, ma il talento ha un solo campo per il terreno: resta «Palude».

## Decisioni richieste

Nessuna aperta. Le tre prese nel lotto sono state confermate dal revisore e dal coordinatore:
1. **I, testo dei pulsanti:** abilità e talento («Furto (Assicurazione)»).
2. **H, schede salvate:** la scelta fissata dalla regola sostituisce quella fatta a mano sul talento concesso.
3. **J, colore:** oro invece di rosso per il contatore oltre il limite.

## Da ricontrollare nel browser

- A 375: Navigatore Notturno, riga del modificatore e titolo del tiro.
- A 1440 e 375: il retaggio Orco del profondo e un background con una specialità (per esempio Alloysmith): talento concesso senza domanda e scelta in italiano nella scheda «Talenti». Il Dendrologo è provato solo a 1440, il Pagliaccio solo a 375.
- A 1440 e 375: una scheda salvata prima del fix con un background di quella tabella: si apre e il talento ha la scelta della regola.
- Interfaccia inglese: «Benefit», «Sense», «First/Second damage type» e «Thievery (Assurance)».

# Fix dei fuori lista del QA creature T5-T15 (QA n239)

Fonte: `qa-creature-t05-t15.md` (worktree `qa-login-k-435400`), sezione «Fuori lista», righe FL-1, FL-3…FL-9. Branch `claude/fix-fl-t05-t15` da `origin/lavoro/migliorie-6` (fb350b5dc).

## Esito

I sette punti del brief sono corretti dove nascono. Per gli schemi che si ripetono ho aggiunto una guardia nuova, `src/i18n/formeTestiIt.test.ts`, che è entrata in `test:guardie`. Sugli stessi file, nello stato di partenza, quelle regole trovano 346 forme vietate; dopo il fix 0.

**Tiri salvezza «su».** Il punto 5 del brief, e la mia prima versione, portavano «tiro salvezza su Tempra» a «di». Mentre lavoravo, l'utente ha deciso il contrario (glossario, commit 403aa1b70 del 2026-12-04): sempre «su», mai «di». Il coordinatore ha aggiornato il brief. Ho annullato la mia conversione e ho portato tutto a «su»: testi, creature comprese, e codice che compone le frasi. Sul ramo base c'erano 2115 «tiro salvezza di X» in 47 file; ora 0, a parte gli esempi negativi nei test. Ho fatto il merge di `origin/lavoro/migliorie-6` nel branch, come chiedeva il coordinatore. Dettagli al punto 5.

**Secondo giro, dal coordinatore (2026-12-04):**
- **Classe Runesmith.** L'utente l'ha decisa come «Fabbro delle Rune» ovunque. Ho tolto «Runefabbro» e «Fabbro di Rune» (punto 6).
- **Annotazioni @Check.** Il parser ora scrive «tiro salvezza (base) su Tempra CD 19». La maiuscola compare solo a inizio frase. Dopo un'etichetta «Tiro salvezza» il testo non si ripete più. Era la decisione 2, ora chiusa (punto 5).
- **Tiri salvezza senza preposizione.** Ho convertito a «su» anche quelli rimasti senza («tiro salvezza Tempra»).

**Terzo giro: rilievi della revisione #479** (0 alte, 2 medie, 6 basse), tutti corretti sulla stessa PR:
- **M1. Etichetta ripetuta nella vista ricca.**
  - **Il difetto:** `parseDescriptionBlocks` passa al parser il grassetto come marcatore U+E010-U+E013, non come `</strong>`. Per questo «Tiro salvezza» si leggeva due volte.
  - **La correzione:** solo in `parseCheckAnnotation`, i marcatori U+E011/U+E013 contano come chiusura dell'etichetta e non pesano sulla maiuscola. Sono scritti come code point, senza importarli da `richDescription`. L'`headPattern` di `processAnnotations` è invariato.
  - **Test nuovo** in `richDescription.test.ts`.
  - **Sui dati:** script nello scratchpad su 2156 descrizioni con @Check (equipment, equipment-combat, spells, feats, actions): 0 ripetizioni nella vista ricca.
- **M2. Spazio perso dopo il bonus:** «bonus di oggetto di +1alle» e simili. Rimesso lo spazio nei 28 casi di `equipment.it.json` più 2 «+1a» (30 in tutto). Nuova regola della guardia «bonus senza spazio»: dopo «bonus/penalità di (… di) ±N» non può venire una lettera, tranne il dado («+1d6»).
- **B1.** `spells.it.json`: «tiro salvezza, Tipo di Danno», con lo spazio dopo la virgola.
- **B2. Maiuscola a inizio blocco nel percorso HTML.** Un @Check subito dopo l'apertura di `<p>`, `<li>`, `<td>`, `<th>`, `<br>`, `<div>`, `<tr>`, `<h…>` o dopo `</h…>` ora scrive «Tiro salvezza». Test nel parser e nella vista ricca. Sui dati: 0 casi «<p>tiro salvezza» / «<li>tiro salvezza».
- **B3.** `feats.it.json` (`jIDyfWxYArbqWH9O`): «un talento da Fabbro delle Rune», con le maiuscole come in `translations.ts`.
- **B4. «TS su»** (decisione del coordinatore: la regola vale anche per l'abbreviazione).
  - **Convertiti:**
    - `armorRunes.ts` 3, `weaponRunes.ts` 13 (con «TS base su Volontà/Riflessi»), `psychicAmpData.ts` 5, `rogueDebilitations.ts` 2 (una stringa visibile e un commento);
    - in `it.ts`: `rogue.masterStrikeHint`, `barbarian.blastSave` («TS base su Riflessi CD»), `dragonet.save.*`, `dragonet.effect.pearl`, `mindShards.save`;
    - commenti in `mindShards.ts`, `allyBuffCatalog.ts`, `wizardSpellshape.ts`.
  - **Restano:** i nomi dei test e le fixture e specifiche di riferimento (`__fixtures__`, `__reference__`), che la guardia non legge.
  - **Guardia:** regola «TS senza «su»».
- **B5. Forme articolate** («tiro salvezza sui Riflessi», «sulla Volontà»): per decisione del coordinatore sono forme di «su» e sono ammesse. Non le ho toccate; il test delle regole le prova tra le forme giuste.
- **B6. Regole della guardia più strette.**
  - **envision:** vale solo dopo il simbolo d'azione, oppure come voce di un elenco di tratti (seguita da «,» o «)»). La prosa tra parentesi, come «(immaginare un luogo…)», passa.
  - **«Tiro Salvezza» al singolare:** ha l'esenzione dei nomi di capacità, come il plurale. Non scatta dopo una parola maiuscola (anche con «al/del/di/nel/sul» in mezzo), né davanti a una parola maiuscola. Esempi: «Tiro Salvezza Potenziato», «Difesa del Tiro Salvezza».
- **B7 (dal ricontrollo).** Le carte del Soffio del Draghetto, delle Schegge Mentali e di Sputare la Magia Ambientale componevano «TS su Volontà» + «base», quindi a schermo si leggeva «TS su Volontà base CD …».
  - **Correzione:** chiavi apposite per il tiro base, `dragonet.saveBasic.{fortitude,reflex,will}` e `mindShards.saveBasic`. In italiano «TS base su Tempra/Riflessi/Volontà»; in inglese lo stesso testo di prima («Reflex save (basic)», «Will save basic»).
  - **Chiavi tolte, perché non più usate:** `dragonet.basic`, `mindShards.save`, `mindShards.basic`.
  - **Test:** le tre carte controllano la chiave composta e i valori italiani e inglesi.
- **Fixture QA con «tiro salvezza di Tempra»** (`scripts/qa/fixtures/A-guerriero-rune-incorporate-L5.json`, `stampa-molte-righe-L5.json`): non toccate, come ha deciso il coordinatore. Sono testo salvato da versioni vecchie dentro i personaggi di prova, non testo dell'app.

Restano due decisioni aperte, che il coordinatore tiene fuori da questa PR:
- la forma dei nomi di incantesimo in corsivo;
- le 117 creature PFS con testi inglesi.

Non ho fatto nessun controllo nel browser. Per avviare il server di sviluppo serviva un'approvazione sul computer dell'utente, che stava lavorando da remoto, e non è arrivata. Le rese sono provate con le funzioni di rendering (`parseDescriptionBlocks`, `renderToStaticMarkup`) e con script nello scratchpad.

## File e comportamento

### 1. Congegno Scavatore e Kithangian PFS (FL-1, FL-3)

- **File nuovo `src/data/i18n/creatures-extra-texts/x03.it.json`.** Contiene 6 testi di capacità con la chiave inglese esatta, presa da `foundryCreatureToGMMonster` + `normalizeSummonText`:
  - **Congegno Scavatore (PFS 4-07), Vulnerabilità Meccanica.** Il testo inglese è diverso da quello del Monster Core: CD 20, adiacente, due azioni.
  - **Bloodied Kithangian.** Vulnerabilità alla Gentilezza verso gli Animali («mental damage»), Veleno di Kithangian CD 23 e Lingue Raspanti CD 23.
  - **Greater Kithangian.** Veleno CD 27 e Lingue Raspanti CD 27, con «;» dopo la frequenza.
- **Le rese sono quelle già usate per le versioni del Monster Core** (`creatures-mc-texts/t05` e `t08`); cambiano solo CD e punteggiatura. Uguale anche «Afferrata o Trattenuta», che c'era già in t08: ho riusato la frase come chiedeva il brief.
- **Le altre capacità delle tre creature** (Infiltration Tools, Fastening Leap, Change Shape, Animal Killer…) erano già tradotte, perché il testo inglese è identico. Prova nello scratchpad: nessuna capacità con testo resta inglese. Resta solo «+1 Status to All Saves vs. Magic», che non ha testo: il nome è già tradotto.
- **Nomi in `creatures-summon.json`:**
  - «Bloodied Kithangian» = «Kithangian Insanguinato» (termine nuovo, vedi la tabella);
  - «Greater Kithangian» = «Kithangian Superiore» (Greater = Superiore, come Herexen Superiore e Ombra Superiore).

  «Kithangian» resta in originale (`creatures-original.json`). Con `localizedCreatureName(…, 'it')`: «Kithangian Insanguinato», «Kithangian Superiore», «Congegno Scavatore (PFS 4-07)».

### 2. Banshee, immunità doppia (FL-4)

- **Causa: i dati inglesi.** `banshee.json` ha `paralyzed` due volte in `system.attributes.immunities`, e anche l'inglese mostrava «paralyzed, paralyzed». La traduzione non c'entra.
- **Ricerca su tutte le 6121 creature.** Script `dup-immun.mjs` nello scratchpad, su immunità, debolezze e resistenze, in inglese e in italiano. Solo due creature hanno doppioni, tutti già nei dati: Banshee («paralyzed») e Lythazossa («sleep»). Nessun caso in cui due voci inglesi diverse diano la stessa resa italiana.
- **Correzione dove nasce.** In [foundryCreatureToGMMonster.ts](../../src/utils/foundryCreatureToGMMonster.ts) la nuova funzione `defenseList` mette ogni voce una volta sola, per immunità, debolezze e resistenze.
- **Correzione nella resa.** In [monsterTextIt.ts](../../src/utils/monsterTextIt.ts) anche `monsterDefenseTextIt` toglie i doppioni. Serve per le creature che il GM ha salvato prima del fix, con la riga doppia già scritta.

### 3. Rimediare (FL-5)

- In [feats.it.json](../../src/data/i18n/feats.it.json), Remediate `H5uZqYVClk3s62ce`, «usi il tuo incantesimo <em>guarigione</em> o <em>danno</em>» diventa «<em>Guarigione</em> o <em>Danno</em>».
- È la stessa forma del link @UUID, che mostra sempre il nome con la maiuscola, e quella del glossario (riga 12: i nomi di incantesimo hanno le iniziali maiuscole).
- **Lo schema si ripete in 394 descrizioni** (322 voci): un link @UUID a un incantesimo e poi lo stesso nome in corsivo minuscolo. È la forma dei testi Foundry, perché anche l'inglese ha «Heal» nel link e «*heal*» in corsivo.
- Nei testi italiani il corsivo minuscolo è la forma di gran lunga più diffusa: 900 contro 25 maiuscoli, conteggio sui nomi di `spells.it.json`.
- Non li ho cambiati: è una decisione da prendere (vedi «Decisioni richieste»). La guardia ha un **cricchetto**: il numero non può salire oltre 394 e Rimediare deve restare corretto.

### 4. «visualizzazione» e simbolo d'azione nelle attivazioni (FL-6)

- **Simbolo d'azione.** In tutta l'app, italiano e inglese, `<span class="action-glyph">2</span>` si vedeva come la lettera nuda: «Attivazione 2 visualizzazione», «Activate 2 envision». Riguarda 2261 attivazioni di oggetti, più talenti, incantesimi e privilegi. In Foundry quella lettera la disegna un font apposito.
  - [richDescription.ts](../../src/utils/richDescription.ts): `markActionGlyphs` trasforma lo span in un marcatore per costo (U+E014-U+E018). Le lettere riconosciute sono 1/a, 2/d, 3/t, f e r, con la stessa tabella di `GLYPH_COST` di `itemActivations.ts`. Una lettera sconosciuta resta com'è.
  - `splitEmphasis` restituisce il marcatore come segmento `glyph`. Il testo semplice (anteprime, titoli) lo legge come ◆ / ◆◆ / ◆◆◆ / ◇ / ⟲.
  - [RichDescription.tsx](../../src/components/common/RichDescription.tsx): il segmento diventa l'icona del catalogo (`getActionIconName`), cioè la stessa di `ActionIcon` e delle altre attivazioni. L'etichetta accessibile è «2 Azioni» o «Reazione» (`l10n.alt*`), letta con `peekDictionary`. Non uso un hook perché la descrizione si disegna anche fuori dal provider della lingua, per esempio nei test con markup statico.
  - I marcatori non arrivano mai nelle chiavi dei testi delle creature, che usano `cleanCreatureText` e non questo modulo. Prova: `summonTexts.orphans` e `bestiaryTexts.orphans` verdi.
- **Tratto envision.** Il glossario non ha una voce, e c'erano quattro rese:

  | resa | casi |
  |---|---|
  | «visualizzazione» | 288 |
  | «immaginare» | 93 |
  | «immaginazione» | 11 |
  | «visualizzare» | 10 |

  Ho tenuto «visualizzazione»: è la più diffusa ed è un sostantivo come gli altri tratti delle attivazioni («comando», «concentrazione»). Il minuscolo resta, come «comando» e «(manipolare)»: nelle intestazioni i tratti sono minuscoli, mentre le azioni («Interagire») hanno la maiuscola.
  - Uniformati 116 casi in `equipment.it.json`, `equipment-combat.it.json` e `feats.it.json` (3 sono nel testo corrente, «un'attivazione 1 (visualizzazione)»). Tra questi un «Immaginare» maiuscolo trovato dalla guardia.
  - Uniformato anche un «comandare, immaginare», che ora è «comando, visualizzazione».
  - Termine nuovo: vedi la tabella.

### 5. Corno della Ruggine e forme ripetute (FL-7)

- **Bonus di oggetto.** «bonus +1 oggetto alla CA» diventa «bonus di oggetto di +1 alla CA», la forma del brief. Nella stessa forma sbagliata c'erano 28 casi, tutti in `equipment.it.json` (24 con +1 e 4 con +2), tutti corretti. Restano le due forme corrette che già convivevano: «bonus di oggetto +N» (347) e «bonus di oggetto di +N» (216). Non le ho unificate.
- **Tiro salvezza «su».** La regola del glossario (riga 342, decisione utente 2026-12-04) è «tiro salvezza su Tempra/Riflessi/Volontà», anche «base su Riflessi», nelle schede dei mostri («Tiro salvezza su Tempra CD N») e al plurale. Mai «di». Il brief chiedeva il contrario: era scritto con la regola vecchia, e il coordinatore l'ha corretto. Le prove di abilità («prova di Atletica») non le ho toccate.
  - **Annullata la mia conversione su → di** (224 casi del primo commit).
  - **Conteggio** (schema `salvezza (base )?[@Check[…] ]di (Tempra|Riflessi|Volontà|@Check)`, senza maiuscole, `src` senza `src/data/pf2e`):

    | | ramo base | ora |
    |---|---|---|
    | con «di» | 2115 in 47 file | 0 (restano 13 esempi negativi nei test) |
    | con «su» | 1008 | 3139 |

  - **Testi (JSON e `it.ts`):**
    - tutte le tabelle i18n (`spells`, `feats`, `equipment`, `equipment-combat`, `actions`, `backgrounds`, `conditions`);
    - tutti i testi delle creature: Monster Core t01-t15, evocazioni lotti 1-4, bestiario lotti 1-2, x03. Cambia solo «it», perché le chiavi sono il testo inglese;
    - le descrizioni di classe e i moduli con testo italiano (`eidolonTemplates`, `familiarAbilitiesIt`, `pets`, `runesmithRunesIt`, `weaponCriticalSpecialization`, `geomancerAttunement`, `witchPatron`…);
    - in `it.ts` una riga;
    - anche le forme davanti o dopo un'annotazione: «tiro salvezza di @Check[…]» (204 casi) e «tiro salvezza @Check[…] di Riflessi» (9 casi).
  - **Codice che compone le frasi:**
    - `pf2e-loader` (`cleanCheckReferences`, cioè `stripHtml`): un @Check senza preposizione scritta diventa «tiro salvezza su Riflessi», e una preposizione già scritta resta com'è;
    - `bestiaryFamilies` (aure, Calpestare, soffi, malattie delle famiglie del bestiario);
    - `summonLocalization` (Stritolare delle evocazioni: «tiro salvezza base su Tempra CD 18»);
    - `prerequisitePhrasesIt` («esperto nei tiri salvezza su Tempra»);
    - la descrizione italiana di «Evitamento Danni» del famiglio in `pf2e-loader`, che diceva anche «Fortezza»: ora è «tiri salvezza su Tempra e Riflessi».
  - **Test aggiornati per la decisione dell'utente**, non per avere verde: `pf2e-loader.stripHtml`, `pf2eAnnotationParser`, `foundryFormulaText`, `bestiaryFamilies`, `summonLocalization` e `prerequisitesL3It`. Le asserzioni ora si aspettano «su». Gli input con «di» scritto davanti a @Check sono diventati «su», come i dati.
  - **Non toccati:**
    - due nomi di test con «TS di Volontà» / «TS di Tempra» (`allyBuffCatalogC2`, `monsterConditionRolls`), che non sono testo dell'app;
    - «la CD del tiro salvezza di 19» e «il tiro salvezza di un alleato», che sono italiano corretto e non nominano un tiro salvezza.
- **«Tiro Salvezza» maiuscolo nei testi.**
  - L'etichetta `<strong>Tiro Salvezza</strong>` delle afflizioni diventa `<strong>Tiro salvezza</strong>`, come in `trad-evocati.md` regola 2: 165 casi.
  - Altri 28 casi nel testo corrente diventano minuscoli: «un tiro salvezza», intestazioni di tabella «Tiro salvezza», un caso nei testi del bestiario.
  - Uno stava in `it.ts`: `invUnstable.explodeNote` ora dice «tiro salvezza base su Riflessi».
  - Questi conteggi vengono dalla guardia sul ramo di partenza.
- **Parser delle annotazioni @Check** ([pf2eAnnotationParser.ts](../../src/utils/pf2eAnnotationParser.ts), `parseCheckAnnotation`), secondo giro. Prima scriveva «Tiro Salvezza Tempra CD 19» e «Tiro Salvezza Riflessi base CD 19»; ora:
  - **Forma:** «tiro salvezza su Tempra CD 19» e «tiro salvezza base su Riflessi CD 19».
  - **Maiuscola:** «Tiro salvezza» solo a inizio frase, cioè senza niente prima o dopo «.», «!», «?», «:». Le parole che il testo scrive prima dell'annotazione («un tiro salvezza su Tempra @Check[...]») non contano, perché `processAnnotations` le toglie. L'elenco di quelle parole è ora una costante sola, `ITALIAN_SAVE_HEAD`, condivisa dai due punti.
  - **Dopo un'etichetta** `<strong>Tiro salvezza</strong>` (afflizioni) scrive solo «su Tempra CD 19». A schermo si legge «**Tiro salvezza** su Tempra CD 19» invece di «Tiro salvezza Tiro Salvezza Tempra CD 19».
  - **Testo dopo l'annotazione** («@Check[will|basic] base su Volontà»): il riconoscimento dell'abilità che si ripete legge la nuova forma (`/\bsu (\S+)/`).
  - **Inglese:** invariato.
  - **Test aggiornati per la decisione dell'utente**, 18 asserzioni:
    - `pf2eAnnotationParser.test.ts` 16;
    - `foundryFormulaText.test.ts` 1;
    - la fixture `qaFixturesO3S2.ts` 1 (frase dell'ostilli).
  - **Test nuovi:** un caso a inizio frase dopo un punto e un test dell'etichetta delle afflizioni.
  - `descriptionResidualMarkupScan.test.ts` non aveva asserzioni da cambiare: cerca le ripetizioni nel testo del loader ed è verde.
- **Tiri salvezza senza preposizione** (secondo giro), per esempio «un tiro salvezza Riflessi», «tiro salvezza Tempra base»: diventano «tiro salvezza su Riflessi» e «tiro salvezza base su Tempra».
  - 42 casi nei JSON: `spells` 30, `equipment` 7 (con «tempra» minuscolo), `actions` 4, `feats` 1.
  - 6 casi nel codice: `weaponRunes.ts` 3, `alchemistMutagens.ts` 1, `ThaumaturgeArchetypeModal.tsx` 1 («nei Tiri Salvezza Volontà»), `it.ts#lightMortar.launchText` 1.
- **«Tiri Salvezza» maiuscolo dentro una frase:** 6 casi in `equipment.it.json` («+1 ai Tiri Salvezza su Riflessi», «Sei esperto nei Tiri Salvezza su Tempra») diventano minuscoli. Restano maiuscoli i nomi delle capacità delle creature («Tiri Salvezza su Riflessi», «Bonus di Stato ai Tiri Salvezza»), che sono nomi.

### 6. Fabbro delle Rune (FL-8)

Decisione dell'utente del 2026-12-04, arrivata tramite il coordinatore: Runesmith = **«Fabbro delle Rune»** ovunque, non più «Runefabbro». Prima la classe era «Runefabbro» in [translations.ts](../../src/data/translations.ts) e «Fabbro di Rune» in tre punti. Ora:
- **Nome della classe e finestra:**
  - `translations.ts`: `Runesmith` diventa «Fabbro delle Rune» e `Runesmith Dedication` «Dedizione del Fabbro delle Rune», con l'articolo come «Dedizione del Mago» e «Dedizione del Comandante».
  - `labelIt` di [ClassModalHost.tsx](../../src/components/desktop/ClassModalHost.tsx), `traitLabel.ts` (tratto `runesmith`) e `sharedFeatureClassFilter.ts` (nome della classe nei paragrafi condivisi): «Fabbro delle Rune».
  - `it.ts`: `runesmith.title` è «Gestione del Fabbro delle Rune», `runesmith.noFeats` è «Nessun talento del Fabbro delle Rune selezionato.».
- **Testi:**
  - `classFeatureDescriptionsIt/runesmith.ts`: «Repertorio Runico del Fabbro delle Rune» e «rune da fabbro delle rune»; «CD di classe da fabbro delle rune» in 4 punti.
  - `classFeatureDescriptionsIt/_comuni.ts`: due elenchi di classi più un commento.
  - `feats.it.json`: «la CD di classe del fabbro di rune» diventa «del fabbro delle rune».
  - Commenti in `runesmithRunesIt.ts`, `runesmithRunesIt.test.ts` e `grantedFeatLevels.audit.test.ts`.
- **Runic Crafter e Assured Runic Crafter.** In `translations.ts` erano «Runefabbro» e «Runefabbro Sicuro». Questi due sono privilegi di classe, non la classe. Li ho allineati ai nomi che [classFeatureNamesIt.ts](../../src/data/classFeatureNamesIt.ts) usa già: «Artigiano Runico» e «Artigiano Runico Assicurato». Così il privilegio non porta il nome della classe. Non sono termini nuovi.
- **Glossario:** `docs/GLOSSARIO-IT.md` non è nei file di questa PR. La voce Runesmith = Fabbro delle Rune la aggiunge il coordinatore.

### 7. Promemoria del GM e «Tira il salvataggio» (FL-9)

- **[it.ts](../../src/i18n/it.ts):**
  - `gmCheat.ui.open`: «Cheat sheet» diventa «Promemoria»;
  - `gmCheat.ui.title`: «Promemoria del GM»;
  - `gmCheat.ui.searchLabel`: «Cerca nel promemoria»;
  - `gmCheat.combat.rule.basicSave.intro`: «Effettua il tiro salvezza come al solito: …».
- **«Promemoria» non si scontra con altri nomi.** Nel pannello GM non c'è un pulsante con quel nome: `gm.persistent.dismiss` («Chiudi il promemoria») è l'avviso dei danni persistenti, non un pulsante.
- **[itDictionaryEnglishScan.test.ts](../../src/i18n/itDictionaryEnglishScan.test.ts):** tolto `gmCheat.ui.open` dalle voci lasciate in inglese di proposito, e «cheat sheet» dal titolo del gruppo. Il glossario non lo fissava.
- **[testoIt.known.ts](../../src/audit/testoIt.known.ts):** tolte le tre righe note «Cheat sheet», «Cheat sheet del GM» e «Cerca nel cheat sheet», come chiede l'intestazione del file («Corretto un difetto, si toglie la sua riga»).

### Guardia: `src/i18n/formeTestiIt.test.ts` (in `test:guardie`)

**Dove guarda.** In tutti i `*.it.json`, creature comprese, e nei valori di `it.ts` cerca nove forme vietate:
- «bonus +N oggetto/stato/circostanza»;
- «bonus/penalità di (… di) ±N» attaccato alla parola dopo, come «+1alle» (i dadi «+1d6» non contano);
- envision diverso da «visualizzazione» dopo il simbolo o come voce di un elenco di tratti;
- «Fabbro di Rune», senza distinguere maiuscole e minuscole;
- «Runefabbro»;
- «Tiro Salvezza» maiuscolo, e «ai/nei/dei/sui Tiri Salvezza» dentro una frase (i nomi delle capacità sono esclusi);
- «salvezza Tempra/Riflessi/Volontà» senza «su»;
- «TS Tempra/Riflessi/Volontà» senza «su»;
- «cheat sheet».

Nel testo grezzo dei moduli di `src/data`, `src/utils`, `src/components` e `src/pages` (test esclusi) cerca tutte le forme tranne «cheat sheet». Dopo la correzione del parser, «Tiro Salvezza» non è più ammesso nemmeno nel codice.

**Altri controlli.**
- Un test delle regole stesse: ogni forma vietata viene trovata e le forme giuste passano, per esempio «puoi immaginare un luogo» e «un tiro salvezza su Tempra».
- Il cricchetto sui nomi di incantesimo, con limite 394.
- Il divieto dei tiri salvezza con «di» nel testo grezzo di JSON, `it.ts` e moduli, compreso il codice che compone le frasi: limite 0. Conta anche le forme davanti o dopo un @Check.

**Regola nel glossario:** `tiro-salvezza-di` in [glossario-vietati.json](../../src/i18n/glossario-vietati.json), con il suo test in `glossarioVietati.test.ts`: campioni vietati e ammessi, tra cui «la CD del tiro salvezza di 19». Così i lotti di traduzione futuri non rimettono «di».

## Termini nuovi (non messi nel glossario)

| inglese | proposta consigliata | dove | alternative |
|---|---|---|---|
| Bloodied Kithangian | **Kithangian Insanguinato** | `creatures-summon.json` | Kithangian Sanguinante (ma «Sanguinante» è già Bleeding Finisher) |
| envision (tratto) | **visualizzazione** (già la più diffusa: 288 su 402) | attivazioni degli oggetti | immaginare (93) |
| Runesmith (classe) | **Fabbro delle Rune** (decisione utente 2026-12-04, dal coordinatore) | ovunque | non si usano più Runefabbro e Fabbro di Rune |
| GM cheat sheet | **Promemoria del GM**, pulsante «Promemoria» | Pannello GM | Schermo del GM, Riepilogo delle regole |

«Kithangian Superiore» non è nuovo (Greater = Superiore).

## Decisioni richieste

1. **Nomi di incantesimo in corsivo.**
   - **Situazione:** 394 descrizioni hanno il link con la maiuscola e lo stesso nome in corsivo minuscolo. In tutti i testi il corsivo è minuscolo 900 volte contro 25.
   - **Opzioni:** (a) maiuscola ovunque, come dice il glossario: 900 corsivi da cambiare, con una guardia; (b) minuscolo in corsivo come Foundry, aggiornando la riga 12 del glossario.
   - **Consiglio:** (a), perché il link si vede comunque con la maiuscola.
   - **Per ora:** il cricchetto blocca solo i casi nuovi.
2. **Testo del parser per @Check: chiusa** nel secondo giro, come ha chiesto il coordinatore: «tiro salvezza (base) su X CD N», senza ripetizione dopo l'etichetta (punto 5).
3. **Creature PFS con testi inglesi.**
   - **Situazione:** 117 creature PFS sono varianti di creature del Monster Core (stesso nome, con prefisso o qualificatore) e hanno ancora capacità con testo inglese. Esempi: Accursed Succubus 5, Boggard Swampseer (PFS 1-24) 2, Cairn Wight (PFS 1-20) 3, Elite Hound of Tindalos 3. Elenco completo nello scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\s\984917081874\scratchpad\pfs-scan.txt`.
   - **Fuori dal brief:** qui ho fatto solo le due creature del QA. È un lotto di traduzione (piano T22, «il resto a lotti»).

**Attenzione per l'unione:** questa PR tocca tutti i file dei testi delle creature (t01-t15, evocazioni, bestiario), con poche righe per file. Un lotto di traduzione aperto sugli stessi file avrà conflitti solo sulle righe con un tiro salvezza; dopo l'unione, la regola `tiro-salvezza-di` segnala ogni «di» che rientra.

## Comandi eseguiti (con risultato)

- **Script nello scratchpad** (`pfs-texts.mjs`, `dup-immun.mjs`, `pfs-scan.mjs`, `uuid-em.mjs`, `em-case.mjs`, `envision*.mjs`, `render*.mjs`, `names.mjs`, `guard-old.mjs`): conteggi e prove citati sopra.
- **Test mirati, configurazione principale, 3 lanci, tutti verdi:**
  - lancio 1: 22 file, 422 test: `formeTestiIt`, `monsterRowsIt`, `richDescription`, `moduleInitOrder`, `creatureOriginal`, `creatureTextGuards`, `creatureChunks`, `creatureTextKey`, `GMCheatSheet`, `gmCheatSheet`, `runesmithRunesIt`, `pf2e-loader.stripHtml`, `itDictionaryEnglishScan`, `i18nParity`, `scansioneIt`, `glossarioVietati`, `glossarioControbilanciare`, `nomiDuplicati`, `descrizioniInglesiConNomeIt`, `nomiOggettiInDescrizione`, `pf2eAnnotationParser`, `itemActivations`;
  - lancio 2: 6 file, 1024 test: `classFeatureDescriptionsIt`, `heritageDescriptionsIt`, `spellPersistentFromText`, `weaponCriticalSpecialization`, `geomancerAttunement`, `witchPatronChange`;
  - lancio 3: 8 file, 159 test: `bestiaryFamilies`, `descriptionResidualMarkupScan`, `fortunaIncantesimi`, `foundryFormulaText`, `prerequisitesL3It`, `rollTwiceTicks`, `PetsPanelFamiliarAbilities`, `PetsPanelEidolonCard`.
- **Configurazione isolata** (`--poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`): `summonTexts.orphans`, `bestiaryTexts.orphans`, `monsterRowsItScan`, `foundryCreatureToGMMonster`, `data/i18n/index`. Verdi: 5 file, 36 test.
- **JSON:** tutti i `.json` cambiati si leggono con `JSON.parse`.
- **`npm run test:guardie`** (a PC libero, nessun vitest in corso): esito nella sezione «Terzo passo» qui sotto.
- **`npm run check:delegato`** (senza `--audit`): esito nella sezione «Terzo passo» qui sotto.

## Checklist

1. **Test rosso prima del fix: sì.** Vedi la sezione successiva.
2. **Stringhe in entrambe le lingue: sì.** Nessuna chiave nuova: le chiavi `it.ts` cambiate esistono già in `en.ts`. Le etichette delle icone usano `l10n.alt*`, che esistono già in tutte e due le lingue.
3. **Nomi inglesi nell'interfaccia italiana: sì.** Il fix toglie «Cheat sheet» e i testi PFS inglesi; restano i casi della decisione 3.
4. **Slug e `_id`: n.a.** Non ho toccato rilevatori né registri.
5. **Livello: n.a.**
6. **Righe inerti nel pannello situazionale: n.a.**
7. **Dati calcolati non salvati: sì.** Le difese senza doppioni cambiano solo la conversione e la resa; il mostro salvato dal GM non viene riscritto.
8. **Desktop e mobile: sì, ma solo nel codice.** `RichDescription` è lo stesso componente sulle due schede, e i testi sono gli stessi. Non l'ho visto nel browser (ricette sotto, a 1440 e 375).
9. **Doppia applicazione: n.a.**
10. **Il report dice quello che fa il codice: sì.** I conteggi vengono dagli script e dalla guardia sul ramo di partenza.
11. **Regola dal manuale: n.a.** Nessuna regola nuova. Il testo PFS del Congegno Scavatore segue la `description` inglese della creatura (CD 20, due azioni, adiacente).
12. **Advisor: sì**, consultato prima di scrivere le correzioni (vedi «Advisor»).
13. **Estensione ad altri oggetti: sì.** Ogni estensione ha il suo conteggio sopra, perché sono cambi di forma del testo e non di meccanica. Il simbolo d'azione vale per tutte le descrizioni disegnate da `RichDescription`.
14. **Test di tutta l'area: sì.** Ho lanciato tutti i test che citano «tiro salvezza su/di», «Tiro Salvezza», «cheat sheet», `explodeNote`, `action-glyph` (nessun test lo citava) e i moduli toccati.
15. **Tutte le strade dello stesso dato: sì.**
    - Difese: conversione (`foundryCreatureToGMMonster`) e resa italiana (`monsterDefenseTextIt`, statblock del GM).
    - Simbolo d'azione: descrizione strutturata (`RichDescription`) e testo semplice (`blocksToPlainText`, titoli).
    - Non toccati e non verificati: `cleanDescriptionForDisplay` (testo su una riga) e la stampa, che ha la sua tabella `ACTION_GLYPH` in `PrintPage3`.
16. **Collisioni e doppioni: sì.** Le chiavi dei testi delle creature restano il testo inglese: `x03` usa le chiavi estratte dal convertitore, e `creatureTextKey` e i test degli orfani sono verdi. Nei nomi, «Bloodied/Greater Kithangian» non si scontrano con «Kithangian» in `creatures-original.json`.

## Test visti rossi prima del fix

- **Codice (doppioni nelle difese e simbolo d'azione).** Ho tolto per un momento le tre correzioni (il `new Set` in `defenseList`, il `new Set` in `monsterDefenseTextIt` e la chiamata a `markActionGlyphs`) e lanciato i test: 5 rossi. Rimesse le correzioni, tutti verdi.
  - `src/utils/monsterRowsIt.test.ts` › difese: una voce ripetuta compare una volta sola (Banshee salvata prima del fix…)
  - `src/utils/foundryCreatureToGMMonster.test.ts` › voci ripetute nei dati compaiono una volta sola (Banshee «paralyzed», Lythazossa «sleep»)
  - `src/utils/richDescription.test.ts` › draws the Foundry action symbol as the cost icon, never as the bare letter
  - `src/utils/richDescription.test.ts` › every Foundry glyph letter becomes its cost; the plain text reads the symbols
  - `src/utils/richDescription.test.ts` › splitEmphasis returns the glyph as its own segment…
- **Guardia `formeTestiIt`.** Ho applicato le stesse regole all'albero `src` di `origin/lavoro/migliorie-6`, estratto nello scratchpad con `git archive`, con lo script `guard-old.mjs`:

  | regola | prima | dopo |
  |---|---|---|
  | bonus +N tipo | 28 | 0 |
  | envision | 119 | 0 |
  | Fabbro di Rune | 3 | 0 |
  | Tiro Salvezza maiuscolo | 193 | 0 |
  | cheat sheet | 3 | 0 |

  **Tiri salvezza con «di».**
  - Il divieto in `formeTestiIt` sul ramo base troverebbe 2115 casi. L'ho visto rosso a metà lavoro, con l'elenco per file dei testi delle creature e dei moduli che restavano.
  - La regola `tiro-salvezza-di` del glossario l'ho vista rossa sui dati: 9 casi «tiro salvezza @Check[…] di Riflessi» che il conteggio grezzo non vedeva. Li ho corretti e ho allargato anche lo schema di `formeTestiIt`.
  - I test dei produttori (`stripHtml`, `bestiaryFamilies`, `summonLocalization`, `prerequisitesL3It`) con le asserzioni nuove su «su» falliscono sul codice vecchio, che scrive «di».

  La guardia nel repo è stata rossa davvero al primo lancio sullo stato già corretto: ha trovato i due casi che mi erano sfuggiti, «Immaginare» e `invUnstable.explodeNote`. Corretti quelli, è verde.
- **Testi PFS e nomi** (x03, `creatures-summon.json`): nessun test nuovo. La prova è lo script `pfs-texts.mjs` (prima del fix 6 testi «EN», dopo 0) e `localizedCreatureName`. Gli orfani (`bestiaryTexts.orphans`) controllano che ogni chiave di x03 esista nei dati.

## Da ricontrollare nel browser

Ogni ricetta va fatta in italiano, a 1440 e a 375.

1. **FL-1, Congegno Scavatore PFS.**
   - **Passi:** GM → Archivio delle creature, cerca «Congegno Scavatore», apri «Congegno Scavatore (PFS 4-07)».
   - **Atteso:** la capacità «Vulnerabilità Meccanica» dice «Un difetto nella costruzione dei congegni scavatori li rende vulnerabili allo smontaggio. Una creatura adiacente con competenza esperta in Furto può spendere due azioni per tentare una prova di Furto CD 20 per Disabilitare un Dispositivo e danneggiare un congegno scavatore. Se la prova riesce, il congegno scavatore subisce 20 danni senza tipo.» (Ricetta allineata a `uniformazioni-testi.md` #11 dopo il QA n240: «riesce», non «ha successo».)
   - **Nessuna parola inglese** nelle capacità.
2. **FL-3, Kithangian PFS.**
   - **Passi:** cerca «Kithangian» e apri le varianti.
   - **Atteso:** i nomi sono «Kithangian Insanguinato» e «Kithangian Superiore».
   - **Veleno di Kithangian:** «(Veleno) Tiro salvezza su Tempra CD 23 Durata massima 6 round Stadio 1 2d6 danni da veleno (2 round)…» (CD 27 nel Superiore).
   - **Lingue Raspanti:** finisce con «tiro salvezza base su Volontà CD 23» (27 nel Superiore).
3. **FL-4, Banshee.**
   - **Passi:** cerca «Banshee», apri la scheda, riga delle difese.
   - **Atteso:** «Immunità: sanguinamento, effetti di morte, malattia, paralizzato, veleno, precisione, privo di sensi», con «paralizzato» una volta sola.
   - **Controllo in più:** «Lythazossa» con «effetti di sonno» una volta sola.
4. **FL-5, Rimediare.**
   - **Passi:** Sfoglia → Talenti, «Rimediare».
   - **Atteso:** «…lanciare un incantesimo Guarigione o Danno di 3 azioni…», poi «…usi il tuo incantesimo *Guarigione* o *Danno* per tentare di controbilanciare…», con la maiuscola tutte e due le volte.
5. **FL-6, attivazioni.**
   - **Passi:** Sfoglia → Equipaggiamento, Corno della Ruggine e Anello dei Controincantesimi.
   - **Atteso, Corno:** «Attivazione», poi l'icona delle 2 azioni (non la cifra «2»), poi «visualizzazione, Interagire».
   - **Atteso, Anello:** l'icona della reazione (non «R»), poi «visualizzazione».
   - **Atteso, accessibilità:** al passaggio del mouse, o nel nome accessibile, «2 Azioni» / «Reazione».
   - **Controllo in più:** in inglese, l'icona al posto di «2 envision».
   - **Nessuna attivazione** con «immaginare».
6. **FL-7, Corno della Ruggine.**
   - «bonus di oggetto di +1 alla CA»;
   - «ha un tiro salvezza su Tempra con CD 19»;
   - nel blocco del Tetano: «**Tiro salvezza** su Tempra CD 19», con la s minuscola e senza ripetere «Tiro salvezza» (prima era «Tiro salvezza Tiro Salvezza Tempra CD 19»).
   - **Controllo in più:** un incantesimo con il tiro salvezza scritto nel testo, senza @Check (Sfoglia → Incantesimi, «Sisma Localizzato»): «…4d6 danni contundenti con un tiro salvezza base su Riflessi», non «di».
7. **FL-8, Fabbro delle Rune.**
   - **Passi:** apri un personaggio Fabbro delle Rune (fixture «Runista QA L7») e apri la finestra della classe.
   - **Atteso:** titolo «Gestione del Fabbro delle Rune»; in intestazione ed elenco «Umano • Fabbro delle Rune». A 375 il titolo non esce dalla riga.
   - **Senza talenti di classe:** «Nessun talento del Fabbro delle Rune selezionato.»
   - **Privilegi:** nell'elenco dei privilegi di classe il livello 1 si chiama «Artigiano Runico», non «Runefabbro».
   - **Talento di archetipo:** Sfoglia → Talenti, «Dedizione del Fabbro delle Rune».
   - **Nessun «Runefabbro»** in tutta la finestra.
8. **FL-9, Promemoria del GM.**
   - **Passi:** Pannello GM.
   - **Atteso:** il pulsante si chiama «Promemoria»; la finestra ha il titolo «Promemoria del GM» e la casella di ricerca «Cerca nel promemoria».
   - **Voce «Tiro salvezza base»:** «Effettua il tiro salvezza come al solito: il grado di successo decide quanti danni subisci.»
   - **A 375:** il pulsante non va a capo e non esce dalla riga (ha 10 caratteri, contro gli 11 di «Cheat sheet»).
9. **Tiri salvezza «su», mostro.**
   - **Passi:** GM → Archivio delle creature, apri «Doru» (Monster Core).
   - **Atteso:** la capacità «Veleno di Doru» dice «(Veleno) Tiro salvezza su Tempra CD 16 Durata massima 6 round…», mai «di Tempra».
   - **Controllo in più:** un ghoul del bestiario, capacità Paralisi (testo composto da `bestiaryFamilies`): «…deve riuscire in un tiro salvezza su Tempra CD … o diventare Paralizzata».
   - **Controllo in più:** un'evocazione con Stritolare (Evoca Animale, un serpente costrittore): «… contundente, tiro salvezza base su Tempra CD …».
10. **Tiri salvezza «su», incantesimo.**
    - **Passi:** Sfoglia → Incantesimi, «Sisma Localizzato».
    - **Atteso:** «…subisce 4d6 danni contundenti con un tiro salvezza base su Riflessi…».
    - **Controllo in più:** un incantesimo con l'annotazione @Check nel testo, per esempio uno che dice «deve riuscire in un tiro salvezza su Riflessi»: nessun «di Riflessi», e nessuna parola ripetuta.
    - **Parser, secondo giro:** nel dettaglio di un incantesimo con @Check e tiro base si legge «tiro salvezza base su Riflessi», minuscolo dentro la frase. Non deve comparire «Tiro Salvezza Riflessi base».
    - **Incantesimi che prima non avevano preposizione:**
      - «Arco Elettrico» (trucchetto) deve dire «…2d4 danni da elettricità con un tiro salvezza base su Riflessi.»;
      - «Drenaggio Cerebrale» (incantesimo di focalizzazione) deve dire «…1d8 danni mentali con un tiro salvezza base su Volontà.».
11. **Tiri salvezza «su», talento.**
    - **Passi:** Sfoglia → Talenti, «Fuoco Inchiodante» (monaco 8).
    - **Atteso:** «…il bersaglio deve riuscire un tiro salvezza su Riflessi contro la tua CD di classe…».
    - **Controllo in più:** «Lanciare le Ossa del Destino» (oracolo 10): «…un tiro salvezza su Volontà contro la tua CD dell'incantesimo…».
    - **Prerequisiti:** un talento con prerequisito «expert in Fortitude saves» mostra «esperto nei tiri salvezza su Tempra».

## Non verificato

- **Nessun controllo nel browser** (vedi «Esito»).
- **Non eseguiti sul PC:** l'audit `testoIt` (righe note tolte), la suite completa, `test:isolated` completo, la build e i QA nel browser. Sono controlli della CI o del coordinatore.
- **Lo stesso simbolo fuori da `RichDescription`:** `cleanDescriptionForDisplay` (testo su una riga: carte, anteprime) e la stampa. Lì il simbolo d'azione resta come prima.
- **Le 117 creature PFS** (decisione 3) e **i 394 corsivi** (decisione 1).

## Advisor

Consultato prima di scrivere le correzioni dei punti 3-7:
- correzione del simbolo nello strato di resa, non nel parser, per non cambiare le chiavi dei testi delle creature;
- envision con una resa sola;
- forma «Tiro Salvezza»;
- cricchetto invece di cambiare 900 corsivi;
- prove «rosso prima»;
- verifica dei nomi e dei test delle creature.

Seguito in tutto.

Consultato di nuovo quando ho visto che la regola del glossario era cambiata («su»). Consiglio seguito: annullare la mia conversione, controllare file per file con lo schema largo, rifare test:guardie (il primo giro, verde, valeva per lo stato superato). Il consiglio di lasciare le creature a un lotto a parte è stato superato dal messaggio del coordinatore, che chiedeva il passaggio completo: fatto qui.

## Lezione nuova / Candidato hook / Candidato strumento

- **Lezione nuova:** `docs/lezioni/shell-comandi.md`: un `>` dentro le virgolette di `grep` (`"</span> …"`, `<span[^>]*>`) è letto dall'hook B6 come redirezione verso il repo e blocca il comando; per cercare tag HTML usa lo strumento Grep o uno script node nello scratchpad. Prima di scriverla ho fatto un grep in `docs/lezioni/` e non c'era.
- **Candidato hook:** il B6 potrebbe ignorare i `>` dentro le virgolette.

## Terzo passo: guardie e check

Comandi lanciati sullo stato finale (con il passaggio a «su» e il merge della base), a PC libero, uno alla volta. Il primo giro di test:guardie, verde, era sulla versione con «di» e non conta.
- **Test mirati dopo il passaggio:** 14 file, 302 test verdi (`formeTestiIt`, `glossarioVietati`, `pf2e-loader.stripHtml`, `pf2eAnnotationParser`, `foundryFormulaText`, `bestiaryFamilies`, `summonLocalization`, `prerequisitesL3It`, `descriptionResidualMarkupScan`, `monsterRowsIt`, `creatureTextGuards`, `creatureTextKey`, `scansioneIt`, `itDictionaryEnglishScan`); poi altri 4 file, 51 test verdi, con `glossarioControbilanciare` e `i18nParity`.
- **`npm run test:guardie`:** tutto verde in 261 s; corsa degli isolati verde in 18 s.
- **`npm run check:delegato -- --allow "src/**,docs/report/fix-fl-t05-t15.md,docs/lezioni/shell-comandi.md,scripts/test-guardie.mjs" --base origin/lavoro/migliorie-6`:** esito VERDE.
  - 98 file cambiati, tutti nell'area consentita; chiavi i18n allineate; `src/data/pf2e` intatto;
  - `tsc -b` 0 errori, eslint 0 problemi su 64 file;
  - fixture QA verdi; test dei file cambiati verdi (21 nella configurazione principale, 1 in quella isolata).
  - Nota del controllo: un file che tocca l'aspetto, `RichDescription.tsx` (icona dell'azione), da guardare a 1440 e 375 (ricetta 5).
- **Secondo merge della base, dopo l'apertura della PR** (è arrivato N5, con le evocazioni): c'erano due conflitti nei testi del bestiario, `lotto-1.it.json` (Drain Life) e `lotto-2.it.json` (Frightful Moan, Frightful Presence ×8, Funereal Dirge). Ho tenuto «su» e il nome nuovo «wight dei tumuli» della base. Dopo il merge sono verdi 6 file, 70 test: `formeTestiIt`, `glossarioVietati`, `creatureN5`, `creatureChunks`, `creatureTextGuards`, `scansioneIt`.
- **Secondo giro (Fabbro delle Rune, parser @Check, tiri salvezza senza preposizione)**, controlli rifatti a PC libero:
  - test mirati verdi: `formeTestiIt`, `pf2eAnnotationParser`, `foundryFormulaText`, `qaFixtures`, `descriptionResidualMarkupScan`, `glossarioVietati`, `runesmithRunesIt`, `i18nParity`;
  - `npm run test:guardie`: tutto verde in 268 s (isolati verdi in 22 s);
  - `check:delegato` con la stessa area: VERDE. 78 file rispetto alla base aggiornata, tsc 0 errori, eslint 0 problemi su 44 file, 20+1 file di test verdi.
  - Nota del controllo: `ClassModalHost.tsx` (etichetta della finestra), da guardare a 1440 e 375 (ricetta 7).
- **Terzo giro (rilievi della revisione #479)**, a PC libero:
  - test mirati verdi: `richDescription`, `pf2eAnnotationParser`, `foundryFormulaText`, `formeTestiIt`, `glossarioVietati`, `mindShards`, `MindShardsCard`, `SpitAmbientMagicCard`, `DragonetBreathCard`, `wizardSpellshape`, `i18nParity`;
  - `npm run test:guardie`: tutto verde in 249 s;
  - merge di `origin/lavoro/migliorie-6` (`b0e79c322`, solo documenti, senza conflitti);
  - `check:delegato`: VERDE. 84 file, tsc 0 errori, eslint 0 problemi su 50 file, 24+1 file di test verdi.
- **B7 (ricontrollo):**
  - test delle tre carte, `i18nParity` e `formeTestiIt`: 24 test verdi;
  - `npm run test:guardie`: verde in 215 s;
  - `tsc -b`: 0 errori; eslint sulle carte e sui loro test: 0 problemi.
- **Non eseguiti:** suite completa, `test:isolated` completo, audit degli effetti e build. Li fanno la CI o il coordinatore.

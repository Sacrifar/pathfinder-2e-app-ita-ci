# Revisione PR #755: seguiti della #754 (menu delle scelte in italiano)

Punta 8c1fe1f82, ramo `claude/fix-seguiti-754`, diff a2d4bfa0d..8c1fe1f82 al netto della base unita. I commit propri della PR sono:
- 14e9db8d6: Falling Stars;
- a09e56394: guardia dei titoli;
- c0e00fc1c e 8bb4e10d2: report;
- 2dd29ada5: C2;
- 382a3199d: menu delle scelte;
- b05c7cef7: «rango» e test dei testi esatti.

Report del delegato: `docs/report/fix-seguiti-754.md`.

## Esito
**Approvabile dopo 2 basse.** 0 bloccanti, 0 alte, 0 medie, 2 basse (B1, B2), 0 cosmetiche.

## 1. Valori salvati: invariati
Tutte le modifiche toccano solo le etichette.
- **`featChoiceParsing.ts`:** le opzioni restano come prima, si aggiunge solo `nameKind`:
  - armi: `value: w.name` e `choiceSlug(w.name)`;
  - stirpi: `a.id` o slug;
  - retaggi: `h.id` o slug.
- **`namedOptionLabel`:** traduce solo il testo. La scelta già salvata si ritrova per `value` (`featPlanChoices.ts:269`).
- **Ordine:** l'ordinamento alfabetico nuovo (`nameKind`) cambia solo l'ordine dei menu, non i valori.
- **`localizeChoiceValue`:** il ripiego nuovo sugli slug degli oggetti (`getContentNameItBySlug`) vale solo in visualizzazione.
  - Ho controllato tutte le `ChoiceSet` di talenti, privilegi, retaggi ed effetti: i valori con trattino che coincidono con lo slug di un oggetto sono solo `clan-dagger`, `clan-pistol`, `battle-axe`, `hellknight-breastplate` e `ghost-touch`. Sono tutti l'oggetto vero, quindi nessuna traduzione per caso.
- **Pannello situazionale:** `dailyPickOptionLabel` sostituisce la funzione locale del pannello con lo stesso ordine di ricerca (danno, abilità, `pickOption`, tratto, slug). I valori dei `<option>` restano `o`.
- **Domande degli incantesimi:** `spellQuestionIt` traduce solo il testo della domanda, gli id degli slot non cambiano. «di N° rango» rispetta `GLOSSARIO-IT.md:51` (rank = rango).
- **Geni:** `genieLabel` mette solo la maiuscola all'etichetta; il valore resta `janni` ecc.
- **Falling Stars:** `fixKnownClassFeatureRules` corregge `item:slug:falling-star` in `falling-stars` solo nella regola caricata dell'Onda Oscillante, secondo la convenzione errata, senza toccare il JSON. Il test prova che ogni slug citato esiste.
- **C2:** `rollAtomLabel.ts:137` ora ha lo spazio.

## 2. Nomi: coincidono con le fonti, salvo B1
- **Per costruzione:** i 1843 testi vengono quasi tutti dalle fonti già usate dalla scheda: `getContentNameIt('equipment')`, `heritageTranslations`, `ancestryTranslations`, `localizeChoiceValue`. Coincidono con esse.
- **Campione delle forme di battaglia:** Driade, Naiade, Unicorno, Fenice, Serpente di Mare, Budino Nero, Cubo Gelatinoso, Melma Grigia e Gelatina Ocra sono identici a `creature-names`.
- **Nomi già nel glossario o nei testi:**
  - Squalo e Tentacolo: `GLOSSARIO-IT.md` 186, 238 e 286;
  - Luna e Sole: description italiana di Forma Cosmica;
  - Ibrido: «ibrido umanoide-verme» nella description italiana di Forma di Verme;
  - «Incantesimo della Benedizione Vigile»: è il talento Vigilant Benediction, che `feats.it.json` chiama «Benedizione Vigile». Corretto.
  - «Giuramento Cremisi»: come `feats.it.json`.
- **Test dei testi esatti:** i valori attesi corrispondono alle fonti, per esempio «Ripetitore ad Aria (semplice)», «Stendardo Arcano (Superiore)», «Stendardo del Furfante» e «Animale Risvegliato».
- **`cover-greater-prone` → «Maggiore da Prono»:** maiuscola della condizione, va bene.

### B1 (bassa): «Verme Viola» non coincide con il talento che lo mostra
- **Dove:** `battleFormTab.ts`, `'PF2E.BattleForm.WormForm.PurpleWorm': 'Verme Viola'`.
- **Il problema:** il menu è quello di Forma di Verme (Evocatore di Vermi), ma la description italiana del talento (`feats.it.json`, `jynhIXH1zEavQA7v`) dice «Assumi la forma di un verme purpureo» e nell'elenco delle forme «**Verme Purpureo**».
  - Lo stesso nome compare in `creature-names/lotto-6.json` («Verme Purpureo Languido») e in `spells.it.json`.
  - «Viola» compare solo nel nome del veleno in `creatures-bestiary-texts`.
  - Il giocatore legge «Verme Viola» nel menu e «Verme Purpureo» nel testo che ha accanto.
- **Fix consigliato:** «Verme Purpureo» (e aggiornare l'attesa del test, se c'è).

### B2 (bassa): «Produrre Fiamma» dà un nome italiano a una voce che non concede nulla
- **Dove:** `translations.ts` (`'spell-slug:produce-flame': 'Produrre Fiamma'`) e il test `labelsOf('Dragon Spit', …)`.
- **Il problema:** la `ChoiceSet` di Dragon Spit filtra `item:slug:produce-flame`, ma nei dati non c'è nessun incantesimo con quello slug, come dice il commento del delegato stesso.
  - La description del talento elenca solo Acid Splash, Electric Arc, Ignition e Ray of Frost. Accensione (Ignition) è già nello stesso menu.
  - La voce c'era già, ma prima si vedeva grezza. Con un nome italiano sembra un trucchetto vero: scelta, non concede nessun incantesimo innato.
  - Il glossario (riga 379) vuole che i vecchi nomi degli incantesimi si mappino al nome Remaster: qui sarebbe un doppione di Accensione.
- **Fix consigliato:**
  - togliere dai menu `spell` di `slugsAsValues` le voci senza un incantesimo nei dati (o solo `produce-flame`);
  - niente termine nuovo «Produrre Fiamma»;
  - l'attesa del test diventa «non contiene la voce».
  - Il termine non va proposto all'utente come nome nuovo.

## 3. La guardia `choiceMenusItalian.test.ts`: solida per lo scopo, con limiti dichiarati
- **Cosa legge:** gli stessi produttori dello schermo:
  - piano dei talenti (tutti, uno per scheda di livello 20);
  - privilegi di ogni classe e sottoclasse, Chierico e Campione con divinità, Cineta;
  - retaggi, background e 16 talenti con riquadro proprio;
  - scelte del giorno, effetti della libreria, regole degli oggetti, forme di battaglia.
- **Contro lo svuotamento:** `checked > 30000` impedisce che la guardia si svuoti senza che nessuno se ne accorga.
- **Cosa segnala:** una voce uguale all'inglese, il valore grezzo (slug minuscolo) o una chiave `PF2E.`.
- **Eccezioni:** passano solo un numero o un dado, `SAME`, oppure un nome che nei dati italiani è identico all'inglese o è un nome di divinità.
- **`SAME`:** circa 75 voci, tutte nomi propri o parole uguali nelle due lingue:
  - geni, casate di Brevic e del Cheliax, clan nanici (nomi propri nei dati);
  - demoni e daemon;
  - Orca e Kaiju (`GLOSSARIO-IT.md:329`);
  - Esoterica e Harrow (glossario);
  - Regalia («Regalia» in `classSpecializations.ts`);
  - Redcap («Redcap» in `creatures-summon.json`);
  - Chakri (Lost Omens) (`equipment.it.json`).
  - Il secondo test fa fallire la guardia se una voce di `SAME` non compare più in nessun menu: le eccezioni non si gonfiano nel tempo.
- **Limiti** (non sono difetti, ma la guardia non li vede):
  1. Controlla l'uguaglianza con l'inglese: una voce **mezza inglese** («Spada (martial)») o tradotta male ma diversa passerebbe.
  2. `SAME` vale per la sola parola: «Medium», «Leader» o «Magma» passerebbero anche in un menu nuovo dove andrebbero tradotte. Il report lo dichiara.
  3. `italianIsTheSame` accetta qualsiasi etichetta che in una delle 6 categorie ha nome italiano uguale all'inglese: è un'apertura larga, ma coerente con i dati.

## 4. Casi non coperti: quanto sono grandi
Conteggi dai dati e dal codice alla punta.
- **Voci che dipendono dall'inventario:** 18 voci con `ChoiceSet` sugli oggetti posseduti, tra cui:
  - Signature Weapon, Verdant Weapon, Gleaming Blade, Mirrored Aegis, Noble Branch, Mortal Harvest, Barrow's Edge, Hands of the Wildling;
  - gli oggetti con `@Embed` (Bands of Imprisonment, Horn of Plenty, Pelt of the Beast…).
  - Le loro voci sono i nomi degli oggetti del giocatore: dipende da come il menu li scrive, non provato.
- **Voci che dipendono da altre scelte o dai prerequisiti:**
  - 72 `ChoiceSet` hanno opzioni con `predicate`, per 442 opzioni in tutto (Greater/Lesser Augmentation, Tooth and Claw, Fighting Horn, Past Life…). Su una scheda vuota di livello 20 una parte resta nascosta.
  - Solo 1 `ChoiceSet` legge in modo esplicito un'altra scelta (`rulesSelections`: Gate Junction).
- **Menu scritti a mano nelle finestre:** 32 finestre in `src/components/desktop/*Modal.tsx` (e `pets/PetAddModal.tsx`) con 232 righe `<option>`.
  - 102 passano esplicitamente da `t()`, le altre mostrano nomi dei dati o valori.
  - Le schermate più usate le vede `qa:lingua-layout`, i menu a tendina aperti no.
- Il report del delegato dichiara tutte e tre le cose.

## 5. Altro
- **Guardia dei titoli** (`situationalRowNames.test.ts`, a09e56394): ora segnala anche il titolo italiano uguale allo slug in maiuscole o all'etichetta inglese di Foundry, cioè il ripiego di un nome mancante. È un rafforzamento, e `PENDING` e `SAME_BY_CHOICE` restano controllati in entrambe le direzioni.
- **Visti di passaggio nel report:** le voci italiane dei menu degli incantesimi restano nell'ordine dei nomi inglesi; in EN gli slug degli oggetti escono come «Arcane standard greater». Fuori ambito, li lascio al coordinatore.

## Da ricontrollare nel browser
- Le ricette del report (tabella in fondo), a 1440 e 375, IT ed EN.
- Forma di Verme: dopo il fix di B1, «Verme Purpureo» nel menu.

## Non verificato
- Nessun test e nessuna suite: per mandato ho letto diff, codice, dati e dizionari.
- Il controllo dei 1843 testi è per costruzione (le fonti) più un campione: non li ho rivisti uno per uno.

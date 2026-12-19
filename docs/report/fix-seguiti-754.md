# Seguiti della #754: menu delle scelte in italiano, titoli degli interruttori, Falling Stars, «autditory»

Il ramo contiene la #754 (unita qui perché tocca gli stessi file, compresa la correzione per la CI) e la base `lavoro/migliorie-6` aggiornata: la PR va unita **dopo** la #754.

## Esito

1. **Menu a tendina delle scelte**: in italiano (sotto).
2. **Titoli degli interruttori in inglese: non ce ne sono.** La segnalazione era mia ed era sbagliata: avevo letto i nomi da `rollOptionToggleName`, che il pannello usa solo in coda; prima guarda la chiave di traduzione e `situationRowNamesIt.ts`. Delle 477 righe raggiungibili, uguali nelle due lingue solo «Panache» e «Suplex», per scelta.
   - La guardia vedeva solo un titolo italiano identico all'inglese. Ora vede anche lo slug messo in maiuscole e l'etichetta di Foundry: un nome mancante che **ripiega sull'inglese** non passa più, nelle righe che le schede di prova costruiscono. Limiti in «Non verificato».
3. **Falling Stars**: corretto `item:slug:falling-star` → `falling-stars` nella regola dell'Onda Oscillante. **A schermo non cambia nulla**: nessun lettore della scheda valuta quella `DamageAlteration`.
4. **«autditory»**: lasciato. Sta in `src/data/pf2e/triumph-of-the-tusk-bestiary/book-2-hoof-cinder-and-storm/zdagren-half-ear.json`, nel predicato di una regola interna del PNG; nessun caricatore delle creature legge quelle regole.

## Menu a tendina delle scelte (richiesta del coordinatore)

**Censimento**: letti in italiano e in inglese i menu di piano (talenti, privilegi, sottoclassi, retaggi, background, Cineta), scelte del giorno e al momento, effetti della libreria, oggetti e forme di battaglia: oltre 56.000 voci e domande. In inglese 1843 testi distinti (contando anche i nomi propri). La causa principale: il nome italiano c'era, ma il menu mostrava il valore inglese dei dati. Da tradurre a mano poche decine, sotto la soglia di cento.

- Armi, retaggi e stirpi nelle scelte dei talenti (Armi non Convenzionali, Competenza nelle Armi, Stirpe Adottata, ecc.): nome italiano dei dati, categoria compresa («(marziale)»), in ordine alfabetico italiano. Vale anche per la scelta già salvata mostrata nella lista dei talenti.
- Scelta degli stendardi magici del Comandante e degli altri oggetti il cui valore è uno slug: nome italiano dell'oggetto.
- Forme di battaglia: 17 nomi di creature e attacchi.
- Domande sugli incantesimi (Dedizione dell'Ammaliatore, Potere Divino, Sintonia del Nucleo, ecc.): in italiano, con «rango».
- Sputo di Drago: tolta la voce «Produce Flame», il nome di prima del Remaster di Accensione (già nel menu), che non concedeva alcun incantesimo. Chi l'aveva già scelta trova la domanda di nuovo aperta.
- Geni (janni, ifrit…): ora con la maiuscola, anche in inglese.
- Scelte del giorno: erano già tradotte; la loro resa è ora in `dailyPickOptionLabel.ts`, letta anche dalla guardia.

**Test**: `src/utils/choiceMenusItalian.test.ts` (guardia su tutti i menu) e `src/utils/choiceMenuLabels.test.ts` (testi esatti: categoria, ordine, domande, nomi da slug). I nomi che restano uguali per scelta sono elencati in `SAME`.

**Non coperto dalla guardia**: ogni talento è provato da solo su una scheda di livello 20 vuota, quindi le voci che dipendono dall'inventario (arma designata, spada del Tengu), da altre scelte o dai prerequisiti posseduti non sono lette; non sono letti i menu scritti a mano nelle finestre di classe, che passano da `t()`. `SAME` vale per la sola parola: «Medium», «Leader» o «Magma» passerebbero anche in un menu nuovo dove andassero tradotte.

## File cambiati e comportamento

(oltre a quelli della #754)

- Menu delle scelte: `featChoiceParsing.ts` (`nameKind`), `namedOptionLabel.ts` e `spellQuestionIt.ts` (nuovi), `featPlanChoices.ts`, `featurePlanChoices.ts`, `choiceLabel.ts`, `battleFormTab.ts`, `translations.ts` (`getContentNameItBySlug`), `dailyPickOptionLabel.ts` (nuovo) e `SituationalEffectsPanel.tsx`.
- `src/i18n/it.ts`: «Maggiore da Prono» nel menu dell'effetto Copertura.
- `src/data/errataSystem.ts`: `fixKnownClassFeatureRules` (nuova).
- `src/data/classFeatures.ts`: `loadClassFeatures` la applica.
- `src/data/fixKnownTypos.test.ts`: ogni incantesimo citato da quella regola esiste.
- `src/components/desktop/situationalRowNames.test.ts`: `isEnglish`, la guardia sui titoli estesa.
- `rollAtomLabel.ts`: lo spazio mancante (C2).
- `docs/MAPPA-APP.md`: dove si correggono i nomi dentro le regole dei privilegi e dove nascono i testi dei menu delle scelte.
- `docs/lezioni/shell-comandi.md` e (dalla #754) `test-tipi-lint.md`: una lezione ciascuno.

## Comandi eseguiti

- `fixKnownTypos`: il test di Falling Stars rosso prima (1 su 9), poi 9/9.
- Guardia sui titoli, con una traduzione tolta apposta (poi ripristinata): su `self:effect:smite-master` rossa con «Smite Master»; su `curse-marked:cursed` **verde**, perché la riga ripiega sull'omonimo italiano «Maledetto».
- Guardia sui menu: rossa con 1843 voci, poi 177, poi 11, poi verde.
- Prima dell'unione della base: `tsc -b` pulito; 279 file di test collegati (5107 verdi, 1 saltato); `src/data/i18n` e `src/i18n` con la sola guardia delle condizioni rossa, per la #754 (corretta lì); isolati `gameDataModuleScan` e `i18n/index` 4/4; `npm run lint` 0 errori, 60 avvisi.
- Sullo stato unito finale: vedi il messaggio di consegna.

## Checklist

1. Test rosso prima del fix: **sì** (la guardia; i test dei testi esatti sono scritti dopo). 2. EN e IT: **sì**, l'inglese dei menu non cambia, salvo le maiuscole dei geni. 3. Nomi inglesi in italiano: **sì**, censiti e tradotti. 4. Slug e `_id`: **sì**, i valori salvati non cambiano, solo le etichette. 5. Livello: **n.a.** 6. Righe inerti: **n.a.** 7. Dati calcolati salvati: **n.a.** 8. Desktop e mobile: **no**, non provato a schermo. 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**. 11. Regola dal manuale: **sì** per Falling Stars, dalla description del privilegio e dal nome dell'incantesimo nei dati. 12. Advisor: **sì**. 13. test:guardie: **no**, vietato dal brief. 14. Test dell'area: **sì**. 15. Tutte le strade del dato: **sì**, vedi sotto. 16. Collisioni: **n.a.**

## Test visti rossi prima del fix

- `src/utils/choiceMenusItalian.test.ts` › nessuna voce o domanda resta in inglese.
- `src/data/i18n/condizioniMaiuscole.altri.test.ts`, rossa sulla punta della #754 (CI) e verde dopo la correzione.
- `src/data/fixKnownTypos.test.ts` › L'Onda Oscillante: ogni incantesimo nella regola sul tipo di danno esiste.
- `src/components/desktop/situationalRowNames.test.ts` › ogni riga ha un nome italiano (con la traduzione tolta apposta; sui dati veri era già verde).

Altri lettori controllati: le etichette delle opzioni del piano escono da `getFeatPlanChoices` e `getFeaturePlanChoices`, letti da piano di costruzione, finestra di scelta e lista dei talenti (`getFeatChoiceDisplayLabels`); le domande `slot.prompt` le mostrano `levelSections`, `PlanChoiceModal` e `LevelSidebar`, che ricevono il testo già tradotto; `localizeChoiceValue` lo usano anche `ItemRuleChoices` e `WeaponOptionsModal`. Regole dei privilegi di classe: `getClassFeatureRules` → `loadClassFeatures`, cioè il punto corretto. Titoli di interruttori fuori dal pannello (letti nel codice): posizioni dei Colpi, schede delle forme di battaglia e finestre di classe.

Advisor: consultato sui punti, sul censimento e prima della chiusura (ha fatto correggere «grado» in «rango», aggiungere i test dei testi esatti e completare le ricette).

Lezione nuova: docs/lezioni/shell-comandi.md — il ripristino di un file durante un'unione.
Lezione nuova: docs/lezioni/test-tipi-lint.md — dopo un `.ts` nuovo con testi italiani, lanciare anche `src/data/i18n` e `src/i18n`.

## Non verificato

- Nulla nel browser.
- La guardia sui titoli non vede: un nome mancante che ripiega su un omonimo italiano (sopra), e le righe che le schede di prova non costruiscono. Delle 282 chiavi `situational.situation.*` di `it.ts`, 150 non corrispondono a nessuna delle 477 righe; non ho controllato quali siano righe non costruite e quali chiavi usate altrove o non più usate.
- Suite completa, audit, build, `test:guardie`: non eseguiti.

## Da ricontrollare nel browser

Le ricette della #754 restano nel suo report. Per i menu, a 1440 e 375, scheda di livello 20 (Guerriero), IT ed EN. Le voci attese sono quelle uscite dai produttori, non provate a schermo.

| # | Fixture | Passi | Atteso IT | Atteso EN |
|---|---|---|---|---|
| 1 | talento «Armi non Convenzionali» | piano di costruzione, menu dell'arma | contiene `Ripetitore ad Aria (semplice)`; prime voci `Abbattiuomo (marziale)`, `Accetta Fungicida (marziale)`; nessuna con «(martial)» o «(simple)» | contiene `Air Repeater (simple)` |
| 2 | talento «Stirpe Adottata» | menu della stirpe | prime voci `Anadi`, `Androide`, `Animale Risvegliato` | `Anadi`, `Android`, … `Awakened Animal` |
| 3 | «Stendardo Arcano (Superiore)» nell'inventario | dettaglio dell'oggetto, menu della scelta | voce `Stendardo Arcano (Superiore)` | `Arcane standard greater` |
| 4 | talento «Potere Divino Minore» | domande dei due incantesimi | `Trucchetto divino`, `Incantesimo divino di 1° rango` | `Divine cantrip`, `1st-rank divine spell` |
| 5 | talento «Sintonia del Nucleo» (Automa) | seconda domanda | `Scegli un incantesimo arcano innato di 2° rango o inferiore` | `Choose 2nd-rank or lower arcane innate spell` |
| 6 | talento «Sputo di Drago» | menu del trucchetto | `Spruzzo Acido`, `Arco Elettrico`, `Accensione`, `Raggio di Gelo` (quattro voci) | `Acid Splash`, `Electric Arc`, `Ignition`, `Ray of Frost` |
| 8 | talento «Forma di Verme» | scheda della forma, menu del tipo di verme | contiene `Verme Purpureo` | contiene `Purple worm` |
| 7 | incantesimo «Forma di Melma» tra quelli della scheda | scheda della forma di battaglia, menu della forma | `Budino Nero`, `Cubo Gelatinoso`, `Melma Grigia`, `Gelatina Ocra` | `Black pudding`, `Gelatinous cube`, `Gray ooze`, `Ochre jelly` |

## Visto di passaggio

- Nei menu degli incantesimi (es. «Potere Divino Minore») le voci italiane restano nell'ordine dei nomi inglesi: non corretto.
- In inglese i valori che sono slug di oggetti escono senza parentesi né apostrofo («Arcane standard greater»): non corretto.
- Il fix di Falling Stars è applicato solo dove si caricano i privilegi: la guardia sull'inglese legge i dati grezzi e continua a vedere `falling-star`, che per questo ha ancora la sua voce in `rollAtomWordsItSlugs.ts`.

## CI rossa su 7d19368df (run 49087604112) e correzione

Un test: la fixture `O3S4-guerriero-pietra-L5`. Con gli elenchi di stirpi in ordine alfabetico italiano, la voce salvata «oread» di «Stirpe Adottata» non era più la prima, e si leggeva ancora come valore grezzo. Ora si legge «Oread» (nome del retaggio versatile); il valore salvato non cambia. Attesa aggiornata: voce cercata per valore, ed elenco in ordine alfabetico.

In locale: `qaFixtures.test.ts`, le due guardie dei menu e i 76 file di test dei moduli toccati, verdi; `tsc -b` ed eslint puliti.

## Decisioni

- Nomi nuovi nei menu (traduzioni non ufficiali): «Ibrido», «Luna», «Sole», «Tentacolo», «Squalo», «Elementale»; «Incantesimo della Benedizione Vigile». «Verme Purpureo» è il nome già usato dal talento e dalle creature (revisione, B1).
- Revisione, B2: nessun nome nuovo per «Produce Flame», la voce è tolta. Non è mappata su Accensione per chi l'aveva scelta (cambierebbe la scheda); l'alternativa è `renamedPicks`, come per Ghost Sound delle Kitsune.
- Demoni, daemon, diavoli, casate e clan restano come in inglese.
- Falling Stars corretto anche se nessuno legge la regola, come chiesto: il dato è giusto per un lettore futuro.
- «autditory» lasciato com'è.

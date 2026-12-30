# Prova 2: patch e testimoni

Base `875614c5c`. 40 voci, 40 patch, nessuna non reinseribile. Ogni prova usa una sola patch, poi l'albero torna identico alla base.

- **Test di allora**: `npx vitest run <file> --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.
- **Riproduzione** (non esisteva un test): `npx vitest run --config docs/certificazione/prova-2/testimoni/vitest.config.ts -t Bxxx`.
- **Browser**: `testimoni/css.mjs` apre la scheda vera, misura con i fogli di stile di oggi e poi con quelli della patch. Serve un dev server; il comando è in testa al file.

I test di allora sono indicati col nome senza `.test.ts(x)`: basta quel nome come `<file>`.

Il numero fra parentesi nella colonna verde è quello dei test passati senza patch. «Parte» dice quale pezzo di una riga con più difetti è stato rimesso.

## Banco (33)

| Bug | File toccati | Testimone | Rosso con patch | Verde senza | Note |
|---|---|---|---|---|---|
| B588 | `pf2eAnnotationParser.ts`, `equipment.it.json`, `equipment-combat.it.json`, `feats.it.json` | `italianArticles`, `pf2eAnnotationParser`, `scansioneArticoliIt` | Sì (9), «in un esplosione» | Sì (201) | `6e966bcea`, `428cc881d` · Accordo spento per i template con etichetta, più i tre testi del registro rimessi com'erano: Bomba di pepe, Pistola ululante e il talento del Cineticista con il salice (`PYRx4lCIQXyW8tz8`). Corretta dopo la revisione: prima era rimesso un testo solo |
| B182 | `recalcMovementSenses.ts` | `recalcMovementSenses` | Sì (1), 35 invece di 30 | Sì (33) | `74a5bb227` · I bonus generati da talenti, privilegi e oggetti contano due volte nella velocità |
| B014 | `InnateSpellsTab.tsx` | Riproduzione | Sì, manca il selettore delle azioni | Sì | `d429200ee` · Solo la riga innata, senza selettore. Corretta dopo la revisione e su decisione del coordinatore: registro e metodo congelato descrivono il sintomo sulla riga del repertorio, ma il codice di prima di quel commit mostra che lì funzionava. La scelta rende la voce più difficile: serve una Raffica di Forza innata |
| B287 | `archetypeAdditionalFeats.ts` | `dedicationRule`, `featOffers`, `FeatBrowserAdditionalFeats` | Sì (20) | Sì (72) | `21e5f2ff4` · Resta solo il Detective Palatino, com'era allora: mancano le offerte di tutti gli altri archetipi, compresi Vendicatore e Giustiziere. Corretta dopo la revisione: ridotta la tabella esportata, com'era allora, e non i suoi lettori |
| B023 | `conditionModifiers.ts`, `ActiveConditions.tsx` | `ActiveConditions`, `conditionModifiers`, `conditionRules.spec` | Sì (17) | Sì (157) | `cb2087e12` · Morente non somma Ferito, Ferito senza massimo. Il massimo di Morente resta |
| B197 | `DefensePanel.tsx` | `DefensePanelArmorItem` | Sì (1), riga assente | Sì (2) | `18d11ce83` · Tolto tutto il riquadro delle competenze nelle armature |
| B765 | `recalcAbilitiesSkills.ts` | `skillIncreaseOrder` | Sì (1), esperto invece di addestrato | Sì (32) | `81dbab303` · Tutti gli addestramenti valgono dal 1° livello |
| B525 | `speedLabel.ts` | `ritocchiQaTesti` | Sì (2), «9 m, volare 9 m» | Sì (15) | `2780e86c3` · Parte: testata e Profilo. Vale anche per nuoto, scalata e scavo. La stringa su Ali d'Ombra non è toccata |
| B277 | `archetypeDedication.ts` | `FeatBrowserDedicationFollowUp`, `dedicationRule` | Sì (5) | Sì (74) | `62eba31b5` · Parte: la Dedizione concessa da un talento (Multitalented) non conta come presa. Escluse quelle concesse dal racket |
| B086 | `it.ts` | `choiceLabel` | Sì (1), «Initiative Perception» | Sì (17) | `ed4032527` · Parte: solo questo selettore, non «Webbing». L'etichetta inglese è scritta nel dizionario, perché togliere la chiave farebbe scattare il ripiego di oggi |
| B491 | `characterRecalculator.ts` | `grantedItems` | Sì (21) | Sì (26) | `90ff1914c` · Nessun oggetto concesso entra nell'inventario |
| B271 | `characterAtLevel.ts` | `characterAtLevel`, `featOffers` | Sì (5) | Sì (25) | `cc54e3155` · Parte: il talento dello slot aperto conta nei propri prerequisiti |
| B100 | tre file di `i18n/deities/` | Riproduzione | Sì, «clima» e «tempo atmosferico» per weather | Sì | `ed4032527` · **Ricostruita**: traduzioni e uniformazione sono nate nello stesso commit, quindi le 53 rese di allora non si leggono più. Tre termini del registro (weather, fate, tan) tornano divergenti su Gozreh, Pharasma e Cayden Cailean, con parole scelte da me |
| B251 | `SpellsPanel.tsx`, `SpellBrowserModal.tsx` | Riproduzione | Sì, 2d6 invece di 4d6 | Sì | `78dec3a4b` · Parte: il danno nel dettaglio di un trucchetto non cresce col livello. Riga e tiro restano giusti |
| B275 | `prereqValidator.ts` | `scoutTerrainLore`, `prereqValidator` | Sì (2) | Sì (92) | `b3df6c38d` · La Sapienza di un terreno non soddisfa più il requisito |
| B291 | `FeatsPanel.tsx` | Riproduzione | Sì, «skill», «class» | Sì | `004e9818d` · Parte: categoria del talento in inglese in «Sfoglia talenti» della scheda (filtri, righe, dettaglio), solo desktop |
| B065 | `recalcModifiers.ts` | `strikeAttackSelector` | Sì (1) | Sì (6) | `76a1dd6d8` · Il bonus ai Colpi finisce in quello di tutti gli attacchi |
| B126 | `MobileCharacterSheet.tsx`, `MobileSheetControls.tsx` | Riproduzione | Sì, «Taglia» assente dal Profilo | Sì | `944d4416a` · Via la taglia dalla testata classica e dal Profilo. Resta la tendina quando c'è una taglia da scegliere, che non è il difetto |
| B038 | `conditionModifiers.ts` | `conditionModifiers`, `conditionRules.spec`, `grantedConditions` | Sì (12) | Sì (156) | `993be5f24` · Prono sparisce con Privo di sensi |
| B316 | `conditionModifiers.ts` | `conditionModifiers`, `conditionRules.spec` | Sì (4) | Sì (132) | `3f60704af` · La cura non sveglia |
| B317 | `conditionModifiers.ts` | `conditionModifiers`, `conditionRules.spec` | Sì (4) | Sì (132) | `3f60704af` · Il danno non sveglia |
| B252 | `featurePlanChoices.ts` | `featPlanChoices.f2` | Sì (1) | Sì (5) | `cddc953d5` · Parte: Sapere Profondo senza la spiegazione del grado. Corretta dopo la revisione: la carta torna alla descrizione generica del talento, come allora, invece di restare vuota |
| B340 | `it.ts` | Riproduzione | Sì, «Lv. 3» | Sì | `8926c4511` · «Lv.» in tutte le voci che leggono `ui.levelAbbr`. Le stringhe scritte a mano nei componenti non ci sono più |
| B262 | `DetailModal.tsx`, `LevelSidebar.tsx`, `FeatsPanel.tsx` | Riproduzione | Sì, elenco puntato sparito | Sì | `cddc953d5` · Parte: descrizioni appiattite in tre punti. Quel commit ne aveva corretti altri, fra cui FeatBrowser, PlanChoiceModal, PlanChoiceSummary e SpellsPanel, che qui restano giusti |
| B066 | `conditionModifiers.ts` | `conditionModifiers`, `grantedConditionRules`, `grantedConditions` | Sì (10) | Sì (120) | `f2565590f` · Le condizioni concesse non danno penalità, ma restano mostrate (quello è B046) |
| B695 | `SpellSlotIcons.tsx` | `SpellSlotIcons` | Sì (3) | Sì (5) | `8ceed44a6` · Parte: niente «2/3» e suggerimenti in inglese. La dimensione delle icone non è toccata. Allora il suggerimento inglese c'era solo nella riga degli incantesimi spontanei: un rosso nato solo da quel testo nelle righe di preparati o dedizioni non è storico |
| B046 | `ActiveConditions.tsx` | `ActiveConditions`, `grantedConditions` | Sì (4) | Sì (49) | `993be5f24` · Le condizioni concesse agiscono ma non si vedono |
| B009 | `situationalToggles.ts` | `situationalToggles`, `grantedConditions` | Sì (1) | Sì (34) | `7451da82b` · Spegnere la spunta toglie la condizione senza lasciare Prono |
| B322 | `pf2e-math.ts` | `pf2e-math` | Sì (3), `(max(3,2))d6` | Sì (20) | `15c60c807` · `max` risolto solo fra numeri interi semplici |
| B714 | `WeaponsPanel.tsx` | `WeaponsPanelLabels` | Sì (1) | Sì (6) | `1632614f9` · T/E/M/L fisse, senza il rango nel suggerimento |
| B249 | `spellHeightening.ts` | `spellDamageHeightenE15`, `spellDamagePersistent` | Sì (4) | Sì (16) | `78dec3a4b` · Parte: Polvere Antica potenziata perde il modificatore |
| B230 | `prereqValidator.ts` | `prereqValidator`, `prereqValidatorArchetypeText`, `FeatBrowserUnmetPrereq` | Sì (11) | Sì (117) | `78dec3a4b` · Un prerequisito non riconosciuto torna a bloccare, con «Unknown prerequisite» anche per i nomi di talento |
| B259 | `pf2eAnnotationParser.ts` | `pf2eAnnotationParser`, `pf2eAnnotationParser.qaN255` | Sì (4), «tiro salvezza base tiro salvezza base» | Sì (152) | `78dec3a4b` · Parte: il doppione di «base». Tocca circa 17 testi italiani (soprattutto oggetti). Scartata la CD `@self.level`: compare in dodici testi, quasi tutti di classi e archetipi fuori dalla portata dei PG pilota |

## Browser (7)

| Bug | File toccati | Oggi | Con la patch | Note |
|---|---|---|---|---|
| B359 | `mobile-character-sheet.css` | 0 testi sovrapposti | 6 sovrapposti, riga tagliata | `1a5163461` · 375 px. Si vede solo su un incantatore con una dedizione da incantatore (misurato su un Mago con dedizione da Bardo): Ladro e Bardo pilota non hanno questa riga |
| B163 | `mobile-character-sheet.css` | 0 testi sovrapposti | 20 sovrapposti, 2 righe tagliate | `32a8c769f` · 375 px. La stessa riga serve anche il fuoco, quindi il Bardo la mostra |
| B368 | `mobile-character-sheet.css` | 5 righe intere in lista | 2 righe | `11d83205d` · 375 px, un talento aperto nel dettaglio |
| B685 | `mobile-character-sheet.css` | «+ Aggiungi incantesimo» largo 214 px | largo 329 px | `e5538c23a` · 375 px. Parte: i pulsanti fuori dalla riga azioni tornano ad allargarsi. Oggi si vede solo nella riga del secondo incantesimo di un Mago con Slot Diviso. Corretta dopo la revisione: il pallino dei Punti Eroe, rimesso prima, era già stato corretto da un commit precedente (`de2d5d2d3`) |
| B351 | `desktop.css` | 0 testi sotto 11 px, 3 pulsanti sotto 24 px | 186 testi, 6 pulsanti | `062762fe1` · 768 px |
| B268 | `mobile-character-sheet.css` | 4 righe intere in lista | 2 righe | `cddc953d5` · 375 px. Parte: selettore dei talenti con i filtri aperti |
| B295 | `mobile-character-sheet.css`, `desktop.css` | 0 linguette fuori | 2 fuori, da scorrere | `2d7ed65bd` · 375 px. Parte: linguette delle modali di classe (Ladro) |

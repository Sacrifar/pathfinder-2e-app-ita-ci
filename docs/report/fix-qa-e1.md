# Fix dei 3 rilievi del QA E1 (compito del coordinatore, 2026-11-26)

Branch `claude/fix-qa-e1` da `origin/lavoro/migliorie-6`, PR in bozza verso lo stesso ramo. Rilievi in `docs/report/qa-e1.md`; c'erano già prima di #315.

## A. L'Animale Risvegliato non offriva le sue 4 eredità
**Causa:** è l'unica stirpe con uno spazio nel nome; eredità e tratti usano lo slug «awakened-animal», il confronto usava il nome in minuscolo. Ora tutti i confronti passano da `foundrySlug` (`src/utils/foundrySlug.ts`, la normalizzazione di `browseData.ts` estesa agli apostrofi; `browseData.ts` usa quella).

Lo stesso confronto era in altri punti, tutti corretti:
| Punto | Che cosa non andava |
|---|---|
| `data/index.ts` `getHeritagesForAncestry` | le 4 eredità non offerte |
| `FeatBrowser.tsx` | i talenti di stirpe dell'Animale Risvegliato (tratto in 25 voci dei dati) **non comparivano** |
| `ancestryBackgroundEffects.ts` `isAncestryFeatInvalid` | un suo talento restava «valido» dopo il cambio di stirpe |
| `customPackLoaded.ts` | pacchetto personalizzato: eredità e talento scritti col nome della stirpe non agganciati |
| `data/index.ts` (eredità personalizzate) | stessa normalizzazione |

Non toccati: `prereqValidator.ts` confronta solo un elenco di stirpi di una parola; `featGrantedActions.ts`, `featChoiceOptions.ts`, `activeRules.ts` e l'indice delle capacità di stirpe normalizzavano già.

## B. Chiavi «PF2E.…» nelle scelte
**Causa:** i riquadri delle scelte di retaggio e background del piano toglievano solo «PF2E.Skill.»; la finestra delle scelte aveva un suo traduttore parziale.

**Ora c'è un solo traduttore**, `foundryChoiceLabel` (`featChoiceLabels.ts`), usato dal piano e dalla finestra (`CharacterChoiceModal.tsx`, opzioni e domande):
- famiglie risolte con i nomi che l'app ha già: tratti e tipi di danno, abilità, draghi, armi e Colpi delle forme, sensi, terreni, Conoscenze, materiali, costellazioni dello zodiaco, armature dei Cavalieri Infernali;
- le altre chiavi viste a schermo in italiano hanno una voce in `foundryOptionLabelTranslationsIt`;
- una chiave sconosciuta mostra le parole dell'ultima parte, mai la chiave. «Yes Label / No Label» → «Sì / No» («Yes / No» in inglese).

Le scelte dei talenti passano dallo stesso `localizeFoundryOptionLabel`: non mostravano chiavi grezze, ma parole inglesi in italiano (per esempio «Blue», «Rubble», «No Label»).

**Censimento finale** (riquadri reali di retaggi, background e talenti, opzioni nate da una chiave): in italiano restano uguali all'inglese solo nomi propri (casate di Brevic e del Cheliax, clan nanici, draghi «Magma» e «Requiem») e parole identiche nelle due lingue («No», «Magenta», «Cat Sith», «Gremlin», «Agathion», «Azata»).

**Guardia** (in `test:guardie`): `src/utils/foundryChoiceLabelGuard.test.ts`. Controlla in IT e in EN ogni etichetta e domanda delle scelte di talenti, retaggi, background, privilegi di classe e capacità di stirpe, più i riquadri reali di retaggi, background e talenti.

### Nomi italiani usati
Presi dai testi dell'app che elencano le stesse opzioni: specializzazioni di Artigianato Specialistico, emblemi di Hold Mark, Armamenti della Strega, opzioni di Creature of Myth, influenze fatate, misericordie, terreni di Predatore del Terreno, Made for Combat, Sensi Potenziati, Pelle Resistente, Telepatia al Tocco.

**Rese nuove nostre, approvate dall'utente il 2026-11-26** (riferito dal coordinatore; segnate in `docs/GLOSSARIO-IT.md`):
| Inglese | Italiano |
|---|---|
| Vorpal (drago) | Vorpal, invariato (correzione dell'utente: non «Vorpale»; è il nome che l'app aveva già in `dragonDisciple.ts`) |
| Season of Ghosts: Family / Foundling / No Adjustment | Famiglia / Trovatello / Nessuna modifica |
| … Typical / Bickering / Close Knit (la famiglia) | Nella norma / Litigiosa / Molto unita |
| … Bitter / Mysterious / Outgoing (il trovatello) | Rancoroso / Misterioso / Estroverso |
| colori di Luminescenza Cristallina | Blu, Ciano, Verde, Indaco, Magenta, Arancione, Rosso, Viola, Bianco, Giallo |
| Dracomancer; Kobold Breath | Dracomante; Soffio del Coboldo |
| agathion, azata | Agathion, Azata (invariati) |
| Grant New / Existing Item | Concedine una nuova / Oggetto che hai già |
| domande delle scelte di retaggi e background | in `translations.ts`, per esempio «Casata», «Origine», «Specializzazione» |

I nomi di clan nanici e di casate restano propri.

## C. «Haunt» nella scheda del mostro
La scheda del mostro usa `monsterDefenseTextIt` (`monsterTextIt.ts`). Ora:
- «haunt 5» → «infestazione 5», «haunts» → «infestazioni», anche nelle eccezioni tra parentesi;
- «[tipi] damage from [origini]» passa dalla stessa funzione della scheda del giocatore (`localizeDefenseType`): «danni da vuoto e spirituali da infestazione / spirito / non morto 5», con l'iniziale minuscola come le altre voci;
- una frase «damage from» con una parola senza resa resta intera in inglese (regola della funzione: niente frasi a metà).

## D. Righe del pannello situazionale per le scelte dei retaggi (aggiunta del coordinatore)
**Che cosa succedeva:** con «Animale Nuotatore» non ancora scelto, il pannello mostrava tre righe da spuntare («solo se: Acquatico», «solo se: Water Dwelling»), contro la regola del pannello.
**Causa:** una scelta di retaggio non fatta non registrava la sua opzione, quindi «swimming-animal:aquatic» sembrava una condizione da confermare al tavolo. Anche a scelta fatta, la condizione restava scritta accanto alle condizioni del tiro (Gnomo Kijimuna).
**Correzione:**
- `activeRules.ts` (`heritageChoiceRollOptions`): le opzioni delle scelte del retaggio partono come «non scelte», poi si applicano le scelte salvate;
- `situationalEffects.ts`: quelle opzioni non compaiono mai nelle condizioni di una riga.

**Background: non toccati.** La stessa modifica sui background non toglieva nessuna riga (non ne lasciavano) e avrebbe cambiato la valutazione di 21 background senza un test: l'ho limitata ai retaggi.

**Retaggi controllati:** i 6 con una scelta a opzione (Animale Nuotatore, Gnomo Kijimuna, Centauro Oratore Nascente, Umano Custode, Bambola Tsukumogami, Scheletro Mostruoso), senza scelta e con ognuna delle scelte. Avevano righe di troppo solo i primi due. Ora resta una sola riga, tra i modificatori opzionali per un tiro: con Kijimuna «scalata», «successo → un grado migliore – Atletica (Gnomo Kijimuna; solo se: Azione: Scalare)». Le Velocità si applicano da sole.

**Schede salvate:** il ricalcolo non legge più la vecchia riga spuntata a mano (una conferma vale solo per una regola ancora «da confermare»); la converte la migrazione, sezione E.

## E. Revisione di #317 (0 alte, 0 medie, 2 basse) e guardia sull'inglese
**B1. Schede salvate.** Chi aveva spuntato a mano la riga del nuoto (Gnomo Kijimuna, Animale Nuotatore) la perdeva senza avviso. Ora `migrateCharacter` (`utils/heritageChoiceMigration.ts`): se la scelta del retaggio manca ed è spuntata la riga di una sua regola `BaseSpeed`, scrive la scelta che quella regola richiede («nuoto» per Kijimuna; «acquatico» o «legato all'acqua» per Nuotatore) e toglie le spunte usate, che altrimenti deciderebbero di nuovo la scelta. Con righe di due scelte diverse vince quella con più righe (a parità la prima offerta). Una scelta già fatta non cambia. Senza i dati di gioco caricati non legge nulla: la scheda viene migrata quando si apre.
- **La chiave è quella delle schede vere:** il test la confronta con `manualRuleKey` sulla regola presa dal motore (`getActiveRules`). Prova una tantum: togliendo per un momento la riga di oggi in `buildSheetFacts` (il comportamento di prima), una scheda con quelle chiavi e senza scelta aveva nuoto 15 ft (Kijimuna), nuoto 30 ft («acquatico»), terra e nuoto 20 ft («legato all'acqua»); riga poi rimessa.
- Per non allargare un ciclo di import (`importCycles` era rosso), la lettura del retaggio arriva da `types/character.ts`, e `manualRuleKey` e `defaultChoiceFlag` stanno in due moduli senza dipendenze (`manualRuleKey.ts`, `choiceFlag.ts`), riesportati da dove stavano.

**B2. Ranged Combatant.** La domanda chiede un tipo di danno: ora, con una domanda `…DamageType`, un tratto che è anche un tipo di danno si legge col nome del danno («Spirituale»). Le altre domande tengono il nome del tratto. Vale per scelte dei talenti, retaggi, background e finestra delle scelte. Nei dati, tra le scelte con un tipo di danno, «PF2E.TraitSpirit» compare solo lì.

**Guardia sull'inglese.** `foundryChoiceLabelGuard.test.ts`, nei riquadri veri di retaggi, background e talenti: in italiano un'opzione nata da una chiave non può essere uguale all'inglese, salvo l'elenco `SAME_IN_BOTH` (draghi Magma, Requiem, Vorpal; casate di Brevic e del Cheliax; clan nanici; «No», «Magenta», «Cat Sith», «Gremlin», «Agathion», «Azata»). Un nome dell'elenco che nessun riquadro mostra più fa fallire il test. **Non sono emerse etichette inglesi da tradurre.** Provato che segnala: tolto «Magma» dall'elenco, il test lo riporta. Restano fuori i privilegi di classe con schermate proprie (vedi «Cose viste»).


**Stesso caso nei talenti, NON corretto** (fuori dal compito): dei 60 talenti con una scelta a opzione, provati al 20º livello con la scelta non fatta, 9 lasciano righe di questo tipo: Animal Senses, Natural Senses, Greater Animal Senses, Eyes of Night (Midnight Illusionist), Aqueous Dragonblood, Summiting Dragonblood, Hold Mark, Arcane Locomotion e Bloodline Mutation. Vanno guardati uno a uno: non ho controllato che l'app offra la scelta per tutti.

## Test visti rossi prima del fix
- E, B1: `src/utils/heritageChoiceMigration.test.ts`, i tre casi con la spunta da convertire (gli altri due descrivono ciò che non deve cambiare).
- E, B2: «Ranged Combatant (Evocatore)…» e «una domanda sul tipo di danno usa il nome del danno…».
- D: `src/components/desktop/SituationalHeritageChoices.test.tsx`: «nessuna riga nomina le opzioni del retaggio», «Animale Nuotatore: senza scelta il pannello non ha righe di Velocità né testo inglese», «Gnomo Kijimuna: scelta la scalata…». Non visti rossi i due casi aggiunti dopo (vecchia spunta salvata; testo italiano del pannello).
- A: i 5 casi di `src/components/desktop/AwakenedAnimalAncestry.test.tsx`.
- B: `foundryChoiceLabelGuard.test.ts` con la vecchia riga di `featurePlanChoices.ts` rimessa per prova: rossi «i riquadri delle scelte di retaggio e background del piano non mostrano chiavi» e i 5 casi per eredità (Cuore Elementale, Nato dalla Vegetazione, Bambola Tsukumogami, Umano Custode, Animale Nuotatore).
- C: `monsterTextIt.test.ts` › ««haunt» e i danni «from haunts» sono infestazioni».
- `foundryChoiceLabelGuard.test.ts` › «PF2E.TraitAngel» e «PF2E.TraitArchon» (rilievo dell'advisor).
- Non visti rossi: nella guardia, il controllo sulle etichette dei dati, quello sui riquadri dei talenti e i casi della funzione nuova (nati con lei); in C, il caso «resta in inglese».

## Comandi eseguiti
- Dopo la sezione E, sul codice finale: 317 file di test dell'area (a blocchi), tutti verdi, 6847 test e 11 saltati; `test:guardie` verde (49, 9 e 1 file). Nessuna nuova prova nel browser.
- Dopo la sezione D, sul codice finale: 206 file di test di pannello e regole (a tre blocchi, per il limite della riga di comando), tutti verdi, 5319 test e 11 saltati; il file nuovo (7 test); `test:guardie` verde (49, 9 e 1 file). La prova nell'app è di prima di limitare la modifica ai retaggi.
- Nell'app, dopo la sezione D (1440×900): con «Animale Nuotatore», prima e dopo la scelta, nessun pannello situazionale e nessun «solo se» o «Water Dwelling»; scelta «Legato all'acqua», Velocità 20 e 20 ft.
- Test di tutta l'area toccata (105 file che citano le funzioni cambiate): 105 verdi, 3090 test, 11 saltati.
- `npm run test:guardie` sul codice finale, col file nuovo in elenco: esito verde (49 file e 3419 test, 11 saltati; poi 9 e 78; poi 1 e 2). Il test di tutta l'area è di prima delle ultime due correzioni (tratti con voce propria, apostrofo).
- Nell'app (server `dev`, 1440×900, personaggio di prova poi cancellato): per l'Animale Risvegliato la finestra mostra «Della stirpe» con le 4 eredità; in «Animale Nuotatore» le opzioni sono «Acquatico» e «Legato all'acqua»; scelta la seconda, Velocità di terra e di nuoto 6 m; nessun errore in console.

## Checklist
1. **Test rosso prima del fix**: sì per i tre punti (sopra).
2. **Stringhe in entrambe le lingue**: sì (traduttore provato in IT e EN; materiali con le chiavi esistenti).
3. **Nomi inglesi nell'interfaccia italiana**: sì per le scelte provate; resta quanto in «Cose viste».
4. **Slug e `_id`**: sì: stirpe per id e per nome.
5. **Livello**: n.a.
6. **Righe inerti nel pannello situazionale**: sì per i retaggi (sezione D: tolte; l'unica rimasta è un tiro che si attiva davvero); per i talenti no, elencati.
7. **Dati calcolati non salvati**: sì.
8. **Desktop e mobile**: sì, le funzioni sono comuni; mobile non provato.
9. **Doppia applicazione**: n.a.
10. **Il report dice quello che fa il codice**: sì.
11. **Regola dal manuale**: n.a. (nessuna regola cambiata); le qualità di Season of Ghosts lette nella regola e nella `description` del background.
12. **Advisor**: sì, a lavoro finito: ha trovato che le quattro voci «Rinascita Celestiale» non venivano mai lette (il ramo dei tratti rispondeva prima della tabella: corretto, test visto rosso), e ha chiesto di rifare il censimento dopo la tabella, di rieseguire le guardie col file nuovo in elenco, di controllare «PF2E.TraitSpirit» (compare solo in un talento, non in retaggi o background), i lettori di `heritageChoices` e l'apostrofo.
13. **Estensione ad altri oggetti**: sì: il confronto per slug vale per tutte le stirpi (un test controlla che nessuna eredità resti orfana).
14. **Test di tutta l'area**: sì (105 file).
15. **Tutte le strade dello stesso dato**: sì: piano, finestra delle scelte (opzioni, domanda, riepilogo), scelte dei talenti; scheda del mostro.
16. **Collisioni e doppioni**: sì: nessuna chiave doppia in `foundryOptionLabelTranslationsIt` (tsc e guardie).

test:guardie: esito verde.

## Cose viste e non toccate
- Righe di scelta non fatta nel pannello situazionale per i **talenti**: vedi la sezione D.
- Con «Verdant Weapon» l'elenco ha armi senza nome italiano (non sono chiavi PF2E).
- I privilegi di classe con chiavi PF2E (istinto animale, stirpi, portali del Cineticista) hanno schermate proprie con i loro nomi: la guardia controlla che il traduttore non renda mai una chiave, ma lì in italiano il ripiego sarebbe in parole inglesi.
- Le scelte degli oggetti (`ItemRuleChoices`, opzioni delle armi) non erano nel compito e non sono coperte.

## Da ricontrollare nel browser
- Una vecchia scheda di Gnomo Kijimuna con la riga del nuoto spuntata e senza scelta: aprendola, la scelta risulta «nuoto», la Velocità di nuoto è 4,5 m e il pannello non ha righe da spuntare.
- Evocatore con «Ranged Combatant»: nella scelta del tipo di danno si legge «Spirituale».
- Animale Risvegliato: le 4 eredità (1440 e 375) e il browser dei talenti di stirpe; le Velocità di Rampicante, Volante e Corridore.
- Nano Cuore Elementale: scelta con «Acido, Freddo, Elettricità, Fuoco», anche in inglese, e la voce scelta sul piano.
- Umano Custode, Bambola Tsukumogami, Sangue di Drago, Gnomo Kijimuna; un background Season of Ghosts (due scelte in fila).
- GM: un mostro con resistenze «haunt 5, damage from haunts 5» scritte a mano.

## Non verificato
- Suite completa, build, CI (le fa il coordinatore).
- Nel browser: mobile, lato GM, le scelte diverse da Animale Nuotatore.
- L'audit degli effetti completo (`audit:effects`) dopo la sezione D: in locale solo le parti incluse in `test:guardie`.

## Lezione nuova
- `docs/lezioni/test-tipi-lint.md`: «Awakened Animal» è l'unica stirpe con uno spazio nel nome.

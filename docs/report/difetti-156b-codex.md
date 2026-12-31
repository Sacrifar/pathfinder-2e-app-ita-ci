# Secondo giro su 156 PG

## Esito

Ramo `claude/codex-difetti-156b`, base `c3f7744e623ca50c08eca77d32b7adc5b7d24a6e`. Nessun commit. Sorgente dei casi ridotti `rossi-156b-difetti-app.md`.

Corretti B2010–B2019. M08 confermato e lasciato alla sola diagnosi. La voce indicata come Energia Fisica non è identificabile separatamente dai due rilievi sullo Stregone.

`check:delegato` verde. Le guardie hanno rilevato due file rossi. Dopo le correzioni entrambi sono verdi nella riprova mirata. Rimane il difetto noto di stampa delle eccezioni della Resistenza Spettrale, fuori dai casi richiesti.

## Matrice preparata prima delle prove

| Bug | Caso | Combinazioni e risultato atteso |
|---|---|---|
| B2010 | M02 e concessioni analoghe | Manuale 20 prima e dopo la fonte, slug e ID, apertura, 1 → 20 → 1, cambio fonte. Una sola copia efficace e piano conservato. Controllo manuale di pari livello. |
| B2011 | S18 Aquatic Adaptation e altre origini dello stesso percorso | Prima creazione, vecchio JSON senza posto, riapertura, discesa e risalita. Stessi dati e beneficio. |
| B2012 | M12 Conceal Spell e Cunning Trickster Mask | Extra prima e dopo il posto ordinario, rimozione della copia e poi del genitore. Posto e concessione superstiti. |
| B2013 | M02 risorse | EN e IT, oggetto e famiglio, uso già speso, cambio tesi e livelli. Nome e testo d'accordo con l'azione a parità di contatore. |
| B2014 | B02 Animalistic Brutality | Cinque scelte, 7 → 8, slug e ID, vecchia scheda, seconda scelta, doppio attacco, tratto nativo, altra arma, fine e nuova Ira. Scheda, tiro, stampa e piano. |
| B2015 | B06, B19, B25, S17 | Nome e contenuto nei contesti italiani, confronto inglese. |
| B2016 | S11, S04/15, S05 | Cecità alla Luce, Spingere e Grande. Controllare anche la vista secondaria. |
| B2017 | B05/07/13 | Cono ed emanazione in metri, unità inglesi in EN. |
| B2018 | Seguiti del Barbaro e dello Stregone | non-weapon, Elemental Fury, Energia Fisica. |
| B2019 | Risorse Mago e Stregone | Sette voci, nomi e descrizioni, cambio lingua e valori precedenti. |
| M08 | Solo diagnosi se possibile | Ripresa di Counterspell preparato, ordine e figli. |

## File e comportamento

### Concessioni e posti

- **B2010.** I tre lettori indipendenti in `wizardThesisTools`, `oracleMysteryFeat` e `druidGaps` usano ora `hasFeatAtGrantLevel` in `featIdMatch`. La vista precede la deduplica ed esclude il tag della fonte. Le due eccezioni a `featLevelReaders` per letture senza livello sono rimosse. `ensureGrantedFeats`, `hasCoveringGrantedFeat`, le origini e `grantOwnership` già confrontavano le soglie. Il Chierico guarda la fonte della concessione. Il Guerriero di Leggenda controlla le copie in gioco oggi.
- **B2011.** PC2 p. 25, Aquatic Adaptation, «You gain the … Breath Control … general feat as a bonus feat.» Il Lucertoloide nasce con `slotType: 'bonus'`, come dopo `migrateCharacter`. In `featChoiceMigration` è la sola concessione da privilegio di stirpe di questo tipo. Wetlander aggiunge la velocità di Nuotare.
- **B2012.** La prima scelta extra finiva nel posto ordinario vuoto. La seconda riceveva quindi il segno Custom prima della rimozione. In `featSlotRows` il posto ordinario resta libero. `featSelection` e `customSlotRemoval` consultano la stessa sequenza. Per righe vecchie senza contrassegno resta il criterio posizionale. Nessuna riscrittura retroattiva di contrassegni ambigui. Cunning Trickster Mask, Pathfinder #174, «If you don't have the … Conceal Spell … feat, you gain it as a bonus feat». Il .txt dell'avventura non è stato trovato. Invariata la regola di concessione.

| Fonte e riferimento | Estratto Foundry | Caso in futureClassGrants.test.ts |
|---|---|---|
| Improved Familiar Attunement, PC p. 195 nel .txt | You gain the … Familiar … wizard feat. | familiar |
| Mystery, PC2 p. 135 | You gain this 1st-level oracle feat. | whispers-of-weakness |
| Battle | Oracle Feat … Oracular Warning | oracular-warning |
| Bones | Oracle Feat … Nudge the Scales | nudge-the-scales |
| Flames | Oracle Feat … Foretell Harm | foretell-harm |
| Time | Oracle Feat … Trance of Celerity | trance-of-celerity |
| Shield Block, PC p. 126 | You gain the … Shield Block … general feat | shield-block |
| Voice of Nature, PC p. 126 | You gain your choice of the … Animal Empathy | animal-empathy |
| Voice of Nature | or … Plant Empathy … druid feat | plant-empathy |
| Order Explorer, PC p. 129 | You gain a 1st-level feat that lists that order as a prerequisite | storm-born |

### Legame e risorse

**B2013 e B2019.** «You also gain the Drain Familiar free action instead of … Drain Bonded Item» (Improved Familiar Attunement). In `classResources` cambia il nome generato, con la stessa chiave, lo stesso massimo e gli usi già spesi. `wizardBond` aggiorna anche la descrizione di Linked Focus. `WizardModal` segue il nome della riga. `ResourcesPanel` traduce solo le chiavi automatiche, anche quelle di `sorcererEvolutions`. I titoli al passaggio del mouse mostrano solo la lingua scelta. Le descrizioni dei dati salvati mantengono il formato bilingue. Nessun contatore in più.

| Talento | Nome dai dati italiani | Estratto Foundry |
|---|---|---|
| Linked Focus | Focalizzazione Connessa | you also regain 1 Focus Point |
| Infinite Possibilities | Infinite Possibilità | Once during your daily preparations |
| Scroll Adept | Cultore delle Pergamene | you can create two temporary scrolls |
| Occult Evolution | Evoluzione Occulta | spend 1 minute to choose one mental occult spell |
| Bloodline Conduit | Condotto della Linea di Sangue | once per minute |
| Greater Vital Evolution | Evoluzione Vitale Superiore | Twice per day |
| Greater Physical Evolution | Evoluzione Fisica Superiore | You can use the extra spell slot from … Primal Evolution |

PC, talenti del Mago, e PC2 pp. 153–157. Per l'ultimo talento PC2 p. 155 menziona anche Evoluzione Arcana. [Archives of Nethys](https://2e.aonprd.com/Feats.aspx?ID=6112) ha un «or» residuo ma nomina solo Evoluzione Primeva, come Foundry. Invariati i criteri su slot e usi.

Anche `BondConservationNotice` in `WizardThesisPanels` usa `wizardDrainName`. Il caso si vede solo **dopo** aver speso l'uso. PC pp. 202–205 per i talenti del Mago, inclusi Bond Conservation («before the end of your next turn») e Superior Bond («one additional time per day»). Nel .txt PC il paragrafo della tesi precede il piè di pagina 195. La pagina indicata nel rilievo era 198. Il contenuto sulla sostituzione coincide.

### B2014 · Brutalità Ferina

PC2 p. 80, un'azione. «Your unarmed attack from bestial rage gains one of the following traits until you stop raging» e «You can't use this ability again until the next time you … Rage». La scelta è facoltativa. Il selettore condiviso fra scheda e modale si blocca fino a fine Furia. La proprietà vive in `activeRage`, anche per le vecchie schede con la sola condizione, senza restituire PF o avviare un nuovo timer. Il piano conserva il talento e non fissa una scelta permanente.

`getAnimalInstinctStrikes` aggiunge il tratto ai Colpi dell'istinto. La riga dell'attacco e la stampa leggono gli stessi tratti. Recupero e Impeto riusano le spunte del tiro. Parata, Demolitrice e Spazzare seguono le normali armi con quei tratti. Nessun bonus incondizionato, niente voci nel pannello situazionale. L'effetto Foundry non viene riapplicato da `strikePropertyRules`. La scelta di un tratto già nativo non lo duplica.

### B2015–B2018 · Testi e misure

| Caso e fonte | Estratto o voce Foundry | Resa adottata e riferimento |
|---|---|---|
| B06, PC2 p. 82 | Terrifying Howl | Ululato Terrificante, catalogo dei talenti |
| B02, PC2 p. 80 | Animalistic Brutality | Brutalità Ferina anche nel richiamo interno, catalogo dei talenti |
| B19, Thrown Voice, Cheliax | Songbird Strix | Strix Uccello Canoro, `translations.ts` |
| B19, Child of the Puddles, World Guide | known as the Puddles | le Pozzanghere, glossario |
| B25, Reclaimed, Knights of Lastwall | A unit of Crimson Reclaimers | Recuperatori Cremisi, `translations.ts` |
| S17, Secular Medic, World Guide | Laws of Mortality | Leggi della Mortalità, `deities.ts` e catalogo dei talenti |
| S11, Fear the Sun, Divine Mysteries | Light Blindness | Cecità alla Luce, altro riferimento nello stesso catalogo degli incantesimi |
| S04 e S15, Element Embodied, Impossible Magic | Push 10 feet | Spingere 3 m, glossario |
| S05, Boar Form e Tiger Form | transforms into a Large animal | Grande, stessa traduzione di `situational.size.large` |
| Dragon's Rage Breath, PC2 p. 79 | 30-foot cone | cono di 9 m |
| Elemental Explosion, Rage of Elements p. 54 | 15-foot emanation | emanazione di 4,5 m |
| Spirit's Wrath, PC2 p. 83 | within 120 feet | 36 m |
| B10/21, Fury Instinct, PC2 p. 75 | You resist physical weapon damage | Eccezione nella scheda, nel modale e nella stampa |
| S11, Bloodline Elemental, PC2 p. 151 | Blood Magic—Elemental Fury | Furia Elementale, `sorcerer.bloodMagic.elemental.title`. Anche il tipo del danno e il modificatore di Intimidazione sono in italiano |
| Elemental Evolution, Rage of Elements p. 54 | Choose a second damage type | Evoluzione Elementale, catalogo dei talenti, anche sul comando della Furia |

S05 è riproducibile con Avatar al 19°. L'anteprima predefinita del catalogo mostra il Cinghiale. La parola inglese era nel tratto `large`. Avatar stesso parla di «a Huge battle form». La traduzione del tratto lascia inalterate le taglie. Per le due forme di Fists of the Ruby Phoenix non ho trovato il .txt dell'avventura. Ho letto entrambe le descrizioni Foundry.

**Proposte dove glossario, `translations.ts` e i `wiki-*.txt` non davano il nome richiesto direttamente.** Dove esisteva già una traduzione nell'app ho mantenuto quella. I nomi delle sette risorse sono nella tabella precedente.

| Originale | Resa usata | Criterio |
|---|---|---|
| non-weapon damage | Danni non causati da armi | Esclusi anche i colpi senz'armi |
| Laws of Mortality | Leggi della Mortalità | Nome già usato per il credo di Rahadoum |
| Light Blindness | Cecità alla Luce | Coerenza tra i collegamenti alla medesima capacità |
| Elemental Fury | Furia Elementale | Coerenza tra il titolo del lignaggio e il tiro |

Non ho trovato una voce separata «Energia Fisica» nei rilievi o nei registri del giro. Le sole occorrenze in minuscolo nei JSON italiani sono in prosa in Tocco Prosciugante e nello zetogeki, entrambi estranei ai casi del file. I due riscontri sono Furia Elementale (S11) ed Evoluzione Fisica Superiore (S03). Ho corretto entrambi mantenendo i nomi già presenti.

### M08 · Sola diagnosi

Riprodotto con il solo M08 e poi con una scheda ridotta di 1° anche senza il banco. Nella Scuola della Teoria Magica Unificata, sostituire Counterspell (Prepared) con Familiar e riprendere Counterspell lascia **Pet** attivo anche alla riapertura. Con M08 si passa da 32 a 33 voci, il primo scarto per posto è `feats.18` e il confronto dell'ordine segnala `ordine superstiti.31`. Togliere e rimettere direttamente Counterspell senza passare per Familiar lascia 32 voci.

`featurePlanChoices` richiama `setUmtFeat` in `wizardUnifiedTheory.ts`. Il filtro sostituisce la voce della scuola, ma conserva il figlio con `grantedBy: 'familiar'` e `choiceParentId: 'wizard-umt-feat'`. La scelta successiva mantiene lo stesso `planChoiceId`. Il GrantItem di Familiar dà Pet (PC pp. 212 e 259). È un figlio orfano effettivo, non una semplice permutazione. Seguito da verificare con un'altra fonte di Pet contemporanea. Nessuna correzione di M08 e prova temporanea rimossa.

## Test visti rossi prima del fix

| Bug | Prova mirata | Prima della correzione |
|---|---|---|
| B2010 | `futureClassGrants.test.ts` › dieci casi di copia futura | Mancava la voce efficace alla soglia della fonte. Aggiunto anche il riscontro sui due livelli in stampa per Familiar. |
| B2011 | `featPlanChoices.seguiti.test.ts` › B2011 Aquatic Adaptation | La voce salvata non aveva `slotType`, quella riaperta aveva `bonus`. |
| B2012 | `customSlotRemoval.test.ts` › B2012 preserves the ordinary mask | La maschera riceveva `customSlot: true`. La prova segue anche la successiva rimozione del genitore. |
| B2013 | `ResourcesPanel.classNames.test.tsx` › B2013 la tesi e B2013 Conservazione | Nome o descrizione dell'oggetto. Dopo la prima correzione rimaneva il nome nell'avviso per l'uso extra. |
| B2014 | `RageToggle.animal.dom.test.tsx` › B2014 e `barbarianAnimalInstinct.test.ts` › cinque tratti | Selettore assente. I Colpi non avevano il tratto. Le prove aggiuntive per la condizione legacy e la nuova Furia coprono il comportamento dopo la correzione. |
| B2015 | `testi156b.test.ts` › sei descrizioni di talenti e background | Nomi inglesi e «Brutalità Animalistica» nel testo. |
| B2016 | `testi156b.test.ts` › due incantesimi e `TestiClasse156b.test.tsx` › Avatar | Collegamenti in inglese. Guardare soltanto i selettori delle forme non riproduceva Large. Riprodotto nella riga Tratti dell'anteprima e ristretto il test ad Avatar. |
| B2017 | `DamageFormula.pannelli.test.tsx` › tre casi B2017 | Cono, emanazione e raggio in piedi in IT. |
| B2018 | `TestiClasse156b.test.tsx` › tre casi B2018 | «Danni non-weapon», «+3 Elemental Fury», «Tipo di Elemental Evolution». Quest'ultimo richiede anche il talento. |
| B2019 | `ResourcesPanel.classNames.test.tsx` › B2019 Mago e Stregone | Nomi delle sette risorse inglesi anche in IT. |

## Checklist

1. **Sì, rosso prima.** Le prove che hanno riprodotto i casi sono elencate sopra. Le verifiche ulteriori di compatibilità sono state aggiunte durante il riesame.
2. **Sì, due lingue.** Dizionari EN e IT, testi dei dati, descrizioni delle risorse e nomi dei modificatori. Valori numerici invariati.
3. **Sì, nomi.** Verificati i testi resi nelle righe segnalate e i collegamenti con etichetta. Resta il dubbio sul riferimento a Energia Fisica.
4. **Sì, identificatori.** Slug e ID nei dieci casi B2010 e in Brutalità Ferina. Per le risorse ho alternato i due formati.
5. **Sì, livelli.** Andata e ritorno per tesi, concessioni, stirpe e talento di 8°. Il piano conserva la scelta futura.
6. **Sì, pannello situazionale.** Nessuna aggiunta. La scelta è nel comando della Furia.
7. **Sì, inventario.** Il tratto viene aggiunto al Colpo generato. Nessuna scrittura su arma, rune o catalogo.
8. **Parziale, desktop e mobile.** Controllati i lettori condivisi in `DesktopCharacterLayout` e `SheetTabContent` e il comando in DOM. Nessuna misura in browser.
9. **Sì, applicazione singola.** Tratto nativo dell'orca, due Colpi dell'orso, spunte numeriche e unicità del legame.
10. **Sì, riscontro con il codice.** Verificati file e casi con diff, ricerche e prove dedicate.
11. **Parziale, manuali.** Descrizioni Foundry e .txt disponibili. I limiti delle fonti sono esplicitati nelle tabelle.
12. **Sì, riesame.** Sette casi preesistenti di `rimozioneConcessi.test.ts` usavano l'indice zero anche per un posto extra dopo quello ordinario. Ora i gesti usano l'indice del posto aperto come nell'interfaccia. Stesse aspettative. Trovati anche l'avviso del legame e il ciclo di import.
13. **Sì, estensioni.** Nella tabella sono elencati i dieci talenti provati e tutte le risorse. Per l'Oracolo ho scelto un mistero per ciascun talento distinto.
14. **Parziale, prove di area.** Ricerca per nome e slug, prove pertinenti e verifiche finali. Esclusi suite completa, build, audit, compilazione globale e giri del banco come da incarico.
15. **Sì, lettori.** Altri lettori controllati includono `levelSections`, `printLevels`, `getStrikeLine`, `printStrikes`, `printActions`, `weaponTraitTicks`, `buildSpellRollData`, `OptionalModifierTicks`, `DefensePanel`, `printSheet`, `WizardModal` e `ResourcesPanel`. Le risorse non sono una tabella della stampa. Per il legame ho verificato l'azione stampata.
16. **Sì, collisioni.** Posti della stessa categoria, copia futura, copia al livello della fonte, tratto già nativo, chiave del contatore. M08 resta separato.

## Misure CSS

Nessun CSS toccato. `AnimalisticBrutalityChoice` riusa il contenitore flessibile `.rage-hp-lock` di `src/styles/rage-toggle.css` già usato nelle due viste della Furia.

## Da ricontrollare nel browser

A 1440 e 375 px, aprire gli esempi di `scripts/qa/fixtures/` in IT e poi EN.

- `FT7-barbaro-orso-animal-rage-L8` con Brutalità Ferina. Entrare in Furia, scegliere Impeto, controllare Fauci e Artiglio, la spunta sul tiro e la stampa. Terminare e rientrare, scegliere Spazzare e ricontrollare il tratto. Verificare che il selettore resti leggibile sul telefono.
- `O3S2-mago-risorse-L10` con la tesi del famiglio. Spendere l'uso, aprire modale e Risorse, cambiare tesi e controllare il contatore a zero. In M12 prendere prima il posto extra e poi l'ordinario, togliere la copia e verificare il piano stampato.
- `Q11-stregone-magia-sangue-L20` con linea elementale del fuoco. Leggere il tiro di danno. Con Avatar come unica forma, controllare Grande nei tratti del Cinghiale.

## Non verificato

Nessun giro completo né prova nel browser reale. `src/certificazione` invariata. In `banco/scelteTesto.ts` Animalistic Brutality è una scelta «tavolo», corretta come categoria. Per provare anche il gesto servirebbe selezionare il tratto in Furia e verificare i Colpi fino allo spegnimento. Le attese di `strati/stampato.ts` distinguono già i due nomi del legame. Runelord, Energy Ward e cambio classe di S01 restano fuori incarico.

## Decisioni richieste

Nessuna per i casi identificati. Serve un riferimento solo se «Energia Fisica» è una voce diversa da quelle del file dei rilievi. M08 è un seguito di codice.

## Comandi eseguiti

Prove con Vitest in serie, `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. I conteggi per gruppo includono ripetizioni, quindi non sono sommabili.

- B2010 e B2011, poi verifica integrata con posti, stampa, Furia e risorse. `futureClassGrants.test.ts wizardThesisSlots.test.ts printLevels.test.ts wizardThesisTools.test.ts barbarianAnimalInstinct.test.ts ResourcesPanel.classNames.test.tsx featPlanChoices.seguiti.test.ts customSlotRemoval.test.ts druidGaps.test.ts` ha dato 113 verdi su 9 file.
- B2012, `rimozioneConcessi.test.ts` verde dopo il riallineamento dei gesti. Altre 59 prove verdi su posti extra, seconda classe, livelli futuri, dedizione e occupazione dei posti.
- B2013 e B2019, controlli su `wizardBond`, `classResources`, `sorcererEvolutions`, `printActions` e pannelli. B2014, `barbarianBanco`, `sf2ToggleBasse1`, `lottoH6MunizioniRune`, righe degli attacchi, DOM e fine incontro.
- B2015–B2018, descrizioni rese, tratti, resistenze, tiri e stampa. 38 verdi dopo aver isolato Avatar e 17 verdi fra `barbarianRageBlasts` e `DamageFormula.pannelli`.
- `GlobalDiceDisplay.tiriGuarigione.dom.test.tsx choiceMenusItalian.test.ts copieConcessioni.test.ts buildSpellRollData.bloodMagic.test.ts RestModal.usiDiClasse.dom.test.tsx turnEffects.test.ts RestModal.rifocalizzarsi.dom.test.tsx sorcererGrants.test.ts sorcererGaps.test.ts spellsPanelState.repertoire.test.ts sorcererBloodMagicEffects.test.ts`, 272 verdi su 11 file.
- `importCycles.test.ts` ha rilevato l'arco da `barbarianAnimalInstinct` a `barbarianFeatEffects`. Usato `characterHasEffectiveFeatId` senza cambiare la base del controllo. Seconda prova con `importCycles.test.ts barbarianAnimalInstinct.test.ts RageToggle.animal.dom.test.tsx barbarianBanco.test.ts`, 48 verdi su 4 file.
- M08, ispezione temporanea del singolo personaggio e del caso ridotto. File temporaneo eliminato.

- `npm run test:guardie -- --skip-audit` eseguito una sola volta. **test:guardie: rosso in 550 s**. Principale 104 file verdi su 106, 6.384 prove passate, 70 rosse e 33 saltate. Isolati 15/15. Tre cause individuate.
  - Il controllo `glossarioVietati.test.ts` cerca anche la parte italiana delle descrizioni bilingui dello Stregone. Ripristinato il formato IT / EN nei dati, con separazione solo in vista. Invariato il controllo.
  - 68 scarti delle fixture riguardavano la descrizione salvata del legame ordinario. Ora si conserva il formato di salvataggio preesistente. Nessun file degli esempi rigenerato o modificato.
  - `qaFixtures.test.ts` › O3S4-guerriero-spettrale-L10 richiede gli slug inglesi nella stampa delle eccezioni di Ghostly Resistance. La prova stessa li identifica come difetto noto V02-a. Ho limitato la modifica di stampa alla Resistenza Furiosa del Barbaro. La resa delle altre fonti resta un seguito. [Ghostly Resistance, Book of the Dead p. 47](https://2e.aonprd.com/Feats.aspx?ID=3498) usa la terminologia precedente al Remaster. Non cambia la regola.
- Prima riprova mirata con `glossarioVietati.test.ts qaFixtures.test.ts ResourcesPanel.classNames.test.tsx sorcererEvolutions.test.ts wizardBond.test.ts classFeatureDescriptionsIt.test.ts`. Rimaneva il solo caso O3S4, 4.604 verdi e 34 saltate.
- Le chiamate Vitest interne ai due script di verifica impostano parametri fissi. Un precaricamento temporaneo nello scratchpad ha aggiunto `--no-cache` e limitato i processi a due anche per i gruppi che impostano tre. Nessuna modifica agli script del repository. Il conteggio per riga di comando con `Get-CimInstance` è stato negato dalla sandbox e la richiesta di accesso non è passata. Prima delle guardie ho controllato i processi con `Get-Process` fino a vedere soltanto il processo Node inattivo del giorno precedente.

- `npm run check:delegato -- --base c3f7744e623ca50c08eca77d32b7adc5b7d24a6e --no-tsc --allow "<47 percorsi sotto>"` senza audit, **VERDE**. Tutti i 30 file di prove collegati alle modifiche passano, fixture QA verdi. ESLint su 41 file, zero errori e nessun nuovo avviso.
- Ultima verifica mirata con `src/i18n/glossarioVietati.test.ts src/utils/qaFixtures.test.ts src/utils/resistanceDoubleVs.test.ts src/components/desktop/TestiClasse156b.test.tsx src/components/desktop/ResourcesPanel.classNames.test.tsx`. **5 file verdi, 3.594 prove passate, 33 saltate in 54,91 s.** Inclusi entrambi i file che avevano fallito nelle guardie. Non ho ripetuto l'intero comando delle guardie.
- `git diff --check` pulito. Indice vuoto, nessun commit. Eliminato anche il precaricamento temporaneo.

## File verificati

I 47 percorsi passati a `--allow` sono elencati per cartella. Nessuna modifica in `src/data/pf2e` o in `src/certificazione`.

| Cartella | File |
|---|---|
| `docs/` | `BUG-REGISTRO.md`, `MAPPA-APP.md`, `report/difetti-156b-codex.md` |
| `src/components/desktop/` | `BarbarianBlastCards.tsx`, `BarbarianModal.tsx`, `DamageFormula.pannelli.test.tsx`, `DefensePanel.tsx`, `RageToggle.animal.dom.test.tsx`, `RageToggle.tsx`, `ResourcesPanel.tsx`, `WizardModal.tsx`, `WizardThesisPanels.tsx`, `AnimalisticBrutalityChoice.tsx`, `ResourcesPanel.classNames.test.tsx`, `TestiClasse156b.test.tsx` |
| `src/data/` | `i18n/backgrounds.it.json`, `i18n/feats.it.json`, `i18n/spells.it.json`, `testi156b.test.ts` |
| `src/i18n/` | `en.ts`, `it.ts` |
| `src/types/` | `character.ts` |
| `src/utils/` | `barbarianAnimalInstinct.test.ts`, `barbarianAnimalInstinct.ts`, `barbarianRageBlasts.ts`, `classResources.ts`, `customSlotRemoval.test.ts`, `customSlotRemoval.ts`, `defenseTypeLabel.ts`, `druidGaps.ts`, `featChoiceMigration.ts`, `featIdMatch.ts`, `featLevelReaders.audit.test.ts`, `featPlanChoices.seguiti.test.ts`, `featSelection.ts`, `featSlotRows.ts`, `oracleMysteryFeat.ts`, `printSheet.ts`, `rimozioneConcessi.test.ts`, `sorcererBloodMagic.ts`, `sorcererEvolutions.ts`, `sorcererPotency.ts`, `strikePropertyRules.ts`, `traitLabel.ts`, `wizardBond.ts`, `wizardThesisTools.ts`, `futureClassGrants.test.ts` |

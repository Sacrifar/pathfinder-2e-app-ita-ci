# Seguiti L5, caselle e concessioni
## Esito
Ramo `claude/codex-seguiti-l5`, senza commit, push o PR.

- Corrette 14 voci. L5.1, L5.2, L5.4–6, L5.8–14, D1 e D10.
- L5.3 non riprodotta, casella già presente sulla base. Da chiudere separatamente dopo la verifica del coordinatore.
- L5.7 riprodotta e aperta (B1406). Servono modifiche anche fuori dal lotto.
- Registro B1400–B1415, B1402 libero. Elenco in attesa lasciato al coordinatore.
- D10, proposte inserite in GLOSSARIO-IT come provvisorie. Ali Luminose, Membrane Risonanti, Carapace Rinforzato, Campo Smorzante, Raggio della Lanterna e Strobo della Lanterna.

## File e comportamento
- L5.1 e L5.2. In featChoiceMigration e featPlanChoices la copia bonus di Assurance segue l'abilità di Weight of Experience (Season of Ghosts, JSON) o la Sapienza di Additional Lore di Gnome Obsession (Player Core p. 52). Prima conservava rispettivamente il modello Foundry o «lore». Una sola risposta governa la concessione.
- L5.3 non riprodotta. La casella testuale obbligatoria di Additional Lore era già presente, vuota e non facoltativa alla riapertura. Il rosso dello stesso test riguardava solo la seconda domanda di Assurance (L5.2).
- L5.11. Le due preselezioni di Seasong e Web Weaver arrivavano solo alla presa o in presenza di copie concorrenti. Alla riapertura la migrazione legge il GrantItem per canto e tessitura solo sulle copie concesse senza risposta. Lascio le risposte personali. Howl of the Wild p. 36, The Mwangi Expanse p. 104.

## Test visti rossi prima del fix
- featPlanChoices.seguiti.test.ts, L5.1, L5.2, L5.11 (entrambi i casi). Con grantOwnership.fissate 38/38 verdi.
- Il controllo esteso ha poi trovato altre due regressioni su Weight of Experience. copieCatalogo e repeatableGrantsOnOpen mostravano che, ricreando una copia, il modello Foundry tornava al posto della risposta. Una prova con Garanzia personale e Ossessione Gnomesca ha mostrato lo stesso problema con «lore». featSupplementRules esclude ora le due preselezioni simboliche prima della ricostruzione delle copie. Due prove con chiave indicizzata vuota hanno mostrato che poteva nascondere la risposta di Seasong e Web Weaver. featChoiceMigration pulisce gli alias della sola risposta mancante.
- featPlanChoices.seguiti.test.ts, L5.4–6 e L5.14. Prima risultavano solo l'ambiente acquatico e due capacità, mancava la Velocità e la seconda casella offriva alchimia. Ora featPlanChoices e featChoiceDisplay mostrano le due capacità fisse oltre alle scelte, la terza del pirata (10 ordinarie e 6 da famiglio), la Velocità da 7,5 m portata a 12 m e specialità distinte anche a menu aperto. Le risposte non più applicabili restano salvate. High Seas pp. 18–19 e 92–93, Player Core p. 259, Character Guide r. 1253. Aggiornata l'aspettativa di quattro caselle in featPlanChoices.test.ts per le due concessioni speciali, mantenute le due scelte ordinarie. 72/72 verdi.
- featPlanChoices.seguiti.test.ts, L5.8, L5.9, L5.12. Nessun Breath Control, copia vuota vincente e Society invece di Religion. Ora featChoiceMigration sincronizza il bonus della capacità della stirpe (Player Core 2 r. 1651), redundantFeatCopies privilegia una risposta fra le copie in gioco e featSkillGrantWalk usa la tradizione (Player Core p. 222). Le prove di sovrapposizione in featPlanChoices.banco e SkillTrainingModal.positions.dom usano ora Religione. La classe Strega resta su Società, verificata in witchSpells.test.ts.
- FeatsPanel.seguiti.test.tsx, L5.13 IT/EN. Prima due copie contavano due. FeatsPanel usa il medesimo insieme del piano e conserva la riga con la nota anche nel dettaglio. Ho separato l'etichetta dalla classe CSS dei talenti di variante inattivi dopo il controllo FeatsPanel.archetype. Divine Mysteries p. 274, Player Core p. 263. Le sei suite del gruppo hanno dato 94/94 verdi.
- FeatBrowser.seguiti.test.tsx, D1. Terza copia offerta dopo entrambe le magie. FeatBrowser usa le opzioni del piano meno le scelte delle altre copie, anche future, escludendo il posto aperto. Provati sostituzione, doppione e ID misti. Nessun incantesimo aggiunto (Player Core 2 r. 7402).
- featPlanChoices.seguiti.test.ts, D10. Tutti e tre i retaggi mostravano identificatori trasformati in nomi inglesi. Le sei etichette del menu sono bilingui, i dati salvati restano gli stessi. Le due della Lanterna riprendono i nomi delle azioni. Glossario provvisorio. Howl of the Wild, r. 3302–3320.
- dedicationRequirements.seguiti.test.ts, L5.10. La catena di 150 candidati più il ricontrollo rileggeva il piano a ogni chiamata. Ora una lettura a parità di scheda immutabile, catalogo, risolutore e livello. Il calcolo incrementale delle Dedizioni mantiene la lettura aggiornata. Prova sul numero di letture, senza soglia di tempo dipendente dal PC.
- L5.7 riprodotta, fermata per confine di lotto. La sonda Chromium sulla base, PG L5-splinter-prima, Chierico 10 di Sarenrae, restituisce solo `feat-0-domainInitiate`, nessuna scelta per Splinter Faith. Divine Mysteries p. 9 richiede quattro domini, uno al massimo esterno e non anatema, passaggio dei primari esclusi ad alternativi, perdita degli effetti incompatibili e intensificazione ridotta di un rango per il dominio esterno. `classSpellExtras.ts` e `archetypeSpellFeats.ts` passano solo l'ID dell'incantesimo. `spellHeightening.ts`, `spellRollModifiers.ts` e `spellVariants.ts` calcolano il rango ordinario senza la scelta. Anche `printSpellPage.ts` (L4) usa il solo livello. Non ho introdotto una selezione che produrrebbe il rango errato. Serve un lotto coordinato con lettori di scheda, tiro e stampa.

## Da ricontrollare nel browser
Le fixture JSON di partenza sono in `SP/qa-codex/seguiti-l5/L5-<nome>-prima.json`. Le genera la sonda qa.mjs dalla base con i dati dell'app. Aprire il PG in sessione finta. Su telefono aprire Altro e poi Creazione e livelli oppure Talenti. Su desktop il piano è a sinistra. Provare a 1440 e 375 px in italiano e inglese.

| Voce e fixture | Passi e atteso |
| --- | --- |
| L5.1 weight | Al 5° scegliere Arcano in Weight of Experience. Garanzia indica Arcano. Passare a Natura, scendere al 4° e risalire al 5°. Garanzia ricompare solo su Natura. |
| L5.2–3 gnome | Al 1° aprire Sapienza Aggiuntiva, scrivere Sailing e confermare. Un solo campo obbligatorio per la Sapienza, Garanzia sulla stessa Sapienza. Sostituire con Baking e riaprire la scheda. |
| L5.4 sea | Nel piano al 1° vedere Acquatico, Scurovisione e Resistente già indicati. Entrambe le scelte libere escludono le due capacità fisse. |
| L5.5 pirate | Al 4° aprire Capacità 3, scegliere Valletto. Non compare tra le prime due. Scendere al 3° e risalire, Valletto resta. |
| L5.6 sea | Scegliere Movimento Rapido e Volante, poi Volo nella Velocità da 12 m. Sostituire Volante con Scavatore. Resta disponibile Nuoto. Ripristinare Volante, torna Volo. |
| L5.7 splinter | Al 1° controllare Splinter Faith. Mancano ancora le quattro scelte. |
| L5.8 lizard | Talenti, verificare una sola copia bonus di Breath Control. In Creazione cambiare stirpe in Umano, il bonus sparisce. |
| L5.9 pet | Talenti, confrontare le copie del 3° e del 7°. Per provare il confronto senza eredità delle risposte usare il test L5.9. Il ricalcolo completo può già aver trasferito la risposta Uccello alla prima. |
| L5.10 pirate | Aprire il posto di classe del 4°, poi cambiare filtro di archetipo e riaprire il posto. Pirate's Pet resta disponibile per la Dedizione al Pirata. La prova strumentale in dedicationRequirements.seguiti.test.ts misura una lettura del piano su 150 voci. |
| L5.11 seasong e weaver | Aprire Talenti sui due salvataggi con concessione vuota. Leggere rispettivamente canto per Virtuosic Performer e tessitura per Specialty Crafting, anche dopo la riapertura. |
| L5.12 witch | Dalla Dedizione al 2° scegliere Coro Politico. Religione addestrata, Società non addestrata. |
| L5.13 copy | Talenti, due Robustezza, quella del 3° con «Copia senza effetto», totale 2 inclusa la Dedizione. Prima erano 3. |
| L5.14 dwarf | Prima specialità Alchimia, aprire la seconda. Alchimia assente. Scegliere Tessitura e riaprire la prima, Tessitura assente. |
| D1 monk | Aprire il posto di classe del 4°, cercare Qi Spells. Assente. Riaprire invece il posto occupato al 2°, la scelta è disponibile. |
| D10 surki | Al 9° aprire Grande Metamorfosi, verificare Ali Luminose e Membrane Risonanti. Cambiare lignaggio in Hardshell e poi Lantern, confrontare le altre due coppie col glossario. |

## Checklist
1. Sì, prove rosse sopra. L5.3 verde fin dalla base sulla domanda di Sapienza.
2. Sì, dizionari IT ed EN.
3. Sì, etichette Surki e famiglio verificate sul piano.
4. Sì, ID e slug nelle concessioni, apostrofo del pirata incluso.
5. Sì, discesa e risalita con caselle conservate.
6. N.a., nessun nuovo interruttore situazionale.
7. N.a., nessun dato di inventario.
8. Pannello e piano comuni a desktop e telefono.
9. Sì, il bonus Breath Control e Robustezza contano una volta sola.
10. Esiti e limiti per voce riportati sopra.
11. Manuali e description letti per i comportamenti interessati. Per Weight of Experience disponibile il JSON, non il volume tra i txt. Nessun estratto copiato nel repo come da brief.
12. Riapertura, rimozione della fonte, selezione a finestra già aperta, risposte vecchie e livelli futuri.
13. N.a., nessuna estensione ad altri talenti.
14. Test mirati, ricerca per nomi e identificatori. Aspettative aggiornate per Pet e addestramento della Dedizione come sopra.
15. Altri lettori controllati: featSkillEffects, recalcAbilitiesSkills, grantOwnership, levelSections, featSlotUsage, featChoiceDisplay, FeatsPanel, featChoiceOptions, repeatableChoiceCopies e lettori del rango per L5.7.
16. Sì, risposte duplicate importate, fratelli della stessa concessione, ricalcolo ripetuto e conteggio tra gruppi.
## Comandi eseguiti
- Vitest locale in serie, `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. I gruppi includono le quattro nuove suite seguiti, i test di piano, concessioni, pannelli, addestramento e cicli d'importazione. Alcuni test si ripetono tra gruppi.
- `node area.mjs` nello scratchpad, ricerca delle suite correlate per nome e ID nei file di test. Al primo giro 43 suite verdi, due rosse come descritto sopra, un test già saltato in classFeatureDescriptionsIt. archetypeMembership richiede fast-check, assente nel node_modules di questo worktree. Dopo il primo errore di caricamento ho risolto il modulo nella sonda con un alias in sola lettura al worktree doppio-1-codex (versioni del lockfile). Nessuna installazione o modifica delle dipendenze.
- Rilancio mirato finale di featPlanChoices.seguiti, repeatableGrantsOnOpen, copieCatalogo, grantOwnership.fissate e importCycles. 69/69 verdi, comprese entrambe le suite prima rosse.
- `node types.mjs` con il compilatore TypeScript del repo e tsconfig.json, diagnostica sintattica e semantica dei 18 file TS/TSX cambiati, zero errori. In SkillTrainingModal.positions.dom.test.tsx sostituito anche un uso preesistente di `.at(-1)` incompatibile con la libreria configurata.
- `npm run check:delegato -- --base HEAD --no-tsc --allow <21 file modificati>` senza audit, con precaricamento di one.cjs per imporre un solo fork e disattivare la cache. Area, controlli statici, IT/EN, ESLint sui 18 file e 35 file di test vicini verdi. `git diff --check` pulito.
- **Unico controllo rosso**, qaFixtures.test.ts. Due confronti su Q22j-lucertoloide-L5, 3477 test passati e 32 saltati. La fixture del repo è fuori dall'elenco del brief. La sonda separata `fixture.mjs` genera solo il nuovo JSON nello scratchpad, usando buildQaFixture e la specifica di Q22j. Il confronto con il file del repo, anche con `git diff --no-index`, conferma che cambia solo l'aggiunta del bonus Breath Control al 1° livello. La sonda conferma che i talenti restano identici al ricalcolo successivo. Per l'integrazione serve riallineare `scripts/qa/fixtures/Q22j-lucertoloide-L5.json` e rilanciare il controllo.

## Prove in Chromium
Sessione finta su localhost:5196, profilo isolato e risorse esterne bloccate. Sonde server.mjs e qa.mjs, salvataggi e screenshot in `SP/qa-codex/seguiti-l5` (immagini in `shots`). Per la base il server carica da HEAD i moduli modificati. I primi tentativi interrotti per caricamento lento e per il selettore del vecchio menu mobile sono stati ripetuti sul menu Altro.

- Prima e dopo, 1440×900 e 375×812, italiano e inglese. In copy il totale passa da 3 a 2. Robustezza al 3° resta leggibile con la nota in entrambe le lingue, quella al 2° è attiva. In sea compaiono le due capacità concesse, entrambe escluse dai due menu liberi. Nessuno scorrimento orizzontale nelle schermate misurate.
- In gnome la domanda obbligatoria di Sapienza è presente sulla base, visibile in `prima-gnome-1440-it.png`. Dopo il fix sparisce la seconda domanda di Garanzia. La sonda sul piano conferma anche Breath Control sul Lucertoloide e la terza capacità del pirata.
- Seconda serie dopo la correzione, stesse larghezze e lingue. In pirate la terza casella obbligatoria ha 16 opzioni e le prime due ne hanno 10. In surki la scelta del retaggio Elytron mostra Ali Luminose e Membrane Risonanti, Glowing Wings e Resonating Membranes in inglese. A 375 px controllato anche il selettore aperto.
- Le altre ricette restano per il QA manuale. Le fixture importate che richiedono ricalcolo si possono aggiornare scendendo e risalendo di livello o con una nuova apertura tramite importazione.

## Non verificato
Nessun CSS modificato. test:guardie non eseguito, nessuna PR nel brief. Niente build, suite completa, audit, tsc -b completo o CI. Nessun cambiamento a certificazione o varianti.
## Decisioni richieste
Coordinare L5.7 con L4. I sei nomi del Surki restano provvisori.
## Candidato strumento
Controllare le concessioni di Assurance che conservano una categoria generica o un riferimento Foundry al posto dell'abilità effettiva.

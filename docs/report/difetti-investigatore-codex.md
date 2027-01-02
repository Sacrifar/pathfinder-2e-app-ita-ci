# Investigatore · difetti del banco

## Primo ritocco su bf89083e9

Fusione aperta con `841161174`. Mantenute le voci di entrambi i registri, i due percorsi nella mappa e i cinque talenti di `ownStrikeTickFeats`. Le sezioni originali più sotto documentano lo stato prima del ritocco.

| Prova prevista | Combinazioni |
|---|---|
| 1 · posti | Investigatore e Spadaccino, 3°, 5°, 7°, talento con e senza abilità nominata, preselezione e lista, extra manuale |
| 2 e 5 · d20 | Stocco, cambio turno a finestra aperta, manovra e Colpo, riapertura, solo promemoria |
| 3 · precisione | Stocco e pugnale, con e senza poderosa, mancato e nuovo attacco oppure chiusura, danno dello stesso Colpo |
| 4 · scadenze | Prova mentale e attacco, inizio turno, fine incontro e riposo, sincronizzazione dopo ricalcolo |
| Seguito 1 | Testo delle condizioni sul controllo vero nelle due lingue |

### Esito del ritocco

- **1 · B2047.** `skillFeatRestrictions.matchesSlotSkill` esclude soltanto requisiti che nominano una o più abilità, tutte esterne al posto. Resta il normale controllo dei requisiti. Invariati la scelta diretta dell’abilità, il piano e l’eccezione di B1989 per il posto extra anche vuoto. Nel selettore e in preselezione, ora passano i sette casi della revisione. Sullo Spadaccino Wit, «master at Deception» continua a escludere Doublespeak.
- **2 e 5 · B2052.** Ritirata la sostituzione automatica del d20, come previsto dal brief. L’offerta conservata nella finestra aperta non era affidabile al cambio turno e avrebbe richiesto anche l’integrazione fra la manovra e l’attacco con arma. In Panoramica si può ancora tirare o annotare il d20, consultarlo dopo la riapertura e cancellarlo. Il giocatore usa il valore manualmente sul primo attacco valido, compresa la manovra di Stratega Atletico, e lo rimuove. La scadenza automatica del promemoria resta. Il tiro nell’app non legge il numero salvato. Nessuna modifica al salvataggio.
- **3 · B2043 e B2045.** `investigatorDeviseStratagem` usa il consumo del Pistolero (`singleStrike`, `sharedAcross`, `markStrikeAttackRolled`). La variante `this-weapon` conserva la scelta sulla singola arma. Dadi normali, alternativa palatina e danno fisso si scartano aprendo un nuovo attacco o chiudendo la finestra dopo il tiro per colpire. La semplice apertura conserva la spunta per quel Colpo.
- **4 · B2046 e B2049.** Lo stesso `expireTurnStrikeTicks` distingue le opzioni che durano fino all’inizio del turno seguente. `endUntilTurnStartEffects` le disarma anche a fine incontro e al riposo. Coperti Stratagemma di Abilità, sostituzione con Intelligenza, Stratega Atletico, Debolezze Note e precisione. Resta il comportamento di fine turno delle opzioni del Pistolero.
- **Seguito 1 · B2045, B2046 e B2049.** Le tre condizioni hanno ora chiavi con prefisso `investigator-`. `formatRollAtoms` non le confonde più con la ripetizione del nome del talento. Verificato `OptionalModifierTicks` in IT ed EN.
- **Seguiti 2 e 3 lasciati aperti.** Nel piano futuro di Garanzia non si può ripristinare una Sapienza del livello superiore dopo averla sostituita finché non si risale di livello. Addestramento nelle Abilità offre la categoria Sapienza senza registrarne l’argomento. Anche I11 resta un seguito.

### Fonti e prove del ritocco

PC2 103, 105–107 e Stylish Tricks, «only for the first Strike», «before the start of your next turn», «first eligible attack», «for Acrobatics or the trained skill from your swashbuckler's style». Divine Mysteries 289, «an additional 2d6 precision damage with your strategic strike». Per i requisiti ho confrontato i JSON con le sezioni pertinenti di Player Core, Player Core 2, Divine Mysteries e Pathfinder Society Guide. Automatic Knowledge e Dubious Knowledge richiedono un’abilità per Ricordare Conoscenze, Doublespeak richiede «master at Deception», Text Decoder e Treat Condition nominano solo la rispettiva Dedizione, Kreighton's Cognitive Crossover sceglie due abilità nel testo, Rolling Landing richiede «Cat Fall». Il vincolo del posto non deduce altre esclusioni dalla descrizione.

**Test visti rossi prima del fix.** `investigatorPlan.test.ts` R1, sette rifiuti sia in lista sia in preselezione. `investigatorRolls.test.ts` R3, +3d6, +5d6 o +3 rimasti dopo mancato o chiusura, anche con poderosa. R4, spunte rimaste dopo tutte e tre le scadenze. `InvestigatorModal.dom.test.tsx` R2, d20 = 19 rimasto a finestra aperta. R5, d20 offerto dopo Atletica anche con Int superiore a For. S1, condizioni mancanti in IT ed EN. Ho corretto i dati delle prove impostando il potenziamento di Int per la manovra ed Esoterica per Colpo Palatino. I vecchi test sul d20 automatico sono stati sostituiti per il cambio esplicito di requisito. Il controllo aggiuntivo DOM sul secondo attacco è nato verde.

Altri lettori controllati: `getSlotFeats`, `checkSlotFeatPrerequisites`, `armedTickSync`, `beginWeaponWindow`, `beginStrike`, `endAllStrikes`, `GlobalDiceDisplay`, `useDiceRoller`, `useSpentEffects`, fine incontro e riposo. I due hook dei dadi sono tornati alla versione precedente all’automatismo. La finestra dei dadi coincide con quella del Pistolero fuso. Nessuna nuova regola di stile.

- Prove mirate con Vitest, massimo due fork e `--no-cache`. Verdi piano e tiri dell’Investigatore, `swashbucklerRitocco`, `swashbucklerStylishTricks`, `gunslingerStrikes`, `gunslingerOffers` e `importCycles` (90 prove). Dopo la correzione della scheda di prova palatina, verdi le due modali, Mira Letale, fortuna e sfortuna, scadenze, registro e modificatori opzionali (79 prove). Diagnostiche TypeScript limitate ai 15 file del ritocco, zero errori.
- `npm.cmd run test:guardie -- --skip-audit` una volta sullo stato fuso, **rosso in 424 s**. Principale 6453 verdi, 33 saltate e un rosso. Isolati 15 verdi. Unico errore in `situationalToggleCoverage.audit.test.ts` per B2037 del Pistolero. La guardia cercava la spunta Crossbow Crack Shot a mani vuote. Il ritocco del Pistolero richiede una balestra impugnata. Aggiunta al personaggio di prova della sola voce, senza cambiare asserzioni o lista delle eccezioni. Colpo Palatino non figura più fra i mancanti.
- Dopo la correzione di B2037, 30 prove mirate verdi. Sonda con lo stesso `characterWithFeat` della guardia e la sola voce Crossbow Crack Shot, presente con la balestra e assente senza, più le 29 prove di `rangeSeguiti`. Nessun secondo giro di guardie. La sonda e il precaricamento temporaneo per applicare `--no-cache` e il tetto di due fork ai sottocomandi sono stati eliminati.
- `npm.cmd run check:delegato -- --base bf89083e9 --no-tsc --allow "<68 percorsi fusi>"`, senza audit. Verdi fixture QA e 127 file di test. ESLint su 64 file, zero errori e nessun nuovo avviso (9 già sulla base). `git diff --check HEAD` pulito. Fusione lasciata aperta e indice invariato. Git indica ancora i tre file come `UU` perché la risoluzione nei file di lavoro non è stata aggiunta all’indice.

```text
ESITO: VERDE
```

Da ricontrollare nel browser a 1440 e 375 px in IT ed EN, al posto del precedente scenario automatico: nella Panoramica annotare d20 e bersaglio, chiudere e riaprire, verificare l’indicazione di uso manuale. Nel tiro controllare la leggibilità delle tre condizioni e il passaggio ad Attacco 2 dopo un mancato. Nessun browser reale, sessione GM remota, audit, suite completa, build o `tsc -b` in locale.

---

## Esito originale prima della revisione

Ramo `claude/codex-difetti-investigatore`, base `52f152b5d9655eacd273896330f6a94633b30050`. Nessun commit.

Corrette le 12 voci assegnate, con due percorsi distinti per I5. Registro B2040–B2052 e mappa (§§ 2.1, 2.6, 2.7, 2.9) aggiornati. Nessuna voce smentita. Riproduzione di riferimento in `024e8769d:docs/report/banco-gunslinger-investigator-codex.md`.

## Matrice preparata prima delle prove

| Percorso | Combinazioni | Risultato da controllare |
|---|---|---|
| I1, I2, R2 | 1°, Int +1 o 0, selezione nuova, scheda riaperta con campo precedente, cambio e ritorno, IT ed EN | Panoramica, addestramento e azioni coerenti. Due formule e 1 o 0 fiale oppure +1 PF su successo e immunità di un’ora. |
| I3, I7, I9, A2 | Stocco e giavellotto in mano, cambio con arco corto o bastone a una e due mani, con e senza poderosa, ID e slug, livello 10→7→10, 8→7→8 | Scheda e stampa senza extra condizionali. Nel tiro un solo extra di precisione, +2d6 palatini solo se pertinenti. Debolezze Note sul tiro per colpire. |
| I4, I8 | 2, 3, 7, 19, posto extra vuoto, occupato e tolto, Garanzia e Atletica, Ladro e Spadaccino, 16 con e senza prerequisito | Selettore e piano d’accordo anche riaprendo. Nessuna scelta rimossa abbassando il livello. |
| I5, I6, I10 | 1, 4, 9 e ritorno, pista spenta o accesa, prove mentali, fisiche e Percezione, altro bonus di circostanza, zero, una o due domande, riapertura, IT ed EN | Un incremento della pista per effetto pertinente, nessuna somma fra bonus distinti dello stesso tipo. Domande e d20 consultabili al tavolo. |

## File e comportamento

- B2040–B2042 · I1, I2, R2. `investigatorMethodology` dà precedenza alla specializzazione del piano. I lettori di `investigatorDeviseStratagem` usano la stessa fonte. Il campo storico è solo una riserva in lettura. `InvestigatorModal` rende visibili formule, fiale e bonus già calcolati e precisa immunità e scadenza in IT ed EN. PC2 103–104, JSON Scienze Alchemiche «two common 1st-level alchemical items», «equal to your Intelligence modifier», Tintura Rapida «only until the end of the current turn», Medicina Forense «on a success the target recovers additional Hit Points equal to your level», «temporarily immune for only 1 hour». Nessun cronometro aggiunto.
- Altri lettori controllati: `specializationSkills`, `characterActions` (anche stampa), `investigatorVials`, `getEsotericaCantrips`, riepilogo del piano. 37 prove verdi. Per Int +1 nella prova serve impostare il potenziamento di classe, che su una scheda vuota parte da Forza.

- B2043–B2046 · I3, I7, A2, I9. `ownStrikeTickFeats` evita copie generiche e interruttori inerti. `weaponOptionalModifiers` passa presa e gruppo esclusivo per arma a `investigatorDeviseStratagem`. PC2 103–104, 110 «On any Strike for which you didn't […] Devise a Strategem», «precision damage equal to your number of strategic strike damage dice». In alternativa Colpo Strategico normale o aumentato (DM 289 «an additional 2d6 precision damage with your strategic strike» dopo Ricordare Conoscenze riuscito con Occultismo o Religione). PC2 107 «a weapon of the club group in one hand». PC2 106 «If you choose an attack stratagem, this bonus applies to that attack roll too», +1 di circostanza dopo il successo critico, confermato sul tiro proprio. L'azione aggiornata di [AoN](https://2e.aonprd.com/Classes.aspx?ID=59) conferma il JSON sul giavellotto. Nessuna modifica alle offerte agli alleati.
- Altri lettori controllati: `recalcModifiers`, `groupsForPanel`, `getStrikeRows` tramite `getStrikeLine`, `buildWeaponStrikeView`, `setArmedModifier`, `armedStrikeDamage`, `applyArmedModifiers`. Da 1d6+2+3d6+6 a 1d6+2+3d6 oppure 1d6+2+3. 158 prove verdi.

- B2047 · I4. `skillFeatRestrictions` raccoglie la regola di B1989 dello Spadaccino e quella dell'Investigatore. PC2 105 «every odd-numbered level thereafter», «for an Intelligence-, Wisdom-, or Charisma-based skill, or for the skill you gained from your methodology». Nessun posto nuovo. Un extra di abilità al livello libera tutte le scelte. PC 252, 261–262, Garanzia «Choose a skill you're trained in», Addestramento «the skill of your choice», Sapienza Aggiuntiva «Choose a Lore skill subcategory». In caso di doppia classe con Stylish Tricks, unione delle abilità ammesse. La prova iniziale voleva nascondere una risposta salvata. Il piano la mantiene per design, quindi ho verificato che sia visibile fino alla sostituzione e non più selezionabile dopo.
- B2048 · I8. `prereqValidator` cerca prima il nome intero, poi la variante col tratto di classe del talento richiesto. PC2 113, PC 177 «Predictive Purchase» nei prerequisiti di entrambe le versioni di Implausible Purchase. PC 176 Ricochet Feint «While in […] Ricochet Stance», UUID della Canaglia. Provati slug e ID, omonimo di altra classe (Canaglia, Guerriero), requisito futuro o assente. Altri lettori controllati: `featOffers`, `featPlanChoices`, preselezione e lista, salvataggio e riapertura con `prepareStoredCharacter`.

Estensione di I8. Il confronto dei nomi nel catalogo ha trovato anche questi prerequisiti. Le regole dedicate per Compagno Animale continuano ad avere precedenza. Per gli altri casi `investigatorPlan.test.ts` controlla requisito assente o presente e le due forme degli ID.

| Talento | Testo che identifica il requisito | Controllo |
|---|---|---|
| Shared Sight (Knights of Lastwall 85) | «Soulsight», «you bestow the mystical vision» | Valida sia la versione del Bardo sia quella dello Stregone. La prima implementazione scartava quest’ultima. |
| Advanced Efficient Alchemy (PC2 67) | «Efficient Alchemy», «an even-larger batch» | Richiede la versione dell’Alchimista. |
| Apparition Cloud (War of Immortals 26) | «Spirit Familiar», «Your familiar is adjacent to you or in your space» | Richiede la versione dell’Animista. |

- B2049–B2050 · I5 e I6. PC2 103, 108 «your next Intelligence-, Wisdom-, or Charisma-based skill check or Perception check involving the target», «that bonus increases by 1», «the next Deception, Diplomacy, Intimidation, or Performance check […] within the next minute». `situationalEffects` offre lo Stratagemma di Abilità sulla singola prova e aumenta la pista per le due opzioni di Lie Detector. `optionalRollStore` conta gli incrementi prima del confronto fra bonus di circostanza. Ho interpretato due incrementi distinti applicabili alla stessa prova come +2 alla stessa pista (totale +4 al 9°), senza pista resta +1. Il giocatore dichiara bersaglio, Intuire, menzogna scoperta, tempo e pertinenza. Il bonus alla CD passiva contro Mentire non fa parte di I6.
- B2051 · I10. PC2 103 «You can maintain two active investigations at a time», «until after the next time you make your daily preparations». `investigatorPursueALead`, `InvestigatorModal`, `SituationalEffectsPanel` distinguono la domanda selezionata dalla spunta del bonus. Chiudendo l’ultima domanda il bonus si spegne. Rimane possibile attivarlo senza trascrivere la domanda. Nessun controllo automatico dei tempi di indagine.
- B2052 · I5 attacco. PC2 103 «only for the first Strike you make against the creature this round», «before the start of your next turn». La Panoramica permette di tirare o inserire il risultato e conservarlo per un bersaglio. Sul Colpo il giocatore dichiara la corrispondenza con la spunta. Intelligenza resta opzionale. `GlobalDiceDisplay` e `useDiceRoller` usano il valore come dado fisico, compresi 1 e 20 naturali, senza rilancio 3D. PC 401, Sfortuna annulla la sostituzione. Consumo tramite `useSpentEffects`, scadenza tramite `turnEffects` e riposo lungo. Nessun campo o protocollo di sincronizzazione nuovo.
- Altri lettori controllati: `armedTickSync`, `listOptionalRollModifiers`, `applyArmedModifiers`, `weaponRollTwice`, Panoramica e registro dei dadi. Stringhe nuove in `it.ts` e `en.ts`. Nella prova di cambio pista la spunta di abilità restava a +1 perché la sincronizzazione usa anche per la scheda la lista con `forStrike`. Ora riceve il valore aggiornato.

## Detective palatino e seguito

Prova locale su questa base con `applyClassSpecializationSelection`, Esoterica, Dedizione automatica e ricalcolo. A1 e B1 sono in carico all’altra sessione. In posto di classe e con `archetypeOnly`:

- A1. Al 6° `additionalOfferFor` trova l’offerta palatina per Cast Out. `checkSlotFeatPrerequisites` la rifiuta ancora con «Requires Exorcist Dedication».
- B1. Al 4° Lie Detector resta ammesso con l’avviso «empiricism or interrogation methodology». La modifica di I6 riguarda solo il calcolo sul tiro.
- Passano Esoteric Spellcasting al 4° e Palatine Strike all’8°. A2 è risolto sul tiro. Riprovare A1 e B1 dopo l’integrazione. Sonda rimossa.
- I11 resta un seguito come richiesto. Empirismo non offre la Sapienza personalizzata. L’abilitazione delle prove di Sapienza con Stratagemma di Abilità è indipendente da questa scelta.

## Test visti rossi prima del fix

| File e prova | Rosso osservato |
|---|---|
| `InventorInvestigatorModals.test.tsx` › I1 mostra e spende le fiale della metodologia scelta dal piano | Zero formule, zero fiale, riga assente. |
| Stesso file › I2 mostra bonus e immunità di Medicina Forense | +0 e bonus assente in Panoramica. |
| Stesso file › R2 riapre una scheda vecchia e cambia metodologia e addestramento | Restavano formule e Artigianato. |
| `investigatorRolls.test.ts` › I3 una sola Strategia Continua, alternativa ai dadi, per arma | Doppione, +6 e cumulo coi dadi, spunta sul giavellotto. |
| Stesso file › I7 cambia presa sul bastone, senza perdere il Colpo non letale | Con due mani restavano Int e dadi. In revisione si è rotto anche il controllo sul randello pesante. Rispettato il minimo dell’arma anche con presa non specificata. |
| Stesso file › A2 Colpo Palatino sostituisce i dadi ordinari anche con poderosa e dopo riapertura | Mancava l’opzione da 4d6. |
| Stesso file › I9 Debolezze Note solo su richiesta, sul prossimo tiro e senza cumulo | Nessun +1 sul tiro proprio. |
| `investigatorPlan.test.ts` › I4 limita solo il posto dispari senza extra, anche nella preselezione e I4 Garanzia e Addestramento nelle Abilità rispettano il posto anche riaprendo | Titan Wrestler e risposte fisiche ammessi. |
| Stesso file › I8 risolve il prerequisito nella classe del talento e rifiuta la versione omonima | Implausible Purchase accessibile senza il requisito. Nel controllo esteso su Shared Sight, Soulsight dello Stregone respinto. |
| `investigatorRolls.test.ts` › I5 Stratagemma di Abilità e I6 Rilevatore di Bugie | Spunta assente, incremento nullo con pista. Rosso anche I5 e I6 aggiornano le spunte già armate. |
| `InvestigatorModal.dom.test.tsx` › I10 salva due domande e I10 rifiuta domande vuote, doppie e oltre il limite | Comandi assenti, registrazione di stringhe vuote o duplicate. |
| Stesso file › I5 inserisce il d20, I5 con sfortuna e I5 il d20 scade | Nessun comando, nessuna spunta, nessuna scadenza. |

Controlli aggiunti dopo le correzioni e già verdi al primo giro: 1 naturale riaperto, cambio fra due armi con spunte selezionate, click sul vero controllo della finestra, Alchimista e Animista. Nessun test preesistente riscritto.

## Comandi eseguiti (con risultato)

- Prove mirate con `node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --silent`. Gruppi sovrapposti, conteggi da non sommare. Metodologie 37, armi 158, bonus 60, turni e finestra 62, stampa e cicli 260. Verdi anche `levelSections` e `CharacterSheetPage.seguitiG4.dom`. Prerequisiti e controlli trasversali 368. Ultimo giro su Investigatore, armi, registro e `importCycles.test.ts` 176 verdi.
- Controllo TypeScript in memoria limitato alle diagnostiche dei 24 file TS/TSX modificati, senza emissione. Corretto il tipo del selettore nel test I6 e incluse le dichiarazioni locali dei dadi 3D. Zero errori. `git diff --check` pulito.
- `npm.cmd run test:guardie -- --skip-audit` una volta. **Rosso in 563 s**. Principale 6453 verdi, 33 saltate, una rossa. Isolati 15 verdi. In `situationalToggleCoverage.audit.test.ts` mancava la registrazione di `palatine-strike|palatine-strike` fra le opzioni gestite altrove. Inserita la motivazione con il lettore dedicato, come per le altre spunte sul Colpo. Nessuna asserzione cambiata. Verifiche successive limitate alla corrispondenza con l’unica chiave mancante, alla sua unicità e alla regex `REASON` della guardia. La prova A2 verifica il risultato sul tiro e l’assenza del gruppo nel pannello. Nessun secondo giro di guardie o audit.
- Prima delle guardie, accesso CIM negato nel sandbox e richiesta di autorizzazione non riuscita. Con `Get-Process` ho atteso zero processi Node esterni al runtime Codex, Vitest, tsc e Vite prima dell’avvio. Altri processi Node comparsi durante l’esecuzione, nessuna interruzione. Per mantenere i due fork e disabilitare la cache anche nei sottocomandi, precaricamento temporaneo nello scratchpad limitato agli argomenti di Vitest.
- test:guardie: rosso nel giro unico, corretta in seguito la registrazione di Colpo Palatino come indicato sopra.
- `npm.cmd run check:delegato -- --base 52f152b5d9655eacd273896330f6a94633b30050 --no-tsc --allow "<28 percorsi del diff>"` senza audit. Primo controllo rosso per la sola riga delle guardie ancora assente al momento della lettura. Fixture QA, 86 file di test e lint verdi (6 avvisi preesistenti).
- Seconda esecuzione sul report aggiornato, senza audit. Verdi l’area dei 28 file, la parità IT/EN, le fixture QA e tutti gli 86 file di test adiacenti. ESLint sui 25 file TS/TSX senza errori o avvisi nuovi. Il comando esclude i file `*.audit.test.ts` e quindi non riprova la guardia su Colpo Palatino. Nessun file del banco o dell’emulatore modificato. Precaricamento temporaneo rimosso.

```text
ESITO: VERDE
```

## Checklist

1. **Rosso prima** — sì per i difetti. Controlli aggiuntivi elencati sopra.
2. **IT ed EN** — sì, testi, dati di tiro e modale in entrambe le lingue.
3. **Nomi italiani** — sì, condizioni tradotte e nomi espliciti in italiano per le nuove opzioni.
4. **Slug e ID** — sì per i talenti interessati. Nessun nuovo identificatore con apostrofo.
5. **Livello** — sì, 10→7→10, 8→7→8, 3→1→3, opzioni e risposte conservate.
6. **Pannello** — sì, spunta della pista esistente e opzioni applicate ai tiri. Rimossa la doppia via generica della precisione.
7. **Inventario** — sì, nessun valore derivato scritto nell’arma.
8. **Desktop e mobile** — percorso condiviso di `CharacterSheetPage`, misure visive da controllare.
9. **Doppioni** — sì, `ownStrikeTickFeats`, modificatori per arma e gruppo esclusivo. Verificata anche la concorrenza fra bonus di circostanza.
10. **Riscontro col codice** — sì, file, casi ed esiti confrontati col diff.
11. **Manuali e JSON** — sì, riferimenti sopra. Pertinenza della prova e durata dichiarate al tavolo dove indicato.
12. **Giro di critica** — sì, corretti aggiornamento delle spunte, presa minima e seconda variante di Shared Sight.
13. **Estensioni** — sì, tabella I8 e controlli per più classi.
14. **Prove di area** — sì, ricerca per nome e slug, nei limiti del brief. Esclusi gli audit e le prove riservate alla CI.
15. **Lettori** — sì, piano, modale, stampa delle azioni e dei Colpi, opzioni e finestra dei dadi.
16. **Collisioni** — sì, due armi, copie di Garanzia, domande duplicate e una sola spunta d20 consumabile. Nessun cambiamento alle chiavi di salvataggio.

## Misure CSS

Nessun CSS toccato. Usati i contenitori della modale esistente e i controlli nativi.

## Da ricontrollare nel browser

Partire da `scripts/qa/fixtures/Q19b-investigatore-L9.json` su una copia. Ripetere a 1440 e 375 px in IT ed EN.

- Piano e Panoramica. Selezionare Scienze Alchemiche, poi Medicina Forense. Verificare che fiale, selettore, testo dell’immunità e pulsanti restino leggibili.
- Seguire una Pista. Registrare due domande lunghe e selezionarne una. Controllare che sia riconoscibile anche nel pannello situazionale. Chiuderle e riaprire la scheda.
- Panoramica e finestra dei dadi. Annotare 17 e il nome del bersaglio, chiudere e riaprire la Panoramica. Il d20 è un promemoria da usare a mano. Tirare il primo Colpo con l’arco corto e una prova mentale. Nessuno dei due tiri usa o consuma il 17. A inizio turno il promemoria scade.
- Piano. Provare Atletica al 3° con e senza extra e Predictive Purchase al 16° come prerequisito. Confrontare stampa e scheda prima e dopo Colpo Palatino con runa poderosa.

## Non verificato

Nessun browser, suite completa, build, `tsc -b`, audit, giro del banco, prova sull’emulatore o installazione. `fast-check` assente, relative prove in CI. Nessuna simulazione di dispositivi concorrenti. Nessuna automazione del bersaglio, delle frequenze o dei tempi di immunità, uso e scadenza delle tinture affidati al giocatore. La verifica del d20 usa il DOM con il motore 3D simulato.

## Decisioni richieste

Nessuna. I tempi delle azioni restano sotto il controllo del tavolo e le opzioni condizionali si dichiarano al tiro.

# Seguiti U1
## Esito
Corrette B1–B5, B7 e B8 sul ramo claude/codex-seguiti-u1, base 6c1c7c718. Registro B1553–B1559 nello stesso ordine. Nessuna voce non riprodotta. B6 esclusa dal brief. Nessun commit, push o PR. La rimozione dall'elenco in attesa resta al coordinatore.

Verifica finale con i dati aggiornati in memoria, 40 file verdi, 4417 prove superate e 33 saltate nelle fixture. TypeScript mirato ed ESLint verdi. Il comando standard check:delegato resta rosso in questo worktree per i dati generati obsoleti, la cache TypeScript non scrivibile e la dipendenza fast-check mancante.
## File e comportamento
- B1. characterSpellIds ignorava apparitionEntry. Leggo gli ID disponibili per grado in un Set, anche a slot spesi. Monstrous Inclinations richiede Forest Lore o Ocean Lore. Nessuna modifica al libro, ai conteggi o ai dati salvati del repertorio.
- B2. Mancava l'effetto autonomo in Foundry. battleForms, battleFormTab e battleFormState riusano le forme originali con ID distinti e grado automatico. War of Immortals pp. 20, 24–25 e 27 e description di Darkened Forest Form (Pest dal 1°, Animal dal 2°, Elemental dal 5°, potenziati al grado del focus), Walk the Wilds (Animal in repertorio e massimo 5 minuti per la forma animale del focus), Wind Seeker (Aerial in repertorio, pipistrello e uccello per il focus), Monstrous Inclinations (Monstrosity in repertorio e solo fenice nel focus della foresta dall'8°). Durata del focus altrimenti 1 minuto. Come nelle altre forme il giocatore gestisce Mantenere.
- Altri lettori controllati: hasBattleFormSource in inventorArmor, knownNames, innateOnlyRows tramite hasSpellOutsideInnates, prestito e Dedizione del Bardo in battleFormTab, viste desktop/mobile e ripristino dello stato. processApparitionSpellcasting continua a calcolare repertorio e focus. Nessun nuovo campo Character.
- B2, battleFormView. Wind Seeker concede +1 di status ad Acrobazia quando la forma aerea assegna quel modificatore. Vale il maggiore, anche nel focus.
- B3. Affondo in fighterStrikeModifiers usava 5/10 piedi fissi. Player Core p. 142, Lunge aumenta la portata del singolo Colpo in mischia di 5 piedi. Ora usa getStrikeReach come la carta, inclusi Jotun e reach-N. Nessun bonus permanente.
- B4. War of Immortals p. 39, Compliant Gold in exemplarSpark dà Portata o +10 piedi anziché +5. Per la portata assoluta numerica aumento di 5 e sostituisco il tratto. Resta invariato compliantGoldExtraReach per Portata semplice. Lettori controllati getStrikeTraits, strikeData, weaponOptionalModifiers, presentazione delle etichette anche in stampa.
- B5. characterActions perdeva passive fuori dai background. Ora rispetta il dato per tutto il catalogo. skillActivity condivide i tempi con Sfoglia. ActionsPanel esclude le passive dal filtro e nasconde il simbolo, come la stampa.
- B7. In l48.it.json la spada di Argyrzei aveva l'argento prima delle rune. La ricerca di materiali seguiti da +1…+4 nelle cartelle delle creature ha trovato solo questo caso pertinente.
- B8. Verificati i testi per ID sui dati inglesi. equipment, equipment-combat, feats e spells coprono anche grado superiore, elevato e alto grado nelle accezioni tecniche. Il lessico generico (carta, cordino, strumenti di scrittura di alta qualità) e i gradi di incantesimo, competenza e successo restano invariati. In weaponName il suffisso italiano è esplicito anche per standard quando il materiale ha una qualità. Lo condividono armorName, shieldName, inventario, stampa e opzioni. CustomMaterialGradePicker ed editor leggono le chiavi customMaterialUi. Otto nomi precedenti in formerItalianItemNames per ricerca di Sfoglia, negozio e riferimenti salvati. Glossario e controllo estesi. Aggiornati gli attesi testuali dei test e gli esempi QA secondo la decisione del brief.
## Attività verificate
La prova di printActions.test.ts usa le concessioni vere, la scheda italiana e la stampa inglese. Riporto le regole in sintesi come richiesto dal brief.

| Azione | Indicazione della description |
|---|---|
| Assume a Role | Tempo di Impersonare, di solito 10 minuti, distinto dall'ora di studio preliminare |
| Call Companion | 1 minuto per cambiare compagno |
| Call Follower | 1 minuto per cambiare seguace, ulteriore concessione trovata |
| Settle Emotions | 10 minuti per calmarsi |
| Influence Rumor | Almeno 1 giorno di pausa |
| Spread Propaganda | Come Raccogliere Informazioni, normalmente 2 ore |
| Pursue a Lead | 1 minuto di esame, 10 minuti è la frequenza (Player Core 2 p. 102) |
| Bond with Spirit | 10 minuti per formare il legame |
| Cobble Together | 10 minuti per la prova iniziale |
| Royal Grace | 10 minuti di colloquio |
| Enter Seat Of Power | 10 minuti per entrare, le tre azioni sono per uscire |
| Enter Runewell | 10 minuti |
| Nudging Whisper | Nessun tempo esplicito, niente icona |
| Cleanse Soul Path | 10 minuti di meditazione, ulteriore concessione trovata |

Verificati anche Affix a Talisman e Impromptu Investment nel catalogo (10 e 1 minuto). Cast a Spell senza durata fissa, Psychometric Assessment già coperto. Nessuna nuova concessione forzata.
## Test visti rossi prima del fix
- B1. animistForms.test.ts › repertorio di una secondaria, cambio, rimozione e ritorno al grado 8 senza alterare il libro, e › talenti nel repertorio, una sola riga anche con due fonti e gradi degli slot. Mancavano linguetta e famiglie.
- B2. animistForms.test.ts › focus al grado automatico, forme delle soglie 1, 2, 5 e durata specifica, e › fenice sola, pipistrello e uccello, 5 minuti per gli animali, Colpi dopo riapertura. Mancava il focus. Nella prova › Wind Seeker dà +1 di status ad Acrobazia senza sommarlo a un +2, il risultato era 16 invece di 17.
- B3. fighterStrikeModifiers.test.ts › Affondo aggiunge 5 piedi alla portata di Jotun o alla portata numerica. Prima 10 invece di 15 piedi. importCycles.test.ts ha rilevato un nuovo ciclo attraverso recalcMovementSenses. Estratto getCharacterSize in characterSize.ts con riesportazione dal modulo di prima, poi 43 prove verdi compresi cicli e movimento.
- B4. exemplarImmanence.test.ts › Oro Compiacente aumenta reach-10 solo sulla spada legata, con una sola etichetta. Prima reach-10 e reach invece di reach-15. Nel secondo passaggio con applyWeaponCustomOptions rimanevano custom-reach-10 e reach-15. In strikeData filtro l'etichetta originale della portata quando sostituita. Verificati anche il testo libero «Speciale» e versatile-p della spada.
- B5. printActions.test.ts › le attività passive concesse hanno tempi propri e non costano una azione. Costo 1 per tutte e 14 le concessioni.
- B7. equipmentDescriptionsIt.test.ts › Argyrzei mette il materiale dopo rune e cifra. Prima il materiale precedeva «poderosa».
- B8. equipmentDescriptionsIt.test.ts › usa la qualità dei materiali in nomi, tabelle e descrizioni, e weaponName.test.ts › mostra anche la qualità standard e trova gli otto nomi italiani precedenti. Nomi difformi, suffisso standard assente e vecchi nomi non recuperati dalla ricerca degli alias.
## Comandi eseguiti
- Vitest mirato con --no-cache e un fork. Verdi i gruppi da 115, 138 e 135 prove per forme, portata e attività. Nel gruppo sulle traduzioni 216/217 al primo giro, poi risolto il ciclo indicato in B3. Altri 244 test verdi in 11 file su apparizioni, fonti degli incantesimi, armi, importCycles e bugRegistryAreas.
- npm run check:delegato con base 6c1c7c718, --allow sui file del lotto e senza --audit. Per rispettare il limite del brief un modulo nello scratchpad caricato con NODE_OPTIONS imposta solo minForks=maxForks=1 e --no-cache per Vitest. Primo giro rosso per TypeScript e test. Secondo giro --no-tsc, 47 file nel perimetro, ESLint su 33 file senza errori né nuovi avvisi, parità EN/IT, fixture QA e controlli di consegna verdi. Resta rosso il gruppo dei test.
- Rilanciati direttamente i 28 file del secondo giro con --silent, 674 prove verdi su 675. Unico errore in strikeData.monkStances.test.ts › Sky and Heaven da carta effetto, anche in stampa IT ed EN. getEffectByName restituisce undefined prima di arrivare alla carta. Nel modulo locale del 22/12 sono presenti 536 effetti contro i 543 di effect-library.json. Manca anche feat-effects/stance-sky-and-heaven-stance.json. npm run generate:pf2e-data trova tutti i 543 effetti, poi EPERM alla sostituzione del modulo generato. Richiesta di autorizzazione non riuscita. Nessuna modifica alle sorgenti del Monaco.
- TypeScript. Nel controllo generale tsc -b non scrive la cache in node_modules/.tmp (EPERM) e manca fast-check in test fuori lotto, ad esempio GearSellSection.divisa.dom.test.tsx. La richiesta di autorizzazione per ripeterlo non è riuscita. Nessuna installazione. Verde tsc --project sulla configurazione temporanea nello scratchpad, derivata dal tsconfig del repo con 33 file TS/TSX toccati e relative dipendenze, dichiarazioni di src/types, vite-env e librerie ES2022, DOM, DOM.Iterable. Cache nello scratchpad.
- git diff --check verde. test:guardie non eseguito, nessuna PR in questo lotto, controlli mirati a un solo fork.
- Verifica finale separata con Vitest programmatico dallo scratchpad, un fork e cache disattivata. Il plugin di prova usa la parte di lettura e trasformazione di scripts/generate-pf2e-data.mjs fino alla creazione del modulo in memoria. Vite riceve quel modulo senza pubblicarlo su disco. Ripetuti i 28 file, gli 11 aggiuntivi e qaFixtures.test.ts. In 341 s tutti i 40 file verdi, inclusi i 37 test di strikeData.monkStances, 4417 prove superate e 33 saltate da qaFixtures.test.ts. Il file generato su disco resta quello del 22/12.
## Checklist
1. Sì, rossi elencati sopra.
2. Sì, chiavi EN e IT per i tempi. B7 e B8 riguardano il solo italiano.
3. Sì, nomi delle forme dalla traduzione e metri in Affondo.
4. Sì, slug e ID per le varianti del focus, riuso dei lettori di talenti.
5. Sì, discesa, risalita e cambio di fonte.
6. Non applicabile, nessuna nuova spunta.
7. Sì, nessun tratto derivato salvato.
8. Componenti comuni, browser escluso dal brief.
9. Sì, Portata fissa e semplice e bonus di status controllati.
10. Sì, conteggi dai test e dal diff.
11. Fonti e casi limite sopra, nessun testo dei manuali riprodotto.
12. Sì, giro di critica su cambi di fonte, bonus già presente e doppia etichetta da opzioni personali.
13. Sì, vedi tabella delle concessioni e descrizioni delle forme.
14. Parziale, test mirati, limiti nella sezione Comandi eseguiti.
15. Sì, lettori indicati sopra e mappa aggiornata.
16. Sì, Set di ID, una sola famiglia per fonte sovrapposta, vecchi nomi per la ricerca.
## Da ricontrollare nel browser
Usare una sessione finta locale e i JSON di scripts/qa/fixtures. Ripetere a 1440 e 375 px in IT ed EN.

- B1. Importare U1-animista-L16.json. In Forma verificare una sola voce per Forma di Animale, Forma Volante e Forma di Mostruosità. Mettere come primaria Lurker in Devouring Dark. Al posto di Forma della Foresta Oscura appare Forma Oscura Divorante. Togliere Stalker in Darkened Boughs, scendere al 15° e risalire al 16°. Forma di Mostruosità sparisce e torna. Confrontare prima e dopo l'apertura della linguetta il libro e gli slot dell'apparizione, che restano uguali.
- B2. Ricaricare U1-animista-L16.json. Forma → Forma della Foresta Oscura → Forma di Mostruosità, grado 8. È disponibile solo Fenice. Attivarla e riaprire la scheda, verificare i Colpi Becco e Sperone. Terminare e scegliere Orso, attesi 50 round. Nella stessa famiglia al 15° sparisce la fenice, all'8° manca Forma Elementale, al 2° resta solo Forma Minuscola. Al 16° tornano anche pipistrello e uccello.
- B3. U1-affondo-L17.json, aprire il tiro per colpire e leggere Affondo. Sulla Spada d'Arme carta 3 m e nota 4,5 m, sulla Spira d'Aspide carta 4,5 m e nota 6 m. In EN rispettivamente 10/15 e 15/20 piedi.
- B4. O3S2-esemplare-lama-fluente-L12.json. Tenere Oro Compiacente impresso in Gleaming Blade, scintilla attiva. Legare una spada con tratto personale reach-10. In Colpi verificare una sola Portata 4,5 m (15 piedi). Spostare la scintilla, torna a 3 m (10 piedi). Ripetere con la Spira d'Aspide originale, attesi 4,5 m con scintilla e 3 m senza.
- B5. Q19b-investigatore-L9.json → Azioni → Seguire una Pista. Atteso «Esplorazione · 1 min» / «Exploration · 1 min» senza icona azione. Filtrare 1 azione, la riga sparisce. Azzerare il filtro e confrontare con Sfoglia. Per le altre attività cercare i nomi della tabella in Sfoglia e verificare tempi o assenza di icona. In stampa nessun costo 1.
- B7. Con qualsiasi scheda, ad esempio U1-affondo-L17.json, aprire il bestiario, Argyrzei, Manifest Silver Blade. In IT leggere «spada bastarda poderosa di ferimento +1 d'argento». EN invariato.
- B8. N259-guerriero-materiale-senza-grado-L8.json, zaino, «Spada d'Arme (Ferro Freddo di qualità bassa)». Nell'editor di un materiale verificare «Qualità bassa», «Qualità standard», «Qualità alta». In Sfoglia e negozio cercare «Sfera in Lega (Alta Qualità)», attesa «Sfera in Lega (di qualità alta)». In EN cercare Alloy Orb (High-Grade).
## Non verificato
Browser escluso dal brief. Nessun CSS modificato. Suite completa, audit e build non eseguiti. Le varianti Classe Doppia e Archetipo Gratuito sono fuori ambito. Il cambio di forma durante Mantenere resta manuale, terminando e riattivando la forma il contatore riparte e il giocatore deve tenere conto del tempo già trascorso.
## Decisioni richieste
Nessuna. Per Assume a Role è utile vedere anche i 10 minuti abituali, mantenendo il riferimento a Impersonare per le eccezioni. Per il materiale la qualità standard è esplicita nella resa italiana solo quando risolta.
## Lezione nuova / Candidato strumento
Un controllo per ID che metta a confronto le occorrenze inglesi di low-, standard- e high-grade con le tre forme italiane segnalerebbe anche descrizioni nuove con sinonimi non ancora inclusi nel glossario.

# BRIEF T: un solo nome italiano per privilegi e talenti («Riflessi Evasivi»)

## Esito

Fatto. Branch `claude/fix-riflessi-evasivi` da `origin/lavoro/migliorie-6` (b21625187).

## File e comportamento

File cambiati rispetto a `origin/lavoro/migliorie-6`: `translations.ts`, `i18n/feats.it.json`, `classFeatureNamesIt.ts`, `classSpecializationDescriptionsIt.ts`, `nomiPrivilegiTalentiParita.test.ts` (in `src/data/`); `InvestigatorModal.tsx`, `ThaumaturgeModal.tsx`, `components/browse/fixQa3Labels.test.ts`; `utils/fighterStanceSystem.ts`; `i18n/glossario-vietati.json`, `i18n/glossarioVietati.test.ts`; `scripts/test-guardie.mjs`; `docs/GLOSSARIO-IT.md`, `docs/MAPPA-APP.md` e questo report.

- «Evasive Reflexes» è «Riflessi Evasivi» ovunque. La forma «Riflessi Elusivi» stava solo in `src/data/translations.ts`; descrizioni e `feats.it.json` non la citavano.
- La stessa forma si leggeva anche nella capacità omonima di una creatura (Naiad Water Defender), che prende il nome dalla tabella dei talenti (`abilityNameIt` in `summonLocalization.ts`): ora è corretta anche lì, con un'asserzione nella guardia.
- `docs/MAPPA-APP.md` (§2.11): aggiunta la riga sull'ordine di ricerca dei nomi di privilegi e talenti.
- Glossario: riga in `docs/GLOSSARIO-IT.md`; regola `riflessi-elusivi` in `src/i18n/glossario-vietati.json`.
- Guardia nuova `src/data/nomiPrivilegiTalentiParita.test.ts` (in `test:guardie`): confronta `classFeatureNamesIt`, le sei tabelle dei talenti di `translations.ts`, `ancestryFeatureTranslations` e i nomi di `feats.it.json`.

La guardia ha trovato **62 chiavi** con due nomi diversi. Nel primo giro ne ho corrette 8 (Evasive Reflexes e 7 refusi o residui); nel secondo ho applicato le **54** decise dal coordinatore (2026-12-10), più Unlimited Demesne = «Dominio Illimitato». `DA_DECIDERE` è vuoto.

**Un'eccezione:** per Lifeblood's Call la mia proposta era «Richiamo della Linfa Vitale», ma la forma che scartavo, «Richiamo del Sangue Vitale», è approvata dall'utente (`docs/report/proposte-nomi-fix.md` D11, 2026-11-28): ho tenuto quella, ora uguale nelle due tabelle. Nel grep su glossario e nomi approvati nessun'altra forma scartata risulta approvata.

### Corrette

| Inglese | Prima (scartata) | Ora | Motivo |
|---|---|---|---|
| Evasive Reflexes | Riflessi Elusivi | Riflessi Evasivi | brief |
| Empiricist's Eye | Ochio dell'Empirista | Occhio dell'Empirista | refuso (anche nella finestra dell'Investigatore) |
| Make 'Em Sweat | Fagli Sudare | Falli Sudare | errore di grammatica (anche nella finestra) |
| Scalpel's Point | Punto del Bisturi | Punta del Bisturi | refuso (anche nella finestra) |
| Ranger's Bramble | Rovere del Ranger | Rovo del Ranger | rovere è la quercia; l'incantesimo omonimo è già «Rovo» |
| Thaumaturge's Investiture | Investitura Taumaturgo | Investitura del Taumaturgo | manca la preposizione (anche nella finestra) |
| Armiger's Protection | Protezione dell'Armiger | Protezione dell'Armigero | glossario: Hellknight Armiger = armigero |
| Hellbreaker's Resolve | Determinazione dell'Hellbreaker | Determinazione dello Spezzainferno | parola rimasta in inglese; le organizzazioni si traducono e l'app usa già «Spezzainferno» |

Armiger e Hellbreaker cambiano solo `feats.it.json`: a schermo si leggeva già la forma giusta.

### Decise e applicate (54)

La colonna «Proposta» è quella applicata, salvo Lifeblood's Call. Le altre colonne dicono com'erano le tabelle prima: «A schermo» era la tabella che vinceva (per i talenti `translations.ts` su `feats.it.json`; per i privilegi di classe quasi ovunque `classFeatureNamesIt`, ma `sourceNameLabel.ts` e `MyAllyOffersSection` guardano prima la tabella dei talenti).

**Privilegi di classe (15)**

| Inglese | Privilegi | Talenti | Proposta |
|---|---|---|---|
| Advanced Design | Progetto Avanzato | Design Avanzato | Progetto Avanzato |
| Earned Resilience | Resilienza Conquistata | Resilienza Guadagnata | Resilienza Conquistata |
| Grave Spells | Incantesimi Sepolcrali | Incantesimi sepolcrali | Incantesimi Sepolcrali. `fixQa3Labels.test.ts` fissa la minuscola: va aggiornato insieme |
| Greater Rogue Reflexes | Riflessi del Ladro Maggiori | Riflessi del Ladro Superiori | Maggiori. Vedi la nota su «Greater» |
| Greater Runic Optimization | Ottimizzazione Runica Maggiore | Ottimizzazione Runica Superiore | Maggiore. Vedi la nota su «Greater» |
| Light Armor Expertise | Esperienza con le Armature Leggere | Esperienza con Armature Leggere | con le Armature Leggere |
| Light Armor Mastery | Maestria con le Armature Leggere | Maestria nelle Armature Leggere | con le Armature Leggere |
| Master Tricks | Trucchi Maestri | Trucchi da Maestro | Trucchi Maestri (come Colpi Maestri) |
| Mastery of Life and Death | Maestria su Vita e Morte | Padronanza di Vita e Morte | Padronanza di Vita e Morte |
| Mental Wards | Difese Mentali | Protezioni Mentali | Difese Mentali |
| Necromancer Spellcasting | Incantesimi del Necromante | Lancio di Incantesimi del Necromante | Incantesimi del Necromante (come le altre classi) |
| Perception Legend | Leggenda in Percezione | Leggenda della Percezione | in Percezione |
| Perception Mastery | Maestria in Percezione | Maestria nella Percezione | in Percezione |
| Undead Lore | Conoscenza dei Non Morti | Conoscenza Non Morta | Conoscenza dei Non Morti |
| Undying Resilience | Resilienza Imperitura | Resilienza Immortale | Resilienza Imperitura |

Nota su «Greater»: il glossario dice Greater = Superiore (rune, gradi del Credo, famiglie del bestiario), ma `classFeatureNamesIt` usa «Maggiore» in 12 privilegi e «Superiore» in 3. Decisione del coordinatore: la famiglia dei privilegi resta com'è (Riflessi del Ladro Maggiori, Ottimizzazione Runica Maggiore) e non si uniforma in questa PR.

**Talenti (39)**

| Inglese | A schermo | feats.it.json | Proposta |
|---|---|---|---|
| Ally's Shelter | Rifugio dell'Alleato | Riparo dell'Alleato | a schermo |
| Ancestor's Rage | Furia dell'Antenato | Rabbia dell'Antenato | a schermo |
| Azaersi's Roads | Le Strade di Azaersi | Strade di Azaersi | a schermo |
| Calaca's Showstopper | Spettacolo della Calaca | Numero Straordinario della Calaca | feats.it.json |
| Can't Fall Here | Qui Non Cadi | Qui Non Posso Cadere | a schermo (lo si dice all'alleato) |
| Caretaker's Restoration | Restauro del Custode | Ristoro del Custode | a schermo (ripara un oggetto) |
| Clan's Edge | Filo del Clan | Vantaggio del Clan | a schermo |
| Companion's Cry | Urlo del Compagno | Grido del Compagno | feats.it.json |
| Conductor's Redirection | Deviazione del Conduttore | Reindirizzamento del Conduttore | a schermo |
| Ember's Eyes | Occhi di Brace | Occhi della Brace | a schermo |
| Everyone's a Suspect | Tutti sono Sospetti | Tutti Sono Sospettati | feats.it.json |
| Fane's Fourberie | Fourberie di Fane | Furfanteria di Fane | feats.it.json |
| Harbinger's Caw | Gracidio del Presagio | Gracchio dell'Araldo | feats.it.json (il gracidio è della rana; il talento è del tengu) |
| Healer's Halo | Aureola del Guaritore | Alone del Guaritore | a schermo |
| Jotun's Restoration | Restauro del Jotun | Ristoro del Jotun | a schermo (come Restauro del Custode) |
| Liberty's Devotion | Devozione alla Libertà | Devozione della Libertà | a schermo |
| Lifeblood's Call | Richiamo della Linfa Vitale | Richiamo del Sangue Vitale | **feats.it.json** (approvata dall'utente) |
| Maiden's Mending | Riparazione della Fanciulla | Guarigione della Fanciulla | feats.it.json (dà PF temporanei) |
| Mobile Shot Stance | Posizione del Colpo in Movimento | Posizione del Tiro Mobile | feats.it.json |
| Morrigna's Spider Affinity | Affinità dei Ragni di Morrigna | Affinità col Ragno della Morrigna | «Affinità coi Ragni della Morrigna» (terza forma: morrigna è un tipo di creatura) |
| Nosoi's Mask | Maschera di Nosoi | Maschera del Nosoi | feats.it.json (tipo di creatura) |
| Olethros's Decree | Decreto di Olethros | Decreto dell'Olethros | feats.it.json |
| Pirate's Pet | Animale da Compagnia del Pirata | Animale del Pirata | a schermo |
| Reel 'Em In | Tirali Dentro | Tirali a Te | feats.it.json |
| Scout's Warning | Avviso dell'Esploratore | Avvertimento dell'Esploratore | a schermo |
| Shoki's Argument | Argomento di Shoki | Argomento dello Shoki | feats.it.json (tipo di creatura) |
| Stella's Stab and Snag | Pugnalata e Presa di Stella | Pugnalata e Strappo di Stella | feats.it.json |
| Stonemason's Eye | Occhio del Muratore | Occhio dello Scalpellino | feats.it.json |
| Storm's Lash | Frusta della Tempesta | Frustata della Tempesta | a schermo |
| Tangle-Tongue's Wit | Arguzia della Lingua Aggrovigliata | Arguzia della Lingua Intricata | a schermo |
| That's Odd | È Strano | Strano | È Strano (già nelle descrizioni e nella finestra) |
| Thaumaturge's Demesne | Demanio Taumaturgo | Dominio del Taumaturgo | Dominio del Taumaturgo, e con lui Unlimited Demesne = «Dominio Illimitato» (oggi «Demanio Illimitato») |
| The Moon Weaver's Art | L'Arte del Tessitore di Luna | L'Arte della Tessitrice della Luna | a schermo |
| This is What it's Like to Die | Così Si Muore | Ecco Com'è Morire | feats.it.json |
| Tomb-Watcher's Glare | Sguardo del Guardiano della Tomba | Sguardo del Custode delle Tombe | a schermo |
| True Dragon's Flight | Vero Volo del Drago | Volo del Vero Drago | feats.it.json (è il drago a essere «vero») |
| Warden's Boon | Benedizione del Guardiano | Dono del Guardiano | «Dono del Custode» (terza forma: per il Ranger warden = Custode) |
| Wolf in Sheep's Clothing | Lupo in Vestiti di Pecora | Lupo in Veste di Pecora | feats.it.json |
| Yamaraj's Grandeur | Grandezza di Yamaraj | Grandiosità dello Yamaraj | feats.it.json (tipo di creatura) |

Allineati insieme alle tabelle:

- copie scritte a mano: `InvestigatorModal.tsx` (Tutti Sono Sospettati), `ThaumaturgeModal.tsx` (Dominio del Taumaturgo, Dominio Illimitato), `fighterStanceSystem.ts` (Posizione del Tiro Mobile);
- descrizioni che citavano il nome vecchio: «Progetto Avanzato» nell'innovazione arma dell'Inventore (`classSpecializationDescriptionsIt.ts`), «È Strano» e «animale da compagnia del pirata» in `feats.it.json`;
- Grave Spells: `fixQa3Labels.test.ts` ora fissa «Incantesimi Sepolcrali» per il nome del privilegio. Le etichette di categoria del Necromante (`it.ts`) e il testo corrente restano «incantesimi sepolcrali»: le parole decise dall'utente il 2026-11-13 non cambiano.

Il glossario ha le righe «decisione del coordinatore 2026-12-10». La guardia fissa i 63 nomi decisi (`PRIVILEGI_DECISI`, `TALENTI_DECISI`); una divergenza nuova la rende rossa.

## Terzo giro: rilievi del QA finale sul Ladro

| Rilievo | Prima | Ora |
|---|---|---|
| FL4 | scelta nel piano «Specializzazione — scelta» (EN «Racket — choice») | «Racket — scelta», come la finestra (`classSpecializations.ts`). Era l'unica classe con l'etichetta generica: le altre 26 voci di tipo hanno un nome proprio |
| FL-B2 | spunta sull'arma «… Paralizzato (solo colpo critico) (CD 31) [Solo sul colpo critico]» (anche in EN) | solo il marcatore «[Solo sul colpo critico]» / «[Only on a critical hit]»; l'elenco nella finestra del Ladro usa lo stesso marcatore |
| FL-B3 | «Attacco furtivo», «Bonus ladro» | «Attacco Furtivo», «Bonus Ladro» (linguetta, titoli, blocco) |

Con FL-B3 ho messo la maiuscola anche alle altre scritte «Attacco furtivo» con la sola A maiuscola e a due frasi della finestra: `rogue.sneakAttackDamage`, i due suggerimenti del Vendicatore (`it.ts`), la spunta «Attacco Furtivo (incantesimo)», la nota di Attaccante del Terrore e la descrizione del Vendicatore in `rogueRacket.ts`.

**«Riflessi Elusivi»**: non compare più nei testi dell'app. Resta solo dove serve a vietarlo o a raccontarlo: regola del glossario, i due test che la provano, un commento in `test-guardie.mjs` e questo report.

**Verifica nel browser** (server di sviluppo, personaggi di prova poi tolti), a 1440 e 375, in italiano e inglese: riga del Racket sotto la seconda classe (Guerriero + Ladro); finestra del Ladro (linguetta, titolo, blocco bonus, elenco delle debilitazioni) e spunta sull'arma (Ladro di 12° con Debilitazione Critica). Nessuno scorrimento orizzontale a 375 e nessun errore in console alla fine.

Aggiornata la nota della fixture QA `qaFixturesF.ts`, che dà l'atteso della spunta. I due seguiti segnalati qui (minuscole e condizione ripetuta) sono chiusi nel quarto giro.

File aggiunti a quelli sopra: `data/classSpecializations.ts`, `i18n/it.ts`, `RogueModal.tsx`, `utils/rogueDebilitations.ts`, `rogueManualTicks.ts`, `rogueRacket.ts`, `rogueSneakAttack.ts`, `RogueModal.senzaRacket.dom.test.tsx`, nuovo `components/common/rogueTestiQaFinale.test.tsx`.

## Quarto giro: «Attacco Furtivo» nei testi e condizioni ripetute

**Maiuscole.** La regola del glossario (riga 22) vale anche nelle frasi: il repo aveva già 43 «Attacco Furtivo» nelle descrizioni. Corrette le 35 occorrenze minuscole (descrizioni di privilegi, racket, talenti, un'azione, testi di nove file di creature, la mappa di `monsterTextIt.ts`, l'etichetta dell'icona). Regola `attacco-furtivo-minuscolo` nel glossario, con test anche sulle due tabelle che la scansione non legge.

**Condizione una volta sola.** La riga di una spunta aggiunge da sé «(solo se: …)» e «[Solo sul colpo critico]»: ho tolto dalle etichette solo la parte ripetuta, senza toccare `conditions` e `critical`. Le righe, in italiano:

| Spunta | Ora |
|---|---|
| Specializzazione critica del Ladro | «Specializzazione critica [Solo sul colpo critico] (solo se: Impreparato)» |
| Attaccante del Terrore (ripetizione nel testo dell'effetto) | «il bersaglio è Impreparato contro i tuoi attacchi (…) Attaccante del Terrore (solo se: bersaglio Spaventato)» |
| Fodero d'Ombra | «Fodero d'Ombra: +1 spirituale (solo se: il bersaglio è Impreparato)» |
| Margine del Tumulo | «Margine del Tumulo: +N spirituale (solo se: …metà dei suoi Punti Ferita massimi)» |
| Arco Infallibile | «Arco Infallibile: 2d4 invece di 2 [Solo sul colpo critico]» |
| Inquieto come la Marea | «Inquieto come la Marea: danni da schizzo (+1 contundenti) [Solo sul colpo critico]» |
| Crudeltà Sgargiante (quattro spunte) | «Crudeltà Sgargiante (solo se: Bersaglio con almeno N condizioni)» |
| Liberarsi (nome ripetuto dentro la condizione) | «Liberarsi (Fasce di Prigionia) (solo se: Fuggire)» |

**Registro dei tiri.** Il registro legge `name`, non l'etichetta della spunta: la Specializzazione critica vi usciva in inglese («Critical Specialization», anche prima di questo giro). Aggiunto `nameIt` a questa e a Crudeltà Sgargiante, che nel registro tiene il numero di condizioni. Le etichette base e condizionale di Fodero d'Ombra e Margine del Tumulo restano distinte: i valori non coincidono mai.

In inglese cambiano allo stesso modo le etichette degli ikon, di Inquieto come la Marea e di Attaccante del Terrore; le altre non ripetevano. Aggiornati gli attesi che fissavano il testo vecchio (`exemplarImmanence.test.ts`, `exemplarImmanence.sourceIt.test.ts`, `qaFixturesO3S2.ts`, la ricetta in `ricette-qa-ondata3.md`).

**Come le ho cercate:** scansione delle etichette generate dai talenti, dalle fixture QA e dagli ikon, confrontate con la condizione resa, più la lettura a mano delle spunte con testo d'effetto. Non è una prova che non ce ne siano altre.

**Spunte generate dai dati:** il nome ripetuto dentro la condizione si chiude nel quinto giro (sotto). «Furtività Potente (solo se: Attacco Furtivo)» nomina l'Attacco Furtivo anche nel testo dell'effetto, che dice una cosa diversa.

**Verifica nel browser** (personaggi di prova poi tolti), a 1440 e 375: Ladro in italiano (1440 e 375) e inglese (1440); Fodero d'Ombra e Inquieto come la Marea a 1440 in italiano e inglese; Crudeltà Sgargiante in inglese a 1440 e in italiano a 375. Margine del Tumulo, Arco Infallibile e Liberarsi solo nel test che rende la riga. Registro dei tiri provato a 800 di larghezza, tirando il danno critico del Ladro: «(Specializzazione critica)».

## Quinto giro: condizione uguale al nome e Arma Avvelenata

**Regola generale** (`formatRollAtoms`, `utils/rollAtomLabel.ts`): se il testo di una condizione semplice (senza prefisso «x:») è uguale al nome mostrato sulla riga (senza badare a maiuscole e spazi), non si scrive; se era l'unica, sparisce anche «(solo se: …)». Il nome mostrato lo passano spunte, pannello situazionale e tasti dei danni persistenti. Restano scritte le condizioni con prefisso e le alternative di un «o»: toglierle cambierebbe la condizione. La regola confronta il testo reso, quindi le due lingue possono differire: «Arma delle False Ferite» perde la ripetizione solo in italiano (in inglese resta «Weapon Of False Illusions», che è un'altra frase), «Strange Script» solo in inglese (in italiano nome e condizione sono scritti diversamente).

**Lasciate come sono** (la condizione dice qualcosa in più del nome):

- «Parola Verace (solo se: stessa lingua e Parola Verace)»: serve l'incantesimo omonimo.
- «Attrezzi da Ladro (Occultabili) (solo se: … Attrezzi da Ladro (Occultabili))»: il +1 vale solo per nascondere proprio quegli attrezzi.
- «Debilitazioni Precise (solo se: Bersaglio marcato: Debilitazioni Precise)»; stessa forma «Bersaglio marcato: …» in Strategia di Montagna, dove è un'alternativa.
- «Azione: …» in Ingegnerizzare a Ritroso, Danza dell'Intercessione e Disonanza Divina.
- «Magia del Sangue attiva (1 round)», «Stagione corrente (Scialle delle Stagioni)».
- «attivi Il Gufo», «col Kit del Cacciatore di Bufale», «riparazione col Kit di Manutenzione del Cavaliere», «suoni qualcosa di diverso dal Liuto Rifiutato».

**Arma Avvelenata:** condizione «veleno da ferita» (`situational.situation.injury-poison`; il glossario ha il tratto Injury = «Da ferita»); inglese «injury poison». Anche il registro dei tiri scriveva «(1d4 poison)» in italiano: aggiunto `nameIt`, con le maiuscole del nome del talento («Arma Avvelenata», prima «Arma avvelenata» sulla spunta e nella riga «veleni rimasti» della finestra del Ladro).

**Verifica nel browser** (Ladro di prova poi tolto): italiano a 1024 e 375, inglese a 1024: «+1 Spaventapasseri», «+1d4 Arma Avvelenata (1d4 veleno) (solo se: veleno da ferita)», «+1d4 Poison Weapon (only if: injury poison)»; registro del danno a 375: «(+1d4 Arma Avvelenata (1d4 veleno))». Il pannello situazionale e i tasti persistenti non sono stati guardati: nessuna riga di prova con nome uguale alla condizione.

## Comandi eseguiti (con risultato)

Quinto giro:

- Prima dei fix: `spunteNomeComeCondizione.test.tsx` 3 rossi, poi il caso del registro dei tiri rosso.
- Dopo: 68 file che usano formattatore o spunte, 3450 test verdi e 30 saltati; cicli di import e audit degli interruttori 14 file verdi; glossario, parità e fixture 10 file verdi.
- `check:delegato --base origin/lavoro/migliorie-6`: verde.
- Revisione: 0 alte, 0 medie, 1 bassa (B1, spazio mancante in `rogueDebilitations.ts`), corretta in `68de4704b`.
- `test:guardie` (senza `--skip-audit`) su `68de4704b`, dopo il via del coordinatore: **tutto verde in 582 s** (86 + 12 + 3 file). Dopo è cambiato solo questo report.
- Audit `testoIt`, `testoItEn`, `k10Matrix`, `k16Occorrenze*` su `896a880c2` (config degli audit, `maxForks=2`, 405 s): 7 file verdi e 1 rosso, 41 test verdi, 1 rosso, 4 saltati. Nessun elenco noto da abbassare. Il rosso è l'inventario di `testoIt.audit`: `GMDeleteConfirm.tsx` non è montato né in `NON_MONTATI`. **Non dipende da questo ramo**: il componente viene da `4b404c5f6` (2026-12-08), già nella base, e non è stato corretto qui.

Quarto giro:

- Prima dei fix: guardia del glossario 2 rossi; `spunteCondizioneUnaVolta.test.tsx` 6 rossi, poi il caso di Attaccante del Terrore rosso.
- Dopo: 39 file pertinenti, 3009 test verdi e 30 saltati; dopo Attaccante del Terrore 15 file del Ladro e glossario, 142 verdi.
- `check:delegato --base origin/lavoro/migliorie-6`: verde (area, `tsc -b`, lint su 28 file, fixture QA, 12 file di test).
- `test:guardie` (senza `--skip-audit`) su `0e692cde8`: tutto verde in 686 s. Dopo sono cambiati registro dei tiri e Liberarsi (test visti rossi), quindi ripetuti su `1c18d6046`: `check:delegato` verde e `test:guardie` **tutto verde in 508 s** (86 + 12 + 3 file). Dopo è cambiato solo questo report.
- Il test del registro dei tiri passava da solo e falliva in gruppo (lingua attiva rimasta da un altro file): corretto azzerandola; 33 file, 497 test verdi due volte, e 34 file in un solo worker. Lezione nuova: `docs/lezioni/test-tipi-lint.md` — `getStoredLanguage()` preferisce la lingua attiva di modulo a `localStorage`: nei test `setActiveLanguage(null)`.

Terzo giro:

- Test nuovi prima del fix: 4 rossi. Dopo: 53 file pertinenti, 540 test verdi (compresi i cinque rimasti in sospeso dal secondo giro).
- `check:delegato --base origin/lavoro/migliorie-6`: verde (area, `tsc -b`, lint su 18 file, fixture QA, 8 file di test).
- `test:guardie`: lanciato nel quarto giro, sopra.

Giri precedenti:

- Guardia nuova prima delle correzioni: rossa, 62 divergenze.
- 19 file di test pertinenti (guardia, glossario, finestre di Investigatore e Taumaturgo, Armiger, tiri salvezza, nomi duplicati, nomi nei testi): 216/216 verdi, prima dell'ultima correzione (Punta del Bisturi); poi ripetuti guardia, glossario, finestre e nomi duplicati: 80/80 verdi.
- `check:delegato --base origin/lavoro/migliorie-6`: verde (area, `tsc -b`, lint, fixture QA).
- test:guardie, primo giro: non lanciato, il brief chiedeva di scrivere prima al coordinatore (sul PC gira il QA). Il `check:delegato` qui sopra è anch'esso del primo giro.

Secondo giro (dopo le 54 decisioni):

- 66 file di test pertinenti ai nomi cambiati: 2285 verdi, 1 saltato. Dopo questo giro sono cambiate solo due frasi in `feats.it.json` («È Strano», «animale da compagnia del pirata»), glossario e report.
- `test:guardie`: avviato e **fermato a metà** su richiesta del coordinatore (pausa durante il QA): nessun esito.
- `check:delegato`: **non lanciato** sul secondo giro (pausa).
- Test non ancora lanciati, dell'area toccata: `gunslingerFighter.activeFeats`, `inventorWeapon`, `InventorModal.trattiIt.dom`, `SituationalEffectsPanel.myOffers`, `sf2Qa2R2`.

## Checklist

1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì, cambiano solo nomi italiani.
3. Nomi inglesi nell'interfaccia italiana: sì, tolto «Hellbreaker» da un nome.
4. Slug e `_id`: n.a., le tabelle hanno per chiave il nome inglese.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, i rilievi del Ladro verificati a 1440 e 375 in italiano e inglese; le copie dei nomi nelle altre finestre in «Da ricontrollare».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi dall'uscita della guardia.
11. Regola dal manuale: n.a., solo traduzioni.
12. Advisor: sì, otto consultazioni (due nel primo giro, una nel secondo, una nel terzo, due nel quarto, due nel quinto).
13. Estensione ad altri oggetti: sì, una riga per ogni nome corretto.
14. Test di tutta l'area: sì, cercati con grep i nomi e gli slug toccati.
15. Tutte le strade dello stesso dato: sì, cercati i nomi vecchi in tabelle, descrizioni, finestre e test.
16. Collisioni e doppioni: sì, `nomiDuplicati` verde.

Altri lettori controllati: `getClassFeatureNameIt`, `getContentNameIt('feat')`, `sourceNameLabel.ts`, `MyAllyOffersSection`, `summonLocalization.ts`, copie `nameIt` delle finestre di Investigatore e Taumaturgo. Cercate le forme vecchie in tutto il repo: «Protezione dell'Armiger» resta nella nota di una fixture QA (`qaFixturesO3S4.ts`) e in due titoli di `docs/report/ricette-qa-ondata3.md`; non sono testi dell'app e il resto delle ricette usa già «Armigero».

Advisor: due consultazioni. La seconda ha fatto correggere le righe per il browser, aggiungere il test sulla capacità della creatura e la riga in MAPPA-APP. La prima ha fatto leggere `feats.it.json` dal file nella guardia, controllare il nome della capacità della creatura e lasciare «da decidere» le maiuscole di Grave Spells e la famiglia «Greater». Per Falli, Investitura e Hellbreaker consigliava di elencarli: li ho corretti perché il grep non ha trovato altri testi che li citano.

## Test visti rossi prima del fix

- Quinto giro: `spunteNomeComeCondizione.test.tsx` › «un atomo uguale al nome mostrato sparisce», «Spaventapasseri: il nome una volta sola», «Arma avvelenata: la condizione è in italiano», «anche il registro dei tiri è in italiano», «Attrezzi da Ladro occultabili» (rosso contro la prima versione della regola). Gli altri quattro casi fissano ciò che non deve cambiare e passavano già.
- Quarto giro: `glossarioVietati.test.ts` › «nessun termine vietato…» e «Sneak Attack = «Attacco Furtivo»…»; tutti i sette casi di `spunteCondizioneUnaVolta.test.tsx`.
- Terzo giro: `rogueTestiQaFinale.test.tsx` › FL-B2 in italiano e in inglese, FL4 in italiano; `RogueModal.senzaRacket.dom.test.tsx` › «italiano: «Attacco Furtivo» su linguetta e titolo…».

- `src/data/nomiPrivilegiTalentiParita.test.ts` › «Evasive Reflexes si legge «Riflessi Evasivi» sia come privilegio sia come talento» e › «nessuna divergenza fuori dall'elenco» (primo giro).
- `src/i18n/glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist» (regola nuova su `translations.ts`).
- Secondo giro, con `DA_DECIDERE` svuotato e prima di cambiare i nomi: `nomiPrivilegiTalentiParita.test.ts` › «i privilegi decisi si leggono uguali…», «i talenti decisi si leggono con il nome deciso», «nessuna divergenza…» e il caso di Grave Spells in `src/components/browse/fixQa3Labels.test.ts`.

## Da ricontrollare nel browser

I rilievi del QA finale sono verificati (sopra). Restano non provati nel browser i nomi dei primi due giri: le tabelle sono coperte dai test, le righe sotto riguardano le copie scritte nelle finestre, in italiano:

- Fixture `Q19b-investigatore-L9.json`, finestra dell'Investigatore, elenco dei talenti: livello 1 «È Strano», livello 4 «Punta del Bisturi», livello 12 «Occhio dell'Empirista» e «Falli Sudare», livello 20 «Tutti Sono Sospettati».
- Fixture `Q21b-taumaturgo-L17.json`, finestra del Taumaturgo, elenco dei talenti: livello 10 «Investitura del Taumaturgo», livello 12 «Dominio del Taumaturgo», livello 18 «Dominio Illimitato».
- Guerriero con Mobile Shot Stance, finestra del Guerriero, posizioni: «Posizione del Tiro Mobile».
- Quinto giro: pannello situazionale e tasti dei danni persistenti (non guardati nel browser); finestra del Ladro, «Arma Avvelenata: veleni rimasti».

## Non verificato

- Quinto giro: gli audit che leggono il formattatore sono stati lanciati solo in modo normale, senza `AUDIT_FULL=1`.
- Suite completa, `audit:effects`, `test:isolated` (a parte i tre file di `test:guardie`), build: li fa il coordinatore. Con la mappa di `monsterTextIt.ts` cambiata, i test isolati che leggono le creature non sono stati lanciati; il grep non trova attesi in minuscolo.
- La guardia non copre le copie `nameIt` scritte dentro le finestre di classe né gli omonimi tra categorie diverse (talento, incantesimo, azione). Le copie diverse trovate con uno script nello scratchpad sono allineate.

## Candidato strumento

I nomi dei talenti sono ricopiati a mano nelle finestre di classe (`{ name, nameIt }` in `InvestigatorModal.tsx`, `ThaumaturgeModal.tsx` e simili): i refusi corretti qui erano doppi. Una guardia che confronti quelle copie con `getContentNameIt('feat', name)`, o finestre che leggano da lì, chiuderebbe il buco.

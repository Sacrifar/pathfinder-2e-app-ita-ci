# Revisione PR #590: testi italiani e rune dal QA n256 (R2, FL1-5, 7-9, 12, 13)

Branch `claude/fix-qa-n256-testi`, testa `2f2e1c511`, base `dacbb1711`. Revisione in sola lettura: diff, report del delegato, manuali (GM Core, Treasure Vault, Lost Omens Grand Bazaar e Ancestry Guide, Dark Archive Remastered).

**Esito: 0 alte, 0 medie, 1 bassa.**

## Punti richiesti

### 1. Rune dell'armatura: tutte fedeli, anche quelle che il delegato aveva controllato solo su Foundry
| runa | fonte | esito |
|---|---|---|
| Ombra (+1/+2/+3 Furtività) | GM Core, «SHADOW RUNE 5+» | giusta |
| Scivolosità (+1/+2/+3 Acrobazia per Liberarsi e Stringersi) | GM Core, «SLICK RUNE 5+» | giusta |
| Invisibilità (1 azione, concentrazione, 1 al giorno; Superiore 3 al giorno; Invisibilità di 2° rango per 1 minuto) | GM Core, «INVISIBILITY RUNE 8+» | giusta |
| Fortificazione (prova semplice CD 17 / 14 su un colpo critico, Volume +1) | GM Core, «FORTIFICATION RUNE 12+» | giusta (Forza: vedi sotto) |
| Pronto (leggera 1 azione, media o pesante 2 azioni; Superiore: qualsiasi armatura con 1 azione) | GM Core, «READY RUNE 6+» | giusta |
| Alato (2 azioni, 1 all'ora, volo pari a 7,5 m o alla Velocità sul terreno se minore, 5 minuti; Superiore: le ali restano finché non le Interrompi) | GM Core, «WINGED RUNE 13+» | giusta |
| **Emostatico** (CD 12, o 7 con un aiuto; Superiore CD 10, o 5) | Grand Bazaar, «STANCHING RUNE 5+» | giusta |
| **Planante** (1 azione, concentrazione; scendi di 1,5 m e avanzi fino a 7,5 m; resti in aria se hai planato nel turno) | Treasure Vault (Remastered), «GLIDING RUNE 8» | giusta |
| **Volo** (bonus di oggetto di 3 m alla Velocità di volo; reazione, comando, entro 18 m: Atterraggio Dolce) | Ancestry Guide, «SOARING RUNE 14» | giusta |

- Nel manuale Volo dice *feather fall*, il nome pre-Remaster di Gentle Landing. «Atterraggio Dolce» è il nome dell'app in `spells.it.json:694`, quindi va bene.
- Nella runa dello scudo cambia solo la forma, ora «tiri salvezza su Riflessi». La runa resta `unsupported` e non compare.
- **Forza della Fortificazione: è giusto mostrare «+1».** GM Core scrive che la Forza richiesta aumenta «by 2». È il testo pre-Remaster rimasto: lì la Forza era un *punteggio*, e +2 al punteggio equivale a +1 al modificatore. Nel Remaster la Forza richiesta dell'armatura è un modificatore (per esempio «Forza +3»), e Foundry usa +1. Il testo dell'app dice «la Forza richiesta … aumenta di 1»: corretto e coerente con come l'app mostra la Forza delle armature.
- **Nota, non un rilievo.** Il Volume e la Forza della Fortificazione non entrano nei calcoli (nessun lettore fuori dalla descrizione). Non era nel brief, e il testo lo dice al giocatore.

### 2. «CD su …» e guardia: nessun falso positivo, nessuna forma rotta
- **Le regole nuove** in `formeTestiIt.test.ts:66-69`:
  - `(prov[ae]|tir[oi]) (di|della) (Tempra|Riflessi|Volontà)` più una lettera negativa dopo;
  - `CD (Tempra|Riflessi|Volontà)`.
- **Non toccano le forme giuste:** «tiri salvezza su», «CD su», «CD di classe». C'è anche un test di protezione (righe 137-141).
- **Le sostituzioni lette tutte.** Tra le altre:
  - le chiavi `gm.*DC` e `gmCheat.combat.target.*Dc`;
  - «alla tua CD su Riflessi per evitare di essere Disarmato»;
  - «contro la CD su Tempra del bersaglio»;
  - «pari alla CD su Volontà, CD Diplomazia…»;
  - «ai tiri salvezza su Volontà contro gli effetti con il tratto acqua».

  Nessuna parola persa né doppiata.
- **Ricerca sul branch** di altre forme fuori dalla guardia (`CD di/della/dei X`, `salvezza di X`, `prova di X`): resta solo `src/audit/ruleCoverage.json:111` («CD di Tempra o Riflessi»). È una nota dell'audit, non un testo dell'app.

### 3. FL12 «ascendenza» → «stirpe»: corretto
- **Casi cambiati.** Li ho letti tutti nel diff: sono tutti il termine di gioco.
  - Esempi: «talento di stirpe», «la tua stirpe», «stirpi comuni», «membro della tua stirpe», «Punti Ferita da stirpe».
  - Elisioni e articoli riallineati: «un'ascendenza» → «una stirpe», «dell'» → «della», «all'» → «alla». Nessun «l'stirpe», «un'stirpe» o «d'stirpe» nel branch.
  - «Trascendenza», «estirpare» e le azioni dell'Exemplar sono intatte.
- **Casi lasciati.** Restano solo:
  - «Ascendenza del Sangue» (Blood Ascendancy), nome approvato;
  - le descrizioni narrative delle creature: n1a-02 «ascendenza vampirica» e «diffidenza verso l'ascendenza»; n2a-04 «ascendenza metafisica»; n2c-02 «ascendenza … influenzata dai celestiali» e «ascendenza orchesca»; n3a-02 «ascendenza draconica»; n3b-01 e n5a-04 «ascendenza comune»; n3b-02 «ascendenza immonda»; n5a-01 «ascendenza fatata». Lì vuol dire discendenza, ed è giusto lasciarlo;
  - commenti del codice e dell'audit.
- **Nomi approvati:** nessuno toccato.

### 4. FL8 tratto bravado = «Spavalderia»: applicato a metà (vedi B1)
- **Dove c'è.**
  - `traitLabel.ts`: `bravado: 'Spavalderia'`. È la mappa dei tratti, quindi ogni elenco di tratti lo mostra.
  - Chiavi `swashbuckler.*` di `it.ts`: «Azioni con Spavalderia», «tratto Spavalderia», «azione con Spavalderia».
  - Le due modali dello Spadaccino, a mano.
- **Dove manca.** Nelle descrizioni italiane in prosa resta «il tratto bravado».

### 5. Final Surge: «Ultima Ondata», coerente
- «Ultima Ondata» era già il nome dell'azione in `actions.it.json:184`, prima della PR.
- La PR corregge l'unico punto che diceva «Assalto Finale» (la durata del mutageno Cuore di Drake in `equipment.it.json`).
- Non risulta un'approvazione esplicita dell'utente: è il nome già in uso, e la PR lo rende coerente.

### 6. Bassi restanti: tutti corretti
- **Fucile Ragno** (tre gradi): tolta la ripetizione «danni persistenti da veleno pari a»; resta «subisce @Damage[…persistent,poison]», resa dal parser come danni persistenti da veleno.
- **Legame Stretto** e la variante «fratelli o sorelle»: «Quando usi Prestare Aiuto o Prestare Primo Soccorso sui tuoi fratelli…». Corretto anche «hai trascorso».
- **Adepto del Tomo:** il collegamento ora sta dentro la frase, con il beneficio esplicito «+1 di circostanza al prossimo tiro per colpire contro quella creatura prima dell'inizio del tuo prossimo turno». Verificato su Dark Archive (Remastered), Thaumaturge, Tome adept: identico.
- **Finalizzatore** (Exemplary Finisher): «-10 ft», convertito a schermo da `getClassFeatureDescriptionIt` → `convertFeetInItalianText` (`classFeatureDescriptionsIt/index.ts:78`), che dà «-3 m». La forma inglese tiene la parità del 10.
- **psychic.ts**, nomi maiuscoli: Mano Telecinetica, Proiettile Telecinetico, Schermo Vettoriale, Individuazione del Magico, Guida, Accensione, Morso Gelido, Palla di Fuoco, Messaggio e Scudo corrispondono a `spells.it.json`. Corsivo misto: alcuni con `<em>`, altri senza. Solo estetica, non un rilievo.
- **Cuore di Drake:** le tre varianti allineate («mutageno Cuore di Drake»).

## Rilievi

### Bassa

**B1. FL8: nelle descrizioni italiane resta «il tratto bravado»**
- **Dove:**
  - `src/data/classFeatureDescriptionsIt/swashbuckler.ts`: 8 occorrenze, alle righe 9 (tre), 13, 22, 24, 28-31. La riga 27 «sicurezza e bravado» è narrativa e può restare.
  - `src/data/classSpecializationDescriptionsIt.ts:22-27`: 6, una per stile («l'azione ottiene il tratto bravado»).
  - `src/data/i18n/feats.it.json:4687` («applichi il tratto bravado a …»).
- **Perché conta.** Il giocatore apre i privilegi dello Spadaccino e legge «tratto bravado» proprio accanto alla modale che ora dice «Spavalderia».
- **Proposta.** «tratto bravado» → «tratto spavalderia», minuscolo come gli altri tratti in prosa (per esempio «tratto bravado» accanto a «tratto finalizzatore»). Poi una regola in `formeTestiIt.test.ts`: `/tratto bravado/i` vietato nei testi italiani.
- Le descrizioni delle creature con «bravado» sono chiavi inglesi o prosa: da lasciare.

## Fuori lista
Nessuno.

## Non verificato
- Nessuna prova nel browser, nessun test lanciato.
- La conversione di «-10 ft» l'ho letta nel codice, non provata.
- Le rune non elencate nel brief non le ho rilette.

## Da ricontrollare nel browser
In italiano:
1. **Rune dell'armatura** (1440 e 375): Fortificazione («Forza richiesta … aumenta di 1»), Ombra, Scivolosità, Invisibilità (Superiore tre volte al giorno), Emostatico, Planante, Alato, Volo (distanze in metri).
2. **Spadaccino:**
   - modale e pannello situazionale: «Spavalderia», mai «Bravado»;
   - privilegi «Stile dello spadaccino» e «Panache»: oggi «tratto bravado» (B1).
3. **Finalizzatore Esemplare:** «-3 m alla sua Velocità».
4. **Adepto del Tomo:** frase con il beneficio dentro, senza il collegamento isolato.
5. **GM, Promemoria:** Nauseato «tiro salvezza su Tempra»; Spingere «CD su Tempra del bersaglio».
6. **Sessione GM a 375:** etichette «CD su Tempra / Riflessi / Volontà» senza a capo sgraziati.
7. **Pacchetti personalizzati:** scheda «Stirpi», campo «Stirpe».
8. **Sfoglia:**
   - background Legame Stretto;
   - Fucile Ragno: «subisce 1d4+… danni persistenti da veleno» senza ripetizione;
   - mutageno Cuore di Drake: «Ultima Ondata».

## RIEPILOGO
- **0 alte, 0 medie, 1 bassa.**
- **B1:** FL8 applicato solo all'interfaccia. Nelle descrizioni italiane dello Spadaccino resta «tratto bravado»: 8 in `swashbuckler.ts`, 6 in `classSpecializationDescriptionsIt.ts`, 1 in `feats.it.json:4687`. Proposta: sostituirli e vietare la forma nella guardia.
- **Rune:** tutte fedeli ai manuali. Emostatico, Planante e Volo ora sono verificate anche su Grand Bazaar, Treasure Vault e Ancestry Guide. Per la Fortificazione «+1» è giusto: GM Core «by 2» è il punteggio pre-Remaster, uguale a +1 di modificatore.
- **Il resto:** «CD su», guardia, «stirpe», «Ultima Ondata» (nome già in uso), Tomo (verificato sul manuale), Fucile Ragno, Legame Stretto e psychic: corretti.

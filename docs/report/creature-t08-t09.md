# Creature T8 e T9: testi delle capacità dei Monster Core, livello 8…11, parti 2 e 3 di 3

## Esito

Fatto. Branch `claude/creature-t08-t09-b506ca`, PR in bozza verso `lavoro/migliorie-6`.
- **T8:** tradotte tutte le **157 voci** di `src/data/i18n/creatures-mc-texts/t08.it.json` (56 creature): 49.522 caratteri inglesi, 56.200 italiani (+13,5 %). **Prima creatura:** Garuda (9, `garuda`). **Ultima:** Nosferatu Malefactor / Malfattore Nosferatu (10, `nosferatu-malefactor`).
- **T9:** tradotte tutte le **143 voci** di `src/data/i18n/creatures-mc-texts/t09.it.json` (48 creature): 43.927 caratteri inglesi, 49.683 italiani (+13,1 %). **Prima creatura:** Nymolus (10, `nymolus`). **Ultima:** Whisper Dragon (Adult) / Drago del Sussurro (Adulto) (11, `whisper-dragon-adult`).
- **Copertura della fascia 8…11:** confermata. L'estrattore con `--dry` sulle tre parti, rilanciato dopo T9, dà gli stessi confini dell'estrazione: T7 63 creature e 145 testi (Aigamuxa → Frost Giant), T8 56 e 157, T9 48 e 143. In tutto 167 creature e 445 testi, cioè tutta la fascia (140.875 caratteri): nessuna creatura di livello 8…11 resta fuori. T7 l'ha fatto un'altra sessione.
- **Termini nuovi:** 4 in T8, 2 in T9 (tabelle sotto), con la proposta consigliata già nel file.
- **Misure:** T8 dalle 16:14 alle 16:29, T9 dalle 16:30 alle 16:45 del 4/12 (dettaglio in «Misure finali»).

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/data/i18n/creatures-mc-texts/t08.it.json` (nuovo) | 157 testi tradotti, poi 153 dopo l'unione con `lavoro/migliorie-6`: le 4 voci del Nosferatu presenti anche in t12 (Command Thrall, Dominate, Nosferatu Vulnerabilities, Plagued Coffin Restoration, ex t08#152, 153, 155, 157 = t12#69, 70, 72, 75) sono state tolte da t08. Le rese erano identiche, resta la copia di t12. In `names` la sola voce «Mortasheen» = «Mortasheen» (unico nome di capacità senza resa). |
| `src/data/i18n/creatures-mc-texts/t09.it.json` (nuovo) | 143 testi tradotti; `names` vuoto (nessun nome di capacità senza resa). |
| `docs/report/creature-t08-t09.md` | Questo report. |

Nessun file di codice toccato: la traduzione si cerca al momento della resa (`summonTextIt`, `actionTextIt`), come in T1-T4.

Commit:
- T8: `61eac9025` estrazione; `df13b66ff`, `ff296de49` traduzione a tappe; `d8fd45a08` traduzione completa;
- T9: `89b49eb6a` estrazione; `7ea815693` prime 93 voci; `ff10dc4ec` traduzione completa; `3444223a4` «di stato» (guardia `glossarioVietati`); `263c085c3` Prono maiuscolo; il commit delle condizioni maiuscole dopo l'advisor;
- report: `d22d759fd`, `b8fb4215c` e il commit finale (con la riga nuova in `docs/lezioni/test-tipi-lint.md`).

### Scelte di resa (comuni ai due lotti)

- **Nomi** da `creatureNameIt`, `abilityNameIt`, `strikeNameIt`, `traitNameIt` e `getContentNameIt` (azioni, incantesimi, oggetti, condizioni), raccolti con uno script di appoggio nello scratchpad (`gloss.mjs`, vedi «Comandi»), che stampa anche i **gemelli per testo** in tutti i `creatures-*-texts`. I gemelli sono ripresi parola per parola, cambiando solo creatura e numeri.
- **Formule di T1-T4:** «Requisiti … Effetto …», «Innesco …», «Frequenza una volta al giorno/per round», «Da 2 a 3» per il costo variabile, «tiro salvezza base di Riflessi CD N», «temporaneamente immune», afflizioni con «Tiro salvezza di Tempra CD N», «Insorgenza», «Durata massima», «Stadio N … (1 giorno)», «portatore senza effetti negativi», «Stadio N morto», «come lo stadio 3»; minuscola dopo «Successo critico:/Successo:/Fallimento:/Fallimento critico:» con lo spazio dopo l'articolo; «Fallimento critico: come fallimento, ma …»; «prova semplice CD N»; «Effetto: <nome italiano>» in fondo (controllato da `creatureTextEffettiIt`).
- **Rese fisse del brief:** counteract = controbilanciare («prova di controbilanciamento», «modificatore di controbilanciamento»); Netherworld = Oltretomba («dell'Oltretomba»); summoned = evocato; polymorph = Polimorfismo; Hellfire Breath = Soffio di Fuoco Infernale; «danni da acido»; spirit = «spirituali»; Sanctified = Santificato (sanctification = «santificazione»).
- **Condizioni** maiuscole e concordate («Afferrata o Trattenuta», «Stordita 3», «Nauseato 2», «Condannate 1»), anche dove l'inglese le ripete in minuscolo («Abbagliata per 1 minuto», «Confusa e Assordata», «il valore di Condannato», «la condizione Spaventato»), come in T4. Restano minuscoli solo i participi che non sono la condizione («controllato dal nymolus»). Controllato con uno script (`condmin.mjs`, scratchpad) che cerca tutte le condizioni con le desinenze di genere e numero: t08 0 casi, t09 18 corretti dopo l'advisor.
- **Unità:** 5 ft = 1,5 m (100 ft = 30 m, 120 ft = 36 m, 600 ft = 180 m), 1 mile = 1,5 km; nessun ft, lb o miglio nell'italiano (script di controllo).
- **Rese approvate dall'utente** (riferite dal coordinatore il 4/12, durante il lavoro), controllate su t08 e t09 con uno script:
  - Thievery = «Furto» (1 volta in t09, Arma Centrale; mai «Latrocinio»);
  - Prono e Pietrificato maiuscoli quando sono la condizione: corretti 3 «buttare/buttato prono» in t09 (Sbilanciato in Alto); nessun «pietrificato» minuscolo;
  - «danni persistenti da X» in tutti e due i lotti, tranne i tipi aggettivali, che il glossario vuole davanti («danni spirituali persistenti», 2 volte in t08);
  - nessuna «Conoscenza (…)», e nessuno tra swarm strider, Dab, Paint e Sound Body, nei due lotti.
- **Testi da blocco di statistiche** (Brainchild · Urban Legend, Troop Defenses, Trample) resi come frasi o elenchi separati da punto e virgola, con i nomi delle capacità in italiano (Percezione Tellurica, Presenza Spaventosa, Dolore Fantasma, Esplosione d'Ombra).

## T8 (Garuda → Malfattore Nosferatu)

### Scelte particolari

- **Mummia faraone** = «la mummia faraone»; **Phantom Mount** «evoca» (summoned = evocato) con il tratto Convocazione; Champion Automaton «l'automa».
- Gemelli seguiti: Dominare, Bere Sangue, Vulnerabilità del Nosferatu, Anatomia Proteiforme, Legame con un Mortale, Presenza Ispiratrice, Attizzare le Fiamme e gli altri trovati da `gloss.mjs`.
- Sotto-opzioni di Vulnerabilità del Nosferatu: Repulsione / Restaurazione (nomi degli incantesimi); riferimento all'aura del lupo = «aura Tempesta di Lupi»; Hesperid «luogo legato»; intestazione della tabella dell'iniettore = «Effetto alchemico»; Raise by the Sun = «Da 2 a 3».

### Termini nuovi (4)

| inglese | proposta consigliata (nel file) | alternativa | dove compare |
|---|---|---|---|
| Mortasheen (malattia del nuckelavee) | Mortasheen (in `names`; nel testo «il mortasheen») | Morbo Nero | Nuckelavee · Mortasheen |
| Sickness (effetto alchemico) | Malessere | Nausea | Iniettore Nocivo · Camere Alchemiche, Iniezione Alchemica, Generare Bomba |
| warpwave | onda distorta | onda di distorsione | protean (segue le intestazioni «Onde Distorte») |
| pitcher plant | pianta carnivora a otre | nepente | Dezullon · radice |

### Errori dei dati inglesi (confrontati con i manuali)

Nell'«it» c'è il senso del libro; l'«en» resta invariato, perché è la chiave.

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto |
|---|---|---|---|
| Kithangian · Animal Kindness Vulnerability | «3d6 mental» senza «damage» | MC2 (riga 7554): «3d6 mental damage» | «3d6 danni mentali» |
| Kithangian · Animal Killer | manca «precision» | MC2: «2d6 precision damage» | «2d6 danni di precisione aggiuntivi» |
| Kithangian · Rasping Tongues | requisito «Grabbed»; «2d8 piercing and 2d8 mental» senza «damage» | MC2 (righe 7588-7596): «grabbed or restrained» | «Afferrata o Trattenuta», «2d8 danni perforanti e 2d8 danni mentali» |
| Megalodonte · Blood Scent | «megaladon» | — | «il megalodonte» |
| Soffio di Fuoco Infernale (T8) | «DC 28.)» | — | punteggiatura normale |
| Pakalchi | «Binding Circleritual» | — | «rituale Cerchio Vincolante» |
| Tennin | «fawless», «difcult», «fy» | — | senso evidente |
| Automa Campione | «fings», «Refex», «grabbed creatures is» | — | senso evidente |
| Phantom Mount | blocco di statistiche in testa al testo | — | reso come frase |
| Shoki | «wish ritual» (Desiderio è un incantesimo) | — | «rituale Desiderio» (come i dati) |

Errori presenti anche nel libro:

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Leukodaemon · Quicken Pestilence | «aura of pestilence» (MC1, righe 5914-5916), ma l'aura si chiama Infectious Aura | «Aura Infettiva» |
| Leukodaemon · Daemonic Pestilence | stadio 4 uguale allo stadio 3 («drained 2», MC1 riga 5904) | lasciato com'è: «Stadio 4 Prosciugato 2» |

### Incoerenze con nomi già approvati (non toccate)

- **Absorb Wraith** = «Assorbire lo Spettro», ma la creatura è «Wraith della Guerra» e c'è «Tocco del Wraith»: nel testo ho scritto «wraith».
- **Graveknight's Curse** = «Maledizione del Graveknight», ma la creatura è «Cavaliere Tombale».
- **Colpi del Cavaliere Tombale:** Frost Greatsword = «Spadone Gelido» e Frost Composite Longbow = «Arco Lungo Composito Gelido», ma Frost Fist = «Pugno di Gelo» (`strikeNameIt`). Proposta: «Pugno Gelido».
- In `t03` la Percezione dell'Entropia gemella dice ancora «prova di controbilanciare» (andrebbe «controbilanciamento»; t03 è fuori dal mio ambito).

## T9 (Nymolus → Drago del Sussurro Adulto)

### Scelte particolari

- **Contract devil** = «diavolo dei contratti» (resa già usata in `equipment.it.json`); **Wish** nel contratto = «rituale Desiderio» e «Desiderio», come in T8.
- **Quetz coatl:** nel testo ho scritto «quetz coatl», come il libro e il nome della creatura, anche dove i dati scrivono «couatl».
- **Echoblade** = «lama dell'eco» (nome del Colpo «Lama dell'Eco»); **swordkeeper** = «custode delle spade», **troll warleader** = «condottiero troll», **unrisen** = «non risorto», **vigilia** = «la vigilia», **naga** = «la naga».
- **Creation's Forge** = «Fucina della Creazione» (già in `translations.ts`); **sinspawn** = «progenie del peccato» (glossario T2); **velstrac** resta in originale («creature non velstrac»).
- **Thrown 30 feet** = «tratto da lancio 9 m»; **sweep** = «tratto spazzata»; **Holy rune** = «runa sacra»; **striking Holy weapon** = «arma sacra colpo potente»; **aeons** = «eoni».
- Push or Pull 10 feet: la coda dei dati «Push 1 Push Pull 1 Pull» (annotazioni appiattite) è resa «Spingere 1 Spingere Tirare 1 Tirare», nomi delle azioni con il simbolo d'azione al suo posto.
- Gemelli seguiti: Pianti del Miserabile (t04), Protezione e Inseguimento dell'Arconte, Conoscenza dell'Illusione, Protezione dei kami (t02), Sguardo Concentrato, Stritolare, Avvolgere nelle Spire, Potatura e Attraversare le Piante (t03), Legato alla Terra, Sgretolarsi, Pietre Acuminate ed Esplosione (t08), Scivolare nella Terra, Rapidità, Difese della Truppa, Calpestare, i Cambiare Forma.

### Termini nuovi (2)

| inglese | proposta consigliata (nel file) | alternativa | dove compare |
|---|---|---|---|
| Shifting Rune (capacità del drago runico citata nei testi; nessuna resa) | Runa Mutevole (come Shifting Runes = «Rune Mutevoli» negli oggetti) | Runa Cangiante | Drago Runico (Giovane) · Runa Detonante, Soffio Runico |
| memory crystal | cristallo di memoria | cristallo dei ricordi | Nymolus · Sostituire il Ricordo, Estrarre il Ricordo |

### Errori dei dati inglesi (confrontati con i manuali)

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto |
|---|---|---|---|
| Quetz Coatl · Quetz Couatl Venom, Wrap in Coils | «Quetz Couatl», «quetz couatl» | MC1 (righe 5148 e 5169): «Quetz Coatl Venom», «The quetz coatl» | «quetz coatl» |
| Rekhep · Archon's Pursuit | «causes the qarna to arrive» | MC1 (riga 2194): «As qarna» (testo copiato dal qarna) | «il rekhep … arriva» |
| Nymolus · Extract Memory | «Efect», «efect» | MC2 (riga 1767): «effect» | senso normale |
| Vicharamuni · Vicharamuni Venom | «3d6 spirit» senza «damage» | — | «3d6 danni spirituali» |
| Phistophilus · Infernal Wound | «a creature suffering first attempts» (manca un pezzo di frase) | — | «una creatura che ne soffre deve prima tentare» |
| Argorth · Unnatural Shriek | «stupefed» | — | «Stupefatta» |
| Atrixyl · True Sin Scent, Spell Break, Change Shape | «refect», «defned», «diferent», «afect», «modifers» | — | senso evidente |
| Garadasura · Glorious Visage, Encircling Aura | «sanctifes», «sanctifcation», «efect» | — | senso evidente |
| Tsunami Elementale · Push or Pull 10 feet | «succesful»; coda «Push 1 Push Pull 1 Pull» | — | «quando la colpisce»; coda resa con i nomi italiani |
| Gongorinan · Disquieting Display | «the forms Hidden there» (link della condizione Nascosto) | — | «le forme che vi si nascondono» |
| Vigilia · Electrical Purge, Lightning Chain | «Refex» | — | «Riflessi» |
| Centurione a Spirale · Top-Heavy | «a Acrobatics» | — | «una prova di Acrobazia» |
| Phistophilus · Draft Contract | «Wish ritual» (Desiderio è un incantesimo) | — | «rituale Desiderio» (come i dati e come T8) |

Errori presenti anche nel libro:

| Creatura · capacità | Testo (dati = libro) | Italiano scritto |
|---|---|---|
| Drago del Presagio · Destiny Breath | «visions of possible features» (MC1 riga 10112; il senso è «futures») | «visioni di futuri possibili» |
| Larabay · Befuddling Visions | «clumsy» senza valore e tiro salvezza senza CD (MC2 righe 17453-17463) | «Maldestro» senza valore, «tiro salvezza di Volontà» senza CD |

### Incoerenze con nomi già approvati (non toccate)

- **Quetz Couatl Venom** = «Veleno del Quetz Couatl», ma la creatura è «Quetz Coatl» e il libro scrive «Quetz Coatl Venom». Proposta: «Veleno del Quetz Coatl».
- **Echoblade:** il Colpo è «Lama dell'Eco», le intestazioni sono «Raffica di Lame Eco» e «Proiettare la Lama Eco». Nel testo ho usato «lama dell'eco». Proposta: «Raffica di Lame dell'Eco», «Proiettare la Lama dell'Eco».
- Il gemello di Sguardo Concentrato in `t01` scrive «tiro salvezza su Volontà»; in T9 ho scritto «tiro salvezza di Volontà», come il resto dei lotti.

## Comandi eseguiti (con risultato)

- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 8 --max-level 11 --first 7 --parts 3 --part 2` e `--part 3`: t08 (157 voci, 1 nome senza resa: Mortasheen) e t09 (143 voci, 0 nomi senza resa). Commit `61eac9025` e `89b49eb6a`.
- Script di appoggio nello scratchpad (fuori dal repo):
  - `gloss.mjs` (vite-node): nomi italiani di creature, capacità, Colpi e tratti, nomi propri citati, rimandi «Effetto:» e gemelli per testo (per bigrammi) in tutti i `creatures-*-texts`, anche interni al lotto;
  - `lookup.mjs` (vite-node): resa italiana di un nome in incantesimi, azioni, oggetti, talenti, condizioni, capacità, Colpi, creature e tratti;
  - `verify.mjs` (node): confronto con il commit di estrazione.
- Scrittura: una Edit per voce, ancorata alla coda dell'«en» (niente riscrittura dell'«en»).
- `verify.mjs t08 61eac9025`: 157 voci, 0 differenze in `en`/`name`/`creatures`, 0 vuote, dadi e CD uguali, 0 unità imperiali, 0 avvisi (maiuscola o articolo attaccato dopo l'esito, etichette inglesi, spazi doppi, virgolette doppie).
- `verify.mjs t09 89b49eb6a`: 143 voci, stessi controlli, tutti a 0.
- Estrattore con `--dry` sulle tre parti dopo T9: confini identici all'estrazione; «t08: 157 voci, già tradotte 157», «t09: 143 voci, già tradotte 143», nomi senza resa 0.
- Guardie mirate, `test:guardie` e `check:delegato`: esiti nella sezione «Controlli finali» in fondo.

## Checklist

1. **Test rosso prima del fix:** n.a. Nessuna logica cambiata; le guardie dei testi girano già su tutti i file.
2. **Stringhe in entrambe le lingue:** sì. L'inglese resta la chiave; l'italiano c'è per tutte le 300 voci.
3. **Nomi inglesi nell'interfaccia italiana:** sì. Distanze in metri, niente ft, lb o miglia. Restano in originale i nomi già in originale (garuda, kithangian, nuckelavee, leukodaemon, mortasheen, nymolus, ugothol, ofalth, rekhep, qarna, raja-krodha, rakshasa, velstrac, vicharamuni, zuishin, kami, argorth, atrixyl, brainchild, garadasura, asura, gongorinan, gosreg, larabay, meladaemon, raelis).
4. **Slug e `_id`:** n.a. (nessun registro).
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati salvati:** n.a.
8. **Desktop e mobile:** le stesse stringhe passano per la stessa funzione di resa; le ricette sotto valgono a 1440 e a 375.
9. **Doppia applicazione:** n.a.
10. **Il report dice quello che fa il codice:** sì. Conteggi e confini dall'estrattore e da `verify.mjs`, orari da `git log`.
11. **Regola dal manuale:** n.a. per le regole. Gli errori dei dati sono confrontati con Monster Core 1 e 2 (tabelle sopra).
12. **Advisor:** consultato prima di scrivere e prima della PR (sezione «Advisor»).
13. **Estensione ad altri oggetti:** le incoerenze trovate negli altri file sono solo segnalate (sopra), non corrette: fuori ambito.
14. **Test di tutta l'area:** sì, le guardie che leggono i `creatures-*-texts` (`creatureTextSources`) e quelle di glossario e nomi.
15. **Tutte le strade dello stesso dato:** rimandi «Effetto:» controllati da `creatureTextEffettiIt`; i nomi nel testo coincidono con le intestazioni (`abilityNameIt`), salvo le incoerenze segnalate.
16. **Collisioni e doppioni:** dopo l'unione di `origin/lavoro/migliorie-6` (con t05-t07 e t10-t12) le sole chiavi doppie erano le 4 del Nosferatu con t12, tolte da t08. Lo script di scratchpad `dups.mjs` su tutti i lotti mc dà 0 doppie. Anche `creatureTextGuards` («Nessuna chiave in due file») è verde, insieme a creatureChunks, creatureTextKey, summonTexts.caricamento, luoghiGolarion e creatureD1: 6 file, 37 test.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e a 375. Nessuna fixture: sono creature dell'archivio. Per ogni riga: cerca il nome italiano nella ricerca dell'archivio, apri la scheda della creatura e leggi la capacità indicata.

### T8

- **Garuda** (prima creatura del lotto).
  - Passi: cerca «Garuda», apri la scheda, capacità «Presa Divina» (Divine Grasp).
  - Atteso: «Quando un garuda si muove, può portare con sé le creature Afferrate.»
- **Kithangian.**
  - Passi: cerca «Kithangian», apri la scheda, capacità «Uccisore di Animali» (Animal Killer).
  - Atteso: «I Colpi in mischia di un kithangian infliggono 2d6 danni di precisione aggiuntivi agli animali.» Il dado 2d6 deve restare cliccabile.
- **Nuckelavee** (termine nuovo Mortasheen).
  - Passi: cerca «Nuckelavee», apri la scheda, capacità «Mortasheen».
  - Atteso: «(Malattia) Il bersaglio non può recuperare dalla condizione Affaticato causata dal mortasheen finché la malattia non viene curata. Il mortasheen ottiene il tratto virulento contro animali e piante. Tiro salvezza di Tempra CD 28 Stadio 1 portatore senza effetti negativi (1 giorno) Stadio 2 Prosciugato 1 e Affaticato (1 giorno) Stadio 3 Prosciugato 2 e Affaticato (1 giorno) Stadio 4 morto».
- **Iniettore Nocivo** (Noxious Needler, termine nuovo Malessere).
  - Passi: cerca «Iniettore Nocivo», apri la scheda, capacità «Iniezione Alchemica».
  - Atteso: finisce con «1d6 Effetto alchemico 1 2d6 danni da acido 2 2d6 danni da freddo 3 2d6 danni da elettricità 4 2d6 danni da fuoco 5 2d6 danni da veleno 6 Malessere: tiro salvezza di Tempra CD 26, altrimenti Nauseato 1 (Nauseato 2 con un fallimento critico)».
- **Leukodaemon** (errore del libro, aura).
  - Passi: cerca «Leukodaemon», apri la scheda, capacità «Aura Infettiva».
  - Atteso: «(Aura, Malattia) 9 m. I leukodaemon irradiano infezione. Tutte le creature entro 9 m da un leukodaemon subiscono una penalità di stato di –2 ai tiri salvezza contro le malattie. […] Effetto: Aura Infettiva».
- **Malfattore Nosferatu** (Nosferatu Malefactor, ultima creatura del lotto).
  - Passi: cerca «Malfattore Nosferatu», apri la scheda, capacità «Comandare il Servo» (Command Thrall).
  - Atteso: «(Uditivo, Divino, Mentale) Requisiti Uno dei servi del nosferatu è presente e può sentire il nosferatu Effetto Il nosferatu dà un singolo comando a uno dei suoi servi, che il servo esegue al meglio delle sue capacità durante il suo turno successivo.»

### T9

- **Nymolus** (prima creatura del lotto).
  - Passi: cerca «Nymolus», apri la scheda, capacità «Impulso Stordente».
  - Atteso: «(Mentale, Occulto) Il nymolus emette un potente impulso mentale che sopraffà le creature vicine. Le creature in un'emanazione di 3 m devono effettuare un tiro salvezza di Tempra CD 27 per evitare di essere Stordite. Il nymolus non può usare di nuovo Impulso Stordente per 1d4 round. Successo critico: la creatura non è influenzata. Successo: la creatura è Stordita 1. Fallimento: la creatura è Stordita 2. Fallimento critico: la creatura è Stordita 3.»
- **Rekhep** (errore dei dati «qarna»).
  - Passi: cerca «Rekhep», apri la scheda, capacità «Inseguimento dell'Arconte».
  - Atteso: contiene «Il rekhep lancia uno dei suoi incantesimi Trasferire, intensificato al 5° rango, e arriva in uno spazio libero a sua scelta entro 9 m» e non contiene «qarna».
- **Custode delle Spade** (Swordkeeper).
  - Passi: cerca «Custode delle Spade», apri la scheda, capacità «Proiettare la Lama Eco».
  - Atteso: contiene «una copia di forza della sua arma centrale che infligge 1d8 danni da forza aggiuntivi e ottiene il tratto da lancio 9 m» e finisce con «le lame dell'eco incustodite svaniscono alla fine del turno del custode delle spade.»
- **Drago Runico (Giovane)** (termine nuovo Runa Mutevole).
  - Passi: cerca «Drago Runico», apri «Drago Runico (Giovane)», capacità «Soffio Runico».
  - Atteso: «(Arcano) Il drago scaglia centinaia di rune esplosive che detonano all'impatto, infliggendo 9d6 danni senza tipo in un cono di 9 m (tiro salvezza base di Riflessi CD 29). Il tipo di danno di questa capacità è determinato da Runa Mutevole. […]»
- **Gigante di Cenere** (Ash Giant).
  - Passi: cerca «Gigante di Cenere», apri la scheda, capacità «Ebollizione Esplosiva».
  - Atteso: contiene «Ogni creatura in un cono di 4,5 m subisce 5d8 danni da veleno con un tiro salvezza base di Riflessi CD 29» e «Questa capacità e Scoppio del Tumore non possono essere usate di nuovo».
- **Drago del Sussurro (Adulto)** (Whisper Dragon (Adult), ultima creatura del lotto).
  - Passi: cerca «Drago del Sussurro», apri «Drago del Sussurro (Adulto)», capacità «Svelare il Segreto».
  - Atteso: inizia con «(Paura, Mentale, Occulto) Il drago scava nella mente di una creatura entro 18 m in cerca di segreti» e finisce con «costringendola a tirare due volte e a usare il risultato peggiore; questo è un effetto di sfortuna.»

## Non verificato

- Nessuna verifica nel browser; `qa:lingua-layout` non lanciato.
- **Doppioni con i lotti non ancora uniti** (T13-T15): non sono visibili da qui. Quelli con t05-t07 e t10-t12 sono risolti (vedi checklist, punto 16).
- **Rese approvate dopo la consegna** (Lampo Astrale, fiuto della magia, Coltello Stellare Ritornante, Piano delle Ombre, Scossa, Tradizione Bardica, musa Enigma, Cavaliere Tombale): nessuna compare nei testi inglesi di t08 e t09. «Danni <tipo> persistenti» era già usato per i tipi fisici, mentali e spirituali; il sanguinamento resta «da sanguinamento», come da glossario.
- Non ho controllato con `actionTextIt` la resa di tutte le 104 creature nella scheda: le guardie confermano che ogni chiave è unica e non orfana, non che la scheda mostri ogni azione in italiano.
- Non lanciati la suite completa, `test:isolated` per intero (solo i tre test delle chiavi orfane) e gli audit: sono controlli del coordinatore.

## Advisor

2 consultazioni:
- **prima di scrivere** (dopo l'estrazione di T8): indicazioni su Mortasheen in `names`, Sanctified = Santificato, falsi amici, rimandi «Effetto:», candidati errori dei dati da confrontare col libro, metodo dei gemelli per testo; aggiunta `creatureTextEffettiIt` alle guardie mirate; rilancio di `--dry` sulle tre parti dopo T9 per confermare la copertura;
- **prima della PR** (dopo `test:guardie` e `check:delegato` verdi):
  - bloccante: in t09 18 condizioni scritte in minuscolo («abbagliata», «assordata», «valore di condannato», «condizione di spaventato», «già stordita», «afferrata dal meladaemon»…), mentre t08 e T4 le hanno maiuscole. Corrette tutte, con lo script `condmin.mjs` a confermare 0 casi rimasti (restano solo «controllato» e «ferite», che non sono la condizione);
  - rimandi a capacità rimasti minuscoli: «Vortice» (Impeto) e «Vulnerabilità alla Resurrezione» (Risorgere), allineati alle intestazioni (`lookup.mjs`);
  - report corretto: caratteri di T9, commit mancanti, «danni spirituali persistenti» (2 volte, non 4), sezione delle condizioni, ricetta del Nymolus («essere Stordite»), lezioni.
  - Dopo le correzioni: `verify.mjs` a 0 problemi e le 10 guardie mirate di nuovo verdi (92 test). `check:delegato` rilanciato sul commit `8f245c01d` con i 4 file (aggiunta `docs/lezioni/test-tipi-lint.md`): VERDE. `test:guardie` non rilanciato: dopo la sua corsa sono cambiati solo degli «it» di t09 (già coperti dalle guardie mirate), il report e una riga di `docs/lezioni/`.

## Lezione nuova / Candidato strumento

- Candidato strumento (già proposto in T1-T4): l'opzione `--glossario` di `extract-mc-texts.mjs`. Qui l'ho sostituita con `gloss.mjs` nello scratchpad (nomi di Colpi, tratti, azioni, incantesimi, rimandi «Effetto:» e gemelli per bigrammi, anche interni al lotto): ha trovato 70-80 gemelli per lotto e le rese di Shifting Runes, Creation's Forge, contract devil. Conviene portarlo nel repo come `scripts/glossario-lotto.mjs`.
- Candidato strumento: `verify.mjs` (confronto con il commit di estrazione: chiavi invariate, dadi, CD, unità imperiali, maiuscola o articolo attaccato dopo l'esito, etichette inglesi, spazi, virgolette) come controllo di `check:delegato` per i file `creatures-*-texts`, insieme alla scansione delle condizioni minuscole di `condmin.mjs` (oggi nessuna guardia la fa: le 18 di t09 le ha viste solo l'advisor).
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — «di status» nei testi delle creature è bocciato da `glossarioVietati`; si scrive «bonus/penalità di stato di ±N» (errore ripetuto in T4 e T9).
- Candidato hook: `npx vitest run --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` → lanciarla senza opzioni di pool (lezione già scritta in `test-tipi-lint.md`, errore ripetuto qui).

## Misure finali

- **Tempi** (4/12, da `git log`):
  - T8: inizio 16:14, estrazione committata alle 16:15, traduzione completa alle 16:29 (14 minuti);
  - T9: estrazione committata alle 16:30, prime 93 voci alle 16:41, traduzione completa alle 16:45 (15 minuti);
  - guardie mirate verso le 16:59 (in attesa che il PC si liberasse dai test di altre sessioni); correzione «di stato» (`3444223a4`) e Prono (`263c085c3`, 17:08);
  - `test:guardie` dalle 17:12:45 alle 17:17:17; `check:delegato` dalle 17:17:28 alle 17:19:05; poi advisor e PR.
- **Caratteri:** T8 49.522 inglesi → 56.200 italiani; T9 43.927 → 49.683 (dopo le correzioni); in tutto 93.449 → 105.883.

## Test visti rossi prima del fix

- `glossarioVietati` (guardie mirate, primo giro): 7 «di status» in t09 (voci 38, 58, 85, 95, 109, 127, 141). Corretti in «di stato di ±N» come in T4 (commit `3444223a4`), poi verde. In t08 nessuna violazione.

## Controlli finali

- Guardie mirate (`npx vitest run --poolOptions.forks.maxForks=2`, 10 file: `creatureTextGuards`, `creatureChunks`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureTextsFl`, `summonTexts`, `nomiDuplicati`, `glossarioVietati`, `luoghiGolarion`, `creatureD1`): primo giro 1 rosso (sopra), dopo la correzione **92 test verdi**.
- Chiavi orfane (`npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`): 3 file, **5 test verdi**. Con `--poolOptions.forks.maxForks=2` questa configurazione si ferma con «minThreads and maxThreads must not conflict»: va lanciata senza.
- `verify.mjs` dopo le correzioni: t08 e t09 a 0 problemi.
- `npm run test:guardie` sul commit `263c085c3`: **«tutto verde in 256 s»** (corsa isolati verde in 22 s). `git status` pulito dopo la corsa.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<3 file>"`: **VERDE** (3 file nell'area, nessun residuo, chiavi i18n allineate, `src/data/pf2e` intatto, tsc -b 0 errori, fixture QA verdi).

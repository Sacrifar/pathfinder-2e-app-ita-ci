# Revisione 772-e: ricontrollo della PR #772 (punta `33b542959`)

Diff letto: `d17c4f002..33b542959`, due commit (`0805695d2` e `33b542959`), senza `docs`. Cosa cambia:

- `grantRankReading` in `featSkillGrants.ts`: divide le concessioni in tre gruppi: 0 = gradi fissi, 1 = «addestrato o esperto», 2 = sostitutiva.
- In `recalcAbilitiesSkills.ts`:
  - `judgingGroup` e il nuovo `gone`: ordine fisso nel livello;
  - `characterWithoutEntry` tiene solo i talenti fino al livello del talento giudicato;
  - `SkillBaselines` / `newSkillBaselines`, al posto di `MAX_BASELINE_DEPTH`.
- `run` in `featSkillEffects.ts`: la scheda senza il talento si calcola solo se la concessione legge un grado; il retaggio passa da `beforeHeritage`.
- La memoria condivisa delle basi passa per `recalculateCharacter`, `recalculateForPlan` e `getFeatPlanChoices`.
- In `featChoiceDisplay.ts`:
  - le scelte non attive si riconoscono per valore, con `storedGrantPicks` (punto 5);
  - le Lore hanno il nome tradotto (`getLoreNameIt`, punto 3).
- Test nuovi o cambiati: `concessioniCoppie`, `giaAddestratoPianoScheda`, `dedizioniLoreFisse`.

Verifiche in due copie temporanee del ramo, a `d17c4f002` e a `33b542959`, nella cartella temporanea della sessione. Un comando di test per volta, `maxForks=2`; copie rimosse a fine lavoro. Nella copia della punta nuova ho aggiunto un interruttore solo di prova per spegnere la memoria condivisa (non è nel ramo).

## Esito

**Esito aggiornato dopo la discussione con Gemini (sezione in fondo): 0 alte, 1 media, 1 bassa, 0 cosmetiche.** Ha ragione Gemini su tutti e due i punti. Il mio giudizio sulla memoria condivisa delle basi (sezione omonima) era sbagliato per il piano.

Il primo esito era 0 alte, 0 medie, 0 basse, 0 cosmetiche. I punti 1A, 1B, 2, 3, 4, 5 della 772-d e la C1 restano chiusi. Il nuovo ordine fisso non rompe nessuna scheda legale che ho trovato.

## I punti della 772-d, uno per uno (stessa prova `probeG` della 772-d)

| Punto | `d17c4f002` | `33b542959` | Chiuso |
| --- | --- | --- | --- |
| 1A Commander + Student al 2°, nei due ordini | Warfare esperto **e** Lore scelta addestrata | Warfare addestrato + Lore scelta addestrata, in entrambi gli ordini | sì |
| 1B Druid + Sorcerer elementale al 2° | due caselle sostitutive | una sola, sotto il secondo in elenco (Druid `[ordine]`, Sorcerer `[elemental, Acrobatics]` e viceversa) | sì |
| 2 Catena Lion Blade 2° (Warfare) / Additional Lore Espionage 4° / Commander 6° (Dueling) / Aldori 10° (Fishing), anche 4°/6° | Fishing addestrata, nessuna casella, «not active» | Fishing non addestrata, nessuna casella, «not active»: scheda, piano e lista concordano | sì |
| 3 Lion Blade con sostitutiva Fishing che non vale, in IT | «Fishing Lore, non attiva» | «Conoscenza (Pesca), non attiva»; da attiva «Conoscenza (Pesca)» | sì |
| 4 Lorekeeper Shisk (Fishing, Arcana), aumento ad Arcana al 3°, livelli 8 e 4 | stessi gradi | stessi gradi | sì, nel codice: concessione di gruppo 0, giudicata sul personaggio al 1° (`ctx.level = 1`), quindi l'esperto arriva al 5° come `later` |
| 5 Summoner, eidolon bestia, `choices [beast, Fishing Lore]`, `choiceMap {eidolon, grantPick_0}` | — | Natura addestrata solo dall'eidolon: «Fishing Lore, not active», Fishing non addestrata. Natura già addestrata (aumento al 3°, Dedizione al 4°): «Fishing Lore» senza nota, Fishing addestrata | sì |

La scheda del punto 5 riproduce ciò che salva la finestra dei talenti, come la prova del delegato. Nella 772-d, senza `choiceMap`, la mia scheda era meno fedele.

## Il nuovo ordine fisso nel livello

**Tutte le coppie che nominano la stessa abilità.** Sono 378 combinazioni: le coppie della prova del delegato, anche senza la condizione «almeno una sostitutiva», nei due ordini, entrambe al 12°, su un Guerriero 14 con Archetipo libero e Commander Dedication al 2°. Caselle riempite dal piano; confronto fra `d17c4f002` e `33b542959`.

- 31 differenze, tutte dello stesso tipo: `d17c4f002` dava il grado in più **e** la sostitutiva; `33b542959` dà l'addestramento e la casella della sostitutiva. Qualche esempio:
  - Dandy + Innocuous: Deception esperto prima, addestrato più la casella ora;
  - Druid + Animal Actor: Nature, lo stesso;
  - Pure Legion Enforcer + Oracle/Cleric/Champion/Campfire Chronicler: Religion, lo stesso.
- La somma dei gradi scende di 1 perché la mia prova, come `concessioniCoppie`, non riempie le caselle facoltative. Ho controllato a parte che la casella c'è: Dandy + Innocuous, Druid + Animal Actor e Oracle + Pure Legion, nei due ordini.
- Nessuna differenza riguarda una scheda legale:
  - le coppie sono due Dedizioni (fuori regola allo stesso livello, Player Core 2);
  - oppure un talento di stirpe con una Dedizione. I talenti di stirpe stanno ai livelli dispari (1, 5, 9, 13, 17), le Dedizioni in caselle pari (classe, archetipo libero), quindi non capitano mai allo stesso livello.

**Coppie legali allo stesso livello.** Officer's Expertise (gruppo 2) con Student of Perfection (gruppo 1) e Golden Legionnaire (gruppo 2) al 12°, in tutti e 6 gli ordini: sotto Officer's c'è sempre la casella e la scelta vale; sotto Golden Legionnaire anche. Avowed Insight (gruppo 0) con Commander (gruppo 2): Commander vede la Lore di Avowed Insight, e la casella c'è (test del delegato verde).

Ho cercato una scheda legale in cui il gruppo 1 perda qualcosa perché non vede un gruppo 2 dello stesso livello. Servirebbe un talento non Dedizione di gruppo 2 con un grado fisso sulla stessa abilità di una Dedizione di gruppo 1. Nei dati c'è solo Officer's Expertise con Student, e lì Student parte dall'addestramento di Commander, che è di un livello prima. Non ne ho trovate.

## Memoria condivisa delle basi

Il rischio: una base calcolata da una scheda ridotta, poi riusata da un'altra, con un contenuto diverso.

**Sul codice.** Prendo una scheda senza X, al livello di X, e da lì chiedo la scheda senza E, con E a un livello non più alto di X. Il risultato è uguale alla scheda senza E chiesta dalla scheda completa:
- i talenti sopra il livello di E sono tolti in entrambe (filtro nuovo `<= level`);
- se E e X sono dello stesso livello, X viene giudicato dopo E, quindi è già nel `gone` di E;
- aumenti, Stylish Tricks e strumenti del Thaumaturge si filtrano alla stessa soglia.

**Con una prova.** 193 schede: 47 fixture QA con concessioni curate, più 73 Dedizioni su 2 schede (Ladro Accolito con Shelyn e Additional Lore; Doppia Classe Guerriero + Chierico) con le caselle riempite. Ricalcolo e piano, con la memoria condivisa e senza: **0 differenze**, né di gradi né di caselle. Memoria del piano azzerata fra le due modalità.

## Altre verifiche

| Verifica | Risultato |
| --- | --- |
| 73 Dedizioni su 4 schede (quelle della 772-d), livello pieno e 3° | `d17c4f002` contro `33b542959`: 584 risultati, **0 differenze**, 0 errori |
| Tre talenti al 12° in 6 ordini | casella e scelta valgono sempre (sopra) |
| Nota «non attiva» su 438 schede con scelte fatte dal piano, livello pieno e 3° | nessuna scelta valida segnata |
| Test del ramo, 13 file | **382 su 382 verdi** |

I 13 file di test: `concessioniCoppie`, `giaAddestratoPianoScheda`, `dedizioniLoreFisse`, `classDeitySkill`, `skillTrainingSorcererDedication.dom`, `featSkillEffects`, `featSkillGrantWalk`, `featSkillGrantsArchetypeE2`, `grantedLoreLevel`, `commanderDedication`, `skillTrainingSlots`, `bloodlineSkills`, `featChoiceDisplay`.

**Tempi (C1 chiusa)**, Guerriero 20 con Archetipo libero:

| Concessioni curate | 4 | 10 | 20 |
| --- | --- | --- | --- |
| ricalcolo `9bdc2a4eb` / `d17c4f002` / `33b542959` | 12 / 12 / 10 ms | 18 / 34 / 14 ms | 17 / 95 / 29 ms |
| piano a freddo, stesse punte | 35 / 34 / 27 ms | 149 / 122 / 83 ms | 224 / 693 / 176 ms |

Sui 358 fixture QA il totale è 7,0 s: era 6,9 s a `9bdc2a4eb` e 7,6 s a `d17c4f002`.

## Report del delegato e registro

- La tabella dei rilievi di Gemini (B811-B815) corrisponde al codice e alle mie prove.
- La lettura «addestrata più Lore a scelta» di Commander + Student coincide con la mia prova 1A.
- Tempi del delegato (20 concessioni: ricalcolo 30 ms, piano 225 ms) coerenti con i miei (29 ms, 176 ms).
- Passata a coppie: ho letto il test, che controlla l'accordo fra piano e scheda ma non il numero di benefici. Il numero di benefici l'ho controllato io, sopra.
- La prova a caso con 1000 terne non è nel repo: non l'ho rifatta.
- Righe B811-B816 presenti e coerenti.
- Riga 20 «da ricontrollare nel browser»: coerente con 1A.

## Da ricontrollare nel browser

- Riga 20 del delegato (Commander e Student al 2°, nei due ordini): Warfare addestrato e la casella sotto Commander.
- Riga 17 della 772-d: la nota «non attiva» attenuata, a 1440 e 375, in IT ed EN.

## Discussione con Gemini

Prove in una nuova copia temporanea del ramo a `33b542959`, rimossa a fine lavoro. Nella copia ho aggiunto un interruttore solo di prova, che spegne la mappa `skillBaselines` del piano.

### 1. Media: la mappa condivisa nel piano dà basi sbagliate. Ha ragione Gemini

Il mio argomento nella sezione «Memoria condivisa delle basi» valeva solo per le basi chieste da un talento con concessione curata. Il piano però chiede una base anche per i talenti **non** curati con `needsBaseline`, per esempio Skill Training (`featPlanChoices.ts:264`).

Per uno di questi talenti `judgingGroup` è `undefined`, e `characterWithoutEntry` toglie solo lui (`recalcAbilitiesSkills.ts:215-226`). La sua base tiene quindi i talenti curati dello stesso livello. Ricalcolandola, Harrower salva nella mappa condivisa (`recalcAbilitiesSkills.ts:479-492`, chiave = l'oggetto del talento) la propria base **senza** lo Skill Training. Questa base è diversa da quella che chiederebbe la scheda completa. Le chiamate dopo la riusano, e `recalculateForPlan` mette il risultato nella propria memoria (`planRecalc.ts:66-78`).

Le mie 193 schede di prova non avevano un talento non curato con base allo stesso livello di uno curato, per questo non lo avevo visto.

Scheda (legale): Guerriero Goblin 5 con:
- Skill Training (Occultism) al 2°, casella di abilità;
- Harrower Dedication al 2°, casella di classe, con sostitutiva Acrobatics;
- Bouncy Goblin al 5°, casella di stirpe, con sostitutiva Stealth.

Prima ho calcolato il piano a memoria vuota; poi ho chiesto il piano di ogni talento con `onlyEntryIndex` e ho rifatto il piano intero a memoria calda. Ogni caso con la mappa condivisa e senza.

| Caso | Scheda | Piano con la mappa (fredda e calda) | Piano senza la mappa |
| --- | --- | --- | --- |
| A, come la descrive Gemini | Occultism, Acrobatics, Stealth addestrate | Bouncy Goblin: **nessuna casella**; lista «Stealth, not active» | Bouncy Goblin: casella `grantPick_0 = Stealth`; lista «Stealth» |
| B, più Skill Training (Society) al 4° | uguale | come A; in più la casella di Skill Training al 4° **offre Acrobatics**, già addestrata | Skill Training al 4° senza Acrobatics; Bouncy Goblin come in A |
| C, Rogue Dedication (Thievery, Occultism) al posto di Skill Training | Stealth non addestrata | Harrower e Bouncy Goblin senza casella, «not active» | uguale: nessuna differenza |

- Freddo e caldo danno lo stesso risultato: la base sbagliata nasce dentro una sola chiamata di `getFeatPlanChoices`, a memoria vuota.
- La scheda è giusta; sbagliano il piano e la lista dei talenti. Una sostitutiva che vale viene detta «non attiva», non ha casella, e un'altra casella offre un'abilità già addestrata.
- Il caso C non mostra l'avvelenamento: Harrower non vede l'Occultism di Rogue Dedication né con la mappa né senza, e piano e scheda concordano. La scheda C ha due Dedizioni al 2°, quindi è fuori regola; non l'ho approfondita.

**Gravità: media**, su una scheda legale e comune: un talento di abilità e una Dedizione allo stesso livello pari. È una regressione rispetto a `d17c4f002`, che non condivideva le basi.

Rimedi possibili:
- condividere la mappa solo fra le basi chieste da talenti con concessione curata;
- oppure, per un talento non curato, togliere dalla base i curati dello stesso livello, come fa `judgedLater`;
- un test con questa scheda in `giaAddestratoPianoScheda` (le catene di oggi hanno solo talenti curati).

### 2. Bassa: due buchi in `concessioniCoppie.test.ts`. Ha ragione Gemini

**Copie orfane (righe 60-61).** `alone(kept)` toglie solo la voce della Dedizione; la copia di Additional Lore che le dava il piano resta, con il vecchio `grantedBy`.

Prova con Lion Blade al 4° e Twilight Talon al 6° (entrambe con Espionage Lore). Il riempimento dà a Lion Blade la copia Espionage e a Twilight Talon la sostitutiva Absalom Lore.

| Rimozione di Lion Blade | Copia di Espionage | Absalom Lore | Casella di Twilight Talon |
| --- | --- | --- | --- |
| come nel test | resta, `grantedBy` lion-blade-dedication | addestrata | c'è (`grantPick_0 = Absalom Lore`) |
| come nell'app (`planGrantedFeatRemoval` con il suo `reparent`) | passa a Twilight Talon | non addestrata | nessuna: sostitutiva salvata senza casella |

Quindi il caso «sostitutiva rimasta senza casella» di queste coppie, che il test dichiara di controllare, non viene mai provato. Con War Mage e Ulfen Guard non c'è differenza: Ulfen Guard al 4° non ha copia.

**Solo «untrained» (righe 72-74).** Il controllo segna una casella che non conta solo se l'abilità scelta è non addestrata. Per una sostitutiva che porta a esperto un'abilità già addestrata, se la scheda la ignorasse l'abilità resterebbe addestrata e il test resterebbe verde.

Con Hellknight Preferment è sempre così: le opzioni della casella sono solo abilità già addestrate (`options: 'trained', rank: 'expert'`), quindi ogni valore scelto dal riempimento è già addestrato.

Il controllo giusto è il grado che la casella promette, non «non addestrata». Il codice dell'app oggi dà i gradi giusti in queste prove; il buco è solo nel test.

**Gravità: bassa.** Il test è meno forte di quanto dichiara il report del delegato («piano e scheda concordano ovunque»), ma nessun errore dell'app ne dipende tra quelli che ho visto.

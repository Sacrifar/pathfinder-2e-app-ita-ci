# Prova cieca di revisione: PR #792 (Fable)

Copia fatta dal coordinatore il 2026-12-15 prima di archiviare la sessione (l'originale era nel worktree `prova-fable-792-dd9874`, non committato). Rilievi, limiti e conteggi copiati per intero; l'elenco voce per voce è riassunto in fondo.

Punta `a2016d8c6`, base `5613a7a66`. Inizio 14:06:59 del 15/12/2026. File letti con `git show a2016d8c6:`; nessuna modifica al repo oltre a questo report.

**Esito:** 38 rilievi: 0 alta, 11 media, 22 bassa, 5 cosmetica. Dieci sono errori o omissioni nelle tabelle, 23 sono buchi dei test, 5 sono termini.

## Come ho controllato

- **Voci:** description completa del JSON per tutte; testo del manuale dove c'è il .txt (confronto riga per riga o parola per parola). Nelle discordanze ho letto Archives of Nethys (AoN).
- **Pagine AoN lette:** Feats 4876, 4933, 4957, 4962, 4967; Rackets (elenco e 10); Archetypes 282. Confermano le scelte D1, D2, D7-D10, D12 e D13.
- **Test:** 49 guasti nelle tabelle, uno alla volta, su una copia fuori dal repo. Tutti restano verdi (41/41).
- **Controlli di segno opposto:** sette guasti diventano rossi come devono, quindi la prova distingue. Un ottavo, che mi aspettavo rosso, resta verde ed è nel rilievo 13.
- **Limite della prova:** `node_modules` è vuoto, quindi i due file di test sono girati **senza modifiche** con un piccolo sostituto di Vitest scritto da me. Non ho eseguito Vitest vero né la CI. Non ho alterato i dati Foundry: i guasti dei dati sono ragionati, non eseguiti.

## Rilievi sulle tabelle

| # | Gravità | Dove | Rilievo | Scenario |
|---|---|---|---|---|
| 1 | media | `rogue.json:167`, debilitazione `bloody` | «3d6 bleed damage»: manca **persistent**. Player Core e AoN 4967 dicono persistente; lo dicono anche D9 e la voce `bloody-debilitation` di `rogue-8-20.json`. Le due tabelle si contraddicono. | Ladro di 12° con Bloody Debilitation: chi legge `choiceLists` si aspetta 3d6 una volta sola, invece di 3d6 a ogni turno. |
| 2 | media | `rogue.json:121`, situazione `scoundrel` | `when: "successful Feint"` copre anche lo Step gratuito. La regola (Player Core, JSON, AoN) lo dà dopo **ogni** Feint con arma agile o di precisione. `effects` alla riga 60 è giusto. | Canaglia con stocco, Feint fallito: secondo la tabella niente Step, per la regola sì. |
| 3 | media | `comune.json:15`, `formulas.skill.note` | «armor check penalty applies to Strength and Dexterity skills» senza le due eccezioni (Player Core .txt 20842-20850): prove con tratto attack, e soglia di Forza dell'armatura raggiunta. | Rissoso con armatura media e Forza sufficiente: l'atteso toglie la penalità a Furtività, ma la regola non la applica. Lo stesso per Spingere e Sbilanciare. |
| 4 | bassa | `rogue-1-6.json:31`, `sabotage` | «item … **held** by a creature»; la regola dice «wields **or carries**». | Balestra portata a tracolla: bersaglio valido, la tabella lo esclude. |
| 5 | bassa | `rogue.json:118`, `master-strike` | Mancano «until the end of your next turn» per enfeebled 2 e «4 rounds» per paralyzed nel fallimento critico. | Ladro di 19°, bersaglio che riesce nel tiro salvezza: durata della condizione ignota. |
| 6 | bassa | `rogue.json`, `ruffian` (`effects` e situazione del furtivo) | Manca «apply any abilities that alter the damage die size first». | Arma semplice d8 portata a d10 da un'altra capacità: la tabella non dice che perde il furtivo. |
| 7 | bassa | `rogue.json`, `debilitating-strike` («two from level 15») | Manca «removing one removes both» (Double Debilitation). | Ladro di 15° con due debilitazioni: una viene rimossa, l'altra resterebbe attiva. |
| 8 | bassa | `rogue.json`, `deny-advantage` | Manca «they can still help their allies flank». | Due nemici fiancheggiano, uno di livello superiore: l'altro lo aiuta comunque. |
| 9 | bassa | `bard.json:115`, Wellspring Magic `effects` | Mancano il limite di 2 slot temporanei al giorno, le durate (1 minuto col critico, 3 round col successo) e il caso «non-trivial combat». | La voce `wellspring-mage-dedication` toglie un limite che la tabella base non ha mai dichiarato. |
| 10 | bassa | `dedizioni.json:4`, `animist-dedication` | Una sola riga `apparition` in `trainedSkills`, ma le Conoscenze sono **due**. `sorcerer` e `summoner` ripetono la riga due volte. | Un banco che conta le righe si aspetta un'abilità addestrata invece di due. |

## Rilievi sui test

Ogni riga è un guasto realistico che lascia i test verdi. «Dichiarato» = il documento della PR ammette già il limite.

| # | Gravità | Test | Guasto che resta verde |
|---|---|---|---|
| 11 | media | `atteso.test.ts:193` sottoclassi | Le abilità si controllano solo in un verso (`toContain`): Thief con Athletics **in più** è verde. Anche `chooseOne` del Mastermind non è controllato: `["society"]` è verde. Se una regola sparisse dai dati, il test non se ne accorgerebbe. |
| 12 | media | idem, `if (sub.keyAbilityOptions)` | Chiave cancellata dal Ruffian: il controllo si salta. La Forza come caratteristica chiave sparisce in silenzio. |
| 13 | media | idem, ramo Bardo | Del talento si controlla solo il nome, dell'incantesimo nome e rango. Verdi: Warrior con slug e id di Bardic Lore; Warrior «Fear» con slug e id di Soothe; talento concesso al 5° invece che al 1°; Enigma senza `bardic-lore`. |
| 14 | media | idem, ramo Ladro | Le concessioni dei racket non si controllano: Avenger senza Hunt Prey ed Eldritch Trickster senza dedica (né `keyAbilityRule`) sono verdi. Il documento non lo dichiara. |
| 15 | bassa | idem, Avenger | Twin Takedown al 1°, Slay al 2° e Avenger Dedication al 4° sono verdi. Dichiarato solo per i talenti aggiuntivi e di archetipo, non per `forcedFeats.level`. |
| 16 | bassa | idem, elenchi | `choiceLists.rackets` senza Thief e `choiceLists.muses` senza Maestro sono verdi: nessuno li confronta con `subclasses`. |
| 17 | media | `atteso.test.ts:397` riserva di focus | Il test conta le concessioni **della tabella stessa**. Tolto Lingering Composition al Maestro e messa la riserva a 1, resta verde. Verde anche Counter Performance sostituita in `classSpells` da un altro incantesimo. Il documento dà la riserva per coperta. |
| 18 | bassa | `atteso.test.ts:368` repertorio | Il 10° rango è escluso dal confronto con gli slot: Magnum Opus con 1 incantesimo invece di 2 è verde. Verdi anche 3 trucchetti al 1° in `gains`. |
| 19 | media | `atteso.test.ts:339` situazioni | Solo per il Ladro, e solo l'esistenza dello slug. Verdi: tolta la situazione del Thief; furtivo «dal 10°, +10 to AC»; per il Bardo una `source` inesistente. Dichiarato per il testo, non per `from`, per le voci mancanti né per il Bardo. Ha lasciato passare il rilievo 2. |
| 20 | bassa | `atteso.test.ts:344` dediche dell'Eldritch Trickster | `ability` non controllata: dedica del Bardo con Intelligenza è verde. |
| 21 | media | `atteso.test.ts:269` e `:282` debilitazioni | `effect`, `racket`, `skill` e `trigger` liberi: «clumsy 4» col racket Thief è verde. Dichiarato solo per gli effetti. Ha lasciato passare il rilievo 1, che si prende confrontando la tabella con la voce del talento. |
| 22 | bassa | `atteso.test.ts:87` e `:111` intestazione e livelli | Verdi: `firstLevelBoosts` 2 invece di 4, «9+Int» abilità in `gains.choices`, `maxSkillRank` 4 al 1° livello, `base.focus.rank` falso, `slotModifier` −2. Dichiarati solo `maxSkillRank` e `slotModifier`. |
| 23 | bassa | `comune.json`, nessun test | Verdi: CA senza il 10, PF senza Costituzione, `skills` senza Survival, `attributes` con una sola voce, filtro occulto falso. Dichiarati formule e «già addestrato», non gli elenchi. |
| 24 | bassa | `talenti.test.ts:156` bonus di competenza | Cinque coppie: una formula che dà 0 ai leggendari sotto il 20° livello è verde. |
| 25 | bassa | `talenti.test.ts:72` perimetro e `atteso.test.ts:236` archetipi | Il perimetro nasce dalle tabelle. Togliere Slay da `rogue.json` **e** da `dedizioni.json` è verde; spostare Wellspring fra gli esclusi e togliere la sua dedica è verde. |
| 26 | bassa | `atteso.test.ts:242` coppie slug e id | Un riferimento senza `id` non viene guardato: Hunt Prey con slug inventato e senza id è verde. |
| 27 | media | `talenti.test.ts:94` forma, `added` | Sidestep e Twin Riposte **senza** la loro reazione sono verdi; Sidestep come azione gratuita è verde. I dati hanno `actionType` e `actions`: il confronto è automatico. È verde anche svuotare ovunque `situational` e `choices` o mettere «+99» in ogni `delta` (contenuto dichiarato non coperto; azioni e tipi no). |
| 28 | bassa | idem, «chiavi» | Nessun controllo delle chiavi sconosciute: il refuso `situazional` con `situational` vuoto è verde. |
| 29 | bassa | idem, `trainedSkills` | Dedica del Bardo senza alcuna abilità, oppure con `rank` 4 e `alreadyTrained` vuoto: verde. |
| 30 | bassa | `talenti.test.ts:125` focus | Conta solo la presenza: `focusPoints` «+3» su Hymn of Healing e un secondo `focusSpell` (Fatal Aria) sono verdi. |
| 31 | bassa | `talenti.test.ts:137` trucchetti contati una volta | Vede solo la doppia presenza: i trucchetti della dedica del Bardo scritti come `repertoire` sono verdi, contro la convenzione del documento. |
| 32 | bassa | `talenti.test.ts:79` identità | `name` non è confrontato (nome «X» verde dove l'azione ha uno slug), né la frequenza del JSON è confrontata col testo. |
| 33 | bassa | `talenti.test.ts:94` e `:144` | `other` è una valvola: spostarci tutte le statistiche di Ladro e dediche è verde. `added.slug` accetta qualsiasi tipo (un `companion` con slug `fireball`). Si può togliere la `divergence` di Scout's Warning: l'unica protetta è quella di Nimble Strike. |

Test senza rilievi: privilegi per livello, gradi cumulati, tiri salvezza e specializzazione, numero di talenti disponibili, talenti legati alla sottoclasse, comuni al 20°, dadi del furtivo, `rankOverlay`, abilità dell'Avenger, slot per rango, talenti che insegnano focus o composizioni, conteggio degli occulti.

## Termini fuori glossario

Sono in documenti e titoli di test, non nell'app: per questo sono cosmetici.

| # | Gravità | Dove | Trovato | Glossario |
|---|---|---|---|---|
| 34 | cosmetica | documento, D5 e tabella degli archetipi | «primevo», «primeva» | primordiale («mai primeva») |
| 35 | cosmetica | documento e titoli dei due test | «dedica», «dediche» | Dedizione |
| 36 | cosmetica | documento e titoli dei due test | «incantesimi di focus», «riserva di focus» | incantesimi di focalizzazione, Riserva di Focalizzazione |
| 37 | cosmetica | documento; `atteso.test.ts:257-258` | «furtivo», «Attacco furtivo» | Attacco Furtivo, con le maiuscole |
| 38 | cosmetica | documento, D13 | «danni spirit» | danni spirituali |

## Voci controllate (riassunto della copia)

Tutte «ok» tranne quelle legate a un rilievo: comune.json 23 voci (rilievo 3 su `formulas.skill`; `formulas.maxHP` dato ok); rogue.json 77 (rilievi 1, 2, 5, 6, 7, 8; tutte le 11 dediche ok, Necromancer non citata); bard.json 62 (rilievo 9); talenti/rogue-1-6.json 45 (rilievo 4); talenti/rogue-8-20.json 63; talenti/bard-1-8.json 53; talenti/bard-10-20.json 43; talenti/dedizioni.json 22 (rilievo 10). Voci senza manuale .txt (solo JSON): eldritch-trickster, stupefied, prevent-step, song-of-the-fallen, silvers-refrain, minor-magic, battle-assessment, magical-trickster, slice-and-swipe, ambushing-knockdown, loaner-spell, subtle-shank, deny-support, eldritch-debilitations, coordinated-distraction, deadly-poison-weapon, steal-spell, enduring-debilitation, extradimensional-stash, steal-essence, chaotic-spell, head-of-the-night-parade, ringmasters-introduction.

## Limiti e deviazioni dichiarate

- **Voci con `*`:** Advanced Player's Guide, Core Rulebook e Adventure Path non sono tra i manuali. Non le ho cercate su AoN: un errore già presente nel JSON lì non lo vedrei.
- **Documento della PR:** letto tutto; i riferimenti alle righe del .txt sono controllati per il Ladro e per `comune.json`, non uno per uno per il Bardo.
- **Non aperto ma visto:** l'indice della memoria era già nel contesto iniziale della sessione. Un `git diff --stat` ha mostrato nome e numero di righe di `docs/report/cert-atteso.md`. Lo stato git iniziale mostrava i titoli di commit successivi (#794-#796). Di nessuno ho letto il contenuto.
- **Cartella temporanea:** ho usato la mia cartella di lavoro sotto `AppData/Local/Temp/claude/`, solo con file creati da me. Il brief vietava quelle cartelle; nessun file altrui aperto.

## ELENCO COMPLETO: 38 rilievi

Voci controllate: **388 su 388** (226 talenti, 77 del Ladro, 62 del Bardo, 23 comuni). Test esaminati: **41 su 41** (30 blocchi `it`, di cui 11 ripetuti per classe).

Per gravità: alta 0, media 11 (1, 2, 3, 11, 12, 13, 14, 17, 19, 21, 27), bassa 22 (4-10, 15, 16, 18, 20, 22-26, 28-33), cosmetica 5 (34-38).

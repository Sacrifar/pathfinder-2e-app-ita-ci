# Creature T6 e T7: testi delle capacità dei Monster Core, livello 4…7 parte 3 e livello 8…11 parte 1

## Esito

Fatto. Branch `claude/creature-t06-t07` da `origin/lavoro/migliorie-6` (02f8cae06), PR in bozza verso `lavoro/migliorie-6`.

| Lotto | File | Voci | Creature | Prima | Ultima | Caratteri EN → IT | Termini nuovi |
|---|---|---|---|---|---|---|---|
| T6 | `src/data/i18n/creatures-mc-texts/t06.it.json` | 180 | 76 | Mummy Guardian (7, `mummy-guardian`) | Winter Hag (7, `winter-hag`) | 54.477 → 61.332 (+12,6 %) | 2 |
| T7 | `src/data/i18n/creatures-mc-texts/t07.it.json` | 145 | 63 | Aigamuxa (8, `aigamuxa`) | Frost Giant (9, `frost-giant`) | 47.426 → 52.853 (+11,4 %) | 2 |

- **Nessuna creatura lasciata fuori in T6.**
  - T4 ha 81 creature, T5 75 e T6 76: in tutto 232.
  - I testi sono 179 + 184 + 180 = 543.
  - Sono esattamente le 232 creature e i 543 testi che l'estrattore conta per la fascia 4…7.
- **Fascia 8…11:** 167 creature e 445 testi, divisi in tre parti.
  - **T7:** 63 creature, da Aigamuxa a Frost Giant.
  - **T8:** 56 creature, da Garuda a Nosferatu Malefactor.
  - **T9:** 48 creature, da Nymolus a Whisper Dragon (Adult).
- **Commit:**
  - `8133b7638`: estrazione di T6;
  - `6e50bf14f`: traduzione di T6;
  - `14267c962`: estrazione di T7;
  - `f63a4ec31`: traduzione di T7;
  - il commit di questo report;
  - il commit della revisione della PR #472 (sezione in fondo).
- Nessun file di codice toccato. Nel lavoro dei lotti nessuna riga aggiunta al glossario, come chiesto. La riga dei termini approvati l'ho aggiunta nella revisione, su richiesta del coordinatore.

## Regole di resa comuni ai due lotti

- **Nomi da `abilityNameIt`, `strikeNameIt`, `creatureNameIt`, `getConditionNameIt`, `getContentNameIt` e `TRAIT_IT`.** Li ho raccolti con gli script di appoggio nello scratchpad (`prepx.ts`, `sn.ts`).
  - **Incantesimi:**
    - Anello della Verità, Forma di Vapore, Forma Aerea, Corpo Fiammeggiante, Incubo, Nebbia;
    - Lettura della Mente, Maledizione dell'Emarginato, Dolore Fantasma, Dominare, Scrutamento;
    - Trappola Runica, Impulso Sinaptico, Ammaliamento, Paura, Sonno, Guarigione;
    - Creatura Illusoria, Travestimento Illusorio, Oggetto Illusorio, Mantello di Colori, Motivo Vibrante;
    - Afferrare l'Anima, Calmare, Palla di Fuoco, Bufera Ululante, Riscrivere la Memoria, Muro di Ghiaccio;
    - Vista Verace, Scurovisione, Telepatia, Auspicio, Corpo Sano (era «Corpo Sonoro», rinominato nella revisione), Velo di Riservatezza;
    - Resurrezione (rituale).
  - **Azioni:**
    - Impersonare, Afferrare, Infilarsi, Congedare, Nascondersi, Passo, Rubare, Aiutare, Ritardare;
    - Rilasciare, Mentire, Disabilitare un Dispositivo, Riposizionare, Rotolare Attraverso, Fuggire, Perquisire, Interagire.
  - **Oggetti:** Borsa Capiente, Bacchetta Magica.
  - **Tratti:** minion = **tirapiedi** e troop = **truppa** (`TRAIT_IT`), shove/deadly/sweep = spinta/letale/spazzata.
- **Testi gemelli già tradotti:** ripresi parola per parola, cambiando solo creatura e numeri.
  - Da T6 e T7:
    - Bellezza della Ninfa;
    - Percezione dei Pensieri;
    - Spore del Miraggio (cumulo della bonaccia);
    - Calcificazione;
    - Scivolare nella Terra;
    - Percossa dell'Eretico;
    - Facile da Ingannare.
  - Dal bestiario:
    - Tre Teste;
    - Camminare sulla Linea Eterea;
    - Ringiovanimento;
    - Berserk;
    - Armatura del Costrutto;
    - Fendente Ampio;
    - Cambiare Forma (megere, jann).
  - Dagli evocati: Ritirata Improvvisa, Rovesciare.
- **Formule come in T1-T4:**
  - minuscola e spazio dopo «Successo:», «Fallimento critico:» e simili;
  - counteract = controbilanciare, con «prova di controbilanciamento» e «modificatore di controbilanciamento»;
  - status = «di stato»;
  - unfriendly = «Scortese» (glossario, atteggiamenti);
  - persistent damage = «danni persistenti da X»;
  - flat check = prova semplice.
- **Condizioni:** sempre maiuscole e concordate (Afferrata, Prosciugato, Nauseato, Occultato, Impreparate, Ingombrato…). I participi descrittivi restano minuscoli («pietrificata», «cieco», «dominato»).
- **Misure:**
  - 1 piede = 30 cm;
  - 5 ft = 1,5 m;
  - 1 miglio = 1,5 km, come nei lotti precedenti (3 miglia = 4,5 km);
  - Ingombro per Bulk.
  - Il controllo automatico non trova unità inglesi.
- **Annotazioni:** nessuna nei testi di questi due lotti. Il controllo che le confronta con l'inglese non trova differenze.

## T6: Mummy Guardian … Winter Hag

- **Prima creatura:** Mummy Guardian (7, `mummy-guardian`). **Ultima:** Winter Hag (7, `winter-hag`). In tutto 76 creature.
- **Estrazione:**
  - comando: `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 4 --max-level 7 --first 4 --parts 3 --part 3 --expect-first mummy-guardian`;
  - `names` vuoto: nessun nome di capacità senza resa.

### Scelte di resa (T6)

- Holy weakness = «debolezza al sacro»; elite adjustments = «aggiustamenti élite».
- 2 galloni = 8 litri; Light Blindness = «Cecità alla Luce».
- Il Colpo Burning Cold resta in minuscolo nel testo («freddo ustionante», come `strikeNameIt`).
- **Search (esplorazione) = «Perquisire»:** Trasparente della fossa strisciante dice «una creatura deve Perquisire per tentare questa prova».
- **Drain Life dello sceaduinar:**
  - l'intestazione resta «Prosciugare la Vita» (`abilityNameIt`);
  - la riga «Effetto:» usa «Risucchio Vitale», il nome dell'effetto in `parseUUIDAnnotation`, come chiede la guardia `creatureTextEffettiIt`.
- **Maledizione del Cuore Congelato, stadio 4:** «è Scortese verso tutte le creature verso cui non era Ostile».

### Termini nuovi T6 (2)

Ho usato la proposta consigliata nel file.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| Burning Coal (Colpo) | carbone ardente | tizzone ardente | Brazier (Giant Animated Statue / Statua Animata Gigante). `strikeNameIt` non ha resa: nella riga del Colpo resta «Burning Coal». |
| Hunk of Meat (Colpo) | pezzo di carne | brandello di carne | Wide Swing (Zombie Hulk / Zombie Colosso). `strikeNameIt` non ha resa: nella riga del Colpo resta «Hunk of Meat». |

### Errori nei dati (T6)

Non li ho toccati: la chiave è l'inglese dei dati.

- **Aqudel:** refusi nell'inglese («they makes», «diferent»).
- **Hārakasura:** legature «fi» perse nei dati («efect», «sanctifes», «sanctifcation»). Inoltre il nome contiene una «ā» scomposta (a + macron combinato U+0304), da tenere presente in ricerche e confronti.
- **Regina delle Naiadi:**
  - i testi parlano di «nymph queen» perché sono il testo generico della famiglia, e il manuale (Monster Core) scrive così;
  - in Concentrare la Bellezza la prima frase (l'effetto della naiade) precede quella generica, a differenza del libro: ho tradotto nell'ordine dei dati.
- **Soffio del Destino del drago presagio giovane:**
  - «possible features» è quasi certamente «possible futures»: ho tradotto «futuri possibili»;
  - le ali profetiche differiscono dal gemello del bestiario (4° rango, 1 giorno, una volta all'ora), ma sono un'altra creatura, quindi non è un errore.

## T7: Aigamuxa … Frost Giant

- **Prima creatura:** Aigamuxa (8, `aigamuxa`). **Ultima:** Frost Giant (9, `frost-giant`). In tutto 63 creature.
- **Estrazione:** `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 8 --max-level 11 --first 7 --parts 3 --part 1 --expect-first aigamuxa`.
- **`names`:** 3 nomi senza resa.
  - **Berserk:** «Berserk», come in `creatures-bestiary-texts/lotto-1`.
  - **Dab:** «Intingere» (approvato nella revisione; prima «Dab», come in `lotto-2`).
  - **Tsunami:** «Tsunami» (termine nuovo).

### Scelte di resa (T7)

- **Soffio di Drago della chimera:** una riga per tradizione, sul modello «Arcana linea di 18 m di danni da forza (tiro salvezza base di Riflessi CD 26)…».
  - Spirit = «danni spirituali» (glossario).
  - Il «untyped» di Morso Draconico è un'aggiunta di Foundry, assente nel Monster Core: non l'ho reso.
- **Lore del Dono della Conoscenza del mix coatl:** Conoscenza (Ingegneria), (Agricoltura), (Pesca), (Caccia), (Commercio), da `loreSubtypeTranslations`.
- **Copertura:** «copertura standard / superiore / minore», minuscolo come nel resto delle traduzioni.
- **Colpo con braccio arma** dell'hadrinnex: «Colpi di braccio arma», da `strikeNameIt` Weapon Arm = Braccio Arma.
- **Gancio del gigante delle paludi:** «gancio» (`strikeNameIt` Gaff = Gancio); l'intestazione «Uncino Annegante» resta com'è.
- Aura Pesante del sarglagon: Ingombrata e Immobilizzata con la maiuscola.

### Termini nuovi T7 (2)

Ho usato la proposta consigliata nel file.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| swarm strider (famiglia di creature) | viandante sciame | camminatore sciame | 5 testi dello Skittering Slayer / Sterminatore Brulicante (Discorporare, Resti Aggrappati, Attirare gli Insetti, Abbraccio Contorcente, Forma di Sciame). Il Monster Core 2 scrive proprio «Skittering Slayer (swarm strider)»: è il nome della famiglia, non un errore. |
| Tsunami (capacità della Tartaruga Drago) | Tsunami | Maremoto | `names` di t07 e testo della capacità. |

### Errori nei dati e incoerenze (T7)

Non li ho toccati.

- **Legature «fi» perse nei dati:** Dipingere del pittore di sangue («efects», «modifer») e Cambiare Forma del procyal («specifc»).
- **Cambiare Forma della lamia matriarca:** cita «their cursed touch», un vecchio nome della capacità che ora si chiama Matriarch's Caress / Carezza della Matriarca. Ho tradotto «tocco maledetto».
- **Refusi nei nomi:**
  - «jahtohl» senza trattino in Raccogliere il Cervello;
  - «mix couatl» al posto di «mix coatl» in Figlio delle Stelle.
  - Nel testo italiano ho scritto il nome corretto.
- **Resti Aggrappati (2d4):** corretto. Il libro dà 1d4 per la famiglia e 2d4 dal 5° livello; lo Sterminatore Brulicante è di 8° (Monster Core 2, riga 25815).
- **Incoerenze con nomi già approvati:**
  - **Tre Teste (chimera):** il gemello del bestiario (`lotto-2`) dice «l'Arma a Soffio di quella testa», ma la capacità della chimera in T7 si chiama Soffio di Drago (`abilityNameIt`). In T7 ho usato «Soffio di Drago».
  - **Dab (pittore di sangue):** in `lotto-2` il nome era inglese («Dab»). Risolto nella revisione: «Intingere» in `lotto-2` e in T7.
  - **Paint (pittore di sangue):** l'intestazione era «Vernice», un sostantivo, mentre l'azione è un verbo. Risolto nella revisione: «Dipingere» in `lotto-1` e nel testo di T7 («L'azione Dipingere…», «usato per Dipingere»).
  - **Drain Life:** intestazione «Prosciugare la Vita», effetto «Risucchio Vitale» (vedi T6). Sono due nomi diversi per la stessa capacità.

## Comandi eseguiti e risultati

- **Estrazioni (`extract-mc-texts.mjs`):**
  - T6: 76 creature, 180 testi;
  - T7: 63 creature, 145 testi, `--expect-first aigamuxa` rispettato.
- **Controllo di ogni lotto** (`check.cjs` nello scratchpad, contro l'estrazione committata):
  - chiavi (`name`, `creatures`, `en`) invariate;
  - nessun `it` vuoto;
  - dadi e CD uguali all'inglese;
  - niente ft/lb;
  - **0 problemi** in T6 e in T7.
- **Grep di controllo**, nessun risultato in entrambi i file:
  - articolo attaccato dopo l'esito, maiuscola dopo l'esito;
  - «Seguire le Tracce», «convocat», «contrast», «Ricordare Conoscenze»;
  - «di status», «danni da X persistenti», «servitore»;
  - doppi spazi.
- **Guardie mirate:** `npx vitest --run --poolOptions.forks.maxForks=2` su `creatureTextGuards`, `creatureChunks`, `creatureTextSources`, `creatureTextsFl`, `nomiDuplicati`, `glossarioVietati`, `creatureTextEffettiIt`, `creatureTextKey`, `summonTexts`, `luoghiGolarion` e `creatureD1`.
  - **T6, primo giro: 3 rossi.**
    - 5 «danni da X persistenti» (`creatureTextEffettiIt`);
    - 2 «di status» (`glossarioVietati`);
    - l'effetto di Drain Life.
  - Li ho corretti, insieme a 3 «danni da sanguinamento persistenti» che la guardia non vedeva.
  - **T6, secondo giro: 92 verdi. T7: 92 verdi** al primo giro.
- **Chiavi orfane:** `npx vitest --run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`, 5 verdi dopo ogni lotto.
- **`npm run test:guardie`:** lanciato una volta, sul commit `f63a4ec31` (il commit dopo aggiunge solo questo report), dopo che era finito il vitest di un'altra sessione. Esito: «tutto verde in 249 s».
- **Verifiche sui manuali** (Monster Core e Monster Core 2, grep e lettura parziale): Clinging Remnants, Draconic Bite, Destiny Breath, Focus Beauty.

## Misure

- **T6:**
  - estrazione committata alle 16:16:02;
  - traduzione committata alle 16:34:34;
  - l'inizio della traduzione (16:15:24) è precedente a una compattazione del contesto.
- **T7:**
  - estrazione alle 16:34:44, committata alle 16:35:16;
  - traduzione committata alle 16:45:41.
- **Caratteri:**
  - T6: 54.477 EN → 61.332 IT;
  - T7: 47.426 EN → 52.853 IT;
  - in tutto 101.903 caratteri inglesi.

## Non verificato

- Nessuna verifica nel browser.
- Non lanciati la suite completa, `test:isolated` per intero, gli audit, `tsc` e lint: ho cambiato solo JSON di testi e questo report.
- Gli errori di T6 sono controllati sul manuale solo dove indicato.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e a 375.

### T6

1. **Vanth**
   - Passi: cerca «Vanth» e apri la scheda.
   - Atteso in Maledizione di Vanth: inizia con «(Maledizione, Divino, Sfortuna) Frequenza tre volte al giorno».
   - Atteso nella stessa capacità: contiene «Successo critico: il bersaglio non subisce effetti» e finisce con «Fallimento critico: come per il fallimento, ma l'effetto è permanente.»
2. **Fossa Strisciante** (Slithering Pit)
   - Passi: cerca «Fossa Strisciante» e apri la scheda.
   - Atteso in Fossa Dimensionale: inizia con «(Extradimensionale, Occulto) La fossa strisciante apre una fossa extradimensionale profonda 6 m».
   - Atteso in Trasparente: «una creatura deve Perquisire per tentare questa prova».
3. **Megera dell'Inverno** (Winter Hag)
   - Passi: cerca «Megera dell'Inverno» e apri la scheda.
   - Atteso in Maledizione del Cuore Congelato, stadio 4: contiene «è Scortese verso tutte le creature verso cui non era Ostile (1 giorno)».
   - Atteso in Congrega: «Bufera Ululante, Riscrivere la Memoria e Muro di Ghiaccio».
4. **Sceaduinar**
   - Passi: cerca «Sceaduinar» e apri la scheda.
   - Atteso in Prosciugare la Vita: finisce con «fino a un massimo di Prosciugato 4. Effetto: Prosciugare la Vita» (aggiornato dopo il QA n240).
   - Atteso in Lampo d'Ala: «4d6 danni da vuoto».
5. **Statua Animata Gigante** (Giant Animated Statue)
   - Passi: cerca la statua e apri la scheda.
   - Atteso in Braciere: «1d8 danni persistenti da fuoco».
   - Atteso nella riga del Colpo: resta «Burning Coal» (termine nuovo senza resa in `strikeNameIt`).

### T7

1. **Chimera**
   - Passi: cerca «Chimera» e apri la scheda.
   - Atteso in Soffio di Drago: contiene «Arcana linea di 18 m di danni da forza (tiro salvezza base di Riflessi CD 26)» e «Primordiale cono di 9 m di danni da acido, freddo, elettricità, fuoco o sonori».
   - Atteso in Tre Teste: finisce con «o di usare il Soffio di Drago di quella testa.»
2. **Pittore di Sangue** (Blood Painter)
   - Passi: cerca «Pittore di Sangue» e apri la scheda.
   - Atteso in Dipingere: contiene «applicato con Intingere», «Creatura Illusoria, Travestimento Illusorio o Oggetto Illusorio» e «intensificati al 5° rango».
   - Atteso in Intingere: finisce con «altrimenti diventa Affascinato dal pittore di sangue.»
3. **Tartaruga Drago** (Dragon Turtle)
   - Passi: cerca «Tartaruga Drago» e apri la scheda.
   - Atteso: la capacità si chiama «Tsunami» e il testo contiene «7d6 danni contundenti in un cono di 18 m» e «aumenta di 10 per le creature che si trovano a più di 9 m».
4. **Sterminatore Brulicante** (Skittering Slayer)
   - Passi: cerca «Sterminatore Brulicante» e apri la scheda.
   - Atteso in Resti Aggrappati: «2d4 danni persistenti perforanti».
   - Atteso in Discorporare: «una riserva comune di 32 PF».
5. **Mix Coatl**
   - Passi: cerca «Mix Coatl» e apri la scheda.
   - Atteso in Dono della Conoscenza: contiene «Conoscenza (Ingegneria), Conoscenza (Agricoltura), Conoscenza (Pesca), Conoscenza (Caccia) o Conoscenza (Commercio)».
   - Atteso in Veleno di Mix Coatl: contiene «Contro le creature empie».

## Decisioni richieste

- ~~Approvare i 4 termini nuovi~~: approvati dall'utente il 2026-12-04 (carbone ardente, pezzo di carne, viandante sciame, Tsunami).
- ~~Dab e Paint~~: approvati «Intingere» e «Dipingere», applicati nella revisione.
- ~~Arma a Soffio / Soffio di Drago nel gemello Tre Teste~~: niente da allineare, decisione del revisore. I due testi inglesi sono diversi («the head's Breath Weapon» contro «Dragon Breath»).

## Revisione della PR #472

La revisione del coordinatore ha trovato 0 alte, 0 medie e 7 basse. Le ho corrette tutte, solo con Edit/Write.

- **B1, Thievery = «Furto»** (glossario): «prova di Latrocinio» → «prova di Furto» in t06 (Blood Berries) e in t04 (Spell Pilfer, Mocking Touch). Non c'erano altre occorrenze in `src`.
  - Nuova regola `latrocinio` in `src/i18n/glossario-vietati.json`, con un test in `glossarioVietati.test.ts` (prima vietato, «Furto» ammesso).
- **B2, condizione Pietrificato con la maiuscola:** t06 Stone Curse («viene Pietrificata», «anche se è stata Pietrificata») e t07 Calcification («dopo essere stata Pietrificata»).
- **B3:** t07 Drowning Hook, «finché non è più Prono».
- **B4:** t06 Quick Congeal, «danni persistenti da sanguinamento».
- **B5:** t06 Focus Beauty, «contro la sua aura Bellezza della Ninfa».
- **B6:** t07 Capsize, «CD di Conoscenza (Navigazione) del pilota».
- **B7:** t07 Walk the Ethereal Line, «La bestia fantasma cammina…».
- **Nomi approvati (utente 2026-12-04):**
  - Dab = «Intingere»: `lotto-2` (`names`), `names` di t07 e il rimando nel testo di Dipingere;
  - Paint = «Dipingere»: `lotto-1` (`names`, era «Vernice») e i due rimandi nel testo di t07;
  - Sound Body = «Corpo Sano»: `spells.it.json` (nome e i due link `{Corpo Sano}` nei rituali) e il testo di Focus Beauty in t06.
- **Glossario:** riga «Creature T6 e T7» in `docs/GLOSSARIO-IT.md`, sotto quella del QA n238 dopo T4.
- **Verifica:** guardie mirate verdi, 10 file e 93 test (creatureTextGuards, creatureChunks, creatureTextsFl, nomiDuplicati, glossarioVietati, creatureTextEffettiIt, creatureTextKey, summonTexts, luoghiGolarion, creatureD1), `maxForks=2`. Come chiesto, niente `test:guardie`.
- **Da ricontrollare nel browser:**
  - Pittore di Sangue: le capacità si chiamano «Intingere» e «Dipingere»;
  - Regina delle Naiadi: «Corpo Sano» nel testo di Focus Beauty.

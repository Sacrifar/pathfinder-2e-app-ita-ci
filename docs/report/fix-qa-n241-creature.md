# Fix dei fuori lista 5-11 del QA n241 (schede delle creature)

Branch `claude/fix-qa-n241-creature`, da `origin/lavoro/migliorie-6` (867888065). Fonte: `docs/report/qa-n241-ricontrollo.md` (branch `claude/qa-creature-n234`), sezione «Fuori lista (nuovi)», punti 5-11.

## Esito

I sette punti sono corretti in generale, non solo sulle creature del QA. Ogni fix ha un test; i tratti di allineamento hanno anche una guardia in `test:guardie`.

Restano da decidere i nomi nuovi: sono elencati in «Decisioni richieste» e finché mancano restano in inglese.
- il nome del Vermlek Centauro;
- 10 incantesimi legacy che i dati non hanno più.

Tutto è solo visualizzazione: la creatura salvata resta in inglese. Non ho toccato i testi delle capacità (`creatures-*-texts`), gli oggetti e gli incantesimi.

## File e comportamento

### Punto 1 (FL5): nomi italiani di incantesimi e rituali

- **Nuovo `src/utils/monsterSpellNames.ts`.** Contiene gli alias dei nomi vecchi che la tabella generata (`remasterAliases.generated.ts`, categoria `spells`) non conosce. Li ho verificati uno per uno sul testo dei dati: il vecchio incantesimo delle creature ha la stessa descrizione del nuovo.

  | Nome vecchio | Nome Remaster | Resa italiana | Creature |
  |---|---|---|---|
  | True Seeing | Truesight | Vista Verace | 149 |
  | Abyssal Pact | Demonic Pact | Patto Demoniaco | 31 |
  | Infernal Pact | Diabolic Pact | Patto Diabolico | 24 |
  | Wild Morph | Untamed Shift | Mutamento Selvaggio | 6 |
  | Planar Ally | Planar Servitor | Servitore Planare | 5 |
  | Wild Shape | Untamed Form | Forma Selvaggia | 4 |
  | Protective Ward | Protective Wards | Protezioni Difensive | 3 |

  Note sui rinomini:
  - La tabella generata ha «Trueseeing» attaccato.
  - Wild Shape sta tra i talenti.
  - Per i rituali dei patti ho confrontato la descrizione dell'Erinni con `diabolic-pact.json` e `demonic-pact.json`.
- **Detect Alignment (78 creature)** usa la resa già approvata dei sensi (creature N4): «Individuazione dell'Allineamento».
- **`GMMonsterStatBlock.tsx`:**
  - `findSpell` prova anche gli alias e toglie la «(» rimasta in coda («Speak with Plants (»);
  - un incantesimo che non è nei dati mostra il nome italiano della tabella, se c'è;
  - prima il ramo di riserva mostrava sempre `spell.name`.

### Punti 2 (FL5, FL11): tratti di allineamento

- **`monsterDisplay.ts`:** nuovi `ALIGNMENT_TRAITS`, `isAlignmentTrait`, `visibleCreatureTraits` e `monsterTraitLabels`. Buono, malvagio, legale e caotico non si mostrano più; sacro ed empio restano.
- Il filtro vale solo a schermo. Agile, critico e colonne del mazzo leggono l'elenco salvato com'è; anche Foundry tiene quei tratti solo per compatibilità (`document.ts`, «Preserve alignment traits»).
- **Dove si applica:**
  - statblock: tratti della creatura e dei Colpi, che coprono archivio GM, anteprima del selettore delle evocazioni e carta dell'evocazione;
  - riga dell'elenco del selettore delle evocazioni (`SummonPickerModal`, filtro prima del taglio a 3 tratti);
  - forme di battaglia (`BattleFormTab`): tratti della forma e dei Colpi.
- **Nei dati:** 2.506 creature hanno un tratto di allineamento; 127 Colpi e 170 altri oggetti delle creature ne hanno uno.
- **Guardia `src/utils/creatureAlignmentTraits.guard.test.ts`** (aggiunta a `scripts/test-guardie.mjs`):
  - `monsterTraitLabel(` senza filtro non si usa in componenti e pagine;
  - nelle viste delle creature nessun `.traits.split/map/filter/slice(` diretto, tranne i tratti degli incantesimi.

### Punto 3 (FL6): Colpi che sono oggetti

- **`summonLocalization.strikeNameIt`:** dopo la tabella dei Colpi e il nome dell'oggetto, un grado davanti («Greater Thunderstone») cerca il nome dei dati con il grado tra parentesi («Thunderstone (Greater)» = «Pietra Tonante (Superiore)»).
- La tabella vince sempre: «Greater Frost Rapier» resta «Fioretto Gelido Superiore». Così si risolvono 21 Colpi in tutto il bestiario, senza falsi positivi.
- Restano in inglese i Colpi che nei dati non hanno un oggetto con quel nome:
  - armi con rune («Greater Flaming Greataxe», «Greater Striking Rapier», «Greater Shock Maul»);
  - «Major Tanglefoot Bag».

### Punti 4-6 (FL7, FL8, FL9): note «while/when»

- **`monsterRowsIt.ts`:**
  - nuovo `conditionPhraseIt`: «while X» → «mentre X», «when X» → «quando X», anche con «not» («mentre non abita un corpo di centauro»);
  - `WHILE_STATE_IT` ora ha anche gli stati delle note di abilità, velocità e tiri salvezza (32 voci nuove, elencate in «Decisioni richieste»);
  - la nota della CA usa lo stesso helper;
  - `SKILL_NOTES_IT` ha in più «in dungeons» = «nei dungeon».
- **Abilità (`monsterTextIt.ts`):** «+19 when posing as a mundane wooden statue» → «+19 quando finge di essere una comune statua di legno» (Bestia Intagliata). Valgono anche le forme dopo un'altra nota:
  - «+14 in dungeons while wearing camouflage suit» → «nei dungeon mentre indossa la tuta mimetica»;
  - «to Leap while…» → «a Saltare mentre…».
- **Velocità:** le parentesi di primo livello si traducono anche se ne contengono altre. Per il Vermlek Centauro:
  - dati: «25 ft (40 feet (while Inhabiting a Centaur Body), 25 feet, burrow 15 feet (while not Inhabiting a Centaur Body))»;
  - resa: «… (12 m (mentre abita un corpo di centauro), 7,5 m, scavare 4,5 m (mentre non abita un corpo di centauro))»;
  - le parentesi doppie dei dati e «unfettered movement while in the forest» → «movimento libero mentre è nella foresta».
- **Tiri salvezza:**
  - «+4 to all saves while piloting Solar Jian II» → «+4 a tutti i tiri salvezza mentre pilota Solar Jian II»;
  - «+6 status to all defenses while driving» → «+6 di stato a tutte le difese mentre guida».
- **Conoscenza:** «Conoscenza (Ruby Phoenix Tournament)» resta così (nome proprio di Golarion, come da brief).
- **Copertura:** delle 37 note «while/when» trovate in tutto il bestiario che restavano inglesi, ora sono tutte tradotte. Le altre note di abilità, velocità e TS senza «while/when» (circa 130, 100 e 110 frasi) non erano in questo lotto: vedi «Seguiti».

### Punto 6 (FL9): tasti delle abilità a 375 px

- `GMMonsterStatBlock.tsx`: classi `gm-skill-roll` (contenitore) e `gm-skill-btn` (tasto).
- `gm-creatures.css`: il tasto va a capo (`white-space: normal`, `overflow-wrap: anywhere`, `max-width: 100%`). Prima `.btn` aveva `white-space: nowrap` e «Conoscenza (Ruby Phoenix Tournament) +38» (389 px) allargava la pagina a 434 px.

### Punto 7 (FL10): danni dell'anteprima Élite/Debole

- **`monsterTextIt.adjustmentFragmentIt`:** i frammenti di `adjustActionText` passano alla forma del glossario di `damageIt`. Esempi:
  - «1d6+4 bludgeoning damage» → «1d6+4 danni contundenti»;
  - «16d6+4 fire damage» → «16d6+4 danni da fuoco»;
  - «additional» → «danni aggiuntivi», «extra» → «danni extra»;
  - coppie «A or/and B» → «danni perforanti o taglienti»;
  - «DC N» → «CD N».
- Tutto o niente: una parola che non è un tipo di danno lascia il frammento com'è.
- Prima l'anteprima traduceva solo la CD. Il Drago Diabolico aveva lo stesso difetto («Hellfire Breath: 16d6 fire damage», «Hell's Sting: 8d6 mental damage»).
- Su tutto il bestiario restano in inglese 4 frammenti anomali dei dati: «energy damage», «healing damage» (2), «evil damage».

### Revisione #488 (0 alte, 0 medie, 1 bassa) e gradi degli oggetti

- **B1, `monsterTextIt.speedDetailIt`:** una velocità annidata con altro testo dopo la distanza si traduce intera o resta tutta in inglese.
  - Prima lo Shadowforged Guardian mostrava «(volare 30 feet in dim light)», cioè mezzo tradotto.
  - Ora la coda passa per una piccola tabella (`SPEED_TAILS_IT`: «in dim light» = «in luce fioca») o per `conditionPhraseIt` (while/when). Se la coda non è nota, il pezzo resta com'è («(40ft in Wheels Up)», «(fly 30 feet in bright moonlight)»).
  - A schermo `convertFeetInItalianText` porta poi la distanza in metri: «7,5 m (volare 9 m in luce fioca)» (test in `creatureQaN241.test.ts`).
- **Gradi dei nomi femminili e plurali in `equipment.it.json`** (fuori ambito, chiesto dal coordinatore). Il grado tra parentesi ora concorda con il sostantivo che apre il nome; le sorelle già giuste («Fiala di Acido (Moderata)», «Biglie d'Etere (Moderate)») facevano da modello.
  - Femminili singolari, «(Moderato)» → «(Moderata)»:
    - Fiala del Terrore, Gomma da Masticare Scoppiettante, Margherita dei Nani, Pasta Emetica, Forgia dell'Essenza;
    - 4 Bombe;
    - 13 Pozioni, più le 5 Pozioni di Soffio Energetico («(Fuoco, Moderata)»);
    - Lanterna Nauseante, Patina Fondente Rapida, Maschera Branchiale Costola Rossa;
    - Runa di Rinforzo, Rappresaglia, Freccia Roc, Corda dell'Arrampicata.
  - Femminili singolari, «(Supremo)» → «(Suprema)»: Runa di Rinforzo, Veste da Biblioteca, Estinzione, Catena di Fuoco Fatuo.
  - Plurali, con il grado al plurale come le sorelle «(Superiori)», «(Moderati)»:
    - Piastre Ablative per Armatura e per Scudo (5 gradi ciascuna);
    - Munizioni Arrugginenti, Munizioni Punto di Frantumazione, Foglie Verdeggianti;
    - Sali dell'Anima, Guanti Laceranti, Guanti Scottanti.
  - Gli stessi nomi sono aggiornati anche nelle tabelle delle rune: `shieldRunes.ts` (`nameIt` della Runa di Rinforzo) e `armorRunes.ts` (Estinzione Suprema).
    - Il `gradeIt` della runa di scudo resta maschile, perché si legge con «Rinforzo»: «Scudo d'Acciaio (Rinforzo Moderato)», decisione utente 2026-11-27.
    - Aggiornati i test che fissavano i nomi vecchi: `shieldName.test.ts` (il catalogo concorda con «Runa») e `weaponNotes.test.ts` (Guanti Scottanti).
  - I maschili singolari restano «(Moderato)»/«(Supremo)» (Terrore, Tonico, Elisir, Scudo…).
  - Guardia nuova `src/data/equipmentGradeAgreementIt.test.ts`: per i sostantivi di testa noti del catalogo (femminili singolari, femminili plurali, maschili plurali) il grado deve avere il genere e il numero giusti. Un nome con un'altra testa non è controllato.
- **Comandi di questo giro:**
  - test mirati con `--poolOptions.forks.maxForks=2`: equipmentGradeAgreementIt, creatureQaN241, monsterTextIt, weaponNotes, runeGradeNamesIt, ChampionModal.shieldRune, shieldName e le fixture QA;
    - primo giro: 2 rossi in `shieldName.test.ts`, perché fissava «Runa di Rinforzo (Moderato)»;
    - dopo l'aggiornamento del test: tutti verdi.
  - `npm run test:guardie -- --skip-audit`: verde in 253 s (68 file e 4.306 test, isolati verdi). L'audit non è stato rilanciato: questo giro non tocca il codice che l'audit legge.

## Comandi eseguiti (con risultato)

- Sonde temporanee (file `src/utils/zzSonda*.test.ts`, cancellato prima del commit) su tutte le creature di `src/data/pf2e`:
  - nomi di incantesimi non trovati (18 nomi);
  - Colpi con il grado davanti (21 risolti);
  - parole dei frammenti Élite;
  - resa di Vermlek, Yoh Souran, Bestia Intagliata e Drago Diabolico dopo il fix.
- Scan delle note non tradotte con `npx vite-node` (script nello scratchpad), prima e dopo: le note «while/when» sono passate da 37 a 0.
- `npx vitest run` mirati, `--poolOptions.forks.maxForks=2`:
  - `creatureQaN241.test.ts`: 12 verdi;
  - `GMMonsterStatBlock.qaN241.dom.test.tsx`: 3 verdi;
  - guardia: 2 verdi;
  - aree toccate (monsterTextIt, monsterRowsIt, monsterDisplay, summonLocalization, monsterAdjustments, tutti i test di GMMonsterStatBlock, SummonPicker*, SummonCard, creatureN*, traitLabel, BattleForm*): 34 file, 390 test verdi.
- `npx eslint` sui file cambiati: 0 errori; 2 avvisi `react-refresh` già presenti.
- `npm run check:delegato` (senza `--audit`), primo giro:
  - verde: tsc -b (0 errori), eslint, fixture QA, test dei 21 file cambiati;
  - rosso: solo le sezioni del report, che mancavano ancora (aggiunte qui).
- test:guardie: esito nella riga «test:guardie: esito» qui sotto.

test:guardie: esito — 291 s.
- Corsa principale verde: 68 file, 4.306 test, 202 s.
- Corsa isolati verde: 23 s.
- Corsa audit rossa al primo giro, solo su `tipiDanno.audit.test.ts`: l'audit leggeva `ALIGNMENT_TRAITS` (il filtro nuovo) come un elenco di tipi di danno offerti. Ho aggiunto un'eccezione motivata in `src/audit/tipiDanno.known.ts`, come quelle per `OTHER_DAMAGE_TYPE_IT`; rilanciato, è verde (14 test).
- Gli altri 11 file dell'audit erano già verdi e non sono stati toccati.

## Checklist

1. **Test rosso prima del fix:** sì, sul comportamento.
   - Le sonde sui dati prima del fix mostravano proprio i valori che i test escludono: «Greater Thunderstone» in inglese, True Seeing e Infernal Pact non trovati, 37 note «while/when» in inglese, «1d6 bludgeoning damage» nell'anteprima.
   - La guardia era rossa sul codice di partenza: `monsterTraitLabel(` era usato in GMMonsterStatBlock e BattleFormTab.
   - Non ho rilanciato i test nuovi sul codice vecchio (niente stash: la pila è condivisa).
2. **Stringhe in entrambe le lingue:** n.a. Nessuna chiave UI nuova; le rese valgono solo in italiano e in inglese resta il testo dei dati.
3. **Nomi inglesi nell'interfaccia italiana:** sì, è lo scopo del lotto. Resta in inglese solo ciò che è in «Decisioni richieste» e in «Seguiti».
4. **Slug e `_id`:** n.a. Nessun registro di talenti o oggetti.
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati non salvati:** sì. Tutto è solo a schermo; il test DOM controlla che la creatura salvata abbia ancora `evil` tra i tratti.
8. **Desktop e mobile:** sì. Lo statblock è lo stesso componente; le schermate sono in «Da ricontrollare nel browser», con Yoh Souran a 375.
9. **Doppia applicazione:** n.a.
10. **Il report dice quello che fa il codice:** sì. I conteggi vengono dalle sonde (18 nomi di incantesimi, 21 Colpi, 37 note, 4 frammenti rimasti).
11. **Regola dal manuale:** n.a. per le rese. Per i rinomini ho confrontato le descrizioni nei dati: Infernal Pact = Diabolic Pact, Abyssal Pact = Demonic Pact, Wild Morph = Untamed Shift. Il Remaster non ha allineamento (Player Core).
12. **Advisor:** sì, prima di scrivere (vedi «Advisor»).
13. **Estensione ad altri oggetti:** sì. Le estensioni hanno ciascuna una riga in tabella con la verifica: alias, Colpi con il grado (regola solo se l'oggetto esiste nei dati), frasi «while/when».
14. **Test di tutta l'area:** sì. Tutti i test di GMMonsterStatBlock, SummonPicker*, SummonCard, monsterTextIt, monsterRowsIt, monsterDisplay, summonLocalization, monsterAdjustments, creatureN*, traitLabel e BattleForm*: 34 file verdi.
15. **Tutte le strade dello stesso dato:**
    - tratti: statblock (creatura, Colpi), riga del selettore, forme di battaglia; la ricerca e il calcolo leggono l'elenco salvato;
    - note: statblock, anteprima Élite (abilità e CA passano dalle stesse funzioni) e titolo del tasto dell'abilità.
16. **Collisioni e doppioni:** sì. Le chiavi React dei tratti sono ora per indice dopo il filtro; non ho toccato chiavi dei testi tradotti.

## Test visti rossi prima del fix

- `creatureAlignmentTraits.guard.test.ts` › «monsterTraitLabel (senza filtro) non si usa…»: rosso sul codice di partenza (GMMonsterStatBlock, BattleFormTab).
- `creatureAlignmentTraits.guard.test.ts` › «le viste delle creature…»: rosso su `BattleFormTab.tsx:175` (`v.traits.map`) prima del filtro.
- `GMMonsterStatBlock.qaN241.dom.test.tsx` › Kanker: rosso al primo giro per l'id sbagliato (il Kanker PFS); corretto l'id del test, non il codice.
- Gli altri non li ho visti rossi come test (vedi Checklist 1). Le sonde sui dati vecchi mostravano gli stessi valori inglesi che i test escludono.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. La regola sta in `src/styles/gm-creatures.css`, il file dello statblock caricato da `GMMonsterStatBlock.tsx`, accanto a `.gm-skills-hint`. È una classe nuova, senza `!important` e senza stili in linea.
- Elementi toccati: `.gm-skill-roll` e `.btn.gm-skill-btn` (tasti delle abilità nello statblock: archivio GM, anteprima delle evocazioni, carta dell'evocazione).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .btn.gm-skill-btn (Yoh Souran, Conoscenza (Ruby Phoenix Tournament)) | non misurato: nessun browser | non misurato: nessun browser | 389 di larghezza (QA n241), pagina 434 | non misurato: nessun browser |

## Da ricontrollare nel browser

1. **Erinni, anteprima di Evoca Demone (Chierico):** tra i tratti niente «Malvagio» né «Legale»; nei Colpi niente «malvagio». Negli incantesimi «Costante (6°) Vista Verace» e il rituale «Patto Diabolico».
2. **Druido → Evoca Pianta o Fungo, elenco:** Leshy Panace e Leshy Prugna (PFS) e Troll Scintilla senza «Caotico», «Malvagio» né «Legale» nella riga dei tratti.
3. **Archivio GM, «Kanker» Liv. 12:** Colpi «Fiala di Acido (Superiore)», «Fuoco dell'Alchimista (Superiore)», «Pietra Tonante (Superiore)».
4. **Bestia Intagliata (archivio o Evoca Pianta o Fungo):** «Furtività +16 (+19 quando finge di essere una comune statua di legno)», anche nell'anteprima Élite.
5. **Archivio, Vermlek Centauro (3-4):** velocità «7,5 m (12 m (mentre abita un corpo di centauro), 7,5 m, scavare 4,5 m (mentre non abita un corpo di centauro))».
6. **Archivio a 375 px, Yoh Souran:**
   - il tasto «Conoscenza (Ruby Phoenix Tournament) +38» va a capo e la pagina non sfora (`scrollWidth` = 375);
   - nota dei TS «+4 a tutti i tiri salvezza mentre pilota Solar Jian II».
7. **Archivio, Folla di Leshy (Mais) → Élite:** «1d6 danni contundenti → 1d6+4 danni contundenti». Drago Diabolico (Adulto) → Élite: «16d6 danni da fuoco → 16d6+4 danni da fuoco».

## Non verificato

- L'a capo a 375 px non si può provare in happy-dom: va verificato nel browser (riga 6).
- Ho preso il nome del Kanker #200 dall'id dell'indice `kanker-seven-dooms-for-sandpoint`; c'è anche un Kanker PFS di livello 2 senza questi Colpi.

## Decisioni (approvate dall'utente il 2026-12-05, riferite dal coordinatore, e scritte)

L'utente ha approvato tutte le proposte qui sotto, così come erano scritte; il secondo commit le applica.
- Il nome del Vermlek è in `creatures-summon.json` («Vermlek Centaur» = «Vermlek Centauro»; il gruppo «(3-4)» resta).
- I 9 incantesimi sono in `LEGACY_SPELL_NAMES_IT` (`monsterSpellNames.ts`).
- Le frasi while/when erano già nel primo commit.
- Il glossario ha due righe nuove: «Fuori lista del QA n241» e «Note while/when». Test in `creatureQaN241.test.ts`.
- Test mirati dopo le rese: creatureQaN241, creatureNames.unique, creatureOriginal, creatureN5, creatureNamesFl, summonLocalization, nomiDuplicati, glossarioVietati, glossarioControbilanciare e il test DOM: 10 file, 115 test verdi.

1. **Vermlek Centaur (3-4) / (5-6)** (PFS 2-18). Proposta consigliata: **«Vermlek Centauro (3-4)»**. «Vermlek» resta in originale (`creatures-original.json`), come «Rakshasa Raja»; è anche il nome che usa il report QA. Alternativa: «Vermlek nel Centauro».
2. **Incantesimi legacy senza versione Remaster nei dati**, nel formato inglese → proposta (creature che lo usano):
   - Undetectable Alignment → «Allineamento Non Individuabile» (12);
   - Divine Vessel → «Ricettacolo Divino» (3);
   - Empty Slot (segnaposto dei dati) → «Slot vuoto» (3);
   - Monstrous Bloom → «Fioritura Mostruosa» (2);
   - Litany against Wrath → «Litania contro l'Ira» (1);
   - Litany of Depravity → «Litania della Depravazione» (1);
   - Perfected Form → «Forma Perfezionata» (1);
   - Hammer Barrier → «Barriera di Martelli» (1);
   - Glare of Obedience → «Sguardo dell'Obbedienza» (1).
3. **Frasi nuove delle note «while/when» (già scritte, da confermare in blocco).** Le azioni hanno il nome dell'app (Seguire Tracce, Rotolare Attraverso, Spingere, Saltare). «Swardlands» resta in originale.

   | Inglese | Resa |
   |---|---|
   | posing as a mundane wooden statue | finge di essere una comune statua di legno |
   | pretending to be a mundane stump or log | finge di essere un comune ceppo o tronco |
   | buried in a bog / in silt | è sepolto in una palude / nel limo |
   | submerged in mud or water | è immerso nel fango o nell'acqua |
   | underwater / still / skinless | è sott'acqua / è immobile / è senza pelle |
   | among papers | è tra le carte |
   | in the forest | è nella foresta |
   | in the Swardlands | è nelle Swardlands |
   | attached to the throne | è attaccato al trono |
   | jumping, swimming, dancing, singing, painting, orating, juggling | salta, nuota, danza, canta, dipinge, declama, fa giocoleria |
   | fortune-telling | predice il futuro |
   | acting or miming | recita o mima |
   | acting, orating, performing comedy, or singing | recita, declama, fa commedia o canta |
   | playing the lute / an instrument | suona il liuto / uno strumento |
   | tracking | Segue Tracce |
   | tumbling through | Rotola Attraverso |
   | crafting poison / gadgets | crea veleni / congegni |
   | repairing mechanical devices | ripara congegni meccanici |
   | manipulating a corpse | manipola un cadavere |
   | shoving with their aqueous maul | Spinge con il suo maglio acqueo |
   | wearing camouflage suit | indossa la tuta mimetica |
   | water striding or swimming | cammina sull'acqua o nuota |
   | driving | guida |
   | in dungeons | nei dungeon |

## Seguiti (fuori da questo lotto)

- **Note senza «while/when» ancora in inglese, in tutto il bestiario:** circa 130 di abilità, 100 di velocità e 110 dei tiri salvezza. Esempi:
  - abilità: «in arctic terrain», «with demons», «to make traps»;
  - TS: «mythic resilience (Fort and Ref)».

  Sono frasi nuove da approvare in blocco, come le tabelle N4.
- **Colpi con rune davanti** («Greater Flaming Greataxe») e «Major Tanglefoot Bag»: serve la composizione runa + arma.

## Advisor

Una consultazione prima di scrivere, con questi consigli:
- alias legacy verificati e tabella a mano, senza toccare il file generato;
- filtro dei tratti solo a schermo, con un helper unico e una scansione;
- sonda dei Colpi prima della regola, con la tabella davanti;
- helper unico «while/when» e test con la stringa vera del Vermlek;
- parole dei frammenti Élite enumerate prima della regola, tutto o niente;
- niente nomi nuovi inventati: proposti in blocco.

Il controllo dei rituali dei patti, nato da quel consiglio, ha trovato i rinomini Remaster Diabolic Pact e Demonic Pact: niente nomi nuovi per Infernal Pact e Abyssal Pact.

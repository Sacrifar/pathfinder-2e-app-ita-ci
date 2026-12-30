# Mazzo dei critici: carta proposta solo sul dado naturale

## Esito
Fatto, brief iniziale più aggiornamento «The Rules». Branch `claude/mazzo-naturali-53ec0b`, base `origin/lavoro/migliorie-6` (ba402ebef). Commit:
- `1dbd16b96`: dado naturale e runa Affilata;
- `6055a0bc6`: documenti;
- `524315a57`: Variante mortale;
- `53ebbcc68`: CD sulle carte;
- `7ef0f3549`: regola del livello del GM;
- un ultimo commit con documenti e testi.

PR in bozza verso `lavoro/migliorie-6` (link nel messaggio al coordinatore).

**Decisione utente 2026-12-02** (dal brief): al tavolo le carte escono solo con il 20 naturale (o il 19 se un talento o una runa abbassano la soglia del critico) e i fumble solo con l'1 naturale.

> **Aggiornamento 2026-12-03** (decisioni utente; PR #458, `docs/report/casi-mai-coperti.md`). Sostituisce i punti 1 e 2 qui sotto.
> - **20 naturale:** la carta del colpo critico esce con **ogni** 20 naturale tenuto, anche quando con la CA scritta il grado finale è solo successo o peggio. Il banner e il grado restano quelli veri.
> - **19 con soglia allargata** (Affilata, Brio Acuto…): carta solo se quel 19 è davvero critico, come prima.
> - **1 naturale:** carta del fallimento quando il grado finale è fallimento o fallimento critico. Un 1 che colpisce comunque non la propone.
> - Lato GM resta la regola del livello.
>
> Ricette di questo file superate:
> - la 2, nella parte «Con il 20 naturale e CA 46: nessun banner critico, nessun pulsante»: ora il pulsante «Pesca la carta del colpo critico» c'è, con l'esito «Fallimento»;
> - la 5, per il testo del pannello: la nuova versione è nelle ricette di `casi-mai-coperti.md`.

## Aggiornamento del brief: carta «The Rules» del mazzo (decisioni utente 2026-12-02)
Regola ufficiale, in parafrasi: un PG pesca quando segna un colpo critico grazie al 20 naturale; il GM pesca per un mostro, un PNG o un pericolo solo se il suo livello è almeno pari a quello del bersaglio. La «Deadly Variant» permette di pescare con qualunque critico e per qualunque nemico, a prescindere dal livello.

1. **Critico solo dal dado naturale** (20, o 19 con Affilata e simili) che porta davvero a un critico; senza CA il 20 conta: è la regola già fatta nel primo commit (`deckCardForRoll`), nessun cambio.
2. **Fumble**: solo l'1 naturale che porta a un fallimento critico; senza CA l'1 conta: idem.
3. **Variante mortale** (nome approvato; glossario aggiornato):
   - Sulla scheda: pulsante «Variante mortale» nel pannello delle regole varianti, sotto «Mazzo dei critici». Compare solo con il mazzo acceso, spento di partenza (`variantRules.criticalDeckDeadly`, facoltativa come `criticalDeck`) e non conta tra le regole del Gamemastery Guide.
   - Per il GM: casella «Variante mortale» nel riquadro «Carte rimaste» dell'intestazione di `/gm/monsters`, salvata sul dispositivo come l'interruttore (`pf2e-gm-critical-deck`). Nulla va nel documento della sessione (Firestore): **ogni dispositivo ha la sua opzione**, e il GM e ogni giocatore la accendono ciascuno per sé.
   - Accesa: il pulsante evidenziato torna alla regola del banner (qualunque critico / fallimento critico) e il GM pesca per i mostri senza la regola del livello.
4. **GM, regola del livello.** Cosa sa la sessione: i membri pubblicano il livello del personaggio (`SessionCharacterStats.level`; i membri pubblicati da versioni vecchie possono non averlo). Il tiro per colpire di un mostro invece non ha un bersaglio: nell'app non si sceglie.
   - Scelta: la carta del colpo critico di un mostro è proposta solo se il mostro è almeno del livello di **ogni** PG della sessione, quindi di qualunque bersaglio. Altrimenti (un PG di livello più alto, nessun PG noto, un membro senza livello, mostro senza livello) restano solo i due pulsanti a mano: il GM pesca se il bersaglio vero lo permette.
   - I membri li ascolta la pagina dei mostri solo nel modo «Tavolo di Gioco & Combattimento»: negli altri modi e senza sessione la carta di un mostro si pesca solo a mano. **Cambia il comportamento per il GM senza sessione: prima il 20 di un mostro proponeva la carta, ora no** (bersaglio ignoto). Con la Variante mortale accesa la propone sempre.
   - **Decisione utente 2026-12-02 (seconda risposta):** anche il fallimento critico di un mostro segue la regola del livello. Con la Variante mortale si pesca sempre. GM senza sessione o con bersaglio ignoto: solo a mano, nessun selettore del bersaglio.
   - Le creature evocate dal giocatore e i compagni tirano dalla scheda: lì la regola del livello non vale.
5. **CD sulla carta.**
   - Le prove senza CD delle carte del colpo critico («The target must succeed at a @Check[fortitude] or die», carte 15, 23, 26, 29, 32, 35, 37, 42, 45, 48) mostrano ora «Tiro Salvezza Tempra CD N» / «fortitude save DC N»:
     - PG: la CD di classe della scheda (la prima di `getClassDC`, quella del pannello; nessuna CD senza classe);
     - mostro o creatura evocata dallo statblock: la CD difficile del suo livello (GM Core, «DCs by Level» + 2; la tabella parte dal livello 0, un mostro di livello −1 usa la riga 0, cioè 16).
   - Le prove che hanno già una CD (tiro puro CD 5, Atletica CD 20 di «Unlodge Weapon») restano come sono.
   - La CD è calcolata quando la carta è mostrata e non si salva.
   - **Carte dei fumble (decisione utente 2026-12-02, seconda risposta): stessa regola.** Letto il testo di tutte e 53 le carte nei dati: quattro righe chiedono un tiro salvezza senza CD, e ora mostrano la CD di chi attacca.
     - carta 3, riga «Incantesimo»: «Exploding Skull», «You must attempt a @Check[fortitude] save»;
     - carta 5, riga «Incantesimo»: «Blastoff», «You must succeed at a @Check[will] saving throw…»;
     - carta 9, riga «Senz'armi»: «Brutal Collision», «Attempt a @Check[fortitude] saving throw»;
     - carta 44, riga «Mischia»: «Hand it Over», «Unless you succeed at a @Check[reflex]…».
     Le prove con una CD propria (tiro puro CD 5) restano come sono.
     Le carte dei fumble non indicano una CD; per decisione del coordinatore si usa quella di chi attacca (CD di classe del PG o CD difficile del mostro), per analogia con la regola delle carte del colpo critico. Il GM può sempre sceglierne un'altra.
   - Restano senza CD i compagni (`PetAttackRolls`: livello non noto lì).
   - **Scala con il livello di chi attacca**: nessuna carta ha un valore che scala. Il grep su `level`, `half`, `@actor`, `per level` nei 106 file di `src/data/pf2e/criticaldeck` trova solo il campo `level` dei metadati e frasi senza numeri («using your level, spell attack modifier, and spell DC» della carta che fa lanciare l'incantesimo al bersaglio). Nessuna correzione necessaria.

**Le altre Special Rules, stato attuale della scheda:**
- **Raddoppio** (il critico raddoppia, salvo carta «Normal / Triple damage» o effetto che non si applica): la carta si legge, non si applica. I tasti «Critico» (×2) e «Triplo (×3)» restano accanto alla carta e il giocatore sceglie; per «Danni normali» usa «Danno». Nessun automatismo.
- **Specializzazione critica**: il mazzo non tocca nulla di quello che la scheda fa per la specializzazione critica dell'arma (nessun legame fra carta e specializzazione). La regola dice che il Crit Effect la sostituisce, ma si può scegliere quella dell'arma: la scelta resta al giocatore.
- **«Until healed»**: testo della carta. La carta resta leggibile con «Ultima carta» anche dopo aver chiuso la finestra (già dal lotto d'origine), ma la scheda non segue la condizione fino a Curare Ferite o ai PF pieni con 10 minuti di riposo. Nessun automatismo.

## Scelte prese
1. **Regola del pulsante evidenziato** (`deckCardForRoll` in `src/utils/criticalDeck.ts`): il dado naturale TENUTO è condizione necessaria e, quando la CA è digitata, anche il grado deve essere critico.
   - Colpo critico: d20 tenuto ≥ soglia del tiro (`critOnNatural`, di norma 20) **e** grado assente (nessuna CA) o «successo critico».
   - Fallimento critico: d20 tenuto = 1 **e** grado assente o «fallimento critico».
   - Motivo: il brief dice che il grado resta quello delle regole; la runa Affilata vale solo «as long as that result is a success» (un 19 che manca non è critico); un 20 che contro una CA altissima resta un successo non è un colpo critico (è il caso «un 20 che non è critico non offre la carta» del test esistente, che resta valido).
   - Alternativa scartata: proporre la carta su ogni 20 / 1 naturale anche quando il grado non è critico. Non è un colpo critico per le regole, e la carta del mazzo vale per i colpi critici.
2. **Il grado e i banner non cambiano**: un critico per +10 senza il naturale mostra ancora «SUCCESSO CRITICO», raddoppia con «Critico» e ha il triplo; manca solo il pulsante «Pesca la carta…». La pesca a mano («Colpo» / «Fallimento» della riga «Mazzo dei critici, pesca:») resta sempre.
3. **«Tira due volte»**: conta `results` (il dado tenuto), mai `discarded`. Vale sia per il tiro dell'app (`useDiceRoller`) sia per i dadi 3D (`recomputeRollFrom3DResults`), che leggono lo stesso campo.
4. **Soglia 19**: la scheda la conosceva già per Brio Acuto (Keen Flair), Critico Selvaggio, Critico Perforante (regole Foundry `check:total:natural:19` dell'arma, `getWeaponDegreeStatics`) e per l'Albero Ramificato del Dolore dell'Esemplare (`getExemplarCritThreshold`), e la portava alla finestra come `DiceRoll.critOnNatural`. **Non conosceva la runa Affilata** (in Foundry `system.rules` è vuoto: la gestisce il codice del sistema). Implementata in `buildWeaponStrikeView` come regola di grado `{ success → critical-success, when: natural 19 }`, letta dalle rune risolte del Colpo: entra sia in `critOnNatural` (dado da solo, senza CA) sia in `degreeStatics` (grado contro la CA digitata). Effetto collaterale voluto: con la CA digitata il 19 che colpisce con un'arma Affilata ora è un successo critico (×2) anche fuori dal mazzo, come dice la regola. Nell'esito l'etichetta è «Successo critico (Affilata)» / «(Keen)».
5. **Dove vale**: la sezione del mazzo è una sola (`CriticalDeckSection`) per Colpi, incantesimi con tiro per colpire, impulsi, forme da combattimento, Furia degli Spiriti, compagni e Colpi dei mostri del GM. Incantesimi, impulsi e mostri non hanno una soglia allargata nell'app: per loro vale il 20.

## Regola dal manuale
- GM Core, runa Affilata (`PF 2e - GM Core.txt`, r. 13825): «Attacks with this weapon are a critical hit on a 19 on the die as long as that result is a success. This property has no effect on a 19 if the result would be a failure.» Stessa frase nella `description` di `src/data/pf2e/equipment/keen.json`. Uso: «etched onto a piercing or slashing melee weapon» (l'app non impedisce di inciderla altrove: fuori ambito).
- Player Core, gradi di successo e 20 / 1 naturale (`PF 2e - Player Core.txt`, circa r. 30867): il 20 naturale alza di un grado, l'1 lo abbassa; un risultato di 10 sopra la CD è un successo critico. Invariato: il grado lo calcola `resolveDegree` come prima.
- Casi limite (ognuno con un test): 20 senza CA; 20 con CA critico; 20 con CA solo successo; 15 critico per +10; 19 critico per +10 senza soglia; 19 con Affilata senza CA, con CA che colpisce, con CA che manca; 18 con Affilata critico per +10; 1 senza CA; 1 con fallimento critico; 1 che resta un fallimento; 5 fallimento critico per −10; sfortuna 20/15 → 15; fortuna 4/20 → 20; sfortuna con 1 tenuto; dadi 3D con sfortuna e fortuna; dadi 3D con soglia 19; tiro senza d20 singolo.

## File e comportamento
- `src/utils/criticalDeck.ts`: nuova `deckCardForRoll(roll)` (regola sopra); commento d'intestazione aggiornato (il modulo importa `rollBanner`, che importa solo un tipo).
- `src/utils/rollBanner.ts`: `naturalD20` esportata (prima privata), nessun cambio di logica.
- `src/components/common/CriticalDeckSection.tsx`: `suggested` = `deckCardForRoll(attack)` invece del banner; commento in testa riscritto.
- `src/utils/weaponStrikeView.ts`: regola della runa Affilata in `critOnNatural` e `degreeStatics`.
- `src/i18n/en.ts`, `it.ts`: `criticalDeck.optionDescription` (pannello regole varianti) e `criticalDeck.gmHint` (title dell'interruttore del GM) descrivono la regola nuova, in EN e IT.
- `src/utils/__fixtures__/qaFixturesO3S1.ts` + `scripts/qa/fixtures/O3S1-guerriero-affilata-L13.json` (nuova fixture, n. 407) + conteggio in `scripts/qa/fixtures/README.md` (44 file O3S).
- Test: `src/utils/criticalDeckNaturale.test.ts` (nuovo), `src/utils/runaAffilata.test.ts` (nuovo), `src/components/common/GlobalDiceDisplay.mazzoCritici.dom.test.tsx` (un test riscritto, quattro nuovi).
- Aggiornamento «The Rules»:
  - `src/types/character.ts`: `variantRules.criticalDeckDeadly?` e la sua migrazione;
  - `src/utils/criticalDeckHost.ts`: `deadly`, `attackerDc`, `targetLevels`;
  - `src/utils/criticalDeck.ts`: `deckCardForRoll` con `deadly` / `pcLevels`, e `cardTextWithDc`;
  - `src/types/dice.ts` e `src/hooks/useDiceRoller.tsx`: `deckAttacker` sul tiro;
  - `src/components/common/CriticalDeckSection.tsx`: Variante mortale, livelli e CD;
  - `src/hooks/useCriticalDeckSheet.ts`: `deadly` e CD di classe;
  - `src/components/desktop/VariantRulesPanel.tsx`: pulsante «Variante mortale»;
  - `src/components/desktop/MainMenu.tsx`: conteggio delle regole;
  - `src/utils/gmCriticalDeck.ts` e `src/components/desktop/GmCriticalDeckToggle.tsx`: casella del GM e livelli dei PG;
  - `src/pages/GMMonstersPage.tsx`: livelli dei membri all'interruttore;
  - `src/components/desktop/GMMonsterStatBlock.tsx`: `deckAttacker` con livello e CD difficile;
  - `src/components/common/PetAttackRolls.tsx`: `deckAttacker: {}`;
  - `src/i18n/en.ts` e `it.ts`: `criticalDeck.deadlyName`, `criticalDeck.deadlyDescription`, `gmHint` riscritto;
  - `docs/GLOSSARIO-IT.md`: Deadly Variant = Variante mortale.
  - Test aggiunti in: `criticalDeckNaturale.test.ts`, `criticalDeck.test.ts`, `GlobalDiceDisplay.mazzoCritici.dom.test.tsx`, `VariantRulesPanel.mazzoCritici.dom.test.tsx`, `GmCriticalDeck.mazzoTavolo.dom.test.tsx`.
- Documenti: `docs/MAPPA-APP.md` (area del mazzo: quando si propone la carta, fonti della soglia del critico, Variante mortale, regola del livello, CD), `docs/report/mazzo-critici.md` (punto 2, riga «Decisione utente 2026-12-02»), `docs/report/ricette-qa-ondata3.md` (ricetta MC2 riscritta sulla regola nuova).

**Test riscritto (dichiarazione):** `GlobalDiceDisplay.mazzoCritici.dom.test.tsx` › «la CA digitata decide: un 20 che non è critico non offre la carta, un 10 critico sì» si aspettava la regola vecchia nella seconda metà (il 10 critico per +10 offriva la carta). Diviso in «con la CA digitata: un 20 critico offre la carta, un 20 che resta un successo no» (prima metà, invariata) e «critico per +10 con un 15 (CA digitata): niente tasto evidenziato…» (seconda metà, capovolta dalla decisione dell'utente).

**Secondo test riscritto (dichiarazione):** `GlobalDiceDisplay.mazzoTiri.dom.test.tsx` › «Colpo di un mostro del GM › sul 20 naturale compare il tasto della carta…» si aspettava la carta sul 20 di un mostro senza nessun PG noto. Con la regola del livello (decisione utente 4) ora il GM monta l'interruttore con un PG dello stesso livello del mostro; aggiunto il caso «bersaglio ignoto», che dopo la seconda risposta dell'utente dice «né sul 20 né sull'1 c'è il tasto evidenziato, la pesca a mano resta».

**Altri lettori controllati:** `rollBanner` / banner della finestra (`GlobalDiceDisplay.tsx` 730-765: invariati, seguono ancora il grado), `flagsForOutcome` in `useDiceRoller` (riscrive i flag sul grado: per questo la regola legge il dado, non `isCritSuccess`), `recomputeRollFrom3DResults` (dado tenuto e `critOnNatural` conservati), `thrownStrike.ts` (copia `critOnNatural` dalla vista: la runa arriva anche al Colpo lanciato), `GlobalDiceDisplay.tsx:570` (passa `critOnNatural` e `degreeStatics` della vista al tiro), `RollOutcome.tsx` (etichetta della regola tradotta con `localizeSourceName`: «Keen» → «Affilata», provato nel test), `k9InvariantsLib.ts` (audit: legge `critOnNatural` e il numero di `degreeStatics` dalla stessa vista per carta e tiro, quindi resta in parità), `baseRunes.ts` (le rune incorporate delle armi specifiche finiscono sulla voce), `applyBlessedArmamentRune` (la runa scelta entra in `propertyRunes`), `withoutBombRunes` (bomba senza rune).

**Armi specifiche con Affilata incorporata** (`system.runes.property` contiene `keen`, punto 13): Axe of the Dwarven Lords, Belimarius's Invidious Halberd, Blood-Drinker, Bloody Fang, Carver Cutter (Major), Carver Cutter (True), Mattock of the Titans, Mirrorblade, Retribution, Sawtooth Reaper. Tutte passano da `baseRunes.ts`, che mette le rune incorporate su `entry.runes` (dove `buildWeaponStrikeView` le legge); provato solo il formato dei dati di Mirrorblade (`runaAffilata.test.ts`), non l'arma intera dall'inventario.

## Comandi eseguiti
- `git fetch origin && git reset --hard origin/lavoro/migliorie-6`, `npm run generate:pf2e-data`: ok.
- Test rossi prima del fix (vedi sotto), poi verdi: `npx vitest run` su 16 file dell'area (mazzoCritici, mazzoTavolo, mazzoTiri, BattleFormTab.mazzoCritici, GmCriticalDeck.mazzoTavolo, PetAttackRolls.mazzoTavolo, criticalDeck, criticalDeckNaturale, runaAffilata, rollBanner, rollFrom3DResults, ikonWeaponLink, bombNoRunes, championBlessings, sessionRollPayload, criticalDeckTable.mazzoTavolo), `maxForks=2`: 16 file verdi.
- `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts -t affilata`: 11 test verdi, file nuovo scritto; nessun altro file di fixture cambiato.
- `npx eslint` sui 10 file toccati: pulito.
- Aggiornamento «The Rules»: 17 file dell'area (i 16 sopra, più `VariantRulesPanel.mazzoCritici`, senza `gmCriticalDeck.test.ts`, che non esiste) e i test delle guardie IT (`glossarioVietati`, `itDictionaryEnglishScan`, `scansioneIt`, `caratteriSospetti`): verdi dopo la riscrittura dichiarata di `mazzoTiri`. Lint pulito sui file toccati (2 avvisi già presenti in `useDiceRoller.tsx`, riga 91, non miei).
- test:guardie: tutto verde in 219 s, lanciato a PC libero prima della seconda risposta dell'utente. Non rilanciato dopo `c7fd737cf`, che tocca solo la regola del mazzo, i suoi test e i testi già coperti da `check:delegato`.
- Seconda risposta dell'utente (`c7fd737cf`):
  - 10 file dell'area verdi: criticalDeckNaturale, criticalDeck, mazzoCritici, mazzoTiri, mazzoTavolo, GmCriticalDeck, PetAttackRolls, BattleFormTab, VariantRulesPanel, criticalDeckTable;
  - `check:delegato` senza `--audit` di nuovo tutto OK (`tsc -b` 0 errori, eslint 0 problemi, fixture QA verde, 21 file di test verdi).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del diff>"` senza `--audit`: tutto OK (area, residui, chiavi i18n allineate, dati intatti, `tsc -b` 0 errori, eslint 0 problemi su 26 file, fixture QA verde, 21 file di test dei file cambiati verdi).

## Checklist
1. Test rosso prima del fix: sì per i casi nuovi (elenco sotto); i casi «20 senza CA / con CA» e «1 naturale» erano già verdi (comportamento invariato), dichiarati.
2. Stringhe in entrambe le lingue: sì, `optionDescription`, `gmHint` e le chiavi nuove `deadlyName` / `deadlyDescription` in EN e IT; CD provata a schermo in EN («DC 27») e IT («CD 22»).
3. Nomi inglesi nell'interfaccia italiana: sì, l'etichetta della regola «Keen» si traduce in «Affilata» (test).
4. Slug e `_id`: n.a. (nessun talento; la runa è un id di `propertyRunes`, `keen`).
5. Livello: n.a. (la runa non dipende dal livello; la fixture è al 13°, livello della runa).
6. Righe inerti nel pannello situazionale: n.a., nessuna riga.
7. Dati calcolati non salvati: sì, la regola vive nella vista del Colpo, niente sull'oggetto salvato.
8. Desktop e mobile: la finestra dei dadi è la stessa; righe in «Da ricontrollare» a 1440 e 375.
9. Doppia applicazione: sì, `criticalNaturalOf` prende il minimo delle soglie; Brio Acuto + Affilata danno 19, non 18; `resolveDegree` applica una sola regola «a critico».
10. Il report dice quello che fa il codice: sì, controllato con grep e test.
11. Regola dal manuale: sì, sopra.
12. Advisor: consultato prima dell'approccio (sezione «Advisor»).
13. Estensione ad altri oggetti: le 10 armi specifiche con Affilata, elencate sopra, via `baseRunes.ts`; Blessed Armament via `applyBlessedArmamentRune`.
14. Test di tutta l'area: sì, 16 file lanciati (grep di `critical-deck-suggest`, `setRollOutcomeDegree`, `critOnNatural`, `deckAttack`, `'keen'`).
15. Tutte le strade dello stesso dato: tiro dell'app, dadi 3D, Colpo lanciato, esito con CA, banner, pannello delle regole e interruttore del GM.
16. Collisioni e doppioni: n.a. (nessuna chiave, riga o deduplica cambiate).

## Test visti rossi prima del fix
- `src/utils/criticalDeckNaturale.test.ts` › tutti (la funzione non esisteva: rossi per import; il comportamento è provato anche nella finestra qui sotto).
- `GlobalDiceDisplay.mazzoCritici.dom.test.tsx` › «critico per +10 con un 15 (CA digitata): niente tasto evidenziato…» (rosso: il tasto c'era).
- › «fallimento critico per −10 con un 5 (CA digitata): niente tasto evidenziato; l'1 naturale con fallimento critico sì» (rosso: il tasto c'era).
- › «19 con la soglia del critico a 19 (runa Affilata)…» (rosso alla parte «senza soglia il 19 critico per +10 no»).
- › ««tira due volte»: conta il dado tenuto, non lo scartato…» (rosso: con il 15 tenuto e il critico per +10 il tasto c'era).
- `src/utils/runaAffilata.test.ts` › «spada lunga con la runa: soglia del critico 19 sul dado da solo», › «contro la CA digitata: 19 che colpisce → successo critico (Affilata)…», › «arma specifica con Affilata incorporata…» (rossi: soglia assente, grado 2).
- Aggiornamento «The Rules» (tutti visti rossi prima del fix):
  - `criticalDeckNaturale.test.ts`:
    - › «Variante mortale…: accesa: qualunque critico propone la carta…» (rosso: `undefined` al posto di `hit`);
    - › «il GM pesca per un mostro solo se…: mostro di 5° contro PG di 3° e 5°…» e › «bersaglio ignoto…» (rossi: `hit` al posto di `undefined`).
  - `GlobalDiceDisplay.mazzoCritici.dom.test.tsx`:
    - › «Variante mortale accesa…»;
    - › «CD sulla carta del colpo critico: la CD di classe del PG»;
    - › «CD sulla carta: il Colpo di una creatura porta la sua CD…»;
    - › «GM: il 20 naturale di un mostro di 5° offre la carta solo se…».
  - `VariantRulesPanel.mazzoCritici.dom.test.tsx`:
    - › «Variante mortale: facoltativa…» (rosso: il valore 1 restava);
    - › «Variante mortale: compare solo col mazzo acceso…»;
    - › «la scheda presta alla finestra la sua CD di classe…».
  - `GmCriticalDeck.mazzoTavolo.dom.test.tsx`:
    - › «Variante mortale del GM…»;
    - › «presta alla finestra i livelli dei PG del tavolo…»;
    - › «il tiro per colpire porta livello e CD difficile del mostro…».
  - `criticalDeck.test.ts` › «la CD va nelle prove senza CD…» e › «a schermo: «Colpo alla Testa»…» (rossi: funzione assente).
  - Mai rossi: «una creatura senza CD nota (compagno): nessuna CD aggiunta» (la scheda non aggiungeva CD a nessuno), «spenta (default): la regola base», «sulla scheda… la regola del livello non vale», «Variante mortale: il GM pesca qualunque sia il livello».
- Seconda risposta dell'utente (tutti visti rossi prima del fix):
  - `criticalDeckNaturale.test.ts` › «anche il fallimento critico del mostro segue la regola del livello…» (rosso: `fumble` al posto di `undefined`); questo test sostituisce «il fallimento critico del mostro… non dipende dal livello», che aveva l'aspettativa opposta;
  - `GlobalDiceDisplay.mazzoCritici.dom.test.tsx` › «GM: il 20 naturale di un mostro di 5°…», con la parte del fumble aggiunta (rosso: il tasto c'era);
  - › «CD sulla carta del fallimento critico che chiede un tiro salvezza («Hand it Over», carta 44…)» (rosso: nessuna CD);
  - `GlobalDiceDisplay.mazzoTiri.dom.test.tsx` › «bersaglio ignoto…: né sul 20 né sull'1…» (rosso sull'1). È riscritto: prima diceva «sull'1 sì».
- Mai rossi (comportamento già giusto, test di controllo): «con la CA digitata: un 20 critico offre la carta, un 20 che resta un successo no», «stessa spada senza la runa», «una bomba non porta rune», i casi di 20 e 1 naturali della funzione pura.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Come si accende il mazzo: Menu → «Configura regole varianti» → in fondo «Opzioni del tavolo» → pulsante «Mazzo dei critici» (375: icona del menu nell'intestazione → stessa voce). La finestra dei dadi non ha un campo per il dado fisico: i casi si ottengono ripetendo il tiro.

1. **Critico per +10 senza naturale e 20 naturale (1440 e 375).** Fixture `O3S1-guerriero-armi-L8.json` (Spada lunga +16, nessuna runa). Passi: importa, accendi il mazzo, «Armi» (375: «Attacco») → «Tira attacco: Spada Lunga +16» → nella finestra «Attacco»; quando i dadi si fermano digita **1** nel campo «CA». Atteso con un d20 da 2 a 19: banner «SUCCESSO CRITICO», tasti «Critico» e «Triplo (×3)» presenti, **nessun** pulsante «Pesca la carta del colpo critico»; la riga «Mazzo dei critici, pesca: Colpo Fallimento» c'è. Ripeti «Attacco» (la CA resta 1) finché il banner dice «NATURALE 20!» con «SUCCESSO CRITICO»: ora compare «Pesca la carta del colpo critico» (in media 1 tiro su 20). Con l'1 naturale e CA 1: nessun banner, «Esito: Successo» (l'1 abbassa di un grado il critico per +10) e nessun pulsante.
2. **Fallimento per −10 senza naturale e 1 naturale.** Stessa fixture e finestra, campo «CA» **46**. Atteso con un d20 da 2 a 19: banner «FALLIMENTO CRITICO», nessun pulsante «Pesca la carta del fallimento critico». Ripeti finché il banner dice «NATURALE 1!» con «FALLIMENTO CRITICO»: compare «Pesca la carta del fallimento critico». Con il 20 naturale e CA 46: nessun banner critico, nessun pulsante.
3. **Runa Affilata, 19 senza CA (1440 e 375).** Fixture `O3S1-guerriero-affilata-L13.json` (Spada lunga «+2 Colpo Potente (Superiore) Affilata Spada Lunga» +26, Mazza «+2 Colpo Potente (Superiore) Mazza» +26; in inglese «+2 Greater Striking Keen Longsword» e «+2 Greater Striking Mace»). Passi: importa, accendi il mazzo, «Armi» → «Tira attacco» della Spada lunga +26 → «Attacco» ripetuto **senza** digitare la CA, finché esce 19. Atteso sul 19: banner «19 NATURALE!» e pulsante «Pesca la carta del colpo critico». Stessa prova con la Mazza +26: sul 19 nessun banner e nessun pulsante; sul 20 banner «NATURALE 20!» e pulsante.
4. **Runa Affilata, 19 con CA.** Stessa fixture, Spada lunga, campo «CA» **45** (bonus 26 + 19): con questa CA solo il 19 e il 20 sono critici. Ripeti «Attacco» finché esce 19. Atteso: banner «SUCCESSO CRITICO», sotto il campo «Esito: Successo critico (Affilata)», pulsante «Pesca la carta del colpo critico»; con il 18: «Esito: Fallimento», nessun banner, nessun pulsante. Mazza con CA 45: sul 19 «Esito: Successo», nessun banner, nessun pulsante; sul 20 «NATURALE 20!» con «SUCCESSO CRITICO» e pulsante, con entrambe le armi.
5. **Testo del pannello regole varianti (1440 e 375).** Qualsiasi fixture, Menu → «Configura regole varianti»: sotto «Mazzo dei critici» la descrizione nuova («…quando un tiro per colpire fa 20 naturale ed è un colpo critico (anche 19 naturale se l'attacco rende critico il 19, per esempio con la runa Affilata) o fa 1 naturale ed è un fallimento critico, la finestra dei dadi propone una carta. Un critico ottenuto superando la CA di 10 non la propone; puoi sempre pescare a mano.»). A 375 il testo è più lungo di prima: controlla che vada a capo nel riquadro, senza uscire dal bordo destro né scorrimento orizzontale.
6. **GM, suggerimento.** `/gm/monsters`, passa il mouse sull'interruttore «Mazzo dei critici» dell'intestazione. Atteso: «Carte del colpo critico e del fallimento critico sui tiri per colpire dei mostri: proposte con il 20 o l'1 naturale, altrimenti si pescano a mano. Le carte di un mostro sono proposte solo se il mostro è almeno del livello di ogni PG della sessione (scheda «Tavolo di Gioco & Combattimento»); la Variante mortale toglie entrambi i limiti. In una sessione il mazzo è unico per tutto il tavolo.» (in inglese il testo di `criticalDeck.gmHint`, `en.ts`).
7. **Variante mortale sulla scheda (1440 e 375).** Fixture `O3S1-guerriero-armi-L8.json` (Spada lunga +16).
   - Passi: importa; Menu → «Configura regole varianti».
   - Atteso prima dell'accensione: sotto «Opzioni del tavolo» il solo «Mazzo dei critici», nessun «Variante mortale».
   - Accendi «Mazzo dei critici». Atteso: compare un secondo pulsante, «Variante mortale», spento, con la descrizione «Ogni colpo critico o fallimento critico di un tiro per colpire propone una carta, non solo il 20 o l'1 naturale; il GM pesca per i mostri qualunque sia il loro livello.»
   - Accendilo e controlla l'intestazione del pannello. Atteso: «Attive: 0/6».
   - Chiudi il pannello; «Armi» → «Tira attacco: Spada Lunga +16» → «Attacco», campo «CA» **1**. Atteso con un d20 da 2 a 19: banner «SUCCESSO CRITICO» **e** pulsante «Pesca la carta del colpo critico».
   - Spegni la Variante mortale dal menu e ripeti l'attacco con CA 1. Atteso: con un d20 da 2 a 19 il pulsante non c'è più.
   - A 375: i due pulsanti dell'opzione vanno a capo dentro il pannello, nessuno scorrimento orizzontale.
8. **CD di classe sulla carta (scheda).** Fixture `O3S1-guerriero-armi-L8.json` (CD di classe del Guerriero 24, come nel pannello della scheda), mazzo acceso.
   - Passi: «Armi» → «Tira attacco: Spada Lunga +16». Nella finestra, riga «Mazzo dei critici, pesca:», premi «Colpo» e poi «Mostra le altre righe». Ripeti «Colpo» finché una riga dice «deve superare un Tiro Salvezza …»: in media una carta su cinque (le carte 15, 23, 26, 29, 32, 35, 37, 42, 45 e 48).
   - Atteso: la prova dice «Tiro Salvezza Tempra CD 24» (o Riflessi / Volontà CD 24); in inglese «fortitude save DC 24».
   - Poi premi «Fallimento» (con «Mostra le altre righe») finché una riga ha un tiro salvezza (carte 3, 5, 9 e 44). Atteso: «Tiro Salvezza Tempra CD 24» (o Riflessi / Volontà CD 24), la stessa CD di classe.
9. **CD difficile del mostro (GM).** Nessun personaggio; su `/gm/monsters` accendi «Mazzo dei critici» e prepara l'Anguilla Elettrica (livello 1) come in MT2 di `ricette-qa-ondata3.md`.
   - Passi: dalla finestra dei dadi di «Tira colpire: 1° attacco +6» premi «Colpo» della pesca a mano (con «Mostra le altre righe»), finché una riga ha un tiro salvezza.
   - Atteso: «CD 17» (CD per livello 1 = 15, +2 difficile).
10. **Regola del livello del GM (due dispositivi, sessione).** GM su 5181, giocatore su 5182 con `O3S1-guerriero-armi-L8.json` (livello 8) in sessione; il GM nel modo «Tavolo di Gioco & Combattimento» con il mazzo acceso e la Variante mortale spenta.
    - Passi: Anguilla Elettrica (livello 1), «Tira colpire: 1° attacco +6» ripetuto finché esce 20 naturale («NATURALE 20!»).
    - Atteso: nessun pulsante «Pesca la carta del colpo critico», solo la riga a mano «Colpo» / «Fallimento».
    - Con l'1 naturale («NATURALE 1!»): nessun pulsante «Pesca la carta del fallimento critico», stessa regola.
    - Accendi «Variante mortale» nel riquadro «Carte rimaste» e ripeti finché esce 20, poi finché esce 1. Atteso: i pulsanti del colpo critico e del fallimento critico ci sono.
    - Senza sessione (GM da solo) e Variante spenta: sul 20 e sull'1 naturale del mostro nessun pulsante evidenziato, solo la riga a mano «Colpo» / «Fallimento».
    - Il caso «mostro di livello ≥ ogni PG» è coperto dal test `GlobalDiceDisplay.mazzoCritici.dom.test.tsx` › «GM: il 20 naturale di un mostro di 5°…» (nel browser servirebbe un mostro di livello 8 o più: facoltativo).

## Non verificato
- Browser: nessuna prova (non autorizzata dal brief); righe sopra.
- `tsc -b`, suite completa, test isolati e audit degli effetti: non lanciati in locale (regola dei delegati); `tsc` gira dentro `check:delegato`.
- Le dieci armi specifiche con Affilata incorporata non sono provate una per una dall'inventario; provato solo il formato dei dati (Mirrorblade) e il percorso `entry.runes`.
- Monster e incantesimi con soglia del critico allargata: l'app non ne conosce; per loro vale il 20.

## Decisioni richieste
Nessuna. Le tre domande del primo giro hanno avuto risposta dall'utente il 2026-12-02 e sono applicate:
- fumble del mostro con la regola del livello;
- CD anche sulle carte dei fumble;
- senza sessione o con bersaglio ignoto solo a mano, nessun selettore.

## Advisor
2 consultazioni. La seconda, sull'aggiornamento «The Rules»: ordine 3 → 5 → 4 con un commit ciascuno; host con `deadly` nelle dipendenze; CD solo dove manca, fornita dall'host (niente `sheetStats` nella sezione) e mai salvata; regola del livello con i livelli dei PG della sessione invece di un selettore del bersaglio; fumble senza CD come decisione richiesta.
Prima consultazione, prima dell'approccio: ha confermato la regola «dado necessario + grado se noto», ha indicato di leggere il dado e non `isCritSuccess` (riscritto da `flagsForOutcome`), di mettere la runa accanto alle regole dell'Esemplare usando le rune risolte, di aggiornare `optionDescription` e `gmHint`, di aggiungere il caso dei dadi 3D e di usare il campo CA per rendere quasi certi i casi nelle ricette.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: le regole di grado che Foundry non ha (runa Affilata con `system.rules` vuoto) sfuggono agli audit che leggono solo `system.rules` → un controllo che confronti le rune di proprietà con una `description` «critical hit on a 19» (o simili) e segnali quelle senza regola nell'app.

# Fix QA n264, «Inventore e rune»

Branch `claude/fix-qa-n264-inventore`, base `lavoro/migliorie-6` (83dc09f3f). PR in bozza.

## Esito

I 4 punti del lotto e i due aggiunti dal coordinatore (5 e 6) sono corretti, con test visti rossi; fa eccezione il tiro di Conduzione, che c'era già. Test dell'area, `npm run lint` (0 errori, 60 avvisi preesistenti) e `npx tsc -b` puliti.

1. **Caselle «Forma a torretta» / «Forma a muro»**: stanno sulla stessa riga del testo, che va a capo accanto a loro, qualunque sia la sua lunghezza.
2. **Runa Infuocata sul critico**: sotto il Colpo c'è il tiro «Danno persistente (solo su colpo critico)», per i Colpi del personaggio (carta e finestra dei dadi) e per quelli del costrutto (Chiave di Volta Runica).
3. **«CA 30 ·Percezione»**: ora «CA 30 · Percezione».
4. **«[Quenching]»**: ora «[Estinzione]». Stesso buco chiuso per i privilegi di stirpe e per il Combattimento Acquatico.
5. **Aggiunto su richiesta del coordinatore — rune col persistente a ogni colpo** (Ferente, Cenerina e superiore, Vitalizzante e superiore, Demolitrice): i loro dadi non entrano più nel danno del Colpo; sono tiri a parte, senza spunta, per il personaggio (carta, finestra dei dadi, stampa) e per il costrutto (finestra e stampa).
6. **Aggiunto su richiesta del coordinatore — altre tre rune**:
   - **Conduzione**: il tiro del persistente sul critico **c'era già** (effetto di libreria «Condurre l'Energia» sull'arma, regole di Foundry). La mia nota di prima era sbagliata. Corretto solo il testo inglese della runa, che non aveva la frase del critico e mostrava un riferimento grezzo `Compendium.…`.
   - **Straziante**: descrizione nuova (Remaster), in inglese e in italiano.
   - **Misericordioso**: con la runa incisa non compare nessun tiro di danno persistente, da qualunque fonte (rune, talenti, munizioni, effetti), né sulla stampa.

7. **Aggiunto su richiesta del coordinatore — due testi**: Tremolante (`flickering`) non mostra più il riferimento grezzo «Compendium.…» («…attempts to Disarm or Steal it.»); nell'oggetto Straziante i Flagelli dicono «Non puoi allontanarlo da te» (prima «spostarlo verso di te», il contrario). Il nome del gruppo nell'app è «Flagelli» (`situational.weaponGroup.flail`), «mazzafrusto» nel testo dell'Esemplare: nella voce la parola era già giusta, sbagliato era il verso.

8. **Dopo la revisione (approvata, due note)**: C1, nel testo di Straziante i malus usano il trattino «-4» (IT ed EN), non il segno meno tipografico; C2, runa e oggetto nominano i 16 gruppi d'arma come l'app (`situational.weaponGroup.*`: «Asce», «Randelli», «Armi da fuoco», «Armi in asta»…), e anche il «–1,5 m» dell'oggetto ha il trattino semplice. Nel browser: ricette 15 e 18 valgono con questi nomi.

9. **Dopo la CI rossa (`k9Strikes`, coppia carta↔stampa)**: il persistente delle rune stava in `notes`, il campo che l'audit accoda al nome del Colpo stampato perché lì la carta ha le leghe dell'innovazione. Ora ha un campo suo, `persistentNotes`, disegnato sulla stessa riga di tratti e note (`PrintSheet`) e contato nell'altezza della riga (`printLayout`): sulla carta stampata non cambia nulla, il nome resta quello della scheda. Nessuna eccezione e nessuna voce nei difetti noti. Prove: `runePersistent.test.ts` › «…il nome del Colpo resta quello della carta…» (rossa prima) e `PrintSheet.test.tsx` › «il persistente di una runa compare sotto il Colpo» (di tenuta). Audit non lanciato in locale.

## File cambiati e comportamento

| File | Cosa |
|---|---|
| `src/data/weaponRunes.ts` | `criticalPersistent` su Infuocata (1d10 fuoco), Infuocata superiore (2d10), Flaming Burst vecchia (1d10), Decadimento (2d4 vuoto), Decadimento superiore (4d4). Nuovo `persistentDamage` per Ferente, Cenerina (×2), Vitalizzante, Demolitrice, tolti da `damage`; la Vitalizzante superiore non aveva nessun danno, ora 2d6. `persistentRequirement` (non morto, costrutto). Tolto il flag `damage.persistent` (nessuno lo leggeva ed era sbagliato sulle tre Infuocate) |
| `src/utils/runePersistent.ts` (nuovo) | trasforma quelle rune in tiri, lo stesso formato degli altri persistenti dei Colpi, e nelle righe della stampa |
| `src/utils/weaponOptionalModifiers.ts` | Colpi del personaggio: Infuocata e Decadimento solo se **accese** (stesso interruttore del `+1d6`); le altre sempre |
| `src/utils/inventorConstruct.ts` | `runeStrikeModifiers`: la runa della Chiave di Volta (Infuocata e Decadimento con la spunta del danno accesa, le altre sempre) |
| `src/components/desktop/WeaponOptionsModal.tsx` | nella scelta delle rune «• 1d6 Sanguinamento (danno persistente)» |
| `src/utils/printStrikes.ts`, `src/utils/printCompanions.ts` | il persistente delle rune nelle note del Colpo stampato |
| `src/components/desktop/InventorModal.tsx` | i tiri sotto ogni Colpo del costrutto (non in forma a muro); spazio dopo il «·» |
| `src/components/common/PersistentStrikeButtons.tsx` | importa il CSS della riga, che il costrutto usa senza altre spunte |
| `src/utils/ruleSourceName.ts` | nome italiano per gli id che `activeRules` costruisce e che non sono entità: `…#rune:…`, `ancestry-feature:…`, `aquatic-combat` |
| `src/styles/inventor-modal.css` | una regola per la riga con casella |
| `docs/MAPPA-APP.md` §4 | il nuovo produttore e i suoi lettori nella riga del danno persistente |
| Test | `runePersistent.test.ts`, `InventorModal.runaCritico.dom.test.tsx`, `inventorSlotCheckbox.css.test.ts`, `WeaponOptionsModalPersistent.test.tsx` (nuovi); `ruleSourceName.test.ts` (4 casi); `GlobalDiceDisplay.tipiDadi.dom.test.tsx`; aggiornati al comportamento nuovo `weaponRunes.test.ts` (chiedeva `damage.persistent`) e `itemSpells.spellheartPassives.test.ts` (chiedeva la spunta della Vitalizzante); eccezione dichiarata in `spellDamageLocalizeScan.test.ts`; punto 6: casi nuovi in `runePersistent.test.ts`, `weaponRunes.test.ts`, `companionSupport.test.ts` |
| punto 6 | `weaponRunes.ts` (testi di Straziante e Conduzione, `negatesPersistentDamage` su Misericordioso), `runePersistent.ts` (`dealtByWeapon`, usato anche da `weaponOptionalModifiers.ts`) |

`GlobalDiceDisplay.tipiDadi.dom.test.tsx` era esistente: il suo selettore del tasto del danno prendeva il primo `.damage-btn`, che ora con l'Infuocata è il tiro persistente. Ora lo esclude e controlla anche il tiro nuovo.

## Regola e testo (`description` di Foundry, GM Core)

| Runa | Frase della `description` | Comportamento | Test |
|---|---|---|---|
| `flaming` | «plus 1d10 persistent fire damage on a critical hit» | tiro a parte, 1d10 fuoco, non raddoppiato; l'1d6 immediato resta nel danno | `runePersistent.test.ts`, `InventorModal.runaCritico.dom.test.tsx` |
| `flamingGreater` | «plus 2d10 persistent fire damage on a critical hit» | 2d10 fuoco | `runePersistent.test.ts` |
| `flamingBurst` (vecchia) | come `flaming` (voce non più nei dati Remaster) | 1d10 fuoco | `runePersistent.test.ts` |
| `decaying` | «on a critical hit, the target takes 2d4 persistent void damage» | 2d4 vuoto | `runePersistent.test.ts` |
| `decayingGreater` | «on a critical hit, the target takes 4d4 persistent void damage» | 4d4 vuoto | `runePersistent.test.ts` |
| `wounding` (Ferente) | «you deal an extra 1d6 persistent bleed damage» | solo persistente: 1d6, ×2 e ×3 sul critico | `runePersistent.test.ts` |
| `ashen` (Cenerina) | «deals 1d4 persistent fire damage» | 1d4, ×2/×3 | `runePersistent.test.ts` (anche stampa del costrutto) |
| `ashenGreater` | «deals 1d8 persistent fire damage» | 1d8, ×2/×3 | `runePersistent.test.ts` |
| `vitalizing` (Vitalizzante; anche `disrupting`) | «an extra 1d6 persistent vitality damage to undead» | 1d6, ×2/×3, «solo se: il bersaglio è un non morto» | `runePersistent.test.ts`, `itemSpells.spellheartPassives.test.ts` |
| `vitalizingGreater` | «an extra 2d6 persistent vitality damage to undead» | 2d6, ×2/×3, stessa condizione | `runePersistent.test.ts` |
| `demolishing` (Demolitrice) | «an extra 1d6 persistent force damage. On a critical hit, you deal an extra 1d12 persistent force damage instead» | 1d6 e, «solo su colpo critico», 1d12; non raddoppiati; «solo se: il bersaglio è un costrutto» | `runePersistent.test.ts` |
| `conducting` (Conduzione) | «On a critical hit, the weapon deals 1d8 persistent damage of the same type» | tiro «solo su colpo critico» con l'effetto «Condurre l'Energia» sull'arma (già così); l'1d8 immediato resta nel danno | `runePersistent.test.ts` (tenuta), `weaponRunes.test.ts` (testo) |
| `grievous` (Straziante) | «gains the critical specialization effect, you gain an additional benefit depending on the weapon group» | solo testo, gruppo per gruppo; nessun effetto automatico, come prima | `weaponRunes.test.ts` |
| `merciful` (Misericordioso) | «Any persistent damage the weapon would deal is negated» | nessun tiro persistente; schizzo e danno del compagno restano | `runePersistent.test.ts` (rune, talento, munizione, effetto, stampa), `companionSupport.test.ts` |

Manuale: GM Core, «Flaming», «Decaying» (controllati nel `.txt`, coincidono col JSON). Raddoppio del persistente sul critico: Player Core, «Persistent Damage» (come il danno normale si può raddoppiare secondo il tiro per colpire). Per le rune nuove fa fede la `description` di Foundry, concorde con `data/module/item/physical/runes.ts` (persistente senza `critical`); nessun dubbio da portare su Archives of Nethys.

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| `npm run generate:pf2e-data` | dati invariati |
| `npx vitest run` su `src/styles`, `classiCondiviseModali`, `InventorModal*`, `ruleSourceName`, `runeCriticalPersistent`, `weaponOptionalModifiers`, `inventorConstruct`, `PetAttackRolls*`, `GlobalDiceDisplay*` | 74 file, 710 test verdi |
| `npx vitest run` su altri 10 file che nominano gli stessi slug (`armorRunes`, `armorRuneEffects`, `restEndsEffects`, `printCompanions`, …) | 239 test verdi |
| prima del punto 4, su tutti i file che toccano flaming/decaying/costrutto | 104 file, 1858 verdi e 1 rosso (il selettore di `tipiDadi`, poi corretto) |
| `npx vitest run -c vitest.isolated.config.ts src/gameDataModuleScan.test.ts` | 2 verdi |
| `npx tsc -b` | pulito |
| `npm run lint` | 0 errori |
| punto 5, sullo stato finale: `npx vitest run` su tutti i file che nominano i moduli toccati (rune, ripartizione del danno, costrutto, stampe, persistenti, cuori incantati, scansione dei tipi di danno) | 108 file verdi (prima passata: 3 rossi, le due prove del comportamento vecchio e la scansione; aggiornate) |
| punto 5: `chunkCycles.test.ts`, `gameDataModuleScan.test.ts` (config isolata), `npx tsc -b`, `eslint` sui file toccati | verdi; 0 errori |
| punto 5: tutti i file di test di `src/` (fuori `src/audit`) che nominano le sei rune, in inglese o in italiano | 28 file verdi |
| punto 5, prove disegnate: `InventorModal.runaCritico.dom.test.tsx` e `GlobalDiceDisplay.tipiDadi.dom.test.tsx`, un caso ciascuna con la Ferente e nessuna spunta | verdi (scritte dopo il fix: coprono il disegno dei tasti, il rosso del comportamento è in `runePersistent.test.ts`) |

| punto 6, stato finale: 179 file (tutti quelli sui moduli toccati, sulle tre rune e di glossario/maiuscole/testi), a tre gruppi | 1 rosso («di status» nel testo di Straziante, vietato dal glossario), corretto in «di stato»; il resto verde |
| punto 6: `glossarioVietati.test.ts`, `weaponRunes.test.ts`, `gameDataModuleScan`, `chunkCycles`, `npx tsc -b`, `npm run lint` | verdi; lint 0 errori |

**test:guardie: non lanciato** (il brief lo vieta sul PC, come suite completa, audit, `check:delegato` e build). Un rosso di `classiCondiviseModali` (selettore CSS fuori contenitore) è emerso nei test mirati ed è corretto.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì, vedi sotto (i casi negativi «nessun tiro» passano anche senza) |
| 2 | Stringhe nelle due lingue | sì: nessuna chiave nuova; `nameIt`/`sourceIt` dalle rune |
| 3 | Nomi inglesi in italiano | sì: è il punto 4, ora con un test su tutte le rune d'armatura con regole |
| 4 | Slug e `_id` | n.a.: rune identificate dal loro id di runa, non da talenti o oggetti |
| 5 | Livello | n.a.: nessuna soglia nuova; il costrutto usa le soglie esistenti |
| 6 | Righe inerti nel pannello | n.a.: nessuna riga nuova |
| 7 | Dati calcolati non salvati | sì: tutto derivato a ogni lettura |
| 8 | Desktop e mobile | sì: componenti comuni; caselle misurate a 375 e 1440, i tiri persistenti da guardare |
| 9 | Doppia applicazione | sì: i dadi persistenti sono usciti da `damage`, quindi nessun lettore dei dadi del Colpo li somma (carta, finestra, critico, stampa, costrutto) |
| 10 | Il report dice quello che fa il codice | sì; i limiti sono in «Non verificato» |
| 11 | Regola dal manuale | sì, tabella sopra |
| 12 | Advisor | punti 1-4 non disponibile; punto 5 consultato (vedi sotto) |
| 13 | Estensione ad altri oggetti | sì: una riga per runa nella tabella sopra |
| 14 | Test di tutta l'area | sì, grep di slug e nomi e lancio dei file |
| 15 | Tutte le strade del dato | sì: carta, finestra dei dadi, costrutto, scelta delle rune, le due stampe, cuori incantati |
| 16 | Collisioni e doppioni | sì: id `rune:<id>:persistent` e `rune:<id>:critical-persistent` unici per arma |

Altri lettori controllati: `ActiveConditions` e `featFrequency` sono gli unici chiamanti di `localizedRuleSourceName`; `persistentStrikeButtons` è l'unico lettore di `persistentRoll`; il +1 di «Burn It!» si applica al fuoco persistente anche di queste rune sui Colpi del personaggio.

## Test visti rossi prima del fix

- `runePersistent.test.ts` › 10 casi del persistente sul critico, con il collegamento disattivato.
- `runePersistent.test.ts` › 21 casi del punto 5, prima di toccare i dati delle rune: per ognuna delle sei il danno sulla carta e quello tirato uguali all'arma senza runa, i tiri a parte, il costrutto; condizioni (non morto, costrutto) e stampa.
- `WeaponOptionsModalPersistent.test.tsx` › «Ferente: 1d6 sanguinamento, danno persistente».
- Punto 6, 7 rossi: `runePersistent.test.ts` › i 5 casi «Misericordiosa» (Ferente, Infuocata, talento, munizione, Condurre l'Energia); `weaponRunes.test.ts` › testo di Straziante e di Conduzione. **Verdi già prima** (comportamento esistente, test di tenuta): i casi «Conduzione» sul tiro e il caso del compagno in supporto.
- `weaponChoiceEffects.test.ts` › «Fiamme Funerarie su un'arma Misericordiosa: il fuoco resta…», rosso con la prima versione del filtro.
- Punto 7: `weaponRunes.test.ts` › «nessuna descrizione di runa mostra riferimenti grezzi» e «oggetto Straziante, Flagello…», entrambi rossi prima. Poi 54 file (rune, traduzioni degli oggetti, glossario, maiuscole: 1173 prove), `tsc -b` ed eslint verdi.
- Punto 8: `weaponRunes.test.ts` › «Straziante (Remaster)…» (nomi presi dal dizionario, niente «−») e «oggetto Straziante: i gruppi d'arma hanno i nomi dell'app…», rossi prima; poi gli stessi 54 file, `tsc -b` ed eslint verdi.
- Punto 7, da ricontrollare nel browser: 17. Scelta delle rune in EN, Tremolante: «…against attempts to Disarm or Steal it.», senza «Compendium». 18. Dettaglio dell'oggetto Straziante in IT, riga Flagello: «Non puoi allontanarlo da te».
- `InventorModal.runaCritico.dom.test.tsx` › «ogni Colpo ha il tiro del persistente sul critico…» (0 tasti).
- `InventorModal.runaCritico.dom.test.tsx` › «riga delle difese del costrutto: spazio dopo ogni punto separatore».
- `ruleSourceName.test.ts` › le 4 prove nuove (runa dell'armatura, carta «Danni Persistenti», privilegio di stirpe, combattimento acquatico).
- `inventorSlotCheckbox.css.test.ts` › «il testo dopo una casella prende lo spazio che resta…».

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola in `inventor-modal.css` perché le righe sono solo della finestra dell'Inventore, e parte da `:where(.inventor-modal-content)` (guardia `classiCondiviseModali`).
- Elemento toccato: `.inventor-mod-slot > input[type="checkbox"] + .inventor-mod-slot-label` (finestra dell'Inventore, scheda Innovazione).
- Misure nel browser (porta 5191, `getBoundingClientRect`); il «prima» è la stessa pagina con la sola regola nuova tolta a mano.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| riga «Forma a torretta» IT | 410×24 | 410×24 | 311×78 (testo sotto la casella) | 311×48 (accanto) |
| testo «Forma a torretta» IT | 339×24 | 384×24 | 311×48 | 281×48 |
| riga «Forma a muro» IT | 410×24 | 410×24 | 311×78 (testo sotto) | 311×48 (accanto) |
| testo «Forma a muro» IT | 320×24 | 384×24 | 311×48 | 281×48 |
| riga «Turret form» EN | non misurato | non misurato | 311×54 (testo sotto) | 311×48 (accanto) |
| riga «Wall form» EN | non misurato | non misurato | 311×54 (testo sotto) | 311×48 (accanto) |

Hanno la stessa struttura, quindi la stessa regola, ma non sono state misurate: Costruzione Antimagica, Maschera Multisensoriale, Testa Modulare, Strumenti di Pacificazione, Telaio Segmentato.

## Da ricontrollare nel browser

A 1440 e 375, in IT ed EN.

1. **Caselle** — Inventore 15, Innovazione Costrutto, modifiche Lanciaproiettili (iniziale), Configurazione a Torretta (7), Configurazione a Muro (15). «Privilegi e scelte di classe» → scheda Innovazione. Atteso: «Forma a torretta (1 azione, tratto Manipolare)» e «Forma a muro (2 azioni, tratto Manipolare)» con la casella a sinistra del testo, sulla stessa riga. EN: «Turret form…», «Wall form…». Guardare anche una delle righe non misurate (Maschera Multisensoriale o Testa Modulare su un'innovazione Arma/Armatura).
2. **Spazio** — stessa finestra, elenco del costrutto. Atteso: «PF … · CA … · Percezione +…» (EN «HP … · AC … · Perception +…»).
3. **Infuocata, personaggio** — Guerriero con Spada Lunga, potenza +1 e runa Infuocata. Scheda Attacco, sulla carta dell'arma accendere «Infuocata». Atteso sotto la carta: tasto «Danno persistente (solo su colpo critico) 1d10 [fuoco] - Infuocata» (EN «Persistent damage (only on a critical hit) … - Flaming»); premendolo si tira 1d10 da solo; il tasto c'è anche nella finestra dei dadi del Colpo. Spegnendo «Infuocata» sparisce. Con Decadimento: 2d4 da vuoto.
4. **Infuocata, costrutto** — Inventore 15 con Chiave di Volta Runica: scegliere la runa Infuocata e accendere la spunta del suo danno. Atteso: lo stesso tasto sotto **ognuno** dei Colpi del costrutto; nel registro del tiro «… Compagno costrutto - <Colpo> - Infuocata». In forma a muro non ci sono Colpi né tasti (righe dei Colpi nascoste da `fix-qa265-e`). A 375 il tasto non deve sforare la finestra.
5. **Estinzione** — personaggio con armatura indossata, potenza +1 e runa Estinzione; aggiungere la condizione «Danni Persistenti». Atteso nella carta: «Prova semplice per far finire i danni persistenti: … CD 12 (CD 7 con aiuto) [Estinzione]» per acido e fuoco (EN «[Quenching]»).

Per le ricette 6-12: Guerriero, Spada Lunga con potenza +1 e la sola runa indicata. «Uguale a senza runa» = annotare la riga del danno prima di incidere la runa.

6. **Ferente** — sulla carta: danno uguale a senza runa, **nessuna** spunta della runa, tre tasti: «Danno persistente 1d6 [sanguinamento] - Ferente», «Danno persistente critico (×2) (1d6) ×2 … - Ferente», «Danno persistente triplo (×3) (1d6) ×3 … - Ferente» (EN «Persistent damage», «Critical persistent damage (×2)», «Triple persistent damage (×3)», «Wounding»). Stessi tre tasti nella finestra dei dadi; il tiro del danno non contiene il d6 della runa; il ×2 tira un d6 e raddoppia il totale. A 375 accanto all'icona c'è la parola del tipo e i tasti non sforano.
7. **Cenerina** e **Cenerina (Superiore)** — come la 6 con 1d4 e 1d8 da fuoco (EN «Ashen», «Greater Ashen»).
8. **Vitalizzante** e **Vitalizzante (Superiore)** — come la 6 con 1d6 e 2d6 da vitalità; su ogni tasto «(solo se: il bersaglio è un non morto)» (EN «(only if: the target is undead)»). In più: cuore incantato «Jyoti's Feather» applicato alla spada (senza runa incisa): stessi tasti 1d6, nessuna spunta.
9. **Demolitrice** — due tasti: «Danno persistente 1d6 [forza] - Demolitrice (solo se: il bersaglio è un costrutto)» e «Danno persistente (solo su colpo critico) 1d12 … »; nessun ×2 né ×3.
10. **Scelta delle rune** — finestra delle opzioni dell'arma: accanto a livello e prezzo «1d6 Sanguinamento (danno persistente)» (EN «1d6 Bleed (persistent damage)»); Infuocata resta «1d6 Fuoco».
11. **Costrutto** — Inventore 16, Chiave di Volta Runica, runa Ferente: nessuna casella del danno della runa, danno dei Colpi uguale a senza runa, i tre tasti sotto **ognuno** dei Colpi. Cambiando in Infuocata la casella torna.
12. **Stampa** (`/sheet/:id/print`) — con Demolitrice sull'arma, sotto il Colpo (dopo i tratti) «Danno persistente: 1d6 forza - Demolitrice (solo se: il bersaglio è un costrutto)» e «Danno persistente (solo su colpo critico): 1d12 forza - Demolitrice (…)»; per il costrutto con Cenerina «Danno persistente: 1d4 fuoco - Cenerina» sotto ogni Colpo. La pagina non deve sforare (EN «Persistent damage: 1d4 fire - Ashen»).
13. **Conduzione** — Guerriero, Spada Lunga +1 con runa Conduzione; aggiungere l'effetto «Condurre l'Energia» dalla libreria, arma la spada, tipo Fuoco (poi Sonoro). Atteso: danno con «+1d8 fuoco»; sotto la carta e nella finestra «Danno persistente (solo su colpo critico) 1d8 [fuoco] - Condurre l'Energia». Effetto spento: niente tasto.
14. **Testo di Conduzione** — opzioni dell'arma, scelta delle rune in EN: la descrizione finisce con «On a critical hit, the weapon deals 1d8 persistent damage of the same type.» e non contiene «Compendium».
15. **Straziante** — stessa finestra, IT ed EN: la descrizione elenca i gruppi («Asce: …», «Spade: il bersaglio è Impreparato…»; EN «Axe: …»), senza «sanguinamento a ogni colpo». A 375 il testo lungo non sfora la scheda della runa.
16. **Misericordioso** — Spada Lunga con potenza +2 e rune Misericordioso + Ferente: nessun tasto del persistente (carta, finestra, stampa). Con Misericordioso + Infuocata accesa: resta «+1d6 fuoco», niente tasto. Togliendo Misericordioso i tasti tornano.

## Non verificato

- I tiri persistenti (ricette 3, 4, 6-13, 16) e la carta della condizione non sono stati aperti nel browser: sono coperti dai test. Le ricette 14 e 15 nemmeno.
- Misericordioso: il testo della specializzazione critica di Coltelli, Dardi e Balestre continua a nominare il sanguinamento persistente (è testo, non un tiro; la regola dice anche di scegliere tra specializzazione ed effetto misericordioso). Lo stesso per la nota sotto la spunta di Fendente della Tigre («Se è un colpo critico: sanguinamento persistente …»), che resta anche con bendaggi Misericordiosi; il tasto invece sparisce.
- Punto 6: in `src/audit` nessun file nomina `merciful`, `grievous` o `conducting` né legge le descrizioni delle rune; `backgroundHeritageLib` chiama `getWeaponOptionalModifiers` con le rune dell'arma. Audit non lanciati.
- La scheda stampata ora riporta il persistente delle rune (anche quello sul critico di Infuocata e Decadimento, se accese); gli altri pezzi persistenti (talenti, munizioni) restano fuori come prima. Le note sono contate nell'altezza della riga (`printLayout`, `companionBlockMm`), quindi con molte armi può entrarne una in meno («+N altri»); la pagina non è stata guardata.
- Decadimento dice anche che lo scudo sollevato subisce lo stesso danno: il tasto non lo scrive.
- Audit (`src/audit`) e `qa:flussi` non lanciati; nei loro elenchi e nelle fixture non c'è nessuna delle rune toccate, salvo i nomi delle rune dell'arma mentale in `tipiDanno.known.ts` (grep).
- I privilegi di stirpe e il Combattimento Acquatico oggi non producono fonti per la carta «Danni Persistenti» né per le frequenze: la correzione è nel risolutore, provata solo lì.

## Visto di passaggio

- Tremolante (`flickering`, prima chiamata qui «Vacillante»): corretta (vedi punto 7). Il testo italiano del catalogo dice «CD contro i tentativi di Disarmarla o Rubarla… Con un colpo critico abbaglia…», l'inglese si ferma alla CD: manca la frase del colpo critico (e l'attivazione manca in entrambe). Non corretto.
- Misericordioso: il nome italiano è al maschile (le altre rune sono al femminile) e il testo inglese non ha la frase sul bersaglio Affascinato che l'italiano ha.
- Straziante non cambia da sola i numeri della specializzazione critica (per esempio 2d6 per i Dardi): era ed è solo testo.
- Il persistente da attivazione di Empia e il beneficio sul critico di Vitalizzante (Infiacchito, Stupefatto) e Cenerina (Confuso, TS su Volontà) restano solo testo.

## Decisioni

1. Il persistente sul critico segue lo stesso interruttore del `+1d6` della runa: runa spenta, nessun tasto.
2. Estesa la correzione a Decadimento e Decadimento superiore (stesso buco, stessa regola).
3. Non si raddoppia sul critico: è già l'effetto del critico.
4. Il costrutto non riceve il +1 di «Burn It!», che è un talento del personaggio.
5. L'etichetta resta quella esistente, «Danno persistente».
6. Punto 4: «Combattimento Acquatico», il nome già usato dalla libreria degli effetti.
7. Punto 5: le rune col solo persistente non hanno più la spunta (non cambiava più nessun totale): i tasti ci sono sempre, con la condizione sul bersaglio scritta sopra. Le spunte già salvate per quelle rune sono ignorate.
8. Demolitrice: il tasto da 1d6 non dice «solo se non è un critico»; accanto c'è quello «solo su colpo critico» (se si tirano entrambi, al tavolo vale comunque il più alto dello stesso tipo).
9. Stampa: le righe del persistente nelle note del Colpo, senza ×2 e ×3.
10. Misericordioso: tasti nascosti (non grigi), come per una runa spenta; vale per ogni fonte di persistente dell'arma. Restano lo schizzo, il danno del compagno e il fuoco di Fiamme Funerarie (lo infligge il Congedo, non il Colpo).
11. Conduzione: nessuna modifica al comportamento.
12. Straziante: testo scritto dalla `description` inglese, con i nomi dei gruppi d'arma e delle condizioni già usati dall'app.

## Advisor

Punti 1-4: 0 consultazioni riuscite (limitato nel ritmo). Punto 5: consultato prima di scrivere; accolti: campo separato invece del flag `persistent`, costrutto compreso, Vitalizzante superiore aggiunta, Demolitrice con due tiri, condizione in `requirement`, niente spunta. Riconsultato prima di chiudere; accolti: prove che disegnano i tasti, ricerca completa dei test per nome di runa, Misericordiosa tra le cose viste. Punto 6: consultato prima e dopo; accolti: filtro in un solo punto prima delle unioni, stampa compresa, esenzione di Fiamme Funerarie, riga in MAPPA-APP.

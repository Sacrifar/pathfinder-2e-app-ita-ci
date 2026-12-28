# Concessioni di abilità preesistenti (dopo la #772)

## Esito

**Fatto in parte**: sei voci su sette corrette, la 13 no.

| Voce | Stato |
| --- | --- |
| 4, Stregone draconico | **corretta**: abilità e tradizione degli incantesimi; anche i Colpi Incantati; gli innati draconici non seguono ancora l'esemplare (B827, `innateSpellSources.ts` fuori elenco) |
| 6, Oracolo della Conoscenza | **corretta**: Dedizione e classe (anche come seconda classe) |
| 8b, `excludeGranted` | **corretta** |
| 13, scelta stantia dell'Evocatore | **non corretta**: riprodotta solo su una voce che nessuna schermata può salvare |
| 18, scelte senza `untrainedFirst` | **corretta**, con l'eccezione voluta di Hedge Mage |
| nota 1, Dedizioni senza concessione curata | **corretta**, con l'eccezione dell'Investigatore (B825) |

Test: 174 casi in `src/utils/concessioniPreesistenti.test.ts`, **121 rossi sul codice di base** (`origin/lavoro/migliorie-6`) e 53 verdi (guardie e comportamenti che non dovevano cambiare). Le tabelle di «Regole e casi limite» hanno 89 righe, alcune coperte da più casi.

Branch `claude/fix-concessioni-preesistenti`, PR in bozza [#775](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/775) verso `lavoro/migliorie-6`. La #772 è unita e la base (`9481df3f2`) è già nel ramo.

## Giro chiuso della revisione (punta `218318a5f`)

G = Gemini, R = revisore. Prove in `src/utils/concessioniPreesistenti.test.ts` salvo diversa indicazione.

| Voce | Vera/falsa | Prova | Classe | Esito |
| --- | --- | --- | --- | --- |
| G1, Investigatore: tutte le scelte salvate contano | vera, uguale sulla base | stessa scheda su base e ramo: senza Società restano Medicina e Furtività (`featSkillEffects.ts`, esclusione in `hasConditionalSkillPicks`). Il piano dà una sola casella: due scelte le salva solo un JSON alterato | B | non corretta, con B825 |
| G2, etichetta dell'esemplare parla di genio ed elemento | vera | `it.ts:117`; test «G2» | A | corretta: `builder.draconicExemplar` |
| G3, Lore scritta mostrata grezza nei Talenti | vera | test «G3», it e en, e «Lore»/spazi | A | corretta (`featChoiceDisplay.ts`) |
| G4, seconda casella vuota e obbligatoria | vera | Old Soul con la sola Natura libera: `['Nature','']`; test «G4» | A | corretta (`featPlanChoices.ts`) |
| G5, etichetta vecchia durante il ricalcolo del piano | vera | `isSameFeatEntry` (`featPlanCache.ts`, usata da `FeatsPanel.tsx`) confrontava solo `featId` e `choices`; test in `featPlanCache.test.ts`, rosso prima | A | corretta: confronta anche `choiceMap` |
| G6, finestra dell'Oracolo senza la Lore | vera | `OracleModal.tsx` elencava solo `getMysterySkills`; test in `OracleModal.test.tsx`, rosso prima | A | corretta: Lore scelta in coda, solo con il mistero della Conoscenza |
| G7, azzeramento solo nel piano, `''` | vera sulla punta | superata da R3: non si azzera più | — | risolta con R3 |
| G8, etichette ignorano `choiceMap` | falsa in scheda | `migrateFeatPlanChoices` copia in `choices` a ogni ricalcolo (`characterRecalculator.ts:126`); test «G8, G9» | — | commento in `featChoiceDisplay.ts` |
| G9, `getBespellTradition` non usa `getDedicationBloodlineKey` | falsa in scheda | stessa migrazione; test «G8, G9» dà «occult» | — | commento in `bespellStrikes.ts` |
| G10, asserzioni sulle etichette deboli | vera | ora si confronta l'elenco intero | A | corretta |
| G11, casi mancanti | vera a metà | aggiunta la Lore uguale da War Mage e Ulfen Guard (verde subito); il caso Investigatore è G1, non fissato come regola | A | corretta per la parte Lore |
| G12, termini nei titoli dei test | vera | glossario, righe 122-123 | A | corretta nei titoli dei test e nei nomi di abilità di tabelle e ricette; in questo report «Lore» resta come nome della categoria nel codice |
| R1, ordine dei talenti allo stesso livello | vera, piano e scheda coerenti | nei due ordini c'è una sola casella sostitutiva, sull'una o sull'altra Dedizione, e conta: test «R1». Criterio d'ordine in `recalcAbilitiesSkills.ts` (`characterWithoutEntry`) | — | non corretta: è il criterio dei talenti di uno stesso livello |
| R2, la scelta della seconda casella si spegne | vera, casella, scheda ed etichetta coerenti | Bardo: tolta una fonte la casella rimasta è vuota e il talento dice «non attiva» | — | non corretta: le caselle valgono per posizione, come nelle concessioni curate; contare i valori non vuoti lascerebbe una casella vuota accanto a un'abilità addestrata |
| R3, tre politiche diverse | decisa | test «R3» (mistero e stirpe) | A | corretta: conserva tutte e tre |
| R4, campo «morto» e `''` | vera a metà | il campo conservato è voluto (R3); `''`: test «R4» | A | corretta la parte `''` |
| R5, Lore già addestrata senza sostitutiva | vera, voluta | description in «Decisioni» | — | documentata |
| R6, retaggi sangue di drago | vera, preesistente | neppure la casella della classe (`addSorcererExemplar`) applica il vincolo; `innateSpellSources.ts:326-333` | B | non corretta, con B827 |
| R7, seconda classe Stregone + Dedizione | falsa nel percorso normale | `checkPrerequisites` la rifiuta e il catalogo la nasconde (`FeatBrowser.tsx:512-513`); test «R7» | — | nessuna modifica |
| R8, ricalcolo più lento del 19% | vera | misura del revisore, 6,4→7,6 ms | — | solo annotata |

Schede di classe B: **G1** Guerriero di 2°, Dedizione dell'Investigatore con scelte `['Medicine','Stealth']` e Società non addestrata da altro: le due restano addestrate. **R6** un non Stregone con un retaggio sangue di drago «primal dragonblood» e Dedizione dello Stregone draconica può scegliere «Arcano».

## Regole e casi limite

Scritte prima del codice. I test stanno in `src/utils/concessioniPreesistenti.test.ts`.

### 8b — Evocatore e Narratore del Falò: la sostitutiva non offre l'altra abilità concessa

Regole (description del JSON): l'Evocatore dà le abilità elencate dell'eidolon e, per ognuna già posseduta, «a different skill of your choice»; il Narratore del Falò dà Religione e Sopravvivenza e, per ognuna già posseduta, un'abilità a scelta. Un'abilità che il talento già dà non è «diversa»: sceglierla non dà niente.

| Caso | Stato | Atteso |
| --- | --- | --- |
| una già posseduta | la prima delle due | la casella non offre l'altra |
| una già posseduta | la seconda | la casella non offre la prima |
| entrambe possedute | | due caselle, nessuna offre l'una o l'altra |
| scheda salvata prima del fix | sostitutiva = l'altra abilità concessa | la scelta resta visibile e si può cambiare |
| guardia | ogni concessione con due sostitutive libere | ha `excludeGranted` |

### 18 — Le scelte senza `untrainedFirst` non offrono un'abilità che non si alza

Regole (description): Hedge Mage, Magaambyan Attendant, Pathfinder Agent e Alkenstar Agent danno «trained, or expert if already trained»; Oatia Skysage «trained in Astronomy Lore or an expert in Occultism»; Know the Beat, Old Soul e le Evoluzioni «trained». Una voce che a quel grado è già non dà niente. Lorekeeper Shisk e Dual Studies danno anche «expert» più avanti: la voce conta se si alza adesso o più avanti.

**Eccezione, Hedge Mage** (manuale Impossible Magic, «HEDGE MAGE»): gli incantesimi dell'archetipo sono della tradizione legata all'abilità scelta per la Dedizione (Arcana arcana, Natura primeva, Occultismo occulta, Religione divina). La scelta di un'abilità già esperta non alza il grado ma decide la tradizione: resta in elenco. L'eccezione è un dato (`offerRaised` sulla scelta).

| Caso | Stato | Atteso |
| --- | --- | --- |
| Magaambyan | Arcano addestrato | offerto (diventa esperto) |
| Magaambyan | Arcano maestro | Arcano non offerto, Natura sì |
| Pathfinder Agent | Arcano maestro | non offerta; «Lore» (categoria, non è un'abilità) non offerta |
| Oatia | Occultismo esperto | non offerto, Astronomy Lore sì |
| Oatia | Occultismo addestrato | offerto |
| Oatia / Know the Beat | la Lore già addestrata | non offerta |
| Old Soul | Arcano addestrato | non offerta in nessuna delle due caselle |
| Hedge Mage | le quattro abilità esperte | offre comunque le quattro |
| Hedge Mage | Arcano maestro, scelta Arcano | tradizione arcana, grado invariato |
| Lorekeeper Shisk (retaggio) | abilità poi incrementata | offerta: il retaggio si giudica al 1° livello |
| Dual Studies | abilità solo addestrata | offerta (esperto al 7°) |
| Dual Studies | abilità già esperta | non offerta a sé, offerta all'eidolon |
| livello alzato dopo | abilità scelta, poi incrementata al 3° (Pathfinder Agent, Old Soul) | la voce resta nel menu, grado esperto |
| scheda salvata prima del fix | scelta che non dà niente | resta visibile, la scheda non cambia, si può cambiare |
| menu in italiano | elenco filtrato | nomi italiani delle abilità |
| qualunque | | le voci sono abilità vere |

### Nota 1 — Dedizioni senza concessione curata: le scelte extra valgono solo se il piano le offre

Regole (description): Psychic Dedication, «You become trained in Occultism; if you were already trained in Occultism, you become trained in a skill of your choice»: la scelta spetta solo a chi è già addestrato, quindi il difetto è confermato. Lo stesso percorso di codice serve le 20 Dedizioni senza concessione curata con «already trained» (elenco fissato da un test): Alchemist, Barbarian, Bard, Bloodrager, Captivator, Corpse Tender, Guardian, Investigator, Juggler, Kineticist, Magus, Marshal, Necromancer, Psychic, Ranger, Rogue, Spellshot, Swashbuckler, Wandering Chef, Wizard. «Già addestrato» si giudica come nel piano: sulla scheda senza il talento, al suo livello.

**Eccezione, Investigator:** «You become trained in Society and another skill of your choice. If you were already trained in Society, you instead become trained in an additional skill»: un'abilità spetta sempre, ma il piano non la chiede (difetto a parte, «Visto di passaggio»). La sua scelta salvata continua a contare: limitata come le altre, toglierebbe un'abilità dovuta.

| Caso | Stato | Atteso |
| --- | --- | --- |
| non addestrato (18 Dedizioni) | scelta salvata | non addestra niente; mostrata come «non attiva» |
| addestrato in tutto (17 Dedizioni) | scelta fatta dal piano | addestra, non segnata |
| Marshal, Captivator addestrati | la casella che il piano offre è di troppo | comportamento invariato, non fissato come regola |
| Investigator non addestrato | scelta salvata | vale, non segnata |
| Rogue | prima scelta incondizionata | vale sempre; la seconda solo se addestrato in entrambe |
| Bard | una sola delle due già posseduta | vale solo la prima scelta |
| fonte tolta e rimessa | | la scelta si spegne e torna; non si cancella |
| addestramento arrivato dopo la Dedizione | incremento al 3° | la scelta non vale |
| livello abbassato e rialzato | | niente sotto la Dedizione, di nuovo valida sopra |
| Archetipo Gratuito + Doppia Classe | addestramento dalla seconda classe | vale |

### 13 — Evocatore: scelta stantia elencata come attiva. Riprodotta solo su una voce costruita a mano: codice non cambiato

Il sintomo c'è: con `choices` compatte `['angel','Arcana','Society']` (mappa `eidolonType_0`, `grantPick_0_2`, `grantPick_1_3`), cambiando la prima sostitutiva nel piano restano elencate «Arcana» e la nuova, e sparisce «Società». Ma nessuna schermata può aver salvato quella forma:

- la finestra dei talenti ha smesso di passare scelte il 2026-10-30 (`5b1783a71`, `onSelect(selectedFeat, source, undefined, …)`);
- la scelta dell'eidolon e la concessione curata dell'Evocatore sono del 2026-12-10 (`358d0fe03`); prima, la Dedizione non chiedeva niente;
- nessun'altra Dedizione ha una scelta propria nascosta seguita da scelte extra (l'unico altro `showWhen` è di Basic Dogma, che non ne ha).

| Caso | Stato | Atteso |
| --- | --- | --- |
| scheda compilata dal piano | due sostitutive, ricarica, cambio della prima, drago e ritorno | etichette, caselle e abilità sono quelle scelte (guardia, verde anche prima) |
| voce con `choices` compatte (solo a mano o da JSON alterato) | | non gestita |

### 4 — Dedizione dello Stregone, stirpe draconica: la seconda abilità

Regole: «You become trained in your bloodline's skills» (Sorcerer Dedication); la stirpe draconica dà Intimidazione e l'abilità della tradizione dell'esemplare (Arcano, Religione, Occultismo, Natura), la stessa tabella che l'app usa per la classe (`bloodlineSkills.ts`); anche gli incantesimi della Dedizione sono di quella tradizione. L'esemplare è una scelta del talento (`choiceMap.draconicExemplar`, decisione del coordinatore): se ne va col talento. Chi è di classe Stregone usa quello della classe (`sorcererExemplar`).

| Caso | Stato | Atteso |
| --- | --- | --- |
| ognuno dei quattro esemplari | | Intimidire + la sua abilità |
| esemplare non scelto | | solo Intimidire; la casella offre le quattro tradizioni |
| esemplare cambiato | | la vecchia abilità si perde, arriva la nuova |
| abilità dell'esemplare già addestrata | | sostitutiva, che non offre le due della stirpe |
| entrambe già addestrate | | due sostitutive |
| scheda salvata prima del fix | sostitutiva per Intimidire | resta nella sua casella; la seconda è vuota |
| stirpe cambiata e poi ripresa | | casella sparita, l'esemplare resta salvato senza effetti e torna (R3) |
| livello abbassato e rialzato, ricarica | | restano |
| Dedizione tolta e rimessa | | casella vuota, niente sulla scheda |
| Doppia Classe + Archetipo Gratuito | | come sopra |
| classe Stregone, prima o seconda | | nessuna seconda casella; vale l'esemplare della classe |
| valore salvato che non è una tradizione | | casella vuota, solo Intimidire, arcana |
| `sorcererExemplar` rimasto su un non Stregone | | non conta |
| talento salvato come slug o come `_id`, stirpe in `choices` o `choiceMap` | | casella e abilità |
| tradizione degli incantesimi | ognuno dei quattro esemplari | la sua |
| tradizione senza esemplare | scheda salvata prima del fix | arcana, come prima |
| esemplare scelto dopo aver preso incantesimi | | restano salvati, cambia la tradizione |
| altra stirpe con un esemplare sul talento | | la tradizione della stirpe |
| etichette del talento | | stirpe ed esemplare |
| Colpi Incantati (B827: «bloodline's tradition») | ognuno dei quattro esemplari | il tratto della sua tradizione |
| Colpi Incantati senza esemplare | | la stessa tradizione degli incantesimi |
| Colpi Incantati, `sorcererExemplar` rimasto su un non Stregone | | non conta |
| Colpi Incantati, altra stirpe con esemplare sul talento | | la tradizione della stirpe |
| Colpi Incantati, Dedizione salvata come slug o `_id` | | l'esemplare del talento |
| Colpi Incantati, classe Stregone | | l'esemplare della classe |

### 6 — Dedizione dell'Oracolo, mistero della Conoscenza: la Lore a scelta

Regole: Oracle Dedication, «You become trained in Religion and the mystery's skill»; il mistero della Conoscenza dà «Occultism and one Lore skill of your choice» (Player Core 2, misteri dell'Oracolo). La Lore si scrive nel piano sotto la Dedizione e si salva a parte (`choiceMap.mysteryLore`): non è un'altra `grantPick`, così le sostitutive non cambiano posizione.

| Caso | Stato | Atteso |
| --- | --- | --- |
| Lore non scritta | | Religione e Occultismo; casella a testo libero con suggerimenti |
| «Library», «warfare lore» | | Library Lore, Warfare Lore |
| il nome di un'abilità («Stealth») | | Stealth Lore, non l'abilità |
| Lore cambiata o vuotata | | la vecchia si perde |
| mistero cambiato e poi ripreso | | casella e Lore spariscono, poi tornano |
| sostitutiva di Religione + Lore, poi Religione senza fonte | | la Lore resta, la sostitutiva cade |
| scheda salvata prima del fix con la sostitutiva | | resta nella sua casella |
| etichette del talento | | la Lore scritta è elencata |
| livello abbassato e rialzato, ricarica; Dedizione tolta | | torna; sparisce |
| Doppia Classe + Archetipo Gratuito | | stessa casella |
| altri misteri | | nessuna casella |
| Lore chiamata come un mistero («Flames», «Time», «Battle») | | il mistero resta la Conoscenza |
| talento salvato come slug o come `_id`, mistero per slug o per `_id` | | casella e Lore |

### 6 — Classe Oracolo, mistero della Conoscenza: la stessa Lore

Regole: il mistero della Conoscenza dà all'Oracolo «Occultism and one Lore skill of your choice» (Player Core 2; `.txt` riga 8423). La casella sta nel piano sotto il mistero (prima o seconda classe), il nome si salva in `oracleMysteryLore`, e la Lore entra in scheda una sola volta anche se arriva da altre fonti.

| Caso | Stato | Atteso |
| --- | --- | --- |
| Lore non scritta | | casella a testo libero con suggerimenti sotto il mistero; nessuna Lore, Occultismo addestrato |
| «Library», «warfare lore», «Stealth» | | Library Lore, Warfare Lore, Stealth Lore (non l'abilità) |
| «Lore», «lore», solo spazi, «()» | classe e Dedizione | nessuna Lore |
| Lore cambiata o vuotata | | la vecchia si perde |
| mistero cambiato e poi ripreso | | casella e Lore spariscono, il nome resta salvato senza effetti e torna (R3) |
| stesso mistero riscelto | | la Lore resta |
| classe cambiata | | campo tolto, nessuna Lore |
| Doppia Classe, Oracolo seconda | | casella sotto la seconda classe; mistero cambiato: il nome resta salvato; seconda classe cambiata: campo tolto |
| Doppia Classe, Oracolo prima | seconda classe cambiata | la Lore resta |
| stessa Lore dal background (Accolito) | | una voce sola, abilità libere invariate |
| stessa Lore da Lore Aggiuntiva | 7° | una voce sola, maestro |
| stessa Lore fissa della seconda classe (Comandante) | 7° | una voce sola |
| stessa Lore già presa a mano tra le abilità libere | | il posto si libera, voce sola |
| incremento al 3° sulla Lore; livello abbassato e rialzato, ricarica | | esperta, poi addestrata, poi di nuovo esperta |
| Dedizione che dà la stessa Lore (Comandante) | | la vede già addestrata e offre la sostitutiva |
| scheda vecchia senza il campo, o con un valore non testo | | nessun campo; il nome salvato resta |
| campo rimasto senza il mistero della Conoscenza | | non dà niente |
| migrazioni all'apertura della scheda | Lore ed esemplare sul talento | restano |

## File e comportamento

| File | Cosa cambia |
| --- | --- |
| `src/data/featSkillGrants.ts` | `excludeGranted` su Narratore del Falò ed Evocatore; `offerRaised` sulla scelta di Hedge Mage; passo `@mysteryLore` nella Dedizione dell'Oracolo |
| `src/utils/featSkillGrantWalk.ts` | le scelte senza `untrainedFirst` offrono solo abilità che si alzano; legge mistero e Lore della Dedizione |
| `src/utils/featSkillEffects.ts` | le scelte extra delle Dedizioni non curate contano solo se il piano le offre ancora |
| `src/utils/featChoiceDisplay.ts` | quelle non più dovute sono «non attiva»; la Lore del mistero è tra le etichette del talento |
| `src/utils/bloodlineSkills.ts` | un solo lettore dell'esemplare della Dedizione; la sua abilità si somma a Intimidire |
| `src/utils/dedicationSpellcasting.ts` | la tradizione della Dedizione draconica è quella dell'esemplare |
| `src/utils/featPlanChoices.ts` | caselle «Esemplare» e Lore sotto le due Dedizioni; un'altra stirpe toglie l'esemplare dal talento |
| `src/utils/oracleMystery.ts` | `loreOfChoice` sul mistero della Conoscenza; una Lore senza argomento non vale |
| `src/types/character.ts` | campo `oracleMysteryLore` (la migrazione lo toglie se non è un testo) |
| `src/utils/specializationSkills.ts` | la Lore scelta è tra le abilità della specializzazione |
| `src/utils/recalcAbilitiesSkills.ts` | una Lore di specializzazione diventa una voce della scheda, senza doppioni |
| `src/utils/featurePlanChoices.ts` | casella della Lore sotto il mistero, prima o seconda classe; vuotandola si toglie il campo |
| `src/utils/classChange.ts` | cambiando classe si toglie |
| `src/utils/featPlanCache.ts` | una voce con `choiceMap` diverso non è più la stessa voce (G5) |
| `src/components/desktop/OracleModal.tsx` | elenca anche la Lore scelta (G6) |
| `src/utils/concessioniPreesistenti.test.ts` | nuovo |
| `src/utils/bespellStrikes.ts` | con la Dedizione, il tratto dei Colpi Incantati segue l'esemplare del talento |
| `docs/BUG-REGISTRO.md` | B818-B824 corretti; B825, B826 aperti, B827 aperto per i soli innati; conteggi aggiornati |

Un solo testo nuovo, `builder.draconicExemplar` in `en.ts` e `it.ts` (voce G2). Le altre caselle usano chiavi che esistevano già (`traditions.*`, `featChoice.grantLore`, `oracle.mysterySkills`). Nessun CSS toccato.

## Comandi eseguiti

- G5 e G6: 6 casi nuovi in `featPlanCache.test.ts` e `OracleModal.test.tsx`, 2 rossi prima della correzione (gli altri sono guardie); 39 file collegati rilanciati (459 casi verdi), `tsc -b` pulito, lint 0 errori.

- `npx vitest run src/utils/concessioniPreesistenti.test.ts` sul codice finale: 174 verdi; con i sorgenti rimessi alla base: 121 rossi, 53 verdi (poi ripristinati).
- Giro chiuso, rossi contro la punta `218318a5f` prima delle correzioni: 12 (R3, G2, G3, G4, R4, G8); G11, R1 e R7 sono casi di conferma, verdi.
- Suite dell'area (323 file): un rosso, `rawFeatsReads.audit` (un mio commento separava il marcatore `feats-grezzo` dalla sua riga), corretto e riprovato. `npx tsc -b` pulito, `npm run lint` 0 errori, 60 avvisi.
- 254 file di test dell'area (talenti, classi, abilità, migrazioni, fixture QA, guardie), in tre gruppi: 90, 90 e 74 file, tutti verdi. Il giro è di prima di B827; dopo B827 rilanciati gli 88 file che toccano Colpi Incantati, spunte delle armi o stirpi (1875 test, verdi), `tsc -b` e lint.
- Revisione ostile del diff su B827 (una riga): l'esemplare si legge solo dopo `hasFeatNamed`, che dalla lettura del codice conta i talenti effettivi al livello (non provato con un test); la voce si cerca per nome, quindi vale per slug e `_id`; chi è Stregone di classe non passa da quel ramo; un valore che non è una tradizione non conta. I 6 casi nuovi del difetto erano rossi prima; nessun test di modulo o spia condivisa.
- `importCycles` (due volte rosso per un import nuovo, poi tolto), `moduleInitOrder`, `featLevelReaders`, `bugRegistryAreas`: verdi.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 60 avvisi già presenti.
- `test:guardie`: non lanciato, lo fa la CI (brief).
- Rotture trovate lungo la strada: un campo vuoto di partenza nella scheda nuova faceva fallire le fixture QA (tolto il default); scrivere «Lore» nella casella della Dedizione addestrava un'abilità «Lore» (ora non vale).
- Prova di rottura (file temporaneo, poi tolto): 500 schede a caso con due o tre Dedizioni compilate dal piano (101 con l'esemplare scelto, 95 con la Lore), confrontando caselle, scheda, etichette, ricarica JSON e livello 8 → 1 → 8: 0 differenze. Fatta prima di spostare l'esemplare sul talento: dopo, quel punto è coperto solo dai casi mirati.

## Non verificato

- Suite completa, `test:isolated`, `test:guardie`, `check:delegato`, audit, build: li fa la CI (brief).
- Niente browser.
- Cambiata la stirpe dalla finestra dei talenti invece che dal piano, il talento riparte senza le sue scelte: non provato nel browser.
- Con la Dedizione draconica, gli incantesimi arcani già presi restano in elenco anche dopo aver scelto un altro esemplare (invariante del builder).
- Voce 13: una voce con `choices` compatte, scritta a mano o da un JSON alterato, non è gestita.

## Da ricontrollare nel browser

Tutte a 1440 e 375, in italiano e in inglese. Base: PG nuovo, Guerriero 2° livello, talento di classe del 2° = la Dedizione indicata, nel piano dei livelli.

1. **Dedizione dello Stregone**, stirpe «Draconica»: compare la casella «Esemplare draconico» (EN «Draconic exemplar») con Arcano, Divino, Occulto, Primordiale. Scelto «Primordiale», nelle Abilità: Intimidire e Natura addestrate, e gli incantesimi della Dedizione sono primordiali (l'elenco dei trucchetti offre quelli primordiali). Cambiata la stirpe in Imperiale: la casella sparisce, tradizione arcana. Tornati a Draconica: l'esemplare è di nuovo «Primordiale».
2. **Old Soul** (13°) con tutte le abilità addestrate meno Natura: scelta Natura in una casella, l'altra casella sparisce.
3. **Dedizione dell'Oracolo**, mistero «Conoscenza»: casella «Conoscenza a tua scelta (es. Guerra)» (EN «Lore of your choice (e.g. Warfare)») a testo libero con suggerimenti. Scritto «warfare»: nelle Abilità Religione, Occultismo e la Conoscenza scritta; nella scheda Talenti «Conoscenza (Guerra)». Cambiato mistero in Fiamme: casella e Conoscenza spariscono; tornati a Conoscenza, «warfare» è ancora lì.
4. **Dedizione dello Psichico** con Occultismo non addestrato: nessuna casella di abilità. Con Occultismo già addestrato dalle abilità iniziali: una casella. Scelta un'abilità, poi tolto l'Occultismo iniziale: l'abilità non è più addestrata e nel talento è «…, non attiva».
5. **Dedizione dell'Evocatore** con un eidolon di cui si ha già un'abilità: la casella sostitutiva non elenca l'altra abilità dell'eidolon.
6. **Dedizione dell'Assistente Magaambyano** presa come talento di classe del 10° (Guerriero 10°, Arcano addestrato, esperto al 3°, maestro al 7°): nella casella Arcano non c'è.
7. **Classe Oracolo** (PG Oracolo di 1°), mistero «Conoscenza»: sotto il mistero la casella «Abilità del mistero» (EN «Mystery Skills»). Scritto «Library»: nelle Abilità Occultismo e Library Lore. Cambiato mistero: casella e Lore spariscono; ripreso il mistero, il nome è ancora lì.
8. **Doppia Classe** con Oracolo come seconda classe (Guerriero/Oracolo): stessa casella sotto il mistero della seconda classe.
9. **Colpi Incantati:** Guerriero di 4°, Dedizione dello Stregone draconica con esemplare «Primordiale», «Colpi Incantati» al 4°. La spunta sul Colpo dice «il Colpo ottiene il tratto primordiale» (EN «gains the primal trait»).
10. **Finestra dell'Oracolo** (PG Oracolo, mistero «Conoscenza», scritto «warfare»): clic sul nome della classe nell'intestazione. In «Panoramica» alla riga «Abilità:» e nella scheda «Mistero» sotto «Abilità del Mistero»: Occultismo e «Conoscenza (Guerra)» (EN «Warfare Lore»). Cambiato mistero: la Conoscenza sparisce. Guardare a 375 che il riquadro non sbordi.

## Visto di passaggio

- La finestra dell'Oracolo legge solo la specializzazione della prima classe: per un Oracolo come seconda classe non elenca il suo mistero (anche sulla base).

- Dedizione dell'Investigatore: la «another skill of your choice» incondizionata non è mai chiesta (B825).
- Dedizioni del Maresciallo e del Captivator: a chi è già addestrato il piano mostra una casella in più (B826).
- `featChoiceMigration.ts` può copiare una scelta di abilità in `eidolonTradition` se `choices` è compatto (stessa forma della voce 13): con il drago, la tradizione diventerebbe il nome di un'abilità.

- Il mistero scelto nella Dedizione dell'Oracolo, salvato come `_id`, non è mai elencato accanto al talento (`isReadableFeatChoice`, anche sulla base).
- `data/classFeatures.ts` (`parseSkillFromDescription`, frase «mystery skill …») legge tutto il resto della frase come un solo nome di abilità; la usa `dedicationAnalyzer.ts`: non ho controllato se arriva a schermo.
- `docs/BUG-REGISTRO.md`: `grep` conta un bug in meno di quelli dichiarati per Audit «fuori» già sulla base (riga B795).

## Decisioni richieste

Nessuna aperta: `featPlanCache.ts` e `OracleModal.tsx`, per G5 e G6, sono stati concessi dal coordinatore. Gli innati draconici (`innateSpellSources.ts`, resto di B827) sono un seguito.

## Decisioni

- **Schede vecchie senza il campo** `oracleMysteryLore`, invece del valore di default chiesto: con `''` nella scheda nuova le fixture QA non coincidevano più con la loro specifica. Il campo assente vale come vuoto; un valore non testo si toglie.
- **Scelte che dipendono da un'altra (R3, decisione del coordinatore):** la Lore di classe al cambio di mistero, quella della Dedizione e l'esemplare al cambio di stirpe **restano salvati**; le letture sono condizionate e i test provano che con ogni altro mistero o stirpe la scheda è uguale a una senza il valore. I test che chiedevano l'azzeramento sono stati riscritti su questa decisione. Il cambio di classe continua a togliere il campo (`classChange.ts`), come per `sorcererExemplar`.
- **Lore del mistero già posseduta, Dedizione dell'Oracolo (R5):** la description dice «if you were already trained, a skill of your choice». La Lore è già «a scelta»: il giocatore ne nomina un'altra, quindi non si apre una sostitutiva.
- **Lore senza argomento** («Lore», solo spazi) non vale.
- **Esemplare della Dedizione sul talento** (`choiceMap.draconicExemplar`), non in `sorcererExemplar`: decisione del coordinatore del 2026-12-14, al posto del «riusala» del brief. Nessuna migrazione: il campo di classe non è mai stato scritto per la Dedizione in una versione distribuita.
- **La Lore del mistero è salvata a parte** (`choiceMap.mysteryLore`), non come scelta aggiuntiva: le sostitutive già salvate non cambiano posizione.
- **Hedge Mage offre ancora le abilità già esperte**, perché la scelta decide la tradizione. Il brief chiedeva di filtrare: l'ho fatto per tutte le altre.
- **Voce 13: nessun codice.** Riscrivere la lettura per una forma che nessuna schermata scrive aggiungeva rischio a schede buone.
- **Investigatore escluso** dal controllo «già addestrato»: avrebbe perso l'abilità che gli spetta sempre.

## Altri lettori controllati

La Dedizione non scrive più `sorcererExemplar`, quindi chi legge quel campo si comporta come prima. Dei lettori che riguardano anche la Dedizione ne resta indietro uno (B827):

| Lettore | Stato |
| --- | --- |
| `dedicationSpellcasting.ts` | segue l'esemplare del talento (nuovo) |
| `bespellStrikes.ts` (ramo della Dedizione) | segue l'esemplare del talento (nuovo) |
| `innateSpellSources.getDraconicExemplarTradition` | legge il campo di classe: come prima |

Gli incantesimi registrati dalla Dedizione (`recalcSpells.ts`) prendono la tradizione da `dedicationSpellcasting`: provato sul valore in `spellcasting.tradition` dopo il ricalcolo e dopo la ricarica.

`choiceMap.mysteryLore`: chi scorre tutte le voci di `choiceMap` lo fa per altri talenti o per contare «ha scelte»; la concessione delle abilità non lo prende come abilità (provato con «Stealth»).

La Lore di classe passa da `getSpecializationTrainedSkills`, che leggono anche:

| Lettore | Stato |
| --- | --- |
| `recalcAbilitiesSkills.ts` | la aggiunge tra le Lore della scheda (nuovo) |
| `secondClassSkills.ts` | la vede per la seconda classe (provato) |
| `skillTrainingSlots.ts` | una Lore presa a mano libera il suo posto; il totale dei posti non cambia (provato) |
| `SkillTrainingModal.tsx` | filtra solo le abilità base: la Lore non aggiunge né toglie righe (letto, non provato a schermo) |

## Checklist

| # | Riga | | |
| --- | --- | --- | --- |
| 1 | rosso prima del fix | sì | 121 di 174 contro la base; i 53 verdi sono guardie e conferme |
| 2 | due lingue | sì | nessun testo nuovo, chiavi presenti in entrambe |
| 3 | niente inglese in italiano | sì per i test, no a schermo | etichette provate con `getName` italiano; la Lore è il testo scritto dal giocatore |
| 4 | slug e `_id` | sì | provati sulle caselle delle Dedizioni; la casella di classe legge l'id della specializzazione |
| 5 | livello | sì | abbassato e rialzato |
| 6 | pannello situazionale | n.a. | |
| 7 | dati calcolati nell'inventario | n.a. | |
| 8 | desktop e mobile | non verificato | ricette sopra |
| 9 | doppia applicazione | sì | la Lore e l'esemplare entrano una volta |
| 10 | il report dice il codice | sì | conteggi presi dai comandi |
| 11 | regola | sì | description del JSON; Oracolo anche Player Core 2, riga 8423 del .txt; Hedge Mage da Impossible Magic |
| 12 | advisor | sì | 9 consultazioni |
| 13 | estensione ad altri oggetti | sì | 20 Dedizioni non curate fissate da un test; tre escluse dalle righe di regola e dichiarate (B825, B826) |
| 14 | test di tutta l'area | sì | 254 file |
| 15 | tutte le strade del dato | sì, meno una | innati draconici (B827) |
| 16 | collisioni | sì | id di casella nuovi e distinti; `choiceMap.mysteryLore` non sposta `choices` |

## Test visti rossi prima del fix

Tutti in `src/utils/concessioniPreesistenti.test.ts`, per gruppo:

- «8b: la sostitutiva non offre l'altra abilità concessa»
- «18: le scelte senza untrainedFirst non offrono un'abilità che non si alza»
- «nota 1» (le righe «non addestrato», fonte tolta, incremento, livello)
- «4: Dedizione dello Stregone con stirpe draconica…»
- «6: Dedizione dell'Oracolo con mistero della Conoscenza…»
- «6: classe Oracolo con mistero della Conoscenza…» (16 su 17 viste rosse prima del codice; verde «campo rimasto senza il mistero»)
- «Lore a scelta, casi comuni…»: «scritto «Lore»» e «scritto «lore»» visti rossi col codice della Dedizione già fatto

B827, in «4: …»: «Colpi Incantati, esemplare divine / occult / primal», «un esemplare rimasto sulla scheda di un non Stregone», «Dedizione salvata come slug / _id» (6 visti rossi; arcano, senza esemplare, altra stirpe e classe Stregone sono guardie).

La guardia «13» è verde anche prima (lo dice il nome della tabella).

## Advisor

9 consultazioni (l'8ª e la 9ª nel giro chiuso: la 9ª ha chiesto di riempire le righe G5/G6 e di rendere più severi i casi G8, G11, R3 e R7). Il nome del modello non è dichiarato dallo strumento (dice solo «stronger reviewer»).

1. Prima del codice: ordine delle voci; la nota 1 passa per la stessa funzione del piano; per la 6 la Lore in coda e nessuna «lore» in `mysterySkill`.
2. Ha confermato l'eccezione Hedge Mage e chiesto di provare la lista «qualsiasi abilità», gli incrementi successivi e l'effetto sul grado dopo.
3. Mi ha fatto lasciare il codice della 13, ed escludere Investigatore, Maresciallo e Captivator dalle righe scritte come regola.
4. Prima del report: ha portato ai casi slug/`_id`, al filtro sull'esemplare stantio, alla tabella dei lettori e alla verifica della regola della Conoscenza.
5. Dopo le risposte del coordinatore: un solo lettore dell'esemplare in `bloodlineSkills.ts`; ha avvertito che la Lore di classe potrebbe non arrivare in scheda (confermato: serve `recalcAbilitiesSkills.ts`).
6. Sulla Lore di classe: ha chiesto le migrazioni all'apertura, la finestra delle abilità, la riga sotto il mistero e il nome degenere (trovato un guasto nella Dedizione, corretto).
7. Controllo finale su B827: nessun blocco; ha chiesto la ricetta browser e le righe rimaste indietro.

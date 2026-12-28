# SF2 QA2 R3: fixture del QA, righe della lista e kit

Coordinatore: «Coordinatore unico handoff», `local_c238f055-0182-4e36-8c0b-f20fad1ce587`. Branch `claude/sf2-qa2-r3-a1a792` (base `lavoro/seguiti-finali-2`).

## Esito
Fatto, con una voce NON costruibile (RK-22, vedi «Decisioni richieste»). Nessun codice dell'app toccato: solo `src/utils/__fixtures__/`, `scripts/qa/fixtures/` (JSON + README), `scripts/qa/lib.mjs` e la lista fuori dal repo (cartella note del coordinatore: `qa-sf2-lista.md`, `qa-sf2-giro2.md`).

## File e comportamento
Ogni fixture ha un `check` che chiama la funzione usata dall'interfaccia (non solo `level === N`). JSON rigenerati con `QA_FIXTURES_WRITE=1`.

| Fixture | Cosa c'è ora | Funzione chiamata dal check |
|---|---|---|
| Q18 (e Q18b/c, che la ereditano) | Vantaggio **Precisione** (`edge_precision`) + Animal Companion (Ranger) + Lupo | `resolveCompanion(c, 'ranger')`; il compagno si scrive con `chooseCompanionType` (id corrente, assestato) |
| Q19c | resta col Preciso (la riga 19-12/19-13 lo usa) | `getSwashbucklerStrikeModifiers` con Panache acceso: spunta «Finalizzatore Preciso», `fullOnMiss` |
| **Q19e** (nuova) | come Q19c ma senza Precise Finisher: Finalizzatore **Sicuro** | stessa funzione: «Finalizzatore Sicuro», `halfOnMiss` |
| Q44 | + Spada lunga nello zaino | `getEquippedStrikeItems` (l'arco è impugnato) |
| **Q44b** (nuova) | Spada lunga impugnata, arco nello zaino (le mani sono 2: le due card non stanno insieme) | idem |
| Q30, Q30b | Animate Rope (rango 1) e Fireball (rango 3) preparati e nel libro; Telekinetic Hand tra i trucchetti conosciuti (`spellcasting.knownSpells`: è dove la tab Incantesimi elenca i trucchetti, il libro ha solo i ranghi 1-9) | `preparedSlots`, `wizardSpellbook`, `knownSpells`; `getSpellModificationsFor(c, 'telekinetic-hand')` contiene `agile-hand` |
| Q10o | + Spell Trickster Dedication (slot di classe L4) + Scattered Fire (L8) + Fireball preparata e nel libro | `getSpellModificationsFor(c, 'fireball')` contiene `scattered-fire` |
| Q23a | scelte di Reclaimant Plea fatte (`choiceMap.spell1`: Air Walk, Planar Tether) | `characterHasAnySpells(c)` vero e due incantesimi innati |
| Q16 | Animal Form (rango 2) e Insect Form (rango 3) preparati. Insect Shape è un talento dell'ordine Selvatico e Q16 ha l'ordine Esploratore (`getAvailableWildShapeForms` è vuoto senza Untamed Form): la forma viene dall'incantesimo, non dal talento; riga 16-03 riscritta | `getBattleFormFamilyOptions` (non ricade su «tutte»; sorgente `spell`) e `hasBattleFormTab` |
| **Q22p** (nuova) | Magus Ratfolk Desert Rat, studio `study_laughing_shadow`, spada a una mano, Scudo d'acciaio e Spadone nello zaino | `getMagusStudyData` = `laughing-shadow`; `getHandsFreeCounts(...).really`: 1 spada sola, 0 con scudo, 0 a due mani, 2 a mani vuote |
| QFA-05 | + Versatile Font nello slot archetipo (L6), FA spento | `hasVersatileFont` e `getHealDiceSize` (`clericDivineFont.ts`): spento falso / d8, acceso vero / d10; più `inactive` |
| **QFA-27** (nuova) | Bardo Enigma L18, Deep Lore in slot archetipo, FA spento | `hasDeepLore` (`deepLore.ts`): spento falso, acceso vero; più `inactive` |

Nome Q22p e non Q22m: `Q22m-nagaji-incappucciato-L5` esiste già. Numeri `no` 216-219 (le coppie `-slug` usano `no + 100` fino a 215).

Lista (fuori dal repo): 17-06 («abbagliato» non è nella description), RK-65 (superata: un altro incantesimo noto disarma il plasmaggio), RK-71 (0 righe con stirpe + Esplosione di Potere, 4 senza stirpe), 07-01 (riformulata: il Campione d'archetipo non ha un modale), RK-43 («Elusività»), RK-87 (riformulata: Core Cannon non è offribile), RK-22 (non eseguibile), RK-18…RK-23 (fixture Q19e), 22-11 (Q22p), FA-17 (QFA-05 + QFA-27). Aggiunta a «Da NON segnalare» la riga RK-25 (il dettaglio di Danno non ripete «Danni:» per scelta).

Kit: `scripts/qa/lib.mjs` `openClassModal`. Difetto: con `name`, il codice cliccava la voce solo se NON c'era nessun `.modal-overlay`, ma il menu «Meccaniche di classe» (`ClassModalHost`) è esso stesso un `.modal-overlay > .selection-modal`, quindi `name` veniva ignorato proprio quando serviva. Ora cerca il menu per il titolo, clicca la voce che contiene `name`, aspetta che il menu sparisca e ritorna `false` se la voce non c'è.

## Comandi eseguiti
- `git merge lavoro/seguiti-finali-2` (3 file uniti, nessun conflitto) + `npm run generate:pf2e-data`: ok.
- `QA_FIXTURES_WRITE=1 npx vitest run` su `qaFixtures.test.ts`, `deriveFixture.test.ts`, `recalcIdempotent.test.ts`, `featPlanCache.recalc.test.ts`, `archetypeFeatsFixture.test.ts` (3 fork): 5 file, 1424 verdi, 10 saltati. Dopo le ultime correzioni (Q30/Q30b, QFA-05/27) rilanciato `qaFixtures.test.ts`: 1395 verdi, 10 saltati.
- Gli altri test che leggono le fixture (`SpellsPanel.arrivalDamage.dom`, `PrintSheet`, `printLayout`, `printPages`, `printSheet`, `printSpellsPanelParity`): 6 file, 53 verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "src/utils/__fixtures__/**,scripts/qa/**,docs/report/sf2-qa2-r3.md,docs/lezioni/test-tipi-lint.md" --audit`: **VERDE** (tsc 0 errori, eslint 0 problemi, 435 test di audit in 32 file verdi), lanciato prima delle ultime correzioni a Q30/Q30b/QFA-05/QFA-27 . Dopo quelle: `qaFixtures.test.ts` verde (sopra) e `check:delegato` senza `--audit` di nuovo VERDE (tsc 0 errori, eslint 0 problemi); `--audit` non rilanciato (le correzioni toccano solo specifiche e JSON delle fixture).
- `npx tsc -b`: pulito. `npx eslint` sui 4 file `qaFixtures*.ts` toccati: pulito.
- Prova del kit su `http://localhost:5181` con QFA-24 + `freeArchetype: true` in memoria (profilo Chromium nello scratchpad, browser chiuso in `finally`): senza `name` → true sul menu; `name` «Archetipo Pistolero» → true, modale «Archetipo Pistoliere»; `name` «Guerriero» → true, modale «Gestione Guerriero»; `name` inesistente → **false**, menu ancora aperto.

## Aggiunte (secondo messaggio del coordinatore, da QA2-08 e QA2-03)
- **QFA-02**: + Whisper on the Wind in slot archetipo (`inactive`); check: conteggio degli impulsi attivi come `KineticistModal.tsx`, N+1 con FA acceso.
- **Q52**: atteso della riga LV-10 corretto (Arcana of Iron: avanzate addestrato fino a L10, esperto da L11; giusto, Weapon Expertise del Mago all'11°).
- **Kit**: `closeAllModals` chiude il pannello «Regole Varianti» (overlay a stile in linea senza `.modal-overlay`; Escape, poi il pulsante Chiudi). Provato su 5181: aperto con il menu, dopo `closeAllModals` il titolo non c'è più.
- **LV-04**: nuova `QLV-18-ladro-magical-trickster-L3` (`getMagicalTricksterSpellModifiers`: 0 tick a L3, 1 a L4; `characterHasAnySpells` vero). Powerful Sneak è di livello 18: non coperto.
- **FA-24**: nuova `QFA-28-negromante-spenti-L12` (`hasGraveFocus` falso/vero con FA spento/acceso). Geomante, Mind Smith, Conservation of Energy non costruiti: «Conservation of Energy» non è un talento nei dati, per le due Dedizioni la riga non indica un effetto da osservare.
- **ID-03**: nuova `QID-09-guerriero-dedizioni-L12` (+ `-slug`): Psichico, Spadaccino, Werecreature + Beastkin Resilience con `_id`; check: menu delle modali (`getAvailableClassModals`) con Guerriero + 3 archetipi. Pistolero e Taumaturgo restano in QFA-24.
- **LV-08 Combat Flexibility: non costruibile.** Con `setTemporaryFeat` il file non si assesta: `migrateCharacter` aggiunge `slotType: 'bonus'` alla voce specchio (`grantedBy: combat-flexibility`), mentre il ricalcolo (`syncTemporaryFeats`) la rigenera senza; il test «già assestato» non può passare. Incoerenza dell'app (innocua), da valutare: allineare `syncTemporaryFeats` e `migrateCharacter`. Si prova dalla UI su QFA-26.
- **LV-03 Firma Versatile**: `versatileSignature.ts` non è usato da nessun componente: non osservabile; lacuna dell'app.
- **Righe**: RK-21 (il Danno dopo l'Attacco 2 usa la spunta: giusto), 18-04 (nessun tiro di Religione: si controllano spunta e valore), LV-03/04/08, FA-13, FA-24, ID-03 aggiornate in `qa-sf2-giro2.md`.
- **RK-22**: confermato non costruibile (vedi «Decisioni richieste»); «Finishing Precision non basta» è vero ma non cambia le classi.

## Giro di revisione (alte 0, medie 3, basse 9)
- **Media 1 (RK-18):** la riga dice «½ 5d6» (a L16 i dadi di Colpo Preciso sono 5d6); nota di Q19e allineata.
- **Media 2 (QFA-02):** gli slot d'archetipo pari fino al 14° della base erano tutti occupati: tolti Basic Trickery (14°) con Mobility che concede, ed Endemic Herbs (8°); Safe Elements va al 14°, Whisper on the Wind all'8°. Nuovo controllo generale in `qaFixtures.test.ts`: nessuno slot (stesso tipo e livello) ha due talenti scelti, **anche fra quelli ereditati dalla base**. Ha trovato altri due casi, corretti: Q09 (Cloud Gazer e Heroic Presence della base tolti per i due Augmentation) e Q19b (Enchanting Shot e Person of Interest della base tolti per Strategic Repose e Detective's Readiness).
- **Media 3 (Q18 / D-10):** Q18 ha un anello personalizzato «Anello QA Raggio di Gelo» che concede Ray of Frost (trucchetto con tiro per colpire); il check lo cerca tra gli incantesimi innati da oggetto.
- **4 (QFA-27):** aumenti di abilità Occultismo al 3°, 7°, 15°: Occultismo leggendario (check sul valore). **Possibile difetto dell'app, da valutare:** `meetsDeepLorePrerequisites` cerca la musa `'enigma'`, ma l'id della musa Enigma nei dati è `muse_enigma` (`classSpecializations.ts`), quindi il requisito non può risultare soddisfatto; non toccato (fuori ambito), né aggiunto al registro.
- **5 (Q19c / Q19e):** aggiunto Flying Blade (prerequisito di Twirling Throw).
- **6 (Q16):** `specialization: 'Untamed Order'` (`order_wild`, concede Untamed Form): Insect Shape ha di nuovo effetto; il check chiama `hasUntamedForm` e `getAvailableWildShapeForms`. «Order Explorer» resta un talento. Riga 16-03 allineata.
- **7 (Dedizioni irregolari):** dichiarato nella nota di QID-09, Q52 e Q10o che le Dedizioni non rispettano la regola dei due talenti (l'app non la impone). Q23a: nota sulla scelta di prova di Reclaimant Plea.
- **8 (RK-22):** motivazione riscritta (Basic Finisher da Finishing Precision / Dedizione; Spadaccino + Investigator Dedication + Basic Deduction rende Certain Stratagem legale ma inerte: 0 dadi di Strategic Strike).
- **9 (giro2):** righe vecchie di FA-13, FA-24, LV-03, LV-04, LV-08, ID-03 sostituite (non duplicate) dalle versioni R3; 23-01 e 16-03 allineate; elenchi Fixture con Q19e, Q44b, QFA-27 (e QFA-28, QLV-18, QID-09, Q22p); RK-15 cita Q44b.
- **10 (kit):** `openClassModal` aspetta l'overlay prima di contarlo, riconosce il menu dal titolo esatto, ha di nuovo il ripiego `getByText(name)` quando non c'è nessun overlay; `closeAllModals` clicca il «Chiudi» del pannello (il div più interno con titolo e pulsante), non l'ultimo della pagina. Provati su 5181: Chiudi del pannello con Escape neutralizzato (titolo 1 → 0) e i quattro casi di `openClassModal`.
- **11 (Q22p):** il check chiama `getClassFeatureSupplementRules('arcane-cascade', c)` e verifica la regola `laughing-shadow-cascade-extra-damage` con i predicati «bersaglio impreparato» e `hands-free:but-really`, oltre alle mani libere.
- **12 (QFA-05):** deità Abadar (font `both`, prerequisito di Versatile Font); il check verifica il font della deità.
- Import di `qaFixturesF.ts` su righe separate.

## B725 (muse del Bardo): correzione e precisazione
Le funzioni di prerequisito di musa (Deep Lore, Capacità Studiosa, Bardic Lore, Esoteric/Ultimate Polymath, Versatile Signature, Lingering Composition, Multifarious Muse) non riconoscevano l'id dei dati `muse_*`. **Sono però codice non usato dall'app**: il controllo vero dei requisiti di musa è `prereqValidator.ts` (righe ~775-832), che gestisce già `muse_*`; la scheda non cambia. Il riallineamento (`museMatches` in `src/utils/bardMuse.ts`, commit `54691d7a6` e il successivo) evita solo codice sbagliato se un giorno fosse collegato; nel registro B725 è descritto così. Ritocchi del giro di revisione: tolto il parametro degli id Foundry vecchi (erano sbagliati: gli id dei talenti-musa sono in `classGrantedSpells.ts`, non specializzazioni); Multifarious Muse legge la musa da `choiceMap.muse ?? choices[0]` e ricava l'elenco da `CLASS_SPECIALIZATIONS_BY_NAME['Bard']` (anche warrior, zoophonia, trickster; senza doppioni); test aggiornato.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Q23a: aprire la scheda (non ricalcolata all'apertura): la tab Incantesimi c'è e mostra Air Walk e Planar Tether come innati.
- Q16: tab Forma: famiglie «Animal Form» e «Insect Form» (16-03/04/05).
- Q10o: righe di Fireball (preparata e da «Bacchetta QA») col selettore «Normale / Modifica» (SS-11).
- Q22p con Cascata Arcana accesa e bersaglio impreparato: +3 (a L5) offerto a spada sola / mani vuote, non con spada + scudo o a due mani (22-11). Il test controlla solo le mani libere, non l'offerta a schermo.

## Non verificato
- Le fixture non sono state aperte nel browser (solo test strutturali e funzioni dell'app). In particolare Q22p: l'offerta di Laughing Shadow a schermo.
- La suite completa spetta al coordinatore (i test che leggono le fixture sono stati lanciati a mano, vedi sopra).
- Le due Dedizioni di Q10o (Elementalist + Spell Trickster) non rispettano la regola «due talenti prima della successiva» (l'app non la impone, nessun test la controlla).

## Decisioni richieste
- **RK-22 non è costruibile.** Stratagemma Certo (solo classe Investigatore: `getStrategicStrikeDice` dà 0 dadi agli altri, `investigatorDeviseStratagem.ts:53`, e `getStratagemStrikeModifiers` esce a `:104` quando i dadi sono 0) e Finalizzatore Sicuro/Preciso (`swashbucklerStrike.ts:22`, solo classe Spadaccino) dipendono dalla classe, quindi nessun PG ha due spunte «se manchi» sulla stessa arma; la Dedizione dello Spadaccino concede solo Basic Finisher (description di `swashbuckler-dedication`) e il commento a `swashbucklerStrike.ts:117` dice che l'archetipo è fuori ambito. Non ho costruito una fixture finta. Proposta: la riga resta «non eseguita: non costruibile», coperta dal test DOM `GlobalDiceDisplay.finalizzatori.dom.test.tsx` («regola unica», due spunte `halfOnMiss`). Ho già scritto così la riga in `qa-sf2-giro2.md`.

## Advisor
2 consultazioni.
1. Dopo l'orientamento: verificare RK-22 nel codice invece di costruire una fixture finta; check con le funzioni dell'interfaccia al posto di controlli strutturali; varianti (Q19e, Q44b) invece di sostituzioni; `no` unici senza collisioni con le coppie `-slug`; aggiornare le colonne «Fixture» della lista.
2. Prima della consegna: ha fatto rilanciare i 6 test che leggono le fixture (non coperti da `check:delegato`); leggere il gate dell'Investigatore (`:53/:104`, confermato: RK-22 resta non costruibile); i trucchetti del Mago non sono a rango 0 ma in `knownSpells` (Q30/Q30b corrette); QFA-05/27 con la funzione dei pannelli FA spento/acceso; Q16 e la riga 16-03 riscritta (Insect Shape ≠ forma da incantesimo); incoerenze create nella lista (D12, RK-25, 19-20).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i `check` delle fixture QA erano strutturali (`level === 8`) e quindi non dicevano se la fixture aveva ciò che la riga dichiara (6 fixture incomplete nel giro 2) → un test che confronta, per ogni riga della lista con colonna «Fixture», un predicato della funzione dell'app (tab, selettore, spunta) con la fixture indicata.
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — fixture QA: `ls scripts/qa/fixtures | grep ^Q22` prima di scegliere la sigla (`Q22m` duplicata), `no` libero (`-slug` = `no + 100`), `check` con la funzione dell'app.

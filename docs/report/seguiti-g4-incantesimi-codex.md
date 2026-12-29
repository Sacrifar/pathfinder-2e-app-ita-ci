# Gruppo 4 · Incantesimi dei talenti

## Esito
Corretti B900–B903 sul ramo `claude/codex-s4inc`, senza commit, push o PR. Aggiornati registro, mappa, seguiti in attesa e nota K3.

## File e comportamento
In `src/utils`, `featChoiceParsing` completa le domande mancanti come quelle già presenti in Basic Captivator. `featSpellChoices` applica lo stesso filtro al menu (`featChoiceOptions`), al piano (`featPlanChoices`) e agli innati (`featSkillEffects`). `repeatableChoiceCopies` riconosce le due forme dello stesso incantesimo. `InnateSpellsTab` mostra grado e tradizione accanto al nome. `grantOwnership` ricostruisce la fonte precedente prima di decidere l'alternativa di Jalmeri.

| Talento e fonte | Frammento della description e verifica |
|---|---|
| Spell Runes, World Guide p. 119 | «a spell rune corresponding to a 2nd-rank arcane spell» e poi il 3° all'8°, un lancio al giorno per runa. |
| Spirit Spells, #163 Ruins of Gauntlight | «a 2nd-rank occult spell, and at 8th level, you gain a 3rd-rank occult spell» e «each of these spells once per day». Manuale assente. La description usa enchantment, il filtro Foundry usa mental. Esteso lo stesso filtro del 1° grado (divination, mental, necromancy). |
| Esoteric Spellcasting, Divine Mysteries pp. 288–289 | «a 2nd-rank spell of the same tradition you chose» e «a 3rd-rank spell, also of that tradition». Resta un uso giornaliero per grado. Se la vecchia scelta ammette entrambe, si propone la prima disponibile nell'ordine del JSON e si può cambiare. |
| Greater Esoteric Spellcasting, Divine Mysteries p. 289 | «choose a tradition from which you can cast innate spells due to the Esoteric Spellcasting feat». Verificata la casella del 4° grado con la sola magia divina. |
| Basic Captivator Spellcasting, Impossible Magic p. 92 | «either the illusion or mental trait». Già tre domande, una sola per grado anche dopo l'integrazione. Basic Skysage Divination aggiunge al repertorio, fuori dagli innati. |
| Student of Perfection, World Guide p. 83, e Jalmeri Heavenseeker, Impossible Lands p. 224 | «You gain the ... Qi Spells ... monk class feat», «If you already have the Qi Spells feat, you can instead choose a single 1st‐level monk feat». I manuali precedenti al Remaster separano Ki Strike e Ki Rush e Jalmeri parla di entrambi. Nessuna modifica alla regola di presa, solo parità alla riapertura. |

Altri lettori controllati: `levelSections`, `PlanChoiceModal`, `featChoiceMigration`, `recalcSpells.innateRowsAtLevel`, `innateRows`, `spellListData.getInnateSpellList`, `prepareStoredCharacter`, `addMissingRepeatableGrants`. Due fonti distinte conservano gli usi separati. In `recalcSpells` le vecchie spese seguono l'ID risolto, in `spellListData` la stessa fonte e copia compare una volta.

## Test visti rossi prima del fix
`CharacterSheetPage.innatiTalenti.dom.test.tsx` · nove rossi. «Vecchia scelta e nuovi gradi» per i quattro talenti (manca spell2 in tre, tradizione assente nel quarto), «una sola opzione» per fear e grease (due), «solo gradi e tradizioni ammessi» (409 voci con grease salvato contro 124), «due copie» (doppione ignorato), «K3» (due Qi).

Secondo giro, altri quattro rossi nello stesso file. «Lista degli innati» dava tre righe invece di due. Greater ammetteva anche la tradizione mancante. «Una risposta futura» toglieva Soothe al 7°. «K3, un Qi Spells a mano al 6°» dava tre copie invece di due. Le asserzioni aggiunte su lingua, titolo e contatore sono controlli integrativi.

## Comandi eseguiti
- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Primo giro esteso, 43 file e 1.383 prove verdi. Dopo i due casi di livello, 25 file e 3.905 prove verdi incluse le 13 sulla scheda, 32 escluse da `qaFixtures.test.ts`. In totale 62 file distinti.
- `tsc --project tsconfig.s4-incantesimi.json --lib ES2022,DOM,DOM.Iterable` verde sui 11 file TS/TSX e dipendenze con configurazione temporanea rimossa. Al primo tentativo mancavano le dichiarazioni dei dadi, incluse da `src/types/**/*.d.ts`.
- ESLint sugli stessi file, zero errori e due avvisi `no-explicit-any` in `featChoiceOptions.ts` alle righe 246–247, già presenti in `66360b879`. `git diff --check` verde.
- test:guardie: non eseguito, nessuna PR. Controlli separati al posto di `check:delegato`, che non passa `--no-cache` ai test vicini.

## Checklist
1. Sì, rossi sopra.
2. Sì, riusate le diciture EN e IT.
3. Sì, nomi localizzati nel piano e nella lista.
4. Sì, slug e ID di talenti e incantesimi.
5. Sì, livelli 5, 6, 7, 8, 20 e ritorno.
6. N.a., nessuna voce situazionale.
7. N.a., nessuna modifica all'inventario.
8. Parziale, piano e pannello condivisi. DOM desktop.
9. Sì, controllo contro il registro e le altre copie.
10. Sì, confronto con il diff.
11. Sì, fonti e limiti in tabella.
12. Sì, due giri con cambi di tradizione e salvataggi minimi.
13. Sì, progressioni e filtri in tabella.
14. Sì, ricerca per nome, slug e ID, test vicini.
15. Sì, lettori sopra.
16. Sì, chiavi della fonte e della copia, usi separati.

## Da ricontrollare nel browser
Nessun CSS modificato. Letta la lista in CSS-MAPPA. La riga in `InnateSpellsTab.tsx` riusa `custom-item-hint` del pannello condiviso. Piano e pannello Innati provati nel DOM, resa a 1440 e 375 px non misurata.

A entrambe le larghezze, aprire `scripts/qa/fixtures/Q19b-investigatore-L9.json`. Nel piano (su telefono, Creazione e livelli) sostituire Prontezza del Detective al 4° con Lancio Esoterico di Incantesimi. Scegliere Occulto, poi Paura al 4°, Invisibilità al 6° ed Eroismo all'8°. In Incantesimi → Incantesimi innati, verificare che le tre righe mostrino rispettivamente «Grado 1», «Grado 2» e «Grado 3», tutte con «Occulto» e 1/1 leggibili.

## Non verificato
Nessuna suite completa, build, CI, audit, banco o browser. La progressione esaminata è quella al 6° e all'8°, non i gradi successivi delle versioni Greater.

## Decisioni richieste
Nessuna per i quattro difetti. Restano le differenze di edizione in tabella.

## Candidato strumento
Confrontare i ranghi citati nelle description delle concessioni progressive con i livelli delle caselle del piano.

## Secondo giro

Corretti B904–B909 sul ramo `claude/codex-s4inc`, senza commit, push o PR. In entrambi i Greater, lancio del 6° grado nella scheda al 20°, discesa al 4°, riapertura e risalita al 14° con l'uso ancora speso.

| Talento | Frase della description e comportamento |
|---|---|
| Greater Esoteric Spellcasting, Divine Mysteries p. 289 | «At 12th level, you gain a 5th-rank spell, and at 14th level, you gain a 6th-rank spell, both of the same tradition.» Al 12° anche il 4°. Conservata la posizione della tradizione salvata. |
| Greater Spell Runes, World Guide p. 119 | «a 4th-rank arcane spell» e poi «a 5th-rank arcane spell» e «a 6th-rank arcane spell». Ai livelli 10, 12, 14. Un uso giornaliero per runa come Spell Runes. |
| Runescarred Dedication, World Guide p. 119 | «Choose one cantrip from the arcane list.» Un trucchetto arcano a volontà. |
| Ghost Hunter Dedication, #163 Ruins of Gauntlight | «Choose two cantrips from the occult spell list. Each cantrip must have the divination, enchantment, or necromancy trait.» Manuale non trovato. Come per Spirit Spells dello stesso archetipo si accetta mental per ammaliamento. Nei dati attuali sono cinque trucchetti, tutti mental. |
| Esoteric Spellcasting, Divine Mysteries pp. 288–289 | «You can take this feat a second time, choosing spells from the other available tradition.» Per Greater vale «choosing a different eligible tradition». Le risposte esplicite restano vincolanti. In assenza di tradizione si valutano i due ordini per la base e i due per Greater. Vince il maggior numero di incantesimi validi, poi il maggior numero di copie assegnate e infine l'ordine del JSON. |

### Censimento delle description

Ho cercato nei testi dei talenti, anche senza regole, le concessioni innate, le rune e le sequenze di gradi. Ho confrontato i risultati con `parseFeatChoices` e con le domande effettive di `getFeatPlanChoices` al 20° su una voce per talento. La notazione «4 → 1» significa livello del PG 4, grado 1. Se il talento si prende più tardi, il piano non anticipa le scelte rispetto al posto occupato.

| Talento con nuovi gradi a livelli successivi | Caselle del piano dopo il fix | Vincolo |
|---|---|---|
| Basic Captivator Spellcasting | 4 → 1, 6 → 2, 8 → 3 | Occulto, illusione o mentale |
| Expert Captivator Spellcasting | 10 → 4, 12 → 5, 14 → 6 | Come Basic |
| Master Captivator Spellcasting | 16 → 7, 18 → 8, 20 → 9 | Come Basic |
| Spell Runes | 4 → 1, 6 → 2, 8 → 3 | Arcano |
| Greater Spell Runes | 10 → 4, 12 → 5, 14 → 6 | Arcano, prima nessuna domanda |
| Spirit Spells | 4 → 1, 6 → 2, 8 → 3 | Occulto, divinazione, mentale o necromanzia |
| Esoteric Spellcasting | 4 → 1, 6 → 2, 8 → 3 | Una tradizione fra occulta e divina per copia |
| Greater Esoteric Spellcasting | 12 → 4 e 5, 14 → 6 | Prima solo 4. Senza innati della base il piano indica il talento da completare |

**Altre scelte con un grado prescritto.** Il piano chiede queste risposte alla presa del talento. Le righe descrivono le domande, non certificano la correttezza di ogni elenco.

| Talenti | Caselle osservate |
|---|---|
| Minor, Advanced, Greater, Major Deific Power | Al 4° trucchetto e grado 1, all'8° gradi 2 e 3, al 12° gradi 4 e 5, al 18° gradi 6, 7 e 8, divini comuni |
| Dracomancer, Elite Dracomancer | Al 9° gradi 1 e 2, al 13° gradi 3 e 4. Conta il drago benefattore |
| Evolved Spellhorn, Resplendent Spellhorn | Al 9° gradi 1 e 2, al 13° gradi 3 e 4, arcani comuni |
| Core Attunement | Al 9° quattro domande arcane, gradi 1, 2, 5 e 6. Le ultime due sono del potenziamento. I menu dei tre «or lower» mostrano soltanto il grado indicato |
| Axuma's Awakening | All'11° nessuna casella. Il testo dà due trucchetti arcani e un arcano di grado 1 e uno di grado 2. Da seguire |
| Unlock Secret, Transcendent Realization | Al 5° grado 1, al 9° grado 3 occulto. Nel secondo menu manca la possibilità di scegliere un grado inferiore intensificato |
| Ornate Tattoo, Virtue-Forged Tattoos | Al 5° grado 1, al 9° grado 3 arcano. Anche qui il menu del 3° grado non include gradi inferiori |
| Otherworldly Acumen, Hag Magic | Al 9° una tradizione e un incantesimo comune di grado 2, al 13° una scelta dalla lista della congrega fino al grado 4 |
| Celestial Magic, Fiendish Magic, Methodical Magic | Al 9° due scelte su sei, grado 2 divino |
| Extraplanar Supplication, Cycle Spell | Al 5° una scelta fra due incantesimi divini di grado 1, al 4° una fra tre |
| Dream Magic, Spiritual Echo | All'8° una scelta fra due incantesimi, al 9° una fra cinque, grado 4 occulto |
| Summon Nephilim Kin, Merge with the Source, Font of Life or Death | Al 13° una scelta di grado 5, al 17° una di grado 7 legata al tipo di Speaker, al 16° una di grado 8 fra Heal e Harm |
| Kitsune e Nagaji Spell Familiarity, Mysteries, Expertise | Per entrambe le serie una domanda per talento, al 1° un trucchetto, al 5° grado 1, al 13° grado 5. Il testo permette di cambiare ai preparativi giornalieri |
| Mask of Power, Anarchic Arcana | Al 5° una scelta su tre di grado 1. Al 9° due risultati su dodici di grado 2, da tirare ai preparativi |
| Avenging Runelord Dedication, Expanded Runelord Magic, Advanced Runelord Magic | Al 12°, 14° e 18° una scelta arcana per talento dalla lista del peccato, con intensificazione automatica |
| Reclaimant Plea, Vigilant Benediction | Al 12° una scelta per copia, grado 4. Il 14° e il 18° consentono altre copie. L'intensificazione non apre da sola una seconda casella |
| Magical Understudy, Magical Adept, Magical Master | Nell'editor dell'eidolon, fuori dal piano dei talenti, `getEidolonSpellSlots` offre due trucchetti, poi 1 e 2, poi da 3 a 7. Le sostituzioni ai livelli pari non aggiungono caselle |

**Trucchetti.** Al 2° Runescarred ha una casella arcana, Ghost Hunter due occulte distinte, Captivator due occulte di illusione o mentali. Minor Magic offre due trucchetti di una tradizione. Al 1° hanno una casella Arcane Tattoos, Awakened Jewel, Awakened Magic, Bone Magic, Dragon Spit, Dramatic Magic, First World Magic, Gremlin Cantrips, Open Mind, Otherworldly Magic, Pantheon Magic, Shrouded Magic, Studious Magic, Touch of the Sea e Wildborn Magic. Backup Runic Enhancement presenta Sigil e la scelta tra Runic Body e Runic Weapon. Sequestered Spell non ha una domanda di incantesimo nel piano di prova. Restano fuori dalle progressioni gli incantesimi prefissati (Stonebound Magic, Lion's Magic), quelli scelti a ogni lancio, i soli aumenti del grado, le pergamene e il repertorio di Skysage.

### File e comportamento

`featSpellChoices` condivide la ricostruzione delle tradizioni fra `featPlanChoices` e `featSkillEffects`. Le copie future non modificano le concessioni attuali. Per una casella futura il piano considera il livello del posto. Il 5° lettore di `getActiveFeats` è per il piano, nel ricalcolo si parte da `getEffectiveFeats`. Le risposte incompatibili restano nel salvataggio, con avviso sulla casella precisa. Se manca un innato di base si vede il nome del talento da completare con il testo esistente `situational.needsChoiceHint`.

`featSupplementRules` fornisce tre serie di domande e `featChoiceParsing` completa le progressioni. `spellQuestionIt` traduce le domande dei trucchetti. `featChoiceMigration` recupera la Sapienza in coda alle due nuove scelte di Ghost Hunter. Per le domande distinte controllano slug e ID anche `featChoiceOptions` e `setFeatPlanChoice`. `featChoiceDisplay` usa il nome dell'incantesimo nella sua casella, evitando di interpretare come incantesimi i valori di altri tipi.

Altri lettori controllati: `repeatableChoiceCopies`, `storedGrantPicks`, `levelSections`, `PlanChoiceModal`, `FeatsPanel`, `recalcSpells`, `getInnateSpellList` e `InnateSpellsTab`. La matrice usava il primo incantesimo, Admonishing Ray (arcano o divino), e la prima tradizione, occulta. Ora vincola le scelte successive a quelle compatibili. Nessuna eccezione aggiunta.

### Test visti rossi prima del fix

- `CharacterSheetPage.innatiTalenti.dom.test.tsx` · «vecchie copie», «vecchia scheda», «tradizioni incompatibili», «Talenti traduce», i due «gradi 4–6», i due «trucchetti a volontà», «lo slug riserva», «Greater senza incantesimo base». Prima mancava la seconda riga con Fear, il primo incantesimo prevaleva su altri due validi, si leggeva Grease, mancavano le caselle e l'indicazione del prerequisito. Dopo l'aggiunta delle caselle è emersa anche la perdita di Spirit Lore.
- Giro di critica · «due Greater e una sola tradizione acquisita». Tre righe anziché le due della copia migliore. La tradizione già assegnata alla seconda copia non può essere assegnata anche alla prima.
- `archetype-testmatrix.audit.test.ts` · «nessun finding non classificato» e «Esoteric Spellcasting nella matrice» hanno mostrato rispettivamente TEXT_SPELL e la coppia illegale. `featLevelReaders.audit.test.ts` · «ogni file che chiama getActiveFeats» contava cinque letture contro quattro.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` sui file vicini e sui lettori. 50 file verdi in 224 s, 5.287 prove superate e 32 escluse da `qaFixtures.test.ts`. Incluse tutte le 24 prove di scheda, le 10 di `featLevelReaders.audit.test.ts` e la verifica delle aree del registro.
- Stessi parametri con `--config vitest.audit.config.ts src/audit/archetype-testmatrix.audit.test.ts`, da sola. 14 prove verdi in 146 s, 237 Dedizioni e 2.211 talenti senza rilievi. Al primo giro, oltre a TEXT_SPELL, EPERM sul JSON. Candidato hook già documentato, usare `AUDIT_OUT` in TEMP. Il rapporto generato in `docs/audit` è tornato identico alla base.
- `node node_modules/typescript/bin/tsc --project tsconfig.s4-innati.json --pretty false` sui 11 file TS/TSX e dipendenze, inclusa la matrice, zero errori. Configurazione temporanea con librerie ES2022, DOM, DOM.Iterable e dichiarazioni dei dadi, rimossa insieme al test di censimento.
- `node node_modules/eslint/bin/eslint.js` sugli stessi 11 file, zero errori. Avvisi preesistenti di `no-explicit-any` in `featChoiceOptions.ts` alle righe 246 e 247, verificati su HEAD. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR. Controlli mirati separati perché `check:delegato` usa fino a tre fork e non passa `--no-cache`. Controllati anche area, file temporanei e assenza di nuove prove saltate o esclusive.

### Checklist

1. Sì, rossi elencati sopra.
2. Sì, domande EN e IT, riuso del suggerimento tradotto.
3. Sì, provato «Unto» nella linguetta Talenti anche dopo la conferma per ID.
4. Sì, slug e ID, incluse copie con forme diverse.
5. Sì, livelli 4, 6, 8, 10, 12, 14 e 20 in entrambe le direzioni.
6. Non applicabile, nessuna voce situazionale aggiunta.
7. Non applicabile, inventario invariato.
8. Parziale, piano condiviso e DOM desktop. Nessuna misura in browser.
9. Sì, verificata una sola riga per risposta e due trucchetti distinti.
10. Sì, confronto con diff, dati e prove.
11. Sì per le fonti presenti, limite di Ghost Hunter in tabella.
12. Sì, due Greater, Sapienza preesistente, doppione tra slug e ID.
13. Sì, tabella dei talenti corretti e censimento separato.
14. Sì, file vicini e ricerca dei riferimenti a nomi, slug e ID nell'area autorizzata.
15. Sì, lettori elencati sopra, compreso il lancio sulla scheda.
16. Sì, copie, scelte distinte, salvataggio e uso speso dopo riapertura.

### Da ricontrollare nel browser

A 1440 e 375 px, con `scripts/qa/fixtures/Q19b-investigatore-L9.json`, salire al 12° e nel piano (Creazione e livelli su telefono) sostituire Prontezza del Detective al 4° con Lancio Esoterico di Incantesimi. Lasciare vuoto il 1° grado e scegliere Lancio di Incantesimi Esoterico Superiore al 12°. Accanto al 4° grado si devono leggere «Lancio Esoterico di Incantesimi» e «Fai prima la scelta nel talento o nella capacità.». Scegliere Guarire al 4° livello. L'avviso sparisce e al 12° si possono scegliere Collera Divina e Respiro di Vita nei gradi 4 e 5. Verificare che in Incantesimi → Incantesimi innati entrambi mostrino «Divino» e 1/1.

### Non verificato e decisioni richieste

Nessun browser, suite completa, build, CI remota, banco o altro audit. Nessun CSS modificato. Nessuna decisione richiesta sui punti del brief. I seguiti del censimento, in particolare Axuma's Awakening e i menu «o inferiore», restano fuori dalle correzioni di questo giro.

Candidato strumento · confrontare le progressioni delle description con le caselle effettive del piano anche quando manca il primo ChoiceSet. Verificare insieme le opzioni dipendenti prima di usare la prima risposta nella matrice.

## Correttivo

### Esito

B947–B949 corretti su `claude/codex-s4inc`, base `54c3e0d01`. Nessun commit, push o PR.

### Test visti rossi prima del fix

Sei rossi in `CharacterSheetPage.innatiTalenti.dom.test.tsx` su `54c3e0d01`. «Riaprire Paura» dava 104 incantesimi su 124. Nei due casi «anche il grado» mancava l'alternativa divina al 2° e 3° grado. «I due menu» offriva ancora Frastornare e «doppione storico» lo mostrava senza avviso. «Le rune future» mostrava Invisibilità al 5°.

Giro di critica · «Un Greater compatibile con entrambe le tradizioni» era rosso dopo la prima modifica. Guarire impediva di passare a Soothe perché anche per valutare l'alternativa il piano richiedeva che il vecchio incantesimo di base fosse occulto. Ora l'alternativa stessa può soddisfare il requisito di Greater. Verificati anche i vincoli di un'altra copia, di Divine Wrath e della tradizione salvata.

`fixQaN265F.test.ts` ha rilevato che ripetere la correzione di Captivator ricreava le regole. Ripristinata l'idempotenza. Nella prova «la scelta salvata resta» la seconda casella ha già Daze. La vecchia attesa lo rivoleva anche nel primo menu. Aggiornata solo questa attesa in base a B948, verificando che Figment resti disponibile e Daze sia escluso.

### File e comportamento

B947 · In `featSpellChoices` e `featPlanChoices` la casella può cambiare tradizione se le altre risposte valide restano compatibili. Il ricalcolo usa ancora la combinazione vincente. Divine Mysteries pp. 288–289, «Choose a 1st-rank occult or divine spell», «a 2nd-rank spell of the same tradition you chose» e per Greater «choose a tradition from which you can cast innate spells due to the Esoteric Spellcasting feat».

B948 · Impossible Magic p. 92, «Choose two cantrips from the occult list. Each cantrip must have the illusion trait, mental trait, or both.» In `errataSystem` le domande si escludono tramite `distinctFromFlags`, come in Ghost Hunter. `featChoiceMigration` conserva la coppia di Captivator. `featPlanChoices` lascia valido il primo e segnala il secondo con il nome salvato. Anche con slug e ID, un solo innato fino alla correzione.

B949 · World Guide p. 119, Spell Runes, «At 6th level, you gain a spell rune corresponding to a 2nd-rank arcane spell» e poi «at 8th level» per il 3° grado. `featChoiceDisplay` applica alle risposte di incantesimo la soglia del talento e quella della casella. Le rune restano nel piano durante la discesa e tornano nella linguetta al livello giusto.

Altri lettori controllati: `featChoiceOptions`, `setFeatPlanChoice`, `repeatableChoiceCopies`, `levelSections`, `PlanChoiceModal`, `FeatsPanel`, `featSkillEffects`, `recalcSpells.innateRowsAtLevel` e `getInnateSpellList`.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` per le prove sulla scheda e i test vicini. Dopo i due rossi di FL-1, ripetuti tutti i 60 file. In 172 s, 4.954 prove verdi comprese le 31 di scheda, 32 escluse da `qaFixtures.test.ts`.
- Stessi parametri con `--config vitest.audit.config.ts src/audit/archetype-testmatrix.audit.test.ts` da sola. Ripristinati i quattro confini di parola in TEXT_SKILL. 14 prove verdi in 142 s, 237 Dedizioni e 2.211 talenti, zero rilievi. Nessuna eccezione aggiunta. JSON e Markdown prodotti in TEMP, percorso Markdown ripristinato dopo la prova. Unica differenza nel rapporto generato, la riga dell'eccezione esistente per Animist Dedication, ora riconosciuta. Il file generato nel repo è invariato.
- `node node_modules/typescript/bin/tsc --project tsconfig.s4-incantesimi3.json --pretty false` verde sugli otto file TS/TSX e dipendenze, con librerie ES2022, DOM, DOM.Iterable e dichiarazioni di tipo del progetto. Configurazione temporanea rimossa.
- `node node_modules/eslint/bin/eslint.js` sugli stessi otto file, zero errori e un avviso preesistente per `bonus` in `errataSystem.ts:705`, verificato su HEAD. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR. Controlli mirati separati perché `check:delegato` usa fino a tre fork e non passa `--no-cache`. Controllati anche area, residui e assenza di nuove prove saltate o esclusive.

### Checklist

1. Sì, sette rossi di scheda descritti sopra.
2. Sì, riusati i testi EN e IT dell'avviso.
3. Sì, verificati Frastornare e i nomi delle rune in italiano.
4. Sì, prove con slug e ID.
5. Sì, rune dal 5° all'8°, ritorno al 5° e risalita.
6. Non applicabile, nessuna voce situazionale.
7. Non applicabile, inventario invariato.
8. Parziale, pannello condiviso e test DOM. Nessuna misura in browser.
9. Sì, un solo innato per il doppione, due dopo la correzione.
10. Sì, confronto con il diff e gli esiti.
11. Sì, fonti e frasi sopra.
12. Sì, provati anche Greater e cambio della base.
13. Non applicabile, nessuna estensione ad altri oggetti.
14. Sì, ricerca di nomi, slug e ID e test vicini.
15. Sì, lettori indicati sopra.
16. Sì, doppione tra slug e ID, altre copie e riapertura.

### Da ricontrollare nel browser

Nessuna modifica di layout. A 1440 e 375 px, con `scripts/qa/fixtures/Q19b-investigatore-L9.json`, nel piano (Creazione e livelli su telefono) sostituire Prontezza del Detective al 4° con Lancio Esoterico di Incantesimi. Lasciare la tradizione intatta e scegliere Paura. Riaprire la casella, scegliere Guarire e verificare in Incantesimi → Incantesimi innati la riga di Guarire con Grado 1, Divino e 1/1.

### Non verificato e decisioni richieste

Nessun browser, app pubblicata, suite completa, build, banco o CI. Nessuna decisione richiesta.

## Quarto giro

B967 · `claude/codex-s4inc`, senza commit. In `featSpellChoices.ts` ogni casella prova la sostituzione con lo stesso calcolo che assegna le tradizioni agli innati. La copia vuota partecipa solo quando si prova a riempirla. Restano valide le altre risposte attive e le tradizioni salvate. Divine Mysteries pp. 288–289, «choosing spells from the other available tradition» e «choose a tradition from which you can cast innate spells due to the Esoteric Spellcasting feat».

Altri lettori controllati: `featPlanChoices`, `featChoiceOptions`, `repeatableChoiceCopies`, `featSkillEffects`, `levelSections`, `LevelSidebar` e `PlanChoiceModal`.

### Test visti rossi prima del fix

In `CharacterSheetPage.innatiTalenti.dom.test.tsx` mancavano Illusory Disguise nella seconda copia e Divine Wrath in Greater. Dopo la correzione entrambe le selezioni sopravvivono alla riapertura con Fear. In `featSpellChoices.test.ts` il seme 967 falliva al caso 8. Il controllo confronta tutti i menu dei gradi 1–6 con gli innati dopo la scelta, provando per ogni grado un rappresentante per lista e uno comune alle due.

### Verifiche

Verde il confronto su 32 configurazioni. Nel giro di critica il seme 968 ha generato due copie con la stessa tradizione esplicita. Il test ora controlla anche a quale copia appartiene la tradizione valida, persino se manca l'incantesimo. Ripetuto su 128 configurazioni, verde.

Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` su 18 file. Il test della seconda copia ora aspetta `plan-ready-6` perché la barra ignora i clic mentre il piano si aggiorna. Al secondo giro 3.879 verdi, 32 escluse da `qaFixtures` e un rosso intermittente nella prova preesistente delle rune (Invisibilità), verde al primo giro. Rieseguito da solo il file della scheda, 33 su 33 verdi senza cambiare la prova delle rune.

`tsc --project tsconfig.s4-incantesimi4.json --pretty false` ed ESLint verdi sui tre file TS/TSX, configurazione temporanea rimossa. `git diff --check` pulito. Controlli mirati al posto di `check:delegato` (tre fork, cache e tipi completi). `test:guardie` non eseguito, nessuna PR. Nessun browser, suite completa, audit degli effetti, banco o CI.

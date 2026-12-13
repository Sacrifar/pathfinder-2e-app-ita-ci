# sf2-4c-generali: lotto 4c, gruppo generali (Bardo, Ladro, Guardiano, Ranger, talenti generali e di abilita')

## Esito
Fatto. Branch `lavoro/sf2-4c-generali` (da `lavoro/seguiti-finali-2`), commit sul branch (hash nel messaggio finale). Nessuna regola di gioco cambiata: la migrazione toglie solo effetti che non dovevano esserci (talento inattivo con Archetipo Gratuito spento, o preso a un livello sopra quello del PG).

## File e comportamento
34 letture grezze di `character.feats` migrate in 26 file, 1 lasciata sul grezzo con marcatore (`rogueEldritchTrickster.ts`). Import relativo da `./featSlotUsage` in ogni file (nessun `@/` per i valori).

**getEffectiveFeats (25 siti, rilevatori/effetti senza controllo di livello proprio)**
- `assuredKnowledge.ts` (hasAssuredKnowledge), `bardicLore.ts` (hasBardicLoreFeat), `bardSkills.ts` (hasEclecticSkill), `captivatorFeats.ts` (hasCaptivatingIntensity), `enigmasKnowledge.ts` (2: hasEnigmasKnowledge, prerequisito Assured Knowledge), `esotericPolymath.ts`, `lingeringComposition.ts`, `studiousCapacity.ts`, `trueHypercognition.ts`, `ultimatePolymath.ts`, `versatilePerformance.ts`, `versatileSignature.ts`.
- `multifariousMuse.ts` (3: hasMultifariousMuse, getAdditionalMuses, getMultifariousMuseGrantedFeats).
- `eldritchArcherFeats.ts` (hasEnchantingShot), `guardianTaunt.ts` (4: Bodyguard, Group Taunt, Shield Salvation, Unyielding Force), `rangerHuntPrey.ts` (hasAnyFeat: Double Prey / Triple Threat), `rogueDebilitations.ts` (hasFeat), `rogueRacket.ts` (hasArchetypeSneakAttack), `rogueSneakAttack.ts` (Magical Trickster).

**getActiveFeats (9 siti: hanno gia' un controllo di livello sulla voce, mantenuto; oppure contatore del builder)**
- `bardComposition.ts` (hasDiscordantVoice), `bardFeatEffects.ts` (hasActiveFeat), `commanderTactics.ts` (countFeat: livello dato dal piano), `craftingSlots.ts` (2: timesTaken, Ubiquitous Gadgets), `eldritchShotStrike.ts` (hasEldritchShot), `facelessTrickster.ts`, `vishkanyaVenom.ts` (for..of): il controllo di livello proprio e' rimasto.
- `multifariousMuse.ts` `getMultifariousMuseCount`: contatore del limite di 3 prese (builder): conta le voci attive anche sopra il livello (una presa pianificata consuma comunque una delle tre), non le inattive.
- Tipi allargati con `& Partial<Pick<Character, 'variantRules'>>` in `hasDiscordantVoice`, `hasFacelessTrickster`, `getFacelessTricksterSpells`, `isFacelessTricksterSpell`, `getEnvenomDebilitations`, `getEnvenomDebilitationsHtml` (nessun chiamante cambiato).

**Grezzo con marcatore (1):** `rogueEldritchTrickster.ts` `ensureEldritchTricksterDedication`: `// feats-grezzo:` perche' `ensureGrantedFeats` rigenera la voce concessa sulla lista completa (confronto `next === feats`, copie inattive comprese).

Detector condivisi col ricalcolo: `hasBardicLoreFeat` e' chiamato anche da `recalcAbilitiesSkills.ts` (Bardic Lore inizializzato al ricalcolo): ora con il talento sopra il livello non crea piu' la competenza Bardic Lore (coerente con l'invariante: effetto solo a livello pari o sopra).

**PENDING:** tolte da `PENDING_BY_BATCH['4c']` le 27 righe del gruppo (nessun file ha piu' letture grezze non marcate). Nessun altro cambio nel test.

**Test:** nuovo `src/utils/generalActiveFeats.test.ts` (51 test), un talento reale per file toccato: (a) slot `archetype` con Archetipo Gratuito spento falso/assente, `freeArchetype:true` vero; (b) voce sopra il livello nessun effetto e a livello pari effetto, la voce resta in `feats` (solo dove uso `getEffectiveFeats`; per i file con controllo di livello proprio il caso a livello e' verificato con la voce sopra il livello del file). Mutazione verificata con due file temporanei (poi cancellati) che sostituiscono `featSlotUsage`: tutti i lettori sul grezzo -> 50 test su 51 rossi (resta verde solo Eldritch Trickster, grezzo voluto); `getEffectiveFeats` = solo attivi -> rossi tutti i casi (b) dei lettori effettivi, verdi quelli con controllo di livello proprio.

**Fixture riallineata (senza toccare le asserzioni):** `eldritchShotStrike.test.ts`, test «does not duplicate Enchanting Shot»: la fixture metteva Enchanting Shot (livello 8) su un PG di livello 6; ora `pick(archer(8), ...)` (commento in riga). Asserzioni identiche.

## Correttivo (rilievi del revisore, 2 BASSE)
- **Bardic Lore e ricalcolo:** nuovo `describe` in `generalActiveFeats.test.ts` che passa da `recalculateCharacter`: Bardo L1 con Bardic Lore di livello 2 -> nessuna competenza Bardic Lore (la voce resta in `feats`); a L2 la competenza compare (addestrato); tornando a L1 sparisce dal ricalcolo da zero e la voce resta; in slot archetype con Archetipo Gratuito spento nessuna competenza, acceso compare. L'effetto collaterale dichiarato e' ora provato, la voce resta tra le «Da ricontrollare nel browser».
- **Eldritch Trickster, lettura grezza:** nuovo test con una copia propria INATTIVA della Dedizione (slot `archetype`, Archetipo Gratuito spento): dopo `ensureEldritchTricksterDedication` la copia resta in `feats`, la voce concessa viene creata (una sola) e un secondo passaggio restituisce lo stesso oggetto (idempotenza). Con Archetipo Gratuito acceso la copia di livello 1 e' attiva e rende ridondante la concessione. Una lettura filtrata (`getActiveFeats`) perderebbe la copia inattiva dall'elenco: il test lo vede (mutazione verificata a mano, poi ripristinata). Nessun cambio al codice di produzione.
- `rawFeatsReads.audit.test.ts`: nessuna riga da cambiare per il correttivo.

## Comandi eseguiti
- `npm install` + `npm run generate:pf2e-data`: ok.
- `npx vitest run src/utils/rawFeatsReads.audit.test.ts src/utils/importCycles.test.ts`: 15/15 verdi (nessun nuovo ciclo).
- `npx vitest run src/utils/generalActiveFeats.test.ts`: 51/51 verdi. Mutazioni (due file temporanei, cancellati): rosso come atteso.
- Test dei file toccati e dei test che li importano (grep, 46 file: bard*, captivator, commander*, craftingSlots, eldritch*, facelessTrickster, guardian*, ranger*, rogue*, vishkanyaVenom, prereqValidator, situationalToggle*, sf2AttiviEffetti, ecc.): 921 verdi, 1 rosso corretto sopra (fixture); rilancio dei 3 file Eldritch: 24/24 verdi.
- `npx tsc -b`: 0 errori. `npx eslint <27 file di produzione + 3 test>`: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: vedi messaggio finale.

## Non verificato
- Suite completa (non richiesta). Nessun browser.
- Letture in file fuori dal gruppo che chiamano questi rilevatori (SpellsPanel, SkillActionsModal, petStats, prereqValidator, sheetStats, recalcAbilitiesSkills) non toccate: ereditano il nuovo comportamento.
- Regole di gioco non cambiate: nessun manuale consultato.

## Da ricontrollare nel browser
- Scheda Bardo L4 con Esoteric Polymath / Versatile Signature / Lingering Composition preso a L6 nel piano: nel pannello Incantesimi e nei tiri non compare l'effetto finche' il PG non e' a L6; risalendo a L6 compare.
- Scheda Bardo con Eclectic Skill o Bardic Lore in slot Archetipo con Archetipo Gratuito spento: nessuna competenza Bardic Lore, nessun trucco Eclectic Skill; accendendo Archetipo Gratuito tornano.
- Guardiano L19 con Unyielding Force a L20: resistenza dell'armatura senza il bonus fino a L20.
- Ranger L7 con Double Prey a L8: massimo prede 1 (a L8: 2).
- Ladro (Precise Debilitations a L10 su PG L9): la debilitazione +2d6 non compare tra quelle selezionabili.
- Ladro con Magical Trickster a L4 su PG L3 nel piano: nessun tick "Attacco furtivo (incantesimo)" sul danno degli incantesimi.
- Pannello Risorse Bardo con Studious Capacity a L16 su PG L15: nessuna risorsa giornaliera.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: il metodo della mutazione con `vi.mock('./featSlotUsage', ...)` (lettori tutti sul grezzo / effettivo = attivo) in un file temporaneo che importa il test dinamicamente dimostra in un colpo solo che ogni test `activeFeats` e' sensibile al lettore; potrebbe diventare uno script `npm run mutate:feats <test>` (oggi a mano, per file).
- Candidato strumento: `getMultifariousMuseCount` (contatore del builder) e simili restano su `getActiveFeats`; un controllo che elenchi i `getActiveFeats(...)` senza controllo di livello a valle in funzioni `has…` darebbe la lista dei rilevatori che potrebbero ancora attivarsi in anticipo.

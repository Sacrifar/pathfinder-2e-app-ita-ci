# Revisione #704: limiti degli innati (claude/fix-innati-limiti, punta a6c7ac01e)

Base: merge-base cad54a4fd. Revisione in sola lettura (diff, description JSON, manuali). Nessun test lanciato.

## Esito: 0 alte, 0 medie, 1 bassa

Non si approva finché non è risolto B1.

## Rilievi

### B1 (bassa): manca Teleport tra gli incantesimi del peccato Accidia
- **Dove:** `src/data/innateSpellPools.ts`, `INNATE_SINS.sloth.ranks[5]` contiene solo `'collective-transposition'`.
- **Fonte:** Lost Omens Rival Academies, riga 7837 del txt. Gli incantesimi di Accidia al 6° rango sono «collective transposition, teleport».
- **Effetto:** un Avenging Runelord con Accidia, o Expanded Runelord Magic, non può scegliere Teleport, che la regola ammette («any spell of 6th rank or lower from the sin spells»).
- **Il dato esiste:** `spells/rank-6/teleport.json`.
- **Gli altri peccati sono identici al manuale, ranghi 1-7:** Invidia, Gola, Avidità e Ira.
- **Correzione:** `'collective-transposition teleport'`. Se un test fissa l'elenco di Accidia, va aggiornato con la stessa giustificazione.

## Conflitto di unione con la #702 (da sapere prima di unire)
- `git merge-tree` con la base è pulito.
- Con la #702 c'è un conflitto in `src/utils/battleFormTab.ts`, in `getBattleFormChoices`: la #702 aggiunge il filtro `grantOptions`/`allowed` delle forme da talento, la #704 aggiunge `innateForms`.
- Chi unisce per secondo deve tenere entrambi i filtri.

## Punti del brief, uno per uno
1. **Due fonti, due righe:** giusto.
   - `innateRowKey` = `itemGrantKey ?? (sourceKey ?? source)|spellId`.
   - `keepInnateUses` riporta gli usi prima per fonte, poi per `spellId` dalle schede vecchie senza `sourceKey`.
   - Righe del registro e del ChoiceSet: le righe di `processInnateSpellsFromFeats` hanno ora `sourceKey` = `rawId` del talento (`featSkillEffects.ts:465`) e si saltano se il talento è nel registro. Arcane Tattoos e Dragon Spit non si raddoppiano.
2. **Forme ammesse:** coincidono con le description.
   - Form of the Sea: acqua. Stone Form: terra. Storm Form: aria.
   - Beloved Mother: serpente. Phoenix's Flight: fenice. Shape of the Cloud Dragon: nuvole. Shape of the Dragon: il drago del discepolo.
   - `allowsForm` filtra varianti e scelte.
3. **Skeletal Transformation 3°-5°:** description «3rd, 4th, or 5th» al lancio, quindi `castRanks: [3,4,5]`.
   - **I ranghi della #701 non si rompono.** `innateOnlyRows` usa `heightens ? [max] : entry.castRanks ?? [entry.heightenedRank ?? spell.rank]`: senza `castRanks` è esattamente la logica di `innateOnlyRanks` della #701 (trucchetti e focalizzazione a `max`, altrimenti `heightenedRank` o il rango dell'incantesimo).
4. **«Scegli a ogni lancio»:** `either` dà una riga per incantesimo e un uso in comune (`usesGroup`, `spendInnateUse` spende tutto il gruppo).
   - Description controllate: Colugo's Traversal, Empathic Calm, The Moon Weaver's Art, Ancestral Healer, Light-Bending Jewel, Seat of Power, Reprisal of the Fallen, Apprentice Sea Witch e Hurricane Swing dicono tutte «either/your choice … once per day».
   - Dream Magic, Font of Life or Death, Spiritual Echo e Kitsune Spell Expertise restano `pick`, cioè una scelta fissa: corretto, sono scelte di preparazione o fisse.
5. **Celestial Rebirth:** Raise Dead a volontà con `castCost: 'mythicPoint'`, che toglie 1 dal contatore dei Punti Eroe e blocca a 0.
   - War of Immortals, righe 3410 e 3543: «Mythic Points take the place of Hero Points». Corretto.
6. **Dracomancer:** `dragonPool` dà gli incantesimi e la tradizione del drago del benefattore. Elite Dracomancer segue la risposta del Dracomancer (`fromFeat`). Senza risposta valgono le scelte di prima. Corretto rispetto alla description.
7. **Altri talenti:**
   - Avenging Runelord: peccato con `sinPool` fino al 6°, Expanded fino al 7°, più Contingency e Spell Riposte come da description. Vedi B1.
   - Mortal Herald: Harm con la guarigione dal vuoto, da `generalStats.negativeHealing`, calcolato al passo 214 prima degli innati al 240. Rango a metà livello per difetto. Corretto.
   - Arcane Sense: 1°, 3° da maestro e 4° da leggendario in Arcano. Le abilità sono ricalcolate al passo 194, prima degli innati. Corretto.
   - Hurricane Swing: condizione «dopo un colpo critico con un'arma tagliente», chiave presente in en.ts e it.ts.
8. **Dragon Prince:** il tipo di danno è l'energia del trucchetto di Dragon Spit (acido, elettricità, fuoco, freddo; Produce Flame vale fuoco).
   - Il cono di 9 m è l'unica area di Dragon Breath (Player Core 2, area `cone 30`), quindi tenere solo il cono è giusto.
9. **«Ogni 10 minuti»:** Primal Proportions, Azarketi Purification e Strident Command hanno il testo «once per 10 minutes / once every 10 minutes».
   - `once-per-10-minutes` dà 1 uso, `period: '10min'` e «1/10 min» sulla scheda e nella stampa (`periodOf`).
   - Prima erano 24 usi al giorno con «1/ora»: la correzione è giusta.
10. **GUARDIE_AUDIT:** aggiunto `src/audit/ruleFields.audit.test.ts`, che esiste con `ruleFields.known.ts`.
11. **Stampa:** gli innati settimanali e orari portano il periodo (`printSpells.ts:304` → `periodOf`). Nella nota compaiono fonte, uso in comune e ranghi al lancio.
12. **Riposo lungo:** `restInnateUses` lascia gli usi delle righe con `period === 'week'` se la spunta «È passata una settimana» manca.
    - Anche gli oggetti ufficiali settimanali restano (`resetItemGrantedSpellsOnRest(…, weekPassed)`).
    - La spunta compare se ci sono usi settimanali spesi di attivazioni personalizzate, innati o oggetti.

## Fuori lista
Nessuno oltre a quelli già nel report di V.

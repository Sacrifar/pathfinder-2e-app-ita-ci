# Revisione #706: oggetti con incantesimi, lotto 3 «altri» (claude/fix-oggetti-altri, punta c36f26c86)

## Ricontrollo: B1 e unione con la base d0b4d1654, che contiene la #703 (punta 9189c187d)

Commit esaminati: eaf3aa1fa (B1) e il merge 9189c187d. Revisione in sola lettura con `--remerge-diff`, nessun test lanciato.

### Esito: 0 alte, 0 medie, 0 basse. Approvabile.

- **B1, risolto.** La Ruota Solare è a `atWill(S.shield, 3)`, con la voce in `checkedByHand` che cita il testo, più un test.
- **`DesktopCharacterLayout.tsx`:** la scheda chiama `activateEffectFromItem`, che ora passa da `activateLibraryEffect` invece che da `activateEffect`. `setActiveEffectRounds` della #703 è tenuto. È l'unico punto dove si accende un effetto dalla libreria, ed è lo stesso per desktop e telefono.
  - **Le composizioni hanno ancora il contatore:** passano da `activateLibraryEffect` con `row` undefined, perché non sono in `ITEM_EFFECTS`. Il test nuovo lo prova sull'Inno Coraggioso (`[1]`).
  - **Gli effetti da oggetto non prendono un contatore che non devono avere.** `activateLibraryEffect` mette il contatore solo se `compositionEffectRounds` trova una fonte di tipo incantesimo con tratto composizione e una durata «N rounds». L'effetto del Mantello del Pipistrello ha durata 10 minuti e fonte un oggetto, quindi passa da `activateEffect` come prima. Prima si spende l'uso del mantello, poi si accende l'effetto: l'ordine di prima.
- **`qaFixtures.ts`:** contiene sia `QA_SPECS_OGGETTI_ALTRI` sia `QA_SPECS_SCUDI`, ognuna una volta sola.

---

## Ricontrollo: unione con la base e regola unica dei trucchetti (eb6f36cf1)

Commit esaminati, dalla punta c36f26c86: 9024da176, 11bba6d66, il merge 5eadee080 (con la base 1973dde7c, che contiene la #705) ed eb6f36cf1. Revisione in sola lettura (`--remerge-diff`, description, manuali), nessun test lanciato.

### Esito: 0 alte, 0 medie, 1 bassa (B1, Ruota Solare). Approvabile dopo B1.

### Conflitti: risolti come chiesto
- **`define.ts`:** `halfLevelSpellIds` è calcolato su `first`; `summonElement` e `halfLevel` sono tenuti tutti e due.
- **`itemGrantedSpellList.ts`:** `half = (rankFromHalfLevel || halfLevelSpellIds.includes(spellId)) ? max(rank ?? 1, floor(level/2))`, con il `rank` della riga. Il blocco duplicato della #705 è tolto; la deduplica `e.rank === (half ?? rank)` è rimasta.
- **Census test:** la riga ora è quella della #705, con `CATEGORY_SPELL_ITEMS[item.id]`, al posto del `byCategory` di 9024da176. Fa la stessa cosa.

### Trucchetti al rango scritto: verificati sulle description
- **Mantelli dell'Illuminazione:** il rango della funzione passa a Luce, quindi 1/4/7.
- **Luce Avvolgente:** «1st-rank Light», «4th-rank Light».
- **Scaltrezza del Mercante:** «1st-rank Detect Magic».
- **Trovastrada:** «1st-rank Light».
- **Cotta Messaggera:** «You cast Message as a 3rd-rank spell».
- **Pietra Eonica prisma rosa:** Scudo di rango 1.
- `invested.test.ts` prova a livello 20 che le righe restano al loro rango.

### La guardia non ha perso copertura: è più severa
- **Una regola sola:** un trucchetto deve stare al rango letto, oppure a 0 se il testo non ne scrive uno.
- **`checkedByHand`:** non copre più un rango che il lettore sa leggere; quell'errore va dritto nei problemi. La voce copre solo ciò che il lettore non legge (per esempio la Luce in «Vitality Lash or Light»). Un test lo prova.
- **Le 7 voci tolte da `checkedByHand`** ora le controlla il lettore, grazie alla forma «as a/an Nth-rank»:
  - Palette of Masterstrokes: Creation 5, Dizzying Colors 4;
  - Sack of Hydra's Teeth: Rouse Skeletons 5;
  - Razmiri Gold e Porcelain: Sunburst 8;
  - Shadow Shroud: Darkness 4;
  - Telekinetic Converters: Telekinetic Maneuver 5.
  - Ho controllato i testi: i ranghi letti sono quelli registrati.
- **Le 2 voci tolte da `noRankInText`:**
  - Wayfinder of Rescue: «heal as a 1st-rank spell»;
  - Razmiri Porcelain: Manifestation, rango ora letto.
  - La lista resta chiusa nei due sensi, quindi una voce rimasta per sbaglio farebbe fallire il test.
- **Il nuovo `as`** nell'espressione regolare scatta solo subito dopo il nome dell'incantesimo. Un rango letto male lo fermerebbe comunque il confronto con il registro.

### Istantanea del danno: solo aggiunte
- 0 righe tolte, 45 aggiunte, tutte nella chiave nuova `fixture:FT9-druido-true-shapeshifter-L20.json`, cioè il pugno 1d4+7.
- È la fixture della base (#700 True Shapeshifter) che mancava nell'istantanea. Nessuna voce esistente cambia.

### B1 (bassa): Ruota Solare (Sun Wheel, in `invested.ts`, oggetto della #705)
- **Cosa dice il testo:** «casts a Shield spell … you prevent 10 damage instead of 5».
- **Cosa dice Scudo nei dati Remaster:** «The shield has Hardness 5», e «Heightened (+2) The shield's Hardness increases by 5». Quindi Durezza 5 ai ranghi 1-2, 10 ai ranghi 3-4, 15 ai ranghi 5-6.
- **Cosa dice la regola:** nessun rango è scritto, quindi l'oggetto lancia Scudo al minimo (GM Core, «If no rank is listed…»), cioè Durezza 5. Poi l'oggetto stesso cambia il numero, e lo fissa a 10 per tutti. È una modifica del testo dell'oggetto, non del livello di chi lo porta.
- **Le altre scelte sono sbagliate:**
  - **rango 1 (proposta di T):** a schermo Durezza 5, contro il testo. Il coordinatore ha ragione.
  - **rango 0 (oggi):** Scudo sale col livello del personaggio. Fa 5 fino al 4° livello, 10 al 5°-8°, 15 o più dal 9°. Giusto solo per metà dei livelli.
- **Consiglio:** rango 3, cioè il rango in cui Scudo fa esattamente Durezza 10, fermo come gli altri trucchetti a rango scritto.
  - Va aggiunta una voce in `checkedByHand`: «Sun Wheel → Shield»: «"prevent 10 damage instead of 5": Hardness 10 is Shield at 3rd rank; no rank written». Con la regola nuova, un rango non letto è proprio ciò che `checkedByHand` copre.
  - La nota IT/EN dice già «previene 10 danni invece di 5».
  - Il «(3)» accanto al nome è un effetto voluto: segnala che la Durezza è quella del 3° rango.
- **Alternativa:** lasciare il rango normale e scrivere la Durezza solo nella nota. È peggio, perché finestra e riga mostrerebbero un numero diverso dalla nota.

---

Base: `lavoro/migliorie-6` = merge-base cad54a4fd. Revisione in sola lettura (diff, description JSON, `merge-tree` con #705 e #704). Nessun test lanciato.

## Esito: 0 alte, 0 medie, 0 basse sulla PR. Approvabile.

Prima del deploy va però sistemato lo **scontro di regole con la #705**, descritto qui sotto (S1): i trucchetti col rango stampato.

## Scontri con la #705 oltre il testo

### S1. Trucchetti con un rango scritto: due regole diverse (da allineare dopo l'unione)
- **#705 (S, decisione 2):** il trucchetto resta a rango 0 e quindi sale col livello del personaggio; il rango stampato finisce nella nota.
  - Riguarda la Luce di rango 4 e 7 dei Mantelli dell'Illuminazione, Luce Avvolgente, la Luce di rango 1 del Trovastrada e l'Individuazione del Magico della Scaltrezza del Mercante.
- **#706 (T, decisione 3):** il trucchetto resta al rango scritto (es. Frustata di Vitalità di rango 3 della Luce dell'Alba). Riga, finestra dei dadi e stampa usano quel rango (`getFixedRankSpell`, `getSpellDamageRank`).
  - La guardia ora accetta tutte e due: `cast.rank !== 0 && cast.rank !== read.rank`.
- **Ha ragione la #706.** L'oggetto lancia l'incantesimo al rango che il testo scrive. È lo stesso principio della GM Core («If no rank is listed … at its lowest rank»): il rango dell'oggetto vale per l'oggetto, non per il livello del personaggio.
  - Con la regola della #705, il Mantello dell'Illuminazione (Superiore) dà Luce di rango 4 a un personaggio di 8° livello invece di 7.
  - Un PG di livello basso col Trovastrada invece è sopra il rango 1.
- **Correzione proposta:** quando T unisce la base (con la #705 dentro), metta a quel rango le voci degli investiti col rango scritto. Sono quelle che il report di S elenca in «Non verificato», più la Pietra Eonica (prisma rosa polvere) che T segnala in `spellGrantingItemsFixed.ts`.
  - Così la guardia può tornare a una sola regola: trucchetto col rango scritto = quel rango, trucchetto senza = 0.
  - Toglie anche la tolleranza «0 oppure il rango letto», che lascerebbe passare le voci sbagliate.
- Prima del deploy serve una correzione (in quell'unione o in una PR a parte). Se non viene fatta, al giro di deploy questo conta come rilievo basso.

### S2. Conflitti di testo, con il significato da tenere
- **`src/data/itemSpells/define.ts` (`buildCastItem`):**
  - la #705 aggiunge `halfLevel` e calcola `halfLevelSpellIds` su `d.casts`;
  - la #706 divide le cast in `first` (prima volta dell'incantesimo) e `again` (`moreRows`);
  - nell'unione, `halfLevelSpellIds` va calcolato su `first`. Oggi nessun oggetto ha insieme `halfLevel` e un incantesimo ripetuto.
- **`src/utils/itemGrantedSpellList.ts`:**
  - la #705 ha `half = (rankFromHalfLevel || halfLevelSpellIds.includes(spellId)) ? max(spellRanks[spellId] ?? spellRank, floor(level/2))`;
  - la #706 sposta `half` nel ciclo, con il `rank` proprio di ogni riga (anche `moreRows`);
  - nell'unione: `half = (choice.rankFromHalfLevel || choice.halfLevelSpellIds?.includes(spellId)) ? Math.max(rank ?? 1, Math.floor(level / 2)) : undefined`, cioè il `rank` della riga, non `spellRanks[spellId]`. Così una riga ripetuta non prende il rango della prima.
  - La deduplica di T (`e.rank === (half ?? rank)`) resta com'è.
- **`itemSpells.census.test.ts`:** la riga è identica nelle due PR, nessun conflitto. Il giudizio è quello della revisione-705: è giusta.
- **`activationText.ts`:** T cambia il significato di `checkedByHand`. Una voce ora vale per tutte le righe di quell'oggetto e incantesimo, e «togli la voce» scatta solo se nessuna riga è diversa.
  - Per gli investiti ogni chiave ha una riga sola, quindi l'effetto è lo stesso di prima.

### S3. Con la #704 (non ancora unita): niente oggi, un limite da sapere
- Nella #704, `weeklyUseKeys` / `countSpentWeeklyItemUses` / `resetItemGrantedSpellsOnRest` leggono solo `spellId` + `extraSpellIds` della definizione dell'oggetto stesso.
- Le `moreRows` e gli usi delle rune salvati sull'ospite (`rune:<id>:<spell>`) non li vedono. Un uso settimanale lì tornerebbe col riposo anche senza la spunta della settimana.
- Oggi in `held.ts` non c'è nessuna voce settimanale (solo `daily`, `hour`, `unlimited`, `recharge`), quindi non c'è un difetto. Va solo ricordato se ne arriva una.
- `merge-tree` con la #704: pulito. `'recharge'` è in `isShortFrequency` e nella stampa; il `periodOf` della #704 non lo tocca.

## Le 17 esclusioni (tutte lette sulla description): giuste
- **Amazing Pop-up Book, Architect's Pattern Book, Book of Endless Walls, Calligraphic Illumination, Draxie's Recipe Book, Linguist's Dictionary e (Greater):** attivazioni che modificano un incantesimo preparato dal grimorio («If your next action is to cast… prepared from this grimoire»). L'oggetto non lancia nulla.
- **Floorbell:** Illusory Object è solo un esempio di come nascondere la piastrella.
- **Genius Diadem:** «Only the diadem can use the following activation» (Never Mind).
- **Sweet Hag's Eye:** è la strega che lancia Message attraverso l'occhio.
- **Cube of Force:** pareti proprie, solo «the AC, Hit Points, and Hardness of a Wall of Force».
- **Golden Goose:** Petrify è la fine maledetta della dodicesima attivazione.
- **Golden Rod Memento:** maledizione passiva («as Status»).
- **Presentable:** sempre attiva, senza attivazione.
- **Tablet of Chained Souls:** il Geas colpisce chi legge.
- **Unexceptional:** Disguise Magic passivo sull'oggetto.
- **Violin of the Waves:** «as Control Weather», che nei dati è un rituale (`spells/rituals/control-weather.json`). Le righe da lanciare non comprendono rituali, come la Trappola Runica in `notRows` della #705.

## Campione (rango, frequenza, usi, note): corretto
- **Fan of Soothing Winds:** Guarigione di rango 4, 3 e 2, «once per day per bead», due perle per rango, quindi `uses: 2` per riga. CD 28 per i non morti, cono di 9 m.
- **Dawnlight (Greater):** «casts 3rd-rank Vitality Lash or Light», «once per day for each spell»: due righe con usi propri, +13. `needsSpellcasting` giusto per «Cast a Spell».
- **Jabali's Dice:** una sola attivazione al giorno, risultato casuale. Quattro righe con uso in comune (`gamble`), CD 31 solo su Pietrificare.
- **Rod of Negation:** Dissolvi Magia di rango 6, «can't be activated again for 2d6 hours». Quindi `recharge`, con «Disponibile di nuovo».
- **Anointed Waterskin:** ogni attivazione svuota l'otre, che si riempie all'alba. Holy Cascade e Bless con uso in comune.
- **Flickering** (runa d'arma): Offuscamento una volta al giorno, dall'arma impugnata o dalle Fasce investite.
- **Invisibility** (runa d'armatura): Invisibilità di rango 2 una volta al giorno, dall'armatura indossata.
- **Cloak of the Bat:** «once per day … either … wings … or … 4th-rank Pest Form».
  - `itemEffectUse` spende l'uso del mantello quando si attiva l'effetto delle ali, e lo blocca a uso speso. Senza mantello investito l'effetto resta libero (decisione 10).
- **Bag of Cats:** «3rd-rank Summon Animal to produce a Leopard». Ora è una fonte di evocazione con il solo Leopardo, e non offre più Evoca Animale libero.
- **Beastmaster's Sigil:** «2nd-rank Summon Animal … Hunting Spider (armor), Wolf (melee weapon), or Vampire Bat Swarm (ranged weapon)», CD 19. Solo applicato, e solo l'animale del suo ospite: giusto per uno spellheart, che funziona solo applicato.
- **The Hollow Star:** Assassino Fantasmatico CD 25. Evoca Animale con aberrazioni fino al 3° livello, al rango 1 perché il testo non lo scrive (decisione 7). Il limite delle creature viene dal testo.

## Le 12 decisioni: d'accordo
1. Registrato se chi lo porta lo attiva e ne riceve l'effetto; escluso se passivo, maledizione, richiamo di regole o lanciato da altri. È lo stesso criterio della #705.
2. Rune di proprietà sull'ospite, comprese le Fasce investite per le rune d'arma (`fistStrike`).
3. Trucchetto al rango scritto: giusto. Vedi S1 per allineare la #705.
4. `recharge`: il riposo lo rende disponibile. È accettabile: dopo il riposo le 2d6 ore sono passate di sicuro.
5. Otre Consacrato con un uso in comune: giusto.
6. Privilegio da incantatore per Luci dell'Alba e Perle: tutte «Cast a Spell».
7. Stella Cava al rango 1 con il limite dal testo: giusto.
8. Sigillo solo applicato, un solo animale: giusto.
9. Elemento fissato per Frammenti Elementali e Artifex Telluria: coerente con la forma già limitata all'elemento.
10. Effetto del Mantello attivabile senza mantello: giusto, l'effetto può venire da altre fonti.
11. Testi nuovi in IT ed EN: nessun termine di gioco nuovo.
12. «su Volontà CD 27»: coerente con il glossario e con la regola «su».

## Fuori lista (di T, da assegnare)
- Pietra Eonica (prisma rosa polvere) a rango 0 invece di 1: rientra in S1.
- Due Frammenti Elementali di elementi diversi danno una sola riga di Forma Elementale.
- La pietra runica sciolta mostra la scheda «Opzioni degli incantesimi».
- Artiglio del Wyrm e Fuso: restrizioni di Evoca Drago da controllare.

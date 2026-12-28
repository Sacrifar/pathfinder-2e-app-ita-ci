# Piano della tranche 2: testi delle creature ancora in inglese

- **Branch:** `claude/piano-tranche-2`, da `origin/lavoro/migliorie-6` (32a67c434).
- **Cosa entra:** le capacità di creatura che hanno già il nome italiano ma il testo ancora inglese. È lo stesso criterio dell'elenco del QA n240 (`n240-testi-inglesi-con-nome-it.json`).
  - Sono escluse le capacità rese a regola (`actionTextFamilyIt`) e quelle che hanno già un testo nei lotti.
  - Sono escluse anche le capacità il cui nome è ancora inglese: prima va tradotto il nome, poi il testo.
- **Numeri di oggi:** **10.852 testi, 3.336.646 caratteri inglesi, 76 lotti.** Il n240 ne contava 10.865: i 13 in meno sono le capacità tradotte dopo (Vermlek Centaur, Divine Oozeshard, The Lonely Warrior).

## Come è fatto

**Fonte.** Ogni testo è collegato a **tutte** le creature che lo usano, prese dall'indice delle creature (`getCreatureIndex`, campi `source` e `pack`).

**Fasce, in ordine di priorità.**

| Fascia | Cosa contiene |
|---|---|
| 0 | Varianti PFS dei Monster Core: creature «X (PFS n-nn)». 44 testi (33 usati solo da varianti PFS), tutti nel lotto 1. |
| 1 | Bestiari base: Bestiary, Bestiary 2, Bestiary 3. Più 2 testi del Monster Core (Demontangle, nel pack di Gatewalkers). Al Monster Core 2 non manca nessun testo. |
| 2 | Manuali di regole, in quest'ordine: Book of the Dead, Howl of the Wild, Rage of Elements, War of Immortals, NPC Core, LO Monsters of Myth, LO Draconic Codex, Battlecry!, Dark Archive, Gamemastery Guide, Player Core, gli altri Lost Omens. |
| 3 | Avventure, in quest'ordine: Kingmaker, Adventure Path per numero (#145-#221), avventure singole e Gatewalkers, Abomination Vaults (compilazione), Claws of the Tyrant e Beginner Box, poi Bounty, One-Shot, Free RPG Day, Game Night, Wake the Dead e blog. |
| 4 | Pathfinder Society, per stagione e scenario. Alla fine le Quest. |

**A quale creatura va un testo.** Un testo usato da più creature va alla creatura di priorità più alta. Per esempio, un testo comune a una creatura del Bestiary e a una PFS sta nel lotto del Bestiary.

**Come si formano i lotti.**
- Le creature si mettono in ordine e si riempiono lotti di circa 45 k caratteri inglesi. Una creatura non è mai divisa fra due lotti.
- Un lotto non attraversa i confini tra bestiari base e manuali, né quello tra avventure e PFS. Per questo l21, l65 e l76 sono più corti.
- Il lotto più grande ha 44.990 caratteri; il più piccolo, l76, ne ha 31.330.

**File di uscita.**
- Cartella nuova `src/data/i18n/creatures-tranche-texts/`, un file per lotto: `l01.it.json` … `l76.it.json`.
- Formato e caricamento sono quelli dei lotti esistenti: `{_nota, lotto, names, entries:[{name, creatures, en, it}]}`, una voce per riga.
- Il glob `creatures-*-texts/*.it.json` di `creatureTextLoaders.ts` prende la cartella senza toccare il codice.
- Il plugin `creature-texts-compact.ts` la mette nei chunk `creature-tranche-N.it`, 5 file per chunk.

**Elenchi per chi traduce.** Stanno nelle note condivise, `side-session-notes/…/tranche-2/`:
- `lNN.jsonl`: una riga per voce, con `name`, `nameIt` (il nome italiano già in uso), le prime 6 creature, `creatureCount`, `source` e `en`, più `it` vuoto da compilare;
- `lotti.json`: la tabella qui sotto, con tutte le fonti.

## Riepilogo

| Fascia | Lotti | Testi | Caratteri |
|---|---|---|---|
| Varianti PFS dei MC + bestiari base | l01-l06 | 814 | 258.579 |
| Manuali di regole | l07-l21 | 2.120 | 655.234 |
| Avventure | l22-l65 | 6.359 | 1.944.067 |
| Pathfinder Society | l66-l76 | 1.559 | 478.766 |
| **Totale** | **76** | **10.852** | **3.336.646** |

## Lotti

| Lotto | Fascia | Voci | Caratteri EN | Fonti principali (voci) |
|---|---|---|---|---|
| l01 | Var. PFS MC + bestiari base | 156 | 44.642 | Bestiary (112); 44 voci delle varianti PFS (PFS 3-13, 4-11, 1-20 e altre 14) |
| l02 | Bestiari base | 150 | 43.409 | Bestiary 2 (101); Bestiary (49) |
| l03 | Bestiari base | 122 | 40.970 | Bestiary 2 (122) |
| l04 | Bestiari base | 114 | 43.771 | Bestiary 3 (81); Bestiary 2 (33) |
| l05 | Bestiari base | 134 | 44.598 | Bestiary 3 (134) |
| l06 | Bestiari base | 138 | 41.189 | Bestiary 3 (136); Monster Core (2) |
| l07 | Manuali di regole | 117 | 44.593 | Book of the Dead (117) |
| l08 | Manuali di regole | 133 | 43.903 | Howl of the Wild (90); Book of the Dead (43) |
| l09 | Manuali di regole | 141 | 44.990 | Howl of the Wild (97); Rage of Elements (44) |
| l10 | Manuali di regole | 164 | 44.825 | War of Immortals (78); NPC Core (55); Rage of Elements (31) |
| l11 | Manuali di regole | 171 | 44.556 | NPC Core (171) |
| l12 | Manuali di regole | 155 | 44.459 | NPC Core (155) |
| l13 | Manuali di regole | 170 | 44.452 | NPC Core (170) |
| l14 | Manuali di regole | 169 | 44.609 | NPC Core (169) |
| l15 | Manuali di regole | 144 | 44.427 | LO Monsters of Myth (85); NPC Core (59) |
| l16 | Manuali di regole | 145 | 44.354 | LO Draconic Codex (82); LO Monsters of Myth (63) |
| l17 | Manuali di regole | 114 | 43.759 | LO Draconic Codex (114) |
| l18 | Manuali di regole | 106 | 44.826 | LO Draconic Codex (106) |
| l19 | Manuali di regole | 135 | 43.701 | Battlecry! (135) |
| l20 | Manuali di regole | 136 | 42.317 | LO Impossible Lands (35); LO Character Guide (27); LO Highhelm (17); Dark Archive (15); +6 altre |
| l21 | Manuali di regole | 120 | 35.463 | LO Tian Xia World Guide (57); LO The Mwangi Expanse (44); LO Shining Kingdoms (18); LO The Grand Bazaar (1) |
| l22 | Avventure | 122 | 43.228 | Kingmaker (122) |
| l23 | Avventure | 146 | 44.940 | Kingmaker (146) |
| l24 | Avventure | 156 | 43.867 | Kingmaker (156) |
| l25 | Avventure | 144 | 44.944 | Kingmaker (83); #145 (46); #146 (15) |
| l26 | Avventure | 170 | 44.558 | #148 (78); #147 (63); #146 (29) |
| l27 | Avventure | 172 | 44.873 | #150 (76); #149 (49); #151 (47) |
| l28 | Avventure | 146 | 44.548 | #153 (80); #152 (60); #151 (6) |
| l29 | Avventure | 145 | 43.767 | #154 (87); #155 (47); #153 (11) |
| l30 | Avventure | 167 | 44.074 | #158 (55); #156 (52); #155 (38); #157 (22) |
| l31 | Avventure | 160 | 44.604 | #160 (58); #159 (48); #161 (30); #158 (24) |
| l32 | Avventure | 138 | 43.567 | #161 (78); #162 (60) |
| l33 | Avventure | 154 | 44.367 | #163 (64); #162 (45); #164 (45) |
| l34 | Avventure | 186 | 44.747 | #165 (86); #166 (74); #164 (26) |
| l35 | Avventure | 151 | 44.425 | #166 (76); #167 (75) |
| l36 | Avventure | 137 | 44.957 | #168 (104); #167 (33) |
| l37 | Avventure | 197 | 44.380 | #171 (71); #170 (65); #169 (38); #168 (23) |
| l38 | Avventure | 144 | 44.895 | #172 (84); #173 (45); #171 (15) |
| l39 | Avventure | 142 | 44.800 | #174 (120); #173 (22) |
| l40 | Avventure | 171 | 43.939 | #176 (67); #177 (58); #175 (36); #174 (10) |
| l41 | Avventure | 146 | 44.579 | #178 (65); #179 (58); #177 (23) |
| l42 | Avventure | 160 | 44.532 | #180 (58); #181 (52); #182 (42); #179 (8) |
| l43 | Avventure | 138 | 44.743 | #183 (63); #184 (50); #182 (25) |
| l44 | Avventure | 156 | 43.581 | #186 (78); #185 (70); #184 (8) |
| l45 | Avventure | 119 | 44.223 | #190 (61); #191 (42); #186 (16) |
| l46 | Avventure | 123 | 44.187 | #191 (64); #192 (59) |
| l47 | Avventure | 155 | 44.986 | #193 (49); #194 (47); #195 (37); #196 (15); +1 altre |
| l48 | Avventure | 118 | 44.824 | #197 (37); #198 (33); #196 (25); #199 (23) |
| l49 | Avventure | 123 | 44.557 | #200 (111); #199 (12) |
| l50 | Avventure | 137 | 43.432 | #202 (55); #201 (44); #203 (38) |
| l51 | Avventure | 144 | 44.150 | #205 (48); #203 (44); #204 (44); #206 (8) |
| l52 | Avventure | 136 | 44.779 | #206 (69); #208 (50); #207 (17) |
| l53 | Avventure | 151 | 43.408 | #209 (70); #210 (63); #208 (18) |
| l54 | Avventure | 116 | 44.117 | #211 (80); #212 (20); #210 (16) |
| l55 | Avventure | 134 | 43.941 | #212 (52); #214 (44); #213 (38) |
| l56 | Avventure | 112 | 44.706 | #215 (70); #214 (42) |
| l57 | Avventure | 151 | 44.768 | #218 (51); #217 (49); #216 (47); #215 (4) |
| l58 | Avventure | 159 | 42.585 | #220 (67); #218 (39); #219 (33); #221 (20) |
| l59 | Avventure | 120 | 43.886 | #221 (84); Gatewalkers (33); Abomination Vaults Hardcover Compilation (3) |
| l60 | Avventure | 128 | 44.973 | Gatewalkers (109); A Fistful of Flowers (10); Crown of the Kobold King (5); A Few Flowers More (4) |
| l61 | Avventure | 122 | 44.164 | Night of the Gray Death (44); Crown of the Kobold King (40); Malevolence (38) |
| l62 | Avventure | 145 | 44.976 | Prey for Death (126); Night of the Gray Death (19) |
| l63 | Avventure | 121 | 44.477 | Shadows at Sundown (39); The Fall of Plaguestone (34); Rusthenge (25); The Enmity Cycle (20); +1 altre |
| l64 | Avventure | 165 | 44.454 | Claws of the Tyrant (62); Beginner Box (39); The Slithering (33); Troubles in Otari (20); +1 altre |
| l65 | Avventure | 132 | 37.559 | Blog (54); Claws of the Tyrant (32); Blog: April Fool's Bestiary (11); One-Shot #4 (8); +7 altre |
| l66 | Pathfinder Society | 163 | 44.781 | PFS 1-24 (21); PFS 1-22 (18); PFS 1-01 (10); PFS 1-03 (9); +21 altre |
| l67 | Pathfinder Society | 152 | 44.451 | PFS 2-06 (25); PFS 2-15 (20); PFS 2-16 (17); PFS 2-04 (14); +10 altre |
| l68 | Pathfinder Society | 146 | 44.848 | PFS 2-24 (21); PFS 2-23 (17); PFS 2-22 (16); PFS 2-20 (11); +12 altre |
| l69 | Pathfinder Society | 155 | 44.979 | PFS 3-99 (42); PFS 3-14 (14); PFS 3-16 (14); PFS 3-19 (14); +10 altre |
| l70 | Pathfinder Society | 135 | 44.804 | PFS 4-15 (36); PFS 4-06 (14); PFS 4-17 (13); PFS 4-11 (12); +11 altre |
| l71 | Pathfinder Society | 127 | 44.153 | PFS 4-99 (57); PFS 5-03 (16); PFS 5-05 (15); PFS 4-17 (11); +4 altre |
| l72 | Pathfinder Society | 143 | 44.938 | PFS 5-11 (27); PFS 5-10 (15); PFS 5-14 (15); PFS 5-08 (13); +10 altre |
| l73 | Pathfinder Society | 130 | 44.968 | PFS 6-00 (30); PFS 6-06 (23); PFS 6-07 (19); PFS 6-09 (16); +5 altre |
| l74 | Pathfinder Society | 135 | 44.856 | PFS 6-10 (26); PFS 6-15 (17); PFS 6-13 (16); PFS 6-12 (14); +8 altre |
| l75 | Pathfinder Society | 165 | 44.658 | PFS 7-03 (25); PFS Quest 15 (16); PFS 7-02 (15); PFS 6-20 (13); +23 altre |
| l76 | Pathfinder Society | 108 | 31.330 | PFS Quest 17 (15); PFS Quest 23 (12); PFS Quest 22 (9); PFS Quest 24 (9); +13 altre |

## Da decidere prima di aggiungere molti file

- **Chunk del service worker.**
  - Il test `creatureChunks.test.ts` dice che oggi ci sono 13 chunk di testi delle creature e circa 20 altri chunk `.it`, contro un limite (`maxEntries`) di 48 in `vite.config.ts`.
  - Con 5 file per chunk, i 76 file della cartella nuova darebbero 16 chunk `creature-tranche-N.it`: in tutto 29 chunk di creature, quindi circa 49 contro 48.
  - I primi lotti non sono un problema (l01-l05 = 1 chunk).
  - Prima di andare oltre una ventina di file serve una modifica di codice in `creatureChunkName` o in `maxEntries`: per esempio 10 file per chunk nella cartella `tranche`, che darebbe 8 chunk. È fuori dal mio ambito: va assegnata.
- **Nomi ancora inglesi.** Le capacità con il nome ancora inglese non sono in questo piano. Vanno contate a parte se si vuole tutto in italiano.

## Come si rigenera

Gli script stanno nello scratchpad della sessione: `t2/raccolta.mjs` con `vite-node` (raccolta) e `t2/piano.mjs` con `node` (fasce e lotti).

Ogni lotto tradotto toglie i suoi testi dalla raccolta. Se si rigenera dopo aver tradotto, i lotti seguenti cambiano. Per questo si traduce dagli elenchi di questo piano, senza rigenerarli.

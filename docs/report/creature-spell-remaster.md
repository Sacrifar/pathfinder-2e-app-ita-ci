# Creature: incantesimi Legacy nella versione Remaster

Richiesta dell'utente: «Le creature che hanno spell Legacy, se esiste la versione remastered, mettigli quella».

## Esito

Fatto. Branch `claude/creature-spell-remaster-3d88f4` (base `lavoro/migliorie-6`, già unita al branch), PR in bozza https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/525. `check:delegato` verde (area, residui, tsc -b 0 errori, eslint, fixture QA, test dei file cambiati).

Secondo giro (decisioni del coordinatore), commit `b71a80a95` più il report: nomi Remaster nei testi delle capacità in EN alla resa (chiavi IT invariate), 5 valori IT corretti, generatore di `REMASTER_ALIASES` corretto per Planar Binding → Binding Circle.

## File e comportamento

- `scripts/generate-remaster-aliases.mjs` + `src/data/remasterAliases.generated.ts` (secondo giro): tabella `corrections` nel generatore, Planar Binding → Binding Circle. Il journal Foundry dice «Planar Servitor», ma il rituale delle creature (stesso id del compendio `2ykmAVKrsAWcazcC`) oggi è «Binding Circle», con lo stesso testo: «call forth an extraplanar creature … attempt to bargain with it». Planar Servitor è il vecchio Planar Ally. Rigenerata: cambia solo quella riga. Vale per le creature e per la ricerca per vecchio nome del browser degli incantesimi (`matchesRemasterAlias`); tolto l'alias a mano messo nel primo giro.
- `src/utils/monsterSpellNames.ts`: tabelle.
  - `MERGED_LEGACY_SPELLS` (nuova): Faerie Fire → Revealing Light. È la riga «Merged» del journal, che il generatore della tabella scarta perché Faerie Fire esiste ancora nei dati come Legacy.
  - `REPLACED_LEGACY_SPELLS` (nuova): le sostituzioni fuori dal journal (elenco sotto).
- `src/utils/creatureSpellLookup.ts` (nuovo):
  - `findCreatureSpell(name, { hasDc })`: prima gli alias a mano, poi le sostituzioni (vincono sul nome diretto, perché il vecchio è ancora nei dati), poi la tabella generata dal journal (`REMASTER_ALIASES.spells`), infine il nome com'è. Una sostituzione `needsDc` (il nuovo chiede un tiro salvezza, il vecchio no) vale solo se la voce di lancio ha una CD.
  - `remasterSpellcastingForDisplay(casting, { hasDc })`: copia di resa con i nomi Remaster. Le voci uguali dello stesso gruppo si fondono: nei gruppi di rango copie e usi si sommano, nei trucchetti, a volontà e costanti resta una voce sola. Non modifica l'ingresso.
  - `remasterSpellNamesInEnglishText(text)` (secondo giro): resa inglese dei testi delle capacità. I nomi vecchi dei gruppi B e C con l'iniziale maiuscola (cioè le etichette dei rimandi @UUID, già sciolte in testo) diventano il nome Remaster; la prosa minuscola («a 30-foot cone of cold») resta. Un elenco che aveva già il nome nuovo non lo ripete («Faerie Fire, Revealing Light» → «Revealing Light»).
- `src/components/desktop/GMMonsterStatBlock.tsx`: il blocco «Incantesimi» usa i due helper (il vecchio `findSpell` locale è stato spostato nell'util). In inglese mostra `known.name`, il nome Remaster; prima mostrava il nome vecchio. In italiano mostra `known.nameIt`. Pulsante e `SpellDetail` aprono l'incantesimo Remaster. Rango del gruppo, CD, attacco e ×N restano quelli della creatura.
- La conversione (`foundryCreatureToGMMonster`) NON cambia: salva il nome scritto nei dati della creatura. La sostituzione avviene alla resa, quindi vale anche per i mostri già salvati dal GM, per le copie Élite/Debole e per le evocazioni (`SummonCard` usa `GMMonsterStatBlock`).
- `docs/MAPPA-APP.md`: riga «Incantesimi delle creature in versione Remaster» nella tabella dei mostri.

Altri lettori controllati: `monster.spellcasting` lo leggono solo `GMMonsterStatBlock` e `describeSpellcasting` (monsterDisplay.ts). `gmMonsterStorage` (validazione e copia), `monsterAdjustments` (Élite/Debole) e `monsterConditionRolls` (CD e attacco) non leggono i nomi. `SummonCard`, `GMCreatureBrowser` e `GMMonstersPage` passano tutti da `GMMonsterStatBlock`.

## Tabella legacy → Remaster

**A. Rinomini (138 coppie, invariate):** `REMASTER_ALIASES.spells`, generata dal journal Foundry `remaster-changes` (pagina Spells, righe Renamed/Merged), più i 7 alias a mano già presenti (True Seeing, Wild Shape…).
- Verifica con un altro dato (scansione nello scratchpad, non nel repo). Per i 29.779 incantesimi delle creature dei bestiari e delle avventure, `_stats.compendiumSource` punta a un id del compendio. Dove l'id porta oggi a un incantesimo con un altro nome (127 nomi), la tabella dà lo stesso incantesimo in tutti i casi tranne cinque:
  - Planar Binding: errore del journal, corretto (sopra);
  - «Speak with Plants (»: era già gestito da `spellLookupKey`;
  - Perfected Form, Hammer Barrier, Glare of Obedience: lasciati com'erano (vedi «Escluse»).
- Esempi: Dimension Door → Translocate (274 occorrenze), Mage Hand → Telekinetic Hand (193), Magic Missile → Force Barrage (124), Blink → Flicker, Glitterdust → Revealing Light, Dancing Lights → Light, Veil → Illusory Disguise, Commune with Nature → Commune.

**B. Fusione ufficiale del journal, scartata dal generatore:**

| Legacy | Remaster | Fonte | Differenza di consegna |
|---|---|---|---|
| Faerie Fire (43) | Revealing Light | journal «Merged» | il nuovo ha un TS su Riflessi e abbagliato → `needsDc` |

**C. Sostituzioni senza rinomino ufficiale.** Ogni coppia è entrata solo se supera quattro controlli:
- **prova:** la stessa creatura nel Monster Core (stesso nome, o rinomina della pagina Bestiaries del journal) ha il nuovo incantesimo al posto del vecchio;
- **tipo:** stesso tipo, trucchetto o no;
- **rango:** il rango base del nuovo non supera quello del vecchio;
- **effetto:** stesso effetto di base, con le `description` dei dati confrontate.

| Legacy (occorrenze) | Remaster | Prova (Bestiary → Monster Core) | Differenza di consegna |
|---|---|---|---|
| Ray of Frost (106) | Frostbite | Winter Hag | tiro per colpire → TS base su Tempra; critico: debolezza 1 a contundente invece di −3 m → `needsDc` |
| Acid Splash (80) | Caustic Blast | Undine Hydromancer | tiro per colpire 1d6 + splash → esplosione 1,5 m, 1d8, TS base su Riflessi → `needsDc` |
| Acid Arrow (60) | Acid Grip | Water Mephit → Water Scamp | tiro per colpire 3d8 + persistente → TS su Riflessi 2d8 + persistente, −3 m alla Velocità → `needsDc` |
| Cone of Cold (48) | Howling Blizzard | Vaspercham, Winter Hag | stesso cono di 18 m e TS base su Riflessi; 12d6 → 10d6 più terreno difficile |
| Produce Flame (104) | Ignition | Efreeti → Ifrit | identico: tiro per colpire in mischia o a distanza, 2d4 fuoco, critico doppio più persistente |
| Remove Curse (19) | Cleanse Affliction | Theletos | contrastare una maledizione = Cleanse Affliction potenziato al 4° (Remove Curse è di 4° rango) |
| Remove Disease (15) | Cleanse Affliction | Vulpinal, Zuishin | contrastare una malattia = potenziato al 3° (Remove Disease è di 3° rango) |

- **Regola `needsDc`.** In 6 voci di lancio (12 occorrenze) c'è Ray of Frost, Acid Splash, Acid Arrow o Faerie Fire senza CD: Bottlespeaker (due versioni), Grimmnir, Izni, Elsir Syniras, Melvok. Lì resta il vecchio incantesimo, perché il GM avrebbe un incantesimo a TS senza numero. Sono tutti pregenerati `paizo-pregens` (tipo `character`), quindi non nell'archivio creature (l'indice prende solo `npc`): oggi la regola non scatta su nessuna creatura dell'archivio, ma protegge i mostri scritti a mano o importati (c'è un test).
- **Fusioni.** In 16 creature due vecchi incantesimi diventano lo stesso nello stesso gruppo, e alla resa compaiono una volta sola. Esempi: Movanic Deva, Solar, Monadic Deva (Remove Curse + Remove Disease, innate: usi sommati, «×2»); Guardian Naga, Jamimpi (Neutralize Poison + Remove Disease, **spontanee**: una voce sola senza «×2», perché un repertorio non ha copie); Ghaele, Lurker in Light (Dancing Lights + Light, doppione che c'era già prima); Melvok (Glitterdust + Faerie Fire). Le copie si sommano solo nelle voci preparate e innate.
- **Rango.** Resta sempre quello della creatura. La scansione ha trovato in 8 creature un rango nei dati più basso del rango base Remaster (Tongues 4 contro Truespeech 5, True Seeing 5 contro Truesight 6, Crushing Despair 4 contro Wave of Despair 5 nei Red Dragon Spellcaster del Monster Core, Obscuring Mist 1 contro Mist 2). È un'anomalia dei dati delle creature, perché anche il vecchio incantesimo aveva quel rango base, e si mostra com'è.

## Coppie escluse (non sostituite)

- **Legacy ancora nei dati senza prova di un gemello:** restano col nome Legacy, link e dettaglio sono quelli dell'incantesimo Legacy.
  - Ghost Sound (187), Mirror Image (114), Phantasmal Killer (73), Air Walk (70), Death Knell (51), Spiritual Weapon (41), Black Tentacles (39), Restoration (38), Prismatic Spray, Blade Barrier, Flame Strike, Discern Lies, Stinking Cloud, Shocking Grasp, Polar Ray e gli altri dell'elenco completo nello scratchpad.
  - Alcuni hanno candidati plausibili: Ghost Sound → Figment, Spiritual Weapon → Spiritual Armament, Flame Strike → Divine Immolation, Stinking Cloud → Noxious Vapors. Nessuno però ha la prova nel Monster Core, e diversi cambiano effetto: esclusi.
  - Shocking Grasp → Electric Arc no: rango 1 contro trucchetto.
  - Air Walk → Fly: una sola creatura, effetto diverso.
- **Eliminati dal Remaster senza gemello:** Detect Alignment, Undetectable Alignment, Divine Vessel, le litanie. Restano col nome italiano di `LEGACY_SPELL_NAMES_IT`.
- **Misdirection (7):** nessun gemello nel journal né nel Monster Core.
- **Varianti delle creature:** Perfected Form, Hammer Barrier e Glare of Obedience. Per id del compendio puntano a Perfected Body, Blade Barrier e Touch of Obedience, ma hanno nomi italiani approvati dall'utente il 2026-12-05 (QA n241 FL5). Lasciati come sono.

## Rimandi @UUID agli incantesimi nei testi delle capacità (secondo giro)

- I rinomini del journal sono già aggiornati nei dati pf2e 8.6.1 (nessuna occorrenza). Restano 38 rimandi in 31 creature verso incantesimi dei gruppi B e C: Faerie Fire 15, Cone of Cold 11, Ray of Frost 6, Acid Splash 3, Acid Arrow 3.
- **Chiavi invariate.** La conversione salva ancora in `action.text` il testo inglese con il nome vecchio, cioè la chiave dei testi italiani. La sostituzione avviene solo alla resa inglese dello statblock: `remasterSpellNamesInEnglishText` dopo il calcolo della chiave, prima di `withoutEnglishAlignmentTraits`. Un test controlla che la chiave del Sacuishu resti quella con «Faerie Fire» e che `summonTextIt` la trovi ancora.
- **Italiano.** I valori IT usavano già quasi tutti il nome Remaster (Luce Rivelatrice, Morso Gelido…). Ne restavano 5, corretti nei valori (le chiavi EN non cambiano):
  - `l06.it.json`, Winter Hag (Bestiary 3): «Cono di Freddo» → «Bufera Ululante» in Coven e Craft Ice Staff;
  - `l31.it.json`, Svartalfar Killer: «Spruzzo Acido» → «Esplosione Caustica» nel secondo giro, poi riportato a «Spruzzo Acido» nel terzo (regola Spellstrike, sotto): il file torna com'era;
  - `l42.it.json`, Iron Taviah: «congrega: Freccia Acida» → «congrega: Presa Acida»;
  - `l43.it.json`, Sahni: «aggiunge Freccia Acida» → «aggiunge Presa Acida».

## Creature che usano il tiro per colpire dell'incantesimo (terzo giro)

Decisione del coordinatore: una sostituzione che rompe la meccanica della creatura non si fa.
- **Regola.** Le sostituzioni attacco → TS (`attackToSave` in `REPLACED_LEGACY_SPELLS`: Ray of Frost → Frostbite, Acid Splash → Caustic Blast, Acid Arrow → Acid Grip) non si fanno nelle creature con una capacità che lega l'incantesimo al proprio tiro per colpire (`creatureUsesSpellAttack` in creatureSpellLookup.ts). Lì il nome legacy resta sia nell'elenco degli incantesimi sia nel testo EN. Rinomini puri (138 + Faerie Fire) e le altre sostituzioni (Produce Flame → Ignition, Cone of Cold, Remove Curse/Disease) restano ovunque.
- **Riconoscimento.** Nome o testo di una capacità con «Spellstrike», «Spell-Imbued Blade», «couple(s/d) … with» o «spell's attack roll». Mi sono scostato dal solo «spell attack» del brief, dopo una sonda su tutte le creature che hanno uno dei tre incantesimi:
  - Onyiji: il suo Spellstrike non dice «spell attack» («couples it with a staff Strike … uses the attack roll result»), ma è lo stesso meccanismo: escluso;
  - Quintessivore: «spell attack roll» è solo un bonus +1 al tiro per colpire degli incantesimi, la sostituzione non rompe niente: non escluso;
  - Mage of Many Styles, Spell Punch: prevede sia il tiro per colpire («hit automatically») sia il tiro salvezza («−2»): non escluso;
  - Blade Magus «Capture Magic» parla dello «spell attack roll» di un nemico: la creatura è comunque esclusa per il suo Spellstrike.
- **Testo ed elenco con le stesse condizioni (nota della revisione).** `remasterSpellNamesInEnglishText` riceve anche le voci di lancio: una sostituzione `needsDc` non si fa nel testo se la creatura ha quell'incantesimo in una voce senza CD, come nell'elenco. Un incantesimo citato solo nel testo (Faerie Fire del Sacuishu) si sostituisce ancora. C'è un test.
- **Creature escluse (9, sonda su tutto l'archivio):** blade-magus, bloodshroud, ivarsa, nathatel (4 versioni), onyiji, svartalfar-killer.
- **Italiano (dopo la revisione M1).** La legacy Ray of Frost ora compare solo nelle creature escluse, quindi torna a un nome IT suo: `spells.it.json` «Ray of Frost» = **Raggio di Gelo** (era «Morso Gelido», come Frostbite). Tolta la coppia Frostbite/Ray of Frost da `nomi-duplicati-whitelist.json`. «Morso Gelido» → «Raggio di Gelo» nei testi di Onyiji (l37), Ivarsa (l40) e Blade Magus (l45); le altre creature tengono «Morso Gelido», cioè Frostbite. Aggiornate le note delle fixture QA O3S1 e O3S4 (incantesimo noto del mago: ora a schermo «Raggio di Gelo») e il glossario (lotto B, tranche l37-l39, tranche l43-l45 con l'eccezione B1). Acid Splash ora resta «Spruzzo Acido»: riportati i valori IT di Svartalfar Killer (`l31`, Spell-Imbued Blade) e Blade Magus (`l45`, Spellstrike: «Lancia Spruzzo Acido, Morso Gelido o Banchetto Vampirico»). Nelle altre 7 creature escluse nessun valore IT nomina Esplosione Caustica o Presa Acida (grep).

## Comandi eseguiti (con risultato)

- `npm install`, `npm run generate:pf2e-data`: ok (worktree nuovo).
- `npx vitest run src/utils/creatureSpellLookup.test.ts --poolOptions.forks.maxForks=2`: 10/10 verdi.
- `npx vitest run src/components/desktop/GMMonsterStatBlock.test.tsx src/utils/creatureSpellLookup.test.ts src/utils/creatureQaN241.test.ts`: 111/111 verdi (prima del collegamento 5 rossi, vedi sotto).
- `npx vitest run GMMonsterStatBlock.qaN241.dom, GMMonsterStatBlock.resaItaliana.dom, SummonPickerModal, SummonPickerSources, SummonCard, monsterDisplay, GMMonstersPage.resaItaliana.dom, GMMonstersPage.saveError.dom`: 94/94 verdi.
- `npx eslint` sui 5 file toccati: 0 errori; 1 avviso già presente in GMMonsterStatBlock.tsx:169 (`react-refresh/only-export-components`, non mio).
- test:guardie: `npm run test:guardie -- --skip-audit` tutto verde in 219 s (72 file, 4327 test, 30 saltati; isolati verdi). Audit saltati (`--skip-audit`, come chiesto dal brief).
- Sonda temporanea (`src/utils/zzSondaDrider.test.ts`, cancellata) per leggere i gruppi reali di Drider, Movanic Deva e Dark Naga usati nelle ricette QA.
- Secondo giro: `node scripts/generate-remaster-aliases.mjs` (cambia solo la riga di Planar Binding); `npx vitest run GMMonsterStatBlock.test.tsx creatureSpellLookup.test.ts creatureTextGuards.test.ts remasterAliases.test.ts --poolOptions.forks.maxForks=2`: 122/122 verdi; `npx eslint` sui file toccati: 0 errori (stesso avviso già presente alla riga 169).
- Secondo giro, sonda temporanea (`zzSondaUuidRemaster.test.tsx`, cancellata): tutte le creature dell'archivio con un rimando @UUID a Faerie Fire, Cone of Cold, Ray of Frost, Acid Splash o Acid Arrow (31: ancient-wisp, blade-magus, corvius-vayn, coven-winter-hag, iron-taviah, ivarsa, onyiji, sacuishu, sahni-bride-of-the-sea, svartalfar-killer, winter-hag-pathfinder-bestiary-3…) disegnate in EN: nessuno dei 5 nomi vecchi resta nello statblock. Lo statblock ha una sola strada per il testo delle capacità (riga 1057); fuori dallo statblock lo legge solo `GMMonsterEditor`, che mostra il testo salvato da modificare (lasciato com'è: è la chiave).
- Secondo giro, grep dei nomi IT vecchi (Cono di Freddo, Raggio di Gelo, Spruzzo Acido, Freccia Acida) in tutto `src/data/i18n/creatures-*`: dopo le correzioni resta solo «Acid Spray» = «Spruzzo Acido», una capacità e non l'incantesimo.
- Secondo giro, `npm run test:guardie -- --skip-audit` (da solo, dopo aver aspettato la fine del vitest di un altro worktree): tutto verde in 248 s (72 file, 4327 test, 30 saltati; isolati verdi).
- Secondo giro, `npm run check:delegato` (senza `--audit`, a commit fatto): VERDE, tsc -b 0 errori, residui e fixture QA ok.
- Terzo giro: sonda temporanea (`zzSondaSpellAttack.test.ts`, cancellata) su tutto l'archivio per le creature che fanno scattare la regola (9, elenco sopra); test pertinenti (statblock, lookup, creatureTextGuards, remasterAliases) 129/129 verdi; `npx eslint` sui 5 file toccati 0 errori; `npm run test:guardie -- --skip-audit` da solo (nessun vitest in giro prima del via): tutto verde in 270 s (72 file, 4327 test).
- Correzioni della revisione: test pertinenti (statblock, lookup, creatureTextGuards, remasterAliases, nomiDuplicati, qaFixtures) 2483 verdi, 30 saltati; eslint 0 errori; `npm run test:guardie -- --skip-audit` da solo (PC libero da 30 s prima del via): tutto verde in 224 s.

## Checklist

1. Test rosso prima del fix: sì, 5 test dello statblock rossi prima del collegamento (sotto). `creatureSpellLookup.test.ts` è nato col modulo nuovo, quindi non è mai stato rosso.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova. I nomi IT delle destinazioni vengono da `spells.it.json` (il test controlla che ci siano tutti).
3. Nomi inglesi nell'interfaccia italiana: sì, il test IT del Drider controlla i nomi italiani.
4. Slug e `_id`: n.a., si cerca per nome come prima.
5. Livello: n.a., il rango resta quello della creatura (test sul rango del Drider).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, la sostituzione è solo una copia di resa e non tocca il mostro salvato (test «ingresso intatto»).
8. Desktop e mobile: lo statblock è lo stesso componente; schermate in «Da ricontrollare nel browser».
9. Doppia applicazione: sì, il nome sostituito torna diretto alla seconda ricerca. Le voci fuse non si duplicano (test Movanic Deva).
10. Il report dice quello che fa il codice: sì, conteggi dagli script di scansione.
11. Regola dal manuale: i manuali .txt non hanno una tabella delle rinominazioni (Player Core e GM Core controllati con grep). La fonte è il journal Foundry «remaster-changes», con il confronto con le creature del Monster Core e con le `description` dei dati.
12. Advisor: consultato prima dell'approccio; la seconda volta prima di chiudere (sezione Advisor).
13. Estensione ad altri oggetti: una riga per coppia nelle tabelle B e C.
14. Test di tutta l'area: sì, grep sui test che disegnano lo statblock o le evocazioni, tutti lanciati. Due test esistenti riscritti sulla nuova richiesta (sotto).
15. Tutte le strade dello stesso dato: nome a schermo IT/EN, pulsante, titolo del pulsante, `SpellDetail`; nel secondo giro anche i testi delle capacità (@UUID) in EN alla resa e i valori IT, più la ricerca per vecchio nome del browser degli incantesimi (Planar Binding).
16. Collisioni e doppioni: voci uguali fuse nello stesso gruppo. Chiavi React per indice, invariate. Le chiavi dei testi IT non cambiano: la conversione è invariata.

Test esistenti riscritti: `GMMonsterStatBlock.test.tsx`, nei test «incantesimi (Dark Naga)» e «un nome Pre-Remaster dei mostri (Blink)…». Si aspettavano `>Blink</button>` in inglese; la richiesta dell'utente chiede il nome Remaster, quindi ora si aspettano `>Flicker</button>`.

## Test visti rossi prima del fix

- `GMMonsterStatBlock.test.tsx` › incantesimi (Dark Naga)… (Flicker in inglese)
- `GMMonsterStatBlock.test.tsx` › Drider in inglese: Magic Missile, Ray of Frost, Faerie Fire e Acid Arrow con il nome Remaster
- `GMMonsterStatBlock.test.tsx` › Drider in italiano: i nomi italiani delle versioni Remaster
- `GMMonsterStatBlock.test.tsx` › Movanic Deva: Remove Curse e Remove Disease diventano una sola Cleanse Affliction ×2 al 5° rango
- `GMMonsterStatBlock.test.tsx` › voce senza CD: Ray of Frost resta
- `GMMonsterStatBlock.test.tsx` › Guardian Naga (spontaneo)…: rosso dopo il primo collegamento (mostrava «Cleanse Affliction ×2» in un repertorio), verde con la somma solo per preparati e innati.
- Secondo giro, `GMMonsterStatBlock.test.tsx` › Sacuishu (Faerie Fire) e Winter Hag Bestiary 3 (Cone of Cold): rossi prima di `remasterSpellNamesInEnglishText` e della correzione di l06 (mostravano «Faerie Fire», «Cone of Cold», «Cono di Freddo»).
- Terzo giro, `GMMonsterStatBlock.test.tsx` › Blade Magus, Onyiji, Svartalfar Killer: rossi con l'esclusione spenta nello statblock (prova temporanea `usesSpellAttack = false`, 3 rossi), verdi con l'esclusione.
- Secondo giro, `remasterAliases.test.ts` › Planar Binding → Binding Circle: non lanciato prima della correzione. La vecchia tabella aveva `["Planar Binding", "Planar Servitor"]` (riga tolta, si vede nel diff del file generato), quindi le prime due asserzioni sarebbero fallite.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Percorso comune: pagina GM «Mostri» (`/gm/monsters`), linguetta «Archivio creature», campo di ricerca, aprire la creatura. Larghezze 1440 e 375.

1. **Drider in italiano.** Cerca `drider`, apri «Drider» (livello 6). Blocco «Incantesimi», voce arcana preparata, CD 24, attacco +17:
   - 3° rango: «Palla di Fuoco»;
   - 2° rango: «Presa Acida» (non Acid Arrow), «Invisibilità»;
   - 1° rango: «Sbarramento di Forza ×2», «Indebolire»;
   - trucchetti (3°): «Suono Spettrale» (resta: Ghost Sound non ha sostituto), «Mano Telecinetica», «Morso Gelido».
   Voce innata, CD 20, +12: trucchetti (3°) «Luce», «Individuazione del Magico»; a volontà (2°) «Oscurità», «Luce Rivelatrice».
   Clic su «Morso Gelido»: si apre il dettaglio di Frostbite (TS base su Tempra, 2d4 freddo), con la riga del rango 3 della creatura.
2. **Drider in inglese.** Stessi passi con la lingua inglese:
   - 2nd: Acid Grip, Invisibility;
   - 1st: Force Barrage ×2, Enfeeble;
   - cantrip (3rd): Ghost Sound, Telekinetic Hand, Frostbite;
   - innata: cantrip Light, Detect Magic; at will Darkness, Revealing Light.
   Nessun «Magic Missile», «Ray of Frost», «Faerie Fire», «Acid Arrow», «Mage Hand», «Ray of Enfeeblement» o «Dancing Lights».
3. **Movanic Deva.** Cerca `movanic`, apri «Movanic Deva» (livello 10). Voce divina innata, CD 29, 5° rango:
   - una sola «Purificare Afflizione ×2» (EN: «Cleanse Affliction ×2»), nessuna Remove Curse né Remove Disease;
   - nello stesso gruppo «Mente Lucida» (Clear Mind) e «Ira Divina»;
   - costante (5°): «Parola Verace» (Truespeech, era Tongues).
4. **Dark Naga in inglese.** Cerca `dark naga`, apri: il pulsante dice «Flicker», non «Blink».
5. **Copia nel bestiario.** Nella scheda del Drider dell'archivio premi «Copia nel mio bestiario». La pagina passa a «Editor Bestiario» con la copia aperta: stessi nomi dei punti 1 e 2. La copia salvata ha ancora i nomi vecchi nei dati, ma lo schermo mostra i Remaster.
6. **Guardian Naga (lanciatore spontaneo).** Cerca `guardian naga`, apri «Guardian Naga». Voce divina spontanea:
   - al 3° rango una sola «Purificare Afflizione» **senza** «×2» (EN «Cleanse Affliction»), accanto a «Luce Sacra» (Holy Light, era Searing Light);
   - al 4° rango un'altra «Purificare Afflizione» (era Remove Curse);
   - fra i trucchetti «Morso Gelido» e «Mano Telecinetica».
   Nessuna Remove Disease, Neutralize Poison o Remove Curse.
7. **Sacuishu, testo di una capacità (Faerie Fire).** Cerca `sacuishu`, apri «Sacuishu». Nella capacità dell'immunità agli incantesimi:
   - EN: «Sacuishu is immune to all spells except Revealing Light, Force Barrage, and Quandary.» (nessun «Faerie Fire», «Revealing Light» una sola volta);
   - IT: «Sacuishu è immune a tutti gli incantesimi tranne Luce Rivelatrice, Sbarramento di Forza e Dilemma.»
8. **Winter Hag del Bestiary 3, testo di una capacità (Cone of Cold).** Cerca `winter hag`, apri quella del Pathfinder Bestiary 3 (non quella del Monster Core). Capacità «Coven»:
   - EN: «… adds Howling Blizzard, Solid Fog, and Wall of Ice …» (nessun «Cone of Cold»);
   - IT: «… aggiunge Bufera Ululante, Nebbia Solida e Muro di Ghiaccio …» (nessun «Cono di Freddo»). Anche «Craft Ice Staff» in IT dice «Bufera Ululante».
9. **Browser degli incantesimi, ricerca per vecchio nome.** Pagina «Sfoglia» → Incantesimi, cerca `planar binding`: compare «Binding Circle» (IT: il suo nome italiano), non «Planar Servitor».
10. **Blade Magus (Spellstrike), terzo giro.** Cerca `blade magus`, apri «Blade Magus»:
    - EN: fra gli incantesimi i pulsanti «Acid Splash» e «Ray of Frost» (non Caustic Blast né Frostbite); Spellstrike: «… casts Acid Splash, Ray of Frost, or Vampiric Feast …»;
    - IT: pulsanti «Spruzzo Acido» e «Raggio di Gelo» (non «Esplosione Caustica» né «Morso Gelido»); Spellstrike: «Lancia Spruzzo Acido, Raggio di Gelo o Banchetto Vampirico». Clic su «Spruzzo Acido»: dettaglio con tiro per colpire, non con TS.
11. **Svartalfar Killer (Spell-Imbued Blade), terzo giro.** Cerca `svartalfar killer`, apri:
    - EN: pulsante «Acid Splash»; Spell-Imbued Blade: «… chooses Acid Splash, Ignition, Enfeeble, or Shocking Grasp …»;
    - IT: pulsante «Spruzzo Acido»; Spell-Imbued Blade: «L'uccisore svartalfar sceglie Spruzzo Acido, Accensione, …».
12. **Onyiji, terzo giro.** Cerca `onyiji`, apri, in EN: pulsante «Ray of Frost» (non Frostbite); Spellstrike: «She casts Ignition, Ray of Frost, or Shocking Grasp …». In IT: pulsante «Raggio di Gelo»; Spellstrike: «Lancia Accensione, Raggio di Gelo o Presa Folgorante».
13. **Drider in italiano dopo M1.** Il trucchetto resta «Morso Gelido» (è Frostbite): nelle creature senza Spellstrike non cambia niente.
14. **Scheda del giocatore (fixture QA O3S1).** Mago con Ray of Frost legacy fra gli incantesimi noti: in IT il nome a schermo è «Raggio di Gelo».

## Non verificato

- Nessuna prova nel browser (il brief non apre il browser): punti sopra, le ricette 7-9 sono del secondo giro, 10-12 del terzo.
- Suite completa, test isolati (`foundryCreatureToGMMonster.test.ts`, che non tocco), `tsc -b`, build e audit: li fa il coordinatore.
- Evocazioni con incantesimi Legacy: le 388 creature evocabili passano dallo stesso componente; nessun test specifico su un'evocazione.

## Decisioni richieste

- Gruppo C: entrano Ray of Frost → Frostbite e le altre coppie con prova nel Monster Core, anche se cambiano consegna (tiro per colpire → TS). Se il coordinatore o l'utente vogliono solo i rinomini ufficiali, basta svuotare `REPLACED_LEGACY_SPELLS` (una riga per coppia).
- Candidati esclusi per mancanza di prova (Ghost Sound → Figment, Spiritual Weapon → Spiritual Armament, Flame Strike → Divine Immolation, Stinking Cloud → Noxious Vapors): aggiungerli è una scelta dell'utente.
- (Decise dal coordinatore nel secondo giro: gruppo C resta, testi @UUID fatti alla resa EN, generatore corretto.)

## Segnalazioni fuori ambito

- (Risolta nel terzo giro: Spellstrike e Spell-Imbued Blade, vedi «Creature che usano il tiro per colpire dell'incantesimo».)
- La sostituzione dei testi è solo nello statblock (`GMMonsterStatBlock`); i testi delle capacità non passano da altri componenti (evocazioni comprese, che usano lo stesso statblock).
- Nota condivisa `uniformazioni-b-per-creature.md` letta: Faerie Fire = «Luce Rivelatrice» e Ray of Frost legacy = «Morso Gelido» (PR #524, già nella base) sono coerenti con questa tabella.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: `npx vitest run …` in un worktree nuovo senza `node_modules` (usa il vitest della cache di npx e risponde «Unknown option --poolOptions») → `npm install` e `npm run generate:pf2e-data` prima. La lezione c'è già (`docs/lezioni/dev-server-browser.md`, I5), ma il sintomo non dice la causa.
- Candidato strumento: rigenerare `REMASTER_ALIASES` controllando ogni coppia anche con l'id del compendio (`_stats.compendiumSource` delle creature). Avrebbe visto da solo l'errore di Planar Binding; lo script di verifica di questo lotto sta nello scratchpad (`scan.cjs`).

## Advisor

1. Prima dell'approccio: sostituzione alla resa invece che nella conversione (così vale anche per i mostri salvati); tabella prima del nome diretto; `compendiumSource` solo per la verifica offline; controlli di rango, CD e collisioni per le coppie C; @UUID non toccati.
2. Prima di chiudere ha cambiato tre cose:
   - la fusione «×N» era sbagliata nei lanciatori spontanei: corretta, con test Guardian Naga visto rosso;
   - lettura della nota condivisa uniformazioni-b;
   - correzioni del report: conto delle voci senza CD, etichette esatte nella ricetta 5, segnalazioni fuori ambito, lezioni.
3. Secondo giro, prima di chiudere: rilanciare `check:delegato` (tsc), provare la resa EN su tutte le 31 creature con rimandi (sonda, verde) e non solo su 2, grep dei nomi IT vecchi in tutte le cartelle dei testi delle creature, controllare che le guardie girassero da sole.
4. Terzo giro: nessuna nuova consultazione (regola decisa dal coordinatore; lo scostamento dal solo «spell attack» è motivato sopra con la sonda).
5. Correzioni della revisione (M1, B1, nota): nessuna consultazione, istruzioni puntuali del coordinatore.

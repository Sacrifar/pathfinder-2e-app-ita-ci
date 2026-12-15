# QA browser classi (2026-11-07) — report finale

Base: branch integrazione/fix-classi @ b4f04f17. Dev server del worktree su :5180, Playwright con Chromium in cache, desktop 1366x768 e mobile 375x812, UI EN e IT. PG di test creati via moduli dell'app (createEmptyCharacter + recalculateCharacter) a L10 (Wizard/Cleric/Oracle anche L20); scelte fatte dal piano livelli come farebbe l'utente.

## Bug ordinati per severità (R = regressione dei fix recenti? P = preesistente)
1. **HIGH — Oracle, crash dell'intera app** aprendo il modale senza Mystery scelto: `getMysteryById(undefined)` -> `mysteryId.replace` (src/utils/oracleMystery.ts:333; chiamata da OracleModal.tsx:66 con classSpecializationId undefined). Schermo scuro. Il guard "Accetta sia la chiave sia l'id" (riga 332-333) e' recente (merge: fix oracle): REGRESSIONE CONFERMATA: introdotto da 96e5e78a7 (fix(i18n): residui QA modali), prima era `return ORACLE_MYSTERIES[mysteryId] || null` che per undefined ritornava null. Fix: `if (!mysteryId) return null`.
2. **MEDIUM — Thaumaturge: Shield assente dal selettore "Implement" del piano** (10 implementi invece di 11). src/data/classSpecializations.ts:1292 THAUMATURGE_IMPLEMENTS non importa class-features/shield.json (esiste); mai importato (git log -S shieldData vuoto): PREESISTENTE. Il tab Implements del modale e i test presuppongono Shield (Shield Block concesso con l'implemento).
3. **MEDIUM — Alchemist: "Drink Mutagen" sui mutageni legacy (Brawn/Reflexes/...) non cambia i numeri.** `activeMutagen` non e' letto da characterRecalculator.ts (mai, `git log -S`), e i mutageni legacy esistono dal commit 05f7e7c5b: PREESISTENTE, non regressione. I mutageni Remaster sono toggle separati (non provati).
4. **MEDIUM/LOW (UX) — Alchemist nuovo senza formule**: il builder non concede formule comuni (design documentato: formule a mano nel CraftingPanel; Formulario vuoto con pulsante esplicito), quindi Advanced Alchemy mostra "No eligible formula" finche' l'utente non le aggiunge.
5. **LOW — i18n**: "Blood Magic attivo (1 round)" in UI EN (Sorcerer); nomi eidolon in italiano in UI EN + slug grezzo "link-focus" nel tab Feats del Summoner; in IT le descrizioni Tesi e "Drain Bonded Item" in inglese; "Precision (Precisione)" in EN (Ranger).
6. **LOW — Sorcerer**: Crossblooded (Draconic) non aggiunge voci Blood Magic secondarie tra gli effetti situazionali (solo l'Imperial); tab Feats del modale mostra solo 3 talenti di livello 1.
7. **LOW — Mobile**: contenuto del modale classe ritagliato con ampio spazio vuoto; tab della scheda mobile sono div (non button).
8. **LOW — Wizard**: la seconda magia di Spell Combination non ha un proprio pulsante Cast (solo testo).
9. **INFO**: recalc(migrate(JSON)) != recalc(JSON) per Ranger, Alchemist, Thaumaturge, Champion, Exemplar (probabile effetto della migrazione, non analizzato).

## Verificato OK (ripresa inclusa)
- **Wizard** (L10/L20): scuola Elementale + elemento; Spell Blending (slot cambiano, persistono); Drain Bonded Item + Long Rest; Spell Combination (L20, rango>=3 slot 0: seconda magia di 2+ ranghi sotto, entrambe mantenute, slot espeso); Split Slot ("Cast this one", slot tiene la scelta, un solo split alla volta); slot di curriculum riservato (ultimo slot accetta solo curriculum); Linked Focus (+1 PF, 0/1) + avviso Bond Conservation; Elemental Defense (resistenza fuoco 2 dopo il cast); Spell Protection Array toggle; livello su/giu senza perdite; IT.
- **Sorcerer**: Blood Magic opzionale (CA 22->23), Forebear toggle, Sorcerous Potency come tick "+1 (Spell Slot)" nel dice box, firma 0/7 (5+2 con Signature Spell Expansion), Arcane Evolution con scelta firma.
- **Cleric**: slot e Divine Font (slot rango 5 solo Heal); a L20 Miraculous Possibility (pulsante "Hold this slot", una sola designazione, Cast limitato a rango<=slot-2) e Maker of Miracles (10o rango: 2 slot).
- **Oracle** (con Mystery): Cursebound 0->1/2, Refocus, Long Rest; Divine Access (deity select), Diverse e Paradoxical Mystery (rivelazioni in focusSpells, rimovibili); effetti Cursebound/Diverse Mystery come toggle situazionale.
- **Champion**: reazione con contatore (1/1, tetto, New round), Sacrifice Armor card (richiede armatura equipaggiata; Use/Repair).
- **Psychic**: Amp costa 1 PF; Conservation of Energy (Oscillating Wave); Inertial Barrier: "Apply to me" crea buff e resistenza fisica 2+rango (7).
- **Exemplar**: 3 ikon + epiteto; Divine Spark in ikon + attunement -> resistenza 5; Transcendence la toglie.
- **Necromancer**: Create Thrall +3, Inevitable Return 1/1 -> 0/1 (+1 thrall), New turn reset, Refocus +1 PF, Clear all; slot a L19 9:2 + 10:1.
- **Druid**: Order Animal disabilita Wild Shape; Untamed Order abilita 2 forme (stato "End the form", nessuna variazione numerica per design).
- **Animist**: slot seguono il livello (1:1 a L1; 1:2 2:2 3:1 a L5); modale apparizioni 0/3 con avviso.
- Tutti i modali (13 classi) si aprono senza errori console in EN e IT, senza chiavi `x.y` visibili; livelli 1-20 e cambio verso 17 classi senza eccezioni; ricalcolo idempotente; mobile senza overflow orizzontale (Defense, Spells, modale).

## NON provato
Wizard: Bonded Focus con pool>1; Summoner: Link Focus al Refocus, repertorio, stats eidolon; Cleric: lancio effettivo di Miraculous Possibility, Font/Hands; Champion: effetto numerico di Sacrifice Armor (armatura rotta; il mio equip programmatico non applicava l'armatura), Instrument of Zeal/Slaughter (nessuna UI trovata); Psychic: Mental Balm applicato, fine/reset dei buff, Psi Burst/Strikes; Exemplar: Mated Birds (feat non trovato per nome), Twin Stars; Oracle: Mysterious Resolve (degrado TS), Divine Access spell select; Thaumaturge: implementi diversi da Shield, Shield Block effettivo; Animist: scelta apparizioni e slot di apparizione; Magus: Spellstrike/Arcane Cascade effetti numerici; Alchemist: mutageni Remaster, Quick Alchemy; export/import via UI (solo ricalcolo in pagina); mobile per le altre classi.

## Aggiornamento ripresa 4 — NUOVI bug (non ri-segnalati i noti: Oracle senza Mystery, Shield, activeMutagen, i18n, Crossblooded, Spell Combination Cast)
- LOW Alchemist: bottoni Quick Alchemy "Create ×1 (spends {n} vial)" con placeholder {n} non sostituito.
- LOW Alchemist: la risorsa Versatile Vials non e' creata in automatico (serve aggiungerla a mano, il modale lo dice).
- LOW Psychic: "Cast done / cancel" non annulla l'amp preparato ne' rimuove i buff applicati (Inertial Barrier/Mental Balm): si rimuovono con la X nel pannello buff o col riposo lungo.
- MEDIUM/LOW Oracle: effetti situazionali di Diverse Mystery duplicati (stessa riga ripetuta 6 volte).
- LOW Oracle: i modificatori opzionali di Mysterious Resolve compaiono come "+0 Untyped – Will" senza la nota di grado.
- OK: Cleric (Miraculous Possibility lancio + reset), Alchemist (Advanced/Quick Alchemy, mutageni Remaster con numeri), Psychic (Inertial Barrier/Mental Balm, rimozione/reset), Oracle (Divine/Diverse/Paradoxical).

## Checkpoint dettagliato
# QA browser classi (checkpoint)
Setup: dev server worktree audit-oracle su :5180; Playwright in scratchpad/qa (lib.mjs); personaggi creati via import dinamico dei moduli in page.evaluate (createEmptyCharacter+recalculateCharacter) e salvati in localStorage.
Lingua UI di default: inglese (verificare IT per ogni classe). Utente ha chiesto di guardare anche la versione mobile (375x812).

## Wizard (L10) — parziale
- OK: modale Mago si apre (clic su "WIZARD" sotto il nome), 0 errori console; scelta scuola Elementale + select elemento (Fire) dal piano livelli; Tesi Spell Blending -> pannello scambi; Trade 2 slot r1 -> 1 slot r2 cambia davvero gli slot (r1 4->2, r2 4->5), persiste al reload.
- OK: Drain Bonded Item: pulsante 'Usa' porta la risorsa 1/1 -> 0/1; Long Rest la ripristina.
- OK: livello 10->1->10 non perde scelte (Spell Blending trade resta).
- DA FARE: Split Slot/Spell Combination, curriculum slot, Bonded Focus Refocus, Italiano, mobile, export/import.

## Wizard (L10) — completato parte 1
- OK IT: modale tradotto (Gestione Mago, Fusione degli Incantesimi, Scambia, ecc.). Spell Protection Array = toggle situazionale, +1 TEM/RIF/VOL on, torna a +14 off.
- LOW: in IT le descrizioni delle Tesi / "Player Core" / nome "Drain Bonded Item" restano in inglese (descr. Foundry non tradotte).
- Non provati: Split Slot/Spell Combination (UI nello Spells tab con incantesimi preparati), Bonded Focus Refocus, curriculum slot riservato.

## Sorcerer (L10, bloodline Imperial)
- OK: modale si apre, tab Bloodline/Spells/Feats senza errori console. Blood Magic = "Modificatori opzionali per un tiro" (+1 AC / +1 TS): spuntare +1 AC porta CA 22->23. Entreat with Forebears = toggle "Forebear": +1 TS/Percezione/abilita' sociali (14->15, Dipl +1->+2), torna indietro se spento.
- BUG LOW (i18n): in UI inglese l'etichetta e' "Blood Magic: Blood Magic attivo (1 round)" (italiano mescolato).
- BUG LOW: tab Feats del modale Sorcerer mostra solo "Level 1 Feats: Wild Magic, Familiar Spell, Arcane School Spell" pur avendo 6 talenti di classe di livello 2-12 (da verificare: elenco potrebbe essere solo L1 disponibili).
- "0/7 (5+2)" accanto a Add Spell: non chiaro cosa sia.

## Batch fumo (L10, EN) Summoner, Cleric, Ranger, Alchemist, Animist, Magus, Druid, Necromancer, Thaumaturge, Champion, Psychic, Oracle, Exemplar: tutti i modali si aprono tranne Oracle.
- **BUG HIGH Oracle**: OracleModal crasha ("Cannot read properties of undefined (reading 'replace')") aprendo il modale su un Oracle L10 senza Mystery scelto -> modale non si apre; ErrorBoundary? (da verificare).
- BUG LOW Summoner (UI EN): nomi eidolon in italiano ("Eidolon Aberrante", "Eidolon Angelo"...) e tab Feats mostra lo slug grezzo "link-focus".

## Oracle (L10)
- **KO HIGH**: senza Mystery scelto il modale crasha l'intera app (schermo scuro). Causa: oracleMystery.ts:333 getMysteryById(undefined) -> mysteryId.replace; chiamata in OracleModal.tsx:66 con character.classSpecializationId undefined. Fix suggerito: guardia `if(!mysteryId) return null`.
- OK con Mystery Flames: tab Mystery/Curse/Spells/Feats; "Use Cursebound Ability" 0->1/2; Refocus riporta a 0; Long Rest lascia 0. Non provati: Divine Access, Mysterious Resolve (nomi non trovati come talenti), Diverse/Paradoxical Mystery.

## Champion (L10, causa Justice)
- OK: reazione Retributive Strike con contatore usi/round (1/1; il pulsante "Use reaction" si disabilita al tetto, "New round" resetta); valore salvato in championData.reactionUsesThisRound. Tab Blessings con pulsanti Choose. Non provati: Sacrifice Armor, Instrument of Zeal/Slaughter, speed +5 di Blessed Swiftness.

## Summoner
- Eidolon Angel scelto: modale ok. BUG LOW: nomi eidolon in IT in UI EN; tab Feats mostra slug "link-focus". Nessuna statistica dell'eidolon nel modale.

## Mobile (375x812)
- Layout dedicato (tab BUILD/DEFENSE/OFFENSE/GEAR/SKILLS/SPELLS/FEATS/ACTIONS, scroll orizzontale), nessun overflow orizzontale (scrollWidth=375). Modale classe si apre da "Class features and choices"; contenuto del modale ritagliato con grande spazio vuoto sotto (LOW). Toggle situazionali visibili in Defense; Spells tab ok (Wizard).
- NOTA: su mobile non ci sono <button> per le tab (div cliccabili), accessibilita' bassa (LOW).

## Italiano
- Batch IT su 13 classi: nessuna chiave grezza (spells.xxx) nei modali; Oracle crasha come in EN.

## Alchemist (L10, Mutagenist)
- Modale ok. Tab Daily Items: formulario vuoto -> "No eligible formula" (impossibile preparare Advanced Alchemy senza formule; c'e' il pulsante "Add the blank Formula Book"): da verificare se un Alchimista creato dal builder riceve le formule comuni (il mio PG di test no).
- **BUG MEDIUM (da confermare)**: "Drink Mutagen" su "Mutagen (Reflexes)" imposta activeMutagen (dex +4, wis -2, itemBonus 1, 600s) e il modale mostra "Active", ma CA/Riflessi/Acrobazia nella scheda restano +14/+0: nessun effetto numerico visibile. Il tab Elixirs/Mutagens elenca anche i mutageni legacy "Brawn/Brains/..." non Remaster.

## Trasversali (script in pagina)
- Livelli 1..20 su 15 PG di test: nessuna eccezione in recalculateCharacter; cambio classe verso 17 classi: nessuna eccezione; livello 10->1 non perde talenti.
- Ricalcolo idempotente (recalc due volte = identico). Slot: tabelle Wizard/Sorcerer/Cleric/Druid/Necromancer/Psychic/Oracle con 10o rango a 19 coerenti; Animist via UI segue il livello (1:1 a L1, 1:2 2:2 3:1 a L5).
- Export/import: recalc(migrateCharacter(JSON)) != recalc(JSON) per Ranger, Alchemist, Thaumaturge, Champion, Exemplar (differenza di migrazione, probabilmente innocua; non analizzata).

## RIPRESA (richiesta coordinatore) — Wizard L20 completato
- OK Spell Combination (L20): slot rango 3 idx0 -> riga "second spell (2+ ranks lower)"; browser seconda propone solo rango <=1; stored altSpellId+combined; Cast espende lo slot (used 1) mantenendo entrambi gli incantesimi. LOW: la seconda magia non ha un pulsante Cast proprio (solo testo).
- OK Split Slot: rango 4 idx1, riga "Split Slot: second spell"; "Cast this one" lancia il secondo, lo slot tiene solo lo scelto ed e' espended; con uno split attivo gli altri ranghi non offrono piu' split (rank5: 0 righe).
- OK slot di curriculum riservato: dopo aver preparato un non-curriculum nello slot r1, l'ultimo slot libero accetta solo curriculum (la ricerca di 'Force Barrage' non trova nulla nello slot riservato), nessun warning errato.
- OK Linked Focus: con focus 0/1, pulsante "Drain on a curriculum spell" -> FP 1/1, Drain 0/1, Linked Focus 0/1; compare avviso Bond Conservation. A FP pieni il Linked Focus non viene consumato (by design?).
- OK Elemental Defense: barra "Spellshape (next spell)", armato + cast Breathe Fire (r1) -> resistenza fuoco 2 in character.resistances (fonte Elemental Defense). Bonded Focus: implementato in RestModal (hasBondedFocusActive) - non provato con pool>1.

## Sorcerer (ripresa)
- OK Sorcerous Potency: aprendo il dice box di Force Barrage (slot) compare "+1 Sorcerous Potency (Spell Slot)" come tick opzionale. Cast da slot consuma slot (r1 used 1).
- OK Signature spells: contatore "0/7 (5+2)" = 5 firma + 2 da Signature Spell Expansion (spiega la voce dubbia di prima).
- Crossblooded (Draconic scelto): salvato in feat choices; ma tra gli effetti situazionali compare solo il Blood Magic Imperial (+1 CA / +1 TS) — nessuna voce Draconic (da verificare: potrebbe non essere numerico). Arcane Evolution: scelta firma con lista di incantesimi arcani rango 1+ funzionante.
- LOW: in UI EN il Blood Magic continua ad avere testo italiano "Blood Magic attivo (1 round)".

## Cleric (ripresa, L10 poi L20)
- OK: slot 3/rango (1-5 a L10), Divine Font rango 5 con 5 slot "These slots can only hold: Heal"; a L20 slot 10o = 2 (Miraculous Spell + Maker of Miracles). Miraculous Possibility e' livello 18: a L20 compare pulsante "Hold this slot as divine potential" su ogni slot rango>=3; dopo il primo clic spariscono tutti (una sola designazione), riga "Miraculous Possibility (Spell Rank <= N)" con Cast che apre il browser limitato a rango <=1 (slot 3). Non provato il lancio vero.

## Alchemist — risposta al quesito del coordinatore
- Mutageni: activeMutagen non e' mai letto da characterRecalculator.ts (git log -S: mai, nemmeno prima dei fix) e i mutageni "legacy" (mutagen-brawn/reflexes...) esistono da 05f7e7c5b: il fatto che "Drink Mutagen" legacy non cambi i numeri e' PREESISTENTE, non regressione. I mutageni Remaster (Bestial/Juggernaut/Quicksilver...) sono toggle separati nel modale (non provati qui).
- Formule: il builder NON concede formule comuni (audit: "formule gestite a mano in CraftingPanel", Alchemical Crafting e' un feat concesso ma senza assegnazione automatica; il formulario vuoto si aggiunge col pulsante). Un Alchimista nuovo vede "No eligible formula" in Advanced Alchemy finche' non aggiunge formule: scelta di design documentata, ma UX debole (MEDIUM-LOW).

## Psychic (ripresa, Oscillating Wave / Distant Grasp / Silent Whisper)
- OK: Amps tab: costo 1 PF (3->2), Conservation of Energy (Oscillating Wave) con pulsanti "Cast adding energy (fire)/removing (cold)"; Inertial Barrier (talento aggiunto) selezionabile come amp alternativo, "PREPARED AMP ... Physical resistance: 7" (2+rango 5), "Apply to me" crea buff "Inertial Barrier" e resistenza fisica 7 in character.resistances. Mental Balm presente come amp alternativo (non applicato).
- Nota: PF correnti 0 su PG appena creati via moduli (non e' un bug del builder).
- Non provato: fine del buff ("Cast done / cancel"), reset a nuovo turno, Psi Burst/Psi Strikes.

## Exemplar (ripresa, 3 ikon + epiteto Brave)
- OK: modale (Overview/Ikons/Divine Spark/Feats), tre ikon scelti dal piano; Divine Spark: "put the spark in" Skin Hard as Horn + attunement Slashing -> resistenza slashing 5 (meta' livello) in character.resistances; "Spark Transcendence" -> sparkCastOut=true e la resistenza sparisce (epithetReady=true). Nessun errore console.
- Non provato: Mated Birds (feat non trovato per nome), Twin Stars, Shift Spark, tick "used".

## Champion (ripresa)
- Sacrifice Armor: card nel tab Reaction compare solo con armatura equipaggiata (livello 2 -> riduzione 4); "Use" imposta sacrificedArmorId (armatura Broken), "Repair" lo toglie. Il CA non e' cambiato (24) ma il mio equip programmatico non applicava l'armatura (itemBonus 0): NON VERIFICABILE l'effetto numerico dell'armatura rotta.
- Instrument of Zeal: nessuna UI/toggle trovata nel modale; solo nel plan (non provato).

## Necromancer (ripresa, Puppeteer + Bone, L10)
- OK: modale (Overview/Grave spells/Thralls/Feats): Create Thrall +3 (rango 5) -> necromancerData.thralls 3; Inevitable Return (reaction) 1/1 -> 0/1 e crea +1 thrall; "New turn" riporta a 1/1; Refocus +1 PF (0->1); Clear all svuota. Velocita thrall 20 ft (base 15 + 5 Bone) coerente. Slot: L19 9o rango 2 slot e 10o rango 1 (Epitaph, audit coerente).

## Druid (ripresa)
- OK: Order Animal -> tab Wild Shape disabilitato (corretto: solo ordine Untamed/feat). Con Untamed Order: tab Wild Shape (2 forme: Pest Form, Animal Form), "Take the form" attiva "End the form"; nessun cambiamento numerico (CA/velocita'/PF invariati): by design, il modale dice che le statistiche sono nella descrizione dell'incantesimo. Companion tab: "Not chosen" finche' non scelto nel piano.

## Oracle (ripresa, L20, mystery Flames)
- Divine Access e Mysterious Resolve sono class feature (non talenti): Divine Access mostra nel tab Feats un select deity (salva oracleChoices.divineAccessDeityId); Diverse Mystery e Paradoxical Mystery (talenti aggiunti): select di rivelazioni di altri misteri -> aggiunti a spellcasting.focusSpells (2 entry in piu'), rimossi azzerando il select. Situational effects mostra gli effetti "Cursebound" (Diverse Mystery weakness/-1 TS ecc.) dietro toggle "Cursebound" off. Nessun errore console.
- Non provato: Mysterious Resolve (modificatore degrado successo->critico sul TS Volonta').

## Thaumaturge (ripresa)
- **BUG MEDIUM (preesistente)**: il selettore "Implement — Choice" del piano offre 10 implementi (senza Shield) mentre il tab Implements del modale ne elenca 11 e l'audit/test presuppongono Shield (Shield Block concesso con lo scudo, ensureThaumaturgeShieldBlock). Causa: src/data/classSpecializations.ts:1292 THAUMATURGE_IMPLEMENTS non importa class-features/shield.json (esiste); mai importato (git log -S shieldData vuoto, dal commit 0661022be), quindi NON e' regressione dei fix recenti. Effetto: Shield Block da implemento Shield non raggiungibile come primo implemento (forse solo tramite Second/Third Implement).

## Ranger / Magus (ripresa, smoke)
- Ranger (Precision): modale ok, testo coerente (1d8 -> 2d8 a L11); Hunt Prey toggle gia' provato. LOW i18n: "Precision (Precisione)" in EN. Tab Companion mostra il contenuto dell'edge (nessun compagno).
- Magus (Inexorable Iron): tab Spellstrike mostra solo "Charged" senza pulsanti (la carica si gestisce altrove); slot a tabella corretta (10: 2 per rango fino al 5).
## RIPRESA 4 (coord-ripresa-3)
- Cleric: OK lancio Miraculous Possibility (rango 3 idx0: browser -> "+ Cast" -> slot espeso, spellId registrato, slot r3 used 1); Long Rest svuota lo slot ma mantiene la designazione. Divine Font a L20: rango 9 con 6 slot "solo Heal". Non trovato "Hands" come UI separata.
- Alchemist: OK Advanced Alchemy con formule note (Daily Items 1/4, quantita' +/-); OK Quick Alchemy: con risorsa "Versatile Vials" 10/10 il pulsante spende 1 fiala (9/10) e "Create x1" mette l'oggetto in equipment con quickAlchemy=true. OK mutageni Remaster (checkbox nel modale, tier selezionabile): Bestial Ath +2 / Acro -2 / Ref -2; Juggernaut Fort +2 / Will -2 / Perc -2 / 10 PF temporanei; Quicksilver Acro +2 / Ref +2 / Fort -2 / Velocita' 35 / PF 88->78; spenti i numeri tornano (PF persi restano come da testo). 
  - NUOVO LOW (UX): senza risorsa "Versatile Vials" il modale dice "Add the Versatile Vials resource from the Resources panel" (non e' creata in automatico).
  - NUOVO LOW (i18n/placeholder): bottoni "Create x1 (spends {n} vial)" / "Create x2 (spends {n} vial)" con {n} non sostituito.
- Psychic: OK Inertial Barrier: "Cast done / cancel" NON rimuove il buff (resta in buffs/resistenze): si toglie con la X "Remove" nel pannello buff (resistenza sparisce) o col Long Rest (buffs [] e res []). Mental Balm: amp 1 PF -> "Status bonus to Will vs emotion: +2" -> "Apply to me" aggiunge il buff "Mental Balm" (nessun numero sulla scheda: e' un modificatore opzionale sul TS). NUOVO LOW: "Cast done / cancel" non annulla neppure l'amp preparato (FP gia' speso) ne' i buff applicati: etichetta fuorviante.
- Oracle (L20): Mysterious Resolve/Greater: voci "+0 Untyped – Will (Mysterious Resolve)" nei modificatori opzionali (3 per la Greater); l'etichetta non mostra la nota di grado (successo->critico) (LOW, da verificare nel tiro). **NUOVO MEDIUM/LOW**: gli effetti situazionali di Diverse Mystery sono duplicati (la stessa riga "Weakness Spells 2 (Diverse Mystery…)" compare 6 volte, con altri blocchi ripetuti + toggle "Used Diverse Mystery") anche dopo aver azzerato la scelta della rivelazione.

## RIPRESA 4 — parte 2
- Animist: OK. Il picker delle apparizioni lavora su stato locale e salva col pulsante "Save" (boundApparitions + primaryApparition); dopo il salvataggio spellcasting.apparitionEntry ha slot 1:2 2:2 3:1 (L5) e 10 incantesimi noti.
- Magus: OK Arcane Cascade: toggle -> danno "1d4+2 bludgeoning +2 force" e resistenza condizionale 2 (spell damage); Spellstrike nel modale e' solo l'etichetta "Charged" (nessun pulsante, non verificabile).
- Summoner: OK Refocus dal Rest modal (PF 0->1). **NUOVO LOW/MEDIUM (da verificare)**: nel tab Focus Spells compare solo "Evolution Surge" mentre character.spellcasting.focusSpells contiene anche Boost Eidolon (HStu2Yhw3iQER9tY): l'incantesimo-link base non e' elencato/lanciabile in UI.
- Export/Import via UI (Menu > Export as JSON / Import from JSON): OK con Exemplar (3 ikon, level, feats conservati; PG importato presente dopo ricaricamento, nessun errore console).
- Mobile 375x812 (tutte le altre classi): OK, nessun overflow orizzontale e il modale classe si apre senza errori (Cleric, Ranger, Alchemist, Animist, Magus, Summoner, Druid, Necromancer, Thaumaturge, Champion, Psychic, Exemplar, Oracle); lo schermo mobile ha la tab bar come div (gia' noto LOW).
- Ancora NON provato: Bonded Focus del Wizard con pool>1 (il Wizard di test ha pool max 1: serve piu' di un incantesimo focus), Psi Burst/Strikes (nessuna UI trovata), Font/Hands del Cleric come controlli separati (Hands non trovato; Font verificato solo come slot), Spellstrike effettivo del Magus, effetto del degrado Mysterious Resolve nel tiro, Instrument of Zeal/Slaughter del Champion e Mated Birds dell'Exemplar (feat non trovati per nome).

## RIPRESA 5 (dopo merge di integrazione/fix-classi 9e7c82cb; dev server su :5190, PG di test ricreati)
### A) Verifica dei fix — OK
- Oracle senza Mystery: il modale si apre ("No Mystery selected"), nessun errore console (OK, fix confermato).
- Thaumaturge: il selettore del primo implemento ora ha 11 voci con Shield (EN e IT). NUOVO LOW: in IT i nomi degli implementi restano in inglese (Amulet, Bell, Shield…), anche se il titolo e' "Strumento — Scelta".
- Alchemist: nessun mutageno legacy (il tab Mutagens spiega che Brawn/Brains/… sono pre-Remaster; i Remaster sono toggle); Quick Alchemy senza `{n}` in EN ("Create ×1 (spends 1 vial)") e IT. NUOVO LOW (IT/EN): pluralizzazione errata "spende 1 fiale" / "spends 2 vial".
- Sorcerer: Blood Magic tradotto ("Blood Magic active (1 round)" EN; "Magia del Sangue attiva (1 round)" IT).
- Wizard L20: Spell Combination con pulsante "Cast both": una sola riga slot rango 3, used 1/4, entrambe le magie restano e lo slot si espende.
- Oracle L20 con Mystery Flames: nessuna riga duplicata di Diverse Mystery; Mysterious Resolve/Greater mostrano la nota di grado ("a success on this save becomes a critical success – Will", "a critical failure … becomes a failure", "half damage on failure").
- Psychic: etichette "Cast done (close the amp; buffs applied to me stay until removed)" EN e "Lancio fatto (chiudi l'amp; i bonus applicati a me restano finché non li rimuovi)" IT; in IT c'e' anche "Termina il bonus dell'amp su di me"; il pulsante Remove (X) del pannello buff toglie buff e resistenza (res [] dopo la rimozione).
- Summoner: Boost Eidolon e' sotto "Focus Cantrips" (EN) / "Trucchetti di focalizzazione: Potenziare Eidolon" (IT); nomi eidolon per lingua corretti ("Angel Eidolon" / "Eidolon Angelo"). NUOVO LOW: la descrizione dell'eidolon in IT resta in inglese (testo Foundry).
### A) NUOVO BUG (MEDIUM, probabilmente preesistente) — Sorcerer, Crossblooded Evolution
- Scegliendo il secondo lignaggio dal piano ("Crossblooded Evolution — Choice" = Draconic) il feat salva `choiceMap: {"crossblooded-evolution_bloodline_0": "draconic"}`, ma `getSecondaryBloodline` (src/utils/sorcererCrossblood.ts:~40) legge `map.bloodline` oppure una chiave che termina con `_bloodline`: la chiave reale termina con `_bloodline_0`, quindi ritorna undefined. Conseguenze verificate: con primario Aberrant + secondario Draconic compare solo "+2 Status – Will" (nessun "Scaly Hide" +1 CA del Draconic), nessuno slot figlio per l'esemplare ('secondaryExemplar'), nessun dono/Greater Crossblooded. Riproduzione: Sorcerer L10 + talento Crossblooded Evolution, piano livello 8 > scegli Draconic; in console `getSecondaryBloodline(character)` -> undefined.
### B) Mobile 375x812 su tutte le 15 classi
- OK: nessun overflow orizzontale; il modale classe si apre senza errori in console e senza elementi fuori viewport (Wizard, Sorcerer, Summoner, Cleric, Ranger, Alchemist, Animist, Magus, Druid, Necromancer, Thaumaturge, Champion, Psychic, Exemplar, Oracle).
- LOW (persiste): il contenuto del modale e' in un riquadro interno scrollabile alto ~490px dentro un contenitore da 670px (in Alchemist: contenitore interno 89..576 su viewport 812), quindi resta ~170px di spazio vuoto sotto e si vede una sola scheda alla volta; le tab sono impilate in verticale e occupano ~250px. Non e' clippato (scroll interno funziona) ma poco sfruttato.
### C) Non provato prima — esito
- Magus Spellstrike: OK. Imparata Acid Splash, nella riga Spellstrike (tab Weapons) il select offre "Acid Splash (rank 5)"; selezionandola `magusSpellstrike = {isCharged:true, selectedSpell:{...,rank:5}}` e compaiono le note ("Spell attack roll…", "Using the damage dice spends the charge…", "Counts as two attacks for MAP"). Non provato: il tiro dei dadi (WebGL non renderizza in headless) e quindi lo scarico effettivo.
- Wizard Bonded Focus con pool>1: NON PROVABILE senza modificare codice/dati: aggiungendo Advanced School Spell (focusSpells 2) la riserva resta max 1 (non c'e' una seconda fonte di PF focus per questo PG); l'effetto di hasBondedFocusActive in RestModal (riempie la riserva) e' indistinguibile con pool 1.
- Ancora non provato: Psi Burst/Strikes (nessuna UI trovata), Mated Birds/Instrument of Zeal/Slaughter (talenti non trovati per nome), Hands del Cleric, effetto numerico di Sacrifice Armor (equip programmatico dell'armatura non applicato), Spellstrike con tiro reale.

## RIPRESA 6 (verifica fix su `integrazione/fix-classi` c7b0ad56)

Merge nel worktree (0f403897), dev server nuovo su porta 5192, personaggi di test ricreati. Desktop 1366x768 (EN + IT dove indicato) e mobile 375x812. **Nessun bug nuovo. Tutti e tre i fix confermati.**

1. **Sorcerer Crossblooded: OK.**
   - Con primario Aberrant e secondario Draconic scelto dal piano (`choiceMap` `crossblooded-evolution_bloodline_0`), `getSecondaryBloodline` ora restituisce `draconic`.
   - Nel pannello situazionale compaiono i due modificatori opzionali: «+2 Status – Will» (Aberrant) e «+1 Status – AC» (Scaly Hide del Draconic).
   - Appare lo slot «Draconic exemplar / genie type / elemental influence». Scelto «Arcane», viene salvato in `secondaryExemplar` e `getSecondaryExemplar` lo restituisce.
   - Secondo caso, Aberrant + Angelic: compaiono «+2 Will» e «+1 Status – tutti i TS». Non ho controllato il testo di Blood Magic dell'Angelic sui manuali.
   - Greater Crossblooded (livello 18): compaiono le 3 scelte «Choice 1/2/3». Le opzioni sono i Doni draconici (Shield, Fear, Blazing Bolt, Haste, Fly…). Scelto Fear, `getCrossbloodGiftPicks` lo restituisce (rango 1) e Fear compare nel repertorio.
   - Nessun errore in console.
2. **Alchemist Quick Alchemy, plurali: OK.**
   - EN: «Quick Alchemy: spend 1 vial», «Double Brew: spend 2 vials», «Create ×1 (spends 1 vial)», «Create ×2 (spends 2 vials)».
   - IT: «Alchimia Rapida: spendi 1 fiala», «Doppia Miscela: spendi 2 fiale», «Crea ×1 (spende 1 fiala)», «Crea ×2 (spende 2 fiale)».
   - Il blocco compare solo dopo aver scelto un Campo di Ricerca (di test: Bomber). Senza campo c'è il messaggio «No Research Field selected», comportamento già noto e voluto.
3. **Thaumaturge IT: OK.**
   - Il selettore «Strumento — Scelta» elenca in italiano: Amuleto, Campana, Incensiere, Calice, Lanterna, Specchio, Regalia, Scudo, Tomo, Bacchetta, Arma.
   - EN invariato: Amulet, Bell, Censer, Chalice, Lantern, Mirror, Regalia, Shield, Tome, Wand, Weapon.
4. **Smoke mobile 375x812** su Sorcerer, Alchemist, Thaumaturge: la scheda non ha overflow orizzontale, il modale «Class features» si apre e non ci sono errori in console. Il difetto di layout LOW già noto (spazio vuoto sotto il contenuto del modale) resta invariato.

Non provato in questa ripresa: l'elenco già presente in RIPRESA 5 (Spellstrike con tiro dadi, Bonded Focus con pool > 1, Psi Burst/Strikes, Mated Birds, Instrument of Zeal/Slaughter, Hands of the Cleric, Sacrifice Armor).

## RIPRESA 7 (prima parte: Runesmith, Commander, Bard, Kineticist, Investigator, Monk, Barbarian, Inventor)

Branch `integrazione/fix-classi` c7b0ad56 (già nel worktree), dev server su porta 5192, PG L10 per classe (nessun L20: non provato, vedi sotto). EN prima, poi IT. Nessuna modifica al codice.

### Esito per classe
- **Apertura modale (EN e IT), console senza errori, nessuna chiave di traduzione mancante (BADKEYS vuoto):** OK per tutte e 8. Il Bard non ha un modale di classe (mostra «No special mechanics for this class», comportamento voluto): composizioni e Muse stanno nella scheda (tab Spells > Focus Spells).
- **Cambio livello 10 → 6 → 10 dal pulsante −/+:** OK per tutte e 8. Talenti, scelte (`choiceMap`) e dati di classe identici all'andata e al ritorno.
- **Mobile 375x812:** OK per tutte e 8. Nessun overflow orizzontale, il modale «Class features» si apre, console pulita.
- **Runesmith: OK.** Repertorio (Aggiungi), Incidi, Traccia, Invoca (output «5d8 fire, basic Fortitude vs DC 24»), Dissolvi e il diacritico (Etch disabilitato finché non c'è la runa base incisa) funzionano. Lo stato persiste al reload.
- **Commander: OK.** Pianta/Ritira stendardo, contatore Drilled Reactions (+/−, «New round» lo azzera) e toggle situazionale «Commander's Banner» (+1 status Will, opzionale sul tiro). Il numero statico del TS non cambia: è un modificatore opzionale sul tiro, non verificabile senza dadi (WebGL assente in headless).
- **Kineticist: OK.** Gate singolo → scelta elemento (Fire) → junction «Impulse junction: Fire»; i talenti impulso compaiono in Impulses e nel piano. Gate's Threshold offre «Expand the Portal / Fork the Path».
- **Investigator: OK.** Con la metodologia scelta compare il toggle situazionale «Pursue a Lead» (+2 circostanza Perception/Skill). Devise a Stratagem e Strategic Strike sono nel piano e in Actions.
- **Barbarian: OK.** Con Dragon Instinct: Start Rage → PF temporanei 10 (tolti con Stop Rage), `activeRage` impostato e tolto. La scelta del tipo di drago (Cinder) aggiunge la resistenza fire 3 accanto a piercing 3, entrambe marcate «situational». Il toggle «Draconic rage» (nella tab Actions) porta il danno a +4 fire su un'arma agile (8 dimezzato). A livello 10 il valore corretto è 8 (Player Core 2, Draconic Rage: 4→8 al 7°).
- **Inventor: OK.** Innovazione Armor: Overdrive situazionale (+2 danno, successo e critico), casella «Innovation malfunctioning» salvata in `activeToggles`.

### BUG nuovi
1. **MEDIUM — Bard con Muse Maestro: il pool Focus è 2 invece di 1.**
   - `calculateMaxFocusPoints` dà +1 come bonus di classe (`focusCalculator.ts:215-218`) e un altro +1 perché il talento concesso `lingering-composition` conta come talento Focus (`focusCalculator.ts:227-244`).
   - Verificato nel browser: `focusPool.max` = 2. Provando la funzione con `feats: []` il risultato è 1; con `classSpecializationId` vuoto resta 2.
   - Il Bard dovrebbe avere 1 PF (la Muse concede Lingering Composition, che è la fonte del pool).
2. **MEDIUM — Monk, Crane Stance: il +1 circostanza alla CA non viene applicato.**
   - Con la postura attiva la CA resta 24 (identica a postura disattivata), senza voce nel pannello situazionale.
   - Il testo Foundry mostrato nel modale dice «+1 circumstance bonus to AC», mentre `monkStances.ts:121-124` descrive il +1 solo «against attacks of opportunity»: i due testi non coincidono.
   - Causa probabile: nessun bonus di postura alla CA in `characterRecalculator` né in `situationalToggles.ts:96`.
3. **LOW — Barbarian, tab Abilities in EN: nomi e descrizioni di tutti gli istinti in italiano** («Istinto Animale», «La tua furia è bestiale…»). La fonte probabile sono le stringhe hard-coded in `barbarianTotems.ts` (ad es. riga 61).
4. **LOW — Barbarian, tab Rage: l'etichetta «Instinct dragon» / «Not chosen» non è localizzata** (usa lo slug grezzo).
5. **LOW — Inventor: con «Innovation malfunctioning» attivo le voci situazionali di Overdrive restano offerte** (Overdrive è un'azione instabile, che dovrebbe essere bloccata). In più, nella voce «Overdrive (critical success)» la riga «+2 Untyped – Strike damage (Overdrive)» è duplicata.
6. **LOW — Italiano ancora in inglese:**
   - Investigator: descrizioni delle metodologie.
   - Inventor: «Area: 5/10-foot emanation (choose)», «Rune Capacity (liv. 15)», «Innovazione Radicale (Level 7)».
   - Runesmith: nomi e descrizioni delle rune («Atryl, Rune of Fire»).

### Note, non bug
- Investigator Alchemical Sciences: il testo promette fiale versatili pari al mod. Int, ma non viene creata alcuna risorsa (`customResources` vuoto). Da confermare se è voluto.
- Kineticist: l'avviso React «two children with the same key» è un artefatto del test (talenti aggiunti più volte via script), non un bug.

### NON provato
- Livello 20 (nessun PG L20 creato in questa parte).
- Commander: preparazione delle tattiche (folio vuoto), compagni.
- Bard: lancio di Inspire/Courageous Anthem e Muse con dadi.
- Kineticist: Elemental Blast con dadi, Overflow e Gate's Threshold scelto.
- Monk: Flurry e spesa dei PF Qi (pool 0 senza talenti Qi).
- Investigator: Devise a Stratagem con tiro.
- Inventor: Explode con tiro.
- Barbarian: danni reali sui tiri.
- Esporta/importa JSON per classe.

### RIPRESA 7, seconda parte (L20, export/import, tattiche, Kineticist, Qi)
Nessun bug nuovo in questa parte.
- **L20 su tutte e 8 le classi:** il modale si apre senza errori e i numeri seguono il livello. Runesmith: Runic Optimization 4/6/8. Inventor: Overdrive Tier 4, Explode 20d6, extra damage half Int +3 / Int +3. Kineticist: Class DC 38, quattro scelte di Threshold (Lv. 5/9/13/17). Monk: Incredible Movement +30 ft. Commander: Tactics (…/6) contro il 4 del L10. Il rapporto HP/PF coincide con il livello (es. 168 HP, 208 HP per il Monk).
- **Export/import JSON (round-trip in pagina con `isCharacterLike` + `prepareImportedCharacter`)**, verificato per tutte e 8: l'unica differenza rispetto all'originale sono `id` e `updatedAt`. Livello, talenti e dati di classe sono identici. Non ho provato il selettore di file reale.
- **Commander, tattiche:** dal piano «Basic Tactics» si scelgono due tattiche (Defensive Retreat, Gather to Me!). Risultano in `character.tactics.known/prepared` e nel modale come «Tactics (2/6)» con i segni ✓. Osservazione: `commanderTactics.preparedTactics` resta `[]`, mentre `tactics.prepared` ha 2 elementi. Il modale legge `tactics`, quindi nessun effetto visibile; da tenere presente se altro codice legge `commanderTactics.preparedTactics`.
- **Kineticist:** «Fork the Path» (Lv. 5) crea il figlio «New Element: Not chosen», e compare il promemoria «Fire impulse junction: increase the damage die size…». Il pannello situazionale è vuoto.
- **Monk:** il talento «Qi Spells» porta il pool Focus a 0/1 e il modale mostra la voce «Qi Spells». Non ho trovato un elenco di incantesimi Qi in scheda (il tab Spells del Monk non è risultato selezionabile con lo script): non provato.
- **Ancora non provato:** tiri con dadi (WebGL assente in headless), Overflow del Kineticist, Spesa dei PF Qi, selettore file reale per l'import.

## RIPRESA 8 (verifica fix del giro 7, `integrazione/fix-classi` 4e98b9c1)

Merge nel worktree (26bec7a8), dev server nuovo su porta 5193, PG L10 ricreati. EN + IT, mobile 375x812. **Un bug resta aperto (Monk: CA con le posture); gli altri fix sono confermati.**

1. **Bard Maestro, pool Focus: OK.** `focusPool.max` = 1 (era 2). Aggiungendo talenti, il pool sale solo con un secondo talento focus: «Hymn of Healing» → 2. «Song of Strength», «Dirge of Doom» e «Rallying Anthem» sono composizioni-trucchetto e lasciano il pool a 1, coerente con le regole.
2. **Monk: KO sulla CA, OK sul resto.**
   - **BUG, MEDIUM, ancora aperto:** attivando Crane Stance dal modale la CA resta 24 (identica con postura spenta). Provata anche Mountain Stance (+4 bonus di oggetto, Dex cap +0, testo nel modale): CA ancora 24. Ricalcolando in pagina con `activeMonkStance` impostato (nessuna, crane, mountain) `recalculateCharacter` restituisce lo stesso `armorClass` e `calculateACWithABP` dà sempre 24; il pannello situazionale è vuoto.
   - La descrizione corretta è confermata (+1 circostanza alla CA, Strike colpi ala della gru 1d6): in scheda compare «1d6+2 bludgeoning». Il diff del fix tocca solo i testi e il dado in `monkStances.ts:121-128`, non il calcolo della CA.
3. **Barbarian: OK.**
   - Tab Abilities: gli istinti ora sono nella lingua dell'UI («Animal Instinct… Your rage is bestial» in EN, «Istinto Animale… La tua furia è bestiale» in IT).
   - Tab Rage: etichetta «Rage damage type: Instinct dragon» (IT «Tipo di danno della Furia: Drago dell'istinto»), «Not chosen» / «Non scelto» e select con tipi localizzati «Adamantine (Bludgeoning)» / «Adamantine (Contundente)».
   - Residui LOW: in IT «Istinto Del Drago» con D maiuscola, «1 Action» non tradotto, nella Overview «Resistenze: piercing» e «Tipo: dragon» come slug grezzi.
4. **Inventor: OK, con una nota.**
   - Con «Innovation malfunctioning» attivo, **tutte** le voci «Overdrive (success / critical success)» spariscono dal pannello situazionale (EN e IT: nessuna voce offerta, nessuna riga bloccata/grigia). Disattivando la casella tornano. La riga duplicata «+2 Untyped – Strike damage (Overdrive)» nel critico non c'è più.
   - Nota: il modale non segnala il blocco («Overdrive Available ✓» resta invariato). Da valutare se serve un messaggio esplicito.
5. **IT:**
   - Inventor: Esplodi «Area: emanazione di 5/10 piedi (a scelta)»; «Innovazione Radicale (liv. 7)»; tab Innovazione con modifiche tradotte («Oscillatore Armonico», «Reattanza Metallica», …). Residui LOW: nella Overview il blocco «Modifiche Iniziali» resta in inglese («Harmonic Oscillator», …); «half Int +2»; il tab Talenti mostra gli id grezzi «shield-block / inventor».
   - Investigator: descrizioni delle metodologie tradotte («Scienze Alchemiche… Durante i preparativi giornalieri puoi creare fiale versatili…»). Residuo LOW: etichette «CRAFTING / MEDICINE / DIPLOMACY».
   - Runesmith: nomi delle rune tradotti («Atryl, Runa del Fuoco») e diacritici («En-, Runa Diacritica dell'Espansione … [diacritico]»). Residuo LOW: la descrizione dell'effetto resta in inglese («1d8 fire, basic Fortitude; dazzled 1 round…»).
6. **Mobile 375x812** su Bard, Monk, Barbarian, Inventor: nessun overflow orizzontale, il modale si apre, console pulita.

Bug nuovo oltre a quello della CA del Monk: nessuno. Non provato: tiri con dadi.

## RIPRESA 9 (verifica fix su `integrazione/fix-classi` 013812a4)

Merge nel worktree (31815433), dev server su porta 5194, PG ricreati (Monk con i talenti posture). EN + IT, mobile 375x812. **Nessun bug nuovo; il bug della CA del Monk è chiuso.** Il mio errore del giro precedente era di test (postura impostata senza talento).

1. **Monk, posture con talento: OK.** CA letta nella scheda (valore sopra «AC»), base 24 senza postura, Dex 10:
   - Crane Stance → **25** (+1 circostanza), Velocità 40 ft invariata.
   - Mountain Stance → **28** (+4 oggetto), Velocità **35 ft** (−5).
   - Rain of Embers Stance → **25** (+1 status), resistenza fire 5 (metà livello 10) aggiunta in `resistances`.
   - Reflective Ripple Stance e Stumbling Stance → **24**, Velocità 40 ft (nessun modificatore).
   - Disattivando la postura la CA torna a 24. Wolf Stance senza il talento: la carta non si attiva (`activeMonkStance` resta vuoto) e 12 carte mostrano il badge «Requires the feat» (IT «Richiede il talento»).
   - Il modale coincide con la scheda: carta Crane «+1 AC (circumstance)»; Overview Mountain «AC BONUS +4 (item), DEX CAP +0, SPEED −5 feet» (IT «BONUS CA +4 (oggetto), CAP DES +0, VELOCITÀ −5 piedi»).
   - **Non verificabile:** il Dex cap 0 con modificatore di Destrezza positivo. Impostando Dex 18 in pagina, `recalculateCharacter` riporta le caratteristiche a quelle dei boost del PG (CA invariata 24), quindi il caso non è riproducibile senza rifare i boost.
   - LOW (IT): il testo Foundry della Mountain dice «ridotte di 1,5 metri» mentre la tabella sotto dice «−5 piedi».
2. **Inventor, malfunzionamento + Overdrive: OK come richiesto.** Con «Innovation malfunctioning» attivo (EN) / «Innovazione guasta» (IT) restano offerte «Overdrive (critical success)» e «Overdrive (success)» (IT «Sovraccarico (successo critico)» / «(successo)»), una sola riga «+2 Untyped – Strike damage (Overdrive)» ciascuna, identiche a malfunzionamento spento. Nessuna voce bloccata o grigia.
3. **Barbarian EN/IT: OK.**
   - IT: «Istinto del Drago» senza maiuscole spurie (tab e titolo), «1 Azione», Overview con «Resistenze: Perforante» e «Tipo di danno della Furia: tipo dell'arma».
   - EN: «Resistances: Piercing», «Rage damage type: weapon type».
   - Nessuno slug grezzo.
   - Nota LOW: nella tab Rage l'etichetta EN resta «Rage damage type / Instinct dragon».
4. **Mobile 375x812** Monk e Barbarian: nessun overflow, modale aperto, console pulita.

Non provato: tiri con dadi.

## RIPRESA 10 (Kineticist: card Elemental Blast, `integrazione/fix-classi` 3dee597b)

Merge nel worktree (ac266c78), dev server su porta 5195. Cinque PG Kineticist con gate singolo, uno per elemento (Air, Fire, Earth, Metal, Wood), L10. La card è nel tab «Impulses» (EN) / «Impulsi» (IT); su mobile è nel tab «OFFENSE». Talenti aggiunti via script a livello pari al loro livello di acquisizione.

**Sintesi: 1 bug nuovo (MEDIUM), 1 bug nuovo (LOW), 1 residuo di traduzione. Il resto è confermato.**

### Confermato
- **(a) Senza talenti:** su tutti e 5 gli elementi compare solo «Melee». Non c'è Agile, né tipo extra, né Consume Power, Tempest's Fury, Ignite the Sun, Rebirth, Furnace Form, Alloy Flesh o Living Bonfire. Il select «Damage type» di Air, Earth, Metal, Wood mostra solo i due tipi nativi dell'elemento (Air Electricity/Slashing, Earth Bludgeoning/Piercing, Metal Piercing/Slashing, Wood Bludgeoning/Vitality). Fire ha un solo tipo, quindi nessun select. Corrisponde alla tabella base in `kineticistBlast.ts:6-14`.
- **(b) Con il talento a livello ≤ PG l'opzione compare e cambia il danno:**
  - Fire L10 con Weapon Infusion + Versatile Blasts: compaiono «Agile» e il tipo «Cold». Agile non cambia il danno, perché influisce solo sull'attacco.
  - Fire L12 con Furnace Form: compare l'opzione, 3d6 → 4d6 se attiva.
  - Fire L18 con Ignite the Sun: 5d6 → 5d6+1d6; Furnace Form 6d6.
  - Metal L14: Alloy Flesh 4d8 → 5d8; Consume Power 4d8 → 4d8+7 (metà livello).
  - Wood L14 con Living Bonfire: 4d8 → 4d8+3d6.
  - Earth L18 con Rebirth in Living Stone: 5d8 → 5d8+1d10.
- **(c) Talento di livello superiore al PG:** Furnace Form (L12) e Ignite the Sun (L18) aggiunti a un PG L10 non compaiono. Con il PG a L12 compare Furnace Form (non Ignite). Furnace Form attivo a L12 (4d6) → livello 10: l'opzione sparisce e il danno torna a 3d6 → livello 12: l'opzione torna attiva (4d6). `character.feats` resta a 5 elementi in tutti i passaggi.
- **(d) Per elemento:** i talenti di un altro elemento non compaiono. Verificato: Furnace Form e Alloy Flesh su Air; Living Bonfire su Metal e Earth; Consume Power su Wood.
- **(e) IT:** «Tipo di danno / Corpo a corpo / Consuma Potere / Esplosione Elementale». **Mobile 375x812** (tab OFFENSE): le opzioni stanno tra x=36 e x=328, senza overflow orizzontale e senza errori in console.

### BUG nuovi
1. **MEDIUM — Air: l'opzione «Crowned in Tempest's Fury» (L18) non compare mai.**
   - Lo slug in `kineticistBlast.ts:40` è `crowned-in-tempests-fury` (senza apostrofo). Il talento reale ha slug `crowned-in-tempest's-fury` (con apostrofo) e rawId `8iHpUB0bYaHh86Kk`.
   - Sulla scheda aperta il PG L18 con il talento aggiunto non mostra l'opzione. Anche reimpostando `featId` al rawId, `migrateFeatIds` lo riscrive subito nello slug con apostrofo, che non coincide.
   - Verificato in browser: `stored` = `crowned-in-tempest's-fury`, opzioni = solo «Damage type» e «Melee».
2. **LOW — la card «Elemental Blast» compare due volte** nel tab Impulses, dentro «Base Actions», identica, anche con un solo elemento (Metal). Su mobile il duplicato è nello stesso tab OFFENSE.

### Residui LOW (traduzione)
- In IT le etichette «Alloy Flesh», «Ignite the Sun», «Furnace Form» restano in inglese (hard-coded).

### RIPRESA 10, aggiunta: livello a cui il talento è SELEZIONATO (`character.feats[].level`)
Talento di livello basso selezionato in uno slot di livello alto (impostato `feats[].level = 10` in pagina), poi cambio livello del PG con −/+: **OK, nessun bug.** L'opzione segue il livello di selezione, non il livello minimo del talento.
- **KinWood, Living Bonfire (livello minimo 4) selezionato a L10:** PG a 14 → compare «Living Bonfire»; 10 → compare; 9, 5, 4, 5, 9 → NON compare; di nuovo 10 e 12 → ricompare.
- **KinFire, Weapon Infusion (livello minimo 1) selezionato a L10:** PG a 14 e 10 → compare «Agile»; 9, 5, 4, 5, 9 → NON compare; 10 e 12 → ricompare. «Furnace Form» (selezionato a L12) segue lo stesso schema: presente a 14 e 12, assente a 10 e sotto. Il tipo extra «Cold» resta, perché Versatile Blasts è ancora selezionato a L1.
- In tutti i passaggi `character.feats` resta di 3 voci (Wood) / 6 voci (Fire), con `level` invariato (`living-bonfire@10`, `weapon-infusion@10`); nessun talento perso, console senza errori.

## RIPRESA 11 (Kineticist, verifica fix e2ccc146)

Merge di `integrazione/fix-classi` (HEAD e2ccc146) nel worktree, dev server fresco (porta 5196), personaggi di test copiati dal profilo precedente. Console pulita in tutti i test.

1. **Air L18 con Crowned in Tempest's Fury: OK.** Il talento è salvato come `crowned-in-tempest's-fury@18`; l'opzione «⚡ Tempest's Fury» compare con PG a L18, sparisce a L17 e ricompare risalendo a L18 (selezione a L18; nessun talento perso). Il bug MEDIUM (slug con apostrofo) è chiuso.
2. **Etichette IT: OK, EN invariate.**

   | EN | IT |
   |---|---|
   | Alloy Flesh | Carne di Lega |
   | Ignite the Sun | Accendere il Sole (verificato su Fire L20 con il talento) |
   | Furnace Form | Forma di Fornace |
   | Tempest's Fury | Furia della Tempesta |
   | Rebirth in Stone | Rinascita nella Pietra |
   | Living Bonfire | Falò Vivente |

   Anche «Tipo di danno», «Corpo a corpo» e «Consuma Potere» sono in italiano; «Agile» coincide in IT.
3. **Mobile 375x812: nessun overflow orizzontale** (pagina scheda con KinAir, KinFire, KinMetal in IT; modale della card Elemental Blast larga 375 senza overflow).
4. **Doppia card Elemental Blast**: voluta (1 azione e 2 azioni), non è un bug; tolta dai residui.

Residui Kineticist: nessun bug aperto. Non testabile in headless: tiri di dado (WebGL), Overflow.

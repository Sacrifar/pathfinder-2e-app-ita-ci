# QA browser classi — giro 2 (2026-11-07) — REPORT PARZIALE

Base: branch integrazione/fix-classi @ e6020ae7 (worktree hungry-poincare-9dfa41, nessuna modifica al codice). Dev server su :5190, Playwright + Chromium in cache, desktop 1366x768, UI IT (EN non ancora ripassata). Un solo browser alla volta. Console: **0 errori** in tutte le sessioni eseguite.

Metodo: PG creati nella pagina con `createEmptyCharacter` + `recalculateCharacter` + `upsertCharacter` (talenti messi a mano nello stato), poi `/sheet/:id`; scelte "da utente" (specializzazione, gruppo armi, privilegio alternativo, acquisto armi, riposo) fatte via UI.
**Limite del metodo**: impostare `classSpecializationId` da codice NON applica i talenti concessi dalla scelta (es. Spellshot Dedication). Quelli sono stati verificati scegliendo la Via via UI (vedi Gunslinger).

Classi/livelli coperti dal survey (tab della scheda + tutti i tab del modale di classe, dump testuale): Rogue (Avenger L1/5/11/15, Thief L11, Mastermind L11, Ruffian L5), Fighter (L1/5/11/17, Warrior of Legend L5/11/15), Guardian (L1/5/11/15/19), Gunslinger (Drifter e Spellshot L5; altre Vie L5 e L1/11/15 lanciate ma NON analizzate), Witch (Spinner of Threads L1/5/11/15, Starless Shadow L5), Swashbuckler (Fencer L1/5/11/15, Battledancer L5; L1/5/15 solo la riga Precise Strike).

## Bug (H/M/L)

Nessun HIGH trovato. Nessun crash.

### MEDIUM
1. **Rogue Avenger: Avenger Dedication data come "Talento libero" al livello 2, il talento di classe di L2 resta libero.** La descrizione del racket dice che la Dedication *è* il talento di classe di 2º livello; il Warrior of Legend invece la blocca nello slot di classe (🔒). Risultato: Avenger ottiene un talento di classe in più.
   Passi: Ladro L5 → scheda → card "Specializzazione — scelta" → Vendicatore → Accetta → piano LIVELLO 2.
   Atteso: TALENTO DI CLASSE = Dedizione del Vendicatore (bloccato). Osservato: TALENTO DI CLASSE "Non selezionato" + TALENTO LIBERO "Dedizione del Vendicatore".
2. **Talenti nei modali Gunslinger e Swashbuckler mostrati come slug grezzi** (tab "Talenti"): `hit-the-dirt!`, `risky-reload`, `disarming-flair`, `antagonize`. Atteso: nome localizzato (come nel Ladro: "Finta Gemella").
3. **Swashbuckler: azioni Bravado come slug grezzi** nei tab Panoramica/Stile/Panache del modale: `create-a-diversion`, `feint`, `Tumble Through` (misto).

### LOW (i18n / UX)
4. Rogue modale (IT): "Abilità: thievery / intimidation, religion" in slug inglesi; riga "Sneak Attack [2d6 precision damage] when striking…" in inglese; "Caratteristiche della classe" (Sneak Attack, Surprise Attack, Rogue's Racket, Deny Advantage, Weapon Tricks, …) in inglese; "Tutti i Feat Rogue / Hai 6 feat Rogue" misto; descrizione racket nel selettore "Specializzazione" in inglese (Thief); il modale Mastermind si intitola "Mente" ma la lista dice "Mente Criminale". L'elenco funzioni del modale Avenger include "Surprise Attack" benché l'Avenger lo perda.
5. Fighter: chip in alto "Battlefield Surveyor +2 CIRCOSTANZA ×" con etichetta grezza `classFeature:Battlefield Surveyor` (da L7+); effetto situazionale "Double Slice Second" (nome EN); typo nel modale "adoptare"; "Bomb" (gruppo armi) non tradotto nel selettore Weapon Mastery; "Dedizione del Guerriero Leggendario" vs "Guerriero della Leggenda".
6. Gunslinger: nome tradotto male "Precisione del Sperone" (è Singular Expertise); nomi deed non tradotti in IT (Reloading Strike, Into the Fray, Finish the Job, Drifter's Wake, Thoughtful Reload, Energy Shot…); "(Via Del Vagabondo)" con maiuscole anomale; scelta abilità Spellshot Dedication in inglese: "DEDIZIONE DEL COLPO MAGICO — TRAINED SKILL (ARCANA IS ALREADY TRAINED BY YOUR WAY)"; la Via si chiama "Spellshot" ma la Dedication "Colpo Magico".
7. Swashbuckler: la card del piano mostra "Fencer" (EN) invece di "Schermitore"; "Finalere Esemplare", "Finalizatore" (refusi); "prowess fisico" in inglese; descrizione di Panache (modale dal piano) in inglese; effetto situazionale Panache elenca "+2 Circostanza – *" (selettore grezzo `*`, da Continuous Flair); etichetta "+5 Stato – Velocità (Stylish Combatant)" non coincide col delta reale (L11: 35 ft senza Panache, 45 con).
8. Guardian: "Spintone Punitivo" (modale) vs "Spinta Punitiva" (lista talenti); descrizione di Intercept Attack rimanda a "il testo dell'azione"; riposo lungo mostra "Slot incantesimo: Tutti gli slot ripristinati" per una classe senza incantesimi.
9. Witch: "Tessitore Di Fili" con "Di" maiuscolo (card "Tessitore di Fili"); modale lezioni: elenco opzioni del piano in inglese ("Lesson of Calamity/Dreams/Elements/Life/Protection/Vengeance") nel selettore "Lezione di Base" mentre il modale classe le ha in italiano; il tab Talenti del modale Witch è un elenco statico (solo Risata Sguaiata ha ✓).
10. Filtri arma "simple / martial / advanced" e dettaglio arma "Categoria simple / Gruppo knife" in inglese nella UI IT.

## Verificato OK
- **Rogue**: Thief aggiunge Des ai danni con arma finesse (pugnale 1d4+4 con Des 18 > For 16); Strong Arm: incremento gittata pugnale 10→20 ft; Sneak Attack 1d6/2d6/3d6/(L15 in dump) come modificatore opzionale su ogni arma con "specializzazione critica (bersaglio impreparato)" al L11; Avenger: Hunt Prey come effetto situazionale (+2 Percezione/Sopravvivenza), Sneak Attack su scimitarra (non finesse → For), Dedizione presente; Mastermind: Minor Magic e "Truffatore Magico" elencati con ✔; Colpitore Furtivo (+1d6 opzionale).
- **Fighter**: Weapon Mastery via UI (gruppo Spade → Spada Corta +15 = master+For); Dueling Parry toggle +2 CA ("una sola arma a una mano, altra mano libera"); Double Slice toggle −2; Lunge, Dazing Blow, Overwhelming Blow presenti nelle Azioni; Warrior of Legend via UI: slot L2 bloccato con la Dedication, Acrobazia/Atletica addestrate, Tenace concesso, debolezza scelta persistita, pulsante "danno maledetto" applica Condannato 2.
- **Guardian**: Punishing Shove = For + rango Atletica·(rango−1) (Atletica master → 10 / crit 20; corretto, la formula non è "For+rango"); Ever Ready: casella manuale, Riposo lungo la azzera; Armatura del Guardiano senza armatura "Richiede armatura media o pesante", con Full Plate: Resistenza 1+metà livello (6 a L11, 10 a L19); Perfect Protection CD 14 (L19); Shield Salvation. Intercept Attack presente come testo.
- **Gunslinger**: Via dello Spellshot selezionabile via UI: Dedication concessa/bloccata, tab "Incantesimi" compare; Drifter/Spellshot: abilità e deed per livello (sblocco 1/9/15 con nota "da tavolo").
- **Witch**: modale con patrono, lezioni, malefici (cantrip + focus hex), pool concentrazione, talenti; tab Incantesimi e Compagni presenti.
- **Swashbuckler**: Panache toggle: danno pugno 1d4+5 → "+4 precisione" a L11, modificatore opzionale "+4d6 −4 Colpo Preciso (Finalizzatore)"; Precise Strike: +2/2d6 (L1), +3/3d6 (L5), +4/4d6 (L11), +5/5d6 (L15) corretti; Vivacious Speed 35/45 ft (L11).
- **Builder-mode** (Fighter+WoL, Witch, Swashbuckler, Guardian L11→1→11): feat identici, specializzazione/WoL/gruppo armi conservati, PF coerenti. (Al L1 il Fighter perde temporaneamente la Dedication concessa, che torna a L11: da grant derivata, OK.)

## NON provato / da completare
- **Rogue**: Minor Magic effettivo (scelta tradizione/trucchetti dal piano, tab Incantesimi, azione Cast a Spell); Eldritch Trickster; Avenger L11/15 con arma divina equipaggiata; scelta divinità dal piano.
- **Fighter**: Overwhelming Blow/Dazing Blow/Lunge solo come presenza nelle Azioni (nessun effetto numerico); Weapon Legend (L13); Fighter L17 solo dump; Flexibility (talenti temporanei) non usata.
- **Guardian**: Intercept Attack come azione cliccabile; Taunt/Provocazione e stanze (stance) non usate; scudo equipaggiato con Shield Block.
- **Gunslinger**: Vie Pistolero/Sniper/Vanguard/Triggerbrand e L1/11/15 (i dump in `out/` esistono ma non sono stati letti); Energy Shot, Ten Paces, One Shot One Kill; ricarica/munizioni.
- **Witch**: scelta lezione dal piano (script `ui10.mjs` interrotto: il selettore è una lista senza `<select>`, il click sulla voce non è stato trovato), effetto lezione su malefici/famiglio, scheda famiglio (tab Compagni), patroni diversi da Spinner of Threads/Starless Shadow, hex Cast.
- **Swashbuckler**: stili diversi da Fencer (solo Battledancer L5 in dump), Finisher, bottone "Simula guadagno Panache".
- Tutta la UI in **inglese**, mobile 375x812, console con UI EN, export/import, dadi/WebGL (esclusi per richiesta).

## Mobile (richiesto dal coordinatore, NON ancora eseguito)
Da fare in una sessione nuova: viewport 375x812 con touch/UA mobile (opzionale tablet 768x1024), per Rogue, Fighter, Guardian (tab Egida), Gunslinger, Witch, Swashbuckler. Verificare: nessuno scroll orizzontale; testo/pulsanti non tagliati o sovrapposti; modali scorrevoli e chiudibili; toggle e caselle (Ever Ready, Panache) cliccabili con dimensioni touch ragionevoli; nessuno spazio vuoto anomalo (già visto un modale mobile con ~170px vuoti). Registrare qui i bug con H/M/L, passi, atteso/osservato, viewport. Nota: `open()` in `lib.mjs` accetta già larghezza/altezza; per il mobile serve anche `isMobile/hasTouch` nel contesto, e il pulsante classe e i tab sono in `MobileCharacterSheet`.

## Come riprendere
Cartella di lavoro (scratchpad, temporanea): `C:\Users\sacri\AppData\Local\Temp\claude\4a3b72d6f8367a42\38744598-7dc4-48be-89d8-33c485a70b01\scratchpad\qa` — `lib.mjs` (open/make/sheet/openClass/dumpModal/addWeapon; `make` accetta `specName`, `deity`, `armor`, `shield`, `extra`, `feats`), `sc1.mjs` (scenari), `survey.mjs`, `ui1..ui10.mjs`, dump in `out/<scenario>_it/`. Dev server: `node node_modules/vite/bin/vite.js --port 5190 --strictPort` dal worktree (il worktree non ha `node_modules`: giunzione verso `C:\Pathbuilder2e Ita\integrazione-fix\node_modules`, non tracciata; creato anche `src/data/generated/pf2e-data.generated.js` con `node scripts/generate-pf2e-data.mjs`, file ignorato da git).

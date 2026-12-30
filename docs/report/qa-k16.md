# QA browser — lotto Fix K16 (solo report)

- Branch/commit: `lavoro/k16-fix` 360c17659 (worktree del coordinatore, nessuna modifica al codice).
- Porta dev server: **5211** (fermato a fine lavoro). Viewport: 1440x900 e 375x812 touch. Chromium 1248 (Playwright 1.64.1, `QA_CHROMIUM_EXE`).
- PG seminati in `localStorage` (non fixture del repo: creati con `createEmptyCharacter` + `recalculateCharacter` da uno script nello scratchpad): `qa-tengu` (Tengu Guerriero L5 con Tengu Feather Fan), `qa-orc` (Orco L3, Orc Warmask), `qa-kash` (Kashrishi L3, Tough Skin), `qa-android` (Androide L5, Emotionless), `qa-clan` (Nano L3, Clan Pistol: serve per la vendita, la Fan non ha prezzo), `qa-heroic` (Tengu Guerriero L10).
- Screenshot in `docs/report/qa-k16/`. I dialoghi `confirm()` sono stati intercettati e letti.

### P1 — Oggetto concesso: etichetta e stato inattivo
- Esito: OK
- Passi: 1) `qa-tengu` L5, tab Equipaggiamento → Tengu Feather Fan in «Pronto» con badge «Concesso da Ventaglio di Piume Tengu», quantità 1. 2) Livello portato a 3 (pulsante «−» a 1440; a 375 via localStorage) → riga a opacità 0,55 con secondo badge «Inattivo (livello 5)»; il `+` è disabilitato, il `−` («Rimuovi oggetto») resta attivo; contatore Investiti 0/10.
- Atteso / osservato: attesi etichette senza sovrapposizione e riga grigia / osservati: a 1440 i badge stanno sulla stessa riga del nome senza toccare quantità (x 742-938 contro 1300+); a 375 il nome e i due badge vanno a capo su tre righe, quantità e pulsanti 44x44 a destra, nessun overflow orizzontale (scrollWidth = innerWidth) e nessuna sovrapposizione.
- Nota: il Tengu Feather Fan non è investibile, quindi «niente investitura» è banalmente vero; l'assenza del pulsante di investitura su un oggetto concesso e investibile e inattivo è coperta solo dal test (`GearPanelGranted.test.tsx`, Orc Warmask), non provata nel browser.
- Screenshot: qa-k16/p1-fan-L5-d.png, p1-fan-L5-m.png, p1-fan-inattivo-d.png, p1-fan-inattivo-m.png
- File sospetto: n.d.
- Gravità: —

### P2 — Conferma alla rimozione/vendita di una voce concessa
- Esito: OK (1440 e 375)
- Passi: 1) `qa-tengu` L5, clic su «−» sulla Fan (quantità 1): `confirm()` con «Concesso da un talento o da un'origine: Ventaglio di Piume Tengu (Ventaglio di Piume Tengu). Se lo elimini, NON ti verrà ridato. Continuare?»; Annulla → la voce resta (1 voce); secondo clic + OK → equipaggiamento vuoto; ricarico la pagina → la Fan NON ricompare (equipaggiamento 0, livello 5). 2) `qa-clan`: Vendita → seleziono «Pistola del Clan» → «+ Aggiungi» → «Vendi»: `confirm()` «… Se lo vendi, NON ti verrà ridato. Continuare?»; Annulla → pistola ancora in inventario e monete invariate (15 mo); OK → pistola venduta, monete 17 mo 5 ma (prezzo dimezzato).
- Atteso / osservato: come da brief / identico, sia a 1440 sia a 375.
- Osservazione di forma (cosmetica): il testo ripete il nome quando oggetto e talento si chiamano uguale («Ventaglio di Piume Tengu (Ventaglio di Piume Tengu)»).
- Screenshot: n.d. (verifica su dialoghi e dati)
- File sospetto: `src/utils/grantedItemsLabels.ts` (solo per la nota cosmetica)
- Gravità: cosmetica

### P3 — Dettaglio e pannello Armi di oggetti inattivi
- Esito: **KO (parziale)**. Dettaglio inventario: OK. Pannello Armi con arma concessa impugnata e poi inattiva: KO.
- Passi: 1) `qa-clan` (Nano L3, Clan Pistol concessa): inventario → dettaglio → «Impugna» → la pistola compare in Armi con badge «Concesso da Pistola del Clan» (+7/+2/−3). 2) Cambio la stirpe in Umano (localStorage + ricarico) per rendere la voce inattiva (talento di stirpe «non valido: stirpe diversa»). 3) Armi: resta SOLO la carta «Pugno»; la pistola non compare. L'inventario non la elenca (le voci impugnate non stanno in Pronto/Indossato): la voce `Clan Pistol` ha `grantedInactive:true, wielded:{hands:1}` nei dati, ma non è visibile né eliminabile da nessun pannello. 4) Variante non impugnata (reseed, stirpe cambiata): dettaglio dell'arma inattiva → «Impugna» spento con tooltip «Oggetto inattivo: non si può impugnare né indossare»; armatura inattiva (`qa-kash`, Tough Skin, stirpe cambiata): «Ripristina» e «Scambia» spenti con lo stesso tooltip. Identico a 1440 e 375 (footer del dettaglio leggibile, nessun taglio).
- Atteso / osservato: atteso (report k16-grantitem-ui, punto 5) «carta grigia con etichetta, tiro d'attacco spento» per l'arma concessa impugnata e poi inattiva / osservato: la carta NON c'è. Causa probabile: `getEquippedStrikeItems` (`src/utils/strikeData.ts:57`) legge `activeEquipment(character.equipment)` (commit dei «lettori») e scarta le voci inattive prima che `WeaponsPanel` le veda; il ramo «carta grigia» del pannello (sessione UI) non viene mai raggiunto. Effetto: arma orfana (nessun modo di rimuoverla finché è inattiva; riappare da sola se la fonte torna valida).
- Non provato: **scudo** inattivo (nei dati non esiste una concessione di scudo; non l'ho forzato a mano) e il caso «livello sceso sotto un talento» per un'arma (nessun talento ≥ L2 concede un'arma: lo stesso percorso di codice però vale per la causa «stirpe cambiata»).
- Screenshot: qa-k16/p3d-armi-attiva-d.png (carta presente da attiva), p3e-Armi-d.png (carta assente da inattiva), p3f-qa-clan-detail-d.png, p3f-qa-kash-detail-m.png
- File sospetto: `src/utils/strikeData.ts` (`getEquippedStrikeItems`) / `src/components/desktop/WeaponsPanel.tsx`
- Gravità: media

### P4 — Equipaggia armatura con la sola copia inattiva
- Esito: OK (1440 e 375)
- Passi: 1) `qa-kash` (Tough Skin inattiva per stirpe cambiata, nessuna armatura indossata). 2) Difesa → «Equipaggia armatura» → ricerca «Pelle Dura» → dettaglio → «Regala» (anche «Compra (0 mo)» disponibile, non provato).
- Atteso / osservato: messaggio di blocco e armatura non indossata / `alert` «Oggetto inattivo: non si può impugnare né indossare»; `equippedArmor` resta vuoto, inventario con una sola voce (la inattiva, `worn:false`), nessuna copia nuova.
- Screenshot: qa-k16/p4-after-d.png
- File sospetto: n.d.
- Gravità: —

### P5 — Soulcutter (Heroic) impugnato: Investibile → Investito
- Esito: OK (1440 e 375)
- Passi: 1) `qa-heroic` (Tengu Guerriero L10, Forza 12): Armi → «+ Aggiungi arma» → «Soulcutter (Heroic)» → Regala (impugnata a 2 mani). 2) Clic «INVESTIBILE» → «INVESTITO»: Forza 12 → **20 (+5)** (1440, letta dall'intestazione), attacco dell'arma +18 → +22; clic di nuovo → torna Forza 12 e «INVESTIBILE». A 375 stessi passi: `invested` true/false nei dati, Pugno +19 e arma +22 da investita.
- Atteso / osservato: come da brief (la regola `max(punteggio+2, 18)+2` dà 20 da 12 come da 14; il caso 18 → 22 non provato) / identico. Layout 1440: select (x 1151-1212), pulsante (1218-1299) e icone Opzioni/Riponi/Rimuovi (1305+) sulla stessa riga senza sovrapposizioni. Layout 375: Sposta su/giù, select attributo e «INVESTIBILE/INVESTITO» (44 px di altezza) sulla stessa riga, icone Opzioni/Riponi/Rimuovi sulla riga sotto: nessuna sovrapposizione, nessun overflow orizzontale della pagina.
- Screenshot: qa-k16/p5-invested-d.png, p5-invested-m.png
- File sospetto: n.d.
- Gravità: —
- Non provato: Slithermaw's Bane nello slot armatura, Soulcutter riposto nell'inventario, Anima Robe / Guiding Star Orb (non nella lista di questo giro).

### P6 — Fiendbreaker (Heroic): select attributo e limite investiti
- Esito: OK (1440 e 375)
- Passi: 1) Aggiunta di «Fiendbreaker (Heroic)» (IT «Spezzademoni (Eroico)»), investita: Saggezza 10 → 20 (attributo proprio). 2) Select su «Car»: Carisma 10 → 20, Saggezza torna 10; `apexChoice:"cha"` nei dati. 3) Ricarico la pagina: select ancora su «Car», Carisma 20. 4) Select su «Sag»: Saggezza 20, Carisma 10, `apexChoice` rimosso. 5) Con 9 oggetti investiti (iniettati in localStorage) + il Fiendbreaker = «Investiti 10 / 10»: investire il Soulcutter (undicesimo) → `alert` «Limite investiti (10) raggiunto. Disinvesti un oggetto prima.»; l'arma resta non investita. Identico a 375.
- Atteso / osservato: come da brief / identico.
- Screenshot: qa-k16/p6-car-m.png (non scattato a 1440: layout già coperto da P5), p6b-11th-d.png
- File sospetto: n.d.
- Gravità: —

### P7 — Tiro di Volontà: campo «CD» ed «Esito»
- Esito: OK (1440 e 375); attacco non confermato al 100% (vedi sotto)
- Passi: `qa-android` (Guerriero L5, VOL +9): clic su Volontà → finestra dadi con «TOTALE», sotto il campo «CD». CD = totale → «Esito: Successo»; CD = totale−10 → «Successo critico»; CD = totale+10 → «Fallimento critico»; CD = totale−1 → «Successo». A 375 identico: campo CD (x 55-128 su 375) e «Esito» sulla stessa riga, nessun overflow del documento, footer «Cancella tutti i tiri» in vista. Tiro di abilità (Acrobazia): nessun campo CD (0 input). Tiro d'attacco (Pugno, `qa-heroic`): 0 input a 1440 e 375, ma la finestra non ha mostrato il totale nel testo (la regex non l'ha letto): lo screenshot `p7c-attacco-d.png` va guardato per confermare che la finestra era aperta.
- Screenshot: qa-k16/p7b-cd-d.png, p7b-cd-m.png, p7c-attacco-d.png
- File sospetto: n.d.
- Gravità: —

### P8 — Androide con Emotionless: esito critico e pannello situazionale
- Esito: OK (1440 e 375)
- Passi: `qa-android` (talento `emotionless`, nome IT «Privo di Emozioni»). Il pannello «Effetti situazionali» ha un solo gruppo («Modificatori opzionali per un tiro») con tre spunte: «+1 Circostanza – Tutti i tiri salvezza» e «successo → un grado migliore – Tutti i tiri salvezza» (entrambe «Privo di Emozioni; solo se: Effetto con tratto: Emozione, Effetto con tratto: Paura») e «successo → un grado migliore – Volontà» (Coraggio, Guerriero). Armata la seconda, tiro Volontà, CD = totale → «Esito: Successo critico (Privo di Emozioni)» (titolo del tiro: «Volontà (Privo di Emozioni: successo → un grado migliore)»). Senza spunta (P7): «Successo». A 375 identico (un solo giro con d20 naturale 20 ha dato «Successo critico» senza etichetta: previsto, il 20 naturale alza già il grado).
- Atteso / osservato: nessuna spunta «Successo» aggiunta e nessun gruppo «non risolti» con righe «un grado migliore» dei TS / confermato: le righe dei TS esistono solo come spunte armabili; le righe di abilità «un grado migliore» non provate (il PG non ne ha).
- Screenshot: qa-k16/p8b-d.png, p8b-m.png
- File sospetto: n.d.
- Gravità: —
- Non provato: Barbaro L11 Tempra/Juggernaut (non nella lista chiusa).

## Anomalie fuori lista
- Il nome del talento nel badge «Concesso da» è la forma tradotta del talento («Ventaglio di Piume Tengu»), mentre la voce Pelle Dura dice «Concesso da Pelle Coriacea» (il talento si chiama diversamente dall'oggetto): voluto, solo da sapere.

## Non verificato
Scudo inattivo (nessuna concessione di scudo nei dati); Slithermaw's Bane / Anima Robe / Guiding Star Orb; Barbaro Juggernaut; Soulcutter 18 → 22; Compra al posto di Regala per l'armatura inattiva; conferma con screenshot dell'attacco (P7). Nessun errore di console rilevante letto (solo i warning noti di `[proficiency]`).

## Sintesi
7 percorsi OK, 1 KO parziale (**P3**: un'arma concessa impugnata e poi inattiva scompare da Armi e dall'inventario; causa probabile `getEquippedStrikeItems` che filtra con `activeEquipment`, vanificando la carta «grigia» della sessione UI; gravità media). Porta 5211 usata, server fermato a fine lavoro.

## Ricontrollo P3

- Branch/commit: `lavoro/k16-fix` 4cafcf1cd (worktree del coordinatore, nessuna modifica al codice). Porta dev server **5211** (fermato a fine lavoro). Viewport 1440x900 e 375x812 touch (a 375 la tab «Armi» si chiama «Attacco»). Chromium 1248, Playwright 1.64.1. Screenshot in `docs/report/qa-k16/ricontrollo-*.png`.
- PG seminato in `localStorage` (non fixture del repo): `qa-clan`, Nano (Dwarf) Guerriero L3 con il talento di stirpe Pistola del Clan, creato con `createEmptyCharacter` + `recalculateCharacter`. Passi comuni: Equipaggiamento → dettaglio «Pistola del Clan» → «Impugna» (dati: `wielded:{hands:1}`) → stirpe cambiata in Umano con ricalcolo + ricarico (dati: `grantedInactive:true`, `wielded` conservato). La prova «torna Nano» è su una copia (`qa-clan2`), quella dell'eliminazione su `qa-clan`.

### P3-ric — Arma concessa impugnata e poi inattiva
- Esito: **OK** (1440 e 375).
- Passi: 1) Da Nano, Armi: carta «Pistola del Clan», badge «Concesso da Pistola del Clan», attacco +7/+2/−3, tiro d'attacco attivo, Opzioni e Riponi attivi. 2) Stirpe Umano → Armi: dopo il Pugno compare la carta (`.weapon-card.granted-inactive`, opacità 0,55) con «Concesso da Pistola del Clan» e «Inattivo»; ATTACCO «—» (nessun «+N»; il pulsante dado c'è ma è spento con tooltip «Oggetto inattivo: non si può impugnare né indossare»); «Opzioni arma» e «Riponi» spenti con lo stesso tooltip; «Rimuovi» (cestino) attivo. 3) Inventario: riga `.gear-item.granted-inactive` (opacità 0,55) in «Indossato» con «Concesso da…» e «Inattivo», non trascinabile, `+` spento, `−` attivo (titolo «Rimuovi oggetto»). Contatore Investiti 0/10, Ingombro 0/11 (la voce inattiva non pesa).
- Atteso / osservato: come da brief / identico. A 375 la carta va a capo (nome + badge, poi frecce Sposta su/giù e icone sulla riga sotto, tutte spente tranne il cestino), nessun testo sovrapposto, `scrollWidth` = `innerWidth` (375) sia in Attacco sia in Equipaggiamento; la riga d'inventario va a capo su 3 righe (nome, badge «Concesso da…», badge «Inattivo») con `−`/`+` a destra, nessun taglio.
- Screenshot: ricontrollo-p3-armi-nano-attiva-d.png, ricontrollo-p3-armi-inattiva-d.png, ricontrollo-p3-armi-inattiva-card-m.png, ricontrollo-p3-inv-inattiva-d.png, ricontrollo-p3-inv-inattiva-m.png
- File sospetto: n.d.
- Gravità: — (il KO del primo giro è risolto)

### P3-ric — Eliminazione dall'inventario con conferma
- Esito: **OK** (1440 e 375).
- Passi: `qa-clan` (Umano, pistola inattiva): clic su `−` con `confirm()` rifiutato: testo «Concesso da un talento o da un'origine: Pistola del Clan (Pistola del Clan). Se lo elimini, NON ti verrà ridato. Continuare?»; dopo Annulla `equipment` ancora con la voce inattiva e impugnata. Secondo clic con OK: `equipment` vuoto; dopo ricarico della pagina ancora vuoto e la carta non c'è più in Armi (nessun ricalcolo la ripristina).
- Atteso / osservato: come da brief / identico (stessi dati a 375).
- Screenshot: ricontrollo-p3-inv-eliminata-d.png, ricontrollo-p3-inv-eliminata-m.png

### P3-ric — Ritorno a Nano (su copia)
- Esito: **OK** (1440 e 375).
- Passi: copia `qa-clan2` (Umano, pistola inattiva e impugnata) → stirpe Nano + ricalcolo + ricarico. Dati: `grantedInactive` assente, `wielded` conservato. Armi: carta normale (opacità 1, +7/+2/−3, «Tira attacco: +7», Opzioni/Riponi attivi, nessun badge «Inattivo»); nessuna riga «Inattivo» nell'inventario (la pistola impugnata non sta in Pronto/Indossato). Nessun overflow orizzontale.
- Screenshot: ricontrollo-p3-armi-nano-ritorno-d.png, ricontrollo-p3-armi-nano-ritorno-m.png

### Anomalie fuori lista (non indagate)
- Con la stirpe cambiata in Umano il talento di stirpe «Pistola del Clan» è segnato «non valido: stirpe diversa, nessun effetto», ma il pannello «Effetti situazionali» offre ancora la spunta «+1 Circostanza – Diplomazia (Pistola del Clan; solo se: Dungun Ally, …)»: un effetto di un talento non valido non dovrebbe comparire. Visibile nello screenshot ricontrollo-p3-armi-inattiva-d.png. Non verificato se la spunta, armata, applichi davvero il +1.
- Mobile: sulla carta arma attiva (Pistola del Clan dopo il Pugno) le frecce Sposta su/giù sono entrambe disabilitate; non so se voluto (Pugno non riordinabile).

### Non verificato
Scudo inattivo (nessuna concessione nei dati), causa «livello sceso sotto il talento» per un'arma (nessun talento ≥ L2 concede un'arma), trascinamento effettivo della riga (solo `draggable=false` letto dal DOM). Nessun altro punto da `k16-fix-qa.md` oltre ai tre già coperti (lista chiusa: 3 percorsi). Nessun errore di console rilevante nel giro (log in `console.log` dello scratchpad, solo i warning noti). Porta 5211 usata. NB: il primo «server fermato» era falso (il `TaskStop` non uccide il processo `vite`): fermato davvero solo alla fine delle aggiunte (kill dei due `node ... --port 5211`, porta libera, nessun Chromium aperto).

## Ricontrollo P3 + aggiunte (A-D)

Stesso ambiente (4cafcf1cd, porta 5211, 1440x900 e 375x812). PG seminati (non fixture): `qa-slither`, `qa-gear`, `qa-barb` (Barbaro L11, Tempra maestro), `qa-shield` (Guerriero con Steel Shield `grantedInactive:true`, `grantedBy:'feat:clan-pistol'`, seminato ma NON ancora provato). **Report PARZIALE: budget di sessione finito; D non eseguita.** Screenshot in `docs/report/qa-k16/ricontrollo-a-*.png`, `-b-*.png`, `-c-*.png`.

### A — Flagello di Slithermaw (Eroico) nello slot Armatura (Difesa)
- Esito: **1440 OK; 375 KO di layout (bug).**
- Passi (Guerriero L10, Con 10): Difesa → Equipaggia armatura → «Slithermaw» → «Flagello di Slithermaw (Eroico)» → Regala (`equippedArmor` impostato). Nello slot: select attributo (default «Cos») + pulsante «INVESTIBILE». Investita: Cos 10 → **20 (+5)**, PF 108 → **158** (+50 = +5 × L10), TEM +16 → +24 (1440). Disinvestita: Cos 10, PF 108.
- Atteso / osservato: come da brief (regola `max(punteggio+2,18)+2`, +5 da +0) / identico. 1440: select (x 1142-1203), pulsante, icone Opzioni/Riponi/Rimuovi sulla stessa riga, nessuna sovrapposizione, nessun overflow.
- **Bug a 375 px (media): nello slot Armatura la colonna del nome collassa a larghezza 0**: select (49 px) + «INVESTIBILE» (90 px, va a capo in «INVESTI/BILE») + tre icone 44 px occupano tutta la riga (card 329 px). Il nome «Flagello di Slithermaw (Eroico)» e «Leggera • Limite DES: 3 • Penalità…» vanno a capo una lettera per riga (card alta ~1258 px); scrollWidth = innerWidth (nessun overflow orizzontale). Lo stesso non avviene nelle righe d'inventario (B) né nelle carte arma (P5), dove i controlli stanno su una riga a parte. Misure: nome width 0; kids: select 49, INVESTIBILE 90, Opzioni/Riponi/Rimuovi 44 ciascuno.
- Screenshot: ricontrollo-a-slither-investito-d.png (OK), ricontrollo-a-slither-investito-m.png e ricontrollo-a-slither-card-m.png (bug)
- File sospetto: `src/components/desktop/DefensePanel.tsx` (slot armatura, `InvestToggle` ~r. 769) + il suo CSS (area Difesa mobile).
- Gravità: media (a 375 px la card dell'armatura eroica è illeggibile).

### B — Veste d'Anima (Eroica) e Sfera della Stella Guida (Eroica) nell'inventario
- Esito: **OK (1440 e 375).**
- Passi (Guerriero L10, tutti i punteggi 10 tranne For 12): «+ Aggiungi equip.» → Regala per entrambi; finiscono in «Indossato» con select attributo + «INVESTIBILE». 1) Anima Robe investita: Car 10 → 20 (+5). 2) Con anche l'Orb investito: **sale solo Car** (pari merito, +10 a +10: vince il primo in elenco, la Veste), Int resta 10. 3) Disinvestita la Veste: Int 10 → 20 (solo l'Orb). 4) Reinvestita: di nuovo Car 20, Int 10. 5) Select della Veste su «For» (guadagno 12 → 20 = +8 < +10 dell'Orb): **sale solo Int a 20**, For resta 12 (intestazione INT 20 +5), `apexChoice:"str"` nei dati. Quindi sale un solo attributo: quello col guadagno maggiore, a pari guadagno il primo in elenco.
- Layout: 1440 select e «INVESTITO» impilati a destra sotto −/+ (x 1291-1372), nessuna sovrapposizione; 375 −, +, select, «INVESTITO» sulla stessa riga (x 24-68, 81-125, 131-199, 205-296), riga alta 91, nessun overflow (sw 375 = iw 375).
- Osservazione: la Veste d'Anima investita aggiunge nel pannello situazionale «+3 Oggetto – Diplomazia» (solo se Azione: Fare Buona Impressione), coerente col dato.
- Screenshot: ricontrollo-b-2-both-d.png, ricontrollo-b-5-d.png, ricontrollo-b-5-m.png

### C — Barbaro L11, Tempra con Juggernaut
- Esito: **1440 OK; 375 non confermato.**
- Passi: `qa-barb` (Tempra maestro), clic su «TEM», finestra dadi: attendere «TOTALE», campo «CD» = totale → «**Esito: Successo critico (Titano)**» (tre tiri: totali 22/28/26, sempre lo stesso esito). L'etichetta italiana è **«Titano»** (nome IT del privilegio «Juggernaut» in `classFeatureNamesIt.ts`), non «Juggernaut»: coerente con la lingua della UI.
- A 375: lo script è andato in timeout sulla finestra dadi (il canvas intercetta i clic) prima di leggere l'esito; **non provato**.
- Screenshot: ricontrollo-c-esito-1-d.png

### D — Scudo inattivo
- Esito: **non provato (budget finito).** `qa-shield` è già seminato nel profilo `pd`/`pm` di scratchpad; da provare: Difesa → Equipaggia scudo → Steel Shield → Regala (atteso `alert` «Oggetto inattivo: non si può impugnare né indossare»), dettaglio dall'inventario con Imbraccia/Ripristina spenti e tooltip, riga grigia «Inattivo» in inventario.

### Non verificato in questo giro
D (tutto), C a 375, Compra al posto di Regala. Dev server fermato davvero.

## Prove D e C a 375

Ambiente: `lavoro/k16-fix` 361f8a016 (worktree del coordinatore, nessuna modifica al codice), porta dev server **5213**, Chromium 1248 (Playwright 1.64.1), 1440x900 e 375x812 touch. Screenshot in `docs/report/qa-k16/d-*.png` e `c375-*.png` (suffisso `-d` = 1440, `-m` = 375).

### D — Scudo concesso e inattivo (1440 e 375)
- Esito: **OK** (1440 e 375).
- PG seminato (non fixture): `qa-shield`, Guerriero L5 Umano derivato da `A-guerriero-rune-incorporate-L5.json`, senza scudo equipaggiato, con in `equipment` solo `Steel Shield` (`Yr9yCuJiAlFh3QEB`, `instanceId` fisso) con `grantedBy: 'feat:clan-pistol'` e `grantedInactive: true`, senza voce nel `grantedItemLedger` (come l'arma concessa di P3: la sorgente non è una concessione reale di scudo, ma il percorso di codice è lo stesso). Alla riapertura della scheda la voce resta com'è (il ricalcolo non la tocca né la toglie).
- Passi: 1) Difesa → «Equipaggia scudo» → «Scudo d'Acciaio» → **Regala**: `alert` «Oggetto inattivo: non si può impugnare né indossare»; `equippedShield` resta vuoto, nessuna voce nuova (equipment = 1), il browser si chiude. 2) Stesso percorso con **Compra (2 mo)**: stesso `alert`, monete invariate (15 mo), equipment = 1, nessuno scudo imbracciato. 3) Equipaggiamento: la voce sta in «Pronto» come `.gear-item.granted-inactive` (opacità 0,55), badge «Concesso da Pistola del Clan» e «Inattivo», non trascinabile, `+` spento (titolo «Aumenta quantità»), `−` attivo («Rimuovi oggetto»). 4) Dettaglio dalla riga: **Ripristina** e **Scambia** disabilitati (opacità 0,5 a 1440, 0,4 a 375) con tooltip «Oggetto inattivo: non si può impugnare né indossare».
- Atteso / osservato: come da brief / identico, con due precisazioni: (a) nel dettaglio di uno scudo i pulsanti sono **Ripristina / Scambia**, non «Imbraccia» (l'imbracciare sta in Difesa, bloccato con l'`alert`); (b) il messaggio di blocco è un `alert()` del browser, non un testo nel pannello.
- 375: nessun overflow orizzontale (scrollWidth = innerWidth = 375). Riga d'inventario alta 72: nome a capo su due righe («Scudo / d'Acciaio»), badge «Concesso da Pistola del Clan» (x 30-179) e «Inattivo» (x 185-234) sulla riga sotto, quantità e `−`/`+` (44x44) a destra, nessuna sovrapposizione. Dettaglio: Ripristina (39-184) e Scambia (200-339) affiancati, 48 px di altezza, leggibili. Nel browser equipaggiamento il footer Compra/Regala (172x68 ciascuno) resta in vista.
- Nota cosmetica (bassa): i pulsanti disabilitati del dettaglio hanno `cursor: pointer` (non `not-allowed`), pur con tooltip e opacità ridotta.
- Screenshot: d-difesa-d/m, d-browser-d/m, d-dettaglio-browser-d/m, d-regala-d, d-compra-d, d-difesa-dopo-d/m, d-inventario-d, d-inv-riga-d/m, d-dettaglio-inv-d, d-dettaglio-d/m
- File sospetto: n.d.
- Gravità: — (cosmetica per il cursore)

### C a 375 — Barbaro L11, Tempra con Titano (Juggernaut)
- Esito: **OK** (375).
- PG seminato: `qa-barb`, Barbaro Umano L11 (`createEmptyCharacter` + `recalculateCharacter`), Tempra maestro (+17), Riflessi/Volontà esperto.
- Passi: Difesa → clic sul pulsante «Tempra +17» → finestra dadi; **attesa di ~4 s** (fine animazione del d20, compare «TOTALE 26 +17») → campo «CD» (`input[aria-label="CD"]`) = 26 (uguale al totale) → «**Esito: Successo critico (Titano)**». Prove di controllo: CD 36 → «Fallimento critico»; CD 16 → «Successo critico» (successo per 10 o più, senza «(Titano)»: coerente).
- Atteso / osservato: come da brief / identico. Il riquadro `.save-outcome-dc` è largo 315 px come il suo contenitore (scrollWidth = clientWidth), campo CD 73x29 a x 55-128, nessuno sforamento, scrollWidth documento = 375.
- Come ho risolto il problema del canvas: il timeout del giro precedente nasceva dal fare clic mentre il d20 3D era ancora in animazione. Qui il clic sulla scheda «Tempra» è un `mouse.click` sulle coordinate del pulsante (il `getByText('Tempra')` trova prima un nodo nascosto della tab Creazione), poi `waitForTimeout(4000)`: a risultato comparso `.dice-box-total` e il campo CD sono sotto il canvas (canvas 339x220 a y 102-322, CD a y 471), e `click()` normale sul campo CD **funziona senza `force`** (verificato: nessuna intercettazione). Prima dei 4 s lo screenshot mostra solo il dado e il campo non è ancora pronto.
- Screenshot: c375-1-difesa.png, c375-2-dopo-clic.png (animazione), c375-4-esito.png (risultato)
- File sospetto: n.d.
- Gravità: —

### Non verificato in questo giro
Scudo concesso con sorgente reale (nessun talento concede uno scudo: la voce è stata seminata a mano), causa «livello sceso sotto il talento» per uno scudo, scudo inattivo che era già imbracciato (`equippedShield` impostato prima di diventare inattivo: caso diverso dal «mai imbracciato» provato qui). Nessun errore di console rilevante (solo warning noti `[proficiency]` e meta apple-mobile-web-app-capable).

### E — Flagello di Slithermaw (Eroico) indossato e investito, dopo il fix CSS (1440 e 375)
- Esito: **OK** (1440 e 375). Fix verificato dopo il riavvio del dev server 5213 (la modifica a `desktop.css` è nel worktree, HEAD ba2694c24).
- PG seminato: `qa-slither`, Guerriero L10 (derivato da `A-guerriero-rune-incorporate-L5.json`, senza equipaggiamento); Difesa → Equipaggia armatura → «Flagello di Slithermaw (Eroico)» → Regala → «INVESTIBILE» → «INVESTITO». Con l'investitura Cos 10 → 20 (+5) e PF 158, come nel primo giro.
- 375: card larga 329 e **alta 132 px** (prima ~1258). Colonna del nome **235 px** (prima 0), titolo «Flagello di Slithermaw (Eroico)» su una riga, due righe di dettaglio sotto. Il select attributo (68x44) resta a destra sulla riga del nome; sulla riga sotto: «INVESTIBILE»/«INVESTITO» (120/107x44) + Opzioni/Riponi/Rimuovi (44x44). Nessuna sovrapposizione, scrollWidth = innerWidth = 375. Differenza minima dall'atteso del brief: il select sta sulla riga del nome, non su quella sotto; non è un difetto (card più bassa del previsto).
- 1440: card 878x80, nome 597-606 px, tutto su una riga (select 61x31, pulsante, icone), nessun overflow.
- Screenshot: e-equipata-d/m.png, e-investita-d/m.png
- File sospetto: — · Gravità: — (il bug «A a 375» del giro precedente è risolto)

### F — Slot Scudo con scudo imbracciato normale e inattivo (375 e 1440)
- Esito: layout **OK**; comportamento **KO (bug, media)**.
- PG seminato: `qa-f`, Guerriero L5 con Steel Shield equipaggiato (`equippedShield` + `equippedShieldInstanceId`, `shieldState {currentHp:20, raised:false}`); variante «n» normale, variante «i» con `grantedBy:'feat:clan-pistol'` e `grantedInactive:true` (scudo già imbracciato che poi diventa inattivo: il caso lasciato «non verificato» sopra).
- Layout: 375: card scudo 329x44 (nome 155 px, mai collassato), Opzioni/Riponi/Rimuovi 44x44 sulla stessa riga, PF/SR e pulsanti ±PF sotto, «Alzare uno Scudo» a tutta larghezza; scrollWidth 375 in tutti e due i casi. 1440: card 878x39, nome 764 px, icone 28x28 a destra, nessun overflow.
- **Bug: lo scudo inattivo ma già imbracciato resta pienamente attivo nello slot Difesa.** Nel caso «i» lo slot è identico a quello «n»: opacità 1, nessun badge «Concesso da…» / «Inattivo», «Alzare uno Scudo» abilitato, PF e Rimuovi attivi. Cliccando «Alzare uno Scudo» nel caso «i»: `shieldState.raised = true`, CA da 19 a **21** («Scudo alzato (+2 CA)»), uguale al caso normale. Quindi uno scudo concesso da un talento non più valido / sotto livello, se era imbracciato, continua a dare +2 CA e Blocco con lo Scudo. Nell'inventario la voce risulta invece «Inattivo» (come in D), quindi le due viste si contraddicono. Causa probabile: `syncGrantedItems` (`src/utils/grantedItems.ts`) toglie `equippedArmor`/`equippedArmorInstanceId` quando l'armatura concessa diventa inattiva ma non tocca `equippedShield`; lo slot Scudo di `DefensePanel.tsx` non ha il ramo «granted-inactive» che hanno armi e inventario. (Nessuna concessione reale di scudo nei dati: oggi si vede solo con voci seminate a mano o concessioni future; l'armatura con la stessa dinamica è coperta.)
- Screenshot: f-m-n.png, f-m-i.png, f-d-n.png, f-d-i.png, f-alzato-n.png, f-alzato-i.png
- File sospetto: `src/utils/grantedItems.ts` (gestione `equippedShield` in `syncGrantedItems`), `src/components/desktop/DefensePanel.tsx` (slot Scudo)
- Gravità: media (latente: oggi nessun talento concede scudi)

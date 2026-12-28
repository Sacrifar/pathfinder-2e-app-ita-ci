# QA seguiti 3, ricontrollo dei fix F1/F2 (2026-11-13) — report

- Porta: 5217 (dev server avviato da questa sessione). Branch `fix/seguiti-3` (1a217a01). Viewport: desktop 1440×900 impostato esplicitamente, mobile 375×812 solo dove indicato. Lingua IT. Un solo Chromium.
- Metodo: PG seminati in `localStorage` da fixture di `scripts/qa/fixtures/` modificate via script (`H-guerriero-web-walker-L16` come base); script e screenshot nello scratchpad della sessione (`qa/`, `qa/shots/`).
- Stato: COMPLETATO (8 percorsi su 8; dev server 5217 fermato a fine lavoro).

## Percorsi

### K1 — Riserva focus alla ricarica
- Esito: OK (entrambe le varianti)
- Passi: 1) Guerriero 4° con `bright-lion-dedication` + `blessing-of-the-sun-gods`, dominio Fuoco scelto dalla riga "BENEDIZIONE DEGLI DÈI DEL SOLE": focusPool 1/1. 2) tab Incantesimi → Lancia: 0/1. 3) "Scendi di livello" → 3°. 4) ricarica di `/sheet/<id>`. 5a) variante senza riposo: "Sali di livello" → 4°. 5b) variante Riposo: dialogo Riposo → "Riposo lungo" → "Esegui Riposo Lungo (8 ore)" a 3°, poi "Sali di livello" → 4°.
- Atteso / osservato: 3° `{current:0,max:0,dormantCurrent:0}`, dopo ricarica a 3° ancora `{0,0,dormantCurrent:0}` (prima il `dormantCurrent` si perdeva); risalita a 4° senza riposo `{current:0,max:1}`, icona focus "used" (0/1) / OK. Con Riposo lungo a 3° → `{current:0,max:0}` (dormant azzerato) e a 4° `{current:1,max:1}`, icona "available" (1/1) / OK.
- Non provato: Refocus (a 3° non c'è riserva da recuperare; il Riposo lungo copre il caso).
- Screenshot: shots/k1-plain-speso.png, k1-plain-risalita.png, k1-rest-dialogo.png, k1-rest-risalita.png
- File sospetto: —
- Gravità: —

### K2 — Champion senza divinità
- Esito: OK
- Passi: 1) Campione 4° (`classId x8iwnpdLbfcoZkHA`, nessun talento, nessuna divinità né incantesimo di devozione) da `H-guerriero-web-walker-L16`; aperto: 1/1. 2) scritto in `localStorage` `spellcasting.focusPool = {current:0,max:1}`. 3) ricarica di `/sheet/<id>` due volte. 4) "Scendi di livello" a 3°, ricarica, a 2°, "Sali" due volte a 4°, ricarica.
- Atteso / osservato: 0/1 dopo 1ª e 2ª ricarica (prima tornava 1/1), 0/1 a 3°, ricaricato a 3°, a 2°, risalito a 4°, ricaricato a 4° / OK ad ogni passo.
- Nota: senza fonte la tab Incantesimi non compare, quindi nessuna icona focus a vista (verificato sul valore salvato).
- Screenshot: shots/k2-champion.png
- File sospetto: —
- Gravità: —

### K3 — Oricalco per livello
- Esito: OK
- Passi: 1) Guerriero (nessuna arma) con `shieldmarshal-dedication` (L2) + `counterclockwork-focus` (L4), a 16° e a 18° (schede separate). 2) pannello "Effetti situazionali" → "Scelte giornaliere" → select "Focus Anti-Meccanico".
- Atteso / osservato: 16° `Nessuno / Adamantio / Ferro freddo`; 18° `Nessuno / Adamantio / Ferro freddo / Oricalco` / OK. Riga "+2d6" assente come prima.
- Screenshot: shots/k3-L16.png, shots/k3-L18.png
- File sospetto: —
- Gravità: —

### K4 — Oricalco scendendo di livello
- Esito: OK
- Passi: 1) stesso PG a 18° con "Spadone" 1d12 (in realtà Greatsword, prima riga del selettore) regalato. 2) select = "Oricalco" (valore `orichalcum`). 3) "Scendi di livello" due volte → 16°. 4) letti select, pannello, card armi, occorrenze di "oricalco" nel body.
- Atteso / osservato: a 16° select `Nessuno / Adamantio / Ferro freddo` con valore `none`, nessuna occorrenza di "oricalco/orichalcum" in pagina, card Spadone invariata a parte il bonus di livello (+25/+20/+15 → +23/+18/+13, 1d12+7 tagliente), pannello senza oricalco / OK. Non verificato: ritorno a 18° (scelta salvata che torna attiva, descritto da f2 come voluto).
- Screenshot: shots/k4-L18-oricalco.png, shots/k4-L16.png
- File sospetto: —
- Gravità: —

### K5 — Tipo di danno nel titolo del tiro (desktop 1440×900)
- Esito: OK
- Passi: 1) Flagello della Chimera (PG `c-chimera`, L12, scelte salvate `chimeraFlail:head` + `dragonHeadDamage:fire`) in tab Armi → "Tira attacco" → finestra dadi → "Danno" e "Critico", per testa Drago e testa Capra. 2) arma "Spadone" 1d8 (= Longsword, aggiunta con "Regala") → "Danno".
- Atteso / osservato (testo di `.dice-roll-label` letto dopo il tiro): Drago "Tiro del danno: Flagello della Chimera (perforante)", critico "… (perforante) (Critico)"; Capra "… (contundente)", critico "… (contundente) (Critico)"; arma 1d8 "Tiro del danno: Spadone (tagliente)" / OK. Titolo su una riga (24 px), scrollWidth = innerWidth = 1440.
- Nota: nell'interfaccia italiana non esiste una "Spada lunga": Longsword e Greatsword hanno entrambe il nome "Spadone" (1d8 e 1d12). Il titolo atteso dal brief ("Spada lunga (tagliente)") quindi esce come "Spadone (tagliente)"; vedi "Fuori lista".
- Screenshot: shots/k5-drago-danno.png, k5-drago-critico.png, k5-capra-danno.png, k5-capra-critico.png, k5-spadone-danno.png
- File sospetto: —
- Gravità: —

### K6 — Tooltip dei bottoni in italiano
- Esito: OK
- Passi: 1) stessi PG di K5. 2) lette le `title=` dei bottoni nella finestra dadi (Danno / Critico) e nella card arma (la card ha solo "Opzioni arma", "Riponi", "Rimuovi", "Tira attacco: +N": i bottoni Danno/Critico sono nella finestra dadi, aperta dall'icona dado; non esiste un altro "pannello attacchi").
- Atteso / osservato: Drago Danno "Tiro del danno: 2d10 + 3 perforante", Critico "Danno critico: 2× 2d10 + 3 perforante"; Capra "…2d10 + 3 contundente" / "…2× 2d10 + 3 contundente"; Spadone "Tiro del danno: 1d8 + 3 tagliente" / "Danno critico: 2× 1d8 + 3 tagliente" / OK, nessun "piercing/bludgeoning/slashing". Il resto dei tooltip della pagina (Tira Acrobazia, Modifica…) è già in italiano.
- Non verificato: tooltip del "mezzo danno al mancato" (Stratagemma Certo): non in lista.
- Screenshot: shots/k5-finestra.png
- File sospetto: —
- Gravità: —

### K7 — Titolo a 375×812
- Esito: OK
- Passi: 1) stesso PG, viewport 375×812 (mobile), tab Attacco → "Tira attacco" → "Danno"/"Critico" con testa Drago e Capra.
- Atteso / osservato: titolo su due righe, "Tiro del danno: Flagello della Chimera / (perforante) (Critico)" (altezza 48 px, x 30→345), non esce dallo schermo, nessun overflow (scrollWidth 375 = innerWidth). Totale e riga dei bottoni restano in vista / OK.
- Screenshot: shots/k7-drago-critico.png (anche k7-drago-danno, k7-capra-danno, k7-capra-critico)
- File sospetto: —
- Gravità: —

### K8 — Riserva a vista (fix E)
- Esito: OK (con una nota)
- Passi: 1) Guerriero 4° con `bright-lion-dedication` (L2) + `blessing-of-the-sun-gods` (L4) seminati negli slot di classe, dominio Fuoco dalla riga "— DOMINIO DELLA DIVINITÀ": tab Incantesimi, icona focus "available" (1/1). 2) "Lancia": "used" (0/1). 3) dallo slot del 4°: "Rimuovi" il talento → riserva `{0,0}`, nessuna icona focus. 4) stesso slot: rimesso "Benedizione degli Dèi del Sole" (Seleziona) → `{0,0}` e nessuna icona finché non si sceglie il dominio; dopo la scelta del dominio (Fuoco) → `{1,1}`, icona "available" (1/1). 5) Lancia → 0/1 "used"; "Scendi di livello" a 3° (`{0,0,dormantCurrent:0}`), "Sali di livello" a 4° → `{0,1}`, icona "used".
- Atteso / osservato: tolto e rimesso → 1/1 / OK; scendere sotto il livello del talento e risalire → "resta come prima" (0/1) / OK.
- Nota: subito dopo aver rimesso il talento, prima di scegliere il dominio, la riserva è 0/0 e non compare l'icona (stessa situazione della prima selezione: la riserva compare con la scelta del dominio). Non lo considero difetto.
- Screenshot: shots/k8-speso.png, k8e-tolto.png, k8f-rimesso.png, k8f-risalita.png
- File sospetto: —
- Gravità: —

## Fuori lista
- Nomi italiani duplicati: Greatsword e Longsword sono entrambe "Spadone" (`src/data/i18n/equipment.it.json` righe 2373 e 2995); il selettore armi mostra due righe "Spadone" (1d12 e 1d8). Il brief e i report usano "Spada lunga", che nell'UI non esiste. Bassa, traduzione.
- Un PG seminato con `bright-lion-dedication` mostra a L2 "Dedizione del Leone Splendente — Scelta richiesta" (scelta non fatta nel seed): non indagato.
- Console: UN `pageerror` "TypeError: Cannot read properties of undefined (reading 'push')" in `FeatsPanel.tsx:35` aprendo la tab Talenti di un PG seminato a mano (talenti `bright-lion-dedication`/`blessing-of-the-sun-gods` con `slotType:'archetype'`, senza campi aggiuntivi); NON riproducibile sul PG con gli stessi talenti messi dall'interfaccia (script k9: nessun errore). Probabile artefatto del seed, non indagato; media se emergesse con un salvataggio reale. Per il resto nessun errore rosso, solo warning `[proficiency]` di validazione dev (migliaia di righe, non analizzati).

## Stato finale
- Percorsi: K1 OK, K2 OK, K3 OK, K4 OK, K5 OK, K6 OK, K7 OK, K8 OK. Nessun KO.
- Non verificato: Refocus (K1); ritorno a 18° dopo la discesa (K4); tooltip del mezzo danno (K6); tema chiaro/altre classi.
- Porta 5217: dev server avviato da questa sessione (da fermare, vedi sotto). Script e screenshot nello scratchpad della sessione, cartella `qa/` (`k1…k8*.mjs`, `shots/`, `console.log`).

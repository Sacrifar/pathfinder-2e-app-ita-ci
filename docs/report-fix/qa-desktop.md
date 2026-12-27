# QA desktop del lotto

Porta 5211, viewport 1440x900, lingua IT, Chromium Playwright 1.64.1. Cartella di lavoro e screenshot: `<scratchpad>/qa/shots/`. Report scritto percorso per percorso. Console: il dev mode stampa molti warning `[proficiency]` dei validatori (rumore noto, non riportati sotto); altri errori sono indicati per percorso.

### P1 — Selettore talenti: avviso "Altri risultati" (fixture F-guerriero-monk-dedication-L16)
- Esito: OK
- Passi: 1) seminata la fixture, aperta la scheda 2) aperto lo slot "Talento di classe" (ultimo, livello 20) 3) cerca "Avanzat" 4) clic sull'avviso.
- Atteso / osservato: avviso con i risultati presenti nelle altre schede, cliccabile / "Altri risultati per questa ricerca in un'altra scheda: Talenti di archetipo (1)" (nella scheda Classe c'è "Addestramento Armi Avanzate", Liv 6). Il clic porta alla scheda Talenti di archetipo e mostra "Kata Avanzato" (Liv 6); lì l'avviso diventa "Classe (1)" (rimbalzo corretto).
- Nota: aprendo uno slot di livello basso (liv 4) la ricerca "Avanzat" dà 0 su tutte le schede e nessun avviso (corretto: sono talenti di livello 6).
- Screenshot: shots/p1-idx10.png, shots/p1-after-click.png
- File sospetto: n.d.
- Gravità: –

### P2 — Evocatore (eidolon) e Strega (famiglio)
- Esito: KO (un testo inglese nel modale Evocatore; il resto OK)
- Passi: 1) seminata `D-evocatore-eidolon-L5` 2) aperta la scheda, tab Compagni 3) clic su "EVOCATORE" sotto il nome → modale "Gestione Evocatore" 4) idem `D-strega-famiglio-L5`, tab Compagni.
- Atteso / osservato: titolo italiano / il modale si intitola "Gestione Evocatore — Eidolon Bestia", tab "Eidolon (Eidolon Bestia)": OK (il titolo "Evocatore (Eidolon …)" non è un singolo titolo ma sono questi). Tab Compagni Evocatore: "Sensi: Visione in penombra", "Velocità: 25 ft", "Tradizione: Primordiale", scelte e capacità in italiano: OK. Strega: famiglio "Mimì" con "Velocità: 25 ft", abilità Mano del Mago/Olfatto: OK.
- KO: nel modale Gestione Evocatore → Panoramica, blocco "Tuo Eidolon: Eidolon Bestia" mostra il testo di descrizione in INGLESE ("Your eidolon is a manifestation of the life force of nature… Tradition primal Traits beast, eidolon… Senses low-light vision Language Fey Speed 25 feet Initial (1st)—Beast's Charge…"). La stessa descrizione aperta dalla riga "Eidolon" del piano livelli è in italiano.
- Altre note: etichetta "CD DEL EVOCATORE" / "CD DEL STREGA" (articolo non concordato, cosmetico; stringa tipo "CD DEL <classe>").
- Screenshot: shots/p2-summoner-modal.png (scheda), shots/p2-evo-compagni.png, shots/p2-strega-compagni.png
- File sospetto: src/components/desktop/SummonerModal.tsx (descrizione dell'eidolon senza passare dalla localizzazione); `CD DEL …` in src/i18n/it.ts
- Gravità: media (inglese in UI italiana); cosmetica (articolo)

### P3 — Divinità: selettore della scheda e /browse
- Esito: KO (inglese residuo)
- Passi: 1) fixture `A-guerriero-hardlight-buckler-L6` → tab Dettagli → "+ Seleziona" (selettore divinità) → cerca e apri Abadar, Lamashtu (metà elenco), Zon-Kuthon (fine) 2) `/browse/deities` (483 risultati): apri Abadar, Aakriti, Achaekek, Adanye, Ah Pook, Lamashtu, Zon-Kuthon.
- Atteso / osservato (selettore scheda): titolo, aree di interesse ("Sfere di influenza"), editti, anatema, simbolo, animale sacro, colori sacri, gruppo ("Divinità · Divinità Principali · …"), arma preferita ("Balestra", "Falcione", "Catena Chiodata"), fonte ("Entrambi/Danno"), santificazione, attributo e abilità divina: tutti in italiano, OK. KO residui: (a) riga "Incantesimi del chierico" con nomi inglesi ("1: Illusory Object, 4: Creation, 7: Planar Palace"; "1: Spider Sting, 2: Animal Form, 4: Nightmare"; "1: Phantom Pain, 3: Wall of Thorns, 5: Umbral Journey"); (b) il testo di lore (paragrafo descrittivo) è in inglese in tutte le divinità provate (Abadar, Lamashtu, Zon-Kuthon, e in /browse).
- Atteso / osservato (/browse → Divinità): Domini, Editti e Anatema in italiano, ma KO: "Arma preferita: Crossbow / Claw, Kukri / Whip / Sawtooth Saber / Macuahuitl / Falchion / Spiked Chain" (in inglese; il selettore della scheda invece è tradotto) e "Fonte divina: Both / Harm / Heal" (inglese; il selettore ha "Entrambi/Danno/Guarigione"). Il dettaglio di /browse non mostra simbolo, animale sacro, colori sacri e gruppo (nel selettore sì): campi mancanti, non è chiaro se voluto.
- Altro: nella barra delle categorie di /browse la tab "Divinità" è tagliata a destra ("Divini") perché la strip scorre in orizzontale; cosmetico.
- Screenshot: shots/p3-sel-Abadar.png, shots/p3-sel-Lamashtu.png, shots/p3-sel-Zon-Kuthon.png, shots/p3-browse-Abadar.png, shots/p3-browse-Zon-Kuthon.png
- File sospetto: src/components/desktop/DeityBrowser.tsx (nomi incantesimi), src/components/browse/ContentBrowser.tsx (render divinità: arma preferita e fonte non localizzate), src/data/translations.ts / deities.ts (lore non tradotta)
- Gravità: media (arma/fonte in /browse), bassa (lore e incantesimi del chierico), cosmetica (tab tagliata)

### P4 — Blessing of the Sun Gods + due Listener's Boon
- Esito: OK (con due note)
- Passi: 1) fixture nuova derivata da `F-guerriero-monk-dedication-L16` (solo in scratchpad, `g-sun2.json`: aggiunti via dati Dedizione del Leone Splendente al L6 e Dedizione del Cronista del Falò al L8) 2) dal picker del slot di classe L10 scelta "Benedizione degli Dèi del Sole" → riga figlia "Dominio della divinità" 3) scelta Fuoco → tab Incantesimi 4) altri due slot: "Dono dell'Ascoltatore" (Listener's Boon) ×2, aprendo ogni volta la riga figlia del dominio.
- Atteso / osservato: elenco di 11 domini (Ambizione, Città, Oscurità, Sogni, Famiglia, Fuoco, Libertà, Guarigione, Luna, Passione, Sole): OK. Con Fuoco compare "Raggio di Fuoco" in Incantesimi di focalizzazione, OK; la riserva focus mostra UN'icona (1 PF), OK. Primo Dono dell'Ascoltatore offre Fuoco/Conoscenza/Protezione/Viaggio; scelto Fuoco; il secondo offre solo Conoscenza/Protezione/Viaggio (non Fuoco): OK.
- Note: (a) l'unica icona di Punto Focus compare con classe `focus-icon used` (cioè consumata) appena creata la riserva: da verificare se è lo stato iniziale voluto (la riserva dovrebbe partire piena); (b) nel testo del talento, "Dedizione del Leone Splendente" e "incantesimi focus del Leone Radioso" nello stesso testo: nome archetipo incoerente; il talento ha tag "Legacy".
- Non verificato: il dominio Fuoco del Dono dell'Ascoltatore al posto di Fuoco già preso dalla Benedizione (la Benedizione non esclude Fuoco dal Dono: ok, domini diversi in feat diversi).
- Screenshot: shots/p4-incantesimi.png, shots/p4b-focus.png, shots/p4b-lb6.png
- File sospetto: n.d. (a: focus pool/stato `focusPoints`; b: src/data/translations.ts / archetipo "Bright Lion")
- Gravità: bassa (a, da chiarire), cosmetica (b)

### P5 — Godling Dedication + Claim Cardinal Domains (scelta dominio attivo)
- Esito: OK
- Passi: 1) fixture nuova (scratchpad, `g-god.json`) derivata da `F-guerriero-monk-dedication-L16` 2) slot classe L12: "Dedizione del Piccolo Dio" → riga figlia "Dominio della divinità": scelto Abominio 3) slot L14: "Rivendicare i Domini Cardinali" → tre righe figlie "Dominio (incantesimo di dominio avanzato) 1/2/3": scelti Ambizione e Freddo 4) pannello Effetti situazionali → "Scelte giornaliere" → select "Rivendicare i Domini Cardinali" 5) tab Incantesimi → Incantesimi di focalizzazione, cambiando il select.
- Atteso / osservato: la dedizione chiede il dominio (elenco domini, scelto Abominio): OK. Claim Cardinal non offre Abominio nella riga 1 (elenco comincia da Aria); nella riga 2 non offre più Ambizione (già presa): OK. Scelte giornaliere: select con "Abominio / Ambizione / Freddo" (il dominio della dedizione + i due rivendicati). Incantesimo di dominio iniziale tra i focus: Abominio → "Sollevare il Velo della Natura"; Freddo → "Dardo d'Inverno"; Ambizione → "Accendere l'Ambizione"; gli avanzati (Banchetto Terrificante, Vantaggio Competitivo, Polvere di Diamante) restano. Punti focus: 1 icona.
- Note: il pannello contiene anche il select "Dedizione del Piccolo Dio" con tipo di danno del giorno (resistenza), in italiano ("— nessuna —", Spirituale, Acido, …).
- Screenshot: shots/p5-situ.png, shots/p5-focus-Freddo.png, shots/p5-focus-Ambizione.png, shots/p5-focus-Abominio.png
- File sospetto: –
- Gravità: –

### P6 — Bouncy Goblin e Consult the Spirits ×2
- Esito: OK
- Passi: 1) due PG goblin L1 (retaggio Goblin Infrangibile) in fixture scratchpad `g-gob.json` (derivati da `F-guerriero-monk-dedication-L16`, livello 1); PG A: abilità di classe Guerriero = Acrobazia (Acrobazia addestrata), poi talento di stirpe "Goblin Saltellante" 2) PG B: stesso ma senza Acrobazia, stesso talento 3) fixture `g-spirits.json` (Guerriero L16 con aumenti di abilità Natura→maestro e Religione→maestro): due "Consultare gli Spiriti" in due slot talento di abilità.
- Atteso / osservato: A: compare la riga figlia "Goblin Saltellante — Abilità a tua scelta"; l'elenco offerto (Arcano, Atletica, Artigianato, Inganno, Diplomazia, Intimidire, Medicina, Natura, Occultismo, Intrattenere, Religione, Società, Furtività, Sopravvivenza, Furto) NON contiene Acrobazia: OK. B: nessuna riga di scelta, Acrobazia passa da N (+1) ad A (+4): OK. Consultare gli Spiriti: senza maestria nel picker il pulsante Seleziona è disabilitato (prerequisito rispettato); con Natura/Religione maestro è selezionabile; la prima copia offre Natura/Occultismo/Religione, la seconda solo Occultismo/Religione (non Natura): OK; nomi in italiano.
- Note: nel Consultare gli Spiriti vengono offerte anche Occultismo pur non essendo maestro in quella abilità (la regola chiede maestria in una delle tre per prendere il talento, ma la scelta è libera tra le tre: corretto per il testo).
- Non verificato: "nessun'altra abilità già addestrata nell'elenco" provata solo con un'altra abilità addestrata assente (nel PG A solo Acrobazia era addestrata oltre al nulla; non ho verificato l'esclusione di un secondo skill già addestrato, es. Atletica).
- Screenshot: shots/p6-A-options.png, shots/p6-B-after.png, shots/p6b-opts1.png, shots/p6b-opts2.png
- File sospetto: –
- Gravità: –

### P7 — "Sai Chi Sono Io?" (Do You Know Who I Am?) + Opzioni dei talenti
- Esito: OK (con una nota)
- Passi: 1) fixture scratchpad `g-dandy.json` (Guerriero L16 da `F-guerriero-monk-dedication-L16`, Intimidire maestro via aumenti, Dedizione del Damerino al L6) 2) talento "Sai Chi Sono Io?" (L12) in uno slot di classe 3) pannello Effetti situazionali → "Opzioni dei talenti" → select "Sai Chi Sono Io?" (— nessuna — / Città / Metropoli) 4) lettura di "Modificatori opzionali per un tiro" e del totale di Intimidire a ogni scelta.
- Atteso / osservato: scegliendo Metropoli: UN solo modificatore "+2 Circostanza – Intimidire (Sai Chi Sono Io?)"; con Città "+1 Circostanza – Intimidire"; totale Intimidire nella scheda sempre M +22 prima, dopo la scelta del talento e per ogni opzione: nessun cambio permanente. OK. Testo del talento in italiano.
- Nota (bassa): con "— nessuna —" il pannello offre comunque "+1 Circostanza – Intimidire (Sai Chi Sono Io?)" tra i modificatori opzionali, mentre il testo del pannello dice "Senza scelta la variante non si applica". Probabilmente il +1 base (città) è offerto sempre; è un toggle opzionale, ma l'etichetta può confondere.
- Non verificato: il valore nel tiro (la finestra dadi 3D non mostra il dettaglio del modificatore: schermata `shots/p7-roll.png`); Lethal Finisher e Death from Above non provati (non c'era tempo di costruire i prerequisiti, "se riesci").
- Screenshot: shots/p7-situ.png, shots/p7-Metropoli.png, shots/p7-Città.png
- File sospetto: src/utils/situationalEffects.ts (offerta del +1 senza scelta)
- Gravità: bassa

### P8 — Oggetti con modalità (Shawl of Seasons, Chimera's Claw)
- Esito: KO parziale (Shawl: logica OK, etichette inglesi; Chimera's Claw: scelta della testa NON trovata; sessione interrotta per budget)
- Passi: fixture `A-guerriero-hardlight-buckler-L6`. Shawl: tab Equipaggiamento → "+ Aggiungi equip." → "Scialle delle Stagioni" → Regala → "INVESTIBILE" (investito) → clic sul nome → dettaglio → "Opzioni oggetto → Scelta". Chimera's Claw: tab Armi → "+ Aggiungi arma" → "Artiglio della Chimera" → Regala → "Opzioni arma".
- Osservato Shawl: Velocità 30 ft → investito senza scelta 30 ft → scelta "Spring" 35 ft (OK) → tolto l'investimento 30 ft → reinvestito 35 ft (OK; la rimozione dell'oggetto dall'inventario non provata). KO etichette inglesi: select "Scelta" con "-- seleziona -- / Spring / Summer / Fall / Winter"; nel pannello Effetti situazionali toggle "Current Season", e modificatori con "solo se: Spring" / "solo se: Current Season"; "solo se: Solo con azione: Fare Buona Impressione" (prefisso doppio, misto).
- Osservato Chimera's Claw: l'arma compare in Armi come "+1 Artiglio della Chimera" (Magico) con modificatore opzionale "+2 Veleno Artiglio della Chimera [Solo se non è critico] (solo se: Dragon Head)" (etichetta inglese "Dragon Head"). Nessun controllo di scelta della testa trovato: "Opzioni arma" ha solo rune/materiale/personalizzazione (nessuna riga Testa/Head), il clic sul nome non apre dettagli, l'arma regalata da Armi non compare in Equipaggiamento (quindi nessun "Opzioni oggetto"). Il modificatore "solo se: Dragon Head" resta quindi non attivabile dall'utente se la scelta testa non esiste. Da confermare con un ricontrollo (potrebbe esistere un percorso diverso, es. oggetto aggiunto da browser equipaggiamento).
- Screenshot: shots/p8-shawl-detail.png, shots/p8-spring-sheet.png, shots/p8b-added.png, shots/p8b-options.png
- File sospetto: src/utils/weaponOptionalModifiers.ts, src/utils/situationalEffects.ts (etichette modalità non localizzate), UI "Opzioni oggetto" del dettaglio (modalità senza traduzione)
- Gravità: media (etichette inglesi; scelta testa mancante → alta se confermata)

## Riepilogo e stato
- Porta 5211, 1440x900, lingua IT. Esiti: P1 OK, P2 KO (inglese in Gestione Evocatore → Panoramica), P3 KO (arma preferita/fonte inglesi in /browse; incantesimi del chierico e lore inglesi), P4 OK, P5 OK, P6 OK, P7 OK (nota +1 senza scelta), P8 KO parziale.
- Anomalie fuori lista: "CD DEL EVOCATORE/STREGA" (articolo); tab "Divinità" tagliata nella strip di /browse; "Dedizione del Leone Splendente" vs "Leone Radioso" nello stesso testo; icona Punto Focus mostrata "used" appena creata la riserva (P4).
- Console: solo warning `[proficiency]` e meta apple-mobile-web-app-capable (rumore); nessun errore dell'app visto.
- Non verificato: Lethal Finisher/Death from Above (P7); rimozione dell'oggetto Shawl dall'inventario; testa di Chimera's Claw (P8).
- Fixture/script: scratchpad `.../scratchpad/qa/` (script p1–p8c, `g-*.json`); nessuna fixture nuova aggiunta al repo.

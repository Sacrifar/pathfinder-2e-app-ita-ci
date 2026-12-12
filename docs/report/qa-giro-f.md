# QA nel browser del giro F (#159 F1, #160 F3, #161 F2)

## Impostazione
- Base: `origin/lavoro/migliorie-6` (commit `624917abc`, include #159, #160, #161). Worktree `claude/qa-giro-f`, dev server Vite sulla **porta 5191** (fermato a fine lavoro).
- Browser: Chromium (cache Playwright 1248) con Playwright 1.64.1 e il kit `scripts/qa/lib.mjs`, **1440×900** e **375×812**, italiano con un passaggio in inglese, nessun login. I PG sono le fixture QA (`Q01` Guerriero L12, `Q04` Barbaro L18, `Q07b` Campione L14, `Q10` Mago L20, `Q17c` Inventore L20) modificate **in memoria** (`mutate`), mai nel repo. Nessun fix al codice: solo report.
- Screenshot dei punti notevoli in `docs/report/img/qa-giro-f/` (citati sotto).
- Nota: in «Opzioni arma» il pulsante che salva senza pagare è **«Salva senza pagare»** (non «Regala»).

## Sintesi
| Esito | Righe |
|---|---|
| OK | 2, 4, 5, 6, 7, 8, 10, 11, 16, 18, 19, 20 |
| OK con anomalie | 3, 13, 15 |
| KO | 1 (anteprima), 9 (desktop), 12, 14 (Lay on Hands) |
| Non provabile senza sessione GM | 17 |

## Tabella «fatte / mancanti»
| Dopo | Fatte | Mancanti |
|---|---|---|
| righe 1-8 | 1, 2, 3, 4, 5, 6, 7, 8 | 9-20 |
| righe 9-16 | 1-16 | 17-20 |
| fine | 1-20 (17 non provabile; 13 senza Magic Missile) | – |

## F1

### Riga 1 — Hyldarf's Fang e Godsbreath Bow: **KO parziale (anteprima)**
- Passi: Q01 senza equipaggiamento, aggiunti `Hyldarf's Fang` (1 mano) e `Godsbreath Bow` (2 mani). Tab Armi → «Opzioni arma» → «Salva senza pagare», riaperto 4 volte per arma.
- Visto: il danno extra della carta resta **+2d6** (Fang) e **+1d6** (Bow: la regola dell'oggetto è 1d6, non 2d6) dopo 4 salvataggi, nessun raddoppio. Nella sezione «Danno extra» delle opzioni non c'è nessuna riga della regola (solo il modulo di aggiunta); nei dati salvati `customization` resta `{}`.
- **KO**: l'anteprima («Risultato — Attacco: +22 · Danno: 3d6+2», `.rune-total-price`) **non include il danno della regola** (+2d6 / +1d6): atteso «il danno della regola», visto solo il danno base. Screenshot `r1-opzioni-2.png`, `r1-anteprima.png`. Gravità: bassa.

### Riga 2 — Arco con Elemental Ammunition (Moderate, Fire): **OK**
- Arco Lungo (2 mani) + `Elemental Ammunition (Moderate, Fire)` ×10 e `loadedAmmo`. Carta e pannello dadi hanno **un solo gruppo**: «Danno persistente 2d4 fuoco», «critico (×2) (2d4) ×2 fuoco», «triplo (×3) (2d4) ×3 fuoco»; il pulsante «Tiro del danno: 1d8 + 2 perforante» non contiene il persistente. Screenshot `r2-pannello.png`.

### Riga 3 — Envenomed Edge / Coating of Slime: **OK (con due anomalie)**
- Envenomed Edge (stirpe Tripkee, L13) e Coating of Slime (stirpe Fleshwarp + retaggio Created Fleshwarp) su Spada lunga. Un solo pulsante «1d4 veleno» / «1d4 acido (solo se: Senz'armi)» con «(solo su colpo critico)» sulla carta; nel pannello situazionale **nessuna** riga «Senza tipo – Danni». Screenshot `r3-edge.png`, `r3-slime.png`.
- Anomalie: Envenomed Edge compare anche sul **Pugno** (contundente: la regola vale per tagliente/perforante); Coating of Slime compare anche sulla carta della **Spada Lunga** (la regola vale per i Colpi senz'armi).

### Riga 4 — Dual-Handed Assault: **OK**
- Spada lunga a una mano: spunta «Assalto a Due Mani»; armata «Tiro del danno 1d10 + 7», dopo il tiro si spegne (titoli di nuovo 1d8). Spada bastarda: armata «1d12 + 7+1» (dado a due mani + bonus). Pugno e Colpo di Scudo senza spunta; Spada lunga a due mani senza spunta. Screenshot `r4-armato-2.png`.

### Riga 5 — Dazing Blow armato: **OK (nota)**
- Colpo Stordente armato: «Tiro del danno 1d8 + 7 contundente», critico e triplo contundenti. Il `title` del campo danni sulla carta resta «tagliente» (la carta mostra il danno base; il tipo cambia nel tiro).

### Riga 6 — Persistent Boost / Blood Rage: **OK**
- Inventore L20 + Persistent Boost: «Danno persistente 1d8 fuoco» (+ critico ×2 e ×3) su Pugno e Spada lunga; totale «1d8 + 6+1d6», senza il persistente.
- Barbaro (istinto Furiasangue) in Furia: «Danno persistente 4 sanguinamento», critico (4)×2, triplo (4)×3 su Pugno e Spada lunga; totale «1d8 + 19».

### Riga 7 — Ooze Ammunition: **OK**
- Munizione di Melma (Moderate) caricata nell'Arco lungo: danno del Colpo **acido** («1d8+2 acido» sulla carta; «Tiro del danno: 1d8 + 2 acido»; critico «(1d8+2)×2 + 1d10 acido»).

## F2

### Riga 8 — Fire Savvy: **OK**
- Nano con Fire Savvy + condizione Danni Persistenti: «Prova semplice per far finire i danni persistenti: fuoco CD 10 (CD 5 con aiuto) [Esperienza col Fuoco]». Senza condizione nessuna riga. Anche a 375 px (nessun overflow) e in inglese («Flat check to end persistent damage: fire DC 10 (DC 5 with help) [Fire Savvy]»).

### Riga 9 — Cat's Luck + Reliable Luck: **OK su mobile, KO su desktop**
- Mobile (tab TALENTI, tocco su «Fortuna del Gatto»): dettaglio di sola lettura con «**Frequenza: una volta all'ora (Fortuna Affidabile)**» sopra al testo originale «Frequenza una volta al giorno». Screenshot `r9-dettaglio-it.png`.
- **KO desktop (1440)**: il clic sul talento (piano livelli o pannello Talenti) apre il selettore/browser dei talenti, il cui dettaglio mostra solo «Frequenza una volta al giorno»: la riga «all'ora» non è raggiungibile. Screenshot `r7-cat-dettaglio-it.png`. Gravità: media. File sospetto: `FeatsPanel.tsx` (`getDetailNote` usata solo dal dettaglio di sola lettura; il clic desktop va a `onOpenFeatBrowser`).

### Riga 10 — Phantom Shroud: **OK**
- Indossato e investito: Colpo «Aculei» **+23** (= +21 +2 potenza) e **3d6** (greater striking). Con Handwraps of Mighty Blows +3 major striking: Aculei +24 / 4d6 e Pugno +24 / 4d4 (vale il massimo).

### Riga 11 — Berserker's Cloak: **OK**
- Barbaro in Furia istinto Furia: **Fauci** (2d10) e **Artiglio** (2d6); istinto animale: **nessuna**; Guerriero + Barbarian Dedication (animale) senza Instinct Ability: **Fauci e Artiglio**; con Instinct Ability: nessuna.

### Riga 12 — Bloodknuckles + Bendaggi: **KO**
- Passi: Bloodknuckles impugnati (worn + invested) e Handwraps of Mighty Blows +2 greater striking indossati e investiti.
- Atteso: valgono le rune migliori su tutti i Colpi senz'armi. Visto: il Pugno prende **+23 / 3d4** (rune dei bendaggi) ma la carta «+1 Colpitore Ferrimento Nocche Sanguinose» resta **+22 / 2d4** (rune proprie +1 striking). Screenshot `r8-bloodWraps-it.png`. Gravità: media. File sospetto: `fistStrike.ts` (`getHandwrapsRunes`: le rune proprie dell'arma vincono sempre su quelle dei bendaggi).

## F3

### Riga 13 — Fireball con Burn It!: **OK (Magic Missile non provato)**
- Mago L20 goblin + Burn It!: rango 3 «**+1 Bruciala!**», rango 4 «**+2 Bruciala!**», rango 5 «+2» (in inglese «+1 / +2 Burn It!»). Non provato: Magic Missile / Raffica di Forza (non inseribile nei preparati della fixture entro il tempo).
- Anomalia: la riga mostra «6d6+1», «8d6+1», «10d6+1»: un +1 costante sul danno che non viene da Burn It! (non indagato).

### Riga 14 — Oath of the Slayer: **KO parziale**
- Campione Q07b + Oath: «Imposizione delle Mani» non ha tiro dei danni nell'app (cella danni «—», pannello solo «CD incantesimo»): la spunta **non può comparire** su Lay on Hands (atteso: compare). Fireball (Mago + Oath, raddoppio «Oath Of The Slayer Double» acceso e spento): nessuna spunta (OK). Screenshot `r10-oath-it.png`. Gravità: media (o decisione di design: Lay on Hands non ha un tiro di danno).
- Anomalia lingua: nel pannello situazionale la riga si chiama «Oath Of The Slayer Double spento» (inglese in IT).

### Riga 15 — Chalice of Justice: **OK desktop; OK mobile con anomalia**
- Campione unholy (Abraxas) con Chalice of Justice in uso: «**Prosciugato 2 (da Calice della Giustizia)**»; PF 190 → **162** (−28 = 2×14). EN «Drained 2 (from Chalice of Justice)». Screenshot `r11-desktop-it-item.png`.
- Mobile (375): la riga si vede nella tab DIFESA. Il campo «PF massimi prima delle condizioni (override)» mostra **190**; scritto 200 → massimo **172** (200−28: Prosciugato tolto una volta). Screenshot `r15-mobile-difesa.png`.
- **Anomalia mobile**: la riga «Prosciugato 2 (da Calice della Giustizia)» compare **due volte** nella tab DIFESA (la nuova `small.mobile-save-note` e la scheda `ActiveConditions` che il mobile già mostra). Idem con Leaden Steps (`r17-leaden-375.png`). Gravità: bassa.

### Riga 16 — Leaden Steps + Unburdened Iron: **OK**
- Effetto «Passi di Piombo» dalla libreria: «**Sovraccarico (da Passi di Piombo)**» (EN «Encumbered (from Leaden Steps)»), CA −1. Velocità: senza talento 4,5 m → **1,5 m** (−3 m = −10 ft); con Unburdened Iron 6 m → **4,5 m** (−1,5 m = −5 ft). Screenshot `r12-iron-it.png`.

### Riga 17 — Pilgrim's Token: **non provabile senza sessione GM**
- Il badge «Vince i pareggi» (`gm.sessionTiebreakFirst`) esiste solo nell'ordine d'iniziativa di una sessione GM connessa (`SheetInitiativePanel`, `MobileInitiativePanel`, `e.tiebreakFirst`): senza login non compare in nessuna tab (provato con e senza gettone, desktop e mobile). Resta coperto dai test unitari. Nota: il suggerimento del badge («Istinti Elfici, Consapevolezza dell'Imboscata o Dedizione del Cronoscivolo») non cita il Pilgrim's Token.

### Riga 18 — Riposo lungo con Hillock Halfling: **OK**
- Q01 con PF 20, Costituzione 16, livello 12: anteprima «Punti ferita: 20 → **68** / 162» (Hillock) contro «20 → **56** / 164» (senza): **+12 = livello**. Dopo «Esegui Riposo Lungo (8 ore)» i PF salvati sono 68.

### Riga 19 — Aiuvarin: **OK**
- Umano + retaggio Aiuvarin: il selettore dei talenti di stirpe elenca **45** talenti, con «Atavismo Elfico», «Conoscenza Elfica», «Distacco Elfico», «Elfo Agile», «Familiarità con le Armi Elfiche», «Longevità Ancestrale», «Slancio Elfico». Umano senza retaggio: 19, nessuno elfico.

### Riga 20 — Robe of the Archmagi e Shadowpiercer: **OK**
- Robe indossata: Campione (divino) → «Stupefatto 2 (da Veste dell'Arcimago)»; Mago (arcano) → nessuna condizione. Shadowpiercer con Zon-Kuthon → «Prosciugato 4» e «Infiacchito 4 (da Perforaombre)», PF 190 → 134; con un'altra divinità → nessuna. Verificato anche in inglese. Screenshot `r16-shadowZon-it.png`.

## Passaggio a 375 px e in inglese
- 375 px: righe 2, 8, 9, 15, 16 verificate, **nessun overflow** (scrollWidth 375). Le altre righe (schede armi, finestre dadi) non sono state ripetute a 375.
- Inglese: righe 8, 13, 15, 16, 20 verificate.

## Anomalie fuori lista (una riga ciascuna)
1. Mobile DIFESA: la riga «X (da fonte)» di una condizione derivata è duplicata (vedi riga 15).
2. IT: «Oath Of The Slayer Double» in inglese nel pannello situazionale.
3. IT: «Munizioni Elementali (Moderate, Fuoco)» mezzo inglese («Moderate»).
4. Envenomed Edge sul Pugno (contundente) e Coating of Slime sulla Spada lunga (non senz'armi): la carta mostra il pulsante dove la regola non vale.
5. Mago L20: danno degli incantesimi con «+1» costante non spiegato (riga 13).
6. Il `title` del danno sulla carta non segue il tipo cambiato da Dazing Blow (riga 5).

## Non verificato
- Riga 17 (badge) e Magic Missile della riga 13.
- Le righe 1, 3-7 e 10-12 non sono state ripetute a 375 px né in inglese.
- Nessun controllo di contrasto/accessibilità.

## Chiusura
- Server Vite (porta 5191) fermato a fine lavoro; ogni script ha chiuso Chromium con `done()`.

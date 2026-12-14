# QA-A seguiti, desktop (solo report)

- Sessione: QA-A (brief di Coord-A), punta 6e98bab0. Nessun file di codice toccato.
- Porta dev server: 5191. Viewport 1440x900, lingua IT (EN solo dove indicato). Un solo Chromium.
- PG: seminati in `localStorage` da JSON costruiti dalla fixture `F-guerriero-monk-dedication-L16` (script e JSON in `<scratchpad>/qa/`, chiavi `qa-a-*`).
- Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\4c590ec7-90d1-4357-ae3a-dadaddf45a2e\scratchpad\qa\` (screenshot in `shots/`, testi in `out-*.txt`).

## File di seed e script (percorsi assoluti, per chi riprende P4-P8)
Cartella: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\4c590ec7-90d1-4357-ae3a-dadaddf45a2e\scratchpad\qa\`
- Generatore dei PG: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\4c590ec7-90d1-4357-ae3a-dadaddf45a2e\scratchpad\qa\chars.cjs` (lanciare con `node chars.cjs` da quella cartella; scrive in `chars\`)
- PG generati: `...\scratchpad\qa\chars\<chiave>.json` (p1a…p8) e `...\scratchpad\qa\chars\ids.json`; base: `...\scratchpad\qa\base.json` (fixture F)
- Librerie/script: `...\scratchpad\qa\lib.mjs`, `pw.mjs`, `lib2.mjs`, `probe.mjs`, `p1.mjs`, `p1dice.mjs`, `p3.mjs`, `p3a.mjs`, `p3b.mjs`, `p3c.mjs`; helper di ricerca dati: `finfo.cjs`, `byname.cjs`, `ids.cjs`, `sp.cjs`
- Screenshot: `...\scratchpad\qa\shots\`; testi: `...\scratchpad\qa\out-*.txt`

## Sommario esiti

| P | Percorso | Esito |
|---|---|---|
| 1 | Fonti Blessed One + Efreeti (Guerriero 12, Ranger 9, Campione 9) | OK (dadi di Lay on Hands non verificabili, vedi nota) |
| 2 | Monaco qi/Perfect Ki; Guerriero 10 strisce degli innati | Monaco OK, Guerriero 10 **KO** |
| 3 | Chronoskimmer, Golden Dragon's Bounty, Geomancer | Chronoskimmer OK, Golden Dragon OK, Geomancer PARZIALE (barra presente, resto non provato) |
| 4-8 | Vishkanya/Bardo/Kitsune, Godling, Mind Smith, Runefabbro, Catfolk Nine Lives | NON PROVATI (budget di sessione esaurito) |

## Percorsi

### P1 — Fonti Blessed One + Efreeti Magic (sr17-ui-fonti, sr8c-fonti-residui)
- Esito: OK (un punto non verificabile)
- Passi: 1) Guerriero 12 (Cha 16, Blessed One Dedication + Efreeti Magic) → Incantesimi → Focus e Innati. 2) Ranger 9 senza warden spells con la stessa combinazione. 3) Campione 9 (Iomedae) + Wizard Dedication → Focus.
- Atteso / osservato:
  - Guerriero 12, Focus: striscia unica «Incantesimi di focalizzazione (Divino) | Car +3 | Attacco +17 | CD 27 | Addestrato» = 12+2+3 (non esperto) / OK. Innati: striscia «Car +3 | +19 | CD 29 | Esperto» (innato arcano esperto al 12°) / OK. Nessun avviso di tradizione incompatibile sulla riga Lay on Hands / OK.
  - Ranger 9: Focus divino addestrato «+14 / CD 24» e innati arcano addestrato «+14 / CD 24» (blocco con Prof +2, non esperto) / OK.
  - Campione 9: Focus «(Divino) | Car +3 | +16 | CD 26 | Esperto» / OK.
  - Dadi di Lay on Hands: NON verificabile. «Lancia» sulla riga consuma il punto focus e non apre alcuna finestra dadi (l'incantesimo non ha riga danni né tiro: colonna Danni «—»); il clic sul nome apre il dettaglio testuale. L'atteso del report («clic su Lay on Hands apre i dadi con gli stessi numeri») non è riproducibile: da confermare con Coord-A se il tiro previsto sia quello dell'altro percorso (spell con attacco/danno).
- Screenshot: shots/p1a-loh-lancia.png, shots/p1a-focus.png, shots/p1c-campione9-focus.png
- File sospetto: n.d.
- Gravità: —

### P2 — Monaco con qi + Student of Perfection + Perfect Ki Expert; Guerriero 10 con due strisce innati (sr17-ui-fonti)
- Esito: Monaco OK; Guerriero 10 **KO** (media)
- Passi: Monaco 10 (Qi Spells, Student of Perfection Dedication fuoco, Perfect Ki Adept+Expert, innato occulto = Detect Magic da retaggio Felinide Liminale, innato divino = Ignition da background Zodiac Bound) → Focus e Innati. Guerriero 10 (Blessed One + Student of Perfection + Perfect Ki Adept/Expert + gli stessi due innati) → Focus e Innati. (Gli innati sono stati ottenuti da retaggio/background perché l'innato da talento con scelta di incantesimo — Awakened Jewel — seminato con `choices`/`choiceMap` non produce incantesimi nella scheda; vedi anomalie.)
- Atteso / osservato:
  - Monaco 10, Focus: due strisce «(Divino) Sag +3 / +17 / CD 27 / Esperto» e «(Occulto) Sag +3 / +17 / CD 27 / Esperto»; Innati: UNA striscia «Car +2 | +16 | CD 26 | Esperto» (grado di classe uguale: una striscia sola come atteso) / OK.
  - Guerriero 10, Innati: atteso due strisce (occulta esperta, divina addestrata). **Osservato: nessuna striscia**, solo l'intestazione generica (riquadro CD 26 / ATTACCO +16 con selettore A·E·M·L su «A»), Car +4, Prof +2 = addestrato per tutte le righe, anche per l'innato occulto (Individuazione del Magico) che col Perfect Ki Expert deve essere esperto (+18, CD 28). La finestra dadi dello stesso innato userebbe invece getSpellcastingStats con tradizione (esperto): striscia e tiro non coincidono.
  - Guerriero 10, Focus: tre strisce, di cui due identiche «(Occulto) Sag +0 | +14 | CD 24 | Esperto» (una per Perfect Ki Adept, una per Expert): doppione cosmetico.
- Screenshot: shots/p2b-guerriero10-innati.png, shots/p2a-monaco10-innati.png
- File sospetto: `src/utils/innateSpellStats.ts` (`innateStatsMatchHeader`: confronta il grado dell'intestazione col grado innato senza tradizione, quindi resta true con Perfect Ki) e `src/components/desktop/SpellsPanel.tsx:2065` (`showInnateStrip = innateSpells.length > 0 && (hasClassSpellcasting || !innateStatsMatchHeader(character))`). Doppione focus: raggruppamento in `getFocusStatsGroups` (`src/utils/spellPanelStats.ts`) per fonte `focus-feat:Perfect Ki Adept/Expert`.
- Gravità: media (dato mostrato sbagliato: l'occulto innato appare addestrato nella scheda); doppione focus cosmetica.

### P3 — Opzioni dei talenti (sr5-opzioni-talenti)
- Esito: Chronoskimmer OK; Golden Dragon's Bounty OK (a L8); Geomancer PARZIALE
- Passi:
  1) Chronoskimmer (Guerriero 6, Chronoskimmer Dedication): pannello situazionale «Opzioni dei talenti» → «Dedizione del Cronoscivolo» → «Stabilizza il tuo flusso temporale»; il pulsante iniziativa passa da «+11» a «21» (10+11); clic → finestra dadi «Iniziativa (Percezione) (Stabilizza il tuo flusso temporale)», TOTALE 21, senza d20; l'icona «Inserisci iniziativa (dado fisico)» risulta disabilitata; con «— nessuna —» torna «+11».
  2) Golden Dragon's Bounty (Bardo 8, talento `HvbVV8wjJmVmkYt7`, Dardi Aghiformi perforante e Palla di Fuoco noti): gruppo «Ricompensa del Drago d'Oro» con «— nessuna — / Ferro freddo / Argento» (a L8 niente Adamantio, giusto); scelto «Argento», clic sull'icona azioni della riga (apri lancio dadi): titolo «DARDI AGHIFORMI (ARGENTO)»; Palla di Fuoco senza suffisso; senza scelta nessun suffisso.
  3) Geomancer (Mago 4, Geomancer Dedication + Attunement Shift): il pannello offre «Dedizione del Geomante» e «Spostamento di Sintonia» con 9 opzioni terreno ciascuno (Acquatico, Artico, Deserto, Foresta, Montagna, Pianura, Cielo, Palude, Sotterraneo); scelto «Montagna» sulla Dedizione, nella tab Incantesimi compare la barra «Sintonia con il terreno» con «Montagna (incantesimi con il tratto terra)», testo della resistenza ai danni fisici, selettore «Rango dell'incantesimo» (1/2, giusto per un Mago 4) e pulsante «Attiva l'effetto»; la barra è larga 932/932 senza sbordare.
- Atteso / osservato: come sopra; tutto conforme per i punti provati.
- NON provato di P3: Attiva con rango 3 (serve un PG con slot di grado 3: Mago 5+) e resistenza fisica nel pannello Difesa; «Pianura» rango 2 con PF temporanei 2; Attunement Shift → «Foresta» (testo sui nemici, nessun pulsante) e ritorno a Montagna azzerando; Adamantio a L14 per Golden Dragon; tutto P3 a 375 px (il brief QA-A è solo desktop 1440).
- Screenshot: shots/p3a-chrono-click2.png, shots/p3b-roll-Dardi-Aghiformi-argento.png, shots/p3c-montagna.png
- File sospetto: n.d.
- Gravità: —

## Percorsi NON eseguiti (budget di sessione esaurito)
P4 (Vishkanya 13 Envenom, Bardo 18 Voce Discordante, Kitsune Change Shape), P5 (Godling 14 «Sovraccarica»), P6 (Mind Smith 8, selettore IT/EN, scheda Arma mentale), P7 (Runefabbro invocazioni IT), P8 (Catfolk Nine Lives, Morente, CD 10): non provati.

## Come riprendere (per chi continua)
- Dev server: `NODE_OPTIONS=--max-old-space-size=6144 npx vite --port 5191 --strictPort` dal worktree (task in background). Playwright 1.64.1 in `<scratchpad>/qa/` (`QA_PORT=5191 QA_PLAYWRIGHT_DIR=<scratchpad>/qa node <script>` lanciato DA quella cartella).
- `chars.cjs` genera in `chars/` i PG di tutti gli 8 percorsi, già pronti (chiavi p4a-vishkanya13, p4b-bardo18, p4c-kitsune, p5-godling14, p6-mindsmith8, p7-runefabbro, p8-ninelives): le feat sono seminate per slug, i talenti con scelta (Mind Smith, Godling…) vanno scelti dall'UI. `lib2.mjs` ha `start/open/clickText/bodyText`; `p3a.mjs`, `p3b.mjs`, `p3c.mjs` sono modelli (pannello situazionale = `.situational-header` + `xpath=..`).
- Lezioni nuove: (a) l'innato da talento con scelta di incantesimo (Awakened Jewel seminato con `choices`/`choiceMap`) NON produce incantesimi nella scheda (i test unitari guardano `getSpellSources`, non `innateSpells`): per un innato reale usare retaggio Felinide Liminale (occulto, Detect Magic) e background `zodiac-bound` con `backgroundChoice:'underworld-dragon'` (divino, Ignition); (b) l'abilità base si fissa con `abilityBaseScores` (gli `abilityScores` sono ricalcolati dai boost); (c) il Campione ha Lay on Hands solo con `deityId` (Iomedae `eErEiVmBqltYXFJ6`); (d) Lancia su un focus/cantrip consuma solo il punto: i dadi si aprono dall'icona azioni (`.spell-row-actions`, title «Apri il lancio dadi»).

## Anomalie fuori lista
- Awakened Jewel (innato da talento con scelta) non compare negli innati dopo aver seminato la scelta: da verificare via UI se sia un difetto reale o solo del seed (non indagato).
- Focus del Guerriero 10: due strisce identiche «(Occulto) …» (vedi P2).

## Errori di console
Nessun `error`/`pageerror` dell'app nei percorsi provati (solo i warning noti `[proficiency] Barbarian …` e `apple-mobile-web-app-capable`).

## Stato a fine sessione
Porta 5191: dev server avviato da questa sessione e fermato a fine lavoro; nessun Chromium aperto (ogni script chiude il contesto).

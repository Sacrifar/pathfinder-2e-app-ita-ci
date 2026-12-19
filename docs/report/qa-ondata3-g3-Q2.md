# QA ondata 3, giro 3 mirato, gruppo Q2 (senza login)

- Base: `origin/lavoro/migliorie-6` a `0ca831fc6`, dati rigenerati (`generate:pf2e-data`: invariati).
- Server: `vite --port 5253 --strictPort` (worktree `bacchette-o3-558965`).
- Kit: `scripts/qa/lib.mjs` più un helper nello scratchpad. Ogni fixture è importata da «Personaggi» → «Importa da file» (`filechooser`) e aperta dalla scheda nuova. La lingua si cambia dal globo della Home (`.language-toggle-btn`).
- Il DOM è letto direttamente, senza screenshot. Le icone dei tipi di danno sono lette da `aria-label`/`title`.
- Il Bardo della riga «Discordant Voice (ricetta corretta)» è creato dalla UI: «Nuovo personaggio», Umano, Accolito, Bardo, livello 18. A 375 è la stessa scheda, riaperta dopo `setViewportSize(375×812)`.
- Nessuno stato creato fuori dalla UI.

Esiti: **OK** = osservato uguale all'atteso; **DIF** = diverso, con il testo osservato; **Ricetta errata** = la ricetta non si può eseguire così com'è scritta.

## Tabella

| Riga | Larghezza | Esito | Osservato |
|---|---|---|---|
| f1-4 · 3B4 (modale del Guerriero) | 1440 | OK | Linguette su Panoramica, Posizioni, Specializzazione e di nuovo Panoramica: `top` sempre 183 (spostamento 0). Linguette alte 44, `min-height` calcolato `auto`. Modale alto 720 su 900 (80%), `max-height` 720px. Il contenuto lungo scorre dentro `.modal-content` (691/566). Modale 758/758, pagina 1440. |
| f1-4 · 3B4 | 375 | OK | `top` 101/101/149/149 uguali su tutte le linguette; altezza 44, `min-height` 44px; modale 375/375. |
| f1-10 · FL-4 (titoli dei tiri) | 375 | OK | «Tiro salvezza: Riflessi» (da «Riflessi +13» in Difesa), «Prova di Atletica», «Prova di Percezione». |
| f1-10 · FL-4 | 1440 | OK | Tessera «RIF +13»: «Tiro salvezza: Riflessi»; riga «Atletica»: «Prova di Atletica»; «Percezione +7»: «Prova di Percezione». |
| f1-11 · Regole varianti | 1440 | OK | Nessuna regola: «Attive: 0/6». «Archetipo Gratuito» acceso: «Attive: 1/7». Con anche la sotto-opzione «Ignora Restrizione Dedica»: «Attive: 2/7». In inglese con l'Archetipo acceso: «Active: 1/7»; spento: «Active: 0/6». |
| f1-11 · Regole varianti | 375 | OK | Stessi valori: 0/6, 1/7, 2/7; inglese «Active: 1/7» e «Active: 0/6». Pagina larga 375. |
| r1 · Difesa, tabella delle armature (A-guerriero-rune-incorporate-L5) | 1440 | OK | Italiano: «Senza armatura / Leggera / Media / Pesante :: A* E M L». Inglese: «Unarmored… :: T* E M L». Ogni pallino largo 18 px in entrambe le lingue. |
| r1 · Difesa | 375 | OK | Uguale a 1440: «A E M L» in italiano, «T E M L» in inglese, pallini da 18 px, pagina 375. |
| r1 · Cineticista (O3S2-cinetista-acqua-L13), pannello impulsi | 1440 | OK | Linguetta «Impulsi»: intestazione «Attacco impulso A E M L Cos +5 \| Comp +4 \| Liv. +13 \| Altri +0», gradi «A* E* M L». |
| r1 · Cineticista | 375 | DIF | A 375 l'intestazione degli impulsi non compare. La linguetta «Attacco» ha solo le competenze delle armi («Semplice A E M L +21», le lettere sono giuste). La finestra della classe («Privilegi e scelte di classe») ha le linguette «Panoramica» e «Impulsi (0)», senza la riga «A E M L». Da chiarire se a 375 il pannello impulsi debba esistere. Anche «Impulsi (0)» per un Cineticista di 13° con impulsi è sospetto (`ImpulsePanel` / modale del Cineticista). |
| r1 · Inventore (O3S4-inventore-sovraccarico-L5) | 1440 | OK | Pannello situazionale: «Sovraccarico (successo)» e «Sovraccarico (successo critico)», con fonte «Danni dei Colpi (Sovraccarico)». Nessun «Sovralimentazione» in nessuna linguetta né nella finestra della classe (4 linguette). Portando il livello a 19 dalla UI, il piano mostra «SOVRACCARICO ESPERTO» (3°), «SOVRACCARICO MAESTRO» (7°) e «SOVRACCARICO LEGGENDARIO» (15°). |
| r1 · Inventore | 375 | OK | Stesse righe situazionali (linguetta «Difesa»); finestra della classe e piano uguali; 0 «Sovralim». |
| r1 · Catalogo talenti «Discordant Voice», ricetta del brief (Barbaro 20°) | 1440 / 375 | Ricetta errata | Fixture Q04-barbaro-guardia-ulfen-L18 portata al 20° dalla UI. Slot di classe del 18° e del 20°, filtri «Classe» e «Tutti»: «Voce Discordante» e «Discordant Voice» danno 0 risultati. Nei dati è un talento del **Bardo** di 18° (`feats/class/bard/level-18/discordant-voice.json`, prerequisito «courageous anthem»). |
| r1 · Discordant Voice, ricetta corretta (Bardo 18°, slot di classe) | 1440 | DIF (bassa, colore) | Le ricerche «Discordant Voice» e «Voce Discordante» trovano la riga «Voce Discordante Liv. 18 Classe» con l'icona di avviso. `title` e `aria-label`: «Non verificabile in automatico, controlla tu: Inno Coraggioso». La riga resta selezionabile («Seleziona» abilitato). L'icona sta dentro la riga (674-697, bordo destro della riga 697). **Colore calcolato dell'icona `rgb(13, 13, 13)` (quasi nero), non arancione** come dice l'atteso. |
| r1 · Discordant Voice, ricetta corretta | 375 | DIF (bassa, colore) | Stesso testo e stessa riga selezionabile. Icona 330-353 dentro la riga (bordo destro 353), pagina 375: la riga non si allarga. Colore `rgb(13, 13, 13)`. |
| r1 · Carta 43 del mazzo dei critici | 1440 | OK | Pescata a mano («Colpo») dalla finestra della Spada Lunga: «COLPO CRITICO · CARTA N. 43 / I Miei Denti! / Contundente / Finché non viene curato, il bersaglio deve superare un tiro puro CD 5 per lanciare incantesimi con la componente verbale.» |
| r1 · Carta 43 | 375 | OK | Stesso testo, «I Miei Denti!». |
| r2 · 3E7 (O3S2-evocatore-eidolon-L5) | 375 | OK | Linguetta «Azioni»: una sola carta «Manifestare l'Eidolon»; «Agire Insieme» e «Condividere i Sensi» una volta sola ciascuna. Il dettaglio dice «3 Azioni» e «Tratti: Concentrazione, Manipolare, Evocatore, Teletrasporto, Primordiale»; nessun «Manifestazione». |
| r2 · 3E7 | 1440 | DIF | Una sola carta (`action-card action-source-feat`) e nessun doppione, ma **il dettaglio non mostra i tratti**. Testo intero della finestra: «Manifestare l'Eidolon [Chiudi] [3 Azioni] Il tuo eidolon appare … (arcano, divino, occulto o primordiale).» Manca la riga «Tratti:» che a 375 c'è. |
| r2 · FB3 (O3S2-esemplare-lama-L10) | 1440 | OK | La carta «Pugno» non ha la voce «Lama Scintillante». Sotto «Spada Lunga» spunto «+2 Spirituale Lama Scintillante: +2 spirituale». «Tira attacco: Spada Lunga +19»: nella finestra la stessa voce è spuntata. «Danno»: «Tiro del danno: Spada Lunga ([tagliente]) (+2 [spirituale] Lama Scintillante: +2 [spirituale]) · +5 · +4 [spirituale]»; dopo il tiro la spunta è spenta. |
| r2 · FB3 | 375 | OK | Uguale a 1440 (linguetta «Attacco»). |
| Mazzo 1 · CA 1 (O3S1-guerriero-armi-L8) | 1440 | OK | d20 7: «SUCCESSO CRITICO», nessun «Pesca la carta del colpo critico», riga «Mazzo dei critici, pesca: Colpo / Fallimento». 20 naturale: «NATURALE 20!» + «SUCCESSO CRITICO», con il pulsante. 1 naturale: nessun banner, «Esito: Successo», nessun pulsante. |
| Mazzo 1 | 375 | OK | Stessi tre casi (15, 20, 1), stesso testo. |
| Mazzo 2 · CA 46 | 1440 | OK | d20 4: «FALLIMENTO CRITICO», senza pulsante. 1 naturale: «NATURALE 1!» + «FALLIMENTO CRITICO» + «Pesca la carta del fallimento critico». 20 naturale: «Esito: Fallimento», nessun banner né pulsante. |
| Mazzo 2 | 375 | OK | d20 14: banner senza pulsante. 1 naturale: banner con pulsante. 20 naturale (ripresa, 64° tiro): «Esito: Fallimento», nessun banner né pulsante. |
| Mazzo 3 · Affilata senza CA (O3S1-guerriero-affilata-L13) | 1440 | OK | Spada Lunga, 19: «19 NATURALE!» + «Pesca la carta del colpo critico». Mazza, 19: nessun banner, nessun pulsante. Mazza, 20: «NATURALE 20!» con il pulsante. |
| Mazzo 3 | 375 | OK | Uguale. |
| Mazzo 4 · Affilata con CA 45 | 1440 | OK | Spada, 19 (ripresa): «SUCCESSO CRITICO», «Esito: Successo critico (Affilata)», con il pulsante. Spada, 18: «Esito: Fallimento», nessun banner. Spada, 20: «NATURALE 20!» + «SUCCESSO CRITICO» + pulsante. Mazza, 19: «Esito: Successo», nessun banner. Mazza, 20: banner e pulsante. |
| Mazzo 4 | 375 | OK | Stessi cinque casi, stesso testo. |
| Mazzo 5 · Testo del pannello | 1440 | OK | Descrizione sotto «Mazzo dei critici» identica all'atteso, parola per parola. |
| Mazzo 5 | 375 | OK | Stesso testo; riquadro dell'interruttore 45-330 px, pagina 375 (nessuno scorrimento orizzontale). |
| Mazzo 7 · Variante mortale | 1440 | OK | Prima dell'accensione solo «Mazzo dei critici». Dopo l'accensione compare «Variante mortale» (`aria-pressed=false`) con la descrizione attesa, parola per parola. Accesa: «Attive: 0/6». CA 1 e d20 14: «SUCCESSO CRITICO» + «Pesca la carta del colpo critico». Spenta: CA 1 e d20 10: banner senza pulsante. |
| Mazzo 7 | 375 | OK | Stesso comportamento (d20 9 con il pulsante, d20 15 senza). Pulsanti dentro il pannello (45-330), «Rimescola i mazzi» 49-206 alto 44, pagina 375. |
| Mazzo 8 · CD di classe sulla carta | 1440 | OK | Colpo: «Il bersaglio deve superare un Tiro Salvezza Tempra CD 24 o contrarre la Febbre della Sozzura (Pathfinder Bestiary 258).» Fallimento: «Devi tentare un Tiro Salvezza Tempra CD 24. …». La versione inglese («fortitude save DC 24») non è stata provata. |
| Mazzo 8 | 375 | OK | Colpo: «…Il bersaglio deve superare un Tiro Salvezza Tempra CD 24 o muore.» Fallimento: «Tenta un Tiro Salvezza Tempra CD 24. …». |
| Q21b · Dedizione dello Spettro (Q21b-taumaturgo-L17) | 1440 | DIF (bassa, testo) | Portato al 18° dalla UI; slot di classe, ricerca «Dedizione dello Spettro». La riga ha l'icona e resta selezionabile. Testo osservato: «Non verificabile in automatico, controlla tu: **Sei morto e sei tornato come fantasma.**» L'atteso è «…: sei morto e sei tornato come fantasma» (minuscola, senza punto). Colore dell'icona `rgb(13, 13, 13)`. |
| Q21b | 375 | DIF (bassa, testo) | Stesso testo, con la «S» maiuscola e il punto finale; icona dentro la riga (bordo destro 353), pagina 375. |

## Difetti trovati (DIF)

1. **3E7 a 1440: il dettaglio di «Manifestare l'Eidolon» non mostra i tratti.** A 375 la stessa finestra ha «Tratti: Concentrazione, Manipolare, Evocatore, Teletrasporto, Primordiale». Probabile componente del dettaglio delle azioni nella scheda desktop. Gravità media: un'informazione di regole manca solo su desktop.
2. **Cineticista a 375: manca l'intestazione «Attacco impulso A E M L».** La finestra della classe mostra «Impulsi (0)» per un Cineticista di 13°. Gravità media, se a 375 il pannello impulsi deve esserci.
3. **Icona di avviso del prerequisito non arancione** (Voce Discordante e Dedizione dello Spettro): colore calcolato `rgb(13, 13, 13)`. È la classe `item-level-warning item-prereq-unverifiable`. Gravità bassa.
4. **Testo dell'avviso di Dedizione dello Spettro**: «Sei morto e sei tornato come fantasma.» al posto di «sei morto e sei tornato come fantasma». Gravità bassa: è la sola differenza di maiuscola e punto dal testo atteso.

## Ricette da correggere

- r1, «Catalogo talenti»: «Discordant Voice» non è un talento del Barbaro ma del **Bardo di 18°**. Ricetta corretta, provata sopra: Bardo di 18° o più, slot di classe, ricerca «Discordant Voice» / «Voce Discordante». Il testo dell'avviso diventa «…controlla tu: Inno Coraggioso».
- Mazzo 1: «la CA resta 1» non vale. Il campo CA si svuota a ogni tiro (`RollOutcome`, `key={roll.id}`), quindi va riscritto dopo ogni «Attacco».

## Non verificato

- Mazzo 8 in inglese («fortitude save DC 24»).
- Il Bardo a 375 è la stessa scheda vista con viewport 375×812 (`isMobile` non emulato), non un profilo telefono a parte.

## Comandi

- `git fetch` e `git reset --hard origin/lavoro/migliorie-6` (0ca831fc6); `npm run generate:pf2e-data` (invariato).
- `npx vite --port 5253 --strictPort` in background.
- Script Playwright nello scratchpad (`QA_PORT=5253`, `QA_PLAYWRIGHT_DIR=~/.pf2e-qa`), un Chromium alla volta.

# QA seguiti buff 3: sessione B (incantesimi, impulsi, dadi)

- Branch: `fix/seguiti-buff-3` (worktree condiviso). Porta dev server: 5231. Lingua IT.
- Viewport: desktop 1440×900 impostato esplicitamente; mobile 375×812 dove indicato.
- PG: creati dall'interfaccia (Umano/Accolito, L9: Monaco, Campione, Mago, Chierico, Guerriero, Psichico, Stregone) e poi ritoccati in `localStorage` (retaggio, dedica, buff); Cineticista da fixture `E-cineta-weapon-infusion-L5.json` portato a L18 con cinque cancelli e impulsi seminati.
- Sola lettura: nessun fix, nessuna modifica a `src/`.

## Percorsi

### B1: Innati, competenza e caratteristica (Monaco L9 con qi, Campione L9)
- Esito: OK (1440 e 375; l'aspetto a 375 non è stato guardato a occhio, solo `scrollWidth` 375/375 e testo della striscia)
- Passi: PG Umano creato dall'UI (L9), `heritageId` = Lucertoloide Makari, Sag 18 / Car 10 (Car +0), scelta "Lancia Divina" nello slot del retaggio; Monaco con talento "Incantesimi del Qi" (Impeto di Qi) → compare la tab Incantesimi. Tab Incantesimi → Innati, lettura della striscia/intestazione, clic sull'icona azioni della riga, lettura della finestra dadi.
- Atteso / osservato: Monaco striscia "Incantesimi innati | Car +0 | Attacco incantesimo +13 | CD incantesimo 23 | Esperto"; finestra dadi "Lancia Divina | Attacco incantesimo (+13) | CD 23": coincidono, a 1440 e a 375. Campione: nessuna striscia (l'intestazione standard mostra CD 23, +13, badge A+E accesi = Esperto, "Car +0 | Prof +4 | Liv +9"); finestra dadi +13 / CD 23: coincide. 
- Screenshot: `qa-buff-seguiti-3-shots/B-b1-Monaco-d-lista.png`, `B-b1-Monaco-d-dadi.png`, `B-b1-*-m-*.png`, `B-b1-Campione-d-lista.png`
- File sospetto: n.d.
- Gravità: n.d. (nessun difetto)
- Nota: la striscia degli innati del Monaco ha caratteri molto piccoli a 1440 (riga sotto le sottotab), solo estetica, già così nel design della striscia.

### B2-B8: NON PROVATI (budget di sessione esaurito dopo B1)
Preparati e riutilizzabili: PG già creati nel profilo `bd` (desktop) del kit QA nello scratchpad della sessione (cartella `qa/`, `ids.json`): Monaco, Campione, Mago, Chierico, Guerriero, Psichico, Stregone (tutti Umano/Accolito L9, Mago/Chierico/Guerriero/Psichico/Stregone ancora senza retaggio e senza scelte). Script pronti: `innato.mjs` (retaggio Makari + scelta Lancia Divina), `b1d.mjs` (striscia + finestra dadi, `d`/`m`), `cin.mjs` (Cineticista L18 con cinque cancelli: aria, legno, metallo, fuoco, acqua; impulsi seminati `hell-of-1-000-000-needles`, `rain-of-razors`, `ignite-the-sun`, `living-bonfire`, `dash-of-herbs`, `oceans-balm`, `consume-power`, `fresh-produce`, mai eseguito). 

## Anomalie fuori lista
- Nessuna.

## Cosa non è stato verificato
- Tutto B2-B8. Errori di console: non controllati (`console.log` del kit nella cartella di lavoro).

## Chiusura
- Dev server porta 5231: vedi messaggio al coordinatore.


# Revisione #489: bug leggibili nell'export Obsidian (claude/obsidian-bug-leggibili)

HEAD `c5c5257cd`, diff contro `origin/lavoro/migliorie-6`: 5 file. La revisione è in sola lettura.

## Come l'ho provata

Ho fatto un'esportazione vera, in due corse sulla stessa cartella, nello scratchpad `r489/`:
1. Ho estratto due copie con `git archive`: base `32a67c434` e branch `c5c5257cd`.
2. Ho creato un vault di prova `r489/vault` (con `.obsidian`). Dentro ho messo una nota dell'utente fuori dalla cartella generata (`Altro/mia nota.md`) e la destinazione `vault/Pathfinder 2e`.
3. Prima corsa con la base: 206 file, con i bug in `Bug/Bnnn.md`.
4. Ho aggiunto a mano `Bug/appunto mio.md`, un file nella cartella generata che non è nel manifest.
5. Seconda corsa con il branch: 206 file, «scritti 169, invariati 37, tolti 157», 0 avvisi.
6. Ho controllato link e nomi con `r489/links.cjs` e il frontmatter con `js-yaml`.

## Esito: 0 alte, 0 medie, 0 basse

## Controlli

### Pulizia
- La pulizia toglie i 157 `Bug/Bnnn.md` del manifest precedente, e nessun `Bnnn.md` resta.
- `Bug/appunto mio.md`, che non è nel manifest, resta e `Bug/` non viene cancellata.
- La nota fuori dalla cartella generata (`vault/Altro`) resta intatta.
- Nel codice: si cancella solo ciò che il manifest elenca (`insideDestination`: forma di `OWN_PATH`, niente `..`, percorso dentro la destinazione), mai in modo ricorsivo. Una cartella si toglie solo se è vuota.

### Nomi dei file
- Ci sono 157 note `Bug/Bnnn · sintesi.md`, al massimo 60 caratteri.
- Nessun nome ha caratteri vietati da Windows o dai wikilink (`<>:"/\|?*#^[]`, caratteri di controllo), né punto o spazio finale, né nomi riservati (CON, NUL…).
- Il percorso più lungo nel mio vault è di 159 caratteri.
- Esempi: «B004 · Titolo e colore del tiro Danno senza tipo di danno», «B737 · «Copia blocco statistiche» - CA 10, PF «28-19»…».

### Link
- I link sono 666 in 208 file.
- Nelle tabelle tutti gli alias usano `\|`.
- **Nessun link rotto**, con una sola cautela: 4 link puntano a B311 e B603, i cui nomi finiscono con «…equipment.it.json» e «…spells.it.json». Il file è `….json.md` e il link non ha «.md».
  - Obsidian aggiunge «.md» a un link senza estensione nota, e i nomi con un punto (per esempio le note giornaliere «2026.12.05») si risolvono.
  - Il mio controllo, più severo, li ha segnalati. Non li conto come rilievo, ma li ho annotati come primo punto da guardare in Obsidian.
  - Se dessero problemi, si risolve togliendo il punto finale dalla sintesi (per esempio sostituendo «.json» con «json»).

### Frontmatter
- I 157 frontmatter dei bug sono YAML valido.
- `sintomo` è sempre una stringa, anche con due punti, virgolette e «#».

## Note

- Dopo la corsa, una nota dell'utente che linkava `Bug/B004` resta con il link rotto. È inevitabile con il cambio di nome. Il delegato ha controllato che nel vault vero non ce ne siano.
- Nel vault vero il delegato riporta «tolti 159»: sono i 157 bug più 2 note di difetto non più generate. Nella mia prova, partita da zero con la base, ne escono 157. I numeri tornano.

## Non verificato

- Non ho aperto il vault in Obsidian, quindi la resa dei riquadri `[!bug]+/-` e dei link di B311 e B603 non l'ho vista.
- Non ho eseguito la suite dell'audit (`obsidianEsporta.audit.test.ts`).

# Revisione #734: compagni e testi, seguiti (claude/fix-compagni-testi, punta cbcaf74e9)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Ho rivisto in sola lettura il diff `7887864de..cbcaf74e9` (8 commit più l'unione della base). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (024558f5f). Non ho lanciato test.

## Scelte del glossario

- **Land Speed = «Velocità sul terreno».**
  - Alla base è la forma più usata in `src` (99 occorrenze, contro 53 di «terrestre», 38 di «di terra», 10 di «a terra»).
  - La regola `velocita-tipi-maiuscola` aveva «Velocità terrestre» nel campo `correct`, ma nel `motivo` usava già «Velocità sul terreno». Il glossario non aveva la voce, quindi non contraddice una decisione registrata.
  - La regola nuova `velocita-sul-terreno` blocca «terrestre / di terra / a terra / sulla terraferma». La lettera dopo «terra» evita di colpire «terraferma» e simili.
  - È una scelta di termine nuova: va nell'elenco per l'utente. ✓
- **«sé stesso» con l'accento.**
  - È già la forma del glossario: «Armonizzare Sé Stessi» è approvato, e la riga 250 dice «sposta sé stessa».
  - La regola `se-stesso-accento` lascia stare il verbo («come se stessi usando», «se stessi» seguito da un gerundio).
  - Il limite è dichiarato nel report: un riflessivo scritto proprio in quei contesti sfuggirebbe, ed è un caso raro. ✓
- **«leukodaemon»:** come nella tabella dei nomi delle creature. ✓
- **Rune nelle descrizioni del Campione:** i nomi ora sono quelli del catalogo (`weaponRunes.ts`): Terrificante, Terrificante (Superiore), Tocco Spettrale, Ritorno, Mutevolezza, Vitalizzante, Astrale, Brillante, Straziante, Affilata, Sacro/Empio. ✓
- **Aggiunte alle descrizioni:** «Changing the rune doesn't restore abilities…» per Armamento Radiante e Paragone, e lo «Speciale» di Scudo del Giudizio. Sono nel JSON dei talenti, IT ed EN. ✓

## Tre delle nove creature contro l'inglese

- **`ice-worm-swarm`:** dieci frasi su dieci, nello stesso ordine. Il paragrafo «L'umile verme trivellatore…», che l'inglese non ha, è tolto. La chiusa è quella dell'originale («Found tunneling through the glaciers…» → «…a tutto ciò che toccano»). ✓
- **`empress-ice-worm` (n3b-02):** ciclo di vita dell'imperatrice, poi le quattro frasi comuni ai vermi, poi quella dei ghiacciai, come in inglese; niente paragrafo in più. ✓
- **`metal-scamp`:** c'è la frase che mancava («Gli scamp del metallo, capricciosi e distruttivi, sono forze di entropia autoproclamate…»), seguita dall'aspetto. ✓

Nota di stile, non un rilievo: «Presenti mentre scavano gallerie nei ghiacciai» rende «Found tunneling through the glaciers» in modo un po' rigido («Si trovano a scavare gallerie…» sarebbe più naturale). Era già così prima, nelle frasi comuni a tutte le schede.

## Il resto

- **Tratti dei compagni personalizzati.**
  - Sulla carta e in stampa, per tutti e quattro i tipi: compagno animale, altro compagno, eidolon, famiglio.
  - Un tratto del gioco, scritto in inglese o in italiano, diventa lo slug e viene tradotto; un testo libero resta com'è.
  - Nessun doppione grazie al `Set`. Vengono solo mostrati, nessun numero cambia. ✓
- **Pulsante:** «Aggiungi famiglio o compagno» / «Add familiar or companion». ✓
- **Descrizioni dei potenziamenti del Campione:** sotto ogni potenziamento posseduto, nella lingua della scheda. ✓

## Non verificato

- **Controlli:** test, guardie, `tsc -b` e build non li ho lanciati.
- **Browser:** le ricette restano al QA.
- **Fuori ambito, già segnalato da U:** «ali gossamer» ancora in inglese in `n4a-02`, e «gossamer» anche in `n2a-03` e `n5c-02`. Da assegnare.

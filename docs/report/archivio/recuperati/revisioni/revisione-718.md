# Revisione #718: innati, quinto giro (claude/fix-innati-5, punta 90993f671)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto alla base attuale 14e7623f7, che il ramo contiene già, censimento rifatto con uno script sui JSON di `src/data/pf2e` (identici a quelli del ramo) e description JSON. Non ho lanciato test né `tsc -b`.

## 1. Modificatore che nomina Percezione (o un'abilità) e iniziativa
- **Codice** (`initiativeSkill.ts`, `isTwinOf`): un modificatore dell'iniziativa viene scartato se ha una fonte ricavata dalla scheda (`effect|feat|classFeature|equipment|customPack`) e se la statistica tirata ha un modificatore con la stessa fonte, lo stesso tipo e lo stesso numero.
  - Sostituisce il controllo per id, che valeva solo per gli effetti.
  - I modificatori aggiunti a mano non sono toccati.
  - Con un'iniziativa su un'abilità si confrontano i modificatori di quell'abilità.

  Che conti una volta è giusto: è lo stesso modificatore della stessa fonte, e l'iniziativa è un tiro di quella statistica.
- **Censimento rifatto:** ho cercato le regole `FlatModifier` che toccano sia l'iniziativa sia Percezione o un'abilità, con lo stesso tipo e lo stesso numero, in talenti, effetti, oggetti, azioni, retaggi e privilegi.
  - **Senza tipo:** solo effetti, cioè Daydream Trance (−1) e i quattro Juggernaut Mutagen (−2), già trattati dalla #714. Nessun talento.
  - **Con tipo:** lo stendardo dell'Ululato Primevo (oggetto +1), Starsong Nectar (stato +3), il dono Moderato di Besmara (stato +2) e Cover (circostanza), con Ant Kholo (circostanza +1). Lo stesso tipo non si cumula, quindi non raddoppiavano. Coincide con il report di V.
  - **Regole scritte a mano:** né `featSupplementRules` né `errataSystem` hanno regole sull'iniziativa.

  Quindi nessun talento dei dati cambia comportamento. La correzione serve ai talenti fatti in casa e alle regole `['skill-check', 'initiative']`, provati nei test nuovi.

## 2. RollableStatBox e CSS
- `RollableStatBox.tsx` non era importato da nessuno; tolta anche la sua voce dell'audit del testo.
- **Regole CSS tolte:**
  - `.stat-box.rollable`, `.stat-box-roll-hint`, `.stat-box-label`, `.stat-box-value`;
  - le varianti `.stat-box.hp`, `.hp.low-hp`, `.ac`, `.save-box` e `.ability-box`;
  - `@keyframes pulse-red`.
- **Nessun altro lettore:**
  - in nessun `.tsx` o `.ts` compaiono `stat-box-label`, `stat-box-value`, `stat-box-roll-hint`, `low-hp`, `save-box` o `ability-box`;
  - `pulse-red` lo usava solo la regola tolta;
  - `.stat-box` semplice resta, perché lo usano `EquipmentBrowser` e il test `lotto2lTesti`, senza le classi figlie tolte;
  - `rollable` resta su altri elementi (`perception-display`, `initiative-display`, `save-item`), che non dipendevano da `.stat-box.rollable`.

## 3. «Grig»
La riga `gfXSF1TafBAmZo2u` del registro ora si chiama «Kirakor Sprite». C'è un test che controlla ogni riga di retaggio contro il nome del retaggio. Il nome a schermo era già giusto, come avevo visto nella #714; anche la fixture I4d è allineata.

## 4. Effetti di libreria, confrontati col testo
- **Expel Maelstrom:**
  - successo: −1 di stato a tiri salvezza e abilità per 1 minuto;
  - fallimento: −2 per 10 minuti;
  - fallimento critico: come il fallimento, più una voce a parte «Sfortuna», da accendere insieme (tira due volte e tieni il peggiore, un uso, effetto di sfortuna).
  - Sono voci ricevute, cioè le accende chi subisce l'effetto. La scelta del grado e la GrantItem di Foundry sono tolte con una nota che lo spiega.
- **Invoke Offense:**
  - attacco senz'armi da 1d8 spirituale;
  - rune del colpo potente al 5°, superiore al 12° e maggiore al 20°, scritte come tre regole con predicato sul livello. Il `ternary` di Foundry il lettore delle rune non lo legge.
- **Invoke Defense:** resistenza pari a metà livello al tipo scelto. Riaccendendo la voce si rinnova, senza raddoppiare: «you lose the previous resistance».
- **Invoke Movement:** Velocità pari alla Velocità base nel tipo scelto, la metà per scavare. Le scelte sono scritte a mano, perché la scheda non ha la lista `speedTypes`.
- **Durata delle Invocazioni:** «for the duration of your spirit trance». `partOf` le lega alla trance: prendono i round rimasti e finiscono con lei.
- **One with the Spirits:**
  - guarigione rapida 5, Occultato, runa Tocco Spettrale;
  - danno spirituale come interruttore del pannello situazionale. È una scelta del giocatore, quindi è giusto che sia attivabile, e riaccendendo riparte spento;
  - la rianimazione a 30 PF e il divieto di Nascondersi sono nella nota, perché dipendono da un evento.
- **Trance of Celerity:** +1,5 m di stato alle Velocità per 1 minuto, che diventano +3, +4,5 o +6 m con Maledetto 2, 3 o 4 (`max(5, 5 × cursebound)`).

  Nota senza rilievo: il testo dice «if you become Cursebound 2 at any point during this duration», quindi il bonus resta anche se Maledetto scende. La formula invece legge il valore attuale. Nel minuto di durata Maledetto non scende in pratica (si abbassa con Rifocalizzare, che dura 10 minuti), quindi la differenza non si vede al tavolo.
- **Contatori:** `countdown` dalla durata dell'effetto, aggiunto anche a Enter Spirit Trance; le Invocazioni sono legate alla trance (`dropOrphanedParts` a spegnimento, turno e fine round). Offerte agli alleati e doni del GM non hanno il contatore, come dichiarato.

## Non verificato
- **Controlli:** test, `tsc -b`, lint, audit completo e guardie non li ho lanciati io; `check:delegato` e `test:guardie` aspettano il via.
- **Browser:** le ricette con I5a, I5b e I4d restano al QA.

# Revisione #517: tranche 2, lotti l73-l76 dei testi delle creature (claude/tranche2-l73-l76)

Revisione su `08cdf1d68` (base `a641d342a`) e poi sul commit successivo `79a402463`, che aggiunge al glossario la riga «Tranche 2 l73-l76» e il link della PR nel report. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 4 JSON nuovi (`creatures-tranche-texts/l73-l76.it.json`, 130 + 135 + 165 + 108 = 538 voci);
- `effectNamesIt.ts` (+16 voci);
- `docs/GLOSSARIO-IT.md` (+1 riga);
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r517/`, nello scratchpad.

- **Campione di fedeltà: 57 voci,** circa una ogni 10 per lotto, più le voci richieste: l73 #6, #15, #27, #31, #46, #51, #54, #65, #73, #81, #88, #102, #110, #115, #129; l74 #0, #13, #17, #42, #52, #63, #72, #80, #85, #90, #98, #108-112, #122, #123; l75 #4, #8, #16, #20, #22, #27, #42, #61, #63, #80-82, #87, #100, #105, #113, #128, #137-139, #152, #156, #164; l76 #0, #5, #15, #29, #32, #46, #53, #62, #72, #76, #92, #104.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs` e `r510/effdup.mjs`;
  - le regole di stanotte (titoli, Harrow, incantesimi legacy, Da ferita, bleed, Requisiti, ruolo prima della stirpe, allineamento, seconda persona).

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1: Onyx Alliance Enforcer = «sgherro», ma enforcer nei nomi delle creature è sempre «esecutore»
- **Dove:** l75 #137-139 (Shadowy Ambush, Shadow Swipe: «lo sgherro dell'Onyx Alliance», «lo sgherro si Muove»), 3 voci.
- **Rese già decise:**
  - Scarlet Triad Enforcer = **esecutore della Scarlet Triad** (l25-l27);
  - Aluum Enforcer = **aluum esecutore**;
  - Aspis Enforcer = **esecutore dell'Aspis** (l67-l69);
  - Daughter of Cocytus Enforcer = **esecutrice** (l67-l69).
- **Perché è un problema:** «sgherro» in questi lotti è già Hired Hand (l73 #31-32), e in l68 è Grunt. Tre creature diverse avrebbero lo stesso nome.

**Correzione:** «l'**esecutore** dell'Onyx Alliance», poi «l'esecutore», in l75 #137-139. Il nome non è nella riga del glossario, quindi lì non c'è niente da cambiare.

### B2: «The Heartwood Rots» resta in inglese, con l'articolo inglese, dentro la frase italiana
- **Dove:** l73 #73 (Rotten Burst): «Quando **The Heartwood Rots** muore…».
- **Regola di stanotte:** i titoli e i nomi fatti di parole comuni si traducono, salvo i soprannomi che l'app aveva già in inglese. Questo nome non compare in italiano in nessun altro testo dell'app (solo nell'elenco inglese delle creature di `lotto-1` e `lotto-2`). In più, «The» in una frase italiana si legge male.
- **Correzione consigliata:** «Quando **il Durame Marcio** muore…», nome nuovo da approvare. Il nome inglese è una frase («il durame marcisce»): la forma nominale tiene il senso e regge l'articolo, come il Guscio di Deskari e il Guardiano.
  - Alternativa minima, se si vuole tenerlo in originale come soprannome: «Quando Heartwood Rots muore», senza «The».

### B3: il veleno del Marshy Snapdrake ha due nomi nella stessa scheda
- **Dove:** l75 #82 (Spray Pollen) dice «esposte al **polline di drake schioccante delle paludi**». L'intestazione del veleno che la scheda mostra è invece «Polline di Snapdrake Palustre» (`lotto-1.it.json:2149`).
- **È lo stesso caso di Snapdrake Pollen nella #516.** Con la creatura ora approvata come «drake schioccante delle paludi» (riga del glossario di `79a402463`), la resa che chiude il caso è «**Polline di Drake Schioccante delle Paludi**». Aggiorna la proposta «Palustre» della revisione 516.

**Correzione:**
- `lotto-1:2149`, «Marshy Snapdrake Pollen» = «Polline di Drake Schioccante delle Paludi», da fare insieme alla #516;
- in l75 #82, «esposte al Polline di Drake Schioccante delle Paludi», maiuscolo come il nome del veleno e come l72 #49 della #516.

## Richieste del coordinatore

### Le 16 voci di `effectNamesIt`: vanno bene
- **Coincidono con le code dei testi** («Effetto: …»).
  - `eff.mjs` dà OK su tutte, salvo Tail Lash e Resonance, che nei nomi delle capacità caricati dallo script non ci sono.
  - Tail Lash = «Frustata di Coda» è il nome della capacità in `creatures-summon-abilities.json:19`, quindi la voce è giusta.
- **Chiavi:** 228, nessuna doppia. Il blocco è dopo quello di l49-l51, e con le #510-#516 non ci sono conflitti in `effectNamesIt.ts`.
- **Nota fuori lotto:** in `creatures-summon.json:1312` lo stesso «Tail Lash» è «Sferzata di Coda». Nei testi le due forme sono 9 «Frustata» contro 3 «Sferzata». Da uniformare su «Frustata di Coda» in un lotto di pulizia.
- «Freddo Incatenante», «Morso dell'Inverno», «Protezione Gelida»: freddo e gelo stanno nei nomi propri degli effetti, quindi la regola cold = freddo (che riguarda il tipo di danno) non c'entra.

### Conflitti con le PR #510-#516 (`git merge-tree` su `79a402463`)
| PR | Esito |
|---|---|
| base `a641d342a`, #510, #511, #512, #514, #516 | 0 conflitti |
| #513 (l58-l60, `a9d7e2d18`) | conflitto in `GLOSSARIO-IT.md`: due righe nuove nello stesso punto, si tengono tutte e due |
| #515 (l67-l69, `4b0c26d9d`) | conflitto in `GLOSSARIO-IT.md`: stesso caso, si tengono tutte e due |

### Le regole di stanotte
- **Titoli:** tutti tradotti nei testi.
  - il Ministro Jo, il Capitano Fraez, la Capitana Conziva;
  - l'Alta Matriarca / la Matriarca Szvetneera;
  - il Guardiano, il Guscio di Deskari, Lesolethe d'Ombra.
  - Nei campi `it` non resta nessun Captain, Minister, Lady, Lord o Queen. Fa eccezione solo B2.
- **Harrow:** nessun «harrow» minuscolo.
- **Incantesimi legacy con il nome Remaster:**
  - nessun Raggio di Gelo, Fuoco delle Fate, Spruzzo Acido, Mano Magica, Dardo Incantato o Ispirare Coraggio;
  - remove curse = Purificare Afflizione (l74 #102);
  - Summon Fiend = Evoca Demone (l73 #88);
  - illusioni «di 1° rango» (l76 #104).
- **Da ferita:** nessun «Ferimento».
- **Bleed come l'inglese:** «subisce danni da sanguinamento» (l75 #113).
- **Requisiti** al plurale.
- **Ruolo prima della stirpe:**
  - guardia del corpo ulfen, guardia delle streghe ulfen, pirata / mozzo athamaru, gabbiere goblin, sorvegliante duergar, strisciante bugbear, X chelaxiano.
  - I composti con ghoul e zombie seguono l'ordine inverso dell'inglese, come i precedenti approvati: ghoul leshy (Leshy Ghoul, come zombie ciclope) e leshy zombie (Zombie Leshy, come grindylow zombie della #515). Vanno bene.
- **Guardia della #500:** 0 / 0 / 0 su tutti e quattro i lotti.
- **Tratti di allineamento: nessuno.**
  - In l75 #128-129, Evil Musk, il tratto Evil è tolto: «(Veleno)».
  - «(Divino, Empio)» in l74 #52 è il tratto Remaster unholy, non un allineamento.
- **Seconda persona:** nessun caso fuori posto. Il «tira 1d6» e il «se ottieni» di l76 #92 parlano al GM, come l'inglese.

### La riga del glossario (`79a402463`)
- Coincide con le tabelle del report e con i testi.
- Non contiene l'Onyx Alliance Enforcer (B1) né The Heartwood Rots (B2). Se si approvano le correzioni, vanno aggiunti: «Onyx Alliance Enforcer = **esecutore dell'Onyx Alliance**», e «The Heartwood Rots = **il Durame Marcio**» (o la scelta fatta).
- **Correzione dell'intestazione, da fare prima del merge:** la riga dice «proposte dei traduttori già usate nei testi, **in revisione nella PR #517**». Come le altre righe della tranche va scritto lo stato finale. Per esempio: «approvati in blocco con la scelta consigliata il 2026-12-05, riferiti dal coordinatore; revisione `revisione-517.md`».

## Altri controlli
- **Chiavi doppie** con i 90 file `creatures-*-texts`: 0.
- **Nomi già in app usati nei testi:**
  - Luce, Palla di Fuoco, Evoca Demone, Visione di Morte, Maledizione del Marinaio, Ammaliamento, Accensione, Maledizione d'Ombra;
  - Comandare un Animale, Sostenere l'Incantesimo;
  - Colpo Punitivo (Retributive Strike, l75 #22-24: nome della capacità, i testi non lo citano);
  - Scudo Egoistico, Resistenza del Campione, Danni Extra del Campione.
- **Dubbio 2 del delegato** (nomi di capacità fuori lotto), d'accordo:
  - «Colpo Incantato Infernale» (`lotto-1`, Hellish Spellstrike) → «**Colpo Magico Infernale**», perché il glossario ha Spellstrike = Colpo Magico. Il testo di l74 #108 e #110 già dice «Il Colpo Magico distintivo di Yollen», e poi richiama il nome della capacità;
  - «Controllo della Spalla» → «**Spallata**».
- **Dubbio 5, «the Pit» = l'Inferno** (l74 #52): va bene. Nel contesto di Golarion, «the Pit» è l'Inferno, e Marius è un Cavaliere Infernale (maralictor). Pitborn = Nato nell'Abisso è un altro termine.
- **Falso positivo di `pat.mjs`:** «Cult of the Screaming Grub» (organizzazione in originale).

## Campione: fedeltà
Le 57 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 4,5, 6, 9, 12, 18, 24 m; 20 miglia = 30 km; –3 m di penalità).

Sono corretti anche:
- condizioni maiuscole e accordate: Prono, Rallentato, Nascosto, Afferrata, Paralizzata, Trattenuta, Priva di Sensi, Impreparato, Infiacchita, Nauseato, Condannato, Spaventata, Accecate;
- azioni: Colpire, Muoversi, Spingere, Sgambettare, Nuotare, Ricaricare, Lanciare / Sostenere, Nascondersi;
- «rango / bonus di controbilanciamento»;
- Plasmaggio;
- «da 1 a 3» azioni.

## Non verificato
- `test:guardie` non l'ho eseguito, e non l'ha eseguito nemmeno il delegato (lo lancia il coordinatore sullo stato unito). Il delegato ha fatto girare 18 file di guardie mirate e 3 test isolati, tutti verdi.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 480 voci fuori dal campione le ho controllate solo con i pattern e gli script.

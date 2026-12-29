# Revisione PR #604: classi generiche dei titoli limitate alla loro finestra (QA n260, basso 6)

Branch `claude/fix-qa-n260-css` (head 2df5a9da2), base 47cba788d. Revisione del solo codice: nessun test lanciato, nessun browser.

Il commit annunciato (titoli più chiari, almeno 4,5:1, in Comandante, Animista, Mannaro, Psichico e Spadaccino d'archetipo) **non è ancora nella head**: da rivedere quando arriva.

## Esito

**0 alte, 0 medie, 0 basse.**

## Controlli

**1. Specificità invariata**
- Ogni regola diventa `:where(.<finestra>-modal-content) .classe`. `:where()` pesa zero, quindi la specificità resta (0,1,0) come prima, e il rapporto con `components.css:1025` `.section-title` (l'unica regola di base globale rimasta) non cambia.
- Dentro una finestra vince ancora la sua regola, perché il CSS della finestra si carica dopo `components.css`, che è nel pacchetto iniziale.
- Le regole più specifiche (`.key-features .section-title` del Campione, `.study-abilities .section-title` del Magus, `.companion-stats .subsection-title` del Druido…) restano più specifiche di quelle generiche della stessa finestra.

**2. I contenitori esistono**
- Per ognuno dei 21 file `-modal.css` toccati, la classe del contenitore è nel componente che importa quel CSS.
- `RangerModal` usa `.ranger-modal`, che non ha `-content`, ed è gestito a parte.
- Il terzo test del delegato lo controlla.

**3. Nessun titolo resta fuori dal contenitore**
- In ogni finestra tutti gli usi di `section-title`, `subsection-title`, `class-info`, `class-description` e `filter-group` stanno dopo l'apertura del contenitore. Il contenitore è il primo figlio del contenuto di `DetailModal` e racchiude le linguette.
- Nessun titolo è nei prop `title` o `actions`.
- Le finestre controllate sono 21: Animista, Barbaro, Campione, Chierico, Comandante, Druido, Guerriero, Guardiano, Pistolero e Pistolero d'archetipo, Inventore, Magus, Monaco, Psichico d'archetipo, Ranger, Evocatore, Spadaccino e Spadaccino d'archetipo, Taumaturgo d'archetipo, Mannaro d'archetipo, Mago.

**4. Nessuna finestra perde lo stile che usa**
- Per ogni finestra, le classi usate nel TSX hanno tutte una regola nel CSS della stessa finestra.
- Unica classe che mancava: `.subsection-title` del compagno (`ClassCompanionPanel`) nel Campione. La PR la aggiunge.
- Il compagno si monta anche in Comandante, Druido e Ranger, che hanno già la loro regola (nel Druido `.companion-stats .subsection-title`).
- Magus: `.subsection-title` si usa solo dentro `.spellstrike-feats` e `.defensive-feats`, che hanno la loro regola limitata.
- Mago e altre finestre che non hanno una proprietà prima ereditata da un'altra finestra (per esempio il bordo inferiore): l'aspetto ora è quello che avevano aprendo per prima la propria finestra. Era il comportamento instabile segnalato dal QA, non una perdita.

**5. Componenti fuori dalle finestre di classe**
- `DragonetBreathCard`, `MindShardsCard` e `SpitAmbientMagicCard` (in `ActionsPanel`) hanno tutti `.dragonet-breath-card`: la nuova regola di `desktop.css` dà loro il titolo che prima arrivava solo se era stata aperta una finestra di classe.
- `BarbarianBlastCards` si monta solo nel Barbaro, dentro il contenitore.
- `MagicalItemsPanel` usa la regola di base di `components.css`, che non è più scavalcata a caso.
- `RichTextEditor`, `GMMonsterStatBlock`, `ImpulsePanel` e `printParts` usano classi diverse (`notes-section-title`, `gm-stat-section-title`, `impulse-section-title`, `ps-section-title`): nessun effetto.

**6. Guardia**
- `classiCondiviseModali.test.ts` vieta nuove regole senza contenitore in tutto `src/styles`, comprese le media query.
- Richiede che chi disegna `.section-title` o `.subsection-title` abbia una regola nella propria finestra, tenendo conto del compagno.
- È aggiunto a `scripts/test-guardie.mjs`.
- Eccezioni dichiarate: `components.css` (base), `desktop.css` (carte dell'azione), `exemplar-modal.css` (`.ikons-filters`, già limitato nella #600), `mobile-character-sheet.css` (`.mobile-sheet-content`).

## Da ricontrollare nel browser

1. **Ordine di apertura**, 1440. Apri in sequenza le finestre di Mago, Campione e Guerriero (personaggi diversi o multiclasse), poi riapri la prima. Atteso: il titolo della Panoramica di ogni finestra ha lo stesso aspetto (dimensione, colore, bordo) aprendola per prima o per ultima.
2. **Campione, linguetta del compagno.** Atteso: il nome del compagno a 14 px, semigrassetto, con margine sotto; nessun h4 gigante.
3. **Scheda Azioni**, senza aver aperto finestre di classe. Con un Dragonet («Soffio»), Frammenti Mentali o Sputo di Magia Ambientale, il titolo della carta è a 14 px, chiaro, con margine sotto.
4. **Oggetti magici** (`MagicalItemsPanel`), prima e dopo aver aperto una finestra di classe. Atteso: il titolo della sezione non cambia.
5. **Comandante, linguetta delle tattiche con i filtri**, a 1440 e 375. Atteso: etichette e menu dei filtri come prima, sulla stessa riga a 1440 e a tutta larghezza a 375.
6. **Dopo il commit annunciato.** Titoli di Comandante, Animista, Mannaro, Psichico e Spadaccino d'archetipo leggibili, almeno 4,5:1 sullo sfondo della finestra.

## Ricontrollo del commit sul contrasto (4b0d30887)

**0 alte, 0 medie, 0 basse.**

**Colori cambiati.** Sono quelli giusti, tutti con le variabili del tema:
- Comandante: titolo, descrizione, testo dello stendardo, sottotitoli di stendardo e compagno.
- Animista: titolo, sottotitoli di Pratica e Talenti.
- Mannaro: sottotitoli.
- Psichico d'archetipo: titolo e sottotitoli.
- Spadaccino d'archetipo: titolo e sottotitoli.

**Rapporti del report del delegato, ricalcolati** con la formula WCAG sul fondo della finestra, `.detail-modal` = `--desktop-bg-secondary` #1a1a1a:

| colore | rapporto calcolato | nel report |
|---|---|---|
| bianco | 17,40 | 17,4 |
| #aaa | 7,49 | 7,5 |
| #2c3e50 | 1,58 | 1,6 |
| #555 | 2,33 | 2,3 |
| #6b4c9a | 2,59 | 2,6 |
| #34495e | 1,87 | 1,9 |
| #7b5ba8 | 3,24 | 3,2 |
| #9b59b6 | 3,73 | 3,7 |
| #8e44ad | 2,97 | 3,0 |
| #c0392b | 3,20 | 3,2 |
| #e74c3c | 4,56 | 4,6 |

- Riquadri chiari: #34495e su bianco 9,29 (su #f9f9f9 circa 8,8, come nel report); #7b5ba8 su bianco 5,38 (5,4).
- I minimi dei sottotitoli in bianco (14,7-14,8) dipendono dal fondo del riquadro. Anche nel caso peggiore, bianco sul fondo delle carte #2d2d2d, il rapporto è 13,77: ben oltre 4,5.

**Dove stanno i titoli**
- Comandante:
  - `.banner-management` non ha sfondo proprio, quindi sta sul fondo scuro: il titolo bianco è giusto;
  - `.tactics-overview` e `.banner-overview` sono riquadri #f9f9f9 e tengono #34495e, leggibile.
- Animista:
  - i riquadri `-overview` e `familiar-section`, `relinquish-section`, `eternal-guide-section` sono bianchi e tengono #7b5ba8;
  - la regola con `>` colpisce solo il titolo diretto di `.practice-management` (AnimistModal.tsx:434) e di `.feats-list`, che stanno sul fondo scuro.
- Mannaro: il titolo #e74c3c a 4,56 è al limite ma sopra 4,5 sul fondo della finestra; è testo grande (24 px grassetto), quindi basterebbe già 3:1.

**Test.** I 13 casi fissano l'ultimo colore dichiarato per ogni selettore.

**Fuori ambito, segnalato dal delegato e corretto lasciarlo.** Restano sotto 4,5: Pistolero d'archetipo, Inventore, Magus, Evocatore, Taumaturgo d'archetipo e la linguetta Qi del Monaco. È un giro separato se il coordinatore lo vuole.

Riga in più da ricontrollare nel browser: le cinque finestre (Comandante con Stendardo e compagno, Animista con Pratica e Talenti, Mannaro, Psichico e Spadaccino d'archetipo) a 1440 e 375. Atteso: titoli bianchi sul fondo scuro; nei riquadri chiari di Comandante e Animista i sottotitoli restano scuri o viola e leggibili.

## Ricontrollo del secondo giro di contrasto (a03af0249)

**0 alte, 0 medie, 0 basse.**

**Titoli con il testo del tema**
- Ora usano `--desktop-text` (bianco, 17,4 sul fondo #1a1a1a; prima #d35400 4,2 e #9b59b6 3,1-3,7):
  - titolo di Pistolero d'archetipo e Inventore;
  - sottotitoli di Evocatore e Taumaturgo d'archetipo.
- I genitori di quei titoli sono il fondo della finestra o riquadri con un velo colorato al 10% (rgba(…, 0.1)), quindi scuri: nessun titolo bianco finisce su un riquadro chiaro.
- Il minimo dichiarato (14,7) è plausibile per un velo al 10% sopra #1a1a1a.

**Magus, riquadri «Colpo Magico»** (`.spellstrike-overview`, `.spellstrike-section`): la sfumatura passa da #E91E63→#C2185B a #D81B60→#AD1457.
- Bianco sul nuovo fondo: 4,95 (estremo chiaro) - 6,97. Prima 4,35-5,87. Il report dice 4,9-7,0, quindi coincide.
- Testi dentro: il titolo («section-title» bianco del Magus), «Carico»/«Scarico» e l'h3 della linguetta sono tutti bianchi diretti sul fondo, senza veli né opacità.
- I pulsanti hanno un fondo proprio:
  - nella linguetta: `.spellstrike-section .btn-*` bianco con testo #880e4f;
  - nella Panoramica: pulsante generico.
- I riquadri dei talenti (`.spellstrike-feats`, #f5f5f5) stanno fuori dal riquadro magenta.

Nessun testo peggiora.

**Monaco, linguetta Qi** (`.ki-section`): la sfumatura passa da #FF9800→#FFC107 a #7C2D12→#78350F.

| testo | prima | ora |
|---|---|---|
| bianco diretto (titolo, saldo, nota) | 2,16-1,63 | 9,37-9,07 |
| voce con due veli bianchi al 10% (`.ki-abilities` + `.ki-ability-item`) | 1,88-1,50 | 5,76-5,54 |
| descrizione della voce con opacità 0,9 | 1,77-1,44 | 5,02-4,84 |

- Il sottotitolo «Capacità» (`:where(.monk-modal-content) .subsection-title`) non ha un colore proprio ed eredita il bianco.
- `.ki-ability-icon` è tolta dall'elenco delle icone #333 pensato per le carte chiare: sul fondo scuro sarebbe sparita, ora eredita il bianco.
- `.ki-stat` (carta chiara con #666/#333) e `.ki-statistics` non sono dentro `.ki-section` in questa linguetta, quindi restano invariate.

Nessun testo dentro il riquadro peggiora; tutti sono sopra 4,5.

Riga in più da ricontrollare nel browser, a 1440 e 375:
- Magus: Panoramica e linguetta «Colpo Magico», sia carico sia scarico.
- Monaco con Pugno Elementale e incantesimi di Qi, linguetta Qi.
- Atteso: testo e icone bianchi e leggibili; le icone delle capacità del Qi visibili.

## RIEPILOGO

0 alte, 0 medie, 0 basse. Le regole sono limitate con `:where()`, quindi la specificità non cambia; ogni contenitore esiste e racchiude tutti i titoli; nessuna finestra resta senza la regola che usa, e il titolo del compagno nel Campione è aggiunto. Il commit sul contrasto non è ancora nella head.

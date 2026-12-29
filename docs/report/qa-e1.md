# QA del lotto E1 (#315, descrizioni italiane dei retaggi)

Base: `lavoro/migliorie-6` a 35abb0ccc. Branch `claude/qa-e1`. Dati rigenerati, server 5181 e 5182 riavviati. Login presenti su entrambi; nessuna credenziale inserita; nessun dato cancellato dal cloud. Larghezze emulate 1440×900 e 375×812. Solo report: nessun fix al codice.

## Esito
**Le descrizioni del lotto che ho letto sono corrette.** Ci sono però tre difetti, in codice che #315 non ha toccato:

| # | Difetto | Dove |
|---|---|---|
| A | L'**Animale Risvegliato** non offre le sue 4 eredità | builder |
| B | Nelle scelte di diverse eredità le opzioni sono **chiavi grezze** («PF2E.TraitAcid») | scheda, scelta dell'eredità |
| C | In un mostro, una resistenza con «haunt» resta **in inglese** | lato GM |

| Riga | Fatta? | Esito |
|---|---|---|
| 1. Eredità nel builder | Fatta, 1440 e 375 | **OK per i testi; NON OK per l'Animale Risvegliato (A)** |
| 2. Eredità con talento o incantesimo, sulla scheda | Fatta | **Descrizione OK**; vedi B |
| 3. Difese «da haunt» lato GM | Fatta con un mostro di prova (nel bestiario non ne ho trovati) | **NON OK sul GM (C)**; sulla scheda del giocatore OK |
| 4. Interfaccia in inglese | Fatta, 1440 e 375, 9 ascendenze | **OK** |

## 1. Builder, scelta dell'eredità (5182, IT)
- **1440:** ho aperto da script la finestra di scelta per **tutte le 54 ascendenze** e cliccato ogni voce: 1307 letture, **353 eredità diverse** su 357 del gioco.
- Su quelle 353: nessuna descrizione vuota; nessuna rimasta in inglese (controllo sulle parole inglesi comuni); nessun «Netherworld», «affezion…», «grinfia», «haunt», annotazione o tag rimasto; tra le parentesi non ci sono nomi inglesi.
- **Nomi inglesi:** il confronto con talenti, incantesimi e azioni che hanno un nome italiano diverso dà una sola segnalazione, «Forge» in «Padre delle **Forge**», che è italiano. In più ho cercato, in tutte le 357 sui dati, le parole maiuscole dell'inglese ripetute tali e quali nell'italiano: sono nomi propri di luoghi, divinità e persone, e «Beginner Box» (3 eredità).
- **Distanze:** nessun «ft» o «feet». «piede/piedi» compare in 10 eredità, come parte del corpo o in «in piedi». Sui dati, nelle 62 eredità con distanze in piedi in inglese, i 70 valori ritrovati compaiono in metri nel testo italiano.
- **375:** Nano, Elfo, Gnomo, Goblin, Umano, Surki (rara), Bambola, Yaoguai e Vishkanya, con le versatili: tutte le voci piene, in italiano, senza testo o pagina più larghi dello schermo (da script). A vista, dopo una ricarica: «Surki Frantumatore» (testo lungo) si legge e scorre fino in fondo.
- Vista una sola volta: subito dopo aver ridotto la finestra da 1440 a 375 con il dettaglio aperto, uno screenshot mostrava elenco e testo sovrapposti. Dopo la ricarica non si è ripetuto, né in un secondo ridimensionamento con la finestra aperta (altra eredità). Non lo conto come difetto.

### A. L'Animale Risvegliato offre solo le 18 versatili
- A 1440 «Scegli il retaggio per Animale Risvegliato» mostra solo le 18 versatili, senza il gruppo «Della stirpe». Mancano **Animale Rampicante, Volante, Corridore e Nuotatore**, che esistono nei dati con la descrizione italiana. Sono le 4 che mancano a 357.
- Causa (letta nel codice e confermata nella pagina): `getHeritagesForAncestry` in `src/data/index.ts` confronta `ancestry.name.toLowerCase()` («awakened animal») con lo slug delle eredità («awakened-animal») e restituisce un elenco vuoto. `browseData.ts` ha già la funzione che mette i trattini. Per conteggio, nessun'altra eredità resta fuori.
- La stessa funzione è anche su `origin/main`. Il sito online non l'ho controllato.

## 2. Scheda con eredità che dà un incantesimo o un talento (IT)
| Eredità | Cosa dà sulla scheda | Descrizione |
|---|---|---|
| Elfo Veggente | «Individuazione del Magico» tra gli **Incantesimi innati**; tra i modificatori opzionali il +1 di circostanza | Dal riquadro «Retaggio» del piano, 1440: italiana |
| Hobgoblin Capo dei Piccoli | «Coercizione di Gruppo» in Talenti, sotto **Talenti di retaggio** | 1440 (testo) e 375 (a vista): italiana, coerente col modificatore opzionale sui goblin |
| Nano Cuore Elementale (scelta del tipo di danno) | casella «Nano Cuore Elementale — Scelta» | Nella finestra della scelta: italiana. A 1440 si vede subito; a 375 **solo dopo aver toccato un'opzione** (prima c'è solo l'elenco) |

Nello «Gnomo Toccato dalle Fate» (scelta del trucchetto) la finestra elenca i trucchetti in italiano; prima di sceglierne uno, a 1440, non mostra la descrizione dell'eredità (non ho scelto trucchetti).

### B. Opzioni con chiavi grezze
- **A schermo** (Nano Cuore Elementale, 1440 e 375): «PF2E.TraitAcid», «PF2E.TraitCold», «PF2E.TraitElectricity», «PF2E.TraitFire», anche come titolo del dettaglio dopo il tocco.
- **Dai dati** (non viste a schermo): hanno etichette dello stesso tipo anche Nato dalla Vegetazione, Centauro Oratore Nascente, Fetchling delle Profondità, Sangue di Drago (tutti i tipi di drago), Coboldo Cuore Elementale, Gnomo Kijimuna, Scheletro Mostruoso, Centauro Mantello Screziato, Animale Nuotatore, Bambola Tsukumogami e Umano Custode.
- In `featurePlanChoices.ts` l'etichetta di un'opzione senza talento passa da `skillLabel`, dopo aver tolto solo «PF2E.Skill.». #315 non ha toccato il file, e quella riga è anche su `origin/main`. Non ho provato l'interfaccia inglese su queste scelte.

## 3. Difese contro i danni da haunt
- **Bestiario:** cercando nei JSON delle creature (`npc`) immunità, resistenze e debolezze con «haunt», non ne ho trovata nessuna. In «Remnant of Barzillai» e «Kushtaka» «haunt» compare solo nei testi di capacità, che restano in inglese come avvisa l'archivio.
- **C. Mostro di prova (5181):** nell'Editor Bestiario ho dato a «QA Goblin» la resistenza «haunt 5, damage from haunts 5». La scheda del mostro la mostra **invariata, in inglese**: a 1440 (a vista) e a 375 (testo letto nella pagina). Anche la funzione, chiamata nella pagina, lascia invariati «haunt 5», «damage from haunt 5» e «void and spirit damage from haunt/spirit/undead 5».
  - La scheda del mostro (`GMMonsterStatBlock.tsx`) usa `monsterDefenseTextIt` (`monsterTextIt.ts`), non `localizeDefenseType`, che è la funzione cambiata dal lotto. Sono testi scritti a mano: con i dati del gioco il caso non l'ho trovato.
- **Scheda del giocatore** (5182, «QA312 Inventore» con «I Morti Raccontano»), 1440 e 375: «**Danni da vuoto e spirituali da infestazione / spirito / non morto**», 20, situazionale. Nel testo della pagina a 1440 non c'è «haunt».

## 4. Interfaccia in inglese (5182)
Dwarf, Elf, Gnome, Goblin, Human, Surki, Kobold, Vishkanya e Hobgoblin, **a 1440 e 375**: tutte le voci piene, nessuna con parole italiane comuni (controllo automatico) e nessuna distanza in metri; a 375 niente testo fuori larghezza. A vista, «Elfbane Hobgoblin» è tutta in inglese. Lingua rimessa su italiano.

## Console
Nessun errore nel pannello nelle letture fatte (5182 e 5181) e nessuno nei log dei server letti dopo le righe 1-4. Il pannello aveva però scartato dei messaggi senza che li leggessi (per esempio 484 sul 5182 dopo i giri sulle eredità): la console di quei giri non è coperta.

## Dati di prova
- Sul 5182 ho creato il PG **«QA-E1 Eredita»** (`0e747a6b-10e7-4681-bfb0-d73e0678f9fe`), senza classe; l'ascendenza è cambiata più volte. **Non l'ho cancellato**, per la regola di non cancellare dati dal cloud. L'account ha la sincronizzazione; non ho controllato cosa sia arrivato nel cloud. Il nome l'ho scritto da script nei dati locali.
- «QA312 Inventore» (del giro precedente): solo aperto.
- Editor Bestiario (5181): ho cambiato e poi svuotato di nuovo le resistenze di «QA Goblin».
- **Errore mio:** al primo tentativo la selezione non era cambiata e ho scritto e salvato le stesse resistenze sul primo «**Mostro senza nome**» (`8ef29ae7…`), un mostro che c'era già. L'ho riportato subito al valore di prima (vuoto) e salvato. Negli altri campi non ho scritto; la data di modifica è cambiata. Il bestiario non l'ho controllato nel cloud.
- Nessun mostro creato o eliminato.

## Non verificato
- Le 4 eredità dell'Animale Risvegliato a schermo.
- Fedeltà della traduzione all'inglese: non l'ho riletta voce per voce.
- A 375: scheda Incantesimi dell'Elfo Veggente. Telefono vero.
- Le scelte del difetto B diverse da Nano Cuore Elementale.
- Scelte, giri nel builder e modifiche nell'editor fatti in gran parte da script. Nessun test né `check:delegato`: solo QA nel browser.

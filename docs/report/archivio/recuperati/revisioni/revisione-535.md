# Revisione #535: nomi italiani delle creature, lotto 4 (claude/nomi-creature-4)

Commit `16368b595`, base `origin/claude/nomi-creature-1` (`a2bd5e4f5`). File: `src/data/i18n/creature-names/lotto-4.json` e `docs/report/nomi-creature-4.md`. Regole: `docs/report/lotti-nomi-creature.md`.

La revisione è in sola lettura. Ho usato il worktree del delegato (`nice-feynman-0c1ca2`, fermo su `16368b595`) e due script nello scratchpad, in `r535/`:
- `info.cjs`, che per ogni nome del lotto prende dai JSON Foundry tratti, rarità, pack, blurb e inizio della description, e cerca il nome nei testi IT delle creature;
- `righe.cjs`, che legge le frasi italiane dei testi citati.

Ho lanciato anche lo script del coordinatore `confronta-nomi-lotto.cjs . 4`. Dà 9 discordanze, tutte già nel report del delegato.

## Esito: 0 alte, 3 medie, 4 basse

## Controlli
- **Conti:** `names` ha 244 voci e `original.names` ne ha 294, più 5 Elite/Weak risolti dalla regola. Sono i numeri del report del delegato. I 264/279 del messaggio erano della prima versione, prima dell'allineamento ai testi.
- **Forma dei nomi:** Iniziali Maiuscole, con articoli e preposizioni minuscoli («Custode delle Foreste e dei Prati», «Carceriere Votato all'Inferno»). Il ruolo viene prima della stirpe (Cacciatore Anadi, Predone Bugbear, Incendiario Goblin, Iettatore Grippli).
  - «Ogre Lanciatore» sembra un'eccezione, ma segue le voci già in tabella: Ogre Guerriero, Ogre Cacciatore, Ogre Capo, Ogre Prepotente.
- **Famiglie, coerenti con tabelle e glossario:**
  - Megere: Verde, delle Tombe, della Ruggine, dell'Inverno della Congrega;
  - Mefit: della Polvere, del Ghiaccio, della Melma, del Vapore, come Mefit del Fuoco e Mefit d'Acciaio;
  - Linnorm: dei Tumuli, dei Fiordi, dei Banchi, della Taiga, Giovane, come Linnorm delle Rupi e Linnorm di Ghiaccio;
  - X a Orologeria;
  - Cavaliere Tombale (glossario 389), Cavaliere Infernale;
  - Custode Divino di X, come Brigh e Pharasma;
  - Lurker In Light, già usato da «Travel Worn Lurker In Light»;
  - Mauler = Sbranatore: Gurgist Mauler e Soulbound Mauler, come Stone Mauler;
  - Daimonico (glossario 297);
  - Cavallo da Sella Zombie, come Riding Horse.
- **Allineamento ai testi:** le 18 rese cambiate per i testi sono verificate (Opilione, Sgherro, Sorvegliante a Orologeria, Capo della Folla, Mago del Sole-Tempesta, ecc.).
  - Phantasmal Minion = «Servitore Fantasmatico» va bene anche se il glossario (riga 57) dice minion = Tirapiedi: la creatura è quella dell'incantesimo, e in `spells.it.json` l'incantesimo si chiama così. Al glossario serve una riga con questa eccezione, altrimenti un lotto futuro la «correggerebbe».
- **Originale:** ho guardato tutti i 294 nomi con tratti e blurb Foundry.
  - Circa 250 sono PNG «unique» con nome di persona (Ajbal Kimon, Belcorra Haruvex…), divinità o entità (Idovik, I), animali con nome proprio (Masu, Leandrus, Jewel) o mostri del folklore con nome proprio (Jabberwock, Kirin, Kushtaka, Mari Lwyd, Spring-Heeled Jack, Mokele-Mbembe).
  - Gli altri sono tipi di creatura senza una resa italiana in uso (Helicoprion, Hooplamander, Ioton, Lerritan, Mezlan, Kizidhar…), coerenti con le regole N2/N5.
  - Due tipi comuni restano in inglese: vedi B1.
  - Nessun nome è lasciato in originale per pigrizia. I gruppi con parole comuni (Grandfather Mantis, Hana's Hundreds, Melfesh Monster, Desert's Howl, Hollow Hush, Twisted/Weeping Jack, i «The …») sono PNG unici o soprannomi, e i testi già tradotti li lasciano in inglese (l15, l24, l35).
- **Genere dei titoli:** Sorella Maeri, Regina Kawlinawk, Principessa Kerinza, Madre Mitera, Cacciatrice di Navi Naiade e Lesolethe Potenziata sono giusti. Restano due errori: vedi M1.

## Rilievi

### M1: Jurah e Kaliphesta sono donne, ma la tabella le chiama «Signore delle Rune Risorto»
- **Dove:** `lotto-4.json:167` «Risen Runelord Jurah» e `:168` «Risen Runelord Kaliphesta».
- **Perché:** il blurb Foundry delle due creature dice «Variant female risen runelord». Haphrama invece dice «Variant male», e Aethusa II «female», già corretta. Il report del delegato le dà come «non verificate», ma il dato c'è nel JSON, nel campo `system.details.blurb` (pack `revenge-of-the-runelords-bestiary`).
- **Correzione:**
  - `"Risen Runelord Jurah": "Signora delle Rune Risorta Jurah"`;
  - `"Risen Runelord Kaliphesta": "Signora delle Rune Risorta Kaliphesta"`;
  - nel report, sezioni «Genere» e «Casi dubbi»: togliere «non verificati».

### M2: The Stag Lord = «Il Signore dei Cervi», ma il testo dice «Lo Stag Lord»
- **Dove:** `lotto-4.json:208`; testo `creatures-tranche-texts/l24.it.json:114` (Perpetual Hangover): «Lo Stag Lord è in un ciclo costante…».
- **Perché:**
  - Il report lo mette tra i falsi positivi («i testi usano il nome Davik»). Vale per `l22:86`, ma non per `l24:114`, che usa il titolo in inglese.
  - È un titolo solo di un PNG di Kingmaker (Davik Nettles). La regola 4 lascia questi titoli in originale, e così il lotto ha fatto per gli altri titoli di Kingmaker (The Dancing Lady, The Horned Hunter, The Wriggling Man).
- **Correzione consigliata:** spostare «The Stag Lord» in `original.names`, come le altre voci di Kingmaker.
- **In alternativa:** tenere «Il Signore dei Cervi» come nome nuovo da dire al coordinatore e cambiare `l24:114` in «Il Signore dei Cervi è…».

### M3: The Joke = «Lo Scherzo», ma la carta Harrow si chiama «La Battuta»
- **Dove:** `lotto-4.json:205`. In `equipment.it.json`: 5192 `"The Joke": "La Battuta"`, accanto a 5191 «L'Inquisitore» e 5207 «La Regina Madre».
- **Perché:** The Joke, The Inquisitor e The Queen Mother sono varianti del fabled harrowkin, cioè carte Harrow fatte creatura (blurb «Variant fabled harrowkin»). Gli altri due usano il nome della carta già tradotto, The Joke no. La regola 1 chiede di prendere le parole d'oggetto da `equipment.it.json`.
- **Correzione:** `"The Joke": "La Battuta"`.

### B1: due tipi di creatura comuni restano in inglese perché lo sono i testi
- **Dove:** `original.names`, «Hieracosphinx» (`lotto-4.json:281`, Bestiary 3, common) e «Hellcrown» (`:256`, Age of Ashes, uncommon).
- **Perché:**
  - Non sono nomi propri ma tipi di creatura. Sphinx = Sfinge è già in tabella (Sfinge, Sfinge Anziana), e il testo `l01:33` dice «Ogni creatura che non sia una sfinge» subito dopo «L'hieracosphinx».
  - In `l01:32-33` gli articoli non sono uniformi: «Un hieracosphinx» e «L'hieracosphinx».
  - Il delegato ha seguito i testi, come chiede la regola 1. Il difetto viene dai testi tradotti prima.
- **Correzione (Nomi DA DIRE):**
  - Hieracosphinx = «Ieracosfinge» in `names`, e nei testi `l01:32-33` «un'ieracosfinge», «l'ieracosfinge»;
  - Hellcrown = «Corona Infernale», e nei testi `l25:120-121` «la corona infernale»;
  - oppure tenerli in originale, con una riga nel glossario che lo dica.

### B2: soprannomi dei PNG trattati in due modi
- **Dove:** sono tradotti Hummingbird = «Colibrì» (`:113`), Murmur = «Mormorio» (`:134`) e Hillstomper = «Pestacolline» (`:108`). Restano in originale Jewel e Lickweed, anche loro nomi-soprannome di PNG di Kingmaker.
- **Perché:**
  - Il criterio non è uniforme.
  - «Mormorio» è anche il nome IT dell'incantesimo Murmuration (`spells.it.json:1018`). Non sono la stessa tabella, quindi la guardia non scatta, ma sono due cose diverse con lo stesso nome.
  - Murmur è il nome di una medusa delle Abomination Vaults, che il lotto 1 della tranche 2 tratta come PNG.
- **Correzione consigliata:**
  - Murmur in `original.names`, perché è il nome di una persona;
  - Colibrì e Pestacolline si possono tenere, perché sono soprannomi descrittivi. Da dire nel report come scelta.

### B3: Vault Keeper = «Custode della Cripta» contro la riga 187 del glossario
- **Dove:** `lotto-4.json:227`.
- **Perché:** il glossario dice «vault = cripta solo per le Abomination Vaults». Il Vault Keeper è uno xiomorn di Rage of Elements, che custodisce i vault-laboratorio. Il testo già tradotto dice anche «il custode della cripta», e il delegato l'ha seguito.
- **Correzione:** «Custode del Caveau» nella tabella e nei testi, oppure un'eccezione nel glossario. Il problema non nasce in questa PR.

### B4: il report del delegato ha ancora frasi superate
- **Dove:** `docs/report/nomi-creature-4.md`:
  - riga 4: «244 tradotti e 294» va bene, ma il messaggio al coordinatore dice 264/279;
  - riga 103, «Casi dubbi»: «messi tutti come Signore delle Rune Risorto», mentre Aethusa II è già «Signora»;
  - riga 104: «Mago della Blue Streak» e «Mago Tempest-Sun», mentre la tabella dice «Mago Blue Streak» e «Mago del Sole-Tempesta»;
  - riga 125, «Non verificato»: «Non ho confrontato nome per nome con i testi», mentre la sezione di allineamento l'ha fatto.
- **Correzione:** aggiornare le quattro righe. Il coordinatore copia nel glossario dai «Nomi DA DIRE» del report, quindi frasi superate portano a scelte sbagliate.

## Da fare fuori dal file del lotto (testi, non toccati dal delegato)
Il report del delegato li elenca già:
- `mauler vincolato all'anima` → `sbranatore vincolato all'anima` (2 testi);
- «il contemplativo mentore» → «il mentore contemplativo»;
- «imitatore noppera-bo» → «impersonatore»;
- «cumulo shanrigol» del Mound → «tumulo shanrigol».

A questi si aggiungono `l24:114` (M2) e, se si traducono, i testi di B1.

## Comandi eseguiti
- `node confronta-nomi-lotto.cjs . 4` nel worktree del delegato: 9 discordanze, tutte già spiegate nel report (Blade Mercenary, Mercenary, The Joke e Zombie Riding Horse sono falsi positivi; Contemplative Mentor, Noppera-Bo, Shanrigol Mound e Soulbound Mauler sono testi da cambiare). The Stag Lord è un falso positivo solo in parte: vedi M2.
- `node r535/info.cjs` e `node r535/righe.cjs`, che leggono i dati senza toccarli.

## Non verificato
- Nessun test eseguito: il delegato riporta i 4 test dell'area e `test:guardie` verdi, e la PR non tocca codice.
- Il genere dei PNG senza blurb né pronomi nella description: ho controllato solo i titoli con genere (Signore/Signora, Re/Regina, Capitano…).
- Nessuna prova nel browser.

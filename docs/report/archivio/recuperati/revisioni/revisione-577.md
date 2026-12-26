# Revisione PR #577: fix del QA n253 sulle creature

- Branch `claude/residui-creature-5` (punta 6da0202f3), merge-base b6da378d7.
- Merge verso `lavoro/migliorie-6` (2278b8890, dopo la #576): pulito (`git merge-tree` restituisce solo l'albero).
- Revisione in sola lettura. Nessun test eseguito.
- I 445 nomi nuovi del blocco `strikes` li ho confrontati con uno script contro `equipment.it.json` (nomi interi e parti di nome), `weaponRunes.ts`, `spells.it.json` e `remasterAliases.generated.ts`, poi li ho letti tutti.

## Esito
0 alte, 1 media, 6 basse.

## Rilievi

### Media

**M1. «Tanglefoot Bag» = «Borsa dell'Intralcio»: nome nuovo per un oggetto che l'app chiama già «Bomba di Colla»** (`src/data/i18n/creatures-summon.json:2190` «Major Tanglefoot Bag», `:2220-2221` «Tanglefoot Bag (Greater) (Infused)», «Tanglefoot Bag (Moderate)», «Tanglefoot Bag»)
- Nel Remaster il Tanglefoot Bag è diventato Glue Bomb (`remasterAliases.generated.ts:80`: Tanglefoot Bag → Glue Bomb (Lesser)).
- `equipment.it.json` non ha nessuna voce «Tanglefoot». Ha invece «Bomba di Colla (Inferiore/Moderata/Superiore/Maggiore)» (`:2282-2285`).
- I testi delle creature già tradotti usano «Bomba di Colla (…)», per esempio in l26, l28, l31 e l36 («Oggetti infusi»), e il blocco aggiunge anche «Glue Bomb» = «Bomba di Colla».
- Così lo stesso oggetto compare con due nomi nella stessa scheda: nel Colpo e nella capacità «Oggetti infusi».
- Correzione:
  - «Tanglefoot Bag» → «Bomba di Colla (Inferiore)»;
  - «Tanglefoot Bag (Moderate)» → «Bomba di Colla (Moderata)»;
  - «Tanglefoot Bag (Greater) (Infused)» → «Bomba di Colla (Superiore) (Infusa)»;
  - «Major Tanglefoot Bag» → «Bomba di Colla (Maggiore)».

### Bassa

**B1. «Aqueous Boarding Pike» = «Picca d'Abbordaggio Acquosa»** (`creatures-summon.json:2134`)
- L'arma è «Picca da Abbordaggio» (`equipment.it.json`, «Boarding Pike»).
- Correzione: «Picca da Abbordaggio Acquosa».

**B2. «Linked Hook Swords» = «Spade a Uncino Concatenate»** (`creatures-summon.json:2188`)
- L'arma è «Spada Uncinata» («Hook Sword»).
- Correzione: «Spade Uncinate Concatenate».

**B3. «Zaiho's Gun Sword» = «Spada-Pistola di Zaiho»** (`creatures-summon.json:2238`)
- L'arma è «Spadapistola» («Gun Sword»).
- Correzione: «Spadapistola di Zaiho».
- Fuori PR: le munizioni della stessa arma si chiamano «Munizioni (Spada Archibugio)» («Rounds (Gun Sword)» in `equipment.it.json`), una terza forma già presente.

**B4. «Shillelagh» resta in originale, ma l'incantesimo ha un nome italiano** (`src/utils/monsterRowsItScan.test.ts:72`, `STRIKES_IN_ORIGINAL`)
- In `spells.it.json:1382` c'è «Shillelagh» = «Randello Shillelagh», e il Colpo è il bastone sotto quell'incantesimo.
- Correzione: aggiungere «Shillelagh» = «Randello Shillelagh» a `strikes` e togliere la voce dalla lista chiusa.

**B5. «zombi» nelle note degli incantesimi, «zombie» nel resto dell'app** (`src/utils/monsterRowsIt.ts:528` `zombie: 'zombi'`, `:531` «mani striscianti, zombi» e «mummie, scheletri e zombi»)
- Il glossario dice zombie = Zombie (GLOSSARIO-IT, sezione dei tipi di creatura), e i testi tradotti usano «zombie» circa 1150 volte contro circa 50 «zombi».
- Lo stesso file mescola già le due forme (`:249` «uno zombie»; `:407` e `:514` «zombi», presenti prima della PR).
- Correzione: «zombie» nelle voci nuove, e uniformare anche `:407` e `:514`.

**B6. «amped» = «amplificato»: termine nuovo** (`src/utils/monsterRowsIt.ts:522`)
- L'interfaccia dello Psichico lascia «Amp» in originale (`it.ts:6272` `psychic.amp.tab`), e nel glossario non c'è una resa approvata.
- Correzione: «con Amp» oppure «amplificato», ma la scelta va approvata come termine e poi usata ovunque.

## Controllato e a posto
- **Armi con rune.** I nomi seguono la convenzione già presente nel blocco: la runa diventa aggettivo, come in «Spadone Gelido», «Spada Lunga Infuocata» e «Lancia Sacra di Colpo Potente».
  - Le forme nuove «Folgorante» (Shock, la runa è «Scossa») e «Putrescente» (Decaying, la runa è «Decadimento») sono adattamenti aggettivali coerenti con quella convenzione.
  - «del Tocco Spettrale», «del Ritorno», «Ferente», «Terrificante», «Empio», «Vorpal», «Tonante» e «di Colpo Potente (Superiore)» corrispondono ai nomi in `weaponRunes.ts`.
- **Armi base.** Tutte le altre corrispondono a `equipment.it.json`: Grande Clava, Falcione, Spada del Tempio, Fioretto, Main-Gauche, Maglio, Ascia Bipenne, Spadone, Pugnale del Clan, Lancia Ramificata Elfica, Balestra a Mano, Martello Leggero, Mazza Leggera, Archibugio, Sciabola a Denti di Sega, Kukri, Guanto Chiodato e le altre.
- **Oggetti alchemici.** Fiala di Acido, Fuoco dell'Alchimista, Fulmine in Bottiglia, Fiala di Gelo e Pietra Tonante sono come in `equipment.it.json` e nei termini approvati.
- **«Needle» = «Ago».** È coerente con «Ago Danzante», «Ago della Non-Morte» e con il «Fulu delle Mille Pene (Ago)» dell'equipaggiamento.
- **Nomi rimasti in originale** (Jambiya, Kopis, Kanabo, Jian, Taravari, Alietta, Visperath, Lyzerium, Splorch, Scamp, TWANG!): nell'app non c'è un nome italiano. Kanabo e jambiya restano in originale anche nei testi delle creature; Scamp è il nome della creatura («Scamp del Fuoco»). «b9000» e «g7ujik» sono dati rotti.
- **Note degli incantesimi.**
  - I nomi di incantesimi, capacità e privilegi sono maiuscoli: Eco del Passato, Possessione Superiore (Possessione in `spells.it.json`), Magia del Sangue, Congrega, Rilasciare la Luce.
  - Rango («3° rango», «costante, 3° rango») e «tutti gli allineamenti» sono corretti.
  - Le voci nuove non contengono tiri salvezza, quindi la regola «su» non si applica.
  - «focus» = «di focalizzazione» e «pietracuore» sono coerenti con il glossario.
- **«Empty Slot».** Tolto in entrambi i rami di `convertSpellcasting` (`foundryCreatureToGMMonster.ts:281`, `:289`), e il test sull'intero catalogo lo controlla.
- **Test sull'intero catalogo** (`monsterRowsItScan.test.ts`): le liste chiuse valgono nei due versi, quindi segnalano sia una parola nuova sia una voce che non serve più. È nella suite isolata, come le altre scansioni.
- **Pietracuore.**
  - Nessun «Pietra del Cuore» né «Pietra del Focolare» resta nei testi delle megere. Il rilievo B1 della revisione 574 è chiuso: l'oggetto si chiama «Pietracuore di Skarja» in `equipment.it.json`.
  - La minuscola nel testo corrente è coerente con le descrizioni degli oggetti (`equipment.it.json:7445`, `:7860`).
  - «Pietra del Focolare di Aroden» (`equipment.it.json:303`) è un'altra cosa: Hearthstone, non Heartstone.
- **Skarja** «Megera notturna corruttrice» e **Wendigo** «la creatura Afferrata»: entrambe corrette.
- **Immunità.** Le condizioni ora sono maiuscole (Paralizzato, Privo di Sensi, Accecato), e i test sono aggiornati.
- **Ecolocalizzazione.** È lo stesso termine della capacità, e la distanza è in metri.

## RIEPILOGO
0 alte, 1 media, 6 basse.
- M1: Tanglefoot Bag va reso «Bomba di Colla», come in equipment.it.json e nei testi.
- B1: «Picca da Abbordaggio».
- B2: «Spada Uncinata».
- B3: «Spadapistola».
- B4: Shillelagh = «Randello Shillelagh».
- B5: «zombi» → «zombie».
- B6: «amplificato» è un termine nuovo da approvare.

Merge pulito. Nessun test eseguito.

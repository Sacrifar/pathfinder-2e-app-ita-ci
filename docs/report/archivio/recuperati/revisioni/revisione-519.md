# Revisione #519: correzioni dei testi dal QA n242 (claude/fix-qa-n242-testi)

Commit `de47d0865`, base `c716f5901`. Report del delegato: `docs/report/fix-qa-n242-testi.md`.

La revisione è in sola lettura: `git show`, `git diff`, `git grep` e node sui JSON estratti in `r519/`, nello scratchpad. I test mirati li ho lanciati nel worktree `riserva-r2-o3-4b86b8`, fermo su `b0ebc68f8` (`de47d0865` unito a migliorie-6), con `maxForks=2`.

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1: la guardia lascia passare «Male», e due testi hanno ancora il tratto di allineamento
- **Dove:**
  - `creatures-evoc-texts/e07.it.json` e `e10.it.json`, Sacrilegious Aura (Caliddo Haruvex, Shraen Graveknight): «(Aura, Divino, **Male**)», dall'inglese «(Aura, Divine, Evil)»;
  - `creatureTextGuards.ts`, `ALIGNMENT_TRAIT = /^(?:Buono|Malvagio|Legale|Caotico|Neutrale)$/u`.
- **Perché è un problema:** è un caso vero che la PR voleva togliere. La guardia conosce solo gli aggettivi e non i nomi (Male, Bene), quindi i due testi non sono stati puliti e la guardia è verde.

**Correzione:**
- «(Aura, Divino)» nei due testi;
- aggiungere alla regex **Male** e **Bene**, più le forme femminili e plurali (Buona, Buoni, Buone, Malvagia, Malvagi, Malvagie, Legali, Caotica, Caotici, Caotiche, Neutrali).
- **Non aggiungere «Legge» e «Caos» da soli:** «(Legge)» compare come «Conoscenza (Legge)» in t04, l10, l12 e l13, e sarebbe un falso positivo. Se si vogliono anche quelli, contarli solo in liste con almeno due voci.
- «Buona» da sola è un falso positivo da evitare: «Manipolare la Fortuna (Buona)» in l05, l42 e l46. Con la condizione «tutte le voci con la maiuscola» e una lista di una voce sola passerebbe ancora come errore. Quindi aggiungere le forme femminili **solo con almeno due voci nella lista**, oppure escludere esplicitamente Manipolare la Fortuna.
- Aggiungere al test della guardia un caso con «(Aura, Divino, Male)».

### B2: tre note «+N to» non seguono la regola «a» per le azioni, «per» il resto
La convenzione di `SKILL_NOTES_IT`, già prima della PR, è: «**a** <Azione con la maiuscola>» quando la nota nomina un'azione, «**per** <verbo minuscolo>» negli altri casi. Le 116 voci nuove la seguono quasi tutte. Fanno eccezione:

| Chiave | Resa nella PR | Correzione |
|---|---|---|
| `shoving with maul` | «per Spingere con il maglio» | «**a Spingere** con il maglio», come `to shove with shield raised` |
| `to spout prophecy` | «a Declamare Profezie» | «**per declamare profezie**»: non è un'azione né un nome di capacità (in app non esiste) |
| `for checks to recall knoweldge` | «per le prove per Ricordare Conoscenza» | «**per le prove di Ricordare Conoscenza**», senza il doppio «per» |

Facoltativo: in `to trip and tangle`, «a Sgambettare e **impigliare**», minuscolo, perché Impigliare non è un'azione.

### B3: Toady = «Tirapiedi», lo stesso nome del tratto minion
- **Dove:** `creatures-summon.json`, `names`, «Toady».
- **Perché è un problema:** «tirapiedi» è già il tratto Minion (`traitLabel`, e il glossario della #515). Nella scheda del GM una creatura «Tirapiedi» con il tratto tirapiedi, o un altro tirapiedi accanto a lei, si legge male.
- **Correzione consigliata:** «**Leccapiedi**», che è anche più vicino a toady (adulatore, servile). Nome nuovo, da approvare.

## Le domande del coordinatore

### 1. La guardia dei tratti di allineamento
- **Falsi positivi: nessuno.**
  - Sacro ed Empio non sono nella regex.
  - La prosa non passa: «creatura buona», «(o caotici)» hanno voci minuscole, e TRAIT_WORD vuole la maiuscola.
  - «Manipolare la Fortuna (Buona)» passa perché «Buona» non è nella regex.
  - «Conoscenza (Legge)» passa perché «Legge» non è nella regex.
- **Casi veri lasciati passare: sì, due** (B1).
- **Liste minuscole:** la guardia non le vede, ma oggi non ce n'è nessuna con parole di allineamento.
- **I 18 testi corretti:** a campione vanno bene, la lista resta con i tratti Remaster.

### 2. Le 116 note «+N to»: corrette, salvo B2
Ho guardato tutte le voci del diff, non solo un campione.
- **Nomi delle azioni giusti**, come in `translations.ts` e `actions.it.json`: Fare Buona Impressione, Manovrare in Volo, Rotolare Attraverso, Mantenere l'Equilibrio, Seguire Tracce, Creare una Falsificazione, Demoralizzare, Disarmare, Nascondersi, Muoversi Furtivamente, Impersonare, Scalare, Saltare, Sgambettare.
- **Nessun articolo davanti all'abilità o all'azione** («a Impersonare», non «a l'Impersonare»).
- **Snare = trappola artigianale**, come il glossario (riga 428, lotto L3).
- **Rese giuste anche nei dettagli:** «una razza» per ray (il pesce), «nel Tanglebriar» (in originale, riga del glossario l52-l54), Cintura dell'Intrattenitore, Lessico del Bugiardo.
- Le note con Intimidire e Intrattenere non sono tra le 116: i nomi delle abilità vengono dalla mappa delle abilità, che la PR non tocca.

### 3. I nomi aggiunti a `creatures-summon.json`: vanno bene, salvo B3
- **Il conteggio:** 865 chiavi nuove, non 866. Nessun nome già presente è cambiato. Probabilmente il report conta anche Voidworm Ouroboros a parte, o c'è una riga doppia nelle fonti: da ricontrollare solo nel report.
- **Campione di 40** (estrazione con seme fisso):
  - Acrobata, Coro Angelico, Antipaladino, Speziale, Mani Insanguinate, Norna Incatenata, Falco del Caos, Aspirante della Congrega;
  - Roc del Terrore, Raschiasogni, Macellaio Senza Volto, Falso Governatore, Budino di Palude, Mantide Orchidea dai Cinque Colori, Amalgama di Carnedeformi;
  - Guardia Spettrale, Becchino, Arpia da Guerra, Eremita Umanitario, Assistente di Ingnovim, Cavaliere della Riconquista, Mente Criminale, Orso della Nebbia;
  - Destriero Putrescente, Golem di Ossidiana, Sovrano Pallido, Penitente di Calistria, Golem di Quantium, Wight della Furia, Formica Rossa Comandante, Zolfo Urlante;
  - Behemoth Shanrigol, Tirapiedi (B3), Mangiatorce, Attore Itinerante, Iniziato della Trinità, Recuperatore Veterano, Guardia Vichinga, Guardia Zephyr, Grindylow Zombie.
  - Tutti fedeli, ruolo prima della stirpe, Fleshwarp = Carnedeforme come il glossario.
- **Maiuscole:** su tutti gli 865 nomi, le sole parole minuscole sono preposizioni e articoli («dagli», «all'», «dallo», «nei»). Nessun errore.
- **Élite/Debole:** c'è un solo nome nuovo, «Elite Duergar Taskmaster» = «Sorvegliante Duergar Élite». Segue il nome già in app «Conte Vampiro Evasivo Debole» (aggettivo in coda, senza parentesi). Va bene: le parentesi «(Élite)» della riga 261 del glossario valgono per le copie che il GM crea con l'aggiustamento, non per le creature che hanno «Elite» nel nome Foundry.
- **Doppioni:** un solo valore italiano uguale a un altro, «Lingua Uncinata» per Hooktongue (`names`) e Barbed Tongue (`strikes`). Sono due sezioni diverse (creatura e Colpo), e il veleno della creatura è già «Veleno di Lingua Uncinata» (`lotto-2:1761`). Va bene.

### 4. Ankylostar e Voidworm Ouroboros: vanno bene
- **Ankylostar** (`equipment-combat.it.json:774`): «anchilostella» è diventato «Ankylostar», come il nome dell'oggetto (`equipment.it.json:217`) e come le altre tre occorrenze della stessa descrizione.
- **Voidworm Ouroboros** = «Verme del Vuoto Uroboro»:
  - coerente con Voidworm = «Verme del Vuoto» e con «uroboro» già in app (simboli delle divinità, Fibbie e Mazzafrusto dell'Uroboro, Ode all'Uroboro);
  - `lotto-1:4078`: «Il verme del vuoto assume l'aspetto…», corretto;
  - l66 #96-97 e `lotto-2:4176` dicevano già «verme del vuoto» / «verme del vuoto uroboro».

## Fuori dalla PR (note)
- Il talento «Ode to Ouroboros» è «Ode a Ouroboros» (`feats.it.json:2369`), l'incantesimo «Ode all'Uroboro» (`spells.it.json:1058`). Da uniformare sulla forma dell'incantesimo in un lotto di pulizia.
- La creatura Ouroboros (l05 #132-138) non ha un nome in `creatures-summon.json`. Verrebbe «Uroboro».

## Test eseguiti (`riserva-r2-o3-4b86b8`, `b0ebc68f8`, `maxForks=2`)
`formeTestiIt.test.ts`, `creatureTextGuards.test.ts`, `monsterRowsIt.test.ts`: 3 file, **31 verdi**. `formeTestiIt` è verde anche sullo stato unito: le due forme di P2 della revisione 518 sono state corrette.

## Non verificato
- Suite completa, `tsc -b`, lint, `test:guardie`, `test:isolated`.
- Nessuna prova nel browser.
- Gli 825 nomi fuori dal campione li ho controllati solo con gli script (maiuscole, Élite/Debole, doppioni).
- I 121 nomi scartati dal delegato non li ho guardati.

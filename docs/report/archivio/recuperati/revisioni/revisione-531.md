# Revisione #531: nomi italiani delle creature, lotto 6 (claude/nomi-creature-6)

**Commit:** `ae4a4ba71`, ribasato sulla base nuova. Rispetto a `079a2315d`, la testa remota del worktree `bacchette-o3-558965`, cambiano solo `lotto-1.json`, `creatureNames.ts` e `creatureNameLots.test.ts`. `lotto-6.json` e il report del lotto sono identici, quindi ho letto i dati in quel worktree.

**File:** `src/data/i18n/creature-names/lotto-6.json` e `docs/report/nomi-creature-6.md`.

La revisione è in sola lettura. Ho usato:
- lo script del coordinatore `confronta-nomi-lotto.cjs . 6`;
- `r535/info.cjs <wt> 6` (tratti, rarità, pack, blurb Foundry e testi IT di ogni nome);
- `r535/tough.cjs` (rese di Tough, Thug e Warrior in tutte le tabelle, nei testi e nel glossario).

Gli script sono nello scratchpad. Non conto come rilievo i 3 nomi che differiscono solo per le maiuscole (Hound Of Tindalos…), come richiesto.

## Esito: 0 alte, 3 medie, 4 basse

## Domanda del coordinatore: «Tough» delle bande
**Va «Duro».** Quindi Gang Tough = **«Duro della Banda»**, e nei due testi «il duro della banda».

Motivi:
- **Il glossario lo decide già due volte:**
  - riga 185: «tough (di una banda) = **duro** («il duro dei Diobel Sweeper / dei Washboard Dog»)»;
  - riga 188: «Daughter of Cocytus … Tough = … **dura** delle Daughters of Cocytus (tough = duro, come in l31-l33)».
- **Gang Tough è la creatura base della stessa famiglia.** Gang Tough, Diobel Sweeper Tough e Washboard Dog Tough (tutti di Agents of Edgewatch) condividono le stesse capacità: le voci di `lotto-1.it.json` e `lotto-2.it.json` hanno `creatures: [Diobel Sweeper Tough, Gang Tough, Washboard Dog Tough]`. Due delle tre sono già «Duro» in tabella e nei testi, quindi «Teppista» spezzerebbe la famiglia.
- **«Teppista» viene solo da Bone Shard Tough** («teppista delle schegge d'osso», glossario 173). È un'eccezione approvata per un'altra creatura, non la regola delle bande.
- **Oggi nei testi ci sono tre rese diverse:** «teppista della banda» (`lotto-1.it.json`), «bruto della banda» (`lotto-2.it.json`) e «duro» per le altre due bande.
- **Correzione:**
  - `lotto-6.json:77`, `"Gang Tough": "Duro della Banda"`;
  - nei testi, «teppista della banda» e «bruto della banda» → «duro della banda»;
  - nel report del delegato, riga 13 «Teppista = Tough» e riga 136: cambiarle.

## Controlli
- **Forma:** Iniziali Maiuscole, articoli e preposizioni minuscoli, ruolo prima della stirpe (Guerriero Charau-ka, Imbroglione Tanuki, Corritunnel Coboldo, Custode Drow).
- **Ordini che sembrano eccezioni ma seguono le voci già in tabella:**
  - «Formian Operaio» segue «Formian Ammazzamaghi»;
  - gli Scheletro/Ogre X restano come in tabella.
- **Carte Harrow:** The Teamster, The Trader, The Twin, The Unicorn e The Wanderer (varianti del fabled harrowkin) usano i nomi di `equipment.it.json` (righe 5215-5225: Il Carrettiere, Il Mercante, Il Gemello, L'Unicorno, Il Vagabondo). Il caso «The Joke» della #535 qui non si ripete.
- **Titoli:** The Prince of Wolves = «Il Principe dei Lupi» è già il nome dei testi (`l46`). I titoli soli di Kingmaker restano in originale (The Lonely Warrior, The Knurly Witch, The Misbegotten Troll, The Claws of Time).
- **Genere dei titoli:**
  - giusti: Rowan la Sussurrante, Zoudou la Zelante, Taviah Vampira, Guerriera Naiade, Matrona Uldrula, Sorella Minore Vivatu, Il'setsya Toccata, Signorina Sussurro;
  - Runelord Xanderghul resta maschile, ed è giusto;
  - un errore: vedi M1.
- **Originale:** ho guardato tutti i 224 nomi con tratti e blurb.
  - 181 sono PNG «unique» con nome di persona, drago, demone o animale con nome proprio (Violet, Zasir, Tumbo, Windchaser).
  - 43 sono tipi di creatura senza una resa italiana in uso (Thoqqua, Xill, Yithian, Wendigo, Tiddalik, Zomok…).
  - Nessun nome comune è lasciato in inglese per pigrizia, salvo i due casi venuti dai testi (B2).
- **Allineamento ai testi:** le 28 rese cambiate per i testi sono verificate. Le 7 discordanze dello script sono già spiegate nel report del delegato.
  - «Drow Warrior = Combattente Drow» si può tenere: «Guerriero» è anche la classe Fighter, e Drow Fighter = «Guerriero Drow» c'era già. Il testo `l64` («il guerriero drow») va cambiato in «combattente drow», come dice il delegato.

## Rilievi

### M1: Risen Runelord Xirie è donna
- **Dove:** `lotto-6.json:136`, `"Risen Runelord Xirie": "Signore delle Rune Risorto Xirie"`.
- **Perché:** il blurb Foundry (`revenge-of-the-runelords-bestiary`) dice «Variant female risen runelord». È lo stesso caso di Jurah e Kaliphesta nella #535. Il report del delegato (riga 124) dà gli altri titoli come «già concordi», ma non ha guardato questo.
- **Correzione:** `"Signora delle Rune Risorta Xirie"`.

### M2: Gang Tough = «Teppista della Banda» contro il glossario
Vedi la risposta sopra. **Correzione:** «Duro della Banda», e nei testi `lotto-1.it.json` e `lotto-2.it.json` «il duro della banda».

### M3: Scarlet Triad Thug = «Tagliagole», ma glossario e testi dicono «scagnozzo»
- **Dove:** `lotto-6.json:144`. Glossario riga 203: «Scarlet Triad … Thug … = … **scagnozzo** … della Scarlet Triad». Testi `l26.it.json`: «lo scagnozzo» (3 voci).
- **Perché:** lo script di confronto non lo vede, perché i testi dicono solo «the thug», senza il nome intero. Il delegato non l'ha trovato.
- **Correzione:** `"Scarlet Triad Thug": "Scagnozzo della Scarlet Triad"`. Non c'è un doppione: Bloody Barber goon = «scagnozzo dei Bloody Barber» è un'altra banda.

### B1: articolo e numero delle bande
- **Sleepless Sun Veteran** (`lotto-6.json:158`): «Veterano **dei** Sleepless Suns» → «Veterano **degli** Sleepless Suns», perché c'è la s impura.
- **Washboard Dog Tough** (`:196`): la tabella dice «Duro dei Washboard **Dogs**», mentre il glossario 185 e Diobel Sweeper (`:55`, «dei Diobel Sweeper») usano il singolare inglese. Correzione: «Duro dei Washboard Dog».
  - L'organizzazione si chiama «Washboard Dogs», quindi anche il plurale si può difendere. Allora però va al plurale anche «Diobel Sweepers».
  - Il report del delegato (riga 142) scrive «Diobel Sweepers», mentre la tabella dice «Sweeper». Basta sceglierne una.

### B2: tipi di creatura comuni in inglese perché lo sono i testi
- **Dove:** `original.names`, «Tidehawk» (Bestiary 3, rare) e «Vengeant Thorn» (PFS, common).
- **Perché:** il delegato aveva proposto «Falco delle Maree» e «Spina Vendicativa» e li ha spostati in originale solo per seguire i testi. È la stessa situazione di Hieracosphinx e Hellcrown nella #535 (B1).
- **Correzione:** decidere insieme a quelli. Se si traducono, rimettere le proposte del delegato e cambiare i testi. Se no, una riga nel glossario.

### B3: coppie di nomi della stessa famiglia trattate in due modi
- **Mother Venom e Child of Venom:** Mother Venom resta in originale, Child of Venom è «Figlio del Veleno». Il glossario 185 approva «figlio del veleno», quindi l'incoerenza nasce dal glossario: in italiano «Madre Veleno» e «figlio del veleno» si leggono meglio insieme.
- **Iron Taviah e Vampire Taviah:** Iron Taviah resta in originale, Vampire Taviah è «Taviah Vampira». Sono due fasi della stessa PNG di Blood Lords, quindi va «Taviah di Ferro» (era la proposta del delegato), oppure tutte e due in originale.
- **Correzione consigliata:** «Taviah di Ferro» in `names`. Per Mother Venom basta una nota nel glossario.

### B4: report del delegato con dati superati
- **Riga 4:** «Branch … da `b96497a1c`», ma il branch è stato ribasato.
- **Riga 9:** «Risolti in automatico: 3», mentre il messaggio dice 213 + 224.
- **Riga 13:** «Teppista = Tough» (vedi M2).
- **Riga 124:** il genere (vedi M1).
- **Riga 164:** `test:guardie` rosso per due worker chiusi, mai rilanciato. Va rilanciato prima del merge, o fatto girare dal coordinatore.

## Comandi eseguiti
- `node confronta-nomi-lotto.cjs <wt> 6`: 7 discordanze (Drow Warrior, Gang Tough, Screaming Grub Undead, Teacher, The Twin, Washboard Dog Tough, Watchmage), tutte già spiegate nel report del delegato. Gang Tough è M2.
- `node r535/info.cjs <wt> 6` e `node r535/tough.cjs <wt> <regex>`: leggono soltanto, non scrivono.

## Non verificato
- Nessun test eseguito: la PR del lotto tocca solo JSON. Il `test:guardie` del delegato è rosso per worker chiusi (B4).
- Il genere dei PNG senza blurb: ho controllato solo i nomi con un titolo di genere.
- Nessuna prova nel browser.

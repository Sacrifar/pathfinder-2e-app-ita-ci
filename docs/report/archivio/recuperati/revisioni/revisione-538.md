# Revisione #538: lotti dei nomi delle creature, codice comune e lotto 1 (claude/nomi-creature-1)

Commit `df84afbbb` (testa della PR, branch `claude/nomi-creature-1`), base `11b8e3aad`, letto nel worktree `creature-spell-remaster-3d88f4`: 16 file, +1131/−10.

La revisione è in sola lettura. Ho usato:
- il diff del codice;
- grep di chi legge le tabelle dei nomi;
- `confronta-nomi-lotto.cjs . 1 --genere`;
- `r535/info.cjs <wt> 1` (tratti, rarità, pack, blurb e testi IT dei 328 nomi);
- l'elenco dei 222 Colpi.

## Esito: 0 alte, 2 medie, 3 basse

## Codice
- **`creatureNames.ts`:**
  - `names` e `strikes` uniscono la tabella storica e i 6 lotti con `Object.assign`. La guardia nuova (`creatureNameLots.test.ts`, «una chiave sta in un posto solo», confronto senza maiuscole) esclude le sovrapposizioni, quindi l'ordine dell'unione non conta.
  - `nameIgnoringCase` entra solo quando la chiave esatta manca (`names[base] ?? …`): **non cambia nessun nome già tradotto**, aggiunge soltanto i casi con maiuscole diverse (Terra-Cotta, Hound Of Tindalos, Melody On The Wind).
  - L'indice si costruisce una volta sola dalla tabella completa.
  - Weak/Elite, draghi e «originale» restano come prima e passano anch'essi dal ripiego. Il test copre «Elite Hound Of Tindalos».
  - I Colpi non hanno il ripiego senza maiuscole, ma non serve: nessun caso.
- **`hasCreatureBaseNameIt`** è `baseNameIt(base) !== undefined`: conta come decise anche le rese uguali all'inglese (Chuul, Shade, Jann) e i nomi «originale», come vuole la divisione dei lotti.
- **`creatureOriginal.ts`:** aggiunge gli `original` dei lotti alla stessa lista con la stessa chiave (`key()`). `allLeftOriginal` li include e il test conta il totale.
- **`creatureNameLots.ts`:** la regola dell'ultima parola funziona anche con gli accenti (NFD); i casi di bordo sono nel test («287», «Austral, The South Wind», «Rhu-Chalik»).
- **Altri lettori:** `creatures-summon.json` è letto per i nomi solo da `creatureNames.ts`. `summonLocalization`, `monsterTextIt` e i testi passano da lì. `testoItLib` legge ora anche le rese dei lotti, non gli `original`, quindi l'audit `testoIt` conosce i nomi nuovi.
- **Test:**
  - `creatureNames.unique.test.ts` controlla i doppioni su tabella più lotti (`allCreatureNamesIt`);
  - `creatureOriginal.test.ts` aggiorna il conteggio;
  - `creatureNameLots.test.ts` controlla la disciplina dei file, l'elenco di lavoro e le maiuscole.
- **Fixture QA O3S6:** aggiornata in modo giusto. Seugathi Servant = «Servitore Seugathi», e il caso «nome assente resta inglese» ora usa un nome inventato («Qazzle Fixture Beast»), che non cambierà quando arriveranno altri lotti.
- **Ordine di unione:** la PR crea anche gli scheletri vuoti di `lotto-2…6.json`. Le PR dei lotti 2-6 sono ribasate sopra questo lavoro, quindi la #538 va unita **prima** delle altre, altrimenti ci sono conflitti su quei file.

## Tabella: controlli
- **Forma:** Iniziali Maiuscole e ruolo prima della stirpe (Esploratore Grippli, Saggio Anadi, Squartatore Bugbear, Spezzaincantesimi Hobgoblin). Tough come aggettivo = «Robusto» (Scheletro Impiombato Robusto), come Bandito/Rapinatore Robusto nei lotti 2 e 5. Servant = Servitore (glossario 57).
- **Organizzazioni in originale**, come chiesto: Ninth Army, Scarlet Triad, Onyx Alliance, Gilded Gunner, Blue Streak, Bellator Mortus.
- **Genere** (blurb e pronomi Foundry): tutto giusto.
  - Al femminile: Capitana Salah, Sorella Aldori, Diskrasia l'Affilata, Fabrina la Filatrice, (Alta) Matriarca Szvetneera, Oratrice di Svaryr, Tehialai-Ladra-di-Navi, Vicecancelliera Vikroti Stroh, Sahni Sposa-del-Mare, Skinner Daimonica (glossario 185), Dama Siccale, Succube Maledetta.
  - Al maschile: Syndara lo Scultore, Lo Scultore, Halspin il Punto, Capo Skrawng, Ser Fredero.
  - Invariabili: Emorga Onniveggente, Halbrux Vistalunga, Custode delle Vette e dei Cieli.
- **Tipi comuni tradotti anche se i testi sono inglesi:** Spora Mu, Frantumino, Spaventasarcofago, Matassa di Incantesimi, Cucipelle e Cucisciame. Va bene: i testi si allineano a parte.
- **Carte Harrow:** The Winged Serpent = «Il Serpente Alato».
- **Originale:** 108 nomi.
  - Quasi tutti sono PNG unique con nome proprio, oppure nomignoli di unici (Smiler, Shankfingers, Sparkles, Splintershank, Stonemaker: i testi lo usano come nome proprio, «Stonemaker ha una paura…»).
  - Gli altri sono tipi senza una resa in uso: Baobhan/Cat/Cu Sith (e quindi «Cu Sith Umbrale»), Sasquatch, Shantak, Shoggti, Siabrae, Simurgh, Skulk, Skum, Solar, Scrit, i Shuyookh.
- **Colpi (222):** nessun problema di forma.
  - Seguono le rese approvate: Fiala di Gelo, Fiamma Stregata, Raggio del Vuoto per Negative Ray, Colpo Potente.
  - Restano in originale «Scamp» e «TWANG!».

## Rilievi

### M1: Sneak reso in due modi nello stesso lotto
- **Dove:** `lotto-1.json`:
  - Fetchling Sneak = «Fetchling Furtivo»;
  - Deadly Fetchling Sneak = «Fetchling Furtivo Letale»;
  - Ruthless Fetchling Sneak = «Fetchling Furtivo Spietato».
- **Perché:**
  - Gli altri Sneak dello stesso lotto sono un ruolo, «Ladruncolo», messo prima della stirpe: Ladruncolo Drow, Ladruncolo Mitflit, Ladruncolo della Scarlet Triad.
  - Qui «Furtivo» diventa un aggettivo dopo la stirpe, e l'ordine si rovescia.
  - I testi dicono «il fetchling furtivo» e anche «il furtivo fetchling spietato», cioè sono già incoerenti tra loro.
- **Correzione:**
  - «Ladruncolo Fetchling», «Ladruncolo Fetchling Letale», «Ladruncolo Fetchling Spietato»;
  - nei testi `l…` delle tre creature, «furtivo» → «ladruncolo».

### M2: Bhanyada Scavenger = «Razziatore» contro la famiglia Scavenger e contro Reaver
- **Dove:** `lotto-1.json`, «Razziatore Bhanyada».
- **Perché:**
  - Nello stesso lotto Scavenger = «Rovistatore» (Goblin Scavenger, Morlock Scavenger).
  - «Razziatore» è la resa di Reaver (Benthic Reaver = «razziatore bentonico», glossario 206).
  - Il testo `stolen-fate` dice «il razziatore bhanyada», ma la description Foundry descrive un mostriciattolo che rovista («Not much larger than dogs…»).
- **Correzione:** «Rovistatore Bhanyada», e nel testo «razziatore bhanyada» → «rovistatore bhanyada».

### B1: Kaneepo the Slim = «il Viscido»
- **Perché:** «slim» vuol dire magro o snello, non viscido. «Viscido» renderebbe «slimy».
- **Correzione:** «Kaneepo lo Snello», oppure «il Magro». La description Foundry non dice niente di diverso.

### B2: Princess Sweetie lasciata in originale
- **Perché:** la regola 4 traduce il titolo davanti al nome di un PNG, come Capitana Salah, Ser Fredero, Signor Snips e Dama Siccale. Il nome proprio «Sweetie» può restare.
- **Correzione:** «Principessa Sweetie» in `names`, da togliere da `original.names`.

### B3: «Keen Striking Arquebus» con le rune in un ordine che non è italiano
- **Dove:** Colpi di `lotto-1.json`, «Archibugio Affilato Colpo Potente».
- **Perché:** «Colpo Potente» attaccato senza preposizione non si legge come runa.
- **Correzione:** «Archibugio Affilato di Colpo Potente», oppure la forma che l'app usa per le armi con rune, se ce n'è una.

## Comandi eseguiti
- `git diff 11b8e3aad df84afbbb` (codice, fixture, test) e `gh pr view 538`.
- `node confronta-nomi-lotto.cjs <wt> 1 --genere`: 21 discordanze. Sono falsi positivi (Anadi Seeker, Leng Spider, Servant, Boss Skrawng, Lady Siccale, Mr. Snips: titoli tradotti) oppure testi da allineare (Mu Spore, Shatterling, Scarecophagus, Spellskein, Skinstitch, Skitterstitch, Siegebreaker = «spezzaassedio» nel testo, Skin Shifter = «mutapelle» nel testo). Fanno eccezione Fetchling Sneak (M1) e Bhanyada (M2).
- `node r535/info.cjs <wt> 1` e grep: leggono soltanto.

## Non verificato
- Nessun test eseguito.
- Il report del delegato (`nomi-creature-1.md`) l'ho letto solo dove serviva.
- Mutant Cryptid Snapdrake: non ho trovato la sua scheda (info «NON TROVATA»).
- Nessuna prova nel browser.

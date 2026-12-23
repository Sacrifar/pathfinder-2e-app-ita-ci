# Revisione #506: tranche 2, lotti l19-l21 dei testi delle creature (claude/tranche2-l19-l21)

HEAD `15fafe895`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l19-l21.it.json`, 135 + 136 + 120 = 391 voci);
- `effectNamesIt.ts`, con 2 voci;
- `glossario-vietati.json` e `glossarioVietati.test.ts`, con 2 regole e i loro casi;
- `GLOSSARIO-IT.md`, 1 riga;
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r506/`, nello scratchpad.

- **Campione di fedeltà: 30 voci,** una ogni 13 per lotto, più le voci dei dubbi e dei nomi unificati (l19 #68, #70, #130; l20 #33-34, #98, #112, #116-117; l21 #24, #27-29, #37).
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`: bleed, Requisiti, rango/livello, status, Fetore, Gauntlight, Borsa, abilità inglesi, Conoscenza;
  - luoghi.
- **Regole nuove:** ho cercato le regex su tutto `src` e `docs` del branch.

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi

### B1: Fleshforged Dreadnought = «corazzata forgiacarne»: «Forgiacarne» è il luogo, non l'aggettivo
- In app, «Forgiacarne» rende le **Fleshforges**, le officine di Nex:
  - `translations.ts:4104` è nella lista degli argomenti di Conoscenza, «Conoscenza (Forgiacarne)»;
  - il background dice «Le Forgiacarne di Nex ti hanno plasmato».
- La creatura **fleshforged** (aggettivo, «forgiato nelle Forgiacarne») ha già una resa nell'Archivio:
  - «Fleshforged Conformer» = «**Conformatore Forgiato nella Carne**» (`creatures-summon.json:1038`);
  - nei testi di e06 si legge «un Corripelle forgiato nella carne».

**Correzione:** «corazzata **forgiata nella carne**» in l20 #96-100, e nella riga del glossario.

### B2: «anadi anziano», «charau-ka macellaio», «kaava inseguitore»: il popolo prima del ruolo va contro la regola approvata
- Il glossario (riga N2, `GLOSSARIO-IT.md:156`) dice: «Stirpe + ruolo: **prima il ruolo**, stirpe come aggettivo». Ne sono esempi Guerriero Coboldo, Veggente delle Paludi Boggard, Esploratore Fetchling.
- La tranche 2 la segue già: «guerriero drow», «mago draconico coboldo», «esploratore azarketi», «manipolatore ghoran». Anche questa PR la segue in l19 («pattuglia di esploratori boggard», «ciurma di urlatori charau-ka») e in l20 («valutatore kashrishi», «marinaio azarketi»).
- Il precedente citato, «l'anadi cercatore», è solo prosa in `lotto-2` (Cambiare Forma), non un nome approvato.

**Correzione** (dubbio d):
- «**anziano / cacciatore / saggio anadi**» (l21 #20-24);
- «**macellaio charau-ka**» (#27-29);
- «**inseguitore kaava**» (#36-37);
- «**kaava pigmeo**» (#47): resta com'è, perché qui pigmeo è un aggettivo.

**Seguito fuori lotto, facoltativo:** «l'anadi cercatore» in `lotto-2` va corretto in «il cercatore anadi».

## Richieste del coordinatore
- **Le 2 regole nuove di `glossario-vietati.json`: nessun falso positivo.**
  - Su tutto `src` e `docs` del branch le regex trovano solo il glossario, i report e i file delle regole stessi. Nessun testo dell'app le fa scattare.
  - «fuoco stregato», «fiamma stregata» e «naniti» (in feats, lotto-1/2, l04, translations ed effectNamesIt) non sono toccati, come mostrano i casi nel test.
  - `\bnanonit[ie]\b` prende anche «nanonite»; `fuoc(?:o|hi)\s+di\s+streg(?:a|he)` prende anche «fuochi di streghe». Va bene.
- **`effectNamesIt`:** Guard Charge e Blood Fury coincidono con i nomi delle capacità (`lotto-2:1647` «Carica di Guardia»; Furia di Sangue) e con «Effetto: …» nei testi. Senza le due voci il parser prendeva «Guardia» e «Sangue». Se si accetta il dubbio (a), però, la voce Guard Charge va cambiata insieme al nome (vedi sotto).
- **Spellscar = Cicatrice Magica** (l20 #116-117, «fext della Cicatrice Magica»): coerente con la #505 e con `equipment-combat.it.json`.
- **Gli 8 nomi unificati vanno bene:**
  - coro angelico;
  - pattuglia di esploratori (il «dreadknot» è un resto di un'altra creatura);
  - torma di ofalth;
  - agente sul campo;
  - recuperatore veterano;
  - colosso gnoll mutante;
  - il locandiere per Barkeep e Steaming Kingdom Bartender, che condividono la voce;
  - gau cho rong per «hollow bears», che è lo stesso animale.
- **Regole del brief comune:**
  - Guardia della #500: 0 Esibizione, 0 Intimidazione (l21 #85 è già corretto in «Intimidire»), 0 «Conoscenza della X». «Conoscenza (Navigazione)» c'è in l21 #41.
  - Bleed: in tutte le voci il numero di «persistent» in inglese e in italiano coincide.
  - Requisiti sempre al plurale.
  - Rango: «di 3° rango» in l21 #91, «rango di controbilanciamento» in l20 #117; i livelli sono di creature e oggetti.
  - Fetore: «il Fetore della torma di ofalth» (l19 #87).
  - Assenti: status, Gauntlight, Borsa.
  - Luoghi tradotti: Campo delle Fanciulle, Crux di Nex, Cicatrice Magica.

## Dubbi: rese consigliate
**(a) Nomi già in uso**, da cambiare tutti e tre (`lotto-2.it.json`, `names`):
- **Guard Charge = «Protetto della Guardia».**
  - Qui «charge» è l'alleato protetto: il testo stesso dice «designa come proprio protetto».
  - È anche la parola dell'app per il bodyguard charge del Guardiano (etichetta «Protetto», e ward = protetto di l04-l06).
  - Insieme al nome vanno cambiati `effectNamesIt` («Guard Charge»: «Protetto della Guardia») e «Effetto:» in l19 #130.
- **Troop Harrowing = «Lettura dell'Harrow della Truppa».**
  - La capacità è una lettura dell'Harrow, e il testo dice già «lettura dell'Harrow mirata».
  - «Tormento» perde il gioco di parole e il collegamento con il mazzo.
  - Va cambiato anche «Effetto: Tormento della Truppa» in l19 #70.
- **Vulnerable to Banishment = «Vulnerabile all'Esilio».** In `spells.it.json` Banishment = Esilio, e il testo dice «un incantesimo Esilio».

**(b) Fleshforged:**
- l'aggettivo della creatura è «**forgiato nella carne**» (B1);
- «Forgiacarne» resta per le Fleshforges (luogo e Conoscenza).
- «Carne Forgiata» (`spells.it.json:1514`, «Evoca Carne Forgiata Antica») è la resa sbagliata. **Seguito fuori lotto, facoltativo:** «Evoca Antico Forgiato nella Carne».

**(c) Ratfolk = «Rattoide»: è quello che l'app usa davvero.**
- nome dell'ascendenza: `translations.ts:21`, `'Ratfolk': { nameIt: 'Rattoide' }`;
- descrizione dell'ascendenza: «la maggior parte degli umanoidi della superficie chiama "rattoidi"»;
- `traitLabel.ts`, «Granatiere Rattoide», i testi di t04 e questa PR.

«uomini-ratto» resta solo in 3 descrizioni di eredità (`heritageDescriptionsIt.ts`: Sewer Rat e altre due) e nella riga «DA RIVEDERE» del glossario.

**Seguito fuori lotto:** «rattoidi» in quelle 3 descrizioni, e correggere la riga del glossario («ratfolk = uomini-ratto»).

**(d)** Va messo prima il ruolo (B2).

**Altri dubbi del report:**
- (4) «locandiere» va bene.
- (5) «sbarramento / raffica» va bene. Il nome «Raffica di Giavellotti» è già in uso e si può lasciare.

## Nomi proposti: cosa non va
Delle 92 proposte vanno corrette solo:
- **riga 67:** «corazzata forgiacarne» diventa «corazzata forgiata nella carne» (B1);
- **righe 81-83:** il ruolo va prima del popolo (B2).

Le altre vanno bene. Seguono i modelli delle truppe (reggimento, fanteria, branco) e il glossario:
- Clockwork = a orologeria;
- Hellknight = Cavalieri Infernali;
- bastione di arconti, distinto da «arconte bastione»;
- ward/charge = protetto;
- Stone Sister distinta da «sorellapietra».

## Campione: fedeltà
Le 30 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 4,5, 6, 9, 15 e 18 m; le tabelle 1/2/3 azioni sono complete).

Sono corretti anche:
- tiri salvezza «su …»;
- stadi delle malattie;
- condizioni maiuscole e accordate: Confuso, Maldestro, Prone, Afferrata, Trattenuta, Nascosto, Non Individuato, Impreparata, Nauseato, Privo di Sensi, Occultato;
- tratti: Sacro, Teletrasporto, Sfortuna;
- azioni: Disarmare, Interagire, Nuotare, Ritardare.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (351 s).
- La guardia della #500 l'ho riprodotta con le sue regex.
- Le regole nuove le ho controllate solo con `git grep`, non con vitest.
- Nessuna prova nel browser.
- Le circa 360 voci fuori dal campione le ho controllate solo con i pattern e gli script.

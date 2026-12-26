# Revisione #508: tranche 2, lotti l43-l45 dei testi delle creature (claude/tranche2-l43-l45)

SHA `8846acdac`. Il diff contro `origin/lavoro/migliorie-6` tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l43-l45.it.json`, 138 + 156 + 119 = 413 voci);
- il report.

`effectNamesIt.ts` e il glossario non cambiano.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r508/`, nello scratchpad. Ho usato anche gli scheletri della cartella delle note.

- **Campione di fedeltà: 29 voci,** una ogni 14 per lotto, più le voci richieste: l43 #55-58, #118; l45 #33, #73, #77-80, #89.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - luoghi e parole inglesi rimaste;
  - incantesimi legacy, confrontati con `spells.it.json`;
  - tratti di allineamento.

## Esito: 0 alte, 0 medie, 4 basse

## Rilievi

### B1: tre incantesimi con il nome legacy invece del nome Remaster
| Voce | Inglese | Ora | Correzione (`spells.it.json`) |
|---|---|---|---|
| l45 #33 Spellstrike | Acid Splash | Spruzzo Acido | **Esplosione Caustica** (Caustic Blast) |
| l45 #33 Spellstrike | Ray of Frost | Raggio di Gelo | **Morso Gelido** (Frostbite) |
| l43 #118 Breath Weapon (pyrogeist) | Faerie Fire | Fuoco delle Fate | **Luce Rivelatrice** (Revealing Light) |

- È la regola legacy → Remaster, come Morso Gelido nella #505 (l40 #149, anch'esso uno Spellstrike).
- In l45 #33, «Banchetto Vampirico» (Vampiric Touch) è già il nome Remaster.
- «Raggio di Gelo» è proprio l'incantesimo ray of frost, non un altro: lo dice la lista dell'inglese, accanto ad Acid Splash e Vampiric Touch.

### B2: Harrowheart lasciato in inglese: è un luogo
- **l45 #77:** «ricompare … da qualche parte a Harrowheart», detto di un luogo dentro la Corte dell'Harrow.
- L'app non ha una forma, né inglese né italiana.
- Per la riga 11 del glossario i luoghi si traducono. Nello stesso testo «Harrow Court» è già «Corte dell'Harrow», come in `translations.ts` e nel glossario.

**Correzione:** «**Cuore dell'Harrow**». Si aggiorna anche la riga dei luoghi del report.

### B3: l45 #73, «gettone della strega» nel testo ma «Pegno della Strega» in coda
- Il testo dice sempre «gettone della strega», e la riga finale (il nome della capacità) dice «Pegno della Strega».
- **In app** ci sono:
  - l'oggetto Witch Token = «**Gettone della Strega**» (`equipment.it.json:5925`);
  - «Uniila Witch Token» = «Gettone della Strega Uniila» (`lotto-2:3753`);
  - la descrizione dell'oggetto, che dice «<em>gettone della strega</em>»;
  - una sola voce «Pegno»: il `nameIt` della capacità in `lotto-1.it.json:3990`.

**Correzione:**
- in coda a l45 #73, «**Gettone della Strega**»;
- **seguito fuori lotto:** il `nameIt` di `lotto-1:3990`, «Pegno della Strega» → «Gettone della Strega».

### B4: «mazzo harrow», «carta harrow», «lettura dell'harrow»: l'app scrive Harrow maiuscolo
- **PR:**
  - «mazzo harrow» (2 volte, l45 #80; dubbio 4);
  - «carta harrow» (l45 #89);
  - «lettura dell'harrow» (l45 #80).
- **App:**
  - «mazzo di Harrow / di harrow» 19 volte, contro 7 di «mazzo harrow»;
  - «carta Harrow» 8 volte;
  - «lettura dell'Harrow» nelle #505 e #506.

**Correzione:** «mazzo di Harrow», «carta Harrow», «lettura dell'Harrow».

## Richieste del coordinatore
- **Raggio di Gelo:** è B1. Diventa «Morso Gelido», e insieme anche Spruzzo Acido diventa Esplosione Caustica.
- **I 6 luoghi:**
  - Castello Sospeso, Storie Intrecciate, Casa delle Ombre Ispiratrici e Corte dell'Harrow vanno bene;
  - **Kaer Maga** invariato va bene, come Absalom: è un nome proprio senza parti traducibili, e l'app non ha una forma italiana;
  - **Harrowheart** è B2.
- **«danni del caos / del male»** (l45 #89): la resa va bene.
  - Segue il punto 13 del brief (contenuti pre-Remaster tradotti fedelmente).
  - È coerente con «danni del bene» della #505 (glossario «Tranche 2 l40-l42») e con «ai danni del male» già in app.
- **l45 #73:** l'app usa «gettone» (B3).
- **Personality Fragments in l43: da tenere, non è doppio.**
  - Le 4 voci (l43 #55-58: Prachalla, Prince Doriel, Princess Kerinza, Restored Doll) hanno un testo inglese diverso da quello di `lotto-2` #251 (Soulbound Doll, quello dell'allineamento).
  - Parlano delle bambole di Kerinza e non nominano l'allineamento.
  - Nessun `en` dei tre lotti coincide con una voce di `lotto-1` o `lotto-2`. Le orfane date verdi dal delegato lo confermano.
- **Scheletri:** l43 138/138, l44 156/156, l45 119/119. Nessuna voce manca e nessuna è vuota.
- **Conflitti:** `git merge-tree` dà 0 conflitti con `lavoro/migliorie-6` (`672cba07d`, con le #495-#506) e con la #507.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0;
  - bleed come l'inglese;
  - Requisiti al plurale;
  - rango per gli incantesimi;
  - Prosciugato e Infiacchito accordati;
  - Ricordare Conoscenza;
  - Percezione e Cascata Arcana come in app.
- **Tratti di allineamento tolti** (Evil/Good in l43 #78, #120, #137; l44 #48, #135; l45 #92, #93, #117): va bene. Segue la regola del glossario (riga QA n241, `GLOSSARIO-IT.md:168`): «I tratti di allineamento dei dati delle creature non si mostrano».
  - **Seguito fuori lotto:** l21 #58 («Buono») e l42 #49 («Malvagio», #505) li tengono ancora. Con la stessa regola andrebbero tolti.

## Note, non rilievi
- **PNG titolati,** da allineare alle decisioni del coordinatore. Restano in originale «il Prince of Wolves» (l45 #89), «la Fate's Prophet», «All-Seeing Hajeck», «Matron Uldrula», «Queen Kawlinawk», «Lady Arodeth».
  - Se per la #507 si traduce il Principe dei Lupi, va cambiato anche l45 #89.
  - Con la decisione della #504 (titolo + nome tradotto, come «Capo Custode Mpondo»), verrebbero:
    - «la Matrona Uldrula»;
    - «la Regina Kawlinawk»;
    - «Hajeck l'Onniveggente»;
    - «Lady Arodeth» può restare, perché «Lady» si usa così in italiano.
  - «la Fate's Prophet», solo titolo con parole comuni, è lo stesso caso di Keeper e Speaker: «la Profetessa del Fato».
- **Esibizioni Confusionarie** (l43 #114) è il `nameIt` già in app; la guardia non lo segnala. Va bene come dice il report: il nome si cambia fuori lotto, se si vuole.

## Campione: fedeltà
Le 29 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 4,5, 6 × 6 e 9 m).

Sono corretti anche:
- tiri salvezza «su …»;
- stadi di veleni e maledizioni;
- condizioni maiuscole e accordate: Infiacchito/a, Prosciugato, Nauseata, Rallentata/o, Stordita, Condannata, Accecato, Occultato, Velocizzato, Morente;
- «debolezza all'empio» (unholy);
- runa di proprietà Tocco Spettrale;
- azioni: Afferrare, Fuggire, Nascondersi, Muoversi Furtivamente, Riprendere la Formazione.

## Chiavi doppie con gli altri creatures-*-texts: nessuna
Ho scritto lo script `r508/dup.mjs`. Usa la stessa normalizzazione di `normalizeSummonText` (`creatureTextKey.ts`), quindi la chiave è il testo inglese normalizzato.

Ha confrontato le 413 voci di l43-l45 (`e26aba54b`) con tutti gli 80 file `creatures-*-texts` del branch e con l46-l48 della #507: **0 chiavi doppie**, né con gli altri file né dentro i tre lotti.

Personality Fragments (l43 #55-58) resta, come variante:
- l43 dice «the donor's soul personality»;
- le Soulbound Doll di `lotto-2` dicono «its donor soul's personality».

## Ricontrollo (e26aba54b): 0 alte, 0 medie, 3 basse ancora aperte
- **Fatto:**
  - l45 #33: «Lancia Esplosione Caustica, Morso Gelido o Banchetto Vampirico» ✔;
  - l43 #8: Acid Arrow = «Presa Acida», il nome Remaster (Acid Grip in `spells.it.json`) ✔. Il resto della lista è invariato.
  - Merge della base `672cba07d` pulito: il diff contro la base tocca solo i 3 lotti, il report e il glossario.
  - `git merge-tree` dà 0 conflitti con la base, con la #507 e con la #509.
  - La riga «Tranche 2 l43-l45» del glossario coincide con i testi: luoghi, incantesimi legacy, danni pre-Remaster e nomi approvati.
- **Ancora aperte** (il commit non le tocca):
  - **B1 (parte):** in l43 #118 c'è ancora «Fuoco delle Fate», che va corretto in «Luce Rivelatrice». Il controllo del delegato sugli incantesimi legacy non l'ha visto.
  - **B2:** Harrowheart resta invariato (l45 #77, 2 volte), e la riga del glossario lo scrive «invariato». Se è una tua decisione, B2 si chiude; altrimenti la resa consigliata resta «Cuore dell'Harrow».
  - **B3:** in coda a l45 #73 c'è ancora «Pegno della Strega», che va corretto in «Gettone della Strega».
  - **B4:** restano «mazzo harrow» (2), «carta harrow» e «lettura dell'harrow» in l45 #80 e #89, da correggere con la H maiuscola.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (438 s).
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 370 voci fuori dal campione le ho controllate solo con i pattern e gli script.

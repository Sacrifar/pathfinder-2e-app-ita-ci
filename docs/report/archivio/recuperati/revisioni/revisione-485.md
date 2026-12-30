# Revisione #485 — fix del codice dal QA n240 (claude/fix-qa-n240-codice)

HEAD `c1c332b4b`, base `59593acde`; 56 file. La revisione è in sola lettura.

- **Codice:** letto con `git diff` e `git show`.
- **Parser e loader eseguiti davvero:** su copie estratte con `git archive` nello scratchpad (`r485/tree` = branch, `r485/base` = base), con vite-node e i dati generati del mio worktree. Ogni copia ha due junction: `node_modules` e `src/data/generated`.
- **Script** (in `r485/`):
  - `scan.ts`: tutte le descrizioni con un tiro salvezza, 5623 testi EN e IT di incantesimi, talenti, equipaggiamento e azioni, nelle due rese, base contro branch;
  - `prova.ts`: casi singoli del testo semplice;
  - `rank.ts`: tutte le 143 formule con `@item.rank`/`@item.level` degli incantesimi, ai ranghi da 1 a 10;
  - `acid.ts`: resa ricca degli incantesimi sospetti;
  - `flat.cjs`: le 381 «prova/prove semplice/i» aggiunte, con il contesto.
- **Conflitti con la #484:** `git merge-tree` di `origin/lavoro/migliorie-6` (che contiene la #484) con il branch dà **nessun conflitto**. In e05 ed e06 la #485 cambia solo «prova secca» → «prova semplice» (5 testi), su righe diverse da quelle della #484.

## Esito: 0 alte, 1 media, 3 basse

## Rilievi

### M1 — `@item.rank` dentro `floor(...)`: dadi sbagliati a un rango su due
`src/utils/itemRankDice.ts:9`. La regex prende solo la parentesi davanti a `d\d`, non il nome della funzione che la precede.
- `floor(@item.rank/2)d6` diventa `floor4.5d6` al rango 9.
- Il parser dei danni lo legge poi come **5d6**, mentre la regola dà floor(4,5) = **4d6**.
- Al rango 3 diventa `floor1.5d6`, letto come **2d6** invece di **1d6**.

Le formule colpite nei dati sono 6, in 5 incantesimi, sia in EN sia in IT:
- Acid Grip (Presa Acida): `floor(@item.level/2)d6`, sbagliato ai ranghi dispari;
- Tacky Pine Sap: `floor(@item.rank /2)d6`, sbagliato ai ranghi dispari;
- Worm's Repast: `floor(@item.level/2)d6`, sbagliato ai ranghi dispari; l'altra formula, `floor((@item.level/2)+1)d6`, esce giusta per caso;
- Sawtooth Terrain: `(floor((@item.level -1)/2)d6)`, sbagliato ai ranghi pari;
- Unravel Existence: `floor((@item.rank -3)/2)d10`, sbagliato ai ranghi pari.

Verificato con `acid.ts`: al rango 9 la vista ricca dice «5d6 persistent acid damage» per Acid Grip e Tacky Pine Sap. Le altre 137 formule escono giuste, comprese quelle annidate come `(4 + floor((@item.rank - 4)/2))d10` → 4d10.

**Cosa cambia per l'utente:**
- Prima, nella scheda, in Sfoglia, nel selettore e nell'incantesimo del blocco del GM, la descrizione mostrava la formula a parole, giusta anche se lunga.
- Ora mostra un numero di dadi sbagliato.
- Il tiro dei danni (`spellDescriptionDamage`) usava già questa funzione, quindi lì l'errore c'era già: è preesistente e lo corregge lo stesso fix.

**Proposta:** includere il nome della funzione nella parte presa, cioè `((?:max|min|floor|ceil)?\((…)\))(?=d\d)`, e valutare l'espressione intera. Aggiungere un test con Acid Grip ai ranghi 3 e 9 (1d6 e 4d6).

### B1 — «Tiro salvezza tiro salvezza» nel testo semplice (regressione)
`src/data/pf2e-loader.ts:1768-1775` (`rewriteBefore`). Il problema compare quando `<strong>Tiro salvezza</strong> @Check[…]` segue un blocco chiuso senza a capo, come `</p><hr /><p>…` o `</h2><p>…`. In quel caso le parole scritte prima non vengono tolte:
- prima: «Tiro salvezza su Tempra»;
- ora: «Tiro salvezza tiro salvezza su Tempra CD 34».

Con `</p>\n<p>`, come nel caso del Tetano, il risultato è giusto. Nei dati di oggi succede in 2 testi, solo nel testo semplice (elenchi, anteprime): spells `ExQk8AwDphmckEmZ` (Respiro del Dio Mantide) ed equipment `ChIhgRwtnhTukICY`. La vista ricca è giusta. La guardia `descriptionSaveTextScan` non lo vede, perché controlla solo la CD, «salvezzasu» e gli spazi.
**Proposta:** far funzionare il taglio delle parole scritte prima anche quando prima ci sono tag chiusi, e aggiungere alla guardia «salvezza tiro salvezza».

### B2 — «CD 25 con CD 25» (nuovo, 1 testo)
equipment `4CnzS57PB3Em02YN`. La traduzione scrive «con un tiro salvezza su Volontà @Check[will|dc:25|…] con CD 25.».
- Prima il testo semplice dava «…su Volontà con CD 25»;
- ora dà «…su Volontà CD 25 con CD 25».
- La vista ricca dava già il doppione.

**Proposta:** togliere «con CD 25» dalla traduzione, perché ora la CD la scrive l'annotazione.

### B3 — «@Check[…] tiro salvezza su Riflessi» ripete la caratteristica (preesistente, ora visibile anche in Sfoglia)
6 testi di equipaggiamento: `WdxabLnY4c5epMql`, `Q3cmIfjVVNWzyR2f`, `ergvi4pLRMndtiQj`, `eZximo6owpLhQPZ7`, `SQrkh42q3EYgygx8`, `6o6zvitwlNHNaNJM`. Esempio: «(tiro salvezza base su Riflessi CD 19 su Riflessi)».
- La vista ricca lo faceva già prima.
- Il testo semplice di prima dava «(Riflessi tiro salvezza su Riflessi)», sbagliato anche lui.
- Ora le due rese sono uguali, e Sfoglia mostra la vista ricca.

La causa è che, dopo l'annotazione, il codice consuma «tiro salvezza» ma non il «su Riflessi» che segue. Succede sia nel loader sia in `processAnnotations`.
**Proposta:** consumare anche `(\s+base)?\s+(su|di)\s+<stessa caratteristica>` dopo «tiro salvezza», oppure correggere i 6 testi togliendo le parole dopo l'annotazione.

## Controlli puliti

- **Testo semplice dei tiri salvezza:** base contro branch su 5623 testi.
  - La CD c'è sempre.
  - Nessuna nuova «base» doppia: i 7 «base doppio» nuovi sono «tiro salvezza base … in base al suo tipo».
  - Nessun «base» in più rispetto ai `basic` e ai «base» scritti.
  - Nessun «salvezzasu».
  - In inglese i nuovi «DC N … DC N» sono tutti doppie prove legittime: «Reflex save DC 20 or Acrobatics DC 20 check», «Will save DC 30 or Deception DC 30 check», i due tiri salvezza di Phantasmal Killer. I «basic … basic» sono elenchi di tiri salvezza diversi.
  - I casi di `prova.ts` danno risultati giusti, compreso il vecchio difetto del Poltergeist: «(tiro salvezza base su Tempra) tiro salvezza su Volontà, e», con lo spazio prima di «,» tolto.
- **Prova semplice:**
  - 381 occorrenze aggiunte, lette con il contesto: nessun articolo, aggettivo o participio al maschile, nessun pronome «lo» rimasto. Le 4 sospette dello script sono falsi positivi («ulteriori prove semplici», «per farlo» riferito al sanguinamento…).
  - Le sostituzioni riguardano solo «tiro puro» e «prova secca», che vogliono sempre dire flat check.
  - Sul branch «tiro puro» e «prova secca» spariscono dalle rese (484 righe sulla base, 0 ora).
  - L'intestazione è «Prova semplice CD N»; le stringhe di `it.ts` vanno bene.
- **Sfoglia:**
  - `BrowseItemDetailModal` usa `RichDescription` con `descriptionItRaw`. Se manca, ripiega su `descriptionIt` piatto, che diventa paragrafi, oppure sull'inglese grezzo.
  - Le divinità restano col testo semplice.
  - `targetRolls` è passato; `itemRank` vale solo per gli incantesimi, al rango base.
- **WHILE_STATE_IT:** la regola è ancorata (`^(\d+ )?while (.+)$`) e uno stato ignoto resta invariato. Le rese sono quelle approvate.
- **Eidolon:** «Prosciugare la Vita» in `eidolonTemplates.ts` e nella specializzazione.
- **Note della CA nell'anteprima Élite/Debole:** passano dalle stesse funzioni dello statblock.

## Note

- La guardia `descriptionSaveTextScan` non vede le CD doppie né «salvezza tiro salvezza» (B1, B2). Si possono aggiungere i due controlli.
- Nella vista ricca inglese il nome del tiro salvezza resta minuscolo («basic reflex save»). È preesistente ed è già nel report del delegato.

## Ricontrollo delle correzioni (HEAD d28c9dee8)

Ho estratto il commit con `git archive` in `r485/tree2` e rieseguito gli stessi script, più due nuovi:
- `dump.ts` + `cmp.cjs`: confrontano parola per parola le rese IT, semplice e ricca, di tutti i 2165 testi con un `@Check` (incantesimi, talenti, equipaggiamento, azioni, condizioni, background) tra `c1c332b4b` e `d28c9dee8`;
- `prova2.ts`: casi limite di `italianSaveWordsAfter`.

### Esito: 0 alte, 0 medie, 0 basse. M1, B1, B2 e B3 sono corretti.

- **M1:** `rank.ts` dà 0 formule sospette su 143. Al rango 9 Acid Grip, Tacky Pine Sap e Worm's Repast danno 4d6, Sawtooth Terrain 4d6 e Unravel Existence 3d10. Ai ranghi pari Sawtooth dà 1d6 al 4 e Tacky Pine Sap 2d6. Le formule annidate restano giuste e Fireball è invariato.
- **B1:** ora i due testi danno «Tiro salvezza su Tempra CD 34» e «… CD 29». Lo stesso vale per il caso sintetico `</p><p><strong>Tiro salvezza</strong>`.
- **B2:** «con CD 25» è tolto dalla traduzione e la resa è «su Volontà CD 25.».
- **B3:** i 6 testi non ripetono più la caratteristica, nelle due rese. La correzione ne prende anche un settimo che non avevo segnalato: equipment `6llILJtsTPgtYXgx`, «su Volontà CD 26 su Volontà».
- **Regressioni (`italianSaveWordsAfter`):** fra le due versioni cambiano solo 18 rese, cioè 10 testi tra semplice e ricca. In tutte le parole tolte sono ripetizioni vere:
  - «tiro salvezza» dopo l'etichetta;
  - «su Riflessi/Tempra/Volontà» uguale a quella dell'annotazione;
  - «con CD».

  Nessun'altra parola sparisce. Nei casi limite di `prova2.ts` la funzione è prudente:
  - con un'altra caratteristica («su Tempra» dopo un Riflessi), «base» su un tiro non base, «riuscito», «salvezzaa», una virgola in mezzo, le parole restano;
  - «di Volontà» viene tolto solo se è la stessa caratteristica.

  `scan.ts` sul nuovo commit non trova nessun difetto in più rispetto alla base; i rimasti sono le doppie prove legittime già elencate.

## Non verificato

- Test, guardie, `tsc` e build non lanciati.
- Nessuna prova nel browser: la resa dei componenti (Sfoglia, badge Adepto, Afferrare) l'ho letta solo nel codice.
- `scan.ts` usa i dati generati del mio worktree, non rigenerati sul branch. I JSON di traduzione e il codice sono quelli del branch.

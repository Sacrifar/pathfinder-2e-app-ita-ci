# Revisione #486: testi dal QA n241 (claude/fix-qa-n241-testi)

HEAD `43daf8048`, diff contro `origin/lavoro/migliorie-6`. Sono 7 file (3 JSON di testi, glossario, 3 report). La revisione è in sola lettura: ho usato `git diff`, `git show` e `git grep` e ho fatto il parse del JSON con node.

## Esito: 0 alte, 0 medie, 0 basse

## Controlli

- **Drain Life nella prosa** (`lotto-1.it.json:4173-4174`, `lotto-2.it.json:4208`):
  - le tre rese sono fedeli all'inglese e cambiano solo «risucchio vitale» → «Prosciugare la Vita»;
  - nei testi delle creature non resta nessun «risucchio vitale», né maiuscolo né minuscolo;
  - «da Prosciugare la Vita» ha un precedente in `e02.it.json:129`.
- **«contro Prosciugare la Vita»:** è italiano accettabile. Usare il nome della capacità come sostantivo è lo stile del progetto: «Non ha Prosciugare la Vita né Generare Wight Vagabondo», e nei testi c'è già «tiri salvezza contro Ondata di Disperazione».
- **«wight vagabondo»:**
  - è coerente con il nome «Generare Wight Vagabondo» e con la prosa dello stesso file (riga 4350);
  - «prowler wight» non resta in nessun testo italiano;
  - in Spawn Prowler Wight, «progenie di wight cacciatore» viene dall'inglese («hunter wight spawn»), che contiene l'errore: la resa è fedele.
- **Vermlek Centaur in x04** (7 voci):
  - **Fedeltà:** ogni frase dell'inglese è resa. Abitare il Corpo del Centauro ha umanoidi Medi, Velocità, attacco di zoccolo, Calpestare, +3 di circostanza alla CA e niente scavo. Abbandonare il Corpo dà 15 PF con un effetto di guarigione (t03 ne dà 10, come nel suo inglese).
  - **Coerenza con t03:** le frasi ricalcano le righe 139-142 di t03 parola per parola. Cambiano solo la CD (20 e 23 contro 19), i PF e la parte sul centauro.
  - **Nomi delle capacità citate:** «Abbandona il Corpo», «Abita un Corpo» e «movimento inquietante» corrispondono ai `names` di lotto-2 (Abandon Body, Inhabit Body, Unsettling Movement), e «Abitando il Corpo del Centauro» a quello di lotto-1:1899.
  - **Glossario:**
    - «tiro salvezza su Volontà», «tiro salvezza base su Riflessi»;
    - Spaventata e Nauseata con la maiuscola, Morente come condizione;
    - 9 m per 30 piedi;
    - per «Successo:» e incantesimi non c'è niente da controllare.
  - **Calpestare:** «Media o più piccola; zoccolo; …» segue le altre voci di Calpestare, con il punto e virgola dell'inglese.
  - **Movimento Inquietante CD 20:** il testo inglese è identico a quello del Veteran Vermlek, che quindi diventa italiano. La voce elenca entrambe le creature e non ha doppioni in altri file.
- **JSON:** x04 si analizza senza errori, con 47 voci e nessuna coppia nome+inglese doppia.
- **Ricette e glossario:**
  - ExQk8AwDphmckEmZ è davvero Crimson Breath, che `spells.it.json` rende «Respiro Cremisi»: la ricetta #19 ora è giusta;
  - le aggiunte su Presa Acida, sulla libreria degli effetti e su Thunderstone sono coerenti;
  - la riga del glossario precisa la prosa senza toccare «Risucchio Vitale».

## Note

- L'errore del nome dell'incantesimo nella ricetta #19 l'ho introdotto io in `revisione-485.md` (B1 dice «Respiro del Dio Mantide»): la PR lo corregge nel report del delegato. Il mio report resta come storico.
- Il passaggio da «prowler wight» a «wight vagabondo» non era nel brief, ma allinea il testo a nomi già approvati.
- Le note di codice «mentre abita un corpo di centauro» e il nome della capacità «Abitare il Corpo del Centauro» sono da uniformare dalla sessione del codice, come scrive il delegato. Non riguarda questa PR.

## Non verificato

- Test, guardie e il browser non li ho usati. Non ho controllato la resa nella scheda della creatura.

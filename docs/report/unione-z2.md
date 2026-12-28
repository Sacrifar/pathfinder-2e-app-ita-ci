# Unione di cambio di classe e libro del Bardo

## Esito

`claude/unione-z2` parte da `claude/codex-z2b` (libro del Bardo) e unisce `claude/codex-z2a` (cambio di classe). Valgono insieme il grado scelto nella Dedizione (`spellRanks`) e il preparato del giorno (`polymathPreparation`). Report dei due rami: [classe](difetti-z2-classe-codex.md), [Bardo](difetti-z2-bardo-codex.md).

## Regola applicata

Player Core, Signature Spells: «If you've learned a signature spell at a higher rank than its minimum, you can also cast all its lower-rank versions». Un incantesimo di 1° imparato al 2° e preparato dal libro si lancia quindi dal 1° in su. Il grado scelto resta salvato, occupa il suo posto e torna a valere il giorno dopo. Un prestito sta al suo grado base, anche se è rimasto salvato un vecchio grado scelto.

## Conflitti

| File | Scioglimento |
|---|---|
| `eldritchShotStrike.ts` | Il ramo del preparato resta per primo, gli altri incantesimi usano `learnedSpellRank`. Nel blocco principale il preparato parte dal grado base. |
| `sheetTabs.ts` | Repertorio effettivo con il preparato, confrontato con gli slot al grado scelto. Lo stesso per la voce separata del Bardo. |
| `summonSources.ts` | Come sopra, in tutte e due le voci. |

Uniti senza conflitto ma da correggere: `mainSpellRepertoire`, `printSpells` e `SpellsPanel` mostravano il preparato solo dal grado scelto. Il conteggio dei posti ora è uno solo (`placesAt`). `bookRepertoire` offriva un incantesimo anche senza slot del grado in cui era stato imparato.

## Test visti rossi prima del fix

In `esotericPolymathRank.test.ts`, con i soli conflitti sciolti, 5 prove rosse su 13.

- Guerriero, preparato: in stampa [2, 3] invece di [1, 2, 3]; Freccia Acida con il Colpo Mistico [3] invece di [2, 3].
- Guerriero, prestito con un vecchio grado scelto: [2] invece di [1].
- Mago sotto il grado scelto: la linguetta Compagni restava.
- Posti: il prestito finiva al grado sbagliato.
- Danno e stella: mancava la riga del grado base.

La prova sotto il grado scelto è stata poi resa più severa (imparato al 3°, scheda al 6° e al 4°): rossa su entrambe le classi prima della correzione di `bookRepertoire`.

Le tre prove nuove in `CharacterSheetPage.libroBardo.dom.test.tsx` (preparato, prestito, Guerriero → Mago → Guerriero con ricarica e slot speso) sono state scritte dopo la correzione e non sono state viste rosse.

## Banco

- `stato.ts`: `spellRanks` è fra i `MagiaNonSpesa`, perché è una scelta e non una spesa.
- `comandi.ts` non è cambiato. `compagniAttesi` segnala solo una linguetta attesa e mancante. Darebbe un rosso falso con un'evocazione imparata sopra gli slot, ma il banco non usa il selettore del grado. Letto nel codice, non provato con un giro del banco. Resta un punto cieco: per un Bardo con musa Zoofonia, un preparato dal libro o una Dedizione separata il controllo non pretende la linguetta, quindi non si accorge se manca.

## Difetti trovati allora, poi corretti

Chiusi in `f0cbb6402` e `f980eb77f` ([report](difetti-z2-distintivi-codex.md)). Non nascevano dall'unione. Provati con una sonda temporanea su un Guerriero di 8° con Dedizione da Bardo.

1. **Distintivo ordinario con grado scelto.** Evoca Animale distintivo e imparato al 2° sta in stampa ai gradi [2, 3], mentre l'evocazione offre [1, 2, 3], come dice la regola. Freccia Acida imparata al 3° sta solo al 3°. Nasce da `claude/codex-z2a`. Il pannello usa le stesse righe della stampa.
2. **Colpo Mistico e distintivi ordinari.** Freccia Acida distintiva, senza grado scelto, si offre solo al 2° e non al 3°. In `eldritchShotStrike.ts` i distintivi ordinari non sono letti.

Per il primo l'app non era coerente con se stessa: il preparato del giorno seguiva la regola, la riga del pannello no.

## Seconda unione

Uniti nell'ordine `claude/codex-z2u` (distintivi e Provocazione), `claude/codex-z2b` (Dedizione separata e Impossible Polymath) e `claude/test-zone-2b2` (prove). Un solo conflitto, negli import di `CharacterSheetPage.libroBardo.dom.test.tsx`. Nessun codice dell'app cambiato dopo le unioni.

- **Prove adattate.** Tre prove di `esotericPolymathRank.test.ts` prestavano Evoca Animale e Freccia Acida, che non sono occulti: ora che il libro controlla la tradizione usano Evoca Fatato e Armamento Spirituale. In `spellcastingInitializer.test.ts` C1 attende Lenire anche al 1° grado, senza posto occupato.
- **Prove nuove**, quattro, in `esotericPolymathRank.test.ts`. Prestito di Impossible Polymath al solo grado base in stampa, Colpo Mistico ed evocazione, a tutti i gradi con Supremo Eclettismo, assente senza Arcano. Forma di Animale imparata al 3° lanciabile dal 2° con un posto solo. Forme e prestito nella Dedizione, nel blocco principale e separata. Sono nate verdi: il codice unito era già giusto.
- **Banco.** Non cambiato. `repertorioAtteso` legge le versioni attese dalla stessa funzione della stampa, e il titolo del tiro porta il grado anche per gli incantesimi senza dati di potenziamento. Un Bardo dal 1° al 20° (`bard-20`), scheda e pannelli: verde. Il giro intero resta alla CI.

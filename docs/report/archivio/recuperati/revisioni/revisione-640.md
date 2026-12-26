# Revisione PR #640: incantesimi distintivi, uno per rango (Oracolo e Psichico) (riserva U)

Head `1a77ed039`, base `lavoro/migliorie-6`. Sono 28 file. Il cuore è il modulo nuovo `signatureSpellRules.ts`, più `spellHeightening.ts`, `SpellsPanel`/`SpellRow` e Ultimate Polymath ricavato.

**Esito: 0 alte, 0 medie, 0 basse.** In fondo c'è una nota di coordinamento con la #642, da gestire al momento dell'unione.

## Regola verificata sui manuali

- **Privilegio Signature Spells.**
  - Oracolo: Player Core 2, riga 8165 del txt, «Signature Spells 3rd».
  - Stregone: Player Core 2, riga 9051.
  - Bardo: Player Core, riga 7911.
  - Psichico: Dark Archive Remastered, riga 767.
  - Evocatore: Impossible Magic, riga 4546.

  Tutti al **3° livello**, tutti con la stessa frase: «For each spell rank you have access to, choose one spell of that rank to be a signature spell». **Nessuna classe dà distintivi extra di suo**: gli «extra» di Oracolo e Psichico ai livelli 2, 4, 6… erano inventati. A livello 5 il numero giusto è 3, non 5. Confermato.
- **Signature Spell Expansion.**
  - Stregone (Player Core 2, riga 9454): «two additional signature spells, each of which must have a base rank of 3rd or lower».
  - Psichico (Dark Archive Remastered, riga 1876): stessa cosa, «minimum rank of 3rd or lower».

  Il testo non lega i due posti a un rango, quindi possono ripetere un rango già preso: i doppioni sono ammessi, purché il rango base sia ≤3. È il modello di `placesOf`. L'`_id` `C6BIHPqYiWM0wlvv` e lo slug `signature-spell-expansion-psychic` corrispondono al JSON (`feats/class/psychic/level-10/`).
- **Ultimate Polymath** (Bardo 20°): tutto il repertorio è distintivo. Ora è ricavato in lettura invece di riscrivere `signatureSpells`. Prima il ricalcolo distruggeva le scelte e scendendo dal 20° restavano tutte, contro il modo costruttore. La correzione è giusta.

## Codice controllato

- **`getSignatureSpellBreakdown`** è la fonte unica di limite e badge.
  - Una dedica che dà il blocco principale ha precedenza (solo totale, nessun vincolo di rango; Player Core 2, archetipi da incantatore).
  - Sotto il 3° livello il totale è 0 per tutte le classi.
  - `getExtraSignatureSpells` vale 2 solo per Stregone o Psichico con il talento effettivo dal 10°. `getEffectiveFeats` rispetta l'invariante del costruttore, e con la Classe Doppia la proiezione della seconda classe funziona perché legge `classId`.
- **`signatureSpellRules.ts`.**
  - Assegnazione massima scelte → posti con cammini aumentanti (`assign`): corretta. Ogni chiamata ricorsiva segna il posto visitato in `seen`, quindi termina.
  - Un incantesimo occupa il rango base o quello a cui è imparato potenziato (`heightenedSpells`). Coerente con «If you've learned a signature spell at a higher rank…».
  - `knownSpells` e potenziati vengono confrontati da risolti, sia con l'id sia con lo slug.
- **`getSignatureRefusal`** distingue quattro motivi: `total`, `rank`, `extra` (gli unici posti liberi sono quelli dell'espansione, ma il rango base è >3) e `locked`. Tutti hanno una chiave IT/EN. `canMakeSignatureSpell` delega a questa funzione.
- **Avvisi** (`warnings`).
  - Sono calcolati al livello 20 su tutti i ranghi, quindi scendere di livello non chiede mai di togliere scelte: modo costruttore rispettato.
  - Nulla viene tolto da solo, e le caselle spuntate restano attive per toglierle.
  - Con Ultimate Polymath non ci sono avvisi. Una scheda già riscritta dal vecchio ricalcolo, se scende sotto il 20°, mostra gli avvisi e il giocatore sceglie: comportamento dichiarato e accettabile.
- **Badge.** `active.length/total (base + extra)`. Con Ultimate Polymath mostra «Tutto il repertorio è distintivo». In `SpellRow` la casella è nascosta con Ultimate Polymath. In `summonSources` il ramo Ultimate Polymath usa `knownSpells`.
- **`isSignatureSpell`.** Le scelte salvate oltre il limite restano distintive finché il giocatore non le toglie. È una scelta dichiarata ed è sempre accompagnata dall'avviso, quindi non è un effetto nascosto.
- **IT/EN.**
  - 5 chiavi nuove in entrambe le lingue.
  - «Espansione di Incantesimo Distintivo» è già il nome in `feats.it.json:3107`.
  - In `translations.ts` il nome dello Psichico, che diceva «Firma», è allineato a «Distintivo», e la `descriptionIt` di riserva corrisponde al testo del manuale.
- **Codice rimosso.** `getExtraSignatureSpellsFromClass`, `getSignatureSpellCount`, `canAddSignatureSpellOfRank`, `getMaxHighRankSignatureSpells` e le funzioni di `ultimatePolymath.ts`. Il report elenca i lettori ricontrollati, ma nel branch non ho cercato a mano chiamanti rimasti delle funzioni tolte: se ne restassero, `tsc -b` li segnalerebbe.

## Nota di coordinamento (non è un rilievo di questa PR)

**La #642 (Rianimatore) tocca le stesse righe.** Usa `canAddSignatureSpellOfRank` in `spellsPanelState.ts` e `getCountedSignatureSpells` in `SpellsPanel`: la #640 toglie la prima funzione e riscrive entrambi i punti. Chi viene unito per secondo va adattato, cioè la firma del Rianimatore non deve occupare posti nemmeno nel modulo nuovo:

- passare a `candidatesOf` le scelte filtrate con `getCountedSignatureSpells`, sia in `current()` sia in `warnings()`;
- far contare il badge sullo stesso elenco.

Altrimenti uno Stregone Rianimatore che aveva spuntato Evoca Non Morto si vedrebbe occupare il posto di rango 1 e comparire un avviso. Lo stesso vale, meno, per i Sacred Spells della #641: anche se ricavati, non hanno caselle e non scrivono in `signatureSpells`, quindi lì non c'è conflitto.

## Da ricontrollare nel browser

1. **FD1** (Oracolo L5):
   - badge «0/3 (3 + 0)»;
   - spuntato Benedizione, la casella di Guarigione (stesso rango 1) è disabilitata con il suggerimento «Hai già un incantesimo distintivo di questo rango»;
   - Silenzio (rango 2) si spunta.
2. **FD2** (Oracolo L5, cinque salvati):
   - badge «5/3»;
   - avvisi per i ranghi 1 e 2 con i nomi in italiano;
   - togliendo una spunta per rango gli avvisi spariscono, e nulla si toglie da solo.
3. **Stregone L10 con Espansione di Incantesimo Distintivo:**
   - badge «x/7 (5 + 2)»;
   - un secondo incantesimo di rango 2 si spunta (posto dell'espansione);
   - un secondo di rango 5 è rifiutato con il suggerimento «Espansione di Incantesimo Distintivo: … rango base 3 o inferiore».
4. **Bardo L20 Polimata con Ultimate Polymath:**
   - badge «Tutto il repertorio è distintivo»;
   - nessuna casella;
   - scendendo al 19° tornano le scelte di prima.

## Comandi eseguiti

- `gh pr view 640` e `git diff origin/lavoro/migliorie-6...1a77ed039` sui file `src`.
- grep e lettura parziale dei manuali: Player Core, Player Core 2, Dark Archive Remastered, Impossible Magic.
- `git grep` di nomi e `_id` nei dati.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC).

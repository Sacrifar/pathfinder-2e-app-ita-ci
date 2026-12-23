# Revisione PR #634: intestazione della carta di Guarigione sul telefono

Branch `claude/fix-carta-guarigione`, head `2ac4d85f8`, base `origin/lavoro/migliorie-6`. Il fix è in `dc6196b36`; gli altri commit sono documenti e l'unione della base. Ho letto il codice e non ho lanciato test.

## Esito

**0 alte, 0 medie, 0 basse.**

## Cosa ho controllato

- **Allineamento con il suggerimento:** `spellDamageCellLabel` ora usa `isHealingSpell`, come `spellDamageCellTitle`, invece del solo `isHealingOnlySpell`. L'intestazione della carta (`data-label`, visibile solo a 375) dice quindi la stessa parola del suggerimento del desktop:
  - Guarigione e Lenire: «Guarigione»;
  - Danno (Harm): «Danni». Ha il tratto healing ma danno di vuoto, quindi resta «Danni» come nel suggerimento: coerente.
- **Celle a due rami:**
  - Guarigione a 2 azioni dà «1d8+8 vitalità · Danni: 1d8 vitalità»: il primo ramo non ha etichetta, perché il tipo è lo stesso, e lo precede l'intestazione «Guarigione». Si legge giusto.
  - Imposizione delle Mani dà «Guarigione: 42 … · Danni: …»: la cella ha già le sue etichette. L'intestazione resta «Danni», il nome della colonna, senza ripetere «Guarigione». Il controllo usa `labels.healing` (`spell.healingLabel`), la stessa chiave con cui `formatResolvedSpellDamage` scrive il prefisso, quindi le due parole non possono divergere.
- **Tutti i punti dove si disegna la cella:**
  - `SpellRow`, `InnateSpellsTab` (innati e oggetti), `StaffSection`;
  - in ognuno passa il testo davvero mostrato nella cella (`damageText`, `innateDamageText`, `itemDamageText`);
  - `grep` non trova altri chiamanti di `spellDamageCellLabel`.
- **Stringhe e stile:** nessuna stringa nuova e nessun CSS.
- **Tiro:** il risultato del tiro era già giusto e non viene toccato.

## Da ricontrollare nel browser

A 375, IT ed EN, fixture `G-chierico-L5` e `Q23b-guerriero-innati-focus-L14`:
- la carta di Guarigione a 1 e a 2 azioni dice «Guarigione» davanti alla formula;
- la carta di Danno (Harm) dice «Danni»;
- la carta di Imposizione delle Mani dice «Danni» come intestazione e poi «Guarigione: 42 vitalità · Danni: 7d6 vitalità», senza «Guarigione» ripetuto.

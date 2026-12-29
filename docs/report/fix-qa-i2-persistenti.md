# Fix QA giro I-2 (riga 4b): «persistente, tipo» residuo in Sfoglia

## Esito
Fatto. Branch `claude/fix-qa-i2-persistenti` da `origin/lavoro/migliorie-6` (254cb62a1). `test:guardie`: non lanciato (aspetto il tuo via).

## Perché `italianPersistentDamage` non li prendeva
Non c'erano due testi diversi ma **due percorsi**: la mia riscrittura stava solo in `processAnnotations` (il parser ricco, usato dalla scheda e dalle descrizioni calcolate). Le descrizioni di Sfoglia (talenti, oggetti, incantesimi, azioni…) escono già rese dal **loader**: `cleanDamageReferences` in `src/data/pf2e-loader.ts` chiama direttamente `parseDamageAnnotation` + `dropRepeatedLeadingWord`, senza la riscrittura. Il testo IT di `feats.it.json` è corretto («@Damage[1d6[persistent,bleed]] danni aggiuntivi»): non era scritto già così.

## Correzione alla radice
`italianPersistentDamage` esportata dal parser e chiamata anche da `cleanDamageReferences` (solo in italiano, senza etichetta), con il consumo del seguito calcolato sul testo effettivamente riscritto. Un solo punto di regola per i due percorsi. Resta in vigore tutto quanto deciso in #208 (forma «N danni persistenti da <tipo>», nessun doppione se il testo dice già il tipo, «damage» inglese consumato).

## Scansione dei testi IT («N persistente, <tipo>» / «N <tipo>, persistente»), sui `descriptionIt` del loader
| Categoria | Prima | Dopo |
|---|---|---|
| talenti | 54 | 0 |
| incantesimi | 74 | 0 |
| oggetti | 102 | 0 |
| armi | 46 | 0 |
| armature | 5 | 0 |
| scudi | 6 | 0 |
| azioni | 9 | 0 |
| condizioni, stirpi, eredità, classi, background | 0 | 0 |
| **Totale** | **296** | **0** |

La scansione è ora un test permanente (`persistentiItResidui.test.ts`), così il buco non si riapre. Non coperto dalla scansione: testi che non passano dal loader (bestiario, descrizioni dei talenti di classe scritte a mano).

## Test
- `persistentiItResidui.test.ts` (2): Squarcio Feroce «1d6 danni persistenti da sanguinamento aggiuntivi», Left-Hand Blood «1d4 danni persistenti da veleno» e nessun residuo in tutte le categorie. **Visti rossi** rimettendo il loader com'era (entrambi falliti), poi verdi.
- Checklist 14: grep nei `*.test.ts(x)` di `persistente, `/`danni persistenti`/`cleanDescriptionForDisplay`: lanciati 22 file (642 test) tra cui parser, scansioni delle descrizioni (`descriptionRawFormulaScan`, `descriptionResidualMarkupScan`), `spellPersistentFromText`, `monsterTextIt`, `embedResolver`, `GMMonsterStatBlock`: tutti verdi, nessun test riscritto. `tsc -b` pulito.
- Checklist 13: non ho esteso comportamento a nuovi oggetti: la regola è la stessa di #208, applicata dal secondo percorso; i casi toccati sono quelli della tabella (nessuna scelta per singolo oggetto).

## Da ricontrollare nel browser
1. Sfoglia → Talenti → «Squarcio Feroce»: «subisce 1d6 danni persistenti da sanguinamento aggiuntivi»; «Left-Hand Blood»: «1d4 danni persistenti da veleno».
2. Sfoglia → Oggetti/Incantesimi con un persistente (es. una bacchetta di Palle di Fuoco Fumanti, Acid Splash): stessa forma, nessun «persistente, tipo».
3. Una descrizione con «danni persistenti da veleno» già scritta per esteso: nessun doppione.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/ — «Una regola di testo delle annotazioni Foundry va applicata in TUTTI i percorsi che le rendono: `processAnnotations` (parser) e `cleanDamageReferences` (loader, Sfoglia); dopo ogni fix di resa fai la scansione dei `descriptionIt` del loader». (Non scritta nei file: la aggiunge il coordinatore se la approva.)

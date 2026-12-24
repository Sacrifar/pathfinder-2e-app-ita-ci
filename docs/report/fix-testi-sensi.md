# Testi: percezione tellurica, senso vitale e due rifiniture

Branch `claude/fix-testi-sensi`, da `lavoro/migliorie-6` (`5a2aca42f`). Seguito dei «fuori ambito» di `fix-testi-inglese.md`.

## 1. Tremorsense → «percezione tellurica»

- Corrette le rese «senso del tremore», «percezione delle vibrazioni» (le due del compito) e quelle trovate confrontando ogni voce con l'inglese:
  «senso tellurico», «tremorsenso», «percezione del tremore», «percezione tremorica», «senso del tremito», «percepire le vibrazioni» (usato come nome
  del senso) e «sensibilità alle vibrazioni».
- Il nome dell'incantesimo/voce «Tremorsense» in `spells.it.json` era «Senso del Tremore»: ora «Percezione Tellurica» (nessun doppione).
- Restano: «Senso delle Vibrazioni» (è il talento Vibration Sense, un altro nome) e «percepire le vibrazioni» quando è il verbo.
- Regola `percezione-tellurica` nella guardia, vista rossa prima del fix.

## 2. Lifesense → «senso vitale»

- «percezione della vita», «senso della vita» e «percezione vitale» → «senso vitale» (`translations.ts` 'Lifesense', `senses.lifesense`, glossario).
  Comprese le etichette `customItem.sense.lifesense` e `situational.senseType.lifesense` di `it.ts`.
- **Resta** il nome del talento «Percezione Vitale Necromantica» (`translations.ts`). Proposta, non applicata: «Senso Vitale Necromantico», per
  uniformarlo; è un nome, quindi lo lascio a te.
- Regola `senso-vitale`, vista rossa prima del fix.

## 3. Danza del Cervo Topo

«Sorella Cervo-topo» → «Sorella Cervo Topo», come il nome del talento nella stessa descrizione e in `translations.ts`.

## 4. Collegamenti senza etichetta (Nosoi Charm, Roll the Bones of Fate)

**Nessuna modifica: in italiano non mostrano l'inglese.** Tutti e due stanno da soli a fine paragrafo, e `dropEffectOnlyParagraphs` li toglie. Verificato
con un test temporaneo, poi cancellato, sulle quattro funzioni che disegnano le descrizioni (`parseDescriptionBlocks`, `cleanAndParseDescription`,
`parsePF2EAnnotations`, `cleanDescriptionForDisplay`): nessun «Effect:», «Nosoi Charm» o «Roll the Bones» nel risultato.

Nomi degli effetti, controllati allo stesso modo: «Roll the Bones of Fate (Good)» è nella libreria come «Lanciare le Ossa del Destino (Buono)»;
l'effetto del Nosoi Charm non è nella libreria degli effetti, quindi il suo nome non compare.

## Test

- `vitest src/i18n src/data/i18n src/data/armorRunes` (maxForks=2): 49 file, 681 verdi.
- `testoIt` e `testoItLib`: 76 verdi, 3 saltati. eslint sui file `.ts` toccati: pulito.
- Confronto con l'inglese (script di sola lettura): ogni voce il cui inglese ha tremorsense o lifesense contiene la resa giusta almeno una volta.
  Limite: basta una resa giusta per voce, e il confronto legge solo i JSON; i testi nei moduli `.ts` li copre la guardia, con le sue forme note.

## Da ricontrollare nel browser

- Oggetto personalizzato: nel menu dei sensi la voce lifesense è «Senso vitale».
- Sfoglia in italiano: Amuleto di Nosoi, il talento Sintonia Geologica (percezione tellurica).

## Fuori ambito (non toccati)

- `classFeatureDescriptionsIt/witch.ts`: nella stessa frase del famiglio c'è «una gittata di 60 ft» nel testo italiano; non ho controllato se a
  schermo diventa metri.

## Non verificato

Browser, `test:guardie`, suite completa, `test:isolated`, `tsc -b`, build.

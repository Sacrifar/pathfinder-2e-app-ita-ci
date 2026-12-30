# Revisione PR #582, ultimo giro (8ffb24b32..9dc89eaf8, escluso il merge 580972f4d)

Commit rivisti: 5ac6b1798 (filtro degli effetti), d1a58b86d («CD su», testi di gioco) e 9dc89eaf8 («CD su», creature e `src/utils`). Il merge con la base attuale è pulito (tree b58e1bb10). Ho fatto solo lettura.

## Esito

**0 alte, 0 medie, 1 bassa.**

## 1. Filtro dei collegamenti agli effetti

`dropEffectOnlyParagraphs` (`pf2eAnnotationParser.ts:685-696`) toglie due cose:
- i `<p>` che contengono solo collegamenti a effetti, più la punteggiatura;
- le righe con un solo collegamento dopo `<hr>`, `<br>` o un a capo.

Poi elimina i `<li>` e gli `<ul>` rimasti vuoti. Un collegamento dentro una frase resta e mostra solo il nome tradotto. Il test copre il caso con «Subisci … ora.».

Il filtro è chiamato solo con `language === 'it'` / `italian`, in tutti e tre i percorsi:
- `stripHtml` (`pf2e-loader.ts:1859`);
- `processAnnotations` e `cleanAndParseDescription` (`pf2eAnnotationParser.ts:976, 1261`);
- `parseDescriptionBlocks` (`richDescription.ts:132`).

**Percorso delle creature intatto.** `cleanCreatureText` (`foundryCreatureToGMMonster.ts:48`) chiama `cleanAndParseDescription(source, 'en')`, quindi il filtro non scatta. Il test «creature: il testo inglese conserva il paragrafo e "Effect: " byte per byte» lo blocca.

## 2. «CD su …»

Ho fatto un word-diff parola per parola dei due commit.

**Testi di gioco (d1a58b86d): 258 cambi.**
- Sono tutti «di» → «su».
- La parola prima è sempre «CD»: 254 volte da sola e 4 volte dentro l'etichetta di un `@Check[...]{CD …}`.
- La parola dopo è sempre Tempra, Riflessi o Volontà.
- Nessun'altra modifica.

**Creature e `src/utils` (9dc89eaf8): 252 cambi**, tutti «CD di» → «CD su» davanti a Tempra, Riflessi o Volontà.

**Chiavi delle creature.** Ho confrontato i 91 file `creatures-*` in versione JSON, prima e dopo:
- cambiano solo 247 valori `it`;
- ogni valore cambiato è esattamente il vecchio con «CD di (Tempra|Riflessi|Volontà)» → «CD su …»;
- `name`, `creatures`, `en` e l'ordine delle chiavi non cambiano.

**`src/utils`.** Le stringhe toccate:
- `characterActions.ts` (Comandare un Animale);
- `choiceLabel.ts` (le etichette `fortitude-dc` e `reflex-dc`);
- `druidGaps.ts`;
- `psychicAmpData.ts`.

Sono tutti valori italiani mostrati a schermo; nessuna chiave o confronto è cambiato.

**Senso delle frasi.** Lo script tocca solo «CD di» seguito da Tempra, Riflessi o Volontà. «CD di Atletica», «CD di Furtività», «CD di Percezione», «CD di Inganno» e così via restano come sono.

**Guardia e glossario.**
- `salvezzaSu.test.ts` ora copre i JSON dei testi di gioco, i `.ts` di `src/data` con testi italiani e tutti i file delle creature.
- La riga del glossario c'è.

**Testo rimasto.** Non resta nessun «CD di/della/dei/sulla Tempra|Riflessi|Volontà». Restano però le frasi miste della B1.

## 3. B2

Tutti e 7 i `{Scassinare …}` sono ora «Scassinare una Serratura», comprese le righe `equipment.it.json:7193` e `:8645`. Chiuso.

## Rilievi

### Alte

Nessuno.

### Medie

Nessuno.

### Basse

**B1: sei frasi con due tiri salvezza restano a metà, con «su» sul primo e «di»/«dei» sul secondo.**

Lo script ha cambiato solo la preposizione subito dopo «CD», quindi il secondo tiro salvezza ha tenuto la forma vecchia:

| File | Riga | Testo attuale |
|---|---|---|
| `src/data/heritageDescriptionsItParts/part2.ts` | 42 | «CD su Tempra o dei Riflessi» |
| `src/data/i18n/feats.it.json` | 6120 | «CD su Tempra o di Riflessi» |
| `src/data/i18n/equipment.it.json` | 10190 | «CD su Tempra e di Riflessi» |
| `src/data/i18n/creatures-bestiary-texts/lotto-1.it.json` | 4358 | «CD su Tempra o di Riflessi» |
| `src/data/i18n/creatures-summon-texts/lotto-4.it.json` | 171 | «CD su Tempra o di Riflessi» |
| `src/data/i18n/creatures-tranche-texts/l47.it.json` | 87 | «CD su Tempra e di Riflessi» |

Correzione:
- in tutte e sei le righe, «… o/e su Riflessi»;
- nei tre file delle creature, solo il valore `it`;
- nella guardia, aggiungere il caso `(?:e|o) (?:di|dei|della) (?:Tempra|Riflessi|Volontà)` quando segue «CD su …».

## RIEPILOGO

| Gravità | Numero |
|---|---|
| Alte | 0 |
| Medie | 0 |
| Basse | 1 |

- **Filtro degli effetti:** corretto. Vale solo in italiano, e il testo inglese delle creature resta identico.
- **«CD su»:** 510 sostituzioni (258 + 252), tutte e sole «CD di» → «CD su» davanti a Tempra, Riflessi o Volontà. Le altre CD, come quella di Atletica, sono rimaste. Nelle creature cambiano solo i 247 valori `it`.
- **B2:** chiuso.
- **B1:** sei frasi «CD su Tempra o/e di Riflessi» restano a metà.

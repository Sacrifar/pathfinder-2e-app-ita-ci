# Revisione PR #572 — residui creature 2 (KO del QA n252)

Revisione in sola lettura del branch `claude/residui-creature-2` verso `lavoro/migliorie-6`.

## Esito
**0 alte, 1 media, 2 basse.**

Il merge con `origin/lavoro/migliorie-6` (`0483f1f80`, #571 già unita) è pulito e non ha conflitti: le due PR toccano file diversi.

## Rilievi

### M1 (media) — Nella scheda del GM le parentesi dell'acutezza dei sensi diventano «: »

**Dove**
- `src/components/desktop/GMMonsterStatBlock.tsx:686` avvolge la riga dei sensi in `(…)` e poi la passa a `flattenParentheses` (`src/utils/monsterRowsIt.ts`, nuova funzione).
- Con quell'involucro, l'acutezza che `monsterSensesTextIt` scrive tra parentesi diventa una parentesi annidata. Esempi: «fiuto 9 m (impreciso)», «percezione tellurica (impreciso) 9 m».
- `flattenParentheses` la trasforma in «: ».

**Prova** (eseguita la funzione del branch in Node)
- `(scurovisione, percezione tellurica (impreciso) 9 m)` → `(scurovisione, percezione tellurica: impreciso 9 m)`
- `(fiuto (impreciso) 9 m, scurovisione)` → `(fiuto: impreciso 9 m, scurovisione)`

**Portata**
- Nei dati delle creature ci sono 1.515 sensi con `acuity: imprecise`, che `foundryCreatureToGMMonster.ts:102` rende come « (imprecise)». A questi si aggiungono 118 «(imprecise)» nei testi.
- Quasi ogni creatura con fiuto o percezione tellurica cambia aspetto nella scheda del GM.
- È proprio una frase già italiana e corretta che perde una parentesi necessaria.

**Perché il test non lo vede**
- La scansione (`src/utils/monsterRowsItScan.test.ts:70-71`) avvolge i sensi nello stesso modo.
- Cerca solo `((`, `))` e parole inglesi, quindi la trasformazione in «: » le sfugge.

**Fix proposto** (uno dei due)
- Applicare `flattenParentheses` all'output di `monsterSensesTextIt` *prima* di avvolgerlo. Le parentesi doppie dei sensi si tolgono già lì.
- Oppure lasciare intatte, in `flattenParentheses`, le parentesi interne che contengono solo l'acutezza (`impreciso|imprecisa|vago|vaga|preciso|precisa`).

In entrambi i casi serve un test positivo, per esempio `«(scurovisione, fiuto 9 m (impreciso))» resta così` nella scheda.

### B1 (bassa) — La traduzione di una nota delle lingue mette parentesi che poi diventano «: » nel posto sbagliato

**Dove:** `src/utils/monsterRowsIt.ts:359`, `'telepathy (with its creator only) 100 feet': 'telepatia (solo con il suo creatore) 100 feet'`.

**Effetto**
- Dentro la nota tra parentesi della riga delle lingue, `flattenParentheses` produce «telepatia: solo con il suo creatore 30 m».
- La distanza finisce dopo la restrizione e si legge male.

**Fix proposto:** usare il valore `'telepatia 100 feet (solo con il suo creatore)'`, che diventa «telepatia 30 m: solo con il suo creatore».

### B2 (bassa) — Un'asserzione del test nuovo è solo negativa

**Dove:** `src/utils/monsterRowsIt.test.ts:194` (`monsterSaveNoteIt('Reflex: (+11 vs. traps); (+11 Reflex vs. traps)')` con `.not.toMatch(/\bvs\.|Reflex vs/)`).

**Problema:** passa anche se l'output è vuoto o se la voce viene tradotta male.

**Fix proposto:** usare `toBe` con il testo atteso, come le altre righe del blocco.

## Controlli fatti, senza rilievi

**Frasi già italiane**
- Le tabelle nuove si attivano solo su chiavi inglesi esatte (`phraseKey`): `SPELL_ONLY_IT`, `SPELL_TREAT_AS_IT`, `AC_AGAINST_IT`, le voci di `LANGUAGE_NOTES_EXTRA_IT`, `SAVE_AGAINST_FREE_IT` e `SENSE_NOTES_IT`.
- Le regex nuove pretendono parole inglesi: `vs.`, `only`, `treat as`, `or`.
- L'unica trasformazione che tocca anche il testo italiano è `flattenParentheses`, vista sopra.

**Termini, coerenti con il glossario e i dati**
- Terre Oscure, Sakvroth, Intuire le Intenzioni, Nascondere un Oggetto, Controllato.
- Afferrare, Spingere, Sgambettare, Disarmare.
- Fiore Lunare, Occhio di Aslynn, Liana dei Wraith.
- Ashen Swale resta in inglese come nel glossario.

**`flattenParentheses`**
- Con parentesi non bilanciate il testo resta invariato (c'è il test).
- «di solito» e «come» diventano «, »: è sensato.
- Su note della CA e dei tiri salvezza a un solo livello non cambia nulla.

**Note dei tiri salvezza tra parentesi**
- La ricorsione di `piece` su «(…)» e «or …» restituisce `undefined` se nulla cambia, quindi non introduce frasi a metà.

**Scansione**
- Il test lavora su tutte le creature, con una lista chiusa e un controllo delle voci superate.
- Sta nella suite isolata, quindi resta fuori dal peso della suite principale.

## Non verificato
- Nessun test eseguito: ho fatto girare in Node solo `flattenParentheses`.
- Nessuna prova nel browser.
- Non ho verificato in pratica se la chiave `'telepathy (with its creator only) 100 feet'` viene davvero raggiunta.

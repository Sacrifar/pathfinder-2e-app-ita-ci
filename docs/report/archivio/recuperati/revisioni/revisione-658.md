# Revisione #658: test del Rianimatore (Reanimator.dom.test.tsx), di U

- Branch `claude/fix-reanimator-dom`, punta `03e401dec`.
- Base `lavoro/migliorie-6`.
- Una sola modifica: `src/components/desktop/Reanimator.dom.test.tsx` (+5 −3).
- Sola lettura, nessun test lanciato.

**Esito: 0 alte, 0 medie, 0 basse. La causa indicata da U è quella giusta e il test non è stato addomesticato.**

## La causa
- **La regola nuova.** Il commit `292002bc7` («la Riserva di Focalizzazione nasce con il primo incantesimo di focalizzazione») fa nascere la Riserva solo con il primo incantesimo di focalizzazione. Per lo Stregone vuol dire con la stirpe: in `focusCalculator.ts`, `classHasOwnFocusSpell` restituisce `getSorcererBloodlineFocusSpells(...).length > 0`.
  - È la regola del Player Core («You automatically gain a focus pool the first time…», riga 22883 del .txt).
  - Uno stregone senza stirpe è una scheda incompleta e ora ha Riserva 0.
- **L'asserzione rotta.** Il test chiedeva `sorcerer(6).spellcasting!.focusPool!.max === 1`, cioè «1 punto di classe», con uno stregone costruito senza `specialization` (l'helper `sorcerer()`, riga 44). L'asserzione viene da `16ea9937b`, il ramo del Rianimatore.
- **Come si sono incontrati i due commit.** `292002bc7` non è nel primo genitore di `e9411aed5` (`52dbf14ec`, `lavoro/migliorie-6`). Arriva dal secondo (`31e1e2275`, `claude/seconda-classe-privilegi`). Quindi su `lavoro/migliorie-6` il test diventa rosso con l'unione `e9411aed5`, come dice U.
  - Precisazione: i due commit si erano già incontrati prima, dentro `claude/seconda-classe-privilegi`, all'unione `d0340ab30` (che porta `lavoro/migliorie-6` in quel branch, già con `292002bc7`). Il test era rosso lì prima ancora di arrivare sulla base.
- **L'app è corretta.** La regola è protetta da `focusPoolFromClassChoice.test.ts`: c'è il caso Stregone con `bloodline_draconic`, insieme agli altri sei casi della scelta.

## Il test non è addomesticato
- **Le asserzioni sono le stesse:** base 1, con Segreti Mortali (Deathly Secrets) 2. Cambia solo la scheda di prova, che ora ha la stirpe (`specialization: 'bloodline_draconic'`, id reale di `classSpecializations.ts:501`, passato da `qaFixtureBuilder.ts:320` come `classSpecializationId`).
- **Resta provato ciò che il test voleva provare:** il talento aggiunge un punto a una Riserva di classe esistente. Il commento spiega perché senza stirpe la Riserva non c'è.
- **Il caso al 12° nello stesso `it`** (Riserva 3 senza stirpe: Deathly Secrets, Greater Deathly Secrets e Master of the Dead, un punto ciascuno) resta valido con la regola nuova. Non serviva toccarlo.

## Nota, non rilievo
- Si potrebbe aggiungere l'asserzione «stregone senza stirpe con Segreti Mortali → Riserva 1»: il talento crea la Riserva da solo. È già coperta dalla regola generale e dal caso al 12°. Facoltativo.

## Comandi eseguiti
- `gh pr view 658` (file, base, punta, descrizione) e `git diff origin/lavoro/migliorie-6...03e401dec`.
- `git show 03e401dec` del test (righe 225-275 e helper `sorcerer`).
- `git merge-base --is-ancestor`:
  - `292002bc7` rispetto ai genitori `52dbf14ec` / `31e1e2275` di `e9411aed5` e a `d0340ab30`;
  - `16ea9937b` rispetto ai due genitori.
- `git log -S` per trovare l'origine dell'asserzione.
- `git show 292002bc7` (`focusCalculator.ts`); `git grep bloodline_draconic`; il caso Stregone in `focusPoolFromClassChoice.test.ts`.
- Grep del Player Core .txt per la regola della Riserva.

## Da ricontrollare nel browser
- Niente di nuovo: la modifica tocca solo un test.

# Revisione delta PR #633: la B1 della revisione-633b

Branch `origin/claude/seconda-classe-privilegi`. Delta `1001e88e6` → `9ab983501`, cioè i test nuovi più il merge della #628 e i report. Il codice sotto `src/` non cambia: solo test.

**Esito: 0 alte, 0 medie, 0 basse.** B1 chiusa.

## Cosa copre

### `projectionMark.test.ts`, caso nuovo
- **Personaggio:** Chierico claustrale, con Domain Initiate concesso e un dominio scelto nelle `choices`, più Mago come seconda classe, livello 20, con Spell Mastery.
- **Modifica:** passa da `throughModal`. La modifica è quella vera della finestra: `setSpellMasteryChoice`, dopo aver messo Fireball nel libro.
- **Atteso:**
  - la scelta di Spell Mastery arriva;
  - le classi non si scambiano;
  - la voce Domain Initiate è **identica**, `choices` compreso (`toEqual([initiate])`).

### `ClassModalHost.wizardSecondClass.dom.test.tsx` (nuovo)
- **WizardModal vera.** Lo stesso personaggio passa dalla finestra vera del Mago, senza segnaposti: la finestra si carica da `lazyComponents`, e il test aspetta che compaia la linguetta «Grimorio».
- **Percorso dell'utente:**
  1. bottone «Mago», cioè la seconda classe nell'host;
  2. linguetta «Grimorio»;
  3. casella `select.mastery-select`, dove si sceglie Fireball.

  La modifica passa da `handleMasteryPick`, che chiama `recalculateCharacter` sulla vista e poi `onCharacterUpdate` dell'host. L'host riscrive la modifica sul personaggio e il risultato si ricalcola come fa la pagina.
- **Atteso:** lo stesso del caso sopra. Nel test DOM il dominio resta perché il ricalcolo dentro la finestra non fa niente.
- **Lingua.** La lingua è `it`, quindi le etichette («Mago», «Grimorio») verificano anche che la finestra sia in italiano.

## Prova rossa

Il delegato dichiara che, senza il passaggio invariato in `recalculateCharacter`, entrambi i test falliscono e il dominio sparisce. È coerente con la causa della A1: senza marcatore, il ricalcolo della vista con la classe Mago fa sparire il Domain Initiate (`ensureCloisteredDomainInitiate`).

## Osservazioni

- **Il dominio usato.** È `Object.keys(DOMAINS)[0]`. Va bene per lo scopo: qualunque dominio vale.
- **Tempo massimo.** Il test DOM ha un `beforeAll` di 300 s, perché carica i dati del gioco. È la stessa impostazione degli altri test DOM della scheda.

## Comandi

Solo lettura: `git log`, `git diff`.

# Revisione delta PR #642b: «Ripeti ultima preparazione» del Rianimatore e rilevatore dei talenti (riserva W)

Delta fino a `0ecafdf12`. Commit di codice:

- `e2517321b`: B1 della revisione-642, `swappedFrom`;
- `4ee20e3ac`: rilevatore dei talenti con `getEffectiveFeats`.

I merge (`b857b8b0d` della #636 e `2532e935c` di `lavoro/migliorie-6`) portano il delta della #636, rivisto in revisione-636b. `0ecafdf12` è solo documentazione.

**Esito: 0 alte, 0 medie, 0 basse. B1 della revisione-642 chiusa.**

## B1: `swappedFrom` (`e2517321b`)

- **`PreparedSlot.swappedFrom`** (in `types/character.ts`) è l'incantesimo preparato prima della sostituzione.
- **`substitutePreparedSpell`** (in `preparedSlots.ts`):
  - rifiuta uno slot vuoto o speso;
  - salva prima la preparazione (`snapshotPreparationOnFirstUse`);
  - scrive `{ spellId: undead, swappedFrom: slot.swappedFrom ?? slot.spellId }`. Con `??`, una seconda sostituzione dello stesso slot ricorderebbe comunque l'originale; nella pratica non succede, perché `getReanimatorSwapSlots` esclude gli slot che sono già Evoca Non Morto.
- **`copyVisibleSlots`**, cioè lo snapshot di «Ripeti ultima preparazione», salva `swappedFrom` al posto di `spellId`. Quindi, **comunque cadano i lanci**, la preparazione salvata resta quella scelta dal giocatore. Era il caso sbagliato della B1, ora coperto dal test che prima fissava il «limite noto».
- **`castPreparedSlot`** fa lo spread dello slot e quindi conserva `swappedFrom`. Lo slot speso ricorda ancora l'originale.
- **`resetPreparedSlots`** (riposo, anche per la seconda classe tramite `restoreSecondarySpellSlots`) rimette l'incantesimo originale e toglie il segno, sia sugli slot spesi sia su quelli non spesi. È corretto: la sostituzione vale «fino alla prossima preparazione». Uno slot miracoloso segue il suo ramo di prima.
- **`prepareSpellInSlot`** (preparazione a mano) riscrive lo slot intero (`{ spellId }`) e quindi butta `swappedFrom`. È giusto: una scelta nuova del giocatore diventa la preparazione.
- **`migrateCharacter`:**
  - accetta `swappedFrom` solo se è una stringa, su `preparedSlots`;
  - lo toglie da `lastPreparedSlots`, che non deve averlo.

  Nessun dato ricavato in più nel salvataggio: `swappedFrom` è stato vero dello slot, non un dato calcolato.
- **Testo di aiuto in IT/EN:** «fino alla prossima preparazione giornaliera» / «until your next daily preparations». Non dice più il vecchio limite.

## Rilevatore dei talenti (`4ee20e3ac`)

`hasReanimatorFeat` passa da `getActiveFeats` + filtro di livello a `getEffectiveFeats`. Quest'ultimo fa lo stesso filtro di livello, toglie le copie ridondanti e rispetta Archetipo Gratuito e Classe Doppia spenti. È il lettore che la guardia sui lettori di livello richiede, e il comportamento resta lo stesso per ogni caso reale.

## Da ricontrollare nel browser

1. **REA2** (Mago L5), rango 3:
   - sostituire «1. Sbarramento di Forza» con Evoca Non Morto e lanciare l'altro slot;
   - riposare;
   - lo slot 1 torna Sbarramento di Forza, e «Ripeti ultima preparazione» non rimette Evoca Non Morto.
2. **REA2:** dopo la sostituzione, preparare a mano un altro incantesimo nello stesso slot. Riposando resta quello scelto a mano, non torna Sbarramento.

## Comandi eseguiti

- `git log` del delta e `git show e2517321b 4ee20e3ac`.
- Lettura di `castPreparedSlot` e `getEffectiveFeats` sul branch.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC). Il report del delegato dà verdi guardie e `check:delegato`.

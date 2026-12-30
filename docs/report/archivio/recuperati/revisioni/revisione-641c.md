# Revisione delta PR #641c: scelta del «Beneficio» di Sacred Spells con la Classe Doppia (riserva V)

Delta rivisto: `dff9bf392..a6061ce95`, cioè i commit `a6ebb33e7` e `a6061ce95`. Comprende 9 file, di cui 3 stringhe nuove per lingua.

**Esito: 0 alte, 0 medie, 1 bassa.**

## Regola

Book of the Dead, Sacred Spells, righe 1415-1449 del txt: «Choose one of these two benefits.» Seguono due casi:

- se sei un incantatore preparato, sostituisci uno slot in 10 minuti;
- se sei uno spontaneo con il privilegio degli incantesimi distintivi, due incantesimi sacri entrano nel repertorio.

Con la Classe Doppia preparata + spontanea il personaggio rientra in entrambi i casi. Il testo impone di sceglierne uno, quindi la scelta del giocatore è la lettura corretta. Con una classe sola il tipo di incantatore decide da sé, come prima.

## Codice controllato

- **`needsSacredBenefitChoice`** è simmetrico: legge `classId` e `secondaryClassId`, che nella proiezione sono scambiati. Copre:
  - classe preparata + classe spontanea;
  - classe non incantatrice con dedica preparata + classe spontanea.

  Con due classi spontanee, due preparate o la variante spenta non chiede niente. La scelta salvata resta nella `choiceMap` e non conta, come verifica il test con `dualClass: false`.
- **Finché non si sceglie** non vale nessuno dei due benefici. La lista allargata dei 7 vale sempre (`getSacredListSpellIds` non cambia). Il planner mostra la riga «Beneficio» da compilare, quindi non c'è uno stato muto.
- **Primo beneficio:** `getSacredPreparableIds` sostituisce `getSacredListSpellIds` solo in `getPreparableSpellIds`. Nessun altro lettore della lista è cambiato.
- **Secondo beneficio:** `benefitAllowed(..., 'signature')` è dentro `hasSacredSignatureBenefit`. Così tutti i lettori seguono la scelta: picks, firme, limite dei conosciuti, planner e `firstClassTakesBenefit`.
- **Planner:** la riga del beneficio viene prima delle due scelte. Con «Spontaneo» le righe sono 3, con «Preparato» o senza scelta 1. I test coprono Mago + Bardo, Guerriero con Dedizione del Mago + Bardo e l'ordine inverso Bardo + Mago.
- **Fixture SS3:** ha `sacredBenefit: 'signature'`, quindi il suo comportamento resta quello rivisto in #641b.
- **IT/EN:** «Beneficio», «Preparato: sostituzione in 10 minuti», «Spontaneo: due incantesimi distintivi». «Incantesimo distintivo» è il termine già usato per signature spell, quindi non ci sono termini nuovi.

## Rilievi

### B1 (bassa): con due dediche, la parte preparata può non essere vista

**Dove:** `src/utils/sacredSpells.ts`, in `needsSacredBenefitChoice`.

**Il problema.** La funzione usa `getDedicationSpellcasting(character)`, che restituisce solo la **prima** dedica incantatrice della lista. L'ordine è quello delle chiavi di `DEDICATION_SPELLCASTING`, non quello dei talenti.

**Quando succede.** Un personaggio con una classe non incantatrice, una classe spontanea con la Classe Doppia e due dediche incantatrici. Esempio: Guerriero + Stregone, con Dedizione del Bardo (spontanea) e Dedizione del Mago (preparata). Se la prima dedica in elenco è quella spontanea, la scelta non compare e valgono entrambi i benefici. Il caso è raro.

**Correzione proposta.** Usare `getDedicationSpellcastingList(character).some(d => d.type === 'prepared')` al posto di `getDedicationSpellcasting(character)?.type === 'prepared'`, e aggiungere un caso al test «parte preparata data da una dedica» con due dediche.

## Note (non rilievi)

- `featurePlanChoices.ts:441`: `const sacredCaster =feat.id` ha perso lo spazio dopo `=`. È solo forma e il lint non lo segnala; conviene sistemarlo con il fix di B1.

## Da ricontrollare nel browser

1. **SS3** (Mago + Stregone), Piano dei livelli, talento «Incantesimi Sacri»:
   - c'è la riga «Beneficio» con «Preparato: sostituzione in 10 minuti» e «Spontaneo: due incantesimi distintivi», e «Spontaneo» è già scelto;
   - ci sono anche «Scelta 1» e «Scelta 2».
2. **SS3**, scegliere «Preparato»:
   - «Scelta 1» e «Scelta 2» spariscono;
   - nella linguetta «Stregone» i sacri non hanno più stella e lucchetto;
   - nel Mago, aggiungendo un incantesimo a uno slot vuoto di rango 1, compaiono «Infondere Vitalità» e «Pietra Magica».
3. **SS1** (Bardo con una sola classe): nessuna riga «Beneficio».

## Comandi eseguiti

- `git log` e `git diff dff9bf392 a6061ce95`.
- Lettura di `dedicationSpellcasting.ts`.
- grep e lettura parziale di `PF 2e - Book of the Dead.txt`.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC).

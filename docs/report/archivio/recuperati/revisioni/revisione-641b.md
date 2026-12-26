# Revisione delta PR #641b: Sacred Spells con la Classe Doppia (riserva V)

Head `dff9bf392`. Ho rivisto:

- il commit `3533de8c2`;
- la parte di `featurePlanChoices.ts` del merge `fe2552d6a`;
- `dff9bf392`, che contiene solo documentazione: checklist ed esito delle guardie nel report del delegato.

**Esito: 0 alte, 0 medie, 0 basse.**

## Merge `fe2552d6a`, `featurePlanChoices.ts`

Ho confrontato il risultato del merge con i due genitori.

- **Contro la base `lavoro/migliorie-6`** (`fe2552d6a^2`) l'unica differenza è il blocco di Sacred Spells, più l'import di `sacredSpells`. Le parti della seconda classe arrivate dalla base sono identiche: specializzazione della seconda classe, `addSorcererExemplar` / `addWizardElement`, subconscio dello Psichico. Nessuna risoluzione dei conflitti ha perso codice.
- **Il blocco nuovo** sceglie a chi vanno i due incantesimi: alla prima classe se `hasSacredSignatureBenefit(character)`, altrimenti alla proiezione della seconda (`secondaryClassView`). Opzioni, scelte già prese e ranghi si leggono dallo stesso `sacredCaster`, quindi il planner e il repertorio non possono divergere.

## Commit `3533de8c2`, `sacredSpells.ts`

`firstClassTakesBenefit` riconosce la proiezione della seconda classe. In `secondaryClassView`:

- `secondarySpellcasting` resta quello salvato, con `builtForClassId` uguale alla seconda classe;
- `classId` diventa la seconda classe;
- `secondaryClassId` diventa la prima.

Quindi `builtForClassId === classId` vale solo nella proiezione. Sul personaggio vero è falso, perché la prima classe è diversa dalla seconda. La configurazione della prima classe decide se il beneficio resta lì. Casi verificati:

| Prima classe | Seconda | Repertorio con i due scelti |
|---|---|---|
| spontanea (Bardo) | spontanea (Stregone) | solo la prima (test nuovo; il limite dei conosciuti della seconda non cambia) |
| preparata (Mago) | spontanea (Stregone) | la seconda (fixture SS3) |
| non incantatrice con dedica spontanea | spontanea | la seconda (`getSpellcasterConfig` della prima è `undefined`) |
| spontanea | preparata | la prima (la proiezione non è spontanea) |

- **Blocco salvato senza `builtForClassId`** (schede vecchie): `secondaryClassSpellcasting.ts:49-53` lo adotta e imposta il campo al ricalcolo, quindi al primo caricamento il controllo funziona.
- **Lista dei sette incantesimi:** resta su entrambe le classi (`getSacredListSpellIds` non guarda la classe). È corretto: il primo beneficio vale per tutte le liste.
- **Regola:** il manuale dice solo «two of these spells are added to your repertoire», senza dire quale (Book of the Dead, righe 1415-1449 del txt, già viste in #641). La scelta del delegato rispetta la lettera: due incantesimi a un repertorio, non quattro. Dare la precedenza alla prima classe è un'approssimazione ragionevole, dichiarata nel report. Non è un rilievo.

## Fixture e test

- **SS3** (`qaFixturesSacred.ts`): il controllo verifica che il personaggio vero non abbia scelte e che la proiezione abbia le due di `PICKS`.
- **Test DOM:** sulla linguetta della seconda classe le due righe hanno `locked-spell`.
- **`sacredSpells.test.ts`:** caso nuovo con due classi spontanee. Verifica i picks vuoti nella proiezione, il limite dei conosciuti invariato e la lista da 7 incantesimi.
- **Report e README delle fixture:** aggiornati. La frase «approssimazione generosa» è sostituita dal comportamento nuovo.

## Da ricontrollare nel browser

1. **SS3**, Incantesimi, linguetta «Stregone», rango 1: «Infondere Vitalità» e «Pietra Magica» con lucchetto e stella. Nella linguetta del Mago non sono di firma.
2. **SS3**, Piano dei livelli, talento «Incantesimi Sacri»: ci sono «Scelta 1» e «Scelta 2». Cambiando una scelta, la linguetta dello Stregone si aggiorna.
3. **SS1** (Bardo, una sola classe): nessun cambiamento rispetto alla #641.

## Comandi eseguiti

- `git show` / `git diff` su `3533de8c2`, `dff9bf392` e `fe2552d6a` (contro i due genitori).
- `git grep` di `builtForClassId`.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC).

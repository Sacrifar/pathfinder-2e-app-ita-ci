# Revisione #625: seconda classe, interfaccia degli incantesimi

Diff `3a4a52cbf` (head della #623) → `7ea1f4c4d`. Solo lettura, nessun test lanciato.

## Esito

**0 alte, 0 medie, 0 basse.**

## Cosa ho controllato

### Regola Dual Class (GMG pp. 192-193)

- **Incantesimi separati:** la sotto-linguetta della seconda classe disegna lo stesso `SpellsPanel` sulla proiezione (`classOnly`). I suoi cambiamenti tornano attraverso `applySecondaryClassViewUpdate`, che ridivide le chiavi:
  - le chiavi di classe vanno in `secondarySpellcasting`;
  - le chiavi condivise vanno in `spellcasting`.
- **Una sola Riserva:** il pannello interno non ha le linguette Focalizzazione, Rituali e Innati, né la barra generica del plasmaggio. La Riserva e gli incantesimi di focalizzazione si vedono una volta sola, nel pannello esterno. Il tetto di 3 resta quello di `focusCalculator`, dalla #623.
- I talenti del Bardo (Polimatia Esoterica, Conoscenza Profonda) compaiono solo nel pannello del Bardo, che sia la prima classe o la seconda (`isBardFeatPanel`). Niente doppioni.

### `applySecondaryClassViewUpdate` (`secondaryClassView.ts`)

- Restituisce `...updatedView`. L'ho controllato perché la proiezione cambia altri campi oltre al blocco degli incantesimi:
  - `secondaryClassView` cambia solo `classId`, `secondaryClassId`, le due specializzazioni e `spellcasting`;
  - la funzione ripristina tutti questi campi, quindi non resta nessun campo scambiato.
- Il pannello non chiama mai `recalculateCharacter` sulla proiezione (grep su `SpellsPanel.tsx` e `spells/`). Se lo facesse, le statistiche derivate della seconda classe (PF, CD di classe, competenze) tornerebbero dentro il personaggio con `...updatedView`. Oggi il ricalcolo lo fa la pagina, sul personaggio vero.
  - È un'avvertenza per il futuro, non un difetto: conviene un commento sulla funzione («mai ricalcolare la proiezione prima di passarla qui»).
- I campi in cima al personaggio che il pannello scrive (libro del Mago, barra del Mago, Bloodrager) tornano al personaggio, ed è giusto: la prima classe è sempre un'altra classe.

### Persistenza (builder)

- Se la seconda classe sparisce (Doppia Classe spenta, seconda classe non incantatrice), la linguetta scelta torna a quella predefinita senza cambiare lo stato salvato. Il blocco salvato resta, come nella #623.
- I ranghi aperti o chiusi della seconda classe si salvano sotto `${id}#second-class`, separati da quelli della prima: corretto, perché il rango 1 di una classe non è il rango 1 dell'altra.

### Stringhe e CSS

- Nessuna chiave nuova: il nome della linguetta è il nome localizzato della classe (`getName(cls)`).
- Nessuna classe CSS nuova: la linguetta usa `subtab-btn`. Il pannello interno è un secondo `.spells-panel.pathbuilder-style` dentro il primo (`desktop.css:4502`, `height: 100%`, flex in colonna). Sotto la barra delle linguette potrebbe uscire dal contenitore o creare un secondo scorrimento: va guardato nel browser (riga sotto).

## Da ricontrollare nel browser

1. DC2 (Guerriero + Mago), 1440 e 375, IT ed EN. Linguetta Incantesimi:
   - si apre direttamente sulla sotto-linguetta «Mago» (la prima classe non lancia incantesimi);
   - la lista si scorre fino all'ultimo rango;
   - non compare un secondo scorrimento annidato;
   - in fondo non resta spazio tagliato dall'altezza al 100%.
2. DC1 (Mago + Chierico):
   - preparare un incantesimo nella linguetta «Chierico», poi aprire la linguetta «Mago»: la preparazione del Mago non è cambiata;
   - spendere uno slot del Chierico, poi Riposo: tornano gli slot di tutte e due.
3. DC1: la Riserva di Focalizzazione compare solo nella linguetta «Incantesimi di focalizzazione», non dentro «Chierico».

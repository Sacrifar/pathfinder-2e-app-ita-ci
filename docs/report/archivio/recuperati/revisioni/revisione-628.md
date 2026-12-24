# Revisione #628: seconda classe, specializzazione

Diff `7ea1f4c4d` (head della #625) → `38bb3a7ec`. Solo lettura, nessun test lanciato.

## Esito

**0 alte, 1 media, 0 basse.**

## M1 (media): lo Psichico come seconda classe non può scegliere la mente subconscia

- La specializzazione dello Psichico in `getSpecializationsForClass` è la **mente cosciente** (`classSpecializations.ts:1125`): la riga nuova del piano offre quella.
- La **mente subconscia**, che decide la caratteristica chiave (Intelligenza o Carisma), è un campo in cima al personaggio (`psychicSubconsciousMind`) e si sceglie da altre due parti:
  - la carta del piano (`levelSections.ts:619`), mostrata solo se `character.classId` è lo Psichico;
  - la finestra dello Psichico (`PsychicModal.tsx:215`).
- Con lo Psichico come seconda classe nessuna delle due strade si apre. Il blocco resta sul valore predefinito `int` (`spellSlotProgression.ts:373`), quindi CD e attacco di uno Psichico con una mente di Carisma (Emotional Acceptance, Wandering Reverie…) sono sbagliati e non correggibili dall'interfaccia.
- Il fix M1 della #623 (`getPsychicClassKeyAbility` sulla proiezione) è giusto, ma oggi lo raggiunge solo il test, che imposta la mente a mano.
- La tabella del report («cosa ha oggi la seconda classe») non nomina la mente subconscia, neanche tra le cose rimandate alla PR 4.
- **Fix proposto:** come per l'esemplare dello Stregone e l'elemento del Mago, una riga figlia sotto `secondaryClassSpecialization` quando la seconda classe è lo Psichico, che scriva `psychicSubconsciousMind` con le opzioni di `PSYCHIC_SUBCONSCIOUS_MINDS`.
  - Il campo è unico e la prima classe è sempre un'altra, quindi non ci sono collisioni.
  - Va lasciato fuori il suggerimento del potenziamento di classe (`withPsychicMindBoost`): vale solo per lo Psichico prima classe, e già lo esclude.
  - Va pulito in `applySecondaryClassSelection` quando la seconda classe cambia da Psichico ad altro: aggiungere `Psychic: ['psychicSubconsciousMind', 'psychicConsciousMind']` (o i campi giusti) a `CLASS_OWNED_FIELDS`. Così vale anche per la prima classe, che oggi non li pulisce.
  - Test: Guerriero + Psichico con mente di Carisma dal piano → linguetta «Psichico» su Carisma.

## Cosa ho controllato, senza rilievi

### Setter e pulizia

- `applySecondaryClassSpecializationSelection` scrive solo `secondaryClassSpecializationId` e azzera, come per la prima classe:
  - l'esemplare quando cambia la stirpe;
  - scuola ed elemento quando cambia la scuola.

  Non tocca la prima classe: esce subito se la seconda classe coincide con la prima.
- `applySecondaryClassSelection`: cambiando seconda classe azzera la specializzazione e i campi dello Stregone e del Mago della classe vecchia, tranne quando la classe vecchia coincide con la prima. Riscegliendo la stessa classe non cambia nulla.
- `CLASS_OWNED_FIELDS` ha la stessa lista di prima per la prima classe: refactor senza cambi di comportamento.

### Regola e persistenza (builder)

- GMG pp. 192-193: la seconda classe ha i privilegi di livello 1, quindi anche la sua specializzazione. La scelta resta salvata se la Doppia Classe viene spenta e torna quando la si riaccende (test). Il livello non la tocca.
- La pulizia scatta solo quando cambia la classe, non quando cambia il livello: l'invariante del builder è rispettata.
- Righe con lo stesso id `secondaryClassSpecialization` per più tipi: le classi con più tipi (Animista, Necromante, Cineticista) sono escluse. Per le altre il report e il test confermano un solo tipo.
- Esemplare ed elemento leggono stirpe e scuola dalla proiezione (`owner`) e scrivono i campi in cima al personaggio. Nessuna collisione, perché la prima classe è sempre un'altra.

### Stringhe e CSS

- Nessuna chiave nuova: si riusano `featChoice.arcaneSchool`, `builder.choice`, `builder.exemplar`, `wizard.element` e i nomi localizzati dei tipi. Nessun CSS toccato.

### Limiti dichiarati (accettabili, già nella tabella della PR 4)

- Talenti concessi dalla specializzazione della seconda classe non scritti. La PR 4 deve ricavarli dall'id salvato.
- Righe senza effetti per le classi non incantatrici, e scelte in cima al personaggio (tesi, maleficio, Voce della Natura…) ancora assenti.

## Da ricontrollare nel browser

Le sette righe del report del delegato. In più, dopo il fix:
- Guerriero + Psichico (DC2 con la seconda classe cambiata in Psichico), 1440 e 375, IT ed EN. Nel piano, sotto «Seconda classe: Psichico», scegliere la mente cosciente e poi una mente subconscia di Carisma (Emotional Acceptance, con il nome italiano della lista). Atteso: la linguetta «Psichico» passa a Carisma, con CD e attacco ricalcolati.

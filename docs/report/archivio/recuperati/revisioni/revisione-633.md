# Revisione PR #633: seconda classe PR 4 (privilegi, talenti, stampa, finestre)

Branch `claude/seconda-classe-privilegi`, head `f5ef9b631`, sopra la #628 (`38bb3a7ec`). Ho letto il codice e i manuali; nessun test lanciato.

## Esito

**1 alta, 0 medie, 0 basse.** In più: **la M1 della #628 è ancora aperta** (sezione in fondo).

## A1 (alta): le finestre di classe che si ricalcolano da sole sulla vista rovinano i talenti del personaggio

- `ClassModalHost` passa alla finestra della seconda classe la vista (`secondaryClassModalView`), poi riporta il risultato con `applySecondaryClassModalUpdate`, che prende **tutto** dalla vista restituita (`...updatedView`), `feats` compresi.
- Molte finestre chiamano `recalculateCharacter` **dentro di sé**, prima di `onCharacterUpdate`: Mago, Oracolo, Campione, Ladro, Alchimista, Guerriero, Guardiano, Pistolero, Inventore, Evocatore, Spadaccino, Taumaturgo (per esempio `WizardModal.tsx:174/181`, `OracleModal.tsx:119/123/150`). Il ricalcolo gira quindi sulla **vista**, dove la seconda classe è la classe, e i produttori di talenti concessi lavorano sulla classe sbagliata.
- **Caso concreto:** Chierico di clausura (prima classe) con Domain Initiate e dominio «fire» scelto, + Mago come seconda classe. Nella finestra del Mago si sceglie una Spell Mastery.
  1. `recalculateCharacter(vista)`: classe Mago, quindi `ensureCloisteredDomainInitiate(…, isCleric = false)` toglie la voce `doctrine:cloistered…` (`clericDomainSystem.ts:826-827`) **con la scelta del dominio**.
  2. `applySecondaryClassModalUpdate` riporta quei `feats` al personaggio.
  3. Il ricalcolo del personaggio vero rimette Domain Initiate, ma **senza dominio**: la scelta è persa in silenzio.

  Lo stesso giro scambia anche le concessioni di specializzazione (`specialization:` della seconda classe scritte senza prefisso, quelle della prima tolte) e le voci `second-class:`.
- Viola l'invariante del builder (scelte cancellate senza che l'utente le tocchi). Il test DOM della PR usa finestre segnaposto che non ricalcolano, quindi non può vederlo.
- **Fix proposto** (uno dei due):
  - **(consigliato)** Rendere innocuo il ricalcolo di una proiezione. `secondaryClassModalView` (e `secondaryClassView`) marcano la vista con un campo non enumerabile o un `Symbol`, e `recalculateCharacter` restituisce l'ingresso invariato se lo trova. Il ricalcolo vero lo fa già `ClassModalHost` sul personaggio, dopo `applySecondaryClassModalUpdate`. Protegge anche il pannello della #625 se un giorno ricalcolerà.
  - Oppure `applySecondaryClassModalUpdate` non prende `feats` dalla vista: tiene quelli del personaggio e riporta solo le voci che la finestra ha cambiato (choices di voci esistenti, voci nuove non concesse). È più fragile.
  - **Test** con le finestre vere, non i segnaposto:
    - Chierico (dominio scelto) + Mago: Spell Mastery dalla finestra del Mago, poi controllare che `feats` di Domain Initiate abbia ancora il dominio e che il resto dei talenti sia identico;
    - Bardo + Ladro: cambio del racket dalla finestra del Ladro, poi controllare che le concessioni della musa siano intatte.

## Cose controllate senza rilievi

### Riserva di Focalizzazione (prima classe)

- Regola (Player Core p. 298 e righe 14119-14125 per la Strega): la Riserva nasce con il primo incantesimo di focalizzazione. `classHasOwnFocusSpell` usa gli stessi produttori che aggiungono l'incantesimo, quindi non ci sono due fonti che possono divergere.
- **Chierico senza dominio:** 0. Corretto: il sacerdote guerriero non ha Domain Initiate e il Chierico di clausura senza dominio scelto non ha ancora un incantesimo di dominio. I domini da talento (`getDomainSpells`) danno la Riserva.
- **Strega con l'hex prima del patrono:** corretto. Hex Spells è un privilegio di classe («You learn your choice of the patron's puppet hex or phase familiar hex», «you start with a focus pool of 1»). `getWitchSpells` ora restituisce l'hex anche senza patrono; tutti i chiamanti (`classSpellExtras` sotto `className === 'Witch'`, `witchHexes` con `isWitchClass`, `focusCalculator` nel caso Witch) sono già limitati alla Strega, quindi nessun'altra classe riceve Patron's Puppet.
- **Animista:** Riserva solo con l'apparizione principale (il suo incantesimo del vaso); i punti al 7 e al 15 solo se la Riserva esiste. Corretto.
- **Regressioni su chi ha davvero gli incantesimi:**
  - Bardo, Campione, Psichico ed Evocatore restano a `true`;
  - il Mago è invariato;
  - Druido (incantesimo d'ordine), Stregone e Oracolo (stirpe e mistero) e Magus (confluenza) contano l'incantesimo vero;
  - le fonti d'archetipo e di talento non sono toccate.
  - Le 18 fixture passate a 0 avevano tutte `focusSpells: []`.
- **Sulla decisione richiesta dal delegato:** per Q13 e Q15 consiglio di aggiungere la scelta mancante alle specifiche, così le fixture tornano a provare una Riserva vera. Non è bloccante.

### Talenti concessi dalla seconda classe

- Prefisso `second-class:`, scrittura idempotente (le voci restano al loro posto), copertura dei talenti già presenti, rimozione quando cambia la classe o la specializzazione: corretti.
- Con la variante spenta le voci restano inattive (`isInactiveSecondClassGrant` dentro `isInactiveArchetypeFeat`). `getInactiveArchetypeFeats` non esce più subito con l'Archetipo Gratuito acceso: è giusto, perché `isInactiveArchetypeFeat` restituisce già `false` per gli slot d'archetipo con la variante accesa.
- `isSpecializationGrantTag` sostituisce i sei `startsWith('specialization:')`. Le concessioni della seconda classe non occupano slot.

### Stampa

- La voce `secondary-class` è costruita sulla proiezione e il nome della classe compare solo con due voci di classe. Senza variante la stampa è invariata.

### IT/EN

- Una chiave nuova (`feats.inactiveDualClass`) in tutte e due le lingue. «Classe Doppia» è il nome che l'interfaccia usa già per la variante.

## M1 della #628: ancora aperta

- In questa catena la carta della mente subconscia (`levelSections.ts:621`) si mostra ancora solo quando lo Psichico è la prima classe, e `featurePlanChoices.ts` non ha una riga per la mente subconscia della seconda classe.
- Uno Psichico di Carisma come seconda classe resta su Intelligenza. Vedi `revisione-628.md`, M1.
- Con la #633 lo si potrebbe sistemare anche dalla finestra dello Psichico sulla vista (`PsychicModal.tsx:215`), ma solo dopo il fix di A1, e resterebbe comunque senza la riga nel piano.

## Da ricontrollare nel browser

Le righe del report del delegato. In più, dopo il fix di A1:
- Chierico di clausura con dominio + Mago (Classe Doppia), IT, 1440 e 375. Aprire «Mago» dalle meccaniche di classe e scegliere una Spell Mastery. Atteso: nel piano il dominio di Domain Initiate resta quello scelto, e l'incantesimo di dominio resta nella Riserva.

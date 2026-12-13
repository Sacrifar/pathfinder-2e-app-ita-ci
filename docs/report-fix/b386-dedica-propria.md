# B386: dedica multiclasse della propria classe

**Esito**: corretto. Una dedica multiclasse (tratti `multiclass` + `dedication`) della classe del personaggio non è più disponibile.

**Regola** (Player Core 2, «Multiclass Dedications», ~r. 10663): «You can't select a multiclass archetype's dedication feat if you are already a member of that class.»

## Cosa è cambiato
- [featAvailability.ts](../../src/utils/featAvailability.ts): nuovo `isOwnClassDedication(character, feat)` (classe del PG da `getClassById(classId)`, confrontata col nome della dedica «<Classe> Dedication»). `isFeatAvailableForCharacter` restituisce `{ available: false, reason: 'own-class' }` (dopo il controllo «taken»: un talento già preso resta «taken», invariante builder rispettata, nessun talento rimosso). Costante `OWN_CLASS_DEDICATION_PREREQ`.
- [prereqValidator.ts](../../src/utils/prereqValidator.ts): `checkPrerequisites` aggiunge lo stesso motivo come prerequisito mancante BLOCCANTE (le altre dediche di classe restano non bloccanti, D3). `LoadedFeatLike` ha ora `name?`.
- [spellText.ts](../../src/utils/spellText.ts): voce in `FIXED_PREREQUISITES_IT` («non appartieni già a questa classe»): è il canale con cui i prerequisiti mancanti vengono localizzati (tooltip riga e dettaglio del selettore).
- Test: [featAvailability.test.ts](../../src/utils/featAvailability.test.ts) (Guerriero: Fighter Dedication no, Wizard Dedication sì; Mago all'inverso; prerequisito + traduzione; talento già preso resta «taken»); `it.fails` in [dedications.test.ts](../../src/utils/__reference__/dedications.test.ts) diventato `it`.
- [BUG-REGISTRO.md](../BUG-REGISTRO.md): B386 corretto.

## Deviazione dal brief
Niente stringa nuova in `en.ts`/`it.ts`: gli util non leggono i dizionari UI e il selettore nasconde già i talenti non disponibili (come per `missing-dedication`), quindi una chiave sarebbe rimasta inutilizzata. Il motivo localizzato vive nel canale dei prerequisiti (`spellText.ts`, file non in elenco: modifica di una riga).

## Da ricontrollare nel browser
- Guerriero L2, slot talento di classe/archetipo: «Dedica Guerriero» non compare tra le dediche; «Dedica Mago» sì. Mago: l'inverso.
- Con «mostra non disponibili»/talenti già visibili altrove (se esistono) il tooltip dovrebbe dire «Prerequisiti mancanti: non appartieni già a questa classe».

## Non verificato
Dedica con classe diversa da `classId` (variante Dual Class: la seconda classe non è modellata, quindi non è coperta).

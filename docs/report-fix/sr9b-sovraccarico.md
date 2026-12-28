# SR9b: il sovraccarico di Claim Cardinal Domains finisce col riposo

**Esito**: fatto. Il riposo lungo azzera il flag `godlingOvercharge` e i domini attivi tornano a uno solo.

## Cosa cambia
- `src/utils/archetypeDomainFeats.ts`: nuova `resetGodlingOverchargeOnRest(character)`. Toglie `godlingOvercharge` dal `choiceMap` di ogni copia di Claim Cardinal Domains; il dominio del giorno (`activeGodlingDomain`) resta. Senza flag salvato restituisce lo stesso oggetto. Non muta l'originale.
- `src/components/desktop/RestModal.tsx` (punto di riposo, unico percorso del riposo lungo): `handleLongRest` la applica al personaggio PRIMA di `recalculateCharacter`, così anche gli incantesimi di dominio seguono.
- Test: `src/utils/archetypeDomainFeats.test.ts`, nuovo caso "the long rest clears the overcharge and the active domains go back to one" (PG con overcharge acceso: dopo il riposo il flag è assente, `isGodlingOvercharged` falso, restano solo gli incantesimi iniziali del dominio del giorno).

## Non modellato (come da brief)
La scadenza dopo 1 minuto: il flag resta spegnibile a mano dal pannello situazionale finché non si riposa.

## Verifiche
- `npx vitest run src/utils/archetypeDomainFeats.test.ts`: 15/15.
- `npx tsc -b`: pulito. `npx eslint` sui 3 file toccati: pulito.
- `check:delegato`: vedi sotto/messaggio.

## Non verificato
Il riposo dalla scheda nel browser (nessun QA; il percorso UI è una sola chiamata già coperta dal test della funzione pura).

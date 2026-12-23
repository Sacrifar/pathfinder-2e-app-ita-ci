# Report: Elfo Antico, scelta della Dedizione multiclasse (sf2-elfo-antico)

Branch `lavoro/sf2-elfo-antico` (da `lavoro/seguiti-finali-2`). Responsabile: sessione delegata da Coord-B.

## Causa trovata

Slot nel piano, apertura del picker e salvataggio della scelta funzionavano già. Si rompeva il pulsante «Seleziona» del picker del talento di retaggio (`HeritageFeatModal` → `FeatBrowser`):

- `FeatBrowser` calcola i prerequisiti con `checkPrerequisites(feat, personaggio)`, che al primo controllo mette «Requires level N» se `character.level < feat.level` (`prereqValidator.ts:215`).
- Le Dedizioni multiclasse sono di livello 2: per un Elfo Antico di livello 1 il prerequisito di livello risultava non soddisfatto e «Seleziona» era disattivato (`disabled={... !checkFeatPrereqs(selectedFeat).met}`), **senza alcun motivo mostrato** (il pannello elenca solo i prerequisiti non di livello). Tutte le 28 Dedizioni risultavano quindi non scegliibili a livello 1; a livello ≥2 funzionava.
- La regola dell'Elfo Antico (Player Core, testo del retaggio in `ancient-elf.json`): «You gain the multiclass dedication feat for that class, even though you don't meet its level prerequisite. You must still meet its other prerequisites». Quindi il livello va ignorato, gli altri prerequisiti restano.

Il filtro «classe diversa dalla tua» (`getHeritageFeatOptions`) e l'elenco erano corretti: 28 Dedizioni, Guerriero escluso.

## Fix

- `FeatBrowser.tsx`: nuova prop `ignoreFeatLevelPrerequisite`; con la prop il livello del talento non entra nel controllo dei prerequisiti (tutti gli altri restano).
- `HeritageFeatModal.tsx`: passa la prop. Versatile Human non cambia comportamento (offre solo talenti generali di livello 1: il livello era già soddisfatto).

## Prove

- `src/components/desktop/HeritageFeatModal.dom.test.tsx` (nuovo, happy-dom): Guerriero Elfo Antico L1 con Int 14: il picker elenca Dedizioni senza quella del Guerriero; la Dedizione del Comandante (livello 2) ha «Seleziona» attivo e `onApply` riceve `commander-dedication`; la Dedizione del Mago senza Intelligenza +2 resta bloccata. **Rosso senza il fix, verde con.**
- `src/utils/heritageFeatPick.test.ts` (+3 test): slot del retaggio presente; opzioni = Dedizioni multiclasse (anche di livello 2), mai quella della propria classe; la scelta finisce in `feats` con `source: 'heritage'`, `grantedBy` = id del retaggio, resiste a `recalculateCharacter` + `ensureOriginGrantedFeats` e registra l'archetipo; Versatile Human resta sui talenti generali di livello 1, nessuna Dedizione.
- Browser (dev server porta 5191, Guerriero Elfo Antico L1 con Int/Car 14): prima del fix «Seleziona» disabilitato per ogni Dedizione; dopo il fix attivo, la scelta compare nel piano («Talento di retaggio: Dedizione della Strega») e si apre lo slot figlio della scelta del patrono. Server fermato a fine prova.

## Non verificato / note

- Versatile Human non provato nel browser (solo test sul modello e la prop non lo tocca).
- Se un personaggio ha caratteristiche base non assegnate (tutte a 10, come a creazione appena iniziata), le Dedizioni mostrano «Manca: Forza +2…» e restano bloccate: è il prerequisito di caratteristica, voluto dalla regola.
- Candidato hook: dopo un Edit su `src/**/*.tsx` con un dev server Vite di worktree già avviato, la prova nel browser ha usato codice vecchio (lezione «Vite in un worktree può servire CSS/.ts vecchi» già in lista breve) → rimedio: prima della prova `curl localhost:<porta>/src/<file>.tsx | grep -c <nome nuovo>`, se 0 riavviare il server (Stop-Process sul node della porta).
- Lezione nuova: nessuna.

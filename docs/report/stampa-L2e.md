# Stampa L2e: campi biografia mancanti

## Esito
Fatto. `CharacterBiography` ha tre campi opzionali nuovi (`allies`, `enemies`, `organizations`), sanificati in `migrateCharacter` e modificabili nel pannello Biografia. Nessun CSS nuovo: i riquadri usano le classi esistenti (`bio-section`, `bio-textarea`).

## File toccati
- `src/types/character.ts`: solo `CharacterBiography` e il blocco biografia di `migrateCharacter` (stringhe conservate; qualunque altro valore dei tre campi si scarta; il resto della biografia non si tocca; l'oggetto originale non viene mutato).
- `src/components/desktop/BiographyPanel.tsx`: tre riquadri di testo dopo «Frasi memorabili».
- `src/i18n/en.ts`, `src/i18n/it.ts`: 6 chiavi (`biography.allies|enemies|organizations` e i relativi `Placeholder`). Italiano: «Alleati», «Nemici», «Organizzazioni».
- Test: `src/types/character.test.ts` (2), `src/utils/characterExport.test.ts` (1, round trip JSON).

## Verifiche
- `character.test.ts` e `characterExport.test.ts`: 12 test verdi.
- `check:delegato` (vedi sotto per l'esito finale).

## Note
- Mobile: `BiographyPanel` è usato solo da `DesktopCharacterLayout`; non esiste un componente biografia mobile separato (grep su `biography` in `src`), quindi il layout mobile mostra la stessa pagina e non ho toccato altro.
- La stampa (L3b) può leggere i tre campi da `character.biography`.

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → pannello Biografia: in fondo, dopo «Frasi memorabili», compaiono «Alleati», «Nemici», «Organizzazioni» (in italiano; in inglese Allies, Enemies, Organizations), allineati agli altri riquadri e senza sbordare a 375 px.
2. Scrivere in ciascuno, ricaricare la pagina: i testi restano.
3. Menu → esporta JSON, poi importa lo stesso file: i tre testi ci sono ancora; un personaggio vecchio senza i campi si apre con i riquadri vuoti.

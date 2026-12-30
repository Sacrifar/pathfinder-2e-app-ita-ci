# QA E8b: verifica B1 e B2 (desktop IT, 1366x768)

Data: 2026-11-08. Dev server su porta 5251, un solo Chromium (Playwright, Chromium in cache), chiuso a fine script. Personaggio: Guerriero L20, slot "Talento di classe" a L2, scelta via UI reale (ricerca per nome IT, "Seleziona"). Console: 0 errori in tutte le esecuzioni.

## Esito

| Voce | Esito |
|---|---|
| B1 Gelid Shard: Primo Gelo (First Frost) senza Dedizione | **OK**. Compare nella ricerca, "Seleziona" abilitato, salvato `archetypeDedications['gelid shard'] = {dedicationLevel 2, featsCount 1}`. A un livello 6 Passo Nevoso (Snow Step) risulta cercabile e selezionabile. |
| B1 Ursine Avenger Hood: Forma del Vendicatore Orsino | **OK**. Selezionabile; salvato `ursine avenger hood`; Abbraccio dell'Orso (Bear Hug) selezionabile a L6. |
| B1 Splinter of Finality: Pugnale Spettrale (Spectral Dagger) | **Bug trovato e corretto durante la verifica** (vedi sotto). Prima del fix "Seleziona" era disabilitato; dopo il fix e' abilitato (salvato `splinter of finality`). Lethal Edge e' livello 10, quindi non compare in uno slot L6 (atteso). |
| B2 Red Mantis Assassin Dedication con Achaekek | **OK**. "Seleziona" abilitato, prerequisito mostrato in italiano ("addestrato in sciabola a denti di sega; La tua divinita' e' Achaekek."), scelte figlie compilabili, salvato `red mantis assassin`. |
| B2 senza divinita' | **OK (atteso)**: "Seleziona" disabilitato (la divinita' non e' Achaekek). |

## Bug trovato su B1 (Spectral Dagger)

Prerequisito "You have a hand free and aren't already wielding a spectral dagger.": il validatore lo spezza su "and"; la seconda parte ("aren't already wielding a spectral dagger.") non era riconosciuta come narrativa e finiva in "Unknown prerequisite", quindi `met: false` e il pulsante disabilitato, anche se i test `isFeatAvailableForCharacter` erano verdi (non passano da `checkPrerequisites`).

Fix (una voce nel regex `NARRATIVE_PREREQ`, `src/utils/prereqValidator.ts`): `\balready wielding\b`. Ora il prerequisito e' solo un avviso ("Non verificabile in automatico, controlla tu"). Test: `itemArchetypeSelection.test.ts` (caso Spectral Dagger). Verificato di nuovo nel browser.

## Osservazioni (non bloccanti)
- Il testo dei prerequisiti non verificabili resta in inglese ("you have a hand free; aren't already wielding a spectral dagger") anche in IT; "Prerequisiti: You have a hand free..." idem. Gia' noto per i prerequisiti narrativi in generale.
- "member of the Red Mantis assassins" compare nel testo dei prerequisiti della Red Mantis Dedication in inglese (non bloccante, `member of` e' sempre soddisfatto).

## Non verificato
- Etichetta del tiro con nome IT del talento (LOW R3) ed etichetta "Effetto con tratto" nel pannello situazionale: coperti solo da test unitari, non rivisti nel browser.
- Mobile, EN, rimozione dei talenti d'ingresso (gia' OK in R1).

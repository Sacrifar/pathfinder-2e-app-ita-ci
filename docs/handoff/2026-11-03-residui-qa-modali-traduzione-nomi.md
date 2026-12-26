## 2026-11-03 (residui minori QA modali di classe)

- **Obiettivo / responsabile**: sessione delegata (lavoro diretto, nessuna delega di implementazione).
- **Fatto, non committato**: (1) title-case tab archetipi: `.badge` globale in `desktop.css` aveva `text-transform: capitalize`; override `text-transform: none` nei 5 `*-archetype-modal.css`. (2) `Via del Pistoler` → `Via del Pistolero` (`gunslingerWay.ts`). (3) `Walce` → `Ualce` (coerente con il pattern U+animale degli altri were-tipi; "walce" non è italiano; traduzione non ufficiale), anche descrizione e test. (4) skill EN capitalizzata con `capitalizeFirst` (Gunslinger/Swashbuckler). (5) nuovo hook `useLocalizedFeatName` in `useLanguage.tsx` (usa `getContentNameIt('feat', ...)`) applicato ai nomi feat hard-coded delle 5 modali archetipo, Animist e Witch; corretto anche `\'` letterale nel JSX Swashbuckler. (6) "Spirit Familiar" Animist → `Spirit Familiar (Animist)` localizzato; etichette `Famiglio Spiritico` → `Famiglio Spirituale` (coerente con feats.it.json). (7) Scelta: `hasSpiritFamiliar` Witch ESPOSTO nella tab Feats della WitchModal (voce "Spirit Familiar (Witch)" nei Talenti Familiare, solo se rilevato).
- **Verifiche**: nuovo test `src/hooks/useLanguage.names.test.ts`; tsc pulito, lint 0 errori, suite 1745/1745; ri-QA Playwright EN+IT (b1.mjs + d1.mjs): tab/badge non più title-case, "Survival", feat tradotti, Ualce, Witch Spirit Familiar, 0 errori console.
- **NON verificato / residuo**: "Improved Familiar" (Witch) resta senza traduzione IT nel dataset feat; le altre modali (Cleric ecc.) possono avere altri nomi feat hard-coded in inglese. Nessun commit.

## 2026-11-03 (residui traduzione nomi feat nelle modali)

- **Obiettivo**: (1) traduzione IT di "Improved Familiar" (Witch); (2) audit nomi feat hard-coded in inglese in `src/components/desktop/*Modal.tsx`, applicare `useLocalizedFeatName`, estendere `useLanguage.names.test.ts`.
- **Responsabile**: sessione delegata (coordinatore); implementazione delegata a Codex (gpt-6.1-sol high), unico scrittore.
- **File assegnati**: `src/components/desktop/*Modal.tsx`, `src/data/translations.ts`, `src/data/i18n/feats.it.json`, `src/hooks/useLanguage.names.test.ts`.
- **Stato**: delega Codex in corso. Nessun commit.
- **Esito (2026-11-03)**: Codex: "Improved Familiar" → "Famiglio Migliorato" (+ Soffio del Drago, Incantesimo del Famiglio, Magia Selvaggia in `feats.it.json`), hook applicato a Alchemist/BeastLord/Commander/DragonDisciple/Druid/Oracle/Psychic/Sorcerer/Werecreature/Witch (Cleric e Champion già OK). Sonnet: residui QA (Werecreature Panoramica, Witch intestazioni Hex "Trucchetti Hex"/"Hex di Focus", Oracle "Talenti Cursebound"). Test `useLanguage.names.test.ts` esteso (98 test).
- **Verifiche**: tsc pulito; lint 0 errori; suite 1841/1841 (primo giro con "Worker exited unexpectedly", ripetuto verde); ri-QA Playwright EN+IT OK, 0 errori console.
- **NON verificato / residuo**: tab Alchemist con Campo di Ricerca, Druid Ordine/Forma, Oracle Mistero, Sorcerer Stirpe, Dragon Disciple Artigli/Forma; resto stringhe miste in sezione Hex Witch ("Cantrip", "Nessun Hex Focus conosciuto"); testi non-feat inglesi (Alchemist Damage/Splash..., Beast Lord, Druid "natura itself"; descrizioni con "Cackle"). Nessun commit.


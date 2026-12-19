# Seguiti traduzione e /browse (2026-11-12)

## Esito
1. **Divinità** — PARZIALE. Etichette ("Arma preferita", "Fonte divina", "Editti", "Anatema") e domini erano già italiani (`deity.*`, `DOMAINS.nameIt`). Corretto: i nomi delle armi preferite ora vengono da `getContentNameIt('equipment', …)` (stesso dizionario dell'equipaggiamento; prima solo 13 armi su 103 tradotte e con nomi incoerenti, es. "Spada lunga" vs "Spadone") con fallback alla vecchia tabella (`src/data/deities.ts`). **NON fatto**: il testo di Editti e Anatema (481 + 481 frasi libere inglesi in `deitiesData.ts`) resta inglese: serve un file di traduzioni dedicato (~960 stringhe), lavoro a sé.
2. **Eidolon** — fatto. Sensi localizzati via nuovo `src/utils/eidolonSenses.ts` (chiavi `senses.*`, aggiunte `no-vision/precise/imprecise/vague`); "25 feet" del pannello famiglio → `25 {t('unit.ft')}` (la velocità eidolon usava già `unit.ft`); nomi dei 15 eidolon aggiunti a `FOUNDRY_SPEC_NAMES_IT` (`classSpecializations.ts`), che alimenta "Evocatore (…)" nel titolo e il piano dei livelli.
3. **(BB)** — fatto: tolto dai nomi italiani di "Warden Human (BB)" e "Battle-Trained Human (BB)" (solo `nameIt`; la chiave inglese resta, i test la usano). Test: nessun `nameIt` di retaggio finisce in "(BB)".
4. **/browse** — GIÀ CORRETTO: `sortOpts` in `ContentBrowser.tsx` ordina numericamente (livello, rango, costo); lista e `EquipmentBrowser`/`FeatBrowser` usano `a - b`. Esportato `sortOpts` e aggiunto test ('10','5',… → numerico).

## Verifiche
- `vitest` ContentBrowser.test.ts (7), originGrants, recalcDefenses: verdi. `npx tsc -b` 0. eslint sui file toccati: 0 errori (5 warning preesistenti react-refresh).

## Da ricontrollare nel browser
- Sheet in IT, Evocatore con eidolon Bestia: titolo "Evocatore (Eidolon Bestia)", tab Compagni: "Sensi: Visione in penombra", velocità in "ft".
- Famiglio: "Velocità: 25 ft".
- /browse → Equipaggiamento: filtro Livello in ordine 1,2,5,10…
- Dettaglio divinità in IT: armi preferite in italiano coerente con l'equipaggiamento (editti/anatema restano inglesi).
- Retaggio Umano Custode / Addestrato in Battaglia senza "(BB)".

# SR15 — Etichetta del bonus a una Conoscenza specifica (oggetti custom)

**Esito**: fatto, test e `check:delegato` verdi. Nessun commit (worktree condiviso).

## Cosa cambia
- `GearPanel` (`customModifierLabel`) mostrava lo slug del selettore («warfare-lore»). Ora usa la nuova `customBonusSelectorLabel(selector, language, t)` in [customItems.ts](../../src/utils/customItems.ts):
  - selettore di una Lore → nome localizzato con la funzione già usata dal selettore abilità (`getLoreLabel` → `getLoreNameIt`): EN «Warfare Lore», IT «Conoscenza (Guerra)»;
  - altre abilità (`skill-stealth`) → nome tradotto `customPackUi.opt.<slug>` (come nel menu del modale), slug se manca la traduzione (prima mostrava sempre lo slug);
  - altri selettori → `customItem.selector.*` come prima.
- File toccati: `src/components/desktop/GearPanel.tsx`, `src/utils/customItems.ts`, `src/utils/customItemMechanics.test.ts`.

## Prova
`customItemMechanics.test.ts` (nuovo test «shows the localised Lore name…»): `skill-warfare-lore` → EN «Warfare Lore», IT «Conoscenza (Guerra)»; `skill-sailing-lore` → IT «Conoscenza (Navigazione)»; `skill-stealth` → «Furtività»; slug sconosciuto → slug; `ac` → etichetta del selettore. 14/14 test del file verdi.
`npm run check:delegato -- --shared`: VERDE (tsc -b, eslint, i18n allineati).

## Limiti noti
- Lo slug perde apostrofi e maiuscole originali: «Dragon's Lore» diventa «Dragons Lore» in EN (IT passa dalla tabella dei sottotipi, altrimenti ripiega sul nome in inglese).

## Da ricontrollare nel browser
1. Creare un oggetto custom con bonus «Una Conoscenza specifica» → nome «Warfare» → equipaggiarlo: nel GearPanel la riga del bonus deve dire «+1 … - Conoscenza (Guerra)» in italiano e «Warfare Lore» in inglese.
2. Bonus a un'abilità normale (es. Furtività): etichetta tradotta, non lo slug.

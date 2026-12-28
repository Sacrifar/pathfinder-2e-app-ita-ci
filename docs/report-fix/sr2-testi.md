# SR2 — testi italiani (B431, B433, B423)

Esito: fatto, verde. Branch di lavoro dal merge di `lavoro/seguiti-registro` (e9a78a6e).

## Modifiche
1. **B431** — [InventorModal.tsx](../../src/components/desktop/InventorModal.tsx): i due select dei tipi di danno (Potenziamento Offensivo e Modulazione del Potenziamento) usano `runeDamageTypeLabel(t, type)` (chiavi `damage.*` già esistenti: Gelo, Fuoco, Elettricità, Contundente, Tagliente, Perforante, Acido). Il valore dell'opzione resta l'id inglese; EN invariato.
2. **B433** —
   - `src/data/runesmithRunes.ts`: «Intensita» → «Intensità» (solo quella stringa).
   - [itemGrantedSpellList.ts](../../src/utils/itemGrantedSpellList.ts): le righe «Concessi da oggetti» valorizzano `itemNameIt` con `getContentNameIt('equipment', …)` (oggetti ufficiali senza `nameIt` nella tabella e oggetti personalizzati che hanno un nome ufficiale); l'oggetto con nome libero dell'utente resta com'è. Il componente (`SpellsPanel.tsx`) già usava `itemNameIt`.
3. **B423** — `src/data/i18n/equipment.it.json`: «Attivazione—Fermare l'Emorragia» → «Arrestare l'Emorragia» (unica occorrenza). Nessun file in `src/data/pf2e` toccato.

## Prove
- `ClassModalsCr13Texts.test.tsx` (LanguageProvider reale): opzioni IT/EN del select Potenziamento Offensivo; «Intensità» sulle rune; assenza di «Fermare l'Emorragia» nei file i18n.
- `itemGrantedSpellList.test.ts`: riga dell'Anello di Arcana Minore con `itemNameIt` = nome localizzato; oggetto personalizzato senza nome IT inventato.
- 18 test passati; `check:delegato --base lavoro/seguiti-registro` VERDE (tsc 0 errori, eslint 0, i18n allineato).

## Non verificato
Niente QA nel browser (select visibile solo a livello ≥ 9 con innovazione). Suite completa non lanciata (compito del coordinatore).

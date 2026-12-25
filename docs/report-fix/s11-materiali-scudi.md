# S11 — materiali legacy armatura (B375) e durezza Scudo di Drago nel catalogo (B144)

## Esito
- **B375 (parziale)**: i materiali legacy `mithral`/`darkwood` salvati su un'armatura ora ricevono gli stessi effetti di `dawnsilver`/`duskwood` (requisito di Forza −1 sul modificatore = −2 sul punteggio, penalità di velocità −5 ft). **Restrizione "Duskwood solo su armature di legno": NON implementata** (vedi sotto, serve una decisione).
- **B144**: la riga del catalogo `/browse` (ContentBrowser) mostrava la Durezza grezza 5; ora mostra 8, come la scheda. Il dettaglio dell'EquipmentBrowser usava già `getCatalogShieldStats` (corretto da un lotto precedente); restava solo la riga di ContentBrowser.

## Scelte
- Nessun alias/migrazione di materiali esisteva (`remasterAliases.ts` è solo ricerca nome oggetto). Non ho riscritto il materiale nei dati salvati: `mithral` e `darkwood` hanno voci proprie nella tabella delle armi (`weaponMaterials.ts`, prezzi e livelli diversi da dawnsilver/duskwood) e riscriverli cambierebbe armi e prezzi. Ho invece aggiunto `canonicalMaterialId` in `armorPenalties.ts` (mithral→dawnsilver, darkwood→duskwood) usato da `isEasyToWearMaterial`.
- B144: nuova `getCatalogShieldHardnessLabel` in `shieldStats.ts` (wrapper su `getCatalogShieldStats`), usata dalla riga di ContentBrowser.

## File
- `src/utils/armorPenalties.ts` (+ `armorPenalties.test.ts`)
- `src/utils/shieldStats.ts` (+ `shieldStats.test.ts`)
- `src/components/browse/ContentBrowser.tsx` (import + una riga)

## Restrizione Duskwood (decisione richiesta)
GM Core (p. 228, "Precious Material Armor"): «You can make metal armor out of any precious materials except for duskwood, or you can make wooden armor out of duskwood… (There are no types of wood armor in this book.)». Nei dati non c'è nessun modo affidabile per sapere se un'armatura è di legno (nessun campo materiale di base, nessuna armatura di legno nel Player/GM Core), quindi non ho inventato una lista. Conseguenza pratica: con i dati attuali nessuna armatura base è "di legno" e il Duskwood sull'armatura è di fatto sempre non valido per le regole del manuale. Opzioni: (a) lasciare com'è (il giocatore può usare armature custom di legno); (b) togliere Duskwood dal select materiale dell'armatura; (c) avviso informativo. Da decidere.

## Comandi
- `npx vitest run src/utils/shieldStats.test.ts src/utils/armorPenalties.test.ts`: 35 test verdi (2 nuovi: B375 alias legacy = remaster su Full Plate per Str +2/+3, e B144 Durezza riga catalogo Dragon Shield = '8' = valore scheda).
- `npm run check:delegato -- --base lavoro/seguiti`: VERDE (tsc 0 errori, eslint 0 problemi su 5 file, residui/i18n/dati ok; area saltata, nessun `--allow`). Commit 80130427.

## NON verificato
- Nessun controllo nel browser. Non ho verificato se il select materiale dell'armatura offra ancora mithral/darkwood (probabile: sono voci di `SPECIAL_MATERIALS` senza `unsupported`); l'alias vale per i salvati in qualunque caso.
- Le armi legacy `mithral`/`darkwood` non sono toccate.

## Da ricontrollare nel browser
- `/browse` → Scudi → «Dragon Shield»: la Durezza in riga deve essere 8.
- Scheda con armatura Full Plate e materiale `mithral` salvato (seme da localStorage), Forza 16: nessuna penalità di prova, velocità senza malus.

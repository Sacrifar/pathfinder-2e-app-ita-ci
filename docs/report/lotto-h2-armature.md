# Lotto H2: armature e scudi (L7 Gonna Corazzata, L8 interruttori dell'oggetto)

## Esito

Fatto: L7 (Armored Skirt, 11 regole) e L8 (Sapling Shield ×18 e Walking Cauldron ×1, 19 regole). Branch `claude/lotto-h2-armature`, PR in bozza verso `lavoro/migliorie-6`. Armatura/scudo/Ingombro sono tre percorsi di dato distinti (come chiede DELEGA §4); il coordinatore li ha assegnati insieme, li ho tenuti in due moduli separati con due serie di test.

Regole di gioco (fonti dal campo `publication` dei JSON: Gonna Corazzata = Lost Omens Character Guide, Scudo di Virgulto = Treasure Vault Remastered, Calderone Ambulante = GM Core; ho letto la description completa dei JSON, non ho aperto i manuali .txt: il testo dell'oggetto è la regola e non cita altro):
- Gonna Corazzata: «When worn with a breastplate, chain shirt, chain mail, or scale mail, an armored skirt increases the armor's item bonus to AC by 1, worsens the armor's check penalty by 1, reduces the armor's Dex cap by 1, increases the Strength score required […] by 2, and adds the noisy trait. This also makes the armor one step heavier […], and you use the proficiency bonus appropriate to this adjusted armor type.» E con mezza/armatura completa: «reduce the armor's item bonus to AC by 1, lessen the check penalty by 1, decrease the Strength score required […] by 2, increase the armor's Dex cap by 1, and add the noisy trait […] grants no benefit when worn by itself or with armors other than those listed here.»
- Scudo di Virgulto: «The buckler becomes a tower shield, gaining the corresponding AC bonus, Speed penalty, and ability to Take Cover. It keeps the same Hit Points and Broken Threshold, but its Hardness and Bulk increase by 2 in this form.»
- Calderone Ambulante: «you can command the cauldron to either follow you or to stand in place.»

## File e comportamento

**L7 — [armorAlterations.ts](../../src/utils/armorAlterations.ts) (nuovo, foglia).** Legge dai dati degli oggetti indossati le `ItemAlteration` su `armor` senza `itemId` (ac-bonus, check-penalty, dex-cap, strength, traits, category) con predicato `armor:base:<slug>` e le applica all'armatura portata **a ogni lettura**, dall'armatura di catalogo: nulla è salvato in `armorClass`, né nell'inventario. `LoadedArmor.baseItem` nuovo (loader). Letto da:
- CA e limite DES: `getArmorBaseAcBonus` e `getAcDexCap` ([pf2e-math.ts](../../src/utils/pf2e-math.ts)); l'override manuale del limite DES (`customization.dexCapOverride`) vince sulla gonna; anteprima del modale `armorClassBreakdown`; scheda di stampa (`getAcDexCap`).
- Competenza: `recalcDefenses` (due punti) usa la categoria alterata (Barbaro: media addestrato → con la gonna pesante, non addestrato).
- Penalità e Forza: `getEffectiveArmorPenalties` e `getEffectiveEquippedArmor` (con Heavy Construction composto sopra); `DefensePanel` mostra categoria, limite DES e penalità alterati; `defenseDCs`/stampa passano da `getEffectiveArmorPenalties`.
- Atomi: `armor:category`, `armor:trait` e il nuovo `armor:base:<slug>` ([situationalToggles.ts](../../src/utils/situationalToggles.ts)); specializzazione dell'armatura, Cacciatore Magistrale, Impavido (Custode), offerte agli alleati.

**L8 — [itemToggleStats.ts](../../src/utils/itemToggleStats.ts) (nuovo, foglia).** `ItemAlteration` dell'oggetto stesso su CA dello scudo, Durezza e Ingombro dietro l'interruttore dell'oggetto (`activeToggles`): `getShieldAcBonus` (`getAC`, `DefensePanel`, anteprima del modale, privilegi di classe che leggono lo scudo), `getShieldDisplayStats` (Durezza +2; PF e soglia di rottura invariati), `getBulkStatus` (Ingombro: 4 per lo Scudo di Virgulto espanso, 0 per il Calderone). La Velocità −5 dello Scudo c'era già (FlatModifier). **Riga del pannello situazionale**: una per interruttore («Scudo di Virgulto: scudo alzato bonus alla CA +1; Durezza +2; Ingombro 4» e «Calderone Ambulante: Ingombro 0»), nello stesso gruppo della riga di Velocità, solo con lo scudo portato o l'oggetto attivo (nuove chiavi `situational.itemStat.*` in en e it).

**Scelte di design (nessuna richiede termini nuovi):**
- Calderone: ha il tratto `invested`: come tutte le regole degli oggetti, funziona solo investito (non investito l'Ingombro resta 4 e la riga non c'è). Al tavolo: lo si investe per comandarlo.
- Scudo di Virgulto: l'interruttore vale solo per lo scudo portato; uno scudo nello zaino pesa 2.
- Gonna: «nel dubbio non cambia numeri»: un atomo di predicato sconosciuto rende la regola non applicata.
- Audit: le 11 + 19 occorrenze non sono più nel conteggio (`ruleCoverage.ts`: `isWornArmorAlteration` e `isItemStatAlteration`; `ruleCoverage.json` aggiornato). Verificato su `audit-out/rule-coverage.json`: nessuna occorrenza di Armored Skirt, Sapling Shield, Walking Cauldron fra le non coperte.
- MAPPA-APP.md aggiornata (tabella 2.8 e «Se tocchi X»).

## Comandi eseguiti

- `npx vitest run … src/utils/armoredSkirt.test.ts src/utils/itemToggleStats.test.ts`: 18 test verdi (10 + 8); `situationalNoChange.test.ts` verde.
- 41 file di test affini (armature, scudi, Ingombro, CA, pannello, stampa, Custode, alleati): 351 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run test:guardie`: **verde, 136 s** (36 + 8 + 1 file).
- `ruleCoverage.audit.test.ts` (config audit): 21 verdi.
- `npm run check:delegato` (senza `--audit`): vedi sotto.

## Seconda revisione (#172: 0 alte, 0 medie, 2 basse), corrette

1. **Calderone: default acceso.** Il RollOption `walking-cauldron-walking` ha `value: true`: ora, senza stato salvato, un calderone investito cammina (Ingombro 0) e la riga del pannello è accesa. Spegnerlo salva `off:walking-cauldron-walking` in `activeToggles` (`setSituationToggle`), riaccenderlo lo toglie; `getEffectiveToggles` aggiunge i default e toglie gli spenti (`itemToggleStats.ts`: `getItemDefaultOnToggles`, `hasItemDefaultOn`, `TOGGLE_OFF_PREFIX`). `pruneOrphanedToggles` non tocca i marcatori `off:` (non sono atomi di nessuna regola: verificato su `computeOrphanedToggleAtoms`). Elenco con grep dei RollOption `toggleable` con `value: true` negli oggetti: 16 (Ghost Scarf, Golden Blade of Mzali, Head Gem, Land-delver's Chair, Life-Saver Mail ×2, Mechanical Torch, Monarch, Rowan Rifle, Serithtial, Splithead Bow, Supramarine Chair, The Brass Dwarf, Walking Cauldron, Wand of Chromatic Burst ×2). **Il default vale solo per gli interruttori che passano da `getItemToggleRows`, cioè quelli che cambiano CA dello scudo, Durezza o Ingombro dell'oggetto stesso: oggi solo il Calderone.** Gli altri 15 (luci, stati dell'oggetto, danni dell'arma, resistenze, effetto Chromatic Armor) non passano da lì e restano come prima (spenti finché il giocatore non li accende): per loro il default acceso va deciso oggetto per oggetto sulla description, non qui.
2. **Rilevatore dell'audit ristretto ai lettori.** `isItemStatAlterationRead(rule, nome)` ([itemToggleStats.ts](../../src/utils/itemToggleStats.ts)): scudo o oggetto di `getGear()`, un solo interruttore nel predicato, valore numerico, modo noto (`bulk` solo `override`); `isWornArmorAlterationRead` (armorAlterations.ts) richiede un oggetto di `getGear()`. Il conteggio resta 103 non coperte (scarto 30 rispetto allo spento, ricontrollato); un'armatura o un'arma che altera se stessa non risulta coperta (test).

Seguiti fuori scopo: lo Scudo di Virgulto espanso non ha il «Take Cover» dello scudo torre; `ShieldOptionsModal` mostra la Durezza di catalogo senza il +2 dell'interruttore.

Test visti rossi: «investito cammina da solo» (4≠0) e «spegnerlo salva uno spento esplicito» con il default forzato a falso. Il test del rilevatore non può essere rosso su codice vecchio perché chiama la funzione nuova: la vecchia `isItemStatAlteration` dava `true` anche per «Chain Mail».

## Checklist

1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in entrambe le lingue: sì, `situational.itemStat.{acBonus,hardness,bulk}` in en.ts e it.ts («Durezza», «Ingombro» come nel glossario).
3. Nomi inglesi in interfaccia italiana: i nomi degli interruttori erano già in `rollOptionToggleName` («Scudo di Virgulto», «Calderone Ambulante»); nessun nome nuovo.
4. Slug e `_id`: n.a., gli oggetti si leggono per `id` di catalogo e `item:slug:`; l'armatura base per `baseItem`.
5. Livello: n.a. (oggetti, nessuna regola di livello).
6. Righe inerti nel pannello: la riga esiste solo con lo scudo portato / il calderone investito, cambia numeri davvero e non è altrove; nessuna riga informativa.
7. Dati calcolati non salvati nell'inventario: sì, niente in `armorClass.acBonus`/`dexCap` né in `entry.bulk` (test: Ingombro salvato invariato, secondo ricalcolo non somma).
8. Desktop e mobile: i numeri passano dalle stesse funzioni (`getAC`, `getBulkStatus`, `getShieldDisplayStats`); il pannello situazionale è lo stesso. Non verificato nel browser, vedi sotto.
9. Doppia applicazione: n.a. (nessun modulo dedicato già applicava questi oggetti; Heavy Construction compone sopra la gonna senza sommare).
10. Report = codice: conteggi controllati sul codice e su `audit-out/rule-coverage.json`.
11. Regola dal manuale: frasi della description riportate sopra; casi limite (gonna da sola, con cuoio, tolta, secondo ricalcolo, override manuale DES, non investito) hanno un test.
12. Advisor: consultato (vedi sezione).

## Test visti rossi prima del fix

- `src/utils/armoredSkirt.test.ts`: 6 su 8 rossi con il lettore disattivato (prova: `applicableRules` forzato a vuoto, poi ripristinato): Corazza di piastre (bonus 4≠5), Maglia leggera (cap 3≠2), Armatura completa (6≠5), «tolta la gonna / secondo ricalcolo», Cotta di maglia (`medium`≠`heavy`), Mezza armatura (−3≠−2). I 2 verdi sono «gonna da sola / con cuoio» e «cap manuale vince» (restano veri anche senza il lettore, servono da guardia).
- `src/utils/armoredSkirt.test.ts` › «non si applica due volte…»: rosso senza il marcatore `itemAlterationsApplied` (l'armatura già alterata veniva alterata di nuovo), verde con.
- `src/utils/itemToggleStats.test.ts`: 6 su 8 rossi prima dell'implementazione (CA scudo 0≠1, Durezza 3≠5, Ingombro 2≠4, Calderone 4≠0, due righe del pannello). La Velocità −5 e «non investito» erano già verdi (guardie).

## Da ricontrollare nel browser

- Sheet desktop 1440 e mobile 375: equipaggiare Scudo di Virgulto (Minore), alzare lo scudo, accendere «Scudo di Virgulto» nel pannello situazionale: CA +1, Durezza +2 nel pannello Difesa, Ingombro 4 nello zaino, Velocità −5; spegnere e vedere tutto tornare.
- Indossare Maglia leggera/Corazza di piastre e la Gonna Corazzata: riga dell'armatura nel pannello Difesa (categoria, limite DES, penalità) e CA.
- Il modale «Opzioni scudo» mostra ancora la Durezza di catalogo, senza il +2 dell'interruttore (non toccato).
- Calderone Ambulante investito: accendere «Calderone Ambulante», Ingombro 0.

## Non verificato

Browser; `--audit` completo di `check:delegato`; CI; suite completa. Mobile controllato solo per costruzione (stesse funzioni).

## Advisor

2 consultazioni. 1ª (prima di scrivere): risoluzione a lettura senza salvare nulla, un solo lettore dell'armatura portata, fatti da verificare (`baseItem`, unità della Forza = modificatore, override manuale del limite DES che vince). Ho poi fatto L7 prima di L8 (il consiglio era l'opposto: nessun impatto, i due lavori non si toccano). 2ª (a fine lavoro): ha trovato (a) la doppia applicazione della gonna se il pannello Difesa o il modale ripassano un'armatura già alterata: corretta con il marcatore `itemAlterationsApplied` (test rosso senza il marcatore: «non si applica due volte», verde con), più test sull'anteprima del modale e su Forza +3 (penalità −3, Velocità −5); (b) i rilevatori dell'audit più larghi dei lettori: provato spegnendoli, la lista delle non coperte cala di esattamente 30 occorrenze (133 → 103 = 11 + 19), quindi non ne escono altre; (c) fonti sbagliate nel report (corrette); (d) `situationalNoChange` da lanciare: verde.
Controlli aggiunti dopo la 2ª: i punti di scrittura di `DefensePanel` salvano il limite DES di catalogo (non quello alterato) e `bulk` solo quello di Heavy Construction come prima; `getArmorPenalties(` diretto resta solo con `null` (nessuna armatura).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: `getArmor().find(a => a.id === character.equippedArmor)` è ripetuto in ~25 punti; un lettore unico dell'armatura portata (`getAlteredWornArmor`) esiste ora, ma un test che vieta i `getArmor().find` sull'armatura equipaggiata fuori dai lettori dichiarati eviterebbe che una prossima alterazione dimentichi un punto.
- Lezione: `eslint` segnala come «mai usato» un import usato solo dentro un blocco commentato (DefensePanel.tsx 617-675 è codice commentato): non basta il `grep`, guarda il commento.

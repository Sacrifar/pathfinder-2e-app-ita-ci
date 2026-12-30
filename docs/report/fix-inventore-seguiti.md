# Seguiti dell'Inventore (dalla #730, «Visto di passaggio»)

## Esito

Fatto. Branch `claude/fix-inventore-seguiti` da `origin/lavoro/migliorie-6` (acf45d8a9).

Durante il lavoro la base è avanzata (fd9e3abe1): l'unione di prova (`git merge-tree`) è senza conflitti e sulla base nuova non ci sono altri «visione al buio» né altre attese della vecchia Velocità. I test sono girati su acf45d8a9; la base non è unita nel branch.

1. Torretta: con la spunta accesa le Velocità del costrutto valgono 0 sulla carta; in stampa la riga Velocità lo dice accanto ai numeri normali.
2. «visione al buio» → «scurovisione» in 5 testi, con regola nel glossario vietato.
3. Lanciaproiettili e Lanciatore: sono due nomi distinti, nessun cambio nel codice; aggiunta la riga mancante nel glossario.

## File e comportamento

**1. Torretta.** Regole:
- Guns & Gears, p. 20-21, Turret Configuration (description di `breakthrough-innovation.json`): «While it's a turret, your innovation is Immobilized, but the damage die from its projectile launcher increases to 1d6 and the range increment increases to 60 feet».
- Player Core, condizione Immobilized (p. 444 circa): «You are incapable of movement. You can't use any actions that have the move trait».

| File | Cosa |
|---|---|
| `src/utils/inventorConstruct.ts` | da torretta ogni Velocità che il costrutto ha (terreno, nuoto, scalata, volo) vale 0; le chiavi restano |
| `src/components/desktop/InventorModal.tsx` | la riga Velocità mostra anche le Velocità a 0 (prima uno 0 spariva): «Velocità 0 m, scalata 0 m, volo 0 m, nuoto 0 m (Immobilizzato)» |
| `src/utils/printCompanions.ts`, `en.ts`, `it.ts` | riga Velocità stampata: «7,5 m (a torretta: 0 m, Immobilizzato)», chiave `invConstruct.turretSpeedPrint`; la riga della torretta sotto il Lanciatore resta com'era |

**2. Testi.** `backgrounds.it.json` (Esperimento Magico) e 4 talenti in `feats.it.json` (Friend of the Sea, Deep Vision, Pierce the Darkness, Jotun's Eyes): in tutti l'inglese è «darkvision». Il grep di «visione al buio», «vista al buio», «visione nel buio» su tutti i testi italiani non trova altro. Regola `visione-al-buio` in `glossario-vietati.json` con il suo test.

**3. Lanciaproiettili / Lanciatore.** Foundry nomina solo la modifica, «Projectile Launcher»; la sua description dice «a ranged unarmed attack» e non dà un nome al Colpo. «Launcher» è il nome del Colpo nell'app (anche in inglese), e il glossario ha già «Launcher = Lanciatore», approvato dall'utente il 2026-11-30. La modifica è «Lanciaproiettili» in `classFeatureNamesIt.ts` e nelle descrizioni. Due nomi inglesi, due nomi italiani: aggiunta in `docs/GLOSSARIO-IT.md` la riga di «Projectile Launcher». `translations.ts` non ha voci per questi nomi.

**4. Muro (aggiunto su richiesta del coordinatore).** Guns & Gears, p. 23, Wall Configuration (description di `revolutionary-innovation.json`): «While your construct is a wall, it can't take any actions except to use the same activity to transform back». Non può quindi fare azioni di movimento: ogni Velocità vale 0. La description non dà la condizione Immobilizzato, perciò l'etichetta è un'altra.

| File | Cosa |
|---|---|
| `inventorConstruct.ts` | da muro ogni Velocità vale 0 (`immobilized` resta solo della torretta) |
| `InventorModal.tsx` | «Velocità 0 m, scalata 0 m, nuoto 0 m (forma a muro)» |
| `printCompanions.ts`, `en.ts`, `it.ts` | riga Velocità stampata: «(a muro: 0 m)», insieme alla torretta «(a torretta: 0 m, Immobilizzato; a muro: 0 m)»; chiavi `invConstruct.wallSpeed` e `wallSpeedPrint` |

Rilievo B1 della revisione: a muro non c'è nessun Colpo, quindi la carta elenca i Colpi senza pulsanti di tiro (`InventorModal.tsx`), con la nota «Muro: nessuna azione se non tornare normale». Test: `PetAttackRolls.danni.dom.test.tsx` › «costrutto a muro: righe di tiro dei Colpi» (visto rosso), con i casi a torretta e in forma normale. Dopo B1: 9 file pertinenti, 3576 verdi e 31 saltati, `testoIt` ed `eslint` puliti.

## Comandi eseguiti

- `npm run generate:pf2e-data`: dati invariati.
- `vitest run` su `inventorConstruct`, `printCompanions`, `PetAttackRolls*`, `InventorInvestigatorModals`, `secondClassPanels`, `inventorOffensiveBoost`, `qaFixtures`, `glossarioVietati`, `archetypeLabels`, `caratteriSospetti`, `formeTestiIt` (`maxForks=2`): 12 file, 3648 verdi, 31 saltati (rilanciati dopo il muro, con `testoIt` ed `eslint`).
- `testoIt.audit.test.ts` (config audit): 10 verdi, 3 saltati.
- `eslint` sui file `.ts`/`.tsx` toccati: pulito.
- test:guardie: non eseguito (il brief lo esclude; la CI la lancia il coordinatore).

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: sì, `turretSpeedPrint`, `wallSpeed` e `wallSpeedPrint` in EN e IT.
3. Nomi inglesi in interfaccia italiana: no, nessuno nuovo; distanze in metri.
4. Slug e `_id`: n.a., nessun rilevatore nuovo.
5. Livello: sì, sotto il 7° (torretta) e sotto il 15° (muro) la spunta salvata non tocca le Velocità; il volo è provato al 15°.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, le Velocità a 0 sono solo nel calcolo.
8. Desktop e mobile: sì, stesso `InventorModal`; vedi «Da ricontrollare».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: sì.
13. Estensione ad altri oggetti: sì, il Muro, con la sua frase e i suoi test (punto 4).
14. Test di tutta l'area: sì, elenco sopra.
15. Tutte le strade dello stesso dato: sì, i due soli lettori di `speeds` del costrutto sono la carta e la stampa.
16. Collisioni e doppioni: n.a., tre chiavi nuove senza omonimi.

Altri lettori controllati: `calculateConstructStats` è letto da `InventorModal`, `printCompanions` (che calcola la forma normale) e, senza usare le Velocità, da `testoItComponenti` e dalle fixture QA; `InventorConstructOptions` riceve gli stessi numeri ma non legge `speeds`, come `inventorConstructLabels`.

## Test visti rossi prima del fix

- `inventorConstruct.test.ts` › «accesa: d6, 60 piedi, immobilizzato; gli altri Colpi non cambiano» (attesa cambiata: la Velocità era 25, ora 0, come chiede il brief)
- `inventorConstruct.test.ts` › «accesa: ogni Velocità che il costrutto ha vale 0; spegnendo la spunta tornano»
- `printCompanions.test.ts` › «costrutto con Turret Configuration (it)» e «(en)» (aggiunta l'attesa sulla riga Velocità)
- `PetAttackRolls.danni.dom.test.tsx` › «Configurazione a Torretta: si sceglie nello slot del 7°…» (attesa cambiata da «Velocità 7,5 m (Immobilizzato)» a «0 m»)
- `PetAttackRolls.danni.dom.test.tsx` › «Configurazione a Torretta: anche nuoto, scalata e volo restano scritti, a 0 m»
- `glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist» (5 testi segnalati)
- Muro: `inventorConstruct.test.ts` › «Wall Configuration: a muro non fa azioni di movimento…»; `PetAttackRolls.danni.dom.test.tsx` › «Configurazione a Muro: la carta scrive ogni Velocità a 0 m»; `printCompanions.test.ts` › «costrutto con torretta e muro (it)» e «(en)», e «…Breakthrough e Revolutionary…» (attesa cambiata: la riga Velocità ha «(a muro: 0 m)»)

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

- Scheda di `DCP12-inventore-lanciatore-L3` portata al 7° livello → Inventore, linguetta Innovazione: allo slot del 7° scegliere «Configurazione a Torretta», accendere «Forma a torretta». Atteso: «Velocità 0 m (Immobilizzato)», Lanciatore «Incremento di gittata 18 m) 1d6+1». Spegnendo: «Velocità 7,5 m», 9 m, 1d4+1. A 1440 e 375.
- Stessa scheda, Stampa (spunta accesa o spenta): nella carta del costrutto, Velocità «7,5 m (a torretta: 0 m, Immobilizzato)»; in inglese «25 ft (as a turret: 0 ft, Immobilized)».
- Stessa fixture al 15° livello: allo slot del 15° scegliere «Configurazione a Muro», accendere «Forma a muro». Atteso: «Velocità 0 m (forma a muro)», Colpi elencati senza pulsanti di tiro (spegnendo tornano). Stampa: Velocità «7,5 m (a muro: 0 m)». A 1440 e 375.
- Catalogo talenti «Occhi del Jotun» e background «Esperimento Magico», in italiano: «scurovisione», mai «visione al buio».

## Non verificato

- `tsc -b`, build, suite completa, test isolati, audit diversi da `testoIt`: non richiesti dal brief, li copre la CI del coordinatore.
- Niente prova nel browser (nessun cambio di layout).

## Visto di passaggio (non corretto)

- Friend of the Sea scrive «robusto (tough)», con l'inglese tra parentesi.

## Decisioni (scelte consigliate, da approvare)

- Velocità scritte a 0 (non nascoste), ognuna col suo tipo, seguite da «(Immobilizzato)».
- In stampa restano i numeri normali (la stampa non riporta stati temporanei) e la Velocità bloccata è scritta accanto: «(a torretta: 0 m, Immobilizzato)».
- «Lanciaproiettili» (modifica) e «Lanciatore» (Colpo) restano due nomi. Alternativa, se per «due nomi distinti» contano solo quelli di Foundry (che ha il solo «Projectile Launcher»): chiamare «Lanciaproiettili» anche il Colpo, rovesciando la riga «Launcher = Lanciatore» approvata dall'utente.
- La riga «Projectile Launcher» in `docs/GLOSSARIO-IT.md` è già scritta, da approvare.

## Advisor

Due consultazioni. Prima del codice: Velocità a 0 con le chiavi conservate e il filtro della carta da correggere; stampa con i numeri normali; regola nel glossario vietato vista rossa; due nomi distinti da confermare sul JSON. Prima della consegna: lettori di `speeds` nelle opzioni del costrutto, controllo dei testi sulla base avanzata, alternativa sul nome del Colpo scritta tra le decisioni.

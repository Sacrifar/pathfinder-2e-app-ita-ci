# Lotto W: Ladro e Barbaro (QA sull'insieme, F-2, F-8, F-15)

Branch `claude/fix-qa-ladro` da `origin/lavoro/migliorie-6` (7c9d8e523), PR in bozza #659. Commit: 8c88d0e43 (F-2, F-8, F-15), e65aa5cd5 (EN «DC», IT «CD»).

test:guardie: esito verde in 550 s (exit 0), sullo stato e65aa5cd5, senza --skip-audit.

## Cosa cambia
- **F-2** ([activeRules.ts](../../src/utils/activeRules.ts)): `reachedOfClass` risolve il file della capacità di classe anche tramite `sourceName` per i soli nomi di una lista chiusa (`CLASS_FEATURES_BY_SOURCE_NAME`, oggi «Debilitating Strikes»). Il file «Debilitating Strike» concede l'azione richiesta dagli 8 talenti di debilitazione, che prima risultavano «Manca: Colpo Debilitante». Provato con il Ladro come prima classe e come seconda classe (Classe Doppia accesa), e spenta.
- **F-8** ([rogueDebilitations.ts](../../src/utils/rogueDebilitations.ts)): il modificatore opzionale ha `name`/`source` in inglese con «(DC n)» e `sourceIt` con «Colpo Debilitante: … (CD n)».
- **F-15** ([featurePlanChoices.ts](../../src/utils/featurePlanChoices.ts), [RageToggle.tsx](../../src/components/desktop/RageToggle.tsx), `en.ts`, `it.ts`): nuova scelta di piano `barbarian-animal` (obbligatoria, nessun animale di default, genitore giusto anche per la seconda classe); in Furia con Istinto Animale e animale mancante compare un avviso che apre la stessa scelta.

## Checklist
1. Test rosso prima del fix: sì (elenco sotto).
2. Stringhe in entrambe le lingue: sì; `barbarian.animalMissing` e `barbarian.animalChoose` in en/it; `source` EN e `sourceIt` IT provati a parte.
3. Nomi inglesi nell'interfaccia italiana: sì, nessuno nuovo; il suffisso IT usa «CD».
4. Slug e `_id`: n.a., nessun rilevatore di talento nuovo.
5. Livello: sì, il Ladro al 8° non ha l'azione, al 12° sì.
6. Pannello situazionale: n.a., nessuna riga nuova.
7. Dati calcolati non salvati: sì, la scelta salva solo `barbarianInstinctChoice.animal`.
8. Desktop e mobile: no, la modifica dell'avviso è solo in `RageToggle` (desktop); la scelta di piano è comune. In «Da ricontrollare».
9. Doppia applicazione: sì, la lista chiusa evita le altre capacità con alias e regole scritte a mano (Hexes, Deity, Greater Weapon Specialization, Vigilant/Incredible Senses, Light Armor Mastery, Greater Field Discovery), che si raddoppierebbero.
10. Il report dice quello che fa il codice: sì, verificato sul codice consegnato.
11. Regola dal manuale: il file «Debilitating Strike» ha il GrantItem dell'azione e gli 8 talenti la richiedono; letto nel JSON.
12. Advisor: n.a.
14. Test di tutta l'area: sì, 7 file di test verdi in `check:delegato`.
15. Tutte le strade dello stesso dato: sì, prerequisito (`prereqValidator` → `getClassFeatureRules`), etichetta (`OptionalModifierTicks`, EN/IT), piano (`getFeaturePlanChoices`), Furia (`RageToggle`).

## Test visti rossi prima del fix
- `src/utils/prereqDebilitatingStrike.test.ts` › Ladro 12 / Guerriero con Ladro come seconda classe, Classe Doppia accesa: rosso («Manca: Colpo Debilitante»).
- `src/utils/rogueDebilitationsLabel.test.ts` › EN con nome e CD in inglese («DC n»), IT con «CD n»: rosso.
- `src/utils/featurePlanChoices.barbarianAnimal.test.ts` › scelta presente, vuota e obbligatoria; genitore della seconda classe: rosso.
- `src/components/desktop/RageToggle.animal.dom.test.tsx` › avviso in Furia senza animale, pulsante che apre la scelta, salvataggio di «Orso»: rosso.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/rage-toggle.css` (il file del tasto Furia secondo la mappa, già importato da `RageToggle.tsx`) al posto di `style={{ marginTop: 8 }}`.
- Elementi toccati: `.rage-toggle .rage-animal-missing` (avviso dell'animale mancante, sotto il tasto Furia nella scheda).
- Stesso valore di prima (`margin-top: 8px`), quindi nessuna differenza prevista; non misurato: nessun browser, la schermata è in «Da ricontrollare nel browser».

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .rage-animal-missing | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser
- Ladro: i talenti che richiedono Colpo Debilitante sono selezionabili, come prima classe e come seconda (Classe Doppia).
- Inglese: il modificatore opzionale mostra «Debilitating Strike: … (DC n)»; italiano «Colpo Debilitante: … (CD n)».
- Barbaro con Istinto Animale: la scelta dell'animale compare nel piano; in Furia senza animale compare l'avviso, il pulsante apre la scelta, a 1440 e 375 px.

## Non verificato
- Nessun controllo nel browser.
- Il Barbaro il cui istinto viene da una Dedizione non ha scelta di piano né avviso (resta nella finestra del Barbaro).
- `check:delegato` senza `--audit`: l'audit degli effetti non è stato lanciato.
- L'avviso di stile di `check:delegato` su `RageToggle.tsx` (`style={{` con `marginTop` sull'avviso) resta: è un avviso, non un errore.
- Capacità di classe con alias nel loader e regole scritte a mano: fuori lotto, lasciate in lista chiusa.

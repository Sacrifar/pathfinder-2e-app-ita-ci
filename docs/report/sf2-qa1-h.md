# sf2-qa1-h: dubbi da indagare (D02, D03, D06, D07, D08, D12)

Esito: 2 difetti dell'app corretti (D03, D12), 4 voci della lista/QA da riscrivere o spiegare (D02, D06, D07, D08). Nessuna decisione di design aperta.

## D02 (SS-20): Segreto Spirituale non compare in Q14

**Esito (b): errore della prova, non dell'app.**
- Lo slug `seneschal-dedication` non esiste nei dati: il vero è `seneschal-witch-dedication` (e `spiritual-secret` richiede quel talento).
- Soprattutto: un talento messo a mano in uno slot **archetipo** con Archetipo Gratuito spento è inattivo per regola dell'app (`isInactiveArchetypeFeat`, `getActiveFeats`); la barra legge `getEffectiveFeats`, quindi non compare. Con FA acceso, o con il talento in slot di classe, compare.
- Prova: nuovo test in `spellshapeBar.test.ts` («Spiritual Secret in uno slot archetipo…»): FA spento → nessuna barra; FA acceso e slot di classe → `spiritual-secret`.
- Riscrittura SS-20 / N-04: fixture Q14 con `spiritual-secret` in uno slot **di classe** (o `variantRules.freeArchetype: true`), `seneschal-witch-dedication` come prerequisito se serve, Palla di Fuoco preparata a rango 3. Le condizioni del tipo di danno (Strega, incantesimo di classe, con danno) sono già coperte da `spellshapeEffects.test.ts`.

## D03 (SS-06): Arrivo Ostentato senza interfaccia

**Esito (a): difetto dell'app, corretto.**
- Verificato con una scheda di Evocatore L6: nessun gruppo nel pannello situazionale, nessuna riga da confermare, nessun pulsante; `hasOstentatiousArrival` non è usato da nessuna parte. Era un plasmaggio senza alcuna UI (Explosive Arrival ha il promemoria nella barra del Mago; la barra generica non lo includeva).
- Correzione: `ostentatious-arrival` aggiunto a `SPELLSHAPE_BAR_SLUGS` (ora 42), quindi pulsante nella barra «Plasmaggio» con la descrizione del talento (italiana). Resta l'alternativa tra le due origini di `arrival-damage` già coperta da `situationalToggles.groups.test.ts`.
- Test: `spellshapeBar.test.ts` (nuovo test «Ostentatious Arrival… ha il suo pulsante», fallirebbe senza il fix), conteggi 41→42 in `spellshapeBar.test.ts` e `spellshapeFrequency.test.ts`. Il controllo «ogni slug ha la sua riga nell'audit» esclude questo slug, che nell'audit non ha riga (la sua RollOption è condizionata); `situationalToggleCoverage.audit.test.ts` resta verde.
- Riscrittura SS-06: la cascata `arrival-damage` non è raggiungibile da UI (nessuna spunta di quel nome, voluto: è una RollOption `alwaysActive` con predicato); la riga va riscritta così: «con Ostentatious Arrival nella barra Plasmaggio: pulsante presente, si arma e al Lancia diventa chip»; la cascata resta coperta dal test di unità.
- **Correzione di quanto scritto sopra (revisione del coordinatore):** la scelta del tipo di danno esisteva già, come scelta «giornaliera» in `featDailyPicks.ts` mostrata nel pannello; non è vero che l'interfaccia mancasse del tutto. Il tipo dipende dalla creatura evocata, quindi non è giornaliero.
- **Correttivo, consumo:** Ostentatious Arrival vale per il prossimo Manifestare l'Eidolon a 3 azioni o per un incantesimo summon/incarnate a 3 azioni. `consumeArmedSpellshape` lo consuma solo per un incantesimo con quei tratti e `castTime` 3 (`isArrivalSpell`); un altro incantesimo (Electric Arc, Fireball) o un Lancia senza incantesimo lo lascia armato (e toglie il chip precedente, ormai falso). Manifestare l'Eidolon (spunta `manifested` portata a vero in `PetsPanel.handleEidolonChange`) lo consuma con `consumeArmedOnManifest`, tranne dal 19° livello (Instant Manifestation: un'azione sola, stessa regola di `characterActions.ts`).
- **Correttivo, tipo di danno:** scelta del momento sulla barra Plasmaggio mentre è armato (select con fuoco predefinito, acido, freddo, elettricità, sonoro, contundente per il tratto acqua; `Character.armedSpellshapeDamage`, azzerato a consumo/disarmo/riarmo). Tolta la voce giornaliera dal pannello (`featDailyPicks.ts`). Nuove chiavi i18n `spells.shape.arrivalDamage` (en/it).
- Limite: il pulsante dà il promemoria e il tipo scelto, ma non calcola il danno dell'esplosione (1d4 per rango o metà livello). Il select e il consumo da Manifestare non sono provati nel DOM/browser (nessun `happy-dom` qui).

## D06 (FA-05): Combat Flexibility offre un talento in slot archetipo inattivo

**Esito (c): voluto; la riga FA-05 va corretta.**
- `ownedFeatKeys` in `fighterCombatFlexibility.ts` usa `getEffectiveFeats` con un commento esplicito («voci effettive»): con FA spento il talento nello slot archetipo non è posseduto, quindi è giusto offrirlo (regola: «un talento che non hai»). Coerente con l'invariante del builder: acceso FA, sparisce dall'offerta.
- Riscrittura FA-05: «Talento posseduto solo in slot archetipo inattivo (FA spento): è offerto tra i talenti scelibili; acceso FA, non più offerto». La nota della fixture QFA-26 («offerto») è già giusta.

## D07 (FA-06): avviso «Dedizione irregolare» mai visto

**Esito (b): riga da riscrivere; l'avviso esiste.**
- L'avviso vive solo in `FeatBrowser.tsx` (~riga 986, chiavi `feats.dedicationIrregular*`): compare nel **dettaglio del talento selezionato nel selettore** quando si sta per prendere una Dedizione irregolare (`canSelectFeatWithDedicationConstraint`). Non c'è un avviso sulle voci già prese, né nel piano né nelle tab (`findIrregularDedications` non è usata dalla UI).
- Testi in `docs/report/sf2-attivi-dedizioni.md` e test (`dedicationRule.test.ts`, `archetypeDedicationInactive.test.ts`) confermano: FA spento → regolare (la Dedizione Wizard inattiva non conta), FA acceso → «Wizard ha bisogno di 1 talento».
- Riscrittura FA-06: «aprire il selettore dei talenti e selezionare Rogue Dedication (non guardare tab o piano): FA spento nessun avviso nel dettaglio; FA acceso avviso arancione in fondo al dettaglio». Se si volesse un avviso anche sulle voci già prese, sarebbe una funzionalità nuova (decisione del coordinatore), non un difetto.

## D08 (13-04): badge «Fonte Versatile» e scelta heal/harm

**Esito (b): riga imprecisa; nessun difetto trovato.**
- Il badge esiste in `ClericModal.tsx` (tab **Font**, blocco «Font Versatile» = «Entrambi», dopo «Tipo Font»; non «Fonte Versatile», e non nella Panoramica). Verificato con `getDivineFontInfo` sulla fixture Q13 L12: `versatileFont: true`.
- La scelta heal/harm (`canChooseFont`) compare solo con una divinità di font `both` e **senza** Versatile Font: con Sarenrae (font heal) o con il talento attivo 0 radio è il comportamento corretto; la scelta torna scendendo sotto il livello del talento solo con una divinità `both`.
- Riscrittura 13-04: badge nel tab Font con testo «Font Versatile / Entrambi»; la scelta heal/harm si prova con una divinità di font `both` (non Sarenrae).
- Non verificato nel browser (vedi sotto).

## D12 (PG-11): spunte «Il tipo di danno diventa…» sempre presenti

**Esito (a): difetto dell'app, corretto.**
- Riprodotto: Stregone con `explosion-of-power`, effetto del lignaggio (o di un altro talento) scelto: `collectSituationalEffects` metteva 4 righe `feat:explosion-of-power:DamageAlteration:8-11` (forza/spirituale/mentale/fuoco) tra le conferme, sempre.
- Correzione in `situationalEffects.ts`: le regole di tipo di danno di Explosion of Power si saltano a meno che l'effetto di Blood Magic scelto (`getEffectiveBloodMagicEffect`) sia proprio `explosion-of-power`.
- Test: `sorcererBloodMagicEffects.test.ts`, nuovo `describe` (0 righe con la stirpe o un altro talento scelto, righe presenti con Explosion of Power scelta). Fallisce senza il fix (verificato prima della correzione con uno scratch: 4 righe).
- **Correttivo:** il filtro vale solo se `getKnownBloodMagicEffects(character).length > 0` (c'è il selettore); chi non ha una stirpe (Stregone d'archetipo) conserva le righe: test aggiunto. Il secondo effetto di Blood Ascendancy/Sovereignty non è modellato dal selettore (nessun codice lo legge): annotato nel commento.
- Limite: con Explosion of Power scelta restano le 4 righe per tradizione (la tradizione non è ancora filtrata): non toccato, fuori dal dubbio.

## Secondo correttivo (ricontrollo del coordinatore)
- **Lancio di un altro incantesimo noto:** disarma Arrivo Ostentato senza chip e toglie il tipo scelto (è «la prossima azione»: il beneficio è perso); un Lancia senza incantesimo noto (oggetto, slot ristretto) lo lascia armato.
- **Manifestare dal 19° livello:** consuma comunque, col chip (Instant Manifestation è facoltativa).
- **Reset del tipo:** `armedSpellshapeDamage` si toglie anche armando un plasmaggio del Mago (`armWizardSpellshape`) o del Druido (`armDruidSpellshape`) e della barra generica.
- **Arrivo Esplosivo (Mago):** stessa soluzione: niente voce giornaliera in `featDailyPicks.ts`, select (`wizard-arrival-damage`) nella barra del Mago mentre è armato con le opzioni della description (fuoco predefinito, acido, freddo, elettricità, sonoro, spirituale), il tipo scelto entra nel promemoria al lancio e si perde al lancio, al disarmo e armando altro. Test in `wizardSpellshape.test.ts`.
- **Audit toggle:** togliendo le scelte giornaliere `situationalToggleCoverage.audit.test.ts` è diventato rosso per le 4 righe `ostentatious-arrival|spellshape`, `ostentatious-arrival|arrival-damage`, `explosive-arrival|spellshape`, `explosive-arrival|arrival-damage`: registrate in KNOWN_MISSING come «gestito altrove» (barre). Di conseguenza il test «ogni slug ha la sua riga» in `spellshapeBar.test.ts` non esenta più Ostentatious Arrival, e quanto scritto sopra («nell'audit non ha una sua riga») non è più vero.
- **Test DOM** (non eseguiti qui, senza `happy-dom`): `SpellsPanel.arrivalDamage.dom.test.tsx` (select dell'Evocatore, select del Mago, la spunta «Eidolon manifested» del pannello Animali consuma il plasmaggio).

## File cambiati
- Codice: `src/utils/situationalEffects.ts`, `src/utils/spellshapeBar.ts`, `src/utils/wizardSpellshape.ts`, `src/utils/druidGaps.ts`, `src/utils/featDailyPicks.ts`, `src/types/character.ts`, `src/components/desktop/SpellsPanel.tsx`, `src/components/desktop/PetsPanel.tsx`, `src/i18n/en.ts`, `src/i18n/it.ts`
- Test: `src/utils/sorcererBloodMagicEffects.test.ts`, `src/utils/spellshapeBar.test.ts`, `src/utils/spellshapeFrequency.test.ts`, `src/utils/wizardSpellshape.test.ts`, `src/utils/situationalToggleCoverage.audit.test.ts`, `src/components/desktop/SpellsPanel.spellshapeBar.dom.test.tsx` (solo commento), `src/components/desktop/SpellsPanel.arrivalDamage.dom.test.tsx` (nuovo)
- `docs/report/sf2-qa1-h.md`

Conteggi: 42 plasmaggi nella barra generica (41 + Ostentatious Arrival). Il «--allow» di `check:delegato` deve elencare tutti i file qui sopra.

## Comandi eseguiti
- `npm run generate:pf2e-data` (worktree nuovo).
- vitest (forks 1-3): `sorcererBloodMagicEffects.test.ts` (17 verdi); `spellshapeBar.test.ts` + `spellshapeFrequency.test.ts` (42 verdi); `situationalToggleCoverage.audit.test.ts`, `wizardSpellshape.test.ts`, `situationalEffects.test.ts` verdi.
- `npx tsc -b`: 0 errori; eslint sui 5 file: 0 problemi.
- `check:delegato --base lavoro/seguiti-finali-2 --allow … --audit`: tutti i controlli OK (area, residui, stili, i18n, dati, tsc, eslint) tranne i 2 passi audit, **KO per ambiente**: «MODULE_NOT_FOUND» (stesso difetto di `happy-dom` mancante in questo worktree), il JSON dell'audit non viene prodotto. Gli audit non sono quindi verificati qui; `situationalToggleCoverage.audit.test.ts` isolato è verde.

## NON verificato
- Nel browser: nessuna delle 6 voci. In questo worktree manca `happy-dom`, quindi i test DOM (`SpellsPanel.spellshapeBar.dom.test.tsx`) non girano qui («Cannot find package 'happy-dom'», errore d'ambiente non legato alle modifiche).
- Il pulsante di Arrivo Ostentato nella barra: provato solo a livello di funzioni (`getAvailableBarSpellshapes`, `armBarSpellshape`).
- Il badge «Font Versatile» nel modale: letto il codice e la funzione dei dati, non renderizzato.

## Da ricontrollare nel browser
- Evocatore L6 con Arrivo Ostentato: la barra «Plasmaggio» mostra il pulsante, si arma, il Lancia lo consuma.
- Stregone con Explosion of Power: nel pannello situazionale niente righe «Il tipo di danno diventa» con la stirpe scelta; scegliendo Explosion of Power nel selettore le righe compaiono.
- Q13 (Chierico L12 con Versatile Font): tab Font, riga «Font Versatile — Entrambi».
- Q14 con Segreto Spirituale in slot di classe: barra e danno «spirituale».

## Lezione nuova
Nessuna.

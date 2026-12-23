# Revisione #671: Riserva della Strega, tradizione qi, talento inattivo (claude/fix-riserva-strega)

Base b21625187 (merge-base con `origin/lavoro/migliorie-6`), punta 316e5d146, 13 commit, 34 file. Report del delegato: `docs/report/fix-riserva-strega.md`.

**Verdetto: approvata. 0 alte, 0 medie, 0 basse.** Le regole sono verificate sul manuale e sul JSON; restano note e funzioni mancanti da decidere a parte.

## Campione senza divinità (i 3 test di stateRoundTrip): ha ragione il delegato
- **Manuale**, Player Core 2, Champion, «Devotion Spells» (righe ~5560-5602 e ~5575):
  - si sceglie uno solo fra *shields of the spirit* e l'incantesimo della fonte divina della divinità (lay on hands se la divinità consente heal, touch of the void se consente harm);
  - «When you gain your first devotion spell, you also gain a focus pool of 1 Focus Point».
  - La riserva quindi nasce con l'incantesimo, non con la classe né con la causa: le cause danno la reazione.
- **JSON**: `class-features/devotion-spells.json` ha la stessa description e `system.rules: []`. Non concede nessun incantesimo da solo, la scelta è del giocatore.
- **Risposta alla domanda.** Un Campione senza divinità non ha incantesimo di devozione finché non sceglie. L'unico che può scegliere è Scudi dello Spirito: gli altri due dipendono dalla fonte della divinità. Quindi:
  - senza scelta: nessun incantesimo e nessuna riserva;
  - con Scudi dello Spirito: riserva da 1.
- Il manuale presuppone comunque che il Campione abbia una divinità; la scheda senza divinità è incompleta, e l'app la segnala già con `champion.noDeityWarning` (#664).
- **La correzione**: `maxState.ts` dà alla fixture `champion-no-deity` `championDevotionChoice: 'shields'`. B002 resta lo stesso caso (0/1 resta 0/1 al caricamento e a quelli dopo), con 1 incantesimo invece di 0. Il test nuovo copre la scheda salvata a 0/1 senza scelta: dopo il caricamento la riserva è 0/0; scegliendo Scudi dello Spirito torna esattamente `{ current: 0, max: 1 }`, senza ricarica gratis. La fixture è stata corretta perché era lei sbagliata, non per far tornare verde il test.

## Qi da archetipo: tradizione e caratteristica verificate
- **Manuale**, Player Core 2:
  - riquadro «Qi Spells» (riga ~7419-7420): «When you gain your first qi spell, you decide whether your qi spells are divine or occult spells, and you become trained in spell attack modifiers and spell DCs; your key spellcasting attribute is Wisdom»;
  - Monk Dedication (riga ~11015): «if you later gain a qi spell from a monk class feat, you also become trained in spell attack modifier and spell DC»;
  - Basic Kata: «You gain a 1st- or 2nd-level monk feat».
- **Codice**: `getNonMonkQiTradition` (`archetypeSpellFeats.ts`) dà `monkQiTradition ?? 'divine'`. Fa eccezione Student of Perfection, che resta occulto (la sua dedizione: «qi spells from Student of Perfection are occult»). Dà `undefined` per il Monaco, prima o seconda classe, perché lì decide la classe.
  - In `spellSources.focusFeatSourcesOf` la fonte `focus-feat:Qi Spells` ha quella tradizione, `wis` e `trained`. In `recalcSpells` il blocco la prende solo se il personaggio non lancia nient'altro; per esempio il Mago tiene il suo blocco arcano su Intelligenza.
- Conforme al manuale. «Divino finché non si sceglie» è una scelta dell'app per le schede salvate: è dichiarata nel testo d'aiuto (`monk.qiTraditionHint`, IT ed EN) e c'è la riga «Scelta richiesta».

## Riserva della Strega
- Manuale: Player Core, Strega, «Hex Spells» (la riserva tiene tanti punti quanti incantesimi di focalizzazione, al massimo 3), e p. 298 (i trucchetti non contano).
- `classExtraFocusPoints` aggiunge `getWitchSpells(character).focus.length - 1` alla prima classe Strega. Per la Strega seconda classe vale lo stesso calcolo sulla vista della seconda classe, tramite `classFocusContribution(secondView)`. Il tetto è 3, da `Math.min(3, …)` del chiamante.
- Usa lo stesso elenco della linguetta, quindi Cackle, le Lezioni e Hex Spells (una volta sola anche con Famiglio di Fase) contano senza un secondo elenco. Il trucchetto del patrono non conta.
- 24 test a tabella: slug e `rawId`, `choices`/`choiceMap`, Classe Doppia accesa e spenta, livello giù e su, lezione tolta.

## Tradizione qi del Monaco (FL3)
- Nuovo campo `monkQiTradition` e `getFocusOnlyClassCasting`, usato al posto di `FOCUS_ONLY_CLASS_CASTING[...]` in tutti e tre i punti che lo leggevano (`recalcSpells` ×2, `spellSources`). I valori numerici (CD, attacco) non cambiano: cambia solo la tradizione.
- Accanto a una dedica di devozione (`processDevotionSpells`, ramo nuovo) il blocco segue la tradizione del Monaco. È giusto perché le devozioni da archetipo (Blessed One…) hanno una fonte propria `devotion:<feat>` nel registro (`devotionSourcesOf`), con i loro valori: Lay on Hands resta divino su Carisma.
- Piano: una sola scelta, sotto la copia di livello più bassa del primo talento qi attivo (`getActiveFeats`). Non c'è con la variante spenta, né senza talento, né per chi non è Monaco ma ha Student of Perfection. La riga è anche nella finestra del Monaco (`PlanChoiceSummary`). La guardia `featLevelReaders` è aggiornata.

## Talento inattivo (FL6) e stampa
- `inactiveFeatNoteKey` raccoglie in un posto solo il motivo, prima calcolato in `FeatsPanel`: Classe Doppia o Archetipo Gratuito spenti. Lo usano la linguetta Talenti, il piano (`levelSections`) e la stampa.
- Piano: le righe «Talento libero» e «Talento aggiunto» di una voce inattiva diventano «Talento inattivo» col motivo. Le sue sotto-scelte restano col valore ma non sono più richieste (`choiceRequired`). Invariante del builder rispettata: niente viene tolto.
- Sotto-scelte di un talento concesso dalla scelta di un altro (Kata di Base → Incantesimi del Qi): finiscono sotto la scelta che l'ha dato, cercata allo stesso livello e per id del talento.
- Stampa: il talento inattivo va su una riga sua, barrato, con «(motivo)», dopo gli altri, così il motivo non viene tagliato.
- Test cambiato in `secondaryClassFeatSlots.test.ts`: fissava `builder.addedFeat`, cioè il difetto segnalato. Ora aspetta `builder.inactiveFeat` e il motivo. La modifica è legittima.

## Note (non bloccanti)
- **Divergenze in altre classi** trovate dal delegato e non corrette: Convocatore (talenti di legame), Druido non Selvaggio con Untamed Form, Bardo con Lingering Composition (contraddice un test esistente), Monaco con Qi Spells senza incantesimo scelto. **Archetipo Strega** (Basic Witchcraft → Cackle o Lezione): nessun maleficio e nessuna Riserva, cioè una funzione mancante; secondo la regola «funzioni mancanti: subito» va assegnata.
- Caso limite preesistente: un Monaco con anche la Dedizione dell'Allievo della Perfezione segue la sua scelta divina/occulta anche per gli incantesimi qi della dedizione, che il testo dice occulti. Era già così con SR8c.
- Lo spostamento delle sotto-scelte sotto la scelta che le dà vale per ogni talento concesso così, non solo per Kata di Base. Il delegato l'ha visto nel browser solo per quello.
- Il delegato ha sovrascritto `pf2e-characters` di `localhost:5198` senza leggerlo prima: lo dichiara nel report. Se quel profilo del browser conteneva schede utili, vanno ricaricate dalle fixture.

## Comandi eseguiti
- `git fetch origin claude/fix-riserva-strega lavoro/migliorie-6`, `git merge-base`, `git log`, `git diff b21625187 316e5d146` (focusCalculator, focusOnlyClassCasting, archetypeSpellFeats, spellSources, recalcSpells, featSlotUsage, FeatsPanel, levelSections, featurePlanChoices, stampa, i18n, maxState, stateRoundTrip, secondaryClassFeatSlots), `git show` del report, di `monkQiTradition.test.ts`, `witchFocusPool.test.ts`, `recalcSpells.ts` (contesto di processDevotionSpells), `spellSources.ts` (devotionSourcesOf).
- JSON: `class-features/devotion-spells.json` (description e rules).
- Manuale `01_PF2R - Player Core 2.txt`: Devotion Spells (~5550-5602), Qi Spells (~7402-7421), Monk Dedication e Basic Kata (~11015-11022).
- Nessun test lanciato (solo lettura). Mi affido a `test:guardie` verde (495 s) e `check:delegato` verde riportati dal delegato.

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 e 375, IT | fixture `STR1-strega-riserva-L12` → Incantesimi di focalizzazione; nel piano 2° Lezione della Vita, 4° Risata Sguaiata; lanciarne uno; scendere al 3°, risalire al 12° | 1/1 → 2/2 → 3/3 → 2/3 → 2/2 → 2/3 |
| 1440 IT, 375 EN | fixture `FL3-monaco-qi-L5` → Creazione, 1° livello sotto Incantesimi del Qi | «Tradizione: Scelta richiesta»; intestazione «(Divino)»; scelto Occulto → «(Occulto)», CD 20 e attacco +10 invariati; finestra del Monaco «Tradizione: Occulto» |
| 1440 IT e 375 | fixture `FL3-guerriero-archetipo-qi-L6` → 4° livello sotto Kata di Base | «Incantesimo qi» poi «Tradizione», in quest'ordine; blocco «(Divino)», Sag; scelto Occulto → «(Occulto)», numeri invariati |
| 1440 e 375, IT ed EN | fixture `FL6-guerriero-ladro-doppia-L6` → spegnere la Classe Doppia | 3° livello «Talento inattivo», «Inattivo: Classe Doppia disattivata», nessuna «Scelta richiesta»; riaccesa torna come prima |
| Stampa, IT ed EN | `FL6-guerriero-ladro-doppia-L6` a variante spenta → Stampa | al 3° livello la voce barrata con «(Inattivo: …)» su una riga propria, non tagliata |
| 1440 IT | Campione senza divinità → piano, Incantesimi di devozione | prima della scelta nessuna riserva e l'avviso della divinità mancante; scelto Scudi dello Spirito → riserva 1/1 |
| 1440 IT | Monaco + Dedizione del Benedetto, qi occulto | Imporre le Mani resta divino su Carisma; gli incantesimi qi occulti su Saggezza |

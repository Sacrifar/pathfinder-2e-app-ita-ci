# Fix QA n264: mutageni e modale Alchimista

## Esito

Fatti tutti e sei i punti. Ramo `claude/fix-qa-n264-mutageni`, base `lavoro/migliorie-6` (`83dc09f3f`).

## File e comportamento

1. **Durata della fiala di campo** (`src/i18n/it.ts`, `en.ts`): la Panoramica dice «per 1 minuto» / «for 1 minute»; in inglese corretto anche «one your» → «one of your».
2. **Bordo dei pulsanti dei mutageni** (`src/styles/alchemist-modal.css`): il modale definisce `--ally-color`, che mancava; i pulsanti hanno il bordo blu come sulla carta, con 6 px tra due vicini. Su richiesta del coordinatore dopo la prima consegna, stesso stile (`.effect-ally-renew-btn`, `AlchemistModal.tsx`) anche agli altri pulsanti della Panoramica: quelli delle Fiale Versatili e dell'Alchimia Rapida e «Aggiungi il Formulario vuoto all'inventario».
3. **«Colosso»** (`it.ts`): le due note dicono «Juggernaut» / «Mutageno Juggernaut»; nella stessa nota «Scoperta del Campo Superiore» → «Scoperta di Campo Superiore», il nome del privilegio sulla scheda (la prima consegna diceva «Maggiore»: corretto dopo la revisione).
4. **Nome del pulsante** (`it.ts`, `en.ts`, `AlchemistModal.tsx`): la nota cita `survival.addBuff` («+Bonus» / «+Buff») e, sulla scheda del telefono, `mobileSheet.addBuff` («Aggiungi bonus personalizzato» / «Add Custom Buff»).
5. **Solo Ricordare Conoscenza** (`effectDescribe.ts`, chiave `effects.onlyRecallKnowledge`): la riga «Tutte le abilità» di Cognitivo e Cuore di Drake dice «(solo per Ricordare Conoscenza)» al posto di «(situazionale)», sulla carta e nell'anteprima della libreria.
6. **Grado dell'abilità del Cognitivo** (`recalcEffects.ts`, `sheetStats.ts`, `types/character.ts`): il buff di competenza porta `grantsTrained` e `calculateSkills` mostra «addestrato» finché la carta è accesa. `character.skills` non viene toccato.

Punto 5, verifica sul JSON: tra le regole `FlatModifier` delle voci della libreria, con il predicato `action:recall-knowledge` da solo ci sono Cognitivo (Inferiore, Moderato, Superiore, Maggiore: +1/+2/+3/+4 oggetto) e Cuore di Drake (stessi quattro gradi: -1). Nessun'altra riga di queste otto voci è limitata (bonus alle cinque abilità, malus, CA, Percezione e TS sono sempre attivi). *Discern Secrets* ha un predicato con tre azioni e resta «(situazionale)».

Frasi delle `description`:
- Cognitivo: «+N item bonus to Arcana, Crafting, Lore, Occultism, and Society checks and all checks to Recall Knowledge»; «You become trained in one skill, chosen at creation» (Maggiore).
- Cuore di Drake: «-1 penalty to Will saves, Reflex saves, and all skill checks to Recall Knowledge».

**Altri lettori controllati:** il grado mostrato esce da `calculateSkills` e lo leggono `CombatColumn`, i pallini del mobile, `SkillActionsModal` (dai due `setSkillActionsModal` di `DesktopCharacterLayout`: le azioni da addestrato diventano usabili, come da regola) e `printSheet`. Chi legge `character.skills` direttamente non cambia (vedi «Visto di passaggio»). Il buff `proficiency` del Teatrale non ha il segno. `describeActiveEffect` / `previewEffect`: carta e libreria, stesso testo.

`docs/MAPPA-APP.md` (§2.5): aggiunta la riga sul grado concesso da un effetto.

**Dopo la revisione della PR #745** (richiesta del coordinatore):
- **B1**: la nota del modale dice «Scoperta di Campo Superiore del mutagenista».
- **F1** (preesistente): Greater Field Discovery aveva due rese. Ora è «Scoperta di Campo Superiore» ovunque: `classFeatureNamesIt.ts` (la voce «(Scelta)» e quella del Tossicologo), `classFeatureDescriptionsIt/alchemist.ts` (i quattro titoli del 13° nelle descrizioni dei campi di ricerca), `classSpecializationDescriptionsIt.ts` (gli stessi quattro). Aggiunta la voce in `docs/GLOSSARIO-IT.md`. In `translations.ts` e nei JSON di `data/i18n` nessuna occorrenza. I report passati (`docs/ux-reports`, `docs/report/lotto-d2-descrizioni.md`) restano com'erano.

## Comandi eseguiti

- `npm run generate:pf2e-data`: ok.
- `npx vitest run` sui test dell'area (68 file, `maxForks=2`): 1221 test verdi.
- `AlchemistModal.qaNotes.dom` insieme a `HpPopoverPhone.dom` e `DesktopCharacterLayout.level.dom` in un solo fork (lo stub di `matchMedia` non resta agli altri): 64 test verdi.
- `npx vitest run` su `alchemistModal.css`, `variabiliCss`, `contrastoCss`, `soglieMedia`, `classiCondiviseModali`: 176 test verdi.
- Seconda consegna (pulsanti dell'Alchimia Rapida): `AlchemistModal.qaNotes.dom`, `AlchemistModal.dailyHint.dom`, `alchemistModal.css`, `classiCondiviseModali`, `alchemistFixes` verdi; `npx eslint` sui due file toccati e `npx tsc -b` puliti.
- `npx tsc -b`: pulito.
- `npm run lint`: 0 errori, 60 avvisi; `npx eslint` sui file di codice toccati: nessun avviso.
- test:guardie: non lanciato, il brief lo vieta sul PC (lo fa la CI). Non lanciati neanche `check:delegato`, suite completa, audit e build.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe nelle due lingue: sì.
3. Nomi inglesi nell'interfaccia italiana: nessuno aggiunto; resta «Mutagen Lore» sulla carta (vedi «Visto di passaggio»).
4. Slug e `_id`: n.a., nessun rilevatore di talenti o oggetti nuovo.
5. Livello: il grado segue il buff, che il ricalcolo rifà da zero; provati carta accesa e spenta e Competenza senza livello.
6. Righe inerti nel pannello situazionale: n.a., nessuna riga aggiunta.
7. Dati calcolati non salvati: sì, `character.skills` resta uguale (test).
8. Desktop e mobile: sì per codice (stessa riga calcolata); la vista è da ricontrollare nel browser.
9. Doppia applicazione: nessun numero cambia.
10. Il report dice quello che fa il codice: sì, voci della libreria contate con uno script sui JSON.
11. Regola e `description`: sì, frasi sopra; la durata della fiala segue la scelta già scritta in MAPPA-APP (Foundry e AoN).
12. Advisor: sì.
13. Estensione ad altri oggetti: sì, le otto voci del punto 5 sono elencate e coperte una a una dal test.
14. Test di tutta l'area: sì, 68 file trovati con grep.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: n.a., nessuna chiave o riga nuova.

## Test visti rossi prima del fix

- `AlchemistModal.qaNotes.dom.test.tsx` › «la fiala di campo sopprime lo svantaggio per 1 minuto…», «il Juggernaut si chiama col suo nome…», «cita il pulsante con il suo nome…»
- `mutagens.test.ts` › «Cognitivo e Cuore di Drake: la carta dice che il modificatore alle abilità vale solo per Ricordare Conoscenza, in ogni grado», «l'abilità scelta si vede addestrata finché la carta è accesa, senza salvare nulla»
- `alchemistModal.css.test.ts` › «il modale definisce il colore del bordo che il pulsante usa», «due pulsanti vicini non si toccano»
- `AlchemistModal.qaNotes.dom.test.tsx` › «tutti i pulsanti della Panoramica hanno lo stile con il bordo (Alchimia Rapida e Formulario compresi)»
- Dopo la revisione: `classFeatureDescriptionsIt.test.ts` › «Greater Field Discovery ha una sola resa italiana: «Scoperta di Campo Superiore»» e `AlchemistModal.qaNotes.dom` › «il Juggernaut si chiama col suo nome e la scoperta con quello del privilegio»

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `alchemist-modal.css` perché riguardano solo il modale dell'Alchimista.
- Elementi toccati: `.alchemist-modal-content` (variabile), `.alchemist-modal-content .effect-ally-renew-btn` (margine destro), tutti i pulsanti della Panoramica del modale (mutageni, Fiale Versatili, Alchimia Rapida, Formulario).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.effect-ally-renew-btn` nel modale | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

## Da ricontrollare nel browser

Fixture di tutte le righe: `scripts/qa/fixtures/Q17a-alchimista-bombe-L12.json` (Mutagenista di 12°, Intelligenza 20). Ogni riga a 1440 e 375, in italiano e in inglese. «Modale» = clic sul nome della classe nella scheda.

1. **Durata della fiala.** Modale → Panoramica → riquadro «Fiale del campo». Atteso: «…di un mutageno che ti influenza per 1 minuto.» / «…currently affecting you for 1 minute.».
2. **Bordo dei pulsanti.** Modale → Panoramica → «Mutageni fisici» → spuntare «Mutageno Juggernaut attivo» (EN «Juggernaut Mutagen active…»). Atteso sotto la spunta, tre pulsanti con bordo blu di 1 px come sulla carta dell'effetto, che non si toccano né si sovrappongono (a 375 alti almeno 44 px, dentro il riquadro):
   - «PF temporanei del Mutagenista: di nuovo tra 10 round. È passato 1 minuto» / «Mutagenist temporary HP: again in 10 rounds. 1 minute has passed», attivo;
   - «Fiala di campo: non hai Fiale Versatili» / «Field vial: you have no Versatile Vials», spento e sbiadito (la fixture non ha la risorsa);
   - «Scoperta di Campo: ritira il TS su Tempra e chiudi il mutageno» / «Field Discovery: reroll the Fortitude save and end the mutagen», attivo.
3. **Juggernaut.** Stesso punto: la nota sotto le spunte inizia «Attivando il Mutageno Juggernaut…» e finisce «…solo con la Scoperta di Campo Superiore del mutagenista.». Linguetta Mutageni: «…Bestiale, Juggernaut e Argento Vivo…». «Colosso» non compare.
4. **Nome del pulsante.** Linguetta Mutageni. Atteso a 1440: «da «+Bonus» → Effetti» / «from “+Buff” → Effects»; a 375: «da «Aggiungi bonus personalizzato» → Effetti» / «from “Add Custom Buff” → Effects». È il nome del pulsante che si vede sulla scheda alla stessa larghezza.
5. **Ricordare Conoscenza.** «+Bonus» / «+Buff» (a 375 «Aggiungi bonus personalizzato» / «Add Custom Buff», anche per le righe 6 e 7) → Effetti → «Mutageno Cognitivo (Superiore)», abilità «Società». Atteso sulla carta: «+3 Oggetto Tutte le abilità (solo per Ricordare Conoscenza)» / «+3 Item All Skills (only to Recall Knowledge)»; le altre righe senza quella dicitura. Poi spegnere e accendere «Mutageno Cuore di Drake (Superiore)»: «-1 Tutte le abilità (solo per Ricordare Conoscenza)».
6. **Grado, Società.** Prima: Società +5, grado «N» (EN «U»). Accendere «Mutageno Cognitivo (Superiore)» con «Società»: +22, grado «A» (EN «T»); a 375, linguetta delle abilità, pallino A/T acceso. Spegnere la carta: di nuovo +5, «N»/«U».
7. **Grado, Conoscenza.** Stesso effetto con «Conoscenza»: compare la riga «Conoscenza (mutageno)» +22, grado «A»; spenta la carta la riga sparisce. Artigianato resta «A» e passa da +19 a +22 in entrambe le prove.

8. **Bordo dei pulsanti dell'Alchimia Rapida.** Prima caricare le fiale: a 1440 linguetta «Risorse» → «Carica risorse classe» (EN «Resources» → «Load Class Resources»); a 375 il riquadro Risorse sta nella linguetta «Equipaggiamento», sotto l'inventario. Poi Modale → Panoramica. Atteso, tutti con il bordo blu di 1 px, senza sovrapporsi e dentro il riquadro (a 375 alti almeno 44 px, le etichette lunghe vanno a capo dentro il pulsante):
   - «Aggiungi il Formulario vuoto all'inventario» / «Add the blank Formula Book to the inventory»;
   - «Fiale Versatili: 7 / 7», con «Alchimia Rapida: spendi 1 fiala» / «Quick Alchemy: spend 1 vial» e «Doppia Miscela: spendi 2 fiale» / «Double Brew: spend 2 vials» attivi;
   - «Crea ×1 (spende 1 fiala)» e «Crea ×2 (spende 2 fiale)» / «Create ×1 (spends 1 vial)», «Create ×2 (spends 2 vials)», spenti e sbiaditi (nessuna formula scelta);
   - «Fiala Rapida (gratis: …)» / «Quick Vial (free: …)», attivo;
   - «10 min di esplorazione: +3 fiale» / «10 min exploration: +3 vials», spento; dopo «spendi 1 fiala» (6 / 7) diventa attivo.
   - Premere «Fiala Rapida»: compare «Scarta gli oggetti di Alchimia Rapida (1): …» / «Discard Quick Alchemy items (1): …», con lo stesso bordo.

9. **Nome della Scoperta di Campo Superiore.** Solo in italiano (EN invariato: «Greater Field Discovery (Mutagenist)»). Portare la fixture al 13° (livello, in alto nella scheda) e aprire il privilegio di 13° fra i privilegi di classe. Atteso: titolo «Scoperta di Campo Superiore (Mutagenista)». Poi aprire la descrizione del campo di ricerca (privilegio «Mutagenista», o la scelta del campo nel pianificatore): il paragrafo del 13° inizia «Scoperta di Campo Superiore (13°)». La parola «Maggiore» non compare in nessuno dei due.

## Non verificato

- Nessuna prova nel browser (la fa il QA): aspetto dei pulsanti, a capo, altezze.
- Il nome sul telefono (punto 4) segue la larghezza `< 768 px`, come la scheda del telefono.

## Visto di passaggio

- La carta del Cognitivo con «Conoscenza» dice «+14 Competenza Mutagen Lore» in italiano (già nel report QA n264-V, fuori lista 1): `selectorLabel` in `effectDescribe.ts` non ha il nome italiano di `skill-mutagen-lore` (quello della riga sta in `sheetStats.ts`). Assegnato a un'altra sessione.
- Il grado concesso dal Cognitivo si vede sulle righe delle abilità, ma chi legge `character.skills` (prerequisiti, Medicina nel riposo) non lo conta, come prima.
- La fonte della resistenza al veleno del Tossicologo (`recalcDefenses.ts`) diceva «Scoperta del Campo (Tossicologo)»: corretta in questa PR, su richiesta del coordinatore, in «Scoperta di Campo (Tossicologo)», come il privilegio. In `src` non compariva altrove. Test in `alchemistFixes.test.ts`, visto rosso prima.

## Decisioni

- **«Ricordare Conoscenza», non «Rievocare Conoscenze»** (brief): è il nome del glossario e di tutta l'app.
- **Bordo blu come sulla carta**: gli altri pulsanti nel corpo della Panoramica non avevano bordo, quindi ho allineato i pulsanti allo stesso comando sulla carta, e poi a questo stile anche gli altri.
- **Anche «Aggiungi il Formulario»**: non è Alchimia Rapida, ma era l'ultimo pulsante nudo della Panoramica.
- **«Scoperta di Campo Superiore»** per Greater Field Discovery, ovunque (decisione del coordinatore 2026-12-13, in `docs/GLOSSARIO-IT.md`).
- **Due nomi per il pulsante** (punto 4): sulla scheda del telefono si chiama in un altro modo, e la nota segue la larghezza.

## Advisor

Due consultazioni. Prima del codice: termine dal glossario, segno separato per distinguere Cognitivo da Teatrale, grado solo sulla riga calcolata. Prima della PR: ricetta 2 con le etichette calcolate sulla fixture, stub di `matchMedia` al posto del mock del modulo, precisazioni nel report.

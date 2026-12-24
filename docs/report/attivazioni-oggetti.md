# Attivazioni degli oggetti Foundry nella scheda

## Esito
Fatto (parser + sezione «Attivazioni degli oggetti» nella scheda equipaggiamento + descrizione italiana della Mantis Plate). Branch `claude/exciting-kapitsa-b77a31`, PR in bozza verso `lavoro/migliorie-6`.

## File e comportamento
- `src/utils/itemActivations.ts` (nuovo, puro): `parseItemActivations(rawEn, rawIt?)` legge «Activate—Nome» / «Attivazione—Nome»: costo (1/2/3, reazione, gratuita, minuti/ore, 1–3 azioni), tratti, Frequenza, Innesco, Requisiti, Effetto (senza «Craft Requirements»), danni `@Damage` (formula + tipo, per numero di azioni se il paragrafo comincia col glifo), prove `@Check` (tipo, CD, base) e Colpo («se colpisci»). Con la description italiana i testi vengono dall'italiano, costo/tratti/danni/prove dall'originale (se il numero di attivazioni coincide). `collectActiveItemActivations`: solo oggetti in uso (tratto investito → investito; altrimenti indossato, impugnato o armatura/scudo in uso); personalizzati esclusi.
- `src/components/desktop/ItemActivationsSection.tsx` (nuovo) agganciato in `GearPanel.tsx` sotto «Indossato» (stesso pannello su desktop e mobile). Stile `custom-item-activations`; danni cliccabili con `DamageFormula`/icona del tipo → `rollDice`; prove base: «Fallimento critico ×2» e «Successo: metà»; Riflessi/Tempra/Volontà: chip con la CD (le tira il bersaglio); prova secca: pulsante 1d20. Colpo: etichetta «se colpisci». Nessuna riga nel pannello situazionale, nessuna azione sempre attiva. «Cast a Spell» (bastoni, bacchette) nascosto.
- Traduzione Mantis Plate: nome e descrizione italiana ESISTONO già (`equipment.it.json` names; `equipment-combat.it.json` descriptions, per `_id`); un mio duplicato è stato rimosso e il parser è provato sulla descrizione esistente («Bracciali a Mandibola»).
- Tiri salvezza (precisazione utente): Riflessi/Tempra/Volontà li tira il bersaglio → solo informazione «TS Riflessi base, CD 30», con `targetRolls` sul testo dell'effetto; il giocatore tira solo il danno. `checkRoller()` distingue 'target' (salvezze) da 'bearer' (prova secca → pulsante 1d20; abilità/Percezione → solo CD), con test.
- `src/i18n/en.ts`, `it.ts`: chiavi `itemAct.*`. `src/styles/item-activations.css` (nuovo).

## Comandi eseguiti
- `npx vitest run src/utils/itemActivations.test.ts src/components/desktop/GearPanel* --poolOptions.forks.maxForks=2`: 4 file, 35 test verdi (itemActivations: 20 test, incluso il censimento su tutto l'equipaggiamento).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- Dev server dal worktree (porta 5182), provato nel browser integrato, poi fermato.

## Correzioni dalla revisione (PR #130)
1. Lingua: `collectActiveItemActivations(character, lookup, language)` usa il testo italiano solo con `it` (test EN/IT sulla Mantis Plate).
2. Costo con più glifi: `costOptions`/`costRange` («1 to 3» → «1–3 azioni»; «1 or 2», «r or a», «F or 1» → scelta con icone); test su midday-lantern-greater, fleshgem-earthspeaker, limitless-power, horned-hand-rests, dirt-sea-in-a-jar, fungal-armor, golden-liberators-feather.
3. `doubleDamageFormula` di `diceFormula.ts` al posto di `doubledDice`; test Sparkblade `(2d4+4)[electricity]` base: «Fallimento critico ×2» = 4d4+8.
4. Etichette delle prove con `checkTypeName` («Atletica»); in italiano la prova secca è «tiro puro» (glossario).
5. «persistent fire» → «fuoco persistente» con `localizeSpellDamage`.
6. CSS: titolo con `inventory-section`/`section-header` come «Indossato»/«Pronto»; classi proprie `item-activation*` in `item-activations.css` (nessuna dipendenza da `custom-item-modal.css`); riga in CSS-MAPPA. Nota: i test leggevano solo la cartella principale dell'equipaggiamento; ora anche le sottocartelle (come il loader).

## Copertura (censimento sui JSON di equipaggiamento, EN, sottocartelle comprese)
- 4234 oggetti con «Activate»: tutti letti (0 senza attivazione riconosciuta), 4994 attivazioni.
- 782 attivazioni con danni tirabili; 75 con Colpo; 765 senza costo in azioni riconosciuto (quasi tutte «Cast a Spell», nascoste nell'interfaccia); 9 con effetto vuoto.
- Non letti/limiti: formule che dipendono dal personaggio (`@actor.level`, `floor(...)`) restano solo testo; prove di abilità/percezione e salvezze mostrano solo la CD (il tiro è del bersaglio o non c'è bonus calcolabile qui); 348 oggetti con più attivazioni hanno almeno una attivazione senza nome (si mostra «Attivazione»); niente contatore di usi per le attivazioni ufficiali.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in `item-activations.css` (file nuovo, importato dal componente) perché le classi sono nuove e solo di questa sezione; riusate `custom-item-activations` e `custom-item-activation`.
- Elementi toccati: `.item-activations-section`, `.item-activation-rolls`, `.item-activation-roll`, `.item-activation-chip` (scheda → Equipaggiamento).
| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .item-activations-section | assente | non misurato (pane piccolo) | assente | 343×(auto), nessun overflow orizzontale (scrollWidth 375) |

## Da ricontrollare nel browser
- Scheda → Equipaggiamento con un oggetto investito che ha attivazione (Mantis Plate, Anello dell'Ariete, Mantello Elfico): sezione sotto «Indossato», a 1440 e 375 px.
- Clic su «6d6»: si apre il tiro con etichetta «Bracciali a Mandibola — Danni»; i pulsanti «Fallimento critico ×2» e «Successo: metà».
- Togliendo l'investitura l'oggetto sparisce dalla sezione.
- Tratti inglesi non tradotti (es. «Interact»).

## Non verificato
- Suite completa, test isolati, audit effetti, build: demandati alla CI della PR.
- Larghezza a 1440 px non misurata.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato hook: fidarsi dello screenshot dopo un Edit senza `curl` sul sorgente servito → riavviare Vite e verificare col `curl` (lezione già in LEZIONI-AGENTI.md, ripetuta: il `.tsx` servito era vecchio dopo l'Edit).
- Candidato strumento: i dati Foundry cambiano il formato delle etichette (EN/IT) tra gli oggetti → il censimento nel test `itemActivations.test.ts` segnala una regressione del parser su tutto l'equipaggiamento.

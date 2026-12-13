# sf2-toggle-residui: spunte residue dell'audit toggle

## Esito
Fatto (punti 1 e 2); punto 3 non costruito per istruzione (la scheda non mostra il Soffio). Branch `lavoro/sf2-toggle-residui` (base `lavoro/seguiti-finali-2`), un commit per punto. Nessun push.

## File e comportamento
1. **Undersea Privateer** (`src/utils/underseaPrivateer.ts` nuovo, `strikeData.ts`, `WeaponsPanel.tsx`, i18n `weapons.underseaPrivateerCritSpec`).
   - Frase implementata (Dedizione, liv. 2; Lost Omens: Hellfire Dispatches, p. «Undersea Privateer Dedication»): «If you're at least an expert in the weapon you're using when fighting in or underwater, you get the critical specialization effect of that weapon when you get a critical hit with it.»
   - Una spunta di personaggio (`self:effect:undersea-privateer`, come Ranger e Bardo), mai sempre attiva; la riga compare **solo sulle armi in cui sei esperto** (grado >= 4 con `getWeaponProficiencyRankForWeapon`, familiarità inclusa). Con spunta accesa l'effetto entra in `critSpecEffect` (testo del gruppo dell'arma), non in `critSpecEnabled` (che resta quello dei Monaci/Comandante/Innovazione).
   - Talento riconosciuto per slug e `_id` (`VKpPMt0W3eVGnjB3`) tramite `getEffectiveFeats` (sotto il livello 2 la voce resta nella scheda ma non conta).
   - Le tre righe di spunta (Ranger, Bardo, Corsaro) ora sono rese da un piccolo array in `WeaponsPanel.tsx`, così lo `style` statico esistente non è copiato una terza volta (nessun CSS toccato).
   - Casi limite testati (`underseaPrivateer.test.ts`): esperto+on, esperto+off, solo addestrato (Mago, spada lunga) con spunta rimasta accesa, senza talento con spunta accesa, livello 1, Colpo reale via `getStrikeLine` (testo presente, `critSpecEnabled` falso).
   - Decisione: vale anche per i Colpi senz'armi (stessa scala del Comandante); la regola dice «arma che usi».
2. **Agile Hand** (`situationalEffects.ts`, i18n `situational.agileHandCritFail`).
   - Frase: «you take a -2 penalty to your Thievery check. If you critically fail, the spell ends and you can't use this modification again for 24 hours.»
   - Verifica dello stato attuale: il percorso generico offriva già la spunta -2 su `skill-thievery` con le condizioni `action:disable-a-device` / `action:pick-a-lock` (sonda nel test). Mancava il promemoria del fallimento critico (regola `Note`) e l'esclusione dall'iniziativa tirata con Furto. Aggiunti in `decorateAgileHandTick` (solo `reminderKey` + `excludeSelectors: ['initiative']` sulla FlatModifier del talento, slug o `_id`).
   - La scelta al lancio `spell-trickster:agile-hand` ha una sola suboption (`listFeatDailyPicks` non la offre: serve >= 2 opzioni) e nessuna barra di lancio la legge: la spunta sul tiro è la conferma del giocatore. **Dichiarato al coordinatore**: la spunta compare con il solo talento, non «solo con la scelta attiva», perché la scelta non è attivabile da nessuna parte.
   - Casi limite testati (`agileHand.test.ts`): -2 senza tipo, solo Furto (non Atletica/Percezione), non sull'iniziativa, slug e `_id`, senza talento / talento sopra il livello, promemoria presente una volta sola.
3. **Inhale, Exhale (Draghetto 5)**: verificato che la scheda **non** mostra il danno del Soffio (la description di `dragonet-breath` ha solo `@Damage[(ceil(@actor.level/2))d4[…]]` in linea, reso come testo statico da `pf2eAnnotationParser.ts`; nessun modulo lo calcola o lo tira). Non costruito. Nota di regola: il dado in più vale solo per Homing Drake (acido), House Drake (mentale) e Tidepool (fuoco); Fey e Pearl non fanno danno. Riga audit aggiornata col motivo.
4. `situationalToggleCoverage.audit.test.ts`: righe `undersea-privateer`, `agile-hand|spell-trickster`, `agile-hand|agile-hand-penalty` riclassificate come «gestito altrove» (con file), `inhale-exhale` resta «da implementare (alta)» con motivo aggiornato.

File fuori dall'elenco del brief: `src/utils/underseaPrivateer.ts` e `underseaPrivateer.test.ts`, `agileHand.test.ts` (nuovi; da includere in `--allow`).

## Comandi eseguiti (con risultato)
- `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run` (3 fork) su `underseaPrivateer.test.ts`, `agileHand.test.ts`, `archetypeLabels.test.ts`, `situationalToggleCoverage.audit.test.ts`: verdi.
- Vedi in fondo per tsc, eslint e check:delegato.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda → pannello armi di un Guerriero (o altra classe esperta nell'arma) con Dedizione Corsaro Sottomarino liv. >= 2: sotto l'arma compare la spunta «Specializzazione critica in acqua o sott'acqua (Corsaro Sottomarino, arma in cui sei esperto)»; accendendola compare la riga con l'effetto del gruppo dell'arma. 1440 e 375 px (la riga usa le stesse classi di Ranger e Bardo).
- Su un'arma in cui il personaggio è solo addestrato la riga non compare.
- Scheda di un Mago con Mano Agile (liv. >= 4): tiro di Furto → spunta «Mano Agile -2»; armata mostra il promemoria del fallimento critico; sull'iniziativa con Furto non compare.

## Non verificato
- Nessuna prova nel browser (non autorizzato). `printStrikes.ts` (fuori area) legge da `strikeData`: la stampa dovrebbe ereditare `critSpecEffect`, non controllato.
- Test di integrazione su un personaggio con proficienza di arma «familiarità»: coperto solo dalla funzione del rango.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: righe `KNOWN_MISSING` dell'audit che il percorso generico copre già (Agile Hand: la spunta c'era, l'audit la diceva mancante) → un controllo che, per ogni riga «da implementare», verifichi con `listOptionalRollModifiers` se esiste già un tick con quell'id feat.

## Advisor
Consultato prima di scegliere l'approccio. Seguito: punto 3 per primo e solo lettura; helper per arma con grado dal rango, riga solo sulle armi esperte, `critSpecEffect` e non `critSpecEnabled`, riga resa da array per non triplicare lo `style`; per Agile Hand prima la sonda dello stato attuale (il tick c'era già), promemoria come `reminderKey`, nessuna barra di lancio costruita e dichiarata al coordinatore.

# sf2-soffio-draghetto: Soffio del Draghetto tirabile, Inspira Espira!, «Muoversi»

## Esito
Fatto (punti 1, 2, 3). Branch `lavoro/sf2-soffio-draghetto` (base `lavoro/seguiti-finali-2`), un commit per punto, nessun push.

## File e comportamento
3. **«Muoversi»** (commit fabcdc56e): `championBlessingSystem.ts` (due testi, Paragone della Rapidità) e `clericReminders.ts` (promemoria del Chierico) usano «Muoversi» al posto di «Falcata» (GLOSSARIO-IT:110). Nessun test controllava quel testo.
1. **Soffio del Draghetto** (Dragonet Breath, talento 1).
   - Analisi: nessun sistema esistente rende tirabile il `@Damage` in linea di un TALENTO (le azioni da talento in `ActionsPanel` sono descrizione). Esistono solo carte di classe con `rollDice`: Soffio dell'Ira del Barbaro (`BarbarianBlastCards` + `barbarianRageBlasts.ts`), impulsi, esplosioni psichiche, incantesimi. Riuso lo schema del Soffio dell'Ira: util pura + carta con tre tasti (TS fallito, fallimento critico doppio, successo dimezzato).
   - `src/utils/dragonetBreath.ts` (nuovo): eredità da `heritageId` (slug o `_id`), dado `ceil(livello/2)d4`, tipo, TS, CD, forma e lunghezza, variante sott'acqua. `src/components/desktop/DragonetBreathCard.tsx` (nuovo) è montata in `ActionsPanel` **subito sotto la riga «Dragonet Breath»** della griglia (il talento compare come azione virtuale, `characterActions.ts` sezione 5: `grid-column: 1 / -1` la fa occupare tutta la larghezza), quindi non duplica quella riga ma la completa. Nessuno stato salvato, nessun file del ricalcolo.
   - Correttivo di revisione (2 medie, 5 basse): (M1) l'eredità vale prima da `heritageId` se è una delle cinque eredità da draghetto (impostano `dragonet-heritage`, e la ChoiceSet del talento ha `nor: dragonet-heritage`: non viene chiesta), solo in alternativa dalla scelta del talento (`choiceMap.dragonetHeritage`, slug o `_id`, per un'eredità versatile come Nephilim); (M2) i tre tasti di danno non spengono più Inspira, Espira!: un soffio ad area si tira per più bersagli, ognuno con il dado in più; la spunta si spegne con il tasto esplicito «Soffio usato» (tira anche l'attesa 1d4), come il tasto «usato» delle carte del Barbaro (nessun altro schema tira una volta e mostra più esiti); (B3) `getInvalidAncestryFeats`: un draghetto che passa a Umano non ha più Soffio né riga; (B4) per Fey e Pearl l'etichetta dice solo +1,5 m; (B5) «Stupefatto» nei commenti; (B6) House Drake: «conta come argento per le debolezze» (`countsAsSilver`); (B7) test ripuliti.
   - Divergenza da Foundry (annotata): la CD del Soffio è `max(CD di classe, CD incantesimi di classe e di dedica)`; non considera le CD degli incantesimi innati e dei focus, che Foundry include nella «spell DC, whichever is higher».
   - Regole (Lost Omens 21 Draconic Codex, «Dragonet Breath», talento 1; la description Foundry è identica sul punto):
     - CD: «the DC is your class DC or spell DC, whichever is higher». Calcolata come `max(CD di classe, CD incantesimi)`; la CD incantesimi conta solo se la classe lancia (`isSpellcasterClass`) o c'è una voce di dedica: il blocco `spellcasting` vuoto di un non incantatore non conta.
     - Frequenza: «After you use Dragonet Breath, you can't use it again for 1d4 rounds» → testo + tasto «Soffio usato» che tira 1d4 (nessuno stato salvato per l'attesa).
     - Danno: «At 3rd level and every 2 levels thereafter, the damage increases by 1d4» = `(ceil(@actor.level/2))d4`: 1d4 (liv 1), 3d4 (5 e 6), 10d4 (20).
     - Fey (cono 4,5 m, TS Tempra non base, Stupefatto 1 per 1 round) e Pearl (cono 4,5 m, fortuna/sfortuna, TS Volontà non base): nessun danno, solo il testo. Homing: linea 9 m acido, TS Riflessi base. House: cono 4,5 m mentale, TS Volontà **base** (il libro dice «basic Will save»; il dato Foundry non marca `basic`: vale il libro). Tidepool: linea 4,5 m fuoco, TS Riflessi base; sott'acqua il Soffio prende il tratto acqua e diventa un cono di 6 m, il danno resta fuoco (mostrato come testo, nessuno stato «sott'acqua»).
   - In inglese le distanze restano in piedi, in italiano in metri (`formatDistance`).
   - Nomi italiani già esistenti in `translations.ts`: Soffio del Draghetto, Inspira Espira!, Draghetto Fatato, Drake Messaggero, Drake Domestico, Draghetto Perlato, Draghetto delle Pozze di Marea. Nessun termine nuovo (Stupefatto da GLOSSARIO-IT).
   - Chiavi i18n nuove `dragonet.*` in en e it.
2. **Inspira, Espira!** (Inhale, Exhale!, talento 5).
   - Frase: «add 5 feet to the length of the cone or line. If your breath deals damage, you also deal one additional die of damage.»
   - Spunta di personaggio `self:effect:inhale-exhale` (non l'opzione nuda del talento: niente gruppo duplicato nel pannello situazionale) sulla carta. Con la spunta: +5 ft (+1,5 m) a TUTTI i draghetti (la description dà cono 6 m a Fey/House/Pearl, linea 10,5 m Homing, linea 6 m o cono 7,5 m Tidepool), +1 dado solo a Homing, House e Tidepool.
   - È legata a un solo Soffio: si spegne con il tasto «Soffio usato» (`spendInhaleExhale`, modello `spendSingleUseStrikeToggles`: spegne e ricalcola), non con i tiri di danno, così più bersagli tirano tutti con il dado in più. Senza `onCharacterUpdate` la carta tira ma non offre la spunta.
   - Riga audit `inhale-exhale` passata a «gestito altrove» con il file.
4. **File fuori dall'elenco del brief** (autorizzati dal coordinatore o necessari): `ActionsPanel.tsx` (autorizzato), `DesktopCharacterLayout.tsx` (due righe: prop `onCharacterUpdate` ai due montaggi di `ActionsPanel`), `src/styles/desktop.css` (regole `.dragonet-breath-*`; le classi `.rage-*` stanno in `barbarian-modal.css`, caricato solo con il modale del Barbaro), nuovi `dragonetBreath.ts`, `dragonetBreath.test.ts`, `DragonetBreathCard.tsx`, `DragonetBreathCard.test.tsx`.

## Comandi eseguiti (con risultato)
- `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run` (3 fork): `dragonetBreath.test.ts` (17), `DragonetBreathCard.test.tsx` (5), `situationalToggleCoverage.audit.test.ts`, `italianMetersSr4a.test.tsx`, `championBlessings.test.ts`, `clericReminders.test.ts`: verdi.
- Dopo il correttivo: `dragonetBreath.test.ts` + `DragonetBreathCard.test.tsx` 28 test verdi; audit `situationalToggleCoverage.audit.test.ts` verde; `npx tsc -b` 0 errori; eslint 0 problemi sui file toccati; `check:delegato --base lavoro/seguiti-finali-2` VERDE (esiti riportati dall'ultima esecuzione, vedi messaggio al coordinatore).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `desktop.css` perché `.actions-panel` (la sezione che contiene la carta) è definito lì e le classi `.rage-*` di `barbarian-modal.css` non sono caricate nel pannello Azioni.
- Elementi toccati: `.dragonet-breath-card`, `.dragonet-breath-hint`, `.dragonet-breath-inhale`, `.dragonet-breath-buttons` (pannello Azioni della scheda).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .dragonet-breath-card | non presente | non misurato: nessun browser | non presente | non misurato: nessun browser |
| .dragonet-breath-buttons | non presente | non misurato: nessun browser | non presente | non misurato: nessun browser |
Elementi nuovi (nessun elemento esistente cambia): flex con `flex-wrap` e `gap`, nessuna larghezza fissa, quindi a 375 px i tasti vanno a capo.

## Da ricontrollare nel browser
- Scheda di un Draghetto (eredità Drake Messaggero, Soffio del Draghetto): scheda → Azioni → subito sotto la riga «Soffio del Draghetto» compare, a tutta larghezza della griglia, la carta «Soffio del Draghetto · Drake Messaggero» con dado, tipo, linea 9 m, TS Riflessi base e CD. 1440 e 375 px (i tasti vanno a capo, nessuno scroll orizzontale).
- I tre tasti di danno aprono il lancio dadi (acido; critico doppio; dimezzato).
- Con il talento Inspira, Espira! (liv 5): la spunta compare sulla carta; accesa mostra +1 dado e linea 10,5 m; i tiri di danno ripetuti la lasciano accesa; «Soffio usato» tira l'attesa 1d4 e la spegne.
- Drake Domestico: riga «Conta come argento per le debolezze».
- Draghetto Fatato / Perlato: nessun tasto di danno, solo «Soffio usato» (1d4) e il testo dell'effetto; la spunta dice solo +1,5 m. Draghetto delle Pozze di Marea: riga «sott'acqua».
- Personaggio senza eredità da draghetto ma con il talento: la carta chiede di sceglierla.

## Non verificato
- Nessuna prova nel browser (non autorizzato); misure CSS non prese. Non provata la carta nel layout mobile della scheda (lo stesso `ActionsPanel` è montato nei due layout di `DesktopCharacterLayout`).
- La carta compare solo se la riga «Dragonet Breath» è visibile: un filtro di costo/categoria o la ricerca che la nasconde nasconde anche la carta (voluto: sta sotto la sua riga).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/qa-browser-5.md — `createEmptyCharacter()` ha un blocco `spellcasting` con competenza `trained` anche per un non incantatore: per sapere se la classe lancia usare `isSpellcasterClass(classId)`, non il blocco.
- Candidato strumento: classi CSS di un componente che stanno in un `*-modal.css` ma sono riusate fuori dal modale (`rage-*`) → un controllo che segnali classi usate in un `.tsx` definite solo in un CSS importato da un altro componente (è il controllo 4 di CSS-MAPPA §4).

## Advisor
Consultato prima di scegliere l'approccio. Seguito: regole dalla description e dal libro (Inspira, Espira! +1,5 m a tutti, dado solo ai tre con danno; Tidepool sott'acqua resta fuoco con tratto acqua; House base secondo il libro), chiave `self:effect:` e non l'opzione nuda, funzione pura di spesa dopo il tiro con la formula calcolata prima, CD con `isSpellcasterClass` e non con il blocco `spellcasting`, distanze con `formatDistance`, CSS verificato (le classi `.rage-*` non erano caricate) e dichiarato, test di guardia sulla formula nella description.

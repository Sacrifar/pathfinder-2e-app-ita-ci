# Seguiti buff 3: seguiti minori di buff e debuff (brief comune)

Richiesta utente 2026-11-13: "Fix i minori, cerchiamo di non lasciarci roba indietro". Branch del coordinatore `fix/seguiti-buff-3` (da main `d1ad2b79`). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`, unico destinatario di report e domande.

## Regole comuni (tutti i lotti)
- Leggi prima `docs/DELEGA.md` e `docs/LEZIONI-AGENTI.md`; alla fine aggiungi a LEZIONI-AGENTI una riga per ogni ostacolo nuovo.
- Worktree dedicato nato da `fix/seguiti-buff-3`: `npm install` all'inizio; commit sul tuo branch ammessi, niente push.
- Regole PF2e già decise: bonus/penalità dello stesso tipo non si sommano (vale il migliore / la peggiore); effetti con predicato solo situazionali (spunta), mai sempre attivi; nel pannello situazionale solo voci che lì si attivano. Leggi la `description` completa nel JSON prima di implementare; manuali in `C:\Users\sacri\Desktop\Pathfinder_RPG\Pathfinder\Manuali txt` (grep + lettura parziale).
- Ogni punto di logica ha un test (ingresso → risultato atteso). Se un punto risulta non essere un difetto, chiudilo nel report col motivo (e con un test che fissi il comportamento, se ha senso).
- Modifica solo i file del tuo lotto; se serve altro, chiedi al coordinatore. Nuove stringhe UI in `src/i18n/en.ts` e `it.ts`.
- Fine: `npm run check:delegato -- --base fix/seguiti-buff-3` verde; report `docs/report-fix/seguiti-buff-3-<lotto>.md` committato (esito per punto, causa, file, comandi e risultati, cosa NON è verificato, righe "Da ricontrollare nel browser"); poi un messaggio breve al coordinatore con branch e commit.
- Lista dei passi aggiornata (`update_plan`) a ogni passo. Se il budget finisce: report parziale e messaggio SUBITO al coordinatore.

## Lotto T: condizioni
File: `src/utils/conditionModifiers.ts`, `src/components/desktop/ActiveConditions.tsx`, `ConditionBrowser.tsx`, il file che definisce `conditionNameTranslations`, loro test; `src/data/pf2e-loader.ts` solo per la parte condizioni (righe ~990-1010).
1. Privo di sensi concede Prono: quando togli Privo di sensi, Prono deve RESTARE (in Foundry il Prono concesso ha `onDeleteActions: { grantee: "detach" }`), mentre Impreparato e Accecato concessi spariscono. Oggi le concesse non entrano in `character.conditions` (vengono solo calcolate): decidi il modo più pulito (es. alla rimozione di Privo di sensi aggiungere Prono come condizione esplicita). Prova: Privo di sensi → tolto → resta Prono (CA −2, attacco −2).
2. Le condizioni concesse non si vedono nell'interfaccia: mostrarle in `ActiveConditions` come voci derivate (es. "Prono (da Privo di sensi)"), non rimovibili da sole, in italiano. Prova di componente.
3. `conditionNameTranslations` letto con `in`/indice semplice: usare `Object.hasOwn` (chiavi come `constructor`/`toString` non devono restituire funzioni). Prova: `toString` → nessuna traduzione.

## Lotto U: incantesimi (righe e pannelli)
File: `src/components/desktop/SpellsPanel.tsx`, `SpellRow.tsx`, `PsychicAmpPanel.tsx`, loro test; utilità degli innati se serve.
1. `PsychicAmpPanel.tsx:71` mostra il danno senza `resolveSpellDamage` (niente Psiche scatenata / buff / condizioni come nelle righe): allinearlo alla riga.
2. Azioni della variante (1/2/3) condivise tra la riga di classe e la riga innata dello stesso incantesimo (`SpellsPanel.tsx:856`, chiave di stato): cambiare le azioni su una riga non deve cambiare l'altra.
3. Innato Lancia Divina (Divine Lance) da retaggio Lucertoloide Makari: la striscia in cima alla sottotab innati mostra "Attacco +11 / CD 21", la finestra dadi "+10 / CD 20". Trova quale dei due è giusto (competenza/caratteristica degli innati: Car per gli innati di stirpe, competenza addestrata o pari alla più alta di classe secondo le regole) e allinea l'altro. Prova con un personaggio di prova.

## Lotto V: impulsi del Cinetista
File: `src/components/desktop/ImpulsePanel.tsx`, `src/utils/impulseRollModifiers.ts`, loro test.
1. I buff ai danni (es. +1 di stato) vengono sommati anche agli impulsi che curano (cura, non danno): non devono.
2. Riga "Attacco impulso": a 375 px i separatori "|" si sovrappongono alle cifre; la riga Cos + Prof + Oggetto non somma al valore della card. Allineare (CSS: leggi prima `docs/CSS-MAPPA.md`).
3. Pioggia di Rasoi (Rain of Razors): il tiro somma il danno piatto del terreno (+3/+4/+6, +7 con Consume Power a L14) ma la card mostra solo i dadi (es. 10d6+7 card contro +11 tiro: verifica quale è giusto secondo il testo) → card e tiro coerenti.

## Lotto X: danni e formule
File: `src/utils/damageBreakdown.ts`, `src/utils/pf2e-math.ts` (`simplifyFoundryFormula` ~riga 740), il codice della CA del Mortaio Leggero (Inventore, `InventorModal.tsx` o util collegata), loro test.
1. Indebolito (Enfeebled) e Ladro (racket Thief: Des ai danni con armi accurate in mischia): Indebolito si applica solo ai tiri basati sulla Forza; se il danno usa Des al posto di For non va applicato (e viceversa, se l'attacco accurato usa Des, niente Indebolito all'attacco). Verifica il comportamento attuale e correggi. Prova: Ladro con stocco, Indebolito 2 → danni senza −2.
2. `simplifyFoundryFormula`: formule con divisione che dà decimali o con valori negativi (es. Burning Demand ai livelli dispari: `floor(@actor.level/2)` e simili) danno risultati sbagliati. Prove con livelli pari/dispari e negativi.
3. CA del Mortaio Leggero calcolata senza condizioni: verifica nelle regole se le condizioni del personaggio si applicano alla CA del mortaio (oggetto separato). Se no, chiudi con un test che fissa il comportamento; se sì, correggi.

## Lotto Y (seconda ondata): dadi e Potenza
File: `src/components/GlobalDiceDisplay.tsx` (o percorso reale), `src/types/dice.ts`, `src/utils/spellHeightening.test.ts`, test degli innati.
1. Inno Coraggioso armato si somma anche al danno persistente (`GlobalDiceDisplay.tsx:~491`): solo al danno iniziale.
2. Potenza stregonesca è una spunta unica consumata dal primo tiro: con Guarigione a 3 azioni (cura in area + danno ai non morti) deve valere per entrambi i tiri dello stesso lancio.
3. Test: il test V7 in `spellHeightening.test.ts` passi anche da `getSpontaneousHeightenedSpells` invece di costruire la copia a mano. (Il test innati tautologico è passato al lotto U2: non toccare i test degli innati.)

## Lotto W2 (terza ondata): Morente, Ferito, Privo di sensi
File: `src/utils/conditionModifiers.ts`, `src/components/desktop/ActiveConditions.tsx`, `DesktopCharacterLayout.tsx` (`handleAddCondition`, `handleHPChange`), loro test; `src/components/desktop/SkillsPanel.tsx`, `src/types/` e `src/styles/desktop.css` solo per il punto 4. Regole: testo dei JSON `dying`, `wounded`, `unconscious` in `src/data/pf2e/conditions/` (Player Core).
1. Entrare in Morente con Ferito: Morente aumenta del valore di Ferito (`handleAddCondition` oggi mette il valore scelto). Massimo di Ferito/Morente: Morente al massimo (4, o meno con Diehard ecc. se già modellato) = morto; Ferito senza limite oggi (`ActiveConditions.tsx:239-244`): limitarlo come Foundry (`dyingMax - 1`). Prove: Ferito 1 + aggiungi Morente 1 → Morente 2; Ferito al massimo → "+" disabilitato.
2. Guarigione: tornando a 1 PF o più si perdono Morente e Privo di sensi ("If you are restored to 1 Hit Point or more, you lose the dying and unconscious conditions"). Oggi `handleHPChange` cambia solo i PF. Prova: Morente 2 a 0 PF → PF a 5 → niente Morente, niente Privo di sensi, Ferito 1.
3. Il Privo di sensi aggiunto da `loseDyingCondition` a 0 PF va marcato (es. `source`) così che la guarigione del punto 2 lo tolga; un Privo di sensi messo a mano a PF > 0 (es. sonno) resta. Prova di entrambi i casi.
4. Pulizia: il tipo `SkillDisplay` (oggi unico contenuto di `SkillsPanel.tsx`) va in `src/types/`, aggiornando gli `import type` (`sheetStats.ts`, `MobileCharacterSheet.tsx`, `CombatColumn.tsx`); togli `SkillsPanel.tsx` e le regole `.skills-panel` morte in `desktop.css` (leggi prima `docs/CSS-MAPPA.md`; verifica con grep che la classe non sia usata altrove).

## Lotto V3 (terza ondata): impulsi, tiri a parte
File: `src/components/desktop/ImpulsePanel.tsx`, `src/utils/impulseRollModifiers.ts`, loro test.
1. Decisione utente (2026-11-13): i bonus ai danni valgono su ogni tiro per i danni. I tiri a parte (bottoni "Danno terreno", "Danno al mantenimento") oggi non ricevono i buff ai danni sempre attivi (`ImpulsePanel.tsx:~636-650`), mentre Ravel of Thorns, che ha solo danno di terreno, li riceve. Applica ai tiri a parte gli stessi buff ai danni del tiro iniziale (stesse regole di cumulo), tranne Consume Power, che vale solo per l'impulso usato. Prova: +1 di stato ai danni attivo → Hell of 1,000,000 Needles, mantenimento 3d12+1.
2. Ignite the Sun (L18): ora la card mostra `7d6 + 1d6`, ma il secondo `@Damage[1d6[fire]]` è il danno aggiuntivo dei Colpi degli alleati, non del sole: card e tiro solo `7d6` (il +1d6 resta nel testo). Leggi la description completa. Prova: formula di card e tiro = `7d6` (più i buff).
3. Test di Dash of Herbs (`impulseRollModifiers.test.ts:~352`): asserire la formula esatta della cura alternativa (con buff ai danni attivo, la cura resta senza +N).
4. La formula principale (`buildImpulseDamageFormula`) somma ancora le parti di cura non secondarie al danno (test "danno e cura nella stessa descrizione" → `2d6+1 + 1d8`): danno e cura vanno a bersagli diversi e non si sommano. La cura va fuori dal tiro del danno, tirabile a parte con un bottone "Cura · <formula>" (o è il tiro principale se l'impulso cura soltanto); aggiorna quel test. La card mostri danno e cura separati. Prova: impulso con danno 2d6 + cura 1d8, +1 di stato ai danni → tiro danno `2d6+1`, tiro cura `1d8`.

## Lotto U2 (seconda ondata): innati
File: `src/utils/innateSpellStats.ts`, `src/components/desktop/SpellsPanel.tsx`, `SpellRow.tsx` se serve, test degli innati e `src/utils/customItemSpells.test.ts`. NON toccare `GlobalDiceDisplay.tsx`, `types/dice.ts`, `spellHeightening.test.ts` (lotto Y).
1. `innateSpellStats.ts:28-31`: la competenza degli innati (pari alla più alta competenza di incantesimi del personaggio, PC p.298) ignora le competenze da `archetypeEntries[]` (dediche multiclasse) e da `apparitionEntry` (Animista). Prova: personaggio senza classe incantatrice ma con Dedica del Mago esperto → innato con competenza esperto.
2. `SpellsPanel.tsx:~2160` e `:~865`: le righe "Concessi da oggetti" non hanno il selettore di azioni ma usano la stessa chiave di stato `innate:<id>` della riga innata; e due righe innate dello stesso incantesimo da fonti diverse collidono (chiave solo da `spell.id`). La chiave deve includere la fonte. Prova: due righe dello stesso incantesimo, cambio azioni su una → l'altra invariata.
3. Personaggio con soli incantesimi focus (Monaco, Campione) + innato di retaggio: il tiro dell'innato usa la caratteristica dell'intestazione (Sag) invece di Car, perché `hasClassSpellcasting` è falso. Gli innati di retaggio usano Car (salvo testo diverso). Prova: Monaco Sag 4 Car 1 con innato di retaggio → attacco/CD con Car.
4. Test innati tautologico (cerca nei test degli innati quello che confronta un valore con sé stesso o con la stessa funzione) reso significativo; rilancia `customItemSpells.test.ts` (riga ~72) e sistemalo se fallisce.

## Lotto Z (seconda ondata): loader e pulizia
File: `src/data/pf2e-loader.ts` (righe ~461 e ~1003), il pannello situazionale (`situationalEffects.ts` o componente), `src/components/desktop/SkillsPanel.tsx`, `CombatColumn.tsx`, `index.ts`.
1. Loader: ripiego `save` → tutti i TS (`pf2e-loader.ts:461`) e "tipo mancante = stato" (`:1003`): verificare sui dati reali quali voci ne dipendono e correggere dove è sbagliato (test sui casi reali).
2. Assordato con Furtività scelta per l'iniziativa: la riga "-2 Stato – Iniziativa (Percezione)" resta elencata nel pannello situazionale anche se non si applica: mostrarla solo se l'iniziativa usa Percezione.
3. `SkillsPanel` non montato (o prop `character` inutile): togliere il codice morto senza cambiare comportamento.
4. (dalle revisioni) `src/utils/situationalToggles.ts:183`: spegnendo una spunta `self:condition:<slug>` la condizione si toglie con un `filter`: usare `removeConditionWithGrants` (lotto T). `src/utils/rogueSneakAttack.ts:181` `getDamageAbilityForThief` (morto, ignora finesse): togliere.

## Lotto W (seconda ondata): Morente e Ferito
File: `src/utils/conditionModifiers.ts`, `src/components/desktop/ActiveConditions.tsx` (e dove si tolgono le condizioni: `DesktopCharacterLayout.tsx` `handleRemoveCondition`), `src/utils/pf2e-math.ts` solo per il punto 3, loro test, i18n.
1. Regole remaster (Player Core, Condizioni / Morte e morire): quando perdi Morente ottieni Ferito 1, o aumenti Ferito di 1 se l'avevi già; se sei a 0 PF resti Privo di sensi. Oggi togliendo Morente spariscono Privo di sensi e le concesse (resta solo Prono, lotto T) e Ferito non arriva. Implementa (immutabile, con `removeConditionWithGrants`). Prove: Morente 2 a 0 PF → tolto → Ferito 1 + Privo di sensi (+ Prono); con Ferito 1 → Ferito 2; a PF > 0 → niente Privo di sensi.
2. Ferito non compare nell'interfaccia desktop: deve potersi vedere/aggiungere/togliere come le altre condizioni a valore (verifica prima: forse è solo filtrato).
3. `DesktopCharacterLayout.tsx:383` `_handleAdvanceRound` (non chiamato) toglie le condizioni scadute senza `removeConditionWithGrants`: instradarlo o togliere il codice morto.
4. `simplifyFoundryFormula` (`pf2e-math.ts:~782`): una parentesi con valore intermedio negativo (`(-4+5)d6`) non viene valutata: valutarla. Test.

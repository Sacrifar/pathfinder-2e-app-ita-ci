# Lotto C6 — lacune di regole minori

Branch `lavoro/lotto-c6-regole` (da `origin/main` `9645b0bd4`). Nessun push. Un commit per punto.

## 1. Magia del Sangue — archetipo Stregone, secondo effetto (fatto)
Regola (Player Core 2, letta sul manuale): Blood Rising (riga ~9284) genera «un effetto di Blood Magic che conosci, anche se sei già sotto un effetto»; Blood Ascendancy (9519-9520)
con Blood Rising permette due effetti diversi, ciascuno con il suo bersaglio; Blood Sovereignty (liv 12) permette due effetti perdendo PF pari al doppio del rango.
La Dedizione dello Stregone (11135-11137) «non dà altre capacità della stirpe».
- `getKnownBloodMagicEffects` per chi ha la Sorcerer Dedication in effetto (senza la classe): **solo gli effetti dei talenti** (nessun effetto di stirpe, come da testo della Dedizione).
  Nuova `hasSorcererArchetypeBloodMagic`. Lo Stregone di classe è invariato.
- Secondo effetto: toggle `second-blood-magic:<chiave>` (stesso nome dell'opzione Foundry), permesso solo con Blood Sovereignty o Blood Ascendancy in effetto e almeno due effetti
  conosciuti; deve essere diverso dal primo. `getSecondBloodMagicEffect`, `getActiveBloodMagicEffects`, `setSecondBloodMagicChoice`, `canUseSecondBloodMagic`
  (`src/utils/sorcererBloodMagicEffects.ts`). `isLineageBloodMagicChosen` ora conta tutti gli effetti in uso: i bonus e il danno extra del lignaggio si offrono anche se è il secondo effetto.
- Pannello situazionale (`situationalEffects.ts`): le righe del tipo di danno di Explosion of Power compaiono anche se è il secondo effetto.
- Modale Stregone (Panoramica): secondo gruppo di radio «Secondo effetto di Magia del Sangue» (solo con il talento e almeno due effetti), con il promemoria del costo in PF della Sovranità.
- Le 4 righe audit `<talento>|second-blood-magic` passano a «gestito altrove».
- Test: 15 nuovi in `sorcererBloodMagicEffects.test.ts` (archetipo: Dedizione sola vuota, con talento (slug), senza Dedizione, sopra livello, classe invariata; secondo effetto: senza talenti ignorato,
  Sovereignty/Ascendancy, non uguale al primo, lignaggio come secondo offre il danno, set/unset senza toccare l'altro toggle, invariante di livello, archetipo con due talenti).

**Non fatto / limiti**: lo Stregone d'archetipo non ha un modale (il `SorcererModal` si apre per classe, `ClassModalHost`): il suo primo effetto è il primo talento di Blood Magic in ordine di livello
e non può scegliere l'effetto né il secondo dal modale; non ho aperto il modale per l'archetipo (cambio di UI non richiesto). Il PF speso da Sovereignty e la reazione di Blood Rising restano promemoria (nessun
tiro/consumo automatico).

## 2. Mind Smith (B110)
**M2 (Mental Forge + Malleable Mental Forge) era già in main** (SR18/SR18b, `mindSmithWeapon.ts`, scelta giornaliera dei due tratti nel pannello): verificato nel codice e nei test (`mindSmithWeapon.test.ts`,
sezione «B110 M2»), nessuna modifica. La riga B110 del registro («restano M2…») è quindi da aggiornare: resta solo il resto di M3.
**M3 fatto in parte** (`mindSmithWeapon.ts`, `strikeData.ts`, `featSupplementRules.ts`):
- **Metallic Envisionment** (liv 12): scelta ferro freddo/argento (ChoiceSet, etichette en/it); l'arma mentale porta `materials`, mostrato nella riga dell'attacco.
- **Mind Projectiles** (liv 8): secondo attacco «Arma mentale (a distanza)»: gittata 30 ft, 1d6, stesso tipo di danno e gruppo; colpisce con la Destrezza, danno senza Forza (arma a distanza).
  Porta con sé il metallo di Metallic Envisionment. Nessuna runa (la chiave non è modellata, già dichiarato).
- Test: 5 nuovi in `mindSmithWeapon.test.ts` («B110 M3»).

**Non fatto (M3, testo/azioni senza meccanica da calcolare)**: Mind Shards (cono 15 ft, `ceil(livello/2)d6` mentale, TS Volontà base contro il più alto tra CD di classe e CD incantesimi: nessun meccanismo di
«azione con area e TS» dei talenti nel codice, richiederebbe un pannello nuovo); Ghost Blade (runa ghost touch 1 minuto, una volta all'ora), Just the Tool, Malleable Movement (azioni narrative);
Runic Mind Smithing e Advanced Runic Mind Smithing (runa giornaliera sull'arma mentale: l'arma virtuale non ha rune, serve il modello della chiave/rune). Restano promemoria di testo.

## 3. Priorità nei pareggi d'iniziativa (fatto)
Regola (testo dei talenti): «se il tuo risultato d'iniziativa è pari a quello di un avversario, agisci per primo». Elven Instincts, Ambush Awareness, Chronoskimmer Dedication: `tiebreakPriority = 0`.
- `src/utils/initiativeTiebreak.ts` (`hasInitiativeTiebreak`, slug e `_id`, rispetta livello e Free Archetype).
- Pubblicata nel membro della sessione (`SessionCharacterStats.tiebreakFirst`, sempre booleano; nessuna modifica alle regole Firestore: il documento del membro non ha whitelist di chiavi).
- `sortInitiative`/`initiativeOrder` (`gmSessionLogic.ts`): a parità di totale prima chi ha la priorità, poi i mostri (regola già presente), poi Destrezza e ordine d'arrivo.
- Mostrata come «Vince i pareggi» (con descrizione nel `title`) nel pannello iniziativa della scheda (`SheetInitiativePanel`) e in quello mobile (`MobileInitiativePanel`). Nessun CSS toccato.
- Test: `initiativeTiebreak.test.ts` (10): rilevamento (3 talenti, slug/_id, livello), pubblicazione, ordinamenti.

**Non fatto**: l'indicatore non compare nella lista di combattimento del GM (`GMSessionManager`): l'ordine però è già risolto dal motore; per un giocatore con pareggio gestito a mano resta valido l'ordine manuale.
Limite: la priorità vale anche contro un altro PG senza priorità (il testo parla di «avversario»; tra PG i pareggi li decidono i giocatori, quindi nessun danno pratico).

## Misure CSS
Nessun file `.css` toccato nel lotto (nessuna regola nuova; badge e fieldset riusano classi esistenti).

## Correttivo dopo la revisione (0 alte, 2 medie, 1 bassa)
- **Media, Mind Projectiles**: l'attacco a distanza ha `rangeIsMax: true` (massimo 30 ft, nessun incremento); asserzione nel test. Nessuna voce da registrare in `rangeRules.known.ts` (il talento non ha regole Foundry; l'audit di gittata è verde).
- **Media, Explosion of Power nell'archetipo**: il filtro delle righe del tipo di danno vale solo per chi ha un selettore (Stregone di classe con stirpe: `sorcererBloodline`); lo Stregone d'archetipo, senza modale, mantiene le righe. Commento ripristinato, test nuovo.
- **Bassa, Blood Ascendancy**: non è più trattata come Blood Sovereignty. Il secondo effetto permanente (`canUseSecondBloodMagic`) vale solo con Blood Sovereignty; con Ascendancy il modale mostra un promemoria («solo tramite Blood Rising, scegli gli effetti quando usi la reazione», `hasBloodAscendancy`). Test nuovo (anche Ascendancy + Sovereignty).
- **Test DOM**: `happy-dom` mancava nel node_modules condiviso; nel worktree ho fatto `npm ci` (junction sostituita da un'installazione reale). Girano ora SorcererModalBloodMagic, tutti i WeaponsPanel*.test.tsx e il nuovo `MobileInitiativePanel.tiebreak.dom.test.tsx` (badge «Vince i pareggi», ordine prima del mostro, membri vecchi senza campo).

## Verifiche
Suite completa 1102 file / 18262 test verdi, nessun errore non gestito; `npm run audit:effects` 29 file / 250 test verdi; `check:delegato -- --audit --base origin/main`: vedi messaggio finale.

## Decisioni per l'utente
- Lo Stregone d'archetipo conosce solo gli effetti dei talenti (nessuna stirpe): scelta ricavata dal testo della Dedizione; se si preferisce dargli anche l'effetto della stirpe scelta, è una riga in `getKnownBloodMagicEffects`.
- Aprire il modale Stregone anche per l'archetipo (oggi si apre per classe) per scegliere gli effetti: non fatto.
- Terminologia nuova IT: «Vince i pareggi», «Secondo effetto di Magia del Sangue», «Visione Metallica: metallo» (da «Visione Metallica» già in `feats.it.json`).

## Lezione nuova
Nessuna.

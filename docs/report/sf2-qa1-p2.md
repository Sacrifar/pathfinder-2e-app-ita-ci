# Report sf2-qa1-p2: plasmaggi (Arrivo Ostentato, Arrivo Esplosivo, test mancanti)

Branch: `claude/sf2-qa1-p2-5d7fa3`. Nessun push.

## Esito

1. **Arrivo Ostentato: il tipo arriva al chip e a un promemoria** (fatto).
   - Un solo helper in `wizardSpellshape.ts`: `buildArrivalReminder(featSlug, 'summon' | 'manifest', tipo, rango|livello)`, usato sia da Arrivo Esplosivo (Mago) sia da Arrivo Ostentato (Evocatore). Nessun secondo meccanismo.
   - I dadi si leggono dalla description del talento (`getArrivalDiceSpec`: «1d4 fire damage per spell rank» e «1d4 damage per 2 levels»), mai scritti a mano. Senza corrispondenza il testo dice «i dadi del talento» (nessun valore inventato) e un test lega la regex ai dati (rosso se il testo cambia).
   - Summon / incarnate a 3 azioni: `consumeArmedSpellshape` (nuovo argomento `castRank`; `applySpellshapesOnCast` lo passa; la riga dell'oggetto in SpellsPanel passa `fixedRank`; innato e oggetto da `handleConsumeInnateSpellUse` usano il rango base dell'incantesimo). Manifestare l'Eidolon: `consumeArmedOnManifest`, un dado ogni 2 livelli (3d4 al 6°, 9d4 al 19°).
   - Il promemoria usa lo stesso campo `wizardSpellshapeReminder` con kind `ostentatious-arrival` (+ `damageType`, per il chip). `armedSpellshapeDamage` sparisce al consumo come prima.
   - **Ciclo di vita:** il promemoria nasce e muore col chip: ✕ del chip, Lancia senza plasmaggio armato, plasmaggio diverso consumato, beneficio perso (altro incantesimo noto come prossima azione), plasmaggio non più posseduto, riposo lungo. Il promemoria del Mago (altro kind) non viene toccato da nessuna di queste vie (test).
   - **Dove si vede:** nella barra «Plasmaggio» (generica) della scheda Incantesimi: chip «Ultimo lancio: Arrivo Ostentato (acid)» più riga del promemoria. `wizardBarShown()` ignora il kind nuovo, quindi non compare una seconda barra (test DOM con la fixture dell'Evocatore: una sola `spellshape-bar`, nessuna `wizard-spellshape-bar`).
   - **Spunta «Eidolon manifested» di PetsPanel:** il consumo parte e il promemoria finisce sul personaggio, ma nella scheda Famigli **non si vede nulla** (test DOM lo documenta): vedi «Decisioni richieste».
   - Le due righe KNOWN_MISSING di `ostentatious-arrival` sono riscritte (restano «eccezione: gestito altrove (src/utils/spellshapeBar.ts…)», come richiede la regex REASON) e dicono cosa c'è ora.
2. **Promemoria di Arrivo Esplosivo** (fatto). «danni da <tipo>» con l'accento («danni da elettricità»); le parole vengono da `localizeSpellDamage(tipo, 'it')` (stessa tabella DAMAGE_IT di spellText.ts, esposta come `arrivalTypeLabel`), la stessa fonte delle opzioni del select (`damage.<tipo>`). Test: per tutti i tipi delle due liste la parola del promemoria coincide con `damage.<tipo>` in minuscolo. Gelo/freddo non unificato (rimandato; `it.ts` e DAMAGE_IT non toccati: «gelo» in entrambi). `spellDamageLocalizeScan.test.ts` ha la sua riga per `wizardSpellshape.ts`.
3. **Test mancanti** (fatti):
   - Druido (`druidGaps.test.ts`): armare un plasmaggio del Druido toglie `armedSpellshapeDamage`.
   - Barra generica (`spellshapeBar.test.ts`, «armare un altro plasmaggio… toglie il tipo scelto»): verificato per mutazione.
   - Potenziamento Persistente: `inventorWeapon.test.ts` verifica la description JSON («1d8 persistent damage»), `dice = 1d8`, etichetta IT «Potenziamento Persistente (1d8 gelo persistente)». Il codice (`inventorWeapon.ts:198`) era già giusto; corretta la registrazione nello scan (1d6 → 1d8).
   - `SpellsPanel.arrivalDamage.dom.test.tsx` eseguito (4 test verdi) e esteso (barra unica, promemoria, chip col tipo, ✕).

## Prova «fallisce senza il fix» (mutazioni)

- `druidGaps.ts:208` senza `armedSpellshapeDamage: _damage`: rosso il nuovo test del Druido. Ripristinato.
- `armBarSpellshape` senza la riga che toglie `armedSpellshapeDamage`: rosso «armare un altro plasmaggio della barra generica toglie il tipo scelto». Ripristinato.

## description implementate

- Ostentatious Arrival: «All creatures in a 10-foot emanation around the creature you summoned or manifested except you take 1d4 fire damage per spell rank for a summon or incarnate spell, or 1d4 damage per 2 levels for Manifesting your Eidolon.»
- Explosive Arrival: «all creatures in a 10-foot emanation around the creature you summoned take 1d4 fire damage per spell rank».

## Comandi

- `npx tsc -b` pulito; eslint sui file toccati pulito.
- vitest (3 fork): spellshapeBar, druidGaps, inventorWeapon, spellDamageLocalizeScan, wizardSpellshape, situationalToggleCoverage.audit, situationalToggles.groups, spellshapeFrequency, SpellsPanel.arrivalDamage.dom, SpellsPanel.spellshapeBar.dom: verdi.
- `check:delegato`: vedi in fondo.

## NON verificato

- Nessun browser: il rendering del promemoria è provato solo dal test DOM.
- Suite completa non lanciata (spetta al coordinatore).

## Da ricontrollare nel browser

- (a 1440 e 375 px: la barra Plasmaggio ha una riga in più) Evocatore L6 con Arrivo Ostentato: scheda Incantesimi, arma il plasmaggio, scegli «Acid», lancia Summon Animal: la barra «Plasmaggio» mostra il chip «Ultimo lancio: … (Acid)» e la riga con 1d4 per rango; ✕ toglie entrambi.
- Stessa cosa con la spunta «Eidolon manifested» nella scheda Famigli, poi apri Incantesimi.
- Mago con Arrivo Esplosivo: promemoria italiano «danni da gelo / elettricità».

## Advisor

1 consultazione prima di scegliere l'approccio: ha fissato helper in `wizardSpellshape.ts` (evita il ciclo), ciclo di vita chip/promemoria, tipo portato dal promemoria (non tenuto nel campo armato), una sola barra, rango passato ai chiamanti diretti, parola del tipo da `localizeSpellDamage`, riga dello scan, mutazioni per le prove, e di segnalare PetsPanel senza modificarlo. Tutto recepito. (Seconda consultazione prima della consegna: vedi sotto.)

## Precisazioni (dopo la seconda consultazione)

- **Fixture:** il «Evocatore della fixture» è Q30 (Mago L10 con Arrivo Ostentato + Esplosivo, `scripts/qa/fixtures/Q30-…json`). Test DOM aggiunto: una `spellshape-bar` (Ostentato) e una `wizard-spellshape-bar` (Mago), promemoria Ostentato solo nella prima.
- **Rango dei lanci diretti:** verificato. `InnateSpell` ha `heightenedRank?`: passato ai due punti innati di `SpellsPanel.tsx`; riga oggetto con `fixedRank`; `spendCustomItemSpell` non porta un rango; il consumo da punto di lancio dell'oggetto personalizzato (riga 723) usa il rango base dell'incantesimo.
- **«Stessa fonte del select»:** imprecisa. Il select usa `t('damage.<tipo>')` (it.ts), il promemoria `DAMAGE_IT` via `localizeSpellDamage`: due tabelle che oggi coincidono, legate da un test per tutti i tipi delle due liste. La premessa del piano («stessa fonte») non corrisponde al codice.
- **Aspettativa di test cambiata:** `wizardSpellshape.test.ts:107`, «4d4 danni spirituale» → «4d4 danni da spirituale», perché lo chiede il punto 2 del piano.
- **File cambiati:** `wizardSpellshape.ts`, `spellshapeBar.ts`, `SpellsPanel.tsx` (solo parti plasmaggi), `types/character.ts` (campo `damageType?` del promemoria: fuori dai tre file di P2, necessario per mostrare il tipo sul chip), test: `spellshapeBar`, `wizardSpellshape`, `druidGaps`, `inventorWeapon`, `spellDamageLocalizeScan`, `situationalToggleCoverage.audit`, `SpellsPanel.arrivalDamage.dom`.
- **check:delegato --base lavoro/seguiti-finali-2 --audit:** ESITO VERDE (tsc 0, eslint 0, audit 435 test verdi). Dopo, ho solo aggiunto il test Q30 e il rango innato (tsc pulito, 5 test DOM verdi).
- Seconda consultazione advisor: ha chiesto fixture, rango, precisazione sulla fonte, aspettativa cambiata, elenco file: recepiti qui.

## Seconda tornata (decisioni del coordinatore)

- **Forma del testo:** «danni da <tipo>» sostituita dalla forma compatta «dadi + tipo» (es. «4d4 spirituale», «3d4 acido»), con la parola di `localizeSpellDamage` in minuscolo (`arrivalTypeLabel`). Test: aspettativa di `wizardSpellshape.test.ts:107` aggiornata a «4d4 spirituale»; il test sui tipi delle due liste confronta `2d4 <damage.<tipo> minuscolo>.`.
- **PetsPanel:** il promemoria si mostra anche accanto alle opzioni dell'Eidolon (`data-testid="eidolon-arrival-reminder"`), leggendo lo STESSO oggetto `wizardSpellshapeReminder` del chip (nessun secondo stato). `PetsPanel.tsx` toccato (autorizzato dal coordinatore).
- **Cosa lo toglie sulla strada di Manifestare:** (1) togliere la spunta «manifested»: `clearArrivalOnUnmanifest` ritira chip e promemoria di Manifestare (si riconoscono perché il chip di Manifestare non ha `castSpellshapeSpell`; quello di un summon resta); (2) il lancio successivo, summon o no (test con Electric Arc e Summon Animal: non si riattacca); (3) ✕ del chip; (4) riposo lungo.
- **Dal 19°:** il testo aggiunge «Solo con Manifestare a 3 azioni (non con Manifestazione Istantanea)» (test; prima del 19° no).
- **Campo nuovo:** `damageType?` in `types/character.ts` è opzionale, scritto solo da `buildArrivalReminder` per Arrivo Ostentato (consumo o Manifestare), mai sul personaggio senza plasmaggio consumato; tolto insieme al promemoria.
- **Dadi:** i test leggono la description reale: summon `1d4` per rango (rango 3 → 3d4), Manifestare `1d4` ogni 2 livelli (6° → 3d4, 19° → 9d4); `getArrivalDiceSpec` fallisce (undefined) se il testo cambia e un test lo copre.
- **Base:** `git merge lavoro/seguiti-finali-2` senza conflitti, `generate:pf2e-data`, `qaFixtures.test.ts` verde e invariato.

## Terza tornata (revisione: 0 alte, 1 media, 3 basse)

- MEDIA: il lancio da un oggetto personalizzato passa `getCustomItemInnateSpells(...).heightenedRank` (SpellsPanel.tsx:723). Test DOM con clic vero (Summon Animal a rango 3 → 3d4), provato per mutazione (rosso senza il fix) + test di unità.
- BASSA: la nota del 19° solo con `hasInstantManifestation` (Evocatore); Mago d'archetipo al 19° (classe Wizard con il talento) senza nota. Test.
- BASSA: PetsPanel mostra il promemoria solo se `!castSpellshapeSpell` (cioè da Manifestare). Test DOM con un promemoria da summon.
- BASSA: campo separato `arrivalReminder` (types/character.ts) per Arrivo Ostentato; `wizardSpellshapeReminder` è di nuovo solo del Mago, senza `damageType`. Tolto `wizardBarReminder`. Test Q30: i due promemoria creati insieme restano entrambi (unità e DOM). `classChange.ts` azzera anche il campo nuovo (file aggiunto all'area).
- Nota latente: la regex di Manifestare legge solo dopo «, or» (senza «, or» undefined); test con description falsata.
- check:delegato --audit: vedi messaggio al coordinatore.

## Decisioni richieste

- Nessuna aperta. (Il tipo «contundente» in italiano del select resta «Contundente», nel promemoria «contundente».)

## Lezioni

- Nessuna lezione nuova. Candidato strumento: i test che dicono «deve fallire senza il fix» non sono verificati da nulla → un controllo per mutazione sui test indicati dal brief.

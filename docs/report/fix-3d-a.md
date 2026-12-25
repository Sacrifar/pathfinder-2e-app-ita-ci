# Fix 3D-a: spunte e scelte che partono dal valore del testo

Branch `claude/fix-3d-a`, base `lavoro/migliorie-6` (1804bec98). Triage: [triage-3d-v01-v03.md](triage-3d-v01-v03.md) (D1-D4 e aure) e riga `RollOption.selection` di [triage-3d-v02.md](triage-3d-v02.md). Il passaggio «3D-eccezioni» delle righe innocue **non** è stato fatto.

## Esito

| Voce | Cosa cambia |
|---|---|
| D1 Gemma della Fronte | Con la gemma addosso la spunta `has-sarangay-head-gem` parte accesa: Gioiello Protettore dà le resistenze piene. Si può spegnere (`off:`). |
| D2 Il Nano d'Ottone + `RollOption.selection` | Un oggetto con RollOption `alwaysActive` e `selection` parte da quella scelta (non salvata). Nel dettaglio dell'oggetto e nelle opzioni dell'arma la tendina la mostra selezionata, senza voce vuota. La scelta del giocatore vince. |
| D3 Dare il Segnale di Strage! | Sotto l'azione una carta: compagni che partecipano (da 1 a 2 + mod. Intelligenza, fra 1 e 9; di partenza 1), danno e tiro. Salvato in `cryHavocSquadmates`. |
| D4 Spit Ambient Magic | **La diagnosi del triage era incompleta:** le azioni dell'Ostilli non comparivano affatto, perché la concessione ha la condizione «hai il talento», che il lettore scartava. Ora compaiono e il tiro prende il tipo scelto (con il tratto, se è energia). La scelta offre i tre danni fisici più le energie scelte sul talento. |
| Aure | Aura del Campione, Stendardo del Comandante (classe e Dedizione), Benedizione eterna: accese di partenza, sospendibili (`off:`). Modulo nuovo `utils/auraDefaultOn.ts`; non si salva nessun «acceso». |

### Aure: verifica sul testo

Decisione dell'utente (dal brief): «se le aure sono azioni del giocatore da dover fare durante un turno devono partire spente». Nessuna delle quattro richiede un'azione per accendersi; l'azione serve solo a sospenderle.

| Aura | Testo | Esito |
|---|---|---|
| Campione (Player Core 2) | «You can suppress or resume the aura as a single action, which has the concentrate trait, and it ends if you fall unconscious» | accesa; spenta mentre sei privo di sensi |
| Stendardo, classe (Battlecry!) | «As long as your banner is visible and in your possession, it provides an aura»; si può sospendere mentre riponi o riprendi lo stendardo | accesa |
| Stendardo, Dedizione (description) | «You gain a commander's banner that grants you a 30-foot aura»; nessuna azione | accesa |
| Benedizione eterna (Player Core) | «You're continuously surrounded by a bless spell […] You can Dismiss the spell; if you do, it returns automatically after 1 minute» | accesa |

**Schede salvate:** chi non ha mai toccato queste spunte le trova accese. Chi le aveva accese le tiene. Chi le aveva accese e poi spente non aveva un `off:`, quindi le ritrova accese. Vale anche per la gemma.

**Effetto su altri:** con lo stendardo acceso di partenza, nella sessione l'offerta del Comandante agli alleati è disponibile senza spuntare niente.

### Gemelli controllati

- **Rowan Rifle:** il valore di partenza (fuoco) è il danno base, il Colpo non cambia (test). Resta il difetto già segnalato nel V02 («Fuori dalle 26 righe», n. 1): un tipo diverso salvato non arriva al Colpo. Ora la tendina mostra sempre un valore, quindi si nota di più.
- **Cry Havoc!:** è un'azione, il valore di partenza lo applica la carta (D3).

## Limiti di quello che è stato fatto

- **Gemma:** vedi «D1, seconda parte». Per chi **non** è sarangay vale solo la strada dell'oggetto: la spunta parte accesa con la gemma addosso.
- **Dedizione del Comandante** (e Campione senza talenti d'aura): la spunta parte accesa ma nel pannello non c'è una riga, perché non cambia numeri; con quella sola fonte non si può sospendere dal pannello. Non ho provato uno per uno gli stendardi magici che leggono `commanders-banner`.
- **Cry Havoc!:** la riga compare a ogni Comandante anche senza la tattica nel folio (comportamento di prima), e la carta con lei. Il tiro cliccabile nel testo resta quello base (2d6 + 2d6): il totale è nella carta. Il pulsante tira `NdX+NdX` senza distinguere i due tipi nel risultato.
- **Ostilli:** la regola «la condizione che nomina solo talenti posseduti è soddisfatta» riguarda 6 azioni di 5 talenti (Ostilli Host Dedication, Cloaking Pulse, Deflecting Pulse, Soothing Pulse, Spell Swallow), tutte con `feat:ostilli-host-dedication`. Vale anche per le righe del piano dei livelli. I test coprono le due della Dedizione; le altre quattro no.
- **Versatile Mutation presa due volte (16°):** le energie sono raccolte dalle scelte salvate di tutte le copie; ho provato solo una copia.

## File

- App: `utils/auraDefaultOn.ts` (nuovo), `utils/cryHavoc.ts` (nuovo), `components/desktop/CryHavocCard.tsx` (nuovo), `utils/situationalToggles.ts`, `utils/itemToggleStats.ts`, `utils/itemRuleChoices.ts`, `utils/featGrantedActions.ts`, `utils/featInlineDamage.ts`, `utils/featDailyPicks.ts`, `utils/characterActions.ts`, `components/desktop/ActionsPanel.tsx`, `components/desktop/WeaponOptionsModal.tsx`, `components/desktop/gear/ItemRuleChoices.tsx`, `types/character.ts`, `i18n/en.ts`, `i18n/it.ts` (3 chiavi `cryHavoc.*`).
- Stringhe italiane: «Compagni di squadra che partecipano», «Tira il danno», «Dare il Segnale di Strage!» (nome già nell'app). Nessun termine di gioco nuovo.

## Modifiche sotto `src/audit`

- `ruleFields.audit.test.ts`: l'audit riconosce i nuovi valori di partenza. Oggetti: le regole attive di una scheda che porta l'oggetto contengono la scelta (non basta più la forma dei dati). Aure: `getAuraDefaultOnToggles`. Versatile Mutation: la scelta arriva al tiro. Cry Havoc!: il Comandante ha la riga dell'azione e il numero di partenza è la `selection` dei dati. La gemma passa dalla strada già esistente degli oggetti. La prova dell'aura chiede la funzione, non un numero sulla scheda.
- `ruleFields.known.ts`:
  - tolte da `DEFAULT_ON_KNOWN` e `KNOWN_CASES`, ognuna 1 → 0: `actions/Cry Havoc!|cry-havoc`, `classfeature/Champion's Aura|champions-aura`, `classfeature/Commander's Banner|commanders-banner`, `equipment/Head Gem|has-sarangay-head-gem`, `equipment/Rowan Rifle|rowan-rifle-damage`, `equipment/The Brass Dwarf|brass-dwarf-resistance`, `feats/Commander Dedication|commanders-banner`, `feats/Eternal Blessing|eternal-blessing-active`, `feats/Versatile Mutation|versatile-mutation-damage`;
  - `RollOption.selection` (V02): 3 → riga tolta;
  - `RollOption.alwaysActive` (riga di V02): resta a 109, ma ora è una lettura **parziale** (`PARTIAL_READERS`, solo il valore di partenza degli oggetti) e il motivo lo dice. **Da unire con attenzione con il lotto V02-a:** stesso file, e `RollOption.selection` stava sulla stessa riga di `KNOWN_CASES` di `Strike.otherTags`.
- `testoItComponenti.ts`: montata `CryHavocCard` (scheda Q21a).

Nessuna fotografia riscritta.

## Test visti rossi prima del fix

- `fix3dDefaultOn.test.ts`: 11 rossi su 15 prima della correzione (le due prove D1, `senza scelta: resistenza al fuoco`, `senza alwaysActive o senza selection`, le quattro aure, `spenta, si spegne anche l'opzione dei dati`, `la riga del pannello è accesa`, `sotto il livello del talento`).
- `fix3dActions.test.ts`: rosse le tre prove D4 su concessione, tipo scelto e Versatile Mutation sopra il livello (`ReferenceError` compreso in una seconda corsa).
- **Non visti rossi:** le due prove di `getCryHavoc` (modulo nuovo), `CryHavocCard.test.tsx`, la restrizione delle energie, «il Comandante ha Cry Havoc! fra le Azioni» e Rowan Rifle (comportamento di prima), il caso «solo talento d'aura».
- `CryHavocCard.test.tsx` chiedeva `jsdom`, che il progetto non ha: non era mai partito. Se n'è accorto `check:delegato`; con `happy-dom` è verde.

### Test esistenti riscritti

Presumevano le aure spente di partenza; ora lo «spento» è esplicito (aura sospesa) e dove serve c'è la verifica che di partenza è accesa. Base: la decisione dell'utente qui sopra. File: `auraSelfEffects.test.ts`, `commanderBanner.test.ts`, `allyBuffCatalogC1.test.ts`, `allyBuffCatalogCommanderBanner.test.ts`, `SituationalPanelUnits.test.tsx`.

## Comandi

- test:guardie: esito **verde**, 219 s (dopo i punti della revisione; dopo sono cambiati solo `testoItComponenti.ts` e la prima riga di `CryHavocCard.test.tsx`).
- `audit:effects` completo: 695 verdi, 5 saltati, 1 rosso (`testoIt`: la carta nuova non era montata). Dopo la correzione `testoIt` e `testoItEn` completi: verdi.
- `tsc -b`: 0 errori. `npm run lint`: 0 errori, 62 avvisi (tetto 62).
- `check:delegato` senza `--audit`: prima corsa rossa per questo report mancante e per il test della carta; l'esito finale è nel messaggio di consegna.
- Test vicini ai file cambiati e test che nominano le fonti toccate: verdi.
- `situationalNoChange` lanciato a parte (non è in `test:guardie`): verde, fotografia invariata.
- Dopo guardie e audit sono cambiati anche l'etichetta del tiro della carta (ora a chiavi, chiave `cryHavoc.name` nelle due lingue) e il formato della scelta nel test del dardo; ripetuti test della carta, delle azioni e `check:delegato`.

## Controlli dopo la revisione

- **Stendardi magici:** su un Comandante di 20° ho confrontato stendardo acceso e sospeso con ognuno dei 40 oggetti d'equipaggiamento che hanno un'Aura che legge `commanders-banner` (test temporaneo, cancellato): cambia solo lo stato della riga. Bonus, resistenze, Velocità, CA, spunte sul tiro e condizioni da confermare sono uguali. Le offerte agli alleati non erano nel confronto.
- **Energie del dardo:** con le scelte fatte tramite `getFeatPlanChoices` (due copie, 8° e 16°) il piano salva `versatile-mutation_versatileMutation_N` col tipo semplice, e il dardo offre le tre energie scelte più i tre fisici. Questo supera il limite «ho provato solo una copia» qui sopra (la prova non è rimasta come test; il test usa lo stesso formato di chiave, con una copia).
- **Nomi italiani:** le sei azioni dell'Ostilli sono già in `actions.it.json`.

## Checklist

1. Test rosso prima del fix: sì in parte (vedi sopra quali no).
2. Stringhe in due lingue: sì.
3. Nomi inglesi in italiano: nessuno nuovo; non provato a schermo.
4. Slug e `_id`: i talenti si riconoscono dallo slug risolto con `getFeatById`, che accetta entrambi; i test usano il `_id`.
5. Livello: sì per Benedizione eterna, Ostilli e Versatile Mutation.
6. Righe inerti nel pannello: nessuna riga nuova.
7. Dati calcolati non salvati: sì (scelte di partenza e aure si ricavano; si salvano solo la scelta del giocatore e `off:`).
8. Desktop e mobile: la carta sta nel pannello Azioni comune; non provata a schermo.
9. Doppia applicazione: provato che Determinazione sul concedente resta una sola riga (`allyBuffCatalogC1`) e che l'Aura di Vita non compare due volte.
10. Report e codice: sì, con i limiti scritti sopra.
11. Regola dal manuale: citazioni sopra (senza numero di pagina). Il Nano d'Ottone: solo description.
12. Advisor: consultato dopo il primo commit; i suoi punti sono stati chiusi o scritti nei limiti.
13. Estensione ad altri oggetti: la concessione dell'Ostilli è elencata nei limiti; la `selection` degli oggetti riguarda solo Brass Dwarf e Rowan Rifle.
14. Test di tutta l'area: sì.
15. Tutte le strade: il tiro di Spit Ambient Magic è provato in EN e IT sulla riga dell'azione; non il testo del talento né la stampa.
16. Collisioni: spegnere la riga dell'aura del Campione spegne anche `champions-aura` (test).

## Misure CSS

Nessun `.css` cambiato. La carta nuova riusa le classi di `DragonetBreathCard`; c'è una `select` dentro l'etichetta, da guardare a 375 px.

## Da ricontrollare nel browser

- Comandante, Azioni, riga «Dare il Segnale di Strage!»: carta, tendina e pulsante a 1440 e 375.
- Ostilli Host Dedication + Versatile Mutation: le due azioni, la scelta del giorno e il tiro del dardo.
- Il Nano d'Ottone: tendina nel dettaglio dell'oggetto e resistenza in Difesa. Rowan Rifle: tendina nelle opzioni dell'arma.
- Warding Jewel con Gemma della Fronte addosso: Difesa e riga del pannello.
- Campione con un talento d'aura e Comandante: righe accese, spegnere e ricaricare.
- Sessione GM con un Comandante: l'offerta dello stendardo è disponibile subito.

## Non verificato

Browser, stampa, i due script `qa:*` (non lanciati, come da regole), suite completa e build.

## D1, seconda parte: ogni sarangay possiede la sua gemma

Decisione arrivata dal coordinatore dopo la revisione di #409. Il revisore l'ha verificata su Tian Xia Character Guide: Head Gem «houses your soul» (riga 4193 del .txt); Warding Jewel «While you possess your head gem» (righe 4388-4396).

- Ogni personaggio di stirpe sarangay ha `has-sarangay-head-gem` accesa di partenza, con la gemma in inventario, non indossata o assente (l'app non esegue il GrantItem del privilegio; i dati dicono `requiresEquipped: false`). Le resistenze sono piene.
- La riga del pannello la sospende (`off:has-sarangay-head-gem`) quando la gemma è tolta o distrutta; riaccendendola tornano.
- Codice: voce legata alla stirpe in `utils/auraDefaultOn.ts`; in `utils/activeRules.ts` per un sarangay la spunta è un interruttore anche senza l'oggetto.
- **Schede salvate:** un sarangay che non ha mai toccato la riga la trova accesa (le resistenze passano da «condizionali» a piene); chi l'aveva accesa la tiene; senza un `off:` salvato nessuno la ritrova spenta.
- Test rosso prima: `fix3dDefaultOn.test.ts › D1: ogni sarangay possiede la sua gemma`, 3 rossi (senza oggetto, non indossata, sospendi e riprendi). Il caso con la gemma addosso e quello dell'altra stirpe erano già verdi.
- Verifiche di questa parte: test pertinenti (19 file, 258 test, con `situationalNoChange`, fotografia invariata), 5 file che nominano sarangay o i talenti della gemma (373), audit `ruleFields` e `ruleCoverage` (46), `tsc -b`, lint 62/62, `check:delegato`. `test:guardie` e l'audit completo non sono stati ripetuti.
- Non provato nel browser: sarangay nuovo con Warding Jewel, riga del pannello e Difesa.

## Decisioni richieste

Nessuna.

## Lezioni

Nessuna nuova. Candidato hook: `// @vitest-environment jsdom` → `happy-dom` (già in `docs/lezioni/test-tipi-lint.md`; il mio test non era mai partito e l'ho scoperto solo con `check:delegato`).

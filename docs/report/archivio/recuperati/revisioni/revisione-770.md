# Revisione PR #770 — descrizioni italiane delle offerte agli alleati

Punta `825bc087e` (ramo `claude/fix-offerte-alleati-it`), diff contro `origin/lavoro/migliorie-6`.

## Esito

**0 alte, 0 medie, 0 basse, 3 cosmetiche.** Il codice fa quello che dice; le note nuove sono corrette per regola; le 53 traduzioni lette per intero sono fedeli alla `description` inglese e coerenti con glossario, `translations.ts` e `traitLabel.ts` (metri giusti, «TS su», nomi delle azioni).

## Cosmetiche

- **C1 — Stendardo del Comandante, soggetto sbagliato.** `allyBuffDescriptionsIt.ts`, voce `commanders-banner`: «…finché il tuo stendardo è visibile e in possesso del Comandante (o piantato)». Il testo lo legge l'alleato che riceve, per cui «il tuo stendardo» non è suo. Copia l'ambiguità dell'inglese («while your banner is visible and in the commander's possession»). Proposta: «finché lo stendardo del Comandante è visibile e in suo possesso (o piantato)», e lo stesso ritocco in `description` se si vuole.
- **C2 — In inglese il dettaglio dipende dal testo italiano.** `AllyEffectDescription.tsx` restituisce `null` se manca `def.descriptionIt`, anche quando la lingua è EN e `description` c'è. Oggi non si vede: la guardia `allyBuffDescriptionsIt.test.ts` obbliga ogni voce a regole ad avere l'italiano, e le voci di libreria non hanno testo proprio. Basta però una voce a regole futura senza traduzione (guardia rossa ignorata o aggirata) perché sparisca anche la descrizione inglese. Più robusto: condizione sulla lingua (`language === 'it' ? def.descriptionIt : def.description`, poi `null` se vuota).
- **C3 — Note che ripetono la descrizione.** Su Salute Divina, Stendardo delle Fatture e Giunzione dell'acqua la riga della carta (`noteKeys`) dice la stessa cosa del dettaglio «Descrizione» chiuso. È voluto (la nota si vede senza aprire nulla), ma nella carta aperta la frase compare due volte.

## Schede provate sul codice

### `AllyEffectDescription` (componente nuovo)
- Offerta a regole (Difesa a Tappeto), IT: `def.descriptionIt` presente, `<details>` chiuso con «Descrizione» → testo italiano. **Regge.**
- Stessa offerta in EN: mostra `def.description`. **Regge** (vedi C2 per il caso senza italiano).
- Offerta di libreria (Benedire): l'`EffectDef` di libreria non ha `descriptionIt` → niente dettaglio, in nessuna lingua. **Regge**, è la decisione dichiarata.
- `effectId` sconosciuto o assente (offerta rimossa mentre la riga è aperta): `def` undefined → `null`. **Regge.**
- Clic sul sommario dentro la riga dell'offerta: è un `<details>` fuori dal `<label>`/checkbox, quindi non cambia la spunta. **Regge.**

### `buildAllyRulesEffectDef` + `allyBuffDescriptionsIt.ts`
- Voce a regole con traduzione → `descriptionIt` nell'effetto. **Regge.**
- Voce a regole senza traduzione (le sei di #767/#769 quando si uniscono) → `descriptionIt` undefined, guardia rossa. **Regge** (voluto; righe già pronte nel report del delegato).
- Chiave orfana nella mappa (voce rinominata) → guardia rossa («nessuna chiave orfana»). **Regge.**
- Testo italiano uguale all'inglese o con parole inglesi → guardia rossa (regex). **Regge.**
- Numeri: la guardia confronta i numeri con piedi→metri; letti a mano 4,5 m / 9 m / 6 m / 3 m sulle voci con distanze. **Regge.**

### `noteKeys` nuove (tutte su voci `rules`, quindi passano da `describeActiveEffect`)
- Salute Divina: +1 anche alle prove semplici contro il veleno persistente, «aggiungilo a mano». Regola verificata sulla description (il bonus vale anche per quelle prove semplici). **Regge.**
- Difesa a Tappeto, Sicurezza Superiore, Paragone dello scudo: «Chi te lo concede può usare Blocco con lo Scudo contro un colpo diretto a te». Verificato: Paragon Benefit «Shield Block … in defense of yourself or any of your allies within 15 feet»; Greater Security e Blanket Defense permettono il Blocco con lo Scudo per gli alleati. `allyShieldOffers.test.ts` aggiornato con la riga sulle tre carte. **Regge.**
- Stendardo delle Fatture (normale e maggiore): resistenza solo alla prima istanza dei danni ripetuti. Verificato sulla description. **Regge.**
- Giunzione dell'acqua: fuochi non magici estinti. Verificato. **Regge.**

### `ActiveConditions.tsx` (carta dell'effetto)
- Effetto di libreria applicato da un alleato: ora ha `effectId`, il dettaglio non compare (niente `descriptionIt`). **Regge.**
- Effetto a regole: dettaglio sotto le righe dell'effetto e delle note. **Regge.**
- Effetto vecchio salvato prima della PR: l'id è lo stesso (`allyRulesEffectId(key)`), il def viene ricostruito dal catalogo → dettaglio presente. **Regge.**

### `SituationalEffectsPanel.tsx`, «Dagli alleati»
- Sessione con GM e senza GM: la sezione legge le offerte della sessione allo stesso modo; il GM non ha questo pannello. Nessun ramo diverso. **Regge.**
- Riga senza effetto risolto (`effect?.effectId` undefined) → niente dettaglio. **Regge.**
- Più offerte della stessa voce da due alleati: ogni riga ha il suo dettaglio, stesso testo. **Regge.**

### CSS (375 / 1440)
- 375: `min-height: 44px` sul sommario solo nel blocco mobile, come gli altri comandi del pannello; il paragrafo è testo normale che va a capo. **Regge** (non visto nel browser).
- 1440: sommario a riga normale, nessuna altezza minima. **Regge.**

## Traduzioni (controllo per intero)

- Lette tutte le voci di `allyBuffDescriptionsIt.ts` contro la `description` inglese del catalogo: nessuna omissione di condizioni, durate o limiti.
- Termini: Blocco con lo Scudo, Impreparato (off-guard), Cacciare la Preda, Cercare, Seguire Tracce, Ricordare Conoscenza, Spingere, Sgambettare, Disarmare, Riposizionare, «TS su», Velocità sul terreno / di volo, aura cinetica, nomi dei vantaggi del cacciatore (Fitta, Superare in Astuzia, Precisione, Giustiziere): coerenti con glossario e catalogo.
- «the sworn trait» → «il tratto del giuramento» (Giuramento del Difensore): resa sensata (è il tratto del nemico scelto dal giuramento, non un tratto con un nome fisso) e non in conflitto con `oath` = «Giuramento» di `traitLabel.ts`. Il delegato la segnala come resa da confermare; per me può restare.

## Confronto con il report del delegato

- Conti (53 voci a regole su 76, 23 di libreria), file cambiati, note sulle sette voci: coincidono col codice.
- «Gli effetti di libreria non cambiano»: vero per l'aspetto; nel codice ricevono ora `effectId`, che serve solo al dettaglio e non viene mostrato.
- «Non fatto: dettaglio non nella vista dei servitori né in "Le mie offerte"»: coincide, nessun file di quelle viste è toccato.
- Le righe pronte per #767/#769 sono coerenti con le description di quelle voci, lette nel loro ramo solo attraverso il report: da ricontrollare quando si uniscono.

## Non verificato

- Nessun test eseguito (il ramo non è in questo worktree e non ho cambiato branch); niente browser.

## Da ricontrollare nel browser

- 375, IT: riga «Difesa a Tappeto» in «Dagli alleati», sommario «Descrizione» alto almeno 44 px, testo aperto senza scorrimento orizzontale.
- 1440, EN: carta di «Divine Health» con la riga della nota e «Description» chiuso.
- Controprova: «Benedire» senza dettaglio, in IT ed EN.

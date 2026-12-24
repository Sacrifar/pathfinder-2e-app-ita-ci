# Fix: descrizione delle offerte agli alleati, in italiano e visibile

## Esito

Il catalogo agli alleati aveva le `description` solo in inglese, e nessun punto dell'app le mostrava. Ora (decisione del coordinatore):

- tutte le 59 voci a regole, comprese le 6 tattiche arrivate con #767/#769, hanno l'italiano, con una guardia (le voci di libreria non hanno testo proprio);
- la riga dell'offerta in «Dagli alleati» e la carta dell'effetto hanno un dettaglio «Descrizione», chiuso di partenza (IT: traduzione; EN: `description`); gli effetti di libreria non cambiano;
- quattro note «a mano» sono righe della carta (`noteKeys`) su sette voci: Salute Divina; Blocco con lo Scudo concesso (Difesa a Tappeto, Sicurezza Superiore, Paragone dello scudo); Stendardo delle Fatture (due); Giunzione dell'acqua.

Non fatto: il dettaglio non è nella vista dei servitori né in «Le mie offerte».

## File cambiati

- `src/data/allyBuffDescriptionsIt.ts` (nuovo): mappa `key` → testo italiano, a parte per non confliggere con #767/#769.
- `src/data/allyBuffCatalog.ts`: `descriptionIt` nell'effetto; `noteKeys` sulle sette voci.
- `src/data/effectLibrary.ts`: campo `EffectDef.descriptionIt?`.
- `src/components/desktop/AllyEffectDescription.tsx` (nuovo), usato da `SituationalEffectsPanel.tsx` e `ActiveConditions.tsx`.
- `src/styles/situational-effects.css`, `src/i18n/it.ts`, `src/i18n/en.ts`.
- Test: `allyBuffDescriptionsIt.test.ts` (guardia), `AllyEffectDescription.dom.test.tsx`, `allyShieldOffers.test.ts` (tre carte hanno la riga del Blocco con lo Scudo).

## Comandi

- Guardia: rossa prima della mappa (modulo mancante); tolta poi la riga `aura:item:forge-warden`, 2 test rossi che nominano quella chiave.
- `AllyEffectDescription.dom.test.tsx`: 4 rossi prima del codice.
- 113 file di test collegati: 1474 verdi e 1 rosso (le carte degli scudi, aspettativa aggiornata), poi verde.
- `npx tsc -b` 0; lint senza errori (un avviso preesistente in `SituationalEffectsPanel.tsx`).

## Cosa NON è verificato

- Suite completa, audit, test:guardie, build (CI). Da guardare in CI: `testoIt.audit` (componente nuovo e righe nuove sulle carte).
- Aspetto nel browser, mai aperto.
- Le 6 traduzioni delle tattiche non sono state rilette da un revisore (le altre 53 sì).

## Da ricontrollare nel browser (1440 e 375, IT ed EN)

Serve la sessione con login: GM 5181 e giocatore 5182, chi concede e chi riceve nella stessa sessione. Chi riceve: `SC2-guerriero-alleato-scudo-L5`. Ogni riga sta nella scheda di chi riceve, pannello «Effetti situazionali», «Dagli alleati».

1. **Salute Divina.** Chi concede: Campione con il talento Salute Divina e l'interruttore dell'aura del campione acceso. Atteso: riga «Salute Divina» (EN «Divine Health»), sotto le righe dei bonus, con «▸ Descrizione» (EN «Description») chiuso. Toccandolo si apre «Ottieni un bonus di stato di +1 ai tiri salvezza contro malattie e veleni…» (EN «You gain a +1 status bonus to saves against diseases and poisons…») e la spunta non cambia. Spuntata l'offerta, la carta ha la riga «Anche +1 alle prove semplici per riprendersi dai danni persistenti da veleno: aggiungilo a mano (la scheda non ha questo tiro).» (EN «Also +1 to flat checks to recover from persistent poison damage: add it by hand (the sheet has no roll for them).») e il dettaglio chiuso.
2. **Blocco con lo Scudo concesso.** Chi concede: `SC4-guardiano-difesa-tappeto-L14`, scudo alzato, offre «Difesa a Tappeto». Carta di chi riceve: «Chi te lo concede può usare Blocco con lo Scudo contro un colpo diretto a te.» (EN «Whoever gives you this can Shield Block a hit against you.»).
3. **Stendardo delle Fatture.** Chi concede: un personaggio con lo Stendardo delle Fatture indossato o impugnato. Carta: «Con gli incantesimi che infliggono danni più volte, la resistenza vale solo per la prima.» (EN «For spells that apply damage more than once, the resistance applies only to the first instance.»).
4. **Giunzione dell'acqua.** Chi concede: Cineticista con la Giunzione d'Aura dell'acqua, aura attiva. Carta: «I fuochi non magici nell'aura si estinguono.» (EN «Non-magical fires in the aura are extinguished.»).
5. **Controprova.** Un'offerta di «Benedire» (voce di libreria): né la riga né la carta hanno «Descrizione».
6. **375 px.** Il sommario «Descrizione» è alto almeno 44 px; il testo aperto va a capo senza scorrimento orizzontale. A 1440 il sommario è una riga normale.

## Voci di #767 / #769

Unita la base 83099a0b8 (un solo conflitto, sugli import di `testoItComponenti.ts`): aggiunte le 6 descrizioni delle tattiche. Dopo l'unione: 115 file di test collegati (1512 test) verdi, guardia compresa; `testoIt.audit` 10 verdi e 3 saltati (giro completo); `tsc -b` 0.

## Visto di passaggio

Niente altro.

## Nomi da confermare

Nessun nome di voce nuovo: nei testi ci sono i nomi già nel catalogo (compresi «Fitta», «Superare in Astuzia», «Giustiziere») e i termini di glossario e interfaccia. Resa scelta senza un riferimento:

- the sworn trait → «il tratto del giuramento»

## Decisioni

- Testi in un file a parte invece che dentro ogni voce.
- Le voci di libreria restano fuori dalla guardia e senza dettaglio: non hanno testo proprio.
- Sommario da 44 px solo sotto i 768 px, come gli altri comandi del pannello: al computer non allunga le carte.

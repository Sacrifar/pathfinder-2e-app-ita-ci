# Fix: nomi italiani duplicati (24 rinomine approvate)

Branch: `claude/fix-nomi-duplicati-ad14b5`. Origine: [proposta-nomi-duplicati.md](proposta-nomi-duplicati.md), approvata dall'utente il 2026-11-13. Rinominata sempre la voce con il nuovo nome della tabella; l'altra voce del gruppo tiene il nome attuale.

## Rinomine applicate (sezione `names` di `src/data/i18n/<categoria>.it.json`)

| File | Inglese | Prima | Dopo |
|---|---|---|---|
| equipment | Longsword (B007) | Spadone | Spada Lunga |
| equipment | Warning Snare | Trappola d'Allarme | Trappola d'Avvertimento |
| equipment | Scourge | Flagello | Gatto a Nove Code |
| equipment | Blink Blade | Lama Lampo | Lama del Balzo |
| equipment | Demolishing | Demolitore | Demolitrice |
| equipment | Lance | Lancia | Lancia da Cavaliere |
| feats | Security | Sicurezza | Protezione Duratura |
| feats | Battering Wings | Ali Battenti | Ali Percuotenti |
| feats | Targeting Strike | Colpo Mirato | Colpo di Puntamento |
| feats | Careful Explorer | Esploratore Cauto | Esploratore Accorto |
| feats | Slay | Abbattere | Trucidare |
| feats | Daunting Spell | Incantesimo Intimidatorio | Incantesimo Scoraggiante |
| feats | Staggering Blow | Colpo Stordente | Colpo Barcollante |
| feats | Redirecting Shot | Colpo Deviante | Colpo Reindirizzante |
| feats | Loyal Warhorse | Destriero Fedele | Destriero da Guerra Leale |
| feats | Ward Mind | Mente Protetta | Mente Custodita |
| feats | Haphazard Repair | Riparazione Improvvisata | Riparazione Approssimativa |
| feats | Miniaturize | Rimpicciolire | Miniaturizzare |
| feats | Quick Spring | Balzo Rapido | Slancio Rapido |
| feats | Thrash | Sferzata | Scossone |
| feats | Terrifying Mien | Aspetto Terrificante | Portamento Terrificante |
| spells | Soothe | Calmare | Lenire |
| spells | Gale Blast | Raffica di Vento | Turbine di Vento |
| spells | Gentle Landing | Atterraggio Morbido | Atterraggio Dolce |

## Riferimenti aggiornati nelle descrizioni

Trovati cercando in tutti i `*.it.json` (anche `deities/`) ogni `@UUID[...]{Nome vecchio}` e ogni menzione in chiaro del vecchio nome, poi controllando l'inglese di destinazione. Gli `@UUID` senza parentesi graffe (testo preso dalla tabella dei nomi) si aggiornano da soli.

| File | Dove | Cambio |
|---|---|---|
| `equipment-combat.it.json` | 3 voci con `@UUID[…Item.Gale Blast]{Raffica di Vento}` (liste di incantesimi) | `{Turbine di Vento}` |
| `spells.it.json` | `@UUID[…Item.Gentle Landing]{Atterraggio Morbido}` (incantesimo di volo) | `{Atterraggio Dolce}` |
| `feats.it.json` | `XenKYUBMWZQQ7niM` (Barbaro, «Effettui una @UUID[…Thrash]. Durante questa Sferzata…») | «Effettui uno … Durante questo Scossone» (maschile) |
| `equipment-combat.it.json` | `qLhb5ZvIDOmbwvc9`: `Item.Lance]{lancia} +1` | `{lancia da cavaliere} +1` |
| `backgrounds.it.json` | `vE6nb2OSIXqprDXk`: «una lancia scadente @UUID[…Lance]» | «una lancia da cavaliere scadente» |

Lasciati invariati perché puntano all'altra voce del gruppo: `Item.Gust of Wind]{Raffica di Vento}`, `Item.Calm]{Calmare}`, `Item.Bane]{Flagello}`, `Item.Assurance]{Sicurezza (…)}`, «Destriero Fedele» (Faithful Steed), «Riparazione Improvvisata» (Improvised Repair). Il `{Demolitore}` del giornale `Mk7ECwe1a971WyWl` (feats) è un'altra voce (archetipo Wrecker), non la runa Demolishing.

## Whitelist e test

- `src/data/i18n/nomi-duplicati-whitelist.json`: tolti 24 gruppi (B007 incluso). Restano le 5 coppie `coppia-legacy-remaster` **più un residuo da decidere**: `Bane / Flail` entrambe «Flagello» (vedi sotto).
- `nomiDuplicati.test.ts`: il test «B007 documentato come bug aperto» è sostituito da «B007 risolto» (Longsword «Spada Lunga», Greatsword «Spadone»); nuovo test su tutte le 24 rinomine (voce rinominata = nuovo nome, voce che resta = vecchio nome); nuovo test sul contenuto della whitelist.

## Cose che richiedono una decisione o un file fuori area

1. **Residuo Bane / Flail**: la proposta lascia «Flagello» sia alla runa Bane (liv. 4) sia all'arma Flail (liv. 0), quindi il gruppo resta un duplicato su due voci distinte. Ho tenuto una voce di whitelist `bug-candidato` per questo e non ho inventato un nome. Serve un nome per una delle due (terminologia nuova, da decidere: non applicata).
2. **Fuori area, APPLICATI dopo l'autorizzazione del coordinatore** (secondo commit; nomi già approvati). In `wizardSchoolDescriptionsIt.ts:23` ho cambiato anche «Atterraggio Morbido» → «Atterraggio Dolce» al 1° rango (nei dati inglesi della scuola è Gentle Landing), non previsto dal messaggio ma stessa riga e stessa rinomina:
   - `src/data/weaponRunes.ts:723` — runa `demolishing`, `nameIt: 'Demolitore'` → «Demolitrice» (altrimenti il selettore rune e il browser equipaggiamento divergono).
   - `src/data/classSpecializations.ts:261` — musa Maestro del Bardo: «l'incantesimo Calmare» è Soothe → «Lenire».
   - `src/data/wizardSchoolDescriptionsIt.ts:23` — «trucchetti: Raffica di Vento, Disperdere il Detrito» è Gale Blast (trucchetto) → «Turbine di Vento» (la riga 20, 1° rango, è Gust of Wind e resta).
   - `src/data/classSpecializationDescriptionsIt.ts:65` («1°: … Raffica di Vento») è Gust of Wind: resta.
3. «Sferzata Collaterale» (Collateral Thrash) resta com'è: non rientra tra le 24 rinomine e si legge ancora bene accanto a «Scossone».

## Verifiche

- `npx vitest run src/data/i18n src/i18n`: 6 file, 42 test verdi.
- `npm run check:delegato -- --base test/controlli-audit`: VERDE (area, residui, stili, chiavi i18n, dati, tsc -b 0 errori, eslint).

## Non verificato

- Nessuna verifica a schermo (nessun browser).
- Non ho cercato menzioni in chiaro dei vecchi nomi nei testi in `it.ts`/`translations.ts` oltre ai grep elencati; i riferimenti agli altri membri del gruppo non sono stati modificati.
- Il codice non cita per nome italiano le voci rinominate, salvo i tre file fuori area sopra.

## Da ricontrollare nel browser (1440 e 375 px)

- Selettore armi: cercare «Spada Lunga» (1d8, una mano) e «Spadone» (d12, due mani); cercare «Lancia da Cavaliere» e «Lancia».
- Selettore talenti (Guerriero/Campione/Barbaro): «Scossone» (Barbaro 8) e «Sferzata» (4); «Protezione Duratura» (Campione 4) e «Sicurezza»; dettaglio del talento di Barbaro che cita «Scossone».
- Browser incantesimi: «Lenire» (rango 1) e «Calmare» (rango 2); «Turbine di Vento» e «Raffica di Vento».

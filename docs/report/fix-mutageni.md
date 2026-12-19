# Mutageni dell'Alchimista

## Esito

Fatti i tre talenti del brief (primo giro) e i sei punti chiesti dal coordinatore nella stessa PR (secondo giro): PF temporanei del Mutagenista; fiale di campo, Scoperta di Campo e Fiale Avanzate; Mutageno Rivitalizzante e Rigurgita Mutageno; Mutageno Ardente; Estendere Elisir ed Elisir Eterno; Colosso contato una volta. Branch `claude/fix-mutageni` (da `origin/lavoro/migliorie-6`, `e8bf4f268`), PR #727 in bozza. `check:delegato` e `test:guardie` **non eseguiti**: il brief li riserva al via del coordinatore.

Da dove si beve un mutageno: dalla **libreria degli effetti** (+Bonus → Effetti, `handleAddEffect` → `activateDrunkEffect`) e dagli **interruttori fisici** del modale Alchimista (Bestiale, Colosso, Argentovivo). L'inventario non ha un comando «bevi». Nessun mutageno è un effetto `received`, quindi il GM non può regalarne, e il catalogo delle offerte degli alleati non ne ha.

## File e comportamento

| File | Comportamento |
|---|---|
| `src/utils/mutagenRules.ts` (nuovo) | riconosce i mutageni; toglie lo svantaggio (Mutageno Perfetto o fiala di campo); raddoppio di Estendere Elisir; 1d4 di Ardente sui Colpi; resistenza delle Fiale Avanzate; promemoria sui due o tre mutageni |
| `src/utils/mutagenDrink.ts` (nuovo) | la bevuta: PF temporanei del Mutagenista con l'attesa di 1 minuto, contatore raddoppiato, dose nuova senza fiala né additivo di prima |
| `src/utils/mutagenDuration.ts` (nuovo) | Persistente, Elisir Eterno, fine dei mutageni col riposo lungo |
| `src/utils/mutagenActions.ts` (nuovo) | quali spunte e pulsanti mostrare su un mutageno acceso e cosa fanno |
| `src/utils/mutagenTimers.ts` (nuovo) | contatori che calano coi turni (attesa dei PF temporanei, fiale) e spunta Ardente |
| `src/hooks/useMutagenAction.ts` (nuovo) | i tiri: cura, acido, 2d4 da fuoco, TS su Tempra ritirato |
| `MutagenControls.tsx`, `PhysicalMutagenControls.tsx` (nuovi), `ActiveConditions.tsx`, `AlchemistModal.tsx`, `DesktopCharacterLayout.tsx` | controlli sulla carta (desktop e mobile) e sotto l'interruttore fisico acceso; durata «Indefinita», «Fino alle prossime preparazioni giornaliere» o raddoppiata |
| `effectInstances.ts`, `effectDescribe.ts`, `compositionDuration.ts`, `turnEffects.ts`, `recalcDefenses.ts`, `weaponOptionalModifiers.ts`, `RestModal.tsx` | applicano le regole sopra a numeri, carta, contatori, difese, Colpi e riposo |
| `alchemistPhysicalMutagens.ts`, `initiativeSkill.ts` | niente malus col Perfetto, con la fiala o se la carta dello stesso mutageno è accesa; il -2 del modale non entra due volte nell'iniziativa |
| `alchemistResearchField.ts`, `alchemistSimpleFeats.ts` | formula dei PF temporanei corretta; `hasBlazingMutagen` |
| `types/character.ts` | `ActiveEffect.persistent` / `eternal`; `persistentMutagenUsed`, `mutagenTempHpLock`, `mutagenVials`, `mutagenBlazing` |
| `src/i18n/en.ts`, `it.ts` | chiavi `effects.*` |
| `docs/audit/alchemist.md`, `overrides/alchemist.json`, `docs/MAPPA-APP.md` | 11 righe aggiornate; conteggi A 20, B 69, C 25, P 17; §2.5, riga «Mutageni» |

Regole implementate (frase del testo → comportamento):

- **Mutageno Perfetto** (talento legacy, non è nel Player Core 2): «When under the effect of a mutagen you crafted, you do not suffer its drawback.» Spariscono modificatori negativi, debolezze, peggioramenti del grado di successo e spunta del Sereno. Non per i mutageni arrivati da un alleato.
- **Mutageno Persistente** (PC2, txt 4333): spunta facoltativa, una al giorno; toglierla libera l'uso e rimette il contatore.
- **Scoperta di Campo Superiore** (13°): due mutageni contano già entrambi; aggiunti i promemoria.
- **PF temporanei del Mutagenista** (PC2, txt 3906): «Intelligence modifier (minimum 0) plus half your level», poi niente di nuovo per 1 minuto. La vecchia `getMutagenistTemporaryHP` applicava il minimo alla somma: corretta.
- **Fiala di campo** (1°): spende 1 Fiala Versatile, toglie lo svantaggio del mutageno scelto per 1 minuto.
- **Fiale Avanzate** (11°): «resistance to physical damage… equal to half your level» finché dura la fiala.
- **Scoperta di Campo** (5°): «you can end the effect of the mutagen to reroll the save».
- **Mutageno Rivitalizzante / Rigurgita Mutageno**: 1d6 ogni 2 livelli (cura, o acido con TS base su Riflessi contro la CD di classe); «The mutagen's duration immediately ends.»
- **Mutageno Ardente** (8°): 1d4 persistenti da fuoco sui Colpi in mischia (tiro a parte, mai nel totale); alla spunta 2d4 persistenti su di sé; si toglie la spunta quando quel danno finisce.
- **Estendere Elisir** (12°): durata e contatore dei mutageni raddoppiati.
- **Elisir Eterno** (16°): spunta solo se il livello dell'oggetto è al massimo metà del tuo; «If you later consume a different elixir and make it indefinite, the effect of the previous indefinite elixir ends»; il riposo tiene acceso solo quello.

## Censimento dei talenti che toccano i mutageni

| Talento o privilegio | Stato |
|---|---|
| Persistent Mutagen, Perfect Mutagen, Greater Field Discovery (Mutagenist) | fatti |
| PF temporanei, fiale di campo, Field Discovery, Advanced Vials | fatti |
| Revivifying, Regurgitate, Blazing Mutagen, Extend Elixir, Eternal Elixir | fatti |
| Mutant Physique | già funzionava; aggiunto il test |
| Mutant Innervation (mutageni cognitivi) | non fatto: il cognitivo non è in libreria |
| Mutagenic Flashback, Alchemical Revivification, Combine Elixirs | non fatto |

## Comandi eseguiti (con risultato)

Primo giro:

- `npm run generate:pf2e-data`: ok.
- Test dei mutageni 24 su 24; area (i18n, effetti, turni, riposo, salvataggio, Alchimista, situazionale, mobile): 46 file verdi; altri 18 file (`RestModal*`, cicli di import, slot e slug): verdi.

Secondo giro (tutti con 2 fork):

- Dopo ogni punto: `npx tsc -b` pulito e test pertinenti verdi prima del commit. Eccezione: `51b3d7293` è stato committato con un test rosso (comandi concatenati con `;`), corretto dal commit successivo `9b56a9dce`.
- Sullo stato finale: 68 file (mutageni, turni, riposo, durata, effetti, scheda desktop, modale, `ActiveConditions`, iniziativa, Colpi, i18n, cicli di import, Ira): 66 verdi, 2 rossi più un errore d'ambiente del test nuovo (`jsdom` non installato: usato `happy-dom`). Rossi: una forma italiana vietata («danni da fuoco persistenti») e un test nuovo con un mutageno che la libreria non ha. Corretti; rilanciati i18n, `mutagenDrink` e `useMutagenAction`: verdi.
- `npx vitest run -c vitest.isolated.config.ts src/gameDataModuleScan`: verde.
- `npx eslint` su `src/utils`, `components/desktop`, `hooks`, `i18n`, `types`: 0 errori, nessun avviso nei file nuovi.
- `test:guardie` e `check:delegato`: **non eseguiti**; la CI la lancia il coordinatore.

Dopo l'unione di `origin/lavoro/migliorie-6` (`663173d58`, nessun conflitto):

- `npx tsc -b`: pulito.
- 71 file pertinenti (mutageni, iniziativa, turni, riposo, durata, effetti, scheda desktop, modale, i18n, cicli di import), 2 fork: 70 verdi; `DesktopCharacterLayout.dualClass` rosso per un timeout del worker (`Timeout calling "fetch"`), verde rilanciato da solo.

## Checklist

1. Test rosso prima del fix: primo giro sì (con 4 eccezioni). Secondo giro: due test del Colosso visti rossi prima del fix; per gli altri punti il codice è venuto prima e i test sono stati controllati spegnendo il fix (vedi sotto).
2. Stringhe EN e IT: sì, nelle due lingue (guardie i18n verdi).
3. Nomi inglesi in interfaccia italiana: no; «entro 9 m».
4. Slug e `_id`: sì per i talenti nuovi e vecchi.
5. Livello: sì (soglie di ogni talento, ritorno al livello alto per Perfetto e Persistente).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati: no; si salvano scelte e contatori del giocatore.
8. Desktop e mobile: stesso componente sulla carta e nel modale; da vedere a 1440 e 375.
9. Doppia applicazione: Colosso da modale e libreria corretto (penalità, iniziativa, PF temporanei del Mutagenista).
10. Report uguale al codice: sì.
11. Regola dal manuale: sì; dove il txt e il JSON differiscono è scritto in Decisioni.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: sì, test per famiglia sugli svantaggi.
14. Test di tutta l'area: sì, elenco sopra; la suite intera la copre `check:delegato`.
15. Tutte le strade dello stesso dato: sì (libreria e interruttori fisici; carta e modale). Le spunte di durata valgono solo per le carte (Decisioni).
16. Collisioni e doppioni: la carta e l'interruttore dello stesso mutageno mostrano i pulsanti una volta sola (sulla carta).

## Test visti rossi prima del fix

- Primo giro: con le correzioni spente 20 rossi e 4 verdi per costruzione.
- Colosso doppio: 2 rossi prima del fix.
- Spegnendo il fix, rossi: PF temporanei 6, Estendere/Eterno 6, fiale e Scoperta 6, Rivitalizzante/Rigurgita 2, Ardente 2 (il terzo è il controllo negativo).
- **Non visti rossi**: `useMutagenAction.dom.test.tsx` e il test «l'interruttore dello stesso mutageno già acceso come carta», scritti dopo il codice.

## Misure CSS

Nessun CSS toccato (riusate le classi `effect-source` e `effect-ally-renew-btn`).

## Da ricontrollare nel browser

Base per tutte: importare `scripts/qa/fixtures/O3S3-alchimista-bomba-progetti-L5.json`, lingua italiana. La fixture non ha il campo di ricerca: scegliere **Mutagenista** dal builder, poi portare il livello indicato. Se manca la risorsa «Fiale Versatili», aggiungerla dal pannello Risorse. A 1440 e 375.

Nomi nella libreria (+Bonus → Effetti): «Mutageno Juggernaut (Inferiore)», «Mutageno Corpo di Pietra (Inferiore)», «Mutageno Sereno (Inferiore)».

1. **Perfetto.** Livello 20, talento «Mutageno Perfetto»; annota Tempra, Volontà, Percezione; attiva il Juggernaut inferiore. Atteso: Tempra +1, Volontà e Percezione invariate; la carta dice «Mutageno Perfetto: nessuno svantaggio (mutageni fatti da te)». Al 19° il -2 torna.
2. **Perfetto, modale.** Carta spenta; modale Alchimista → Panoramica → «Mutageni fisici» → Argento Vivo. Atteso: PF invariati, nessun -2 a Tempra, bonus ai Riflessi.
3. **Persistente.** Livello 16, talento «Mutageno Persistente»; attiva il Juggernaut, spunta «Mutageno Persistente…»: durata «Fino alle prossime preparazioni giornaliere». Su un secondo mutageno la spunta è disattivata, «già usato oggi». Riposo lungo: carte via, uso di nuovo disponibile.
4. **Due mutageni.** Livello 12: su entrambe «Due mutageni non funzionano insieme…»; al 13° sparisce.
5. **PF temporanei.** Livello 10, attiva il Corpo di Pietra. Atteso: PF temporanei = modificatore di Intelligenza + 5; sulla carta il pulsante «PF temporanei del Mutagenista: di nuovo tra 10 round. È passato 1 minuto»; premuto, sparisce.
6. **Fiala di campo.** Livello 12, Juggernaut: annota Volontà e le Fiale; premi «Bevi una fiala di campo…». Atteso: il -2 sparisce, una Fiala in meno, resistenza fisica 6 nelle difese, pulsante «Svantaggio soppresso per altri 10 round. È passato 1 minuto»; premuto, -2 e resistenza tornano com'erano. Con 0 Fiale: «Fiala di campo: non hai Fiale Versatili», spento.
7. **Scoperta di Campo.** Livello 5, Juggernaut: premi «Scoperta di Campo: ritira il TS su Tempra e chiudi il mutageno». Atteso: si apre il tiro di Tempra e la carta sparisce. Al 4° il pulsante non c'è.
8. **Rivitalizzante e Rigurgita.** Livello 8 con i due talenti: pulsanti «…recupera 4d6 PF…» e «…4d6 danni da acido entro 9 m, CD …». Ognuno apre il suo tiro e chiude la carta.
9. **Ardente.** Livello 8, talento «Mutageno Ardente»: spunta sulla carta → tiro 2d4 persistente da fuoco. Nel tiro dei danni di un Colpo in mischia c'è il pulsante del danno persistente 1d4 da «Mutageno Ardente»; in un Colpo a distanza no. Tolta la spunta, sparisce.
10. **Estendere ed Eterno.** Livello 16 con i due talenti: «Mutageno Juggernaut (Moderato)» mostra durata 20 minuti e «Estendere Elisir: durata raddoppiata». Spunta «Elisir Eterno…»: «Indefinita». Spuntandola su un secondo mutageno il primo sparisce. Il riposo lungo lascia solo quello. «Mutageno Corpo di Pietra (Superiore)» non ha la spunta.
11. **Tutti i controlli insieme.** Mutagenista 16 con Persistente, Eterno, Ardente, Rivitalizzante, Rigurgita, Estendere: una carta con tre spunte e cinque pulsanti dalle etichette lunghe (PF temporanei, fiala, Scoperta, Rivitalizzante, Rigurgita). A 375 e 1440 tutto va a capo dentro la carta, senza scorrimento orizzontale. Lo stesso sotto gli interruttori del modale.

## Non verificato

- Niente browser (come da brief). `check:delegato`, `test:guardie`, suite completa, build.
- La scheda non sa se l'oggetto è `infused` né se il mutageno è di tua creazione: un mutageno acceso a mano è trattato come fatto da te.
- La CD di Rigurgita per un Alchimista preso come archetipo (si calcola la CD di classe del personaggio con Intelligenza): non provata.
- Sanguigno (sanguinamento) e Sangue di Guerra (prova piatta): svantaggio solo testuale.
- Scoperta Superiore: non segnalato un polimorfismo non mutageno sopra due mutageni.
- Sceso di livello, le spunte già messe (Persistente, Eterno) restano sulla carta.

## Visto di passaggio

- `src/data/translations.ts`, `'Revivifying Mutagen'`: la `descriptionIt` non corrisponde al talento (parla di un tiro salvezza contro un altro mutageno).
- `src/utils/alchemistMutagens.ts`: codice vecchio che legge `activeMutagen`, con Rigurgita come azione gratuita.
- Modale Alchimista, scheda «Mutageni»: la riga informativa su Rivitalizzante ora ripete quello che fa il pulsante.
- La libreria non ha i mutageni cognitivo, bestiale, argentovivo, drakeheart (il cognitivo è una formula iniziale del Mutagenista).
- `docs/audit/alchemist.md` è indietro rispetto allo script (colonna «rif» e righe di altri lotti): aggiornate solo le mie.

## Decisioni (opzione consigliata)

1. Persistente, Elisir Eterno e Ardente sono spunte del giocatore: i testi dicono «you can».
2. Due mutageni: promemoria, nessuna rimozione né blocco.
3. Riposo lungo = preparazioni giornaliere: chiude tutti i mutageni tuoi salvo quello spuntato Eterno; gli interruttori del modale si spengono. Riscritto il vecchio test che lasciava accesi i non persistenti con Elisir Eterno.
4. Persistente, Elisir Eterno ed Estendere valgono per le carte, non per gli interruttori del modale (non hanno durata).
5. **D1, differenze col Player Core 2 stampato (scelta del coordinatore: si tiene il JSON di Foundry, che probabilmente segue un'errata).**
   - Fiala di campo (txt riga 3907): il libro dice «until the beginning of your next turn», il JSON del privilegio «for 1 minute». Nel codice: 1 minuto. Estendere Elisir non raddoppia la fiala.
   - Mutageno Rivitalizzante (txt riga 4053): il libro dice «1d6 … for every 2 item levels of the required mutagen (minimum 1d6 HP)», il JSON 1d6 ogni 2 livelli del personaggio. Nel codice: livelli del personaggio.
6. Resistenza delle Fiale Avanzate: finché un mutageno con la fiala è acceso.
7. Scoperta di Campo: il tiro si ripete col modificatore di prima (si ritira lo stesso tiro), poi il mutageno finisce. Lettura alternativa: ritirare senza i bonus del mutageno.
8. Cura, acido e 2d4: la scheda tira, i PF li cambia il giocatore. Anche i PF temporanei scaduti si abbassano a mano.
9. Attesa e fiale calano solo coi turni in iniziativa; fuori c'è il pulsante «È passato 1 minuto».
10. Ardente: raddoppia sul critico come ogni persistente; solo sui mutageni tuoi.

## Altri lettori controllati

`getActiveRules` (tramite `instantiateEffect`), `describeActiveEffect`, `listOptionalRollModifiers`, `getWeaponOptionalModifiers`, `recalculateResistances`, `applyPhysicalMutagenBuffs`, `RestModal`, `migrateCharacter`, turni e fine combattimento, `firebaseSync` (toglie i campi `undefined`). Sovrapposizione con la PR #726 (aperta verso lo stesso branch al momento del primo giro): `RestModal.tsx`, `types/character.ts`, i18n, `compositionDuration.ts`.

## Advisor

1. Prima dei test del primo giro: sovrapposizione con #726, test per famiglia sugli svantaggi, entrambi i percorsi del Perfetto.
2. Prima del primo push: `tsc -b`, cicli di import, `gameDataModuleScan`, test del riposo.
3. Prima del secondo giro: ordine dei punti, ingresso unico della bevuta, formula dei PF temporanei, un solo richiamo per le azioni sulla carta.
4. A punti committati: percorsi di bevuta (ricontrollati con grep), test dei tiri, interruttore più carta dello stesso mutageno, correzioni al report.

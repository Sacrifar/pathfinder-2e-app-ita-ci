# Icone dei tipi di danno

Coordinatore: «Coordinatore unico handoff», `local_c238f055-0182-4e36-8c0b-f20fad1ce587`. Branch `claude/icone-tipi-danno-a99317` (commit sul branch, niente push).

## Esito
Come chiesto dall'utente («per le icone già esistenti usa quelle»), le icone esistenti sono riusate ovunque si adattassero; Codex (gpt-6.1-sol, effort high, due giri) ha disegnato solo le **4 che mancavano**, nello stile del set (un solo `outline()`, tratto 1,8, griglia 24, `currentColor`, variante compatta dove serve). Le formule dei danni nell'interfaccia NON sono cambiate.

## Mappa `DAMAGE_TYPE_ICON` (`src/icons/damageTypes.ts`, 17 tipi, precision incluso)
| Tipo | Icona | Origine |
|---|---|---|
| bludgeoning | `hammer` | esistente («Martello / danno contundente») |
| piercing | `spear` | esistente |
| slashing | `damage-slashing` | NUOVA (tre graffi) |
| fire | `fire` | esistente |
| cold | `damage-cold` | NUOVA (fiocco; compatta = asterisco) |
| electricity | `lightning` | esistente |
| acid | `damage-acid` | NUOVA (goccia + corrosione; compatta) |
| sonic | `damage-sonic` | NUOVA (altoparlante + onde; compatta) |
| force | `damage-force` | NUOVA (dardo con tre scie; l'esistente `force` sembrava «ricarica», su richiesta utente) |
| vitality | `sun` | esistente («Sole / vitalità») |
| void | `damage-void` | NUOVA (sfera con tentacoli; l'esistente `void` sembrava «chiudi», su richiesta utente). Leggibilità media a 14 px: può ricordare medusa/medaglia, da rivedere in uso |
| spirit | `ghost` | esistente («Spirito / eidolon») |
| mental | `brain` | esistente |
| poison | `poison` | esistente |
| bleed | `blood` | esistente |
| untyped | `damage-untyped` | NUOVA (cerchio barrato con tratti di colpo; `explosion` era ambigua, su richiesta utente). Può ricordare «vietato/vuoto» |
| precision | `target` | esistente |

Storia: al primo giro Codex aveva disegnato 11 icone; confrontandole con il catalogo (`docs/report/icone-tipi-danno-esistenti-vs-nuove.jpg`) per 7 tipi ne esistevano già di adatte, quindi quei disegni sono stati eliminati (nessun doppione). Per slashing non esiste nulla di equivalente (`sword`/`axe`/`dagger` sono armi): tenuta la nuova.

## File
`src/icons/damage.ts` (nuovo, 4 icone di Codex), `src/icons/damageTypes.ts` (nuovo), `src/icons/geometry.ts`, `src/icons/names.ts` (4 voci, etichette coerenti col glossario: contundente non serve più; «sonoro», «tagliente», «freddo», «acido»), `src/icons/registry.test.ts` (test: tutti i 17 tipi mappati, valori esistenti in `iconNames`, compatte di acid/sonic/cold diverse dal corpo pieno), `docs/lezioni/dev-server-browser.md` (lezione).

## Anteprima (percorsi nel repo, durevoli)
- `docs/report/icone-tipi-danno-anteprima.html` (14/16/24/48 px + 16 piena, tema chiaro e scuro, riga «formula» a 16 px; aprirla con un file server o direttamente nel browser).
- Screenshot: `docs/report/icone-tipi-danno-anteprima.jpg` (fine tema chiaro + inizio tema scuro), `docs/report/icone-tipi-danno-formula-chiaro.png` (riga formula e prime righe), `docs/report/icone-tipi-danno-esistenti-vs-nuove.jpg` (confronto esistenti/nuove).

## Verifiche
- `npx vitest run src/icons --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=3`: 7/7 verdi (dopo la riduzione a 4 icone).
- `npx tsc -b`: 0 errori. eslint sui file toccati: 0 problemi. `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<file>"`: ESITO VERDE (eseguito sul primo commit; da rilanciare sull'ultimo, vedi commit).

## Da ricontrollare nel browser
- Le icone nuove (tagliente, freddo, acido, sonoro) dentro le formule reali quando verranno usate (fase futura): a 14-16 px la compatta del freddo è un asterisco, quella dell'acido una goccia con onda.
- Giudizio di leggibilità dato solo sull'anteprima statica, non nelle schede.

## Decisioni richieste
Nessuna. L'utente ha chiesto di rifare force, void e untyped (fatte: 3 nuove, in tutto 7 icone di Codex: slashing, cold, acid, sonic, force, void, untyped) e ha confermato `blood` così com'è. Le icone `force`/`void` originali non sono state toccate (usate altrove). Void e untyped hanno leggibilità media: se non convincono, si rifanno.

## Advisor
Primo consulto dopo il primo giro di Codex (non prima della scelta dell'approccio come chiedeva il brief; l'approccio era comunque dettato dal codice: riuso + creazione del mancante). Esito: 5 icone illeggibili (T, piuma, macchia, freccia «su», quasi-void) → Codex rilanciato con geometria concreta; segnalati i tre riusi ambigui; richiesto di non dichiarare «nessun doppione» senza aver scorso tutto il catalogo. Secondo consulto prima della consegna: ha trovato che la ricerca degli esistenti era incompleta; completata (catalogo intero) e 7 icone nuove sostituite da esistenti; riviste anche screenshot (entrambi i temi, formula a 16 px) e riga di lezione.

## Codex
`service_tier = "default"` presente in `~/.codex/config.toml` (nessun `priority`): chiesto, l'utente ha detto di procedere (via coordinatore). Lanciato 2 volte con stdin da /dev/null, solo `src/icons/damage.ts`.

Lezione nuova: docs/lezioni/dev-server-browser.md — il browser integrato non fa screenshot di file `file://`: servire l'HTML con un piccolo `http.createServer` nello scratchpad.

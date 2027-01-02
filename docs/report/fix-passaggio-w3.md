# Fix dei «visto di passaggio», terzo giro (branch `claude/fix-passaggio-w3`)

Base `origin/lavoro/migliorie-6` a c05d0f061.

## Esito

I tre punti del brief, più gli altri casi uguali trovati strada facendo.

Regola usata: Player Core, glossario, «bleed (damage type) A type of persistent damage». Una regola Foundry di sanguinamento senza `category` è persistente: è un pulsante, mai un addendo del danno. Il persistente che vale a ogni colpo si raddoppia sul critico; quello «solo su critico» no.

### Sanguinamento (o spirituale persistente) che entrava nel totale del danno

| Caso | Prima | Dopo |
|---|---|---|
| Punta del Bisturi, Trafiggere l'Occhio, Marchio Demoniaco, Attacco di Preghiera | dadi di sanguinamento nel tiro del danno | pulsante del persistente |
| Armi: Kukri Dissanguante, Lama Dorata di Mzali, Mazza Rosso Sangue, Artiglio della Tigre, Frammento dell'Autodistruzione, Cacciatore Vanitoso, Callooh Callay, Lama Succhiasangue | spunta o danno del Colpo | pulsante del persistente |
| Forme da battaglia: Barbazu (falcione), Piscodaemon (artiglio) | 1d6 di sanguinamento sommato al danno della forma | voce persistente a parte |
| Forma di Triceratopo (corno, su critico) | non diceva «persistente» | lo dice |
| Aculei Perforanti (shisk) | spunta «solo critico» sommata al danno | pulsante del persistente (Mwangi Expanse: «1d4 persistent bleed damage»; la description Foundry omette «persistent») |

### Persistenti che al tavolo non si potevano tirare

| Caso | Prima | Dopo |
|---|---|---|
| Finalizzatore Sanguinante | spunta a valore 0 | la spunta resta (dice quale finalizzatore è) più il pulsante, raddoppiato sul critico |
| Mietitura Mortale (Esemplare) | promemoria | pulsante spirituale persistente |
| Posizione della Tigre, 1d4 sul critico | non calcolato | pulsante «solo su colpo critico» |
| Fendente della Tigre | promemoria | secondo pulsante 1d4+For, da usare al posto dell'1d4 |
| Carica Cornuta, Lotta alla Gola, Debilitazione Sanguinosa | promemoria | pulsante (la penalità a Fuggire resta sulla spunta) |
| Colpo Perspicace con Rapporti Accurati | niente sul Colpo | pulsante, 1 di sanguinamento |
| Critico Brutale | niente: né il sanguinamento né il dado in più | pulsante da 2 dadi dell'arma e spunta «solo critico» da 1 dado |
| Arma Sacra, Proiettile Fatale | niente | spunta «solo critico» col dado dell'arma (il dado fatale, se l'arma è fatale) |

### Altro

- Strumento di Zelo: la spunta inglese ora dice «(+ Slowed 1)» come l'italiana (il talento: il bersaglio è rallentato 1).
- Colpo Magico Frantumante: i 2d6 di forza non si raddoppiavano sul critico (`undoubled`). Il testo dice «If the attack hits, it deals an additional 2d6 force damage»: è danno del colpo, si raddoppia.
- `optionalRollStore.ts`: una spunta `undoubled` ora rispetta `critical`. Nessuna fonte di oggi usava i due insieme: difetto latente.
- Persistente di tipi diversi della stessa arma: venivano sommati in un tiro solo col primo tipo (Lama Dorata di Mzali: fuoco e sanguinamento). Ora un pulsante per tipo.
- Sul pulsante del persistente la condizione («solo se: …») è scritta, non solo nel title: sul telefono il title non si apre.
- Dado dei critici con arma fatale: anche Strumento di Zelo e di Strage usano il dado fatale (Player Core, «Fatal»).

## File

- Regole: `src/utils/weaponFormula.ts`, `situationalEffects.ts`, `weaponOwnRules.ts`, `weaponOptionalModifiers.ts`, `battleFormView.ts`.
- Fonti dedicate: `swashbucklerStrike.ts`, `exemplarImmanence.ts`, `monkStrikeAlterations.ts`, `strikeActionTicks.ts`, `rogueDebilitations.ts`, `championFeatEffects.ts`, `magusFeatEffects.ts`, `optionalRollStore.ts`.
- Interfaccia: `components/common/PersistentStrikeButtons.tsx`, `components/desktop/BattleFormTab.tsx`.
- Test: `src/utils/sanguinamentoPersistente.test.ts` (nuovo). Asserzioni che descrivevano il difetto riscritte in `criticalDamageRules`, `damageDiceOwnRules`, `damageDiceRollOptions` (l'esempio dei dadi nella formula ora è `Fatal Shot`), `feybound`, `weaponOwnRules`, `finalizzatoriLancio`, `swashbucklerFixes`, `h1ColpiNaturali`, `monkStrikeAlterations`, `sf2ColpiStirpe`, `sf2ToggleAlteB`.
- Note di `docs/audit/overrides/` (monk, rogue, swashbuckler, investigator, archetype-pathfinder-agent, gunslinger, barbarian).

## Checklist

1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: sì.
3. Nomi inglesi o slug nell'interfaccia italiana: nessuno aggiunto.
4. Slug e `_id`: sì, i rilevatori nuovi passano da `hasFeatNamed` e dalle regole attive.
5. Livello: sì, soglie invariate.
6. Righe inerti nel pannello situazionale: no. I pezzi persistenti non entrano nell'elenco generale; gli interruttori di Trafiggere l'Occhio e Attacco di Preghiera restano nel pannello (senza riga di effetto) e accendono il pulsante sul Colpo (Trafiggere l'Occhio provato nel browser).
7. Dati calcolati non salvati: sì.
8. Desktop e mobile: sì, 1440 e 375, IT ed EN.
9. Doppia applicazione: no (test con Zelo e Strage insieme; le fonti dedicate sono escluse dal lettore generico).
10. Il report dice quello che fa il codice: sì.
11. Regola e casi limite: sì (interruttore spento, arma fatale, tipi diversi).
12. Advisor: sì.
13. Estensione ad altri oggetti: sì, scansione di tutte le regole di sanguinamento senza categoria.
14. Test dell'area: mirati.
15. Tutte le strade dello stesso dato: talenti, armi, munizioni, forme, effetti.
16. Collisioni e doppioni: sì.

## Test visti rossi prima del fix

`sanguinamentoPersistente.test.ts`: 28 rossi e 2 verdi al primo giro, prima di toccare il codice. Il test di Colpo Magico Frantumante era verde a vuoto (nessun modificatore costruito): corretto il personaggio di prova e visto rosso, come quello di Zelo, che falliva sulla preparazione. Le righe aggiunte dopo (interruttori spenti, Zelo con Strage, arma fatale, Lama d'Oro a due tiri) sono guardie: la Lama Dorata è stata vista rossa dalla riga sul sanguinamento.

## Comandi

Tutti con `maxForks=2`.

- Test collegati alle modifiche (317 file, a blocchi): 19 rossi, tutti asserzioni che descrivevano il vecchio comportamento (sanguinamento come dadi del danno, promemoria al posto del pulsante). Riscritte dopo aver ricontrollato la regola; i 12 file toccati: verdi (test nuovo 37/37, `finalizzatoriLancio` 23/23).
- Audit mirati (`ruleCoverage`, `k16*`, `situationalToggleCoverage`): 72 verdi e 1 rosso, Strumento di Strage contato «non coperto» perché ora lo legge il modulo del campione. Aggiunta l'eccezione in `src/audit/ruleCoverage.ts`; ricontrollata con una sonda temporanea (poi cancellata) su talenti, retaggi, stirpi, background ed equipaggiamento: nessuna regola scoperta. L'audit intero non è stato rilanciato.
- eslint sui file toccati: pulito.

Dopo il via del coordinatore, su 11a92bc36, uno alla volta:

- `check:delegato -- --base origin/lavoro/migliorie-6`: verde (`tsc -b` 0 errori, eslint pulito su 28 file, fixture QA, 31 file di test cambiati).
- test:guardie (completo, con l'audit): verde. Corsa principale 89 file (4988 verdi, 30 saltati), gruppo audit 12 file (160, compreso `ruleCoverage` dopo l'eccezione), isolati 3 file (14).
- `tsc -b`: 0 errori.

## Verifiche nel browser (porta 5202, senza login, 1440 e 375, IT ed EN)

Dev server, nessuna build.

- Guerriero 18° con Critico Brutale e Cacciatore Vanitoso: pulsanti «solo su colpo critico» (2d4 e 1d6, quest'ultimo con «solo se: Tratto bersaglio: Animale»); la spunta di Critico Brutale è «solo sul colpo critico».
- Spadaccino con Finalizzatore Sanguinante: pulsanti 5d6 normale, ×2 e ×3.
- Monaco in Posizione della Tigre con Fendente della Tigre: 1d4 e 1d4+2, solo su critico.
- Forma del Barbazu: il falcione ha il sanguinamento come voce persistente a parte (il «+1d6» nel totale è lo spirituale che la forma dà a tutti i Colpi).
- Esemplare con Mietitura Mortale e Ascia Bipenne: pulsanti spirituali 1, ×2, ×3.
- Trafiggere l'Occhio: nessun pulsante finché l'interruttore è spento; acceso dal pannello, compaiono sul Colpo dell'Arco Lungo.
- Strumento di Zelo: «(+ Rallentato 1)» in italiano e «(+ Slowed 1)» in inglese.
- A 375 il pulsante cresce col testo; nessuno scorrimento orizzontale.

## Non verificato

- Suite completa, build, audit degli effetti completo (`audit:effects`).
- Effetti con la scelta dell'arma nel selettore (Zanna Sanguigna, Triade di Spine, Sigillo del Domatore): il lettore generico non legge il selettore `{item|flags…}-damage`, quindi non aggiungono niente al Colpo (né prima né dopo).

## Visto di passaggio, non corretto (non è persistente)

- Forma del Daemon, Piscodaemon: l'artiglio fa «2d10» ma la description dice «2d10+10». Il +10 manca nella regola Foundry (`spell-effect-daemon-form-piscodaemon.json`), non viene da questo ramo.
- Linguetta Forma in italiano: il Colpo del Barbazu si chiama «Glaive», non tradotto.

## Decisioni richieste

Nessuna. Nessun nome italiano nuovo.

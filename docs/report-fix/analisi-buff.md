# Analisi: buff applicati "solo in parte" (tutte le classi)

Analisi in sola lettura, 2026-11-13 (v2: requisito dell'utente sul Cinetista + giro su tutte le classi).
Destinazione prevista: `docs/report-fix/analisi-buff.md` nel worktree del coordinatore (un hook blocca la scrittura da un altro worktree: va copiato; i link sono relativi a `docs/report-fix/`).
Codice letto su `fix/seguiti-3`; i file rilevanti sono identici a `main`. Nessuna modifica a `src/`; test di prova solo nello scratchpad.

**DECISIONE UTENTE DEFINITIVA (2026-11-13, "segui le regole per i buff, per qualsiasi cosa")**: per tutti i buff si seguono le regole, senza eccezioni. I bonus "ai danni" valgono su ogni tiro per i danni (Colpi, Esplosione, impulsi con danno, incantesimi), con le normali regole di cumulo (stesso tipo: vale il più alto). I DUBBIO (fonti) sono quindi chiusi a favore delle fonti; i casi 2 e 7 diventano BUG. Stessa decisione per i debuff ("anche lì segui le regole"): condizioni e penalità (anche quelle create come buff personalizzati) valgono su ogni tiro e CD a cui la regola le applica (Colpi, impulsi, incantesimi, CD di classe e d'incantesimo ovunque siano mostrate, compagni esclusi solo se la regola non li tocca); penalità dello stesso tipo non si sommano (vale la peggiore), quelle senza tipo sì.

**DECISIONE UTENTE SUCCESSIVA (2026-11-13, "Regole: solo 1 azione"), prevale sul requisito sotto**: si seguono le regole. L'Inno +1 di stato ai danni vale sull'Esplosione a 1 azione; sulla 2 azioni la Cos è un bonus di stato e vale il più alto (stesso pool per Consume Power). Per gli altri danni non da Colpo (incantesimi, impulsi con `@Damage`) i casi marcati "DUBBIO (fonti)" vanno riletti con questo criterio prima di aprire i lotti (nota del coordinatore).

**Requisito dell'utente (2026-11-13, superato)**: con l'Inno Coraggioso il Cinetista riceve solo il +1 di stato ai tiri per colpire e ai TS contro paura, **non** il +1 ai danni degli impulsi. Stesso criterio per i casi analoghi: i buff "ai danni" valgono per i danni dei Colpi, non per impulsi e altri danni non da Colpo (incantesimi compresi). Dove le fonti dicono altro è segnato **DUBBIO (fonti)**, senza scavalcare il requisito.

## Tabella riassuntiva (sistema × buff)

Legenda: **sì/no** = cosa vale (requisito utente, altrimenti regole); tra parentesi cosa fa l'app. ✅ OK · ❌ BUG · ❓ DUBBIO.
"Attacco +" = Inno Coraggioso, Ispirare Eroismi (coraggio), Eroismo, Benedizione (bonus di stato ai tiri per colpire). "Danno +" = Inno, Ispirare Eroismi (bonus di stato ai danni). Spav/Inf = Spaventato, Infermo (tutte le prove e CD).

| Sistema (classi) | Attacco + | Danno + | Spav/Inf | Maldestro / Indebolito | CD | Rune/oggetto | Esito |
|---|---|---|---|---|---|---|---|
| Colpi con arma e senz'armi (tutte; bombe Alchimista, Monaco, ikon d'arma Exemplar, implemento-arma Taumaturgo, Overdrive Inventore) | sì (sì) | sì (sì) | sì (sì) | per caratteristica dell'arma (sì) | — | rune dell'arma (sì) | ✅ |
| Attacco con incantesimo (tutti gli incantatori; amp Psichico, apparizioni Animista, hex Strega, focali) | sì (**no**) | no per requisito (no) ❓fonti | sì (**no**) | no / no (no) | CD incantesimi: Spav/Inf/Instupidito sì (**no**) | no (no) | ❌ casi 1, 10 |
| Spellstrike Magus, Eldritch Shot | sì, è un Colpo (sì) | sì sul danno del Colpo (sì) | sì sul Colpo (sì) | arma (sì) | CD dell'incantesimo imbevuto: condizioni sì (**no**) | arma (sì) | ❌ caso 10 (solo CD) |
| Esplosione Elementale e impulsi d'attacco (Cinetista e dedica) | sì (sì) | **no per requisito** (no) ❓fonti | sì, + Prosciugato (**no**) | Maldestro no (no ✅); Indebolito sulla For in mischia sì (**no**) | CD di classe: scheda ✅, modale Cinetista **no** | Gate Attenuator (sì) | ❌ casi 9, 14; Consume Power caso 8 |
| CD di classe nella scheda | — | — | sì (sì) | per caratteristica (sì) | ✅ | — | ✅ |
| CD di classe calcolate nei modali/azioni (Cinetista, Taumaturgo, Barbaro soffio/esplosione, Runesmith, Exemplar epiteti, Ladro debilitazioni, Ranger, Guerriero, Alchimista elisir/veleni, Mortaio dell'Inventore) | — | — | sì (**no**) | per caratteristica (**no**) | ❌ | — | ❌ caso 14 |
| Spirit's Wrath (Barbaro, istinto spirituale) | sì, il testo lo dice (**no**) | **sì, il testo lo dice** (**no**) | sì (**no**) | — | — | +2 oggetto fisso (sì) | ❌ caso 15 |
| Danni ad area senza attacco (Esplosione/Unstable Inventore, soffio Barbaro, Launch del Mortaio, invocazioni Runesmith, Fling Magic Taumaturgo) | — | no per requisito (no) ❓fonti | (vedi CD) | — | vedi riga sopra | — | ✅ danno / ❌ CD |
| Eidolon, costrutto dell'Inventore, compagni animali | creature separate: valgono solo i buff che le colpiscono (l'Inno sì, se nell'area) | idem | idem | idem | — | — | ❓ caso 16: l'app non ha buff né condizioni per i compagni |
| Inno Coraggioso del Bardo su se stesso | armi sì (sì); incantesimi/impulsi sì (**no**) | armi (sì); resto no per requisito | — | — | TS contro paura sì (**no**) | — | ❌ casi 3, 4 |
| Inno Coraggioso per un alleato (non bardo) | via preset legacy (sì su armi/impulsi) | preset separato (solo armi) | — | — | TS contro paura sì (**no**: manca) | — | ❌ caso 5 |
| Ira del Barbaro | — | danno d'ira solo sui Colpi (non entra in impulsi/incantesimi: sì) | — | — | — | — | ✅ (non approfondito) |

## Il modello dell'app in breve

- Le regole `FlatModifier` diventano `Buff` con un selettore interno ([recalcModifiers.ts:19-94](../../src/utils/recalcModifiers.ts)). `attack`, `attack-roll` **e** `strike-attack-roll` diventano tutti `attack` (righe 26, 75-76, 84); `damage` → `damage`.
- Chi legge `attack`: Colpi ([WeaponsPanel.tsx:211-215](../../src/components/desktop/WeaponsPanel.tsx)) e attacco d'impulso ([ImpulsePanel.tsx:455-456](../../src/components/desktop/ImpulsePanel.tsx)). **Non** l'attacco con incantesimo (solo `spell-attack`, [SpellsPanel.tsx:427](../../src/components/desktop/SpellsPanel.tsx)).
- Chi legge `damage`: solo i Colpi. Né i danni degli incantesimi ([GlobalDiceDisplay.tsx:502](../../src/components/common/GlobalDiceDisplay.tsx)) né quelli d'impulso ([ImpulsePanel.tsx:464-545](../../src/components/desktop/ImpulsePanel.tsx)). Col requisito dell'utente questo è il comportamento voluto.
- Penalità delle condizioni: lette da Colpi, TS, Percezione, abilità e dalla CD di classe della scheda ([sheetStats.ts:76,106](../../src/utils/sheetStats.ts)); **non** da attacco/CD degli incantesimi, attacco/danno d'impulso, né da `calculateClassDC` ([classProficiency.ts](../../src/utils/classProficiency.ts), usato da tutti i modali di classe).
- [pf2e-math.ts:518-561](../../src/utils/pf2e-math.ts) `calculateSpellDC` fa già il calcolo giusto per gli incantesimi (condizioni + buff `attack`) ma non la chiama nessuno: codice morto.

## Fonti di regola usate

- Inno Coraggioso: +1 stato a tiri per colpire, tiri per i danni e TS contro paura ([AoN](https://2e.aonprd.com/Spells.aspx?ID=1763); Player Core p. 370). Eroismo ([AoN](https://2e.aonprd.com/Spells.aspx?ID=1555)), Benedizione ([AoN](https://2e.aonprd.com/Spells.aspx?ID=1451)); stessi tipi non si sommano (esempio ufficiale Eroismo + Benedizione).
- Attacco con incantesimo e attacco d'impulso sono tiri per colpire (Rage of Elements, "Impulse Attacks and DCs"; Foundry: domini `attack`/`attack-roll` in `spellcasting-entry/document.ts:156-158` e `statistic.ts:309-311`). L'attacco d'impulso non è un Colpo.
- Elemental Blast: 2 azioni = bonus **di stato** ai danni pari a Cos; mischia + For ([AoN](https://2e.aonprd.com/Actions.aspx?ID=2125)).
- Condizioni (Player Core, appendice): Spaventato/Infermo a tutte le prove e CD; Prosciugato alle prove su Cos (RoE: anche attacco d'impulso e CD di classe); Indebolito ai tiri e CD su For, compresi i danni su For; Instupidito a prove e CD su Int/Sag/Car, "spell attack modifiers, spell DCs" ([AoN](https://2e.aonprd.com/Conditions.aspx?ID=94)).
- Consume Power: bonus di stato pari a metà livello al danno del prossimo impulso di metallo ([AoN](https://2e.aonprd.com/Feats.aspx?ID=4257)).
- Spirit's Wrath: il testo del talento dice che la wisp applica i bonus e le penalità di circostanza e di stato del barbaro all'attacco e al danno (`feats/…/spirits-wrath.json`).

## ❓ DUBBIO (fonti) sul requisito "niente Inno ai danni non da Colpo"

Non scavalcato: l'app oggi rispetta il requisito. Le fonti dicono però altro:
- Il testo dell'Inno dice "damage rolls" senza limitarlo ai Colpi; la regola generale Damage Rolls ([AoN](https://2e.aonprd.com/Rules.aspx?ID=2301)) tratta i danni degli incantesimi come tiri per i danni a cui si aggiungono i bonus.
- Foundry (il dato su cui si basa l'app) applica il selettore `damage` ai danni dell'Esplosione (`elemental-blast.ts:391`: domini `damage`, `impulse-damage`…) e a ogni danno da incantesimo (`spell/document.ts:326-336`).
- La discussione sul forum Paizo (non ufficiale) dà per scontato che l'Inno valga sull'Esplosione e conclude solo che non si somma con la Cos dell'Esplosione a 2 azioni (entrambi di stato).
- Non ho trovato FAQ o errata Paizo che limitino l'Inno ai Colpi.
- Effetto pratico se si seguisse la regola: l'Inno darebbe +1 solo sull'Esplosione a 1 azione (a 2 azioni la Cos di stato lo assorbe se Cos ≥ +1) e +1 ai danni degli incantesimi. Decisione all'utente.
- Eccezione esplicita: **Spirit's Wrath** dice per testo che i bonus di stato valgono anche per il danno: lì il requisito generale non può valere (caso 15).

---

## Casi

### 1. Bonus "ai tiri per colpire" sull'attacco con incantesimo
- **Effetti**: Inno, Ispirare Eroismi coraggio, Eroismo, Benedizione; penalità come un buff personalizzato "−1 tiri per colpire".
- **App**: buff `attack` mai letto da [SpellsPanel.tsx:427](../../src/components/desktop/SpellsPanel.tsx). Prova scratch (Cinetista liv 5, effetti dalla libreria): Eroismo e Benedizione → `getBuffBonus('attack')=1`, `getBuffBonus('spell-attack')=0`. Stesso per i preset di [BuffBrowser.tsx:30-37](../../src/components/desktop/BuffBrowser.tsx) (etichetta "Tiri per colpire").
- **Esito**: BUG, **alta**. **Fix**: l'attacco con incantesimo legge anche `attack` (tipizzato con `spell-attack`).

### 2. Bonus "ai danni" sui danni degli incantesimi
- **App**: non applicati. **Esito**: OK per requisito; ❓ DUBBIO (fonti), vedi sopra.

### 3. Inno del Bardo su se stesso: incantesimi e impulsi
- **App**: `getCourageousAnthemModifiers` ([bardComposition.ts:27-39](../../src/utils/bardComposition.ts)) è usato solo da [weaponOptionalModifiers.ts:112](../../src/utils/weaponOptionalModifiers.ts).
- **Esito**: BUG (parte attacco), **media**. **Fix**: offrire la spunta d'attacco anche nel tiro d'incantesimo e d'impulso (la spunta danni resta solo sulle armi, per requisito).

### 4. Inno: TS contro paura
- **App**: nessuna voce, né per il Bardo né per gli alleati. Il requisito la chiede esplicitamente per il Cinetista.
- **Esito**: BUG, **media** (alzata: è parte del requisito). **Fix**: terza voce `all-saves` +1 stato con condizione "contro effetti di paura" (opzionale sul tiro).

### 5. Inno per un alleato non bardo
- **App**: `spell-effect-courageous-anthem` non è in [effect-library.json](../../src/data/effect-library.json) (ci sono Eroismo, Benedizione e i tre Ispirare Eroismi). Restano due preset legacy "Ispirare coraggio" ([BuffBrowser.tsx:31,33](../../src/components/desktop/BuffBrowser.tsx)): nome pre-Remaster, attacco e danni separati, niente TS contro paura.
- **Esito**: BUG, **media**. **Fix**: un'unica voce "Inno Coraggioso" (attacco +1 su Colpi/impulsi/incantesimi, danni +1 solo sui Colpi, TS contro paura +1 opzionale); terminologia IT da far scegliere all'utente.

### 6. Bonus d'attacco sull'impulso
- **App**: ✅ (Eroismo/Benedizione/Inno +1, prova scratch).
- **Nota (bassa)**: `strike-attack-roll` → `attack` porta sull'impulso anche bonus "solo ai Colpi" sempre attivi (oggi solo equipaggiamento senza predicato fuori libreria: quasi teorico). **Fix**: selettore proprio `strike-attack`.

### 7. Bonus "ai danni" sul danno dell'Esplosione e degli impulsi
- **App**: non applicati ([ImpulsePanel.tsx:464-545](../../src/components/desktop/ImpulsePanel.tsx)). **Esito**: OK per requisito; ❓ DUBBIO (fonti).

### 8. Consume Power + Esplosione a 2 azioni
- **App**: [ImpulsePanel.tsx:491-493](../../src/components/desktop/ImpulsePanel.tsx) somma metà livello alla Cos di 2 azioni ([kineticistBlast.ts:135-137](../../src/utils/kineticistBlast.ts)); sono entrambi bonus di stato: vale il più alto.
- **Esito**: BUG, **bassa-media** (liv 10, Cos +4: +9 invece di +5). **Fix**: `max(Cos se 2 azioni, metà livello)`.

### 9. Condizioni sull'attacco e sul danno d'impulso
- **App**: `getBlastAttackBonus` ([ImpulsePanel.tsx:442-458](../../src/components/desktop/ImpulsePanel.tsx)) non legge le condizioni; il danno non applica Indebolito alla For in mischia. Maldestro non applicato: corretto.
- **Esito**: BUG, **alta**. **Fix**: `+ getAttackPenalty(penalties, 'con')` all'attacco; `+ strBased` sulla parte For in mischia.

### 10. Condizioni su attacco e CD degli incantesimi (anche Spellstrike ed Eldritch Shot)
- **App**: [SpellsPanel.tsx:427-428](../../src/components/desktop/SpellsPanel.tsx), [magusSpellstrikeStrike.ts:101](../../src/utils/magusSpellstrikeStrike.ts), [eldritchShotStrike.ts:80](../../src/utils/eldritchShotStrike.ts): nessuna penalità delle condizioni. Vale per tutti gli incantatori, comprese le entry di Animista (apparizioni), Psichico (amp), Strega, ecc.: passano tutte da SpellsPanel.
- **Esito**: BUG, **alta**. **Fix**: `getDCPenalty(keyAbility, …)` su attacco e CD (o riusare `calculateSpellDC`).

### 11. CD di classe nella scheda
- [sheetStats.ts:66-77](../../src/utils/sheetStats.ts): condizioni applicate, nessun buff d'attacco. **Esito**: OK. (Bassa: i selettori Foundry `class`/`class-dc` non sono mappati, es. Ebon Fulcrum Lens.)

### 12. Colpi con arma (tutte le classi, bombe comprese)
- Buff `attack`/`damage`, rune (`combineItemBonus`), condizioni per caratteristica dell'arma, Indebolito sul danno di For ([pf2e-math.ts:459](../../src/utils/pf2e-math.ts)). Le bombe sono oggetti di tipo `weapon` (85 su 94 file), quindi passano da WeaponsPanel. **Esito**: OK. (La tabella di riferimento delle bombe nel modale dell'Alchimista mostra solo dadi e Int, senza buff: è un riferimento, non un tiro.)

### 14. CD di classe calcolate fuori dalla scheda: niente condizioni
- **App**: `calculateClassDC` ([classProficiency.ts](../../src/utils/classProficiency.ts)) non applica condizioni; lo usano [KineticistModal.tsx:48](../../src/components/desktop/KineticistModal.tsx), [ThaumaturgeModal.tsx:121](../../src/components/desktop/ThaumaturgeModal.tsx), [barbarianRageBlasts.ts:38](../../src/utils/barbarianRageBlasts.ts), [runesmithRunes.ts:48](../../src/utils/runesmithRunes.ts), [exemplarEpithets.ts:159](../../src/utils/exemplarEpithets.ts), [rogueDebilitations.ts:70](../../src/utils/rogueDebilitations.ts), [rangerFeatEffects.ts:120](../../src/utils/rangerFeatEffects.ts), [fighterStrikeModifiers.ts:156](../../src/utils/fighterStrikeModifiers.ts), [alchemistElixirs.ts:302](../../src/utils/alchemistElixirs.ts), [alchemistPoisons.ts:201](../../src/utils/alchemistPoisons.ts), [inventorLightMortar.ts:60](../../src/utils/inventorLightMortar.ts). Con Spaventato 1 la scheda mostra CD −1, il modale no.
- **Esito**: BUG, **media** (incoerenza visibile tra scheda e modale; tocca 10+ classi). **Fix**: una variante `calculateClassDCWithConditions` (o un'opzione) usata da tutti, oppure applicare `getDCPenalty` dentro `calculateClassDC` controllando che `sheetStats` non la sottragga due volte.

### 15. Spirit's Wrath (Barbaro, istinto spirituale)
- **Regola**: il testo dice che la wisp applica i bonus e le penalità di circostanza e di stato del barbaro all'attacco e ai danni; niente danno d'ira né di specializzazione.
- **App**: [barbarianRageBlasts.ts:66-73](../../src/utils/barbarianRageBlasts.ts) `attackBonus = competenza marziale + For + 2`, danno `4d8+Cos`: nessun buff né condizione. Danno d'ira escluso: corretto.
- **Esito**: BUG, **bassa-media** (talento di livello 12, una sola sottoclasse). **Fix**: aggiungere buff `attack` + penalità delle condizioni all'attacco, buff `damage` di stato/circostanza al danno (eccezione al requisito, per testo esplicito).

### 16. Eidolon, costrutto dell'Inventore, compagni
- **Regola**: creature separate; i buff del PG non passano a loro, ma valgono quelli che li colpiscono (es. l'Inno è un'emanazione: vale anche per l'eidolon nell'area).
- **App**: [petStats.ts](../../src/utils/petStats.ts), [inventorConstruct.ts:141-151](../../src/utils/inventorConstruct.ts) e l'eidolon non leggono buff né condizioni (non esiste un posto dove metterli).
- **Esito**: DUBBIO (funzione mancante, non errore di calcolo), **bassa**. **Fix**: se si vuole, una spunta "Inno attivo" sul compagno; altrimenti lasciarlo al tavolo.

---

## Prove eseguite
- Lettura del codice (file:riga sopra), dei JSON Foundry (effetti, Elemental Blast, Consume Power, Spirit's Wrath, impulses) e del codice di sistema Foundry in `src/data/module` (solo riferimento).
- Scan di tutti i selettori `FlatModifier` dei dati (script nello scratchpad).
- Test scratch (vitest con config nello scratchpad) su Cinetista liv 5: Eroismo → `attack=1`, `spell-attack=0`, impulso +1; Benedizione idem. Inno Coraggioso, Bane, Cognitive Mutagen, Strength Through Pain, Transmigrate, Divine Vessel, Consume Power: non presenti nella libreria effetti.
- Manuali: Player Core (condizioni, tiri per i danni), Rage of Elements (Impulse Attacks and DCs). Online: AoN; forum Paizo (non ufficiale).
- **Non verificato**: comportamento a schermo nel browser; danno d'ira del Barbaro nel dettaglio (solo verificato che non entra in impulsi/incantesimi); bonus Unleash Psyche e altri bonus di classe ai danni degli incantesimi (non sono "buff comuni", fuori dal perimetro).

## BUG ordinati per gravità (lotti da 2-3 punti)

**Lotto A — incantesimi** (`SpellsPanel.tsx`, `magusSpellstrikeStrike.ts`, `eldritchShotStrike.ts`)
1. (alta) Caso 10: condizioni su attacco e CD degli incantesimi, anche CD di Spellstrike/Eldritch Shot. Prova: Spaventato 2 → attacco e CD −2; Instupidito 1 → −1; Maldestro 2 → invariato.
2. (alta) Caso 1: buff `attack` sull'attacco con incantesimo. Prova: Eroismo → +1; Eroismo + Benedizione → +1, non +2; nessun cambio ai danni.

**Lotto B — Cinetista** (`ImpulsePanel.tsx`, `kineticistBlast.ts`)
1. (alta) Caso 9: condizioni sull'attacco d'impulso e Indebolito sulla For in mischia. Prova: Spaventato 1 → attacco −1; Maldestro 2 → invariato; Indebolito 1 in mischia → danno −1.
2. (bassa-media) Caso 8: Consume Power non si somma alla Cos di 2 azioni. Prova: liv 10 Cos +4 → +5, non +9; a 1 azione +5.

**Lotto C — Inno Coraggioso** (`bardComposition.ts`, `effect-library.json` o `BuffBrowser.tsx`, i18n)
1. (media) Casi 4 + 5: Inno per gli alleati come voce unica con le tre parti, danni solo sui Colpi, TS contro paura opzionale. Prova: Cinetista con Inno → impulso +1, danno impulso invariato, TS contro paura +1 come opzionale.
2. (media) Caso 3: spunta d'attacco dell'Inno del Bardo anche su incantesimi e impulsi; + TS contro paura per il Bardo.

**Lotto D — CD di classe nei modali** (`classProficiency.ts` + chiamanti)
1. (media) Caso 14: condizioni in `calculateClassDC` per i modali di 10+ classi. Prova: Cinetista con Spaventato 1 → CD nel modale uguale a quella della scheda.

**Lotto E — piccoli** 
1. (bassa-media) Caso 15: Spirit's Wrath con buff e condizioni su attacco e danno.
2. (bassa) Caso 6 nota: selettore proprio per `strike-attack-roll`.
3. (bassa) Pulizia: `calculateSpellDC` morto (riusarlo nel lotto A o rimuoverlo).

**Decisione per l'utente**: il ❓ DUBBIO (fonti) sui danni non da Colpo (Esplosione, incantesimi). Oggi l'app rispetta il requisito; se l'utente cambia idea, il fix è il pool di stato sul danno dell'Esplosione (l'Inno conta solo a 1 azione) e i buff `damage` nel tiro degli incantesimi.

**Non bug**: Eidolon/compagni senza buff (caso 16, funzione mancante).

## Riga proposta per docs/LEZIONI-AGENTI.md (non scritta: bloccata dall'hook)
- Una sessione in un worktree isolato non può scrivere file di un altro worktree (hook PreToolUse "belongs to a different worktree"), nemmeno il report del brief: salvalo nella cartella di note condivisa e avvisa il coordinatore. Test di prova fuori dal repo: config vitest `.mjs` senza import nello scratchpad (`root` = worktree, `test.dir` = cartella scratch, `include: ['**/*.scratch.test.ts']`) con import a percorsi assoluti `C:/…/src/...`; `getEffectByName` vuole il nome senza "Spell Effect: ".

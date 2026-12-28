# fix-mutageni-seguiti-2

Ramo `claude/fix-mutageni-seguiti-2` da `origin/lavoro/migliorie-6` (base `7a035db97`).

## Esito

Fatti i sei punti, tranne la correzione chiesta al punto 2, che non serviva (premessa sbagliata, vedi sotto).

| Punto | Commit | Cosa cambia |
|---|---|---|
| 1. CA | `947c8aa38` | I bonus di oggetto alla CA degli effetti non si sommano più all'armatura indossata: vale il più alto. Nuovo [acItemBonus.ts](../../src/utils/acItemBonus.ts) |
| 2. Dono del GM | `798654f1c` | Nessuna modifica al codice del dono: commento corretto e test |
| 6. Pulizia | `d0b3c97cd` | Via `.mutagen-feat`, `alchemist.itemBonus`, `alchemist.endMutagenEarly` |
| 3 e 5 (un solo commit: stesso file di test) | `ee2e59f60`, `ba85b7149` | Innervazione Mutante sulle carte del Cognitivo, Sereno e Lingua d'Argento; scelta «Conoscenza» nel Cognitivo Superiore e Maggiore |
| 4. Gradi in libreria | `fe4ce30f5` | 11 carte nuove |

### 1. CA

Regola applicata: oggetto = il maggiore tra (armatura + runa di potenza) e gli altri bonus di oggetto. Fanno eccezione le armature naturali (Scales of Steel, Scaly Hide, Scales of the Dragon, posture e pelle animale): si sommano solo alla runa, ad Armatura Mistica e ai Bracciali. Sparisce `competesWithArmor`.

### 2. Dono del GM: premessa sbagliata

Nessun mutageno ha `received: true` in libreria (0 carte), quindi il GM non può donarne uno e `applyGiftToCharacter` lo ignora. Anche le offerte degli alleati non portano mutageni. I mutageni si accendono solo da `drinkMutagen` (modale) e dalla carta propria, quindi i PF temporanei del Mutagenista arrivano. È sbagliata anche la frase del report precedente (`fix-mutageni-seguiti.md`, «Visto di passaggio») secondo cui il danno dell'Argento Vivo arriva dal dono del GM.

### 3 e 5

- Cognitivo (Innervazione Mutante, 14°): il bonus si estende alle abilità di Carisma e Saggezza previste; le altre due carte mostrano la loro nota.
- La Conoscenza del Superiore e Maggiore è una riga «Conoscenza (mutageno)» che esiste solo mentre la carta è accesa: niente viene salvato sulla scheda.

### 4. Gradi mancanti

Aggiunti: Juggernaut, Sanguigno, Sereno e Teatrale (Superiore e Maggiore), Energetico (Moderato, Superiore, Maggiore). Il brief li chiamava «Colosso»: nell'app l'oggetto si chiama già «Mutageno Juggernaut» e il nome non è cambiato.

- Juggernaut: PF temporanei e gradi di successo su Tempra automatici; con interruttore del modale e carta insieme non si somma niente.
- Sanguigno e Sereno: i gradi di successo condizionati si spuntano sul tiro.
- Energetico: i dadi (1d4, 1d6, 2d6) sono una **spunta** sul Colpo da mischia, come già il +1 dell'Inferiore.
- Energetico Superiore e Maggiore: quattro pulsanti del cono (10, 20, 30, 40+ minuti rimasti) perché la scheda non conta le ore; ognuno tira i suoi dadi e chiude il mutageno. Con la dose della fiala di campo (1 minuto) non compaiono.
- Sereno: la penalità ai danni (-1 per dado dell'arma) è automatica.

## Test cambiati e perché

- `__reference__/stacking.test.ts` e `grantedUnarmedStrikes.test.ts`: si aspettavano la somma effetto + armatura (le schede di prova indossano un'armatura).
- `mutagens.test.ts`: la scelta «Conoscenza» in più nel Superiore e Maggiore.
- `useLanguage.names.test.ts`, `AlchemistModal.dailyHint.dom.test.tsx`: chiave rimossa.
- `activeEffects.test.ts` («Energetico Moderato resta fuori»), `allyExtraRules.test.ts` (dadi dell'Energetico), `effectSuggestions.test.ts` (188 → 199 oggetti).
- Audit: `ruleFields.known.ts` (+2 casi per tre campi), `ruleCoverage.json` (una riga per il Sereno Superiore), `loader.fidelity` (quattro eccezioni motivate per Sereno Superiore e Maggiore; baseline invariata).

## Comandi

| Comando | Risultato |
|---|---|
| vitest sui file che leggono libreria, mutageni, CA e tiri salvezza, più `importCycles`, `chunkCycles`, `startupClosure` (`maxForks=2`) | 182 file, 3391 test verdi |
| `gameDataModuleScan` (config isolata) | 2 verdi |
| `mutagens.test.ts` + `src/i18n`, sullo stato finale | 26 file, 242 verdi |
| `tsc -b` | pulito |
| eslint sui file toccati | 0 errori, 1 avviso preesistente in `errataSystem.ts` |
| `ruleFields`, `ruleCoverage`, `loader.fidelity` (elenchi noti toccati) | 62 verdi |
| `node scripts/audit-class.mjs alchemist` | nessuna differenza nei documenti |

Prima dell'indicazione del coordinatore ho lanciato in locale anche un gruppo di audit (11 file, verdi); un secondo giro dello stesso gruppo è stato interrotto e il processo chiuso. Audit completo, suite e `test:guardie` restano alla CI.

Candidato hook: `npx vitest run -c vitest.audit.config.ts` con più file in una sessione delegata → un solo file, il resto in CI.

## Testi italiani nuovi (proposte)

- «Conoscenza (mutageno)» (riga della competenza temporanea).
- Note dell'Innervazione Mutante (`effects.innervationCognitive`, `effects.innervationSerene`, `effects.innervationSilvertongue` in [it.ts](../../src/i18n/it.ts)).
- «Cono di 9 m (2 azioni), {minutes}+ min rimasti: {n}d6, tiro salvezza base su Riflessi CD {dc}» e «Cono di energia: tiro salvezza base su Riflessi CD».

## Da ricontrollare nel browser (1440 e 375)

1. Alchimista 17° con Energetico (Maggiore) acceso: i quattro pulsanti del cono sulla carta stanno nel pannello senza uscire; il tasto «20+» tira 6d6 del tipo scelto e la carta sparisce.
2. Stessa scheda, spada lunga: la spunta «2d6» compare sul Colpo da mischia, non sul pugno.
3. Personaggio con armatura indossata e Cuore di Drake: la CA non somma i due bonus di oggetto.
4. Cognitivo (Maggiore) con scelta «Conoscenza»: compare la riga «Conoscenza (mutageno)», sparisce spegnendo la carta.

## Non verificato

- Niente browser, `check:delegato`, `test:guardie`, suite completa o build (da brief).
- Effetti dei dadi dell'Energetico sul critico: non provati.
- Innervazione Mutante con Lingua d'Argento: «ignori le penalità di circostanza» è solo una nota sulla carta, la scheda non toglie nessuna penalità.

## Dopo la revisione (M1)

Scaglie del Drago con i Bracciali di Forza davano +5 invece di +3: l'`AdjustModifier` di Foundry portava i Bracciali a +3 e la CA ci sommava ancora le scaglie. Le tre regole sono tolte in errata (`FEAT_RULE_SHAPE_FIXES`). Nuovo test in `acItemStacking.test.ts` coi Bracciali indossati prima del ricalcolo (Scaglie del Drago, Squame d'Acciaio, Posizione della Montagna, Pelle Animale). `ruleFields.known.ts`: `relabel` 21 → 18. Verifiche: `acItemStacking` e `recalcDefenses` 46 verdi, `ruleFields` e `ruleCoverage`, `tsc` ed eslint.

Fra le altre fonti con lo stesso slug: Animal Skin e Posizione della Montagna non raddoppiano (provate); le Squame d'Acciaio non hanno lo slug.

**Due difetti preesistenti trovati qui, corretti dopo su richiesta del coordinatore:**
- **Scaly Hide non dava nessun bonus alla CA** (il valore è un flag dell'attore che la scheda non legge). Ora dà +1, +2 dal 5°; le sue tre `AdjustModifier` sono tolte in errata. `ruleFields`: `relabel` 18 → 15.
- **Il tetto di Destrezza +3 delle tre scaglie non era applicato.** `getItemDexCap` ora legge anche i talenti il cui tetto vale solo senza armatura; fra più tetti vale il più basso. Animal Skin e le posture della Montagna restano sul loro codice (Animal Skin letta così limiterebbe anche un barbaro in armatura). Test: [acScalesDexCap.test.ts](../../src/utils/acScalesDexCap.test.ts). Verifiche: 90 file di test che leggono la CA, 1608 verdi; `tsc` ed eslint.

Da ricontrollare nel browser (1440 e 375): personaggio con Destrezza +4 e una scaglia, senza armatura: CA e dettaglio della CA mostrano Destrezza +3.

## Due rossi della CI

- `familiarStats.test.ts` («un bonus di oggetto più alto delle rune passa al famiglio»): il buff +5 non superava più armatura e runa del padrone (4 + 1 = 5). Ora è +7 e il test chiede un aumento esatto di 2.
- `classiCondiviseModali.test.ts`: la pulizia di `.mutagen-feat` ha tolto due selettori da `alchemist-modal.css`; tetto 138 → 136.

Erano fuori dai file che avevo scelto in locale: la CA è letta anche dal famiglio, e i tetti CSS non nominano le classi tolte. Dopo la correzione: 55 file, 741 test verdi.

Candidato hook: la lezione sui tetti CSS esisteva già (`docs/lezioni/test-tipi-lint.md`, «CSS toccato») → se il diff tocca un `.css`, lanciare `classiCondiviseModali.test.ts` prima del push.

## Visto di passaggio

Mancano ancora in libreria gli effetti di altri mutageni di Foundry: applereed, bendy-arm, deadweight, hydra, ichthyosis, ommatophoric, pallesthetic, prey. Non erano nel compito.

## Decisioni prese

- Energetico: dadi a spunta, come l'Inferiore, e non sempre sommati.
- Cono: un pulsante per fascia di durata invece di un contatore.

Nessuna decisione richiesta.

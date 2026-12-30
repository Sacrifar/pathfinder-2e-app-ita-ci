# sf2 effetti di fortuna: fortuna e sfortuna attivabili dalla libreria degli effetti

## Esito
Fatto. Branch `lavoro/sf2-effetti-fortuna` (da `lavoro/seguiti-finali-2`), niente push. 24 effetti con «tira due volte» sono ora nella libreria degli effetti attivabili: acceso l'effetto, la spunta «tira due volte» compare nell'elenco «prossimo tiro» (o sulla scheda dell'arma per gli attacchi) e il tiro lancia due d20 tenendo il migliore (fortuna) o il peggiore (sfortuna); l'annullamento fortuna/sfortuna e «una sola fortuna» sono quelli del lotto precedente. Gli effetti di un solo uso si spengono quando il tiro consuma la spunta.

## Seconda tornata (decisioni del coordinatore: applicazione automatica)
- **Gli effetti che durano e valgono per OGNI tiro del loro selettore, senza condizione residua, si applicano da soli** (accenderli è già la scelta del giocatore): Outcast's Curse (Failure/Success), Sage's Curse (Failure/Success), Ill Omen con scelta «Critical Failure». Nessuna spunta da armare, non si spengono. Discomfiting Whispers resta una spunta: vale per «il primo attacco» (un solo uso), quindi cade nel caso «sul prossimo tiro» deciso dal coordinatore.
- **Punto unico**: `staticDegreeRulesFor(character, selector)` (`situationalEffects.ts`), lo stesso che le salvezze (`buildSaveRollDegree`), le abilità e la Percezione (`staticCheckDegreeRules`) e gli attacchi con arma (`degreeStatics` di `WeaponsPanel`) leggono già per le regole di grado automatiche. Restituisce anche regole con `adjustments` vuoto e `rollTwice` (nuova lista `staticRollTwice` del collettore); `buildCheckRollDegree` / `buildSaveRollDegree` le leggono come «tira due volte» insieme alle spunte armate (annullamento, una sola fortuna) e le tolgono dalle regole di grado. Nessuno dei 6 chiamanti toccato. Unica riga nei componenti: `handleWeaponAttackRoll` somma `degreeStatics` alle spunte per Perfected Form.
- **Etichetta**: `rollDice` aggiunge «(Nome dell'effetto: tira due volte, tieni il risultato peggiore)» quando è l'effetto a raddoppiare e la nota di annullamento quando fortuna e sfortuna si annullano (una sola volta, anche nelle parti bilingui del log).
- **Tabella**: gli attacchi con incantesimo (`spell-attack-roll`) restano fuori e vanno in un lotto a parte (già nella tabella degli esclusi e nella nota sulle 8 voci con `attack-roll`).
- **Tetti e conteggi nei test, con il motivo accanto al numero**: `activeEffects.test.ts` tetto 400→450 (379+24=403: la libreria è cresciuta di 24 voci di fortuna/sfortuna), `received` 34→47 (+8 sfortune subite, +5 fortune scelte dall'autore per un altro), l'elenco «voci non inerti» include ora `staticRollTwice`; `effectSuggestions.test.ts` (non mappati +3 azioni, conteggi per tipo +12 incantesimi, +2 oggetti, +7 talenti).
- **Nomi italiani**: tutti già nelle traduzioni di incantesimi, talenti e oggetti, tranne tre che sono azioni (`actions.it.json`) e il qualificatore «Good»: Colpo Sicuro, Bersaglio Vero, Pizzico di Fortuna, Studio del Sapiente, Cattivo Presagio, Maledizione dell'Albatro (Fallimento / Fallimento critico), Sussurri Inquietanti, Maledizione dell'Emarginato (Fallimento / Successo), Maledizione del Saggio (Fallimento / Successo), Benedire un Alleato*, Colpo Fortunato, Guidare la Linea Temporale, Guidato dalle Stelle, Parole Guida, Stratagemma Ispirato, Lanciare le Ossa del Destino (Buono)**, Attingere al Passato*, La Verità Come La Vedo, Desiderare Fortuna*, Presagio in Bottiglia, Bastone Sussurrante (Alleato). (* nome dell'azione in `actions.it.json`, aggiunto a `NAME_IT_OVERRIDES`; ** «Good» → «Buono», come nel testo italiano del talento, aggiunto ai qualificatori.) Un test controlla che nessun nome tenga qualificatori inglesi.

**Correttivo di revisione (2 alte + 4 basse)**: le due «alte» (test che indicizzavano la spunta di Outcast's Curse, ora automatica) erano già state riscritte nella tornata precedente (ora usano Whispering Staff per «effetto che dura con spunta» e il percorso automatico `staticCheckDegreeRules` per Outcast's Curse). In più: guardia in `setArmedModifier` contro una spunta inesistente (+test); nota «Tra i tiri per colpire, la scheda tira due d20 solo per i Colpi» anche su Ill Omen e Discomfiting Whispers (+test en/it sulle 10 voci); test «chiudo la finestra con la spunta armata: l'effetto non si spegne, il tiro dopo lo spegne»; titolo del test della libreria «450»; report (`received` 47, maledizioni automatiche, prova nel browser al punto 3).

**Deviazioni dal brief, in testa**
- **RollTwice NON è in `EFFECT_RULE_KEYS`** (il brief diceva di metterlo lì): sta nel filtro di `instantiateEffect`, come AdjustDegreeOfSuccess, per non cambiare `allyOffers.ts:112`. Stesso effetto sulla scheda.
- **Spunta da armare solo per gli effetti «sul prossimo tiro» / di un solo uso o con condizioni** (Sure Strike, Albatross Curse, Discomfiting Whispers...): una fortuna armata batte una sfortuna di quel tipo non armata. Gli effetti che durano senza condizioni sono applicati da soli (vedi «Seconda tornata»).
- **Orchard's Endurance** (nominato nel brief) **non ha spunta**: il suo selettore `pd-recovery-check` (prova piatta di recupero) non passa dalle spunte dei tiri; resta com'è.
- **5 effetti sono `received`** (mai suggeriti a chi ha il talento): Bless Ally, Fortunate Blow, Guide the Timeline, Guiding Words, Inspired Stratagem — l'autore li sceglie per un ALTRO («un alleato», «la prossima creatura diversa da te»); si applicano a mano (ricerca / filtro «Ricevuti»). Whispering Staff (Ally) resta ordinario: il testo dell'oggetto dice «you and all allies», cioè anche chi lo impugna. Test: chi ha Guiding Words non riceve il suggerimento, chi ha Guided by the Stars sì.
- **Effetto spento a mano con la spunta armata**: la spunta armata se ne va (`fromEffect` + `useSpentEffects`), quindi il tiro dopo non è raddoppiato da un effetto che non c'è più.
- **Termini italiani nuovi: nessuno** (tutte parole già in uso; stringhe nuove elencate sotto, vetabili).

**Decisioni prese da me (default, il coordinatore non aveva ancora risposto ai punti 1-3 del mio messaggio: riportate perché possano essere cambiate)**
1. **(Superata dalla «Seconda tornata»)** Tick per tutti. Ora: gli effetti che durano senza condizioni si applicano da soli (Outcast's Curse, Sage's Curse, Ill Omen «Critical Failure»); restano spunte solo quelli «sul prossimo tiro» / a uso singolo o con condizioni (Albatross Curse, Discomfiting Whispers, Ill Omen «Failure»...).
2. **RollTwice non è in `EFFECT_RULE_KEYS`** ma nel filtro di `instantiateEffect`, accanto ad AdjustDegreeOfSuccess (stesso precedente, `effectInstances.ts:230`): `allyOffers.ts:112` usa `EFFECT_RULE_KEYS` per le regole che un alleato può offrire e resta invariato. Per la scheda il risultato è lo stesso.
3. **`attack-roll` = Colpi con arma**: un attacco con incantesimo tira un solo d20 e l'effetto resta acceso; lo dice una nota sull'effetto (`effects.note.fortuneStrikesOnly`, en/it) nelle 10 voci con selettore d'attacco (le 8 iniziali + Ill Omen e Discomfiting Whispers): «Tra i tiri per colpire, la scheda tira due d20 solo per i Colpi». Seguito: spunta sull'attacco con incantesimo.

## Tabella incluso / escluso (dall'inventario di 82 regole RollTwice, 68 file)
Regola meccanica: ogni selettore dell'effetto è un tiro che la scheda sa raddoppiare (TS, abilità, Percezione, Colpi: `degreeRollSelector`); nessuna regola non letta cambia i numeri dell'effetto (salvo quelle dette «nota»); nessuna scelta su oggetti posseduti; l'effetto è su chi lo riceve (il PC).

**Incluse (24)**

| Effetto | Tiro | Segno | Un solo uso | Subìto (`received`) | Note |
|---|---|---|---|---|---|
| Sure Strike | Colpi | fortuna | sì | no | AdjustModifier (ignora penalità di circostanza e prova piatta) nel testo; riga audit con seguito |
| True Target | Colpi, vs bersaglio segnato | fortuna | sì | no | come Sure Strike; condizione «bersaglio segnato» da confermare |
| Bit of Luck | tre salvezze | fortuna | sì («Once it does this, the spell ends») | no | predicato `bit-of-luck` (RollOption propria) tolto con errata |
| Loremaster's Etude | prove di abilità, Recall Knowledge | fortuna | sì | no | |
| Ill Omen | Colpi + abilità | sfortuna | solo la scelta «Failure» («the first time»: spunta da armare); «Critical Failure» = ogni volta: **applicato da solo**, non si spegne | sì | scelta dell'esito del TS (nuova etichetta) |
| Albatross Curse (Failure / Critical Failure) | Volontà | sfortuna | sì («next Will save») | sì | |
| Discomfiting Whispers | Colpi (primo attacco) | sfortuna | sì | sì | |
| Outcast's Curse (Failure / Success) | Inganno, Diplomazia, Intimidazione, Intrattenere | sfortuna | no (permanente / 10 minuti) | sì | **applicato da solo** (nessuna spunta) |
| Sage's Curse (Failure / Success) | Arcano, Occultismo, Società, Conoscenze | sfortuna | no | sì | **applicato da solo** (nessuna spunta) |
| Bless Ally | Volontà | fortuna | sì («next Will save») | sì (l'autore sceglie un alleato) | |
| Fortunate Blow | Colpi, vs bersaglio segnato | fortuna | sì | sì («la prossima creatura diversa da te») | |
| Guide the Timeline | Colpi + abilità | fortuna o sfortuna (scelta) | sì | sì (l'autore sceglie un alleato o un nemico) | scelta «Fortuna o sfortuna» |
| Guided by the Stars | abilità oppure salvezze (scelta) | fortuna | sì | no | |
| Guiding Words | Colpi (primo attacco) | fortuna | sì | sì (l'autore sceglie un alleato) | |
| Inspired Stratagem | Colpi + abilità | fortuna | sì | sì (un alleato) | |
| Roll the Bones of Fate (Good) | Colpi + abilità | fortuna | sì | no | |
| Tap the Past | abilità, Recall Knowledge | fortuna | sì | no | ha anche la sua spunta di grado (AdjustDegreeOfSuccess) |
| The Truth As I See It | Inganno, solo «Mentire» | fortuna | sì | no | |
| Wish for Luck | Colpi + salvezze + abilità | fortuna | sì | no | |
| Bottled Omen | tre salvezze | fortuna | sì («ends when you make use of this effect») | no | predicato `bottled-omen` tolto con errata |
| Whispering Staff (Ally) | salvezze contro effetti mentali + Recall Knowledge | fortuna | no (1 minuto) | no | due spunte |

**Escluse (con il motivo)**

| Effetto / fonte | Motivo |
|---|---|
| Orchard's Endurance (già in libreria) | selettore `pd-recovery-check` (prova piatta di recupero): non passa dalle spunte dei tiri; resta com'è (la resistenza è applicata) |
| Lepidstadt Surgeon Dedication (Stop Bleeding) | stesso selettore `pd-recovery-check` |
| Combat Premonition, Laurel of the Empath | selettore `initiative` (iniziativa: non letto) |
| Lesson of the Splintered Aegis | `attack-roll` + `spell-attack-roll`: metà dei tiri (incantesimo) non raddoppiabile |
| Deck of Destiny | `all` (include gli attacchi e la scelta riguarda la «creatura che innesca»: effetto su un'altra creatura) |
| Instinct Crown | molte regole non applicate (TempHP, GrantItem, ItemAlteration...) |
| Cinder Gaze | TempHP e stadi dipendenti da altri effetti; `self:effect:cinder-gaze:N` |
| ~~Commanding Draw~~ | **non più escluso** (dalla #694): è in libreria e offre i due d20 sul Colpo dell'arma scelta (`weaponChoiceEffects.ts`; vedi `fix-selettore-arma-2.md`) |
| Chosen Ward | interruttori propri (adiacenza) e +1 CA/Riflessi non letti |
| Sash of Books (Recall Knowledge) | il +1 di circostanza ad attacchi/CA/TS è solo nel testo dell'oggetto |
| Critical Moment | regola variante (doomed 1 se si fallisce) non applicata |
| Strike True | DamageDice condizionato ai PF dell'attaccante non letto |
| Fluttering Distraction, Expel Maelstrom (Misfortune) | effetti che il PC mette sul nemico (azioni di talenti del PC) |
| Chaldira (maledizione) | dono/maledizione del Master (`all`, prove piatte) |
| Gruhastha (dono) | dono del Master con Aura |
| `bestiary-effects`, `bestiary-family-ability-glossary`, mostri | creature, non il PC (28 regole) |

## Cosa ho cambiato
- **`effectInstances.ts`**: `instantiateEffect` conserva `RollTwice` (come AdjustDegreeOfSuccess).
- **`effect-library.json`**: 24 voci (12 incantesimi, 10 talenti/azioni, 2 oggetti), 13 con `received: true` (8 sfortune subite + 5 fortune scelte dall'autore per un altro).
- **`situationalEffects.ts`**: una `RollTwice` di un effetto acceso è una spunta anche senza condizione residua (`rollTwiceEffect`); la spunta porta `endsEffect` (istanza dell'effetto) quando la regola è `removeAfterRoll`.
- **`errataSystem.ts`**: `removeAfterRoll` dove il testo della fonte dice «il prossimo…» e Foundry non lo segna (Sure Strike, True Target, Bit of Luck, Bottled Omen, Albatross x2, Bless Ally, Fortunate Blow, Guiding Words, Inspired Stratagem, Wish for Luck; Ill Omen solo il ramo «Failure»): il dato Foundry è inaffidabile in entrambi i versi, quindi la tabella viene dal testo di ogni fonte (letto uno per uno) e ogni riga ha un test. Predicato proprio tolto per Bit of Luck e Bottled Omen. Nota «solo Colpi» sulle 8 voci con `attack-roll`.
- **`spentEffects.ts` (nuovo) + `useSpentEffects.ts` (nuovo) + `CharacterSheetPage.tsx` (2 righe)**: il tiro che consuma la spunta spegne l'istanza (campo `endsEffect`, non letto dall'id: le schede arma riscrivono gli id). Montato nella pagina scheda: vale per desktop e mobile. Disarmare la spunta o chiudere la finestra NON spende.
- **`effectDescribe.ts`**: nella riga dell'effetto attivo «tira due volte, tieni il risultato migliore – Attacco (si spegne dopo quel tiro)».
- **`effectLibrary.ts`**: nomi italiani (`NAME_IT_OVERRIDES`) di Bless Ally / Tap the Past / Wish for Luck, già tradotti come azioni in `actions.it.json` («Benedire un Alleato», «Attingere al Passato», «Desiderare Fortuna»): nessun termine nuovo.
- **i18n en/it** (`src/i18n`, lanciato): etichette delle scelte (Ill Omen e Sage's Curse: «Esito del tiro salvezza sulla Volontà»; Guide the Timeline: «Fortuna o sfortuna»; Guided by the Stars: «Si applica a»), valori (Fortuna, Sfortuna, Prova di abilità, Tiro salvezza), riga «si spegne dopo quel tiro», nota «solo Colpi». Termini italiani tutti già in uso: **nessun termine nuovo da validare**. Stringhe nuove (it, vetabili): «Esito del tiro salvezza sulla Volontà», «Fortuna o sfortuna», «Si applica a», «Fortuna», «Sfortuna», «Prova di abilità», «Tiro salvezza», «si spegne dopo quel tiro», «Tra i tiri per colpire, la scheda tira due d20 solo per i Colpi: per un attacco con un incantesimo tira due volte a mano.» (`it.ts`, `effects.note.fortuneStrikesOnly`).
- **Test dei ratchet aggiornati**: `activeEffects.test.ts` (tetto 400→450 con titolo «has 60 to 450 entries», `received` 34→47: +8 sfortune subite, +5 fortune scelte dall'autore per un altro), `effectSuggestions.test.ts` (3 azioni tra i non mappati, conteggi per tipo), `loader.fidelity.audit.test.ts` (ramo RollTwice: i selettori non mappati restano «ignorati»; righe motivate per AdjustModifier di Sure Strike / True Target, con seguito, e per la RollOption propria di Bit of Luck / Bottled Omen; riga di Orchard's Endurance spostata sul selettore).

## Test (scritti prima per ogni effetto incluso, rossi, poi verdi)
- `src/utils/fortuneEffects.test.ts` (148, guidato dalla tabella; più i blocchi sulle schede arma, sulle coppie reali fortuna/sfortuna, su Tap the Past, sui suggerimenti e sullo spegnimento a mano): per ognuna delle 22 righe con spunta (le voci a spunta più le varianti di scelta di Ill Omen «Failure», Guide the Timeline e Guided by the Stars) e per le 5 righe applicate da sole (Outcast's Curse x2, Sage's Curse x2, Ill Omen «Critical Failure»: nessuna spunta, sfortuna dallo stato del personaggio, non si spengono, annullamento con una fortuna armata, il negativo «una sola sfortuna»: gli effetti con spunta non danno regole statiche) — è nella libreria col flag `received` giusto; acceso: spunta sui tiri del suo selettore e non su altri, con le condizioni attese; armata: due d20, migliore/peggiore, non armata tiro normale; annullamento con una spunta opposta (nota «cancel out» nell'etichetta); un solo uso → `effectsSpentBy` = l'istanza e `spendEffects` la toglie (e la spunta sparisce), non di un solo uso → nulla; gli esclusi non sono nella libreria; riga dell'effetto in en/it; `spendEffects` solo le istanze nominate.
- `src/hooks/useSpentEffects.dom.test.tsx` (8, hook e store veri): il tiro che consuma la spunta spegne l'effetto (e solo quello); un altro selettore non consuma; disarmare / chiudere la finestra non spende; un effetto spento a mano porta via la spunta armata (e solo la sua); un effetto che dura resta. Mutazione provata (potatura tolta → 2 rossi).
- `src/utils/rollFrom3DResults.test.ts` (+1, punto 3 del brief): Perfected Form + sfortuna (`rollTwiceCancelled`) passando da `recomputeRollFrom3DResults`: il d20 3 NON diventa 10 (dado e totale), senza il flag diventa 10; il flag non cambia un d20 sopra il minimo né un tiro senza minimo.
- **Mutazioni provate e ripristinate** (`grep MUTATION src` vuoto): tolto il ramo `rollTwiceEffect` + errata di Sure Strike → 84 rossi; solo l'errata di Sure Strike → 1 rosso (il suo «un solo uso»); tolto `RollTwice` dal filtro di `instantiateEffect` → 108 rossi.

## Verifiche (solo test mirati, un comando per blocco, 3 fork)
`tsc -b` 0 errori; `src/i18n` 9 file / 60 test verdi; `audit:effects` (`vitest.audit.config.ts`) 27 file / 196 verdi; 167 test su libreria, scelte, suggerimenti, UI della libreria, note, importCycles, spunte; 215 su alleati, regali di sessione, GM, stampa, effetti di volo e impulsi; `check:delegato` sotto. Suite completa NON lanciata (la fa il coordinatore).

## File fuori dall'elenco del brief (dichiarati nel messaggio al coordinatore prima di procedere)
`src/data/effect-library.json`, `src/data/errataSystem.ts`, `src/data/effectLibrary.ts` (nomi), `src/pages/CharacterSheetPage.tsx` (2 righe), `src/hooks/useSpentEffects.ts` (+test), `src/utils/spentEffects.ts`, `src/utils/situationalEffects.ts`, `src/utils/effectDescribe.ts`, `src/audit/loader.fidelity.audit.test.ts`, `src/utils/activeEffects.test.ts`, `src/utils/effectSuggestions.test.ts`.

## Advisor (consultato dopo l'analisi, PRIMA del codice)
Seguiti: verificare `instantiateEffect` invece di fidarsi del commento (verificato: scarta le chiavi non elencate e anche le RollOption proprie → predicato tolto con errata); provare localmente le tre forme (nessun predicato, ChoiceSet, opzione propria); campo dedicato `endsEffect` sulla spunta invece dell'id (le schede arma lo riscrivono); spesa solo all'evento di consumo, con test che disarmare non spende; tabella di «un solo uso» dai testi delle fonti e non dai flag Foundry; una regola meccanica unica per la tabella incluso/escluso; i ratchet che si muovono (tetto, `received`, loader.fidelity) trattati con righe motivate; test per ogni effetto scritti prima in forma di tabella; messaggio al coordinatore prima del codice con le decisioni (tick vs automatico, `attack-roll`, file fuori brief).

## Seguiti e limiti
1. **Sfortuna di un solo uso** (Albatross Curse, Discomfiting Whispers, Ill Omen «Failure»): resta una spunta da armare (decisione del coordinatore: «sul prossimo tiro» = spunta).
2. **Attacchi con incantesimo e impulsi**: tirano un solo d20 (`spell-attack-roll`, `impulse-attack`); lo dice la nota. Candidato: spunta sull'attacco con incantesimo.
3. **Iniziativa e prove piatte** (`initiative`, `pd-recovery-check`): Combat Premonition, Laurel of the Empath, Orchard's Endurance, Lepidstadt Surgeon restano fuori.
4. **AdjustModifier** di Sure Strike / True Target (ignorare penalità di circostanza e prova piatta del bersaglio Nascosto/Celato): riga audit con seguito «penalità di circostanza soppresse da un effetto acceso».
5. **Perfect Finisher** resta fuori (lotto precedente): l'opzione `finisher:perfect` non è letta.
6. Una spunta armata e mai usata resta armata finché la sessione dura (lo store è di sessione): l'effetto non si spegne finché il tiro non la consuma (se si spegne l'effetto a mano la spunta se ne va, vedi sopra).
7. **Due fortune armate insieme** (es. Bless Ally + Bit of Luck sulla Volontà): un solo doppio tiro (due d20, non tre), ma entrambe le spunte sono consumate e entrambi gli effetti si spengono (la regola dice «se ne usa una», la scheda non sa quale; test). **Fortuna + sfortuna armate** (Albatross Curse + Bless Ally): tiro normale, entrambe consumate e spente.
8. **Tap the Past**: la spunta di grado (crit. fallimento → fallimento, successo → critico) è una spunta a parte; armando solo la fortuna l'effetto si spegne comunque senza applicare il grado (test). Va armata insieme.
9. **Attacchi**: la spunta d'attacco vive sulla scheda dell'arma (non è nel pannello generale quando i selettori sono solo d'attacco: Sure Strike...); per gli effetti con selettori misti (Wish for Luck) sta nel pannello generale E sulla scheda dell'arma. Test sul percorso reale `getWeaponOptionalModifiers` con id per arma riscritti.

## Da ricontrollare nel browser
1. Effetti → aggiungere «Sure Strike» (Incantesimi): nella riga dell'effetto compare «tira due volte, tieni il risultato migliore – Attacco (si spegne dopo quel tiro)» e la nota «solo per i Colpi». Nell'elenco «prossimo tiro» non compare nulla finché non serve: la spunta sta nella scheda dell'arma (attacco con arma), da armare; tirare l'attacco → due d20 3D, uno scartato; l'effetto sparisce dall'elenco degli effetti attivi.
2. «Ill Omen» (Effetti subiti, filtro «Ricevuti»): la scelta «Esito del tiro salvezza sulla Volontà» con «Fallimento» / «Fallimento critico»; con «Fallimento» si spegne dopo il tiro, con «Fallimento critico» resta.
3. «Outcast's Curse (Success)» (nessuna spunta: si applica da solo): ogni prova di Inganno/Diplomazia/Intimidazione/Intrattenere tira due d20 e tiene il peggiore, senza armare nulla, con l'etichetta «(Maledizione dell'Emarginato (Successo): tira due volte, tieni il risultato peggiore)»; l'effetto resta acceso dopo il tiro; le altre prove (Atletica, salvezze) non sono toccate. Una fortuna armata sulla stessa prova → tiro normale, etichetta «fortuna e sfortuna si annullano».
4. Sfortuna (es. Albatross Curse sulla Volontà) + una fortuna (Bless Ally) armate insieme: tiro normale, l'etichetta dice «fortuna e sfortuna si annullano».
5. Scheda mobile: spegnimento dopo il tiro uguale al desktop (l'hook è nella pagina scheda).

Lezione nuova: nessuna.
Candidato strumento: un test che confronta ogni voce della libreria con i testi delle fonti per «prossimo/una volta» (il `removeAfterRoll` di Foundry è inaffidabile in entrambi i versi).

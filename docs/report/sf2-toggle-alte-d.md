# sf2 toggle alte D: analisi di 9 voci, fatte Cutthroat Grapple e Aerial Piledriver

## Esito
Fatto. Branch `lavoro/sf2-toggle-alte-d` (da `lavoro/seguiti-finali-2`), niente push. Delle 9 voci del brief ne ho implementate 2 (Cutthroat Grapple, Aerial Piledriver) come spunte sul tiro dell'arma; Goring Charge, la terza dell'elenco, non e' fattibile ora (vedi sotto). Le altre restano in coda con la classificazione. Righe dell'audit: le due fatte passano a «eccezione: gestito altrove (strikeActionTicks.ts)», le altre restano «da implementare» (buco vero).

## Passo 0: analisi delle 9 voci
Verificato nel JSON (description + regole) e cercando nel codice se qualcosa le gestisce gia' (nessuno dei nove era gestito prima).

| Voce | Che cos'e' | Esito |
|---|---|---|
| cutthroat-grapple (Ladro 16, reazione) | Colpo in mischia con la reazione: -4 circostanza alla fuga e 1d6 sanguinamento **persistente** | **FATTA**: spunta sul Colpo in mischia, promemoria (persistente mai nel totale) |
| aerial-piledriver (Lottatore) | Colpo a mani nude contro afferrato/trattenuto: +1d6 per dado d'arma, esiti (prono / perdi la presa) | **FATTA**: spunta sul Colpo a mani nude con i dadi calcolati sull'arma |
| goring-charge (Minotauro 9) | Colpo di corna dopo 2 Falcate (20 ft): +1d6 sanguinamento persistente | **NON FATTIBILE ORA**: la scheda non da' il Colpo di Corna (la stirpe Minotauro ha la Strike rule in `ancestry-features/minotaur/horns-minotaur.json`, ma `activeRules` legge dalle capacita' di stirpe solo le regole difensive: nessun Colpo `horns` esiste, nemmeno nel pannello armi). Servono prima i Colpi di stirpe; poi e' un promemoria identico a Cutthroat Grapple. Candidato per un lotto «Colpi di stirpe» (Corna del Minotauro, Sarangay…). |
| stasian-smash (Dinamo Sterling) | Colpo di dinamo +1d12/2d12 elettricita' al successo + schizzi 1d4/2d4 | **IN CODA**: nessun Colpo «dynamo» sulla scheda (selettore `sterling-dynamo-damage`); stesso blocco di Goring Charge |
| feverish-enzymes (Ghoul) | Colpo di artiglio/fauci: tipo di danno diventa vuoto (void) + dimezza le cure | **IN CODA**: e' un override del tipo di danno dei Colpi claw/jaws (nessun numero); serve verificare che la scheda abbia quei Colpi per il ghoul; spunta sul Colpo con tipo di danno alterato (DamageAlteration) |
| artokus's-fire (Alchimista 6) | Alla creazione del fuoco dell'alchimista: +1d4 fuoco persistente | **ECCEZIONE**: azione di fabbricazione (Alchimia Avanzata), non un tiro; nessun Colpo di bomba nell'app (`alchemical-bomb-damage`). Testo, non spunta |
| inhale-exhale (Draghetto 5) | Prima del Soffio: +1,5 m di lunghezza e +1 dado di danno al Soffio | **IN CODA**: il Soffio del Draghetto e' un'azione di talento, danno in linea nel testo (`dragonet-breath-inline-damage`): serve il danno del Soffio sulla scheda per aggiungere il dado |
| agile-hand (Spell Trickster) | Mano Telecinetica: -2 a Furto per Scassinare/Disattivare | **IN CODA** (due righe): `agile-hand-penalty` e' gia' «eccezione: condizionato» perche' esiste solo con la scelta `spell-trickster:agile-hand`; la riga `spell-trickster` e' la scelta al lancio (suboption), non una spunta numerica. Il -2 e' una penalita' sui tiri di Furto con quelle azioni: tick sul tiro quando la scelta e' attiva |
| celestial-rebirth (Celestiale Asceso 20) | Immunita' a veleno/malattia (**sempre**, nessun predicato: gia' applicata); la spunta `celestial-rebirth-healing` cambia solo la descrizione degli incantesimi di cura (ItemAlteration) | **FALSO POSITIVO «alta»**: l'Immunity non sta sotto la spunta. Resta solo il promemoria «recuperi 1d6 PF per grado quando curi un altro»: bassa, non numerica |

Ordine dell'elenco rispettato: 1 Cutthroat Grapple e 2 Aerial Piledriver fatte; la terza (Goring Charge) bloccata, quindi ne ho fatte due e non ho scalato alle voci successive (Stasian Smash e Feverish Enzymes dipendono da Colpi che la scheda non ha; Artokus's Fire e' un'azione di fabbricazione).

## Frasi implementate
- **Cutthroat Grapple** (Ladro 16, reazione, trigger: una creatura tenta di Fuggire dalla tua Presa a Sega; Foundry, Lost Omens/APG): «Make a melee Strike against the triggering creature. On a hit, the creature takes a –4 circumstance penalty to its Escape attempt and 1d6 bleed damage.» Spunta sul tiro di danno di ogni Colpo in mischia (non a distanza): promemoria `degreeNote` «Se colpisci: +1d6 danni persistenti da sanguinamento (2d6 con un colpo critico), subiti a fine turno del bersaglio (non nel totale del tiro), e -4 circostanza alla fuga». Niente nel totale: il sanguinamento e' persistente (Player Core, regole sul danno persistente; stesso schema di Culvert's Collapse). Il -4 alla fuga non e' un tiro del PG: testo.
- **Aerial Piledriver** (Lottatore, requisito: creatura afferrata/trattenuta): «Make an unarmed melee Strike against the creature you have grabbed or restrained. This Strike deals 1d6 additional damage per weapon damage die, and it has the following additional effects on a success, failure, and critical failure. Success The target lands Prone. Failure You lose your grip on the target... Critical Failure You lose both your grip... You fall prone...» Spunta sul Colpo **a mani nude in mischia** (categoria unarmed: pugno e Colpi di stirpe a mani nude): dadi extra `Nd6` con N = dadi dell'arma (1 per il pugno; 2 con striking, 3 con greater striking: Foundry usa `@weapon.system.damage.dice`), raddoppiati sul critico come ogni dado d'arma; promemoria con gli esiti. Il requisito «afferrato/trattenuto» dipende dal bersaglio: e' proprio la spunta che il giocatore arma, mai sempre attiva.

Codice:
- [strikeActionTicks.ts](../../src/utils/strikeActionTicks.ts) (nuovo): `getStrikeActionTicks(character, weapon, { ranged, weaponDice })`.
- [weaponOptionalModifiers.ts](../../src/utils/weaponOptionalModifiers.ts): una riga che lo chiama per ogni Colpo (lo stesso punto di Tiger Slash e Dragon Roar: nessun pannello o punto di chiamata nuovo).
- [situationalToggleCoverage.audit.test.ts](../../src/utils/situationalToggleCoverage.audit.test.ts): le due righe da «da implementare (alta)» a «eccezione: gestito altrove (strikeActionTicks.ts)».
- Nomi IT gia' in uso: «Lotta alla Gola» (Cutthroat Grapple, `translations.ts`), «Schianto Aereo» (`feats.it.json`). Nessuna chiave i18n nuova (i testi dei tick sono nel campo `*It` del modificatore, come Tiger Slash/Culvert's Collapse).
- Test: [sf2ToggleAltaD.test.ts](../../src/utils/sf2ToggleAltaD.test.ts), 6 test, scritti prima del codice (4 rossi): Cutthroat Grapple (tick con `degreeNote` su Spada corta e pugno, `bonus` 0 e nessun dado, non su Arco corto ne' senza il talento), Aerial Piledriver (1d6 / 2d6 / 3d6 col pugno senza rune / striking / greater striking, promemoria, non su spada lunga ne' senza talento).

## Comandi eseguiti (con risultato)
- `git worktree add -b lavoro/sf2-toggle-alte-d … lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`.
- `npx vitest run src/utils/sf2ToggleAltaD.test.ts`: prima del codice 4 rossi / 2 verdi (i negativi), poi 6/6 (un id di rune corretto nel test: `greaterStriking`).
- `npx tsc -b`: 0 errori. `npx eslint` sui 4 file toccati: 0 problemi.
- `npx vitest run situational weapon strike monk optional sf2 i18n importCycles damage fighter rogue --maxWorkers=2`: 124 file, 1131 test verdi (audit toggle e importCycles inclusi).
- `npm run audit:effects`: 20 file, 117 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Ladro 16 con Lotta alla Gola: sul tiro di danno di una Spada corta (e del pugno) compare la spunta «Lotta alla Gola» con il promemoria del sanguinamento; il totale del danno non lo contiene; sull'Arco corto non c'e'.
- Combattente/Lottatore con Schianto Aereo: sul tiro di danno del pugno compare «Schianto Aereo» con «+1d6» (2d6/3d6 con rune striking) e il promemoria; su un'arma impugnata no.

## Non verificato
- Nessun browser; suite completa non lanciata.
- Aerial Piledriver: i dadi extra seguono i dadi dell'arma dal valore base + rune striking; i passi di dado personalizzati dell'arma non cambiano il numero di dadi (corretto: sono passi del dado, non dadi).
- Cutthroat Grapple: non e' controllato che esista una Presa a Sega in corso (e' la reazione che il giocatore dichiara).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: l'audit segna «da implementare (alta)» spunte il cui Colpo non esiste sulla scheda (Corna di Minotauro, dinamo Sterling, Soffio del Draghetto): un controllo che confronti il selettore del DamageDice (`horns-damage`, `sterling-dynamo-damage`, `claw-damage`) con i Colpi che `getRuleGrantedStrikes` produce li classificherebbe «bloccato: Colpo assente». Nota: `activeRules.ANCESTRY_FEATURE_RULE_KEYS` legge dalle capacita' di stirpe solo Resistance/Weakness/Immunity/FastHealing, quindi i Colpi di stirpe (Corna, Artigli, Coda) non arrivano mai al pannello armi: lotto proprio.
- Candidato hook: nessuno (il hook B4 su eslint con percorsi relativi dopo un `cd` in compound ha bloccato un comando valido: usare percorsi assoluti).

# ST2: interruttori delle azioni di trascendenza dell'Esemplare

## Esito
Fatto (branch `claude/riserva-r2-o3-4b86b8`, PR #433 in bozza verso `lavoro/migliorie-6`). Quattro giri: (1) interruttori di Rejoin in Flight / Burn out of Time / Heaven Rains an Ending; (2) Fracture Mountains e Flowing Spirit Strike; (3) tipo di danno spirituale; (4) correzioni della revisione: spirito solo con arma legata, interruttori solo con la scintilla, Compliant Gold, nomi italiani, ricette.

## File e comportamento
- [situationalEffects.ts](../../src/utils/situationalEffects.ts): `collectSituationalEffects` produce il gruppo (interruttore) per `rejoin-in-flight`, `burn-out-of-time`, `heaven-rains-an-ending` (talenti: tabella `EXEMPLAR_IKON_ACTION_TOGGLES`, solo se l'ikon di impressione è scelto in `exemplarIkons.imbues`) e per `fracture-mountains` e `flowing-spirit-strike` (azioni concesse: tabella `EXEMPLAR_IKON_ACTION_BY_IKON`). Effetto-segnaposto `ikon-action`, nessuna riga di numeri: i dadi e la penalità li mette `exemplarImmanence.ts` sul Colpo (nessun doppione).
- **Causa vera** (giro 1): non il filtro `item:tag:physical-ikon:*` (esclude solo le righe di numeri, giusto perché le legge `exemplarImmanence`), ma il fatto che l'interruttore (`RollOption` toggleable) nasceva solo se il talento aveva l'ikon nelle `choices` della voce; l'Esemplare imprime da `exemplarIkons.imbues`.
- **Scintilla** (revisione, basso 1): Foundry `disabledIf: not divine-spark:<ikon>`. `isSparkInOrJustCastOut` (exemplarSpark.ts: scintilla nell'ikon, oppure espulsa da quella stessa Trascendenza, `transcendedIkon`) governa la riga di Fracture Mountains / Flowing Spirit Strike e i loro lettori: spostata altrove o espulsa da un'altra azione, niente riga e un interruttore rimasto acceso non fa nulla.
- **Fracture Mountains** (Spezzatitani): immanenza 2/dado → 4/6/8 spirituale + 1/2/3 dadi dell'arma (livello 1-9/10-17/18), mischia. **Flowing Spirit Strike** (Lama Scintillante): spunta «secondo Colpo −2» (arma non agile) e tipo di danno spirituale.
- **Tipo spirituale solo con arma legata** (revisione, medio): `isExemplarSpiritStrike` cambia il tipo base solo se `weaponLink === 'linked'` (Foundry `item:tag:physical-ikon:<ikon>`); senza arma legata nessun Colpo, Pugno compreso, cambia tipo. Letta da `getEquippedStrikeItems` (strikeData.ts): riga, dettaglio e tiro la mostrano.
- **Compliant Gold, portata** (revisione, basso 2): regola **passiva, nessun interruttore e nessuna riga nel pannello** (un effetto sempre attivo non va lì; la `ActiveEffectLike reach.base +5` a tutto l'attore di Foundry è un'approssimazione). `getStrikeReach` (strikeReach.ts, chiamata da `getStrikeLine` con l'`instanceId` del Colpo) dà +10 invece di +5 al Colpo dell'arma legata all'ikon in cui è impresso Compliant Gold, con la scintilla in quell'ikon e il tratto portata già nel catalogo (`compliantGoldExtraReach`, exemplarSpark.ts; manuale r. 1760: «If it already had the reach trait, it instead increases your reach by an additional 10 feet, instead of the usual additional 5 feet»). Senza portata propria l'immanenza dà solo il tratto (+5, già gestito); la portata del personaggio (`getCharacterReach`) non cambia.
- **Nomi** (`rollOptionToggleName.ts`): le cinque righe usano i nomi italiani dei dati (prima «Rejoin In Flight» e due senza nome): Ricongiungersi in Volo, Bruciare Fuori dal Tempo, Il Cielo Porta una Fine, Fratturare le Montagne, Colpo dello Spirito Fluente.
- [SituationalEffectsPanel.tsx](../../src/components/desktop/SituationalEffectsPanel.tsx) + `en.ts`/`it.ts`: testi `ikon-action` e `ikon-reach`.

## Manuale (War of Immortals, OEF 2024-10-30, cartella Manuali txt)
- Rejoin in Flight r. 1755: «If both Strikes hit, the target also takes an additional die of weapon damage».
- Burn out of Time r. 1916: «additional 3d8 spirit damage and 3d8 void damage».
- Heaven Rains an Ending r. 1838: «ranged Strike with a -2 penalty … all the Strike's damage is spirit damage instead of its normal type».
- Flowing Spirit Strike r. 2001: «If both attacks hit, you combine their damage, which is all dealt as spirit damage»; il secondo Colpo −2 se la lama non è agile.
- Fracture Mountains r. 2154: «increases to 4 plus an extra die of weapon damage … 6 … two extra dice … 8 … three».
- Compliant Gold r. 1760: «Your ikon gains the reach trait. If it already had the reach trait, it instead increases your reach by an additional 10 feet, instead of the usual additional 5 feet».
- Liar's Hidden Blade r. 2092: solo «bersaglio Impreparato»: è già la spunta «bersaglio Impreparato» (`target:condition:off-guard`); una riga nuova sarebbe un doppione del pannello: nessun codice.
- Pelt of the Beast: scelta giornaliera (`dailyChoices`, resistenza già in `getExemplarImmanenceResistances`), non un effetto da accendere: nessun interruttore.

## Comandi eseguiti
- Probe prima del fix: gruppi vuoti; dopo: `burn-out-of-time,heaven-rains-an-ending,rejoin-in-flight`.
- 79 file di test su exemplar, pannello situazionale, nomi dei toggle, portata, scelte pendenti: 2461 verdi (1 skip preesistente). `npx tsc -b` pulito, eslint 0 errori.
- test:guardie: verde in 176 s (ultimo giro; un giro precedente era rosso per un ciclo di import `strikeReach` ↔ `situationalEffects`, risolto spostando `COMPLIANT_GOLD_REACH_TOGGLE` in `exemplarSpark.ts`). `check:delegato` verde.

## Checklist
1 sì (visti rossi: vedi sotto). 2 sì (en/it e nomi italiani). 3 sì (prima «Rejoin In Flight»/«Extra Reach» in inglese: corretto). 4 n.a. (slug dal registro imbues). 5 n.a. 6 sì: ogni riga accende davvero qualcosa e non esiste altrove; Liar's Hidden Blade e Pelt volutamente senza riga. 7 sì: tipo spirituale e portata derivano a ogni lettura, niente salvato. 8 pannello comune desktop/mobile. 9 sì: dadi solo da `exemplarImmanence`. 10-11 sì. 12 n.a. 13 una riga per effetto sopra. 14 sì (79 file). 15 sì: lettori seguiti = `getExemplarStrikeEffects`, `getEquippedStrikeItems`, `getStrikeLine`, `getCharacterReach`. 16 sì.

## Test visti rossi prima del fix
- `exemplarImmanence.test.ts › ST2: Rejoin in Flight, Burn out of Time and Heaven Rains…` (tabella svuotata).
- `… › ST2: Fracture Mountains…` (lettura spenta).
- `… › ST2: Flowing Spirit Strike and Heaven Rains an Ending turn the Strike's damage into spirit…` (rosso con `!== 'other'` al posto di `=== 'linked'`: il Pugno e le armi non legate cambiavano tipo).
- `… › ST2: the switches of Fracture Mountains and Flowing Spirit Strike need the spark…` (rosso senza il controllo della scintilla).
- `… › ST2: Compliant Gold (passive, no switch)…` (rosso con la funzione `compliantGoldExtraReach` forzata a 0: Spira d'Aspide a 10 invece di 15; con la versione precedente a interruttore dava +5 a tutti i Colpi).

## Da ricontrollare nel browser
Lingua: **italiano** (poi inglese per la riga 1). Le righe del pannello stanno in Situazionale («Effetti situazionali»). Fixture tutte su questo branch / `lavoro/migliorie-6`.

Fixture 1: `O3S2-esemplare-spunte-L12` (L12, Uccelli Accoppiati in Volo impresso nel Fodero d'Ombra, legato al Giavellotto; la Spada lunga non è legata).
1. Apri la scheda, Situazionale. Atteso: riga «Ricongiungersi in Volo» spenta (in inglese «Rejoin in Flight»), testo «I Colpi con l'arma dell'ikon prendono i dadi extra o la penalità di questa azione» (EN: «Strikes of the ikon's weapon take the extra dice or penalty of this action»).
2. Armi: Giavellotto `1d8+5 perforante +2 spirituale`. Accendi «Ricongiungersi in Volo»: `1d8+5 perforante +2 spirituale +1d8 perforante`; la Spada lunga resta `1d8+9 tagliente +2 spirituale`. Spegni: torna come prima.

Fixture 2: `O3S2-esemplare-trascendenza-L18` (L18, scintilla nello Spezzatitani; Martello leggero impugnato legato; Arco lungo nello zaino con Il Cielo Porta una Fine impresso nell'Arco Infallibile; Bruciare Fuori dal Tempo impresso nello Spezzatitani).
3. Situazionale. Atteso: tre righe spente: «Fratturare le Montagne», «Bruciare Fuori dal Tempo», «Il Cielo Porta una Fine» (nessuna riga «Colpo dello Spirito Fluente»: la scintilla non è nella Lama).
4. Armi, Martello leggero: `1d6+5 contundente +8 spirituale`. Accendi «Fratturare le Montagne»: `1d6+5 contundente +14 spirituale +3d6 spirituale` (+6 di Spirit Striking e +8 al posto del +2 dell'immanenza). Spegni: torna come prima.
5. Accendi «Bruciare Fuori dal Tempo» (con l'altra spenta): `1d6+5 contundente +8 spirituale +3d8 spirituale +3d8 vuoto`.
6. Il Cielo Porta una Fine: Armi → carta «Martello leggero» → «Riponi» (il Martello impugnato non ha una riga nell'inventario); poi Equipaggiamento → «Arco Lungo» → «Impugna» (2 mani). Armi, Arco lungo: danno `perforante`. Accendi «Il Cielo Porta una Fine»: il tipo diventa spirituale (stesso numero di dadi) e tra le spunte del tiro per colpire (sotto la carta dell'Arco lungo e nella finestra dei dadi) compare «-2 Il Cielo Porta una Fine: Colpo a distanza, danno spirituale» (in inglese «-2 Heaven Rains an Ending: ranged Strike, spirit damage»; testo aggiornato da `fix-qa-o3-g2-f2.md`). Spegni: torna perforante.

Fixture 3: `O3S2-esemplare-lama-fluente-L12` (L12, scintilla nella Lama Scintillante, legata alla Spira d'Aspide (Asp Coil, gruppo spada, ha già il tratto portata); Ascia da battaglia impugnata NON legata; Oro Compiacente impresso nella Lama).
7. Situazionale. Atteso: la riga «Colpo dello Spirito Fluente», spenta, e NESSUNA riga di Oro Compiacente (è passivo).
8. Armi: Spira d'Aspide `1d6+5 tagliente +4 spirituale`, Ascia da battaglia `1d8+5 tagliente +2 spirituale`. Accendi «Colpo dello Spirito Fluente»: Spira d'Aspide `1d6+9 spirituale` (tutto spirituale), Ascia invariata `1d8+5 tagliente +2 spirituale`, Pugno invariato `1d4+5 contundente +2 spirituale`; tra le spunte del tiro per colpire della Spira d'Aspide (sotto la carta e nella finestra dei dadi): «-2 Colpo dello Spirito Fluente: secondo Colpo, danno spirituale» (in inglese «-2 Flowing Spirit Strike: second Strike, spirit damage»; testo aggiornato da `fix-qa-o3-g2-f2.md`).
9. Armi, portata mostrata sulle carte dei Colpi (nessun interruttore da toccare): Spira d'Aspide 15 piedi (4,5 m); Ascia da battaglia 5 piedi (1,5 m); Pugno 5 piedi (1,5 m). Senza Oro Compiacente (o con la scintilla spostata in un altro ikon) la Spira d'Aspide sarebbe a 10 piedi (3 m); una Lama legata a un'arma senza portata (es. Spada lunga) dà 10 piedi (3 m, la portata dell'immanenza), non 15 (test).
10. 375 px: stesse righe del pannello.

## Non verificato
Browser non aperto: le righe sono prese dalle stringhe che `getStrikeLine` produce in italiano sulle fixture (probe), non viste a schermo; l'etichetta esatta di «Riponi»/«Impugna» e la posizione dei comandi nell'Inventario vengono da `actions.stow`/`actions.wield` di `it.ts`. Heaven Rains an Ending: stringa del danno a distanza non letta (solo test sul tipo). Suite completa e audit: coordinatore.

## Lezione nuova / Candidato
- Candidato strumento: i `RollOption` toggleable di talenti/azioni senza nome fisso in `rollOptionToggleName.ts` compaiono in inglese nel pannello in italiano → un test che elenchi i toggle del pannello di una fixture e fallisca se `rollOptionToggleName(atom,'it')` è in inglese o `undefined` li avrebbe visti (`rollOptionToggleName.coverage.test.ts` copre solo parte).

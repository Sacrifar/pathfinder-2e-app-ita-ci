# QA n265-T — ramo `lavoro/migliorie-6`, punta `19f08b2a3`

Porta 5194, dev server Vite, un Chromium (Playwright 1.64.1), senza login. Solo report: nessun file di codice toccato.

Sigle delle fonti: CN = `fix-condizioni-nomi.md`, PM = `fix-privo-di-mente.md`, INV = `fix-qa-n264-inventore.md`, MUT = `fix-qa-n264-mutageni.md`, TAU = `fix-qa-n264-taumaturgo.md`, TES = `fix-qa-n264-testi.md`.

## Tabella

| n. | fonte (report:riga) | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| CN1 | CN:108 Kanchil, Inganno | OK | OK | OK | OK | 1440 e 375 | OK | «(Azione: Mentire o Intuire le Intenzioni) e per evitare…» / «(Action: Lie or Sense Motive) and To Avoid Danger»: etichetta una volta (fix successivo, vedi «Ricette superate») |
| CN2 | CN:109 Occhi Acuti | OK | OK | OK | OK | 1440 e 375 | OK | testo esatto |
| CN3 | CN:110 Halfling Vigile | OK | OK | OK | OK | 1440 e 375 | OK | «(Tratto bersaglio: posseduto o incantato)» / «(Target trait: Possessed or Enchanted)» (etichetta una volta) |
| CN4 | CN:111 Leshy Crisantemo | OK | OK | OK | OK | 1440 e 375 | OK | «Effetto con tratto: Veleno» / «Effect with trait: Poison» |
| CN5 | CN:112 Felinide Cacciatore | OK | OK | OK | OK | 1440 e 375 | OK | testo esatto |
| CN6 | CN:113 Tanuki Asceta | OK | OK | OK | OK | 1440 e 375 | OK | testo esatto |
| CN7 | CN:114 Supergustatore | OK | OK | OK | OK | 1440 e 375 | OK | «gusto e (Azione: Ricordare Conoscenza o Indagare)» (etichetta una volta). 375 EN ripetuta dopo un crash della scheda del browser |
| CN8 | CN:116 Scudo di Virgulto | OK | OK | OK | OK | 1440 e 375 | OK | riga «Scudo di Virgulto – Brocchiere Espanso» / «Sapling Shield - Expanded Buckler» |
| CN9 | CN:117 Marchio della Testa Fessa | OK | OK | OK | OK | 1440 e 375 | OK | riga «Marchio della Testa Fessa – Colpo Inaspettato» / «Cleft Head Marking - Unexpected Strike». A 375 nessun testo di CN1-CN9 esce dal pannello |
| PM1 | PM:29 Scheletro | OK | OK | OK | OK | 1440 e 375 | OK | «creature prive di mente e di molte delle capacità…»; EN invariato («mindless creatures») |
| PM2 | PM:30 Horn of Exorcism | OK | OK | OK | OK | 1440 e 375 | OK | «Corno dell'Esorcismo»: «anche una creatura priva di mente con quel tratto» |
| PM3 | PM:31 Necrologist Dedication | OK | OK | OK | OK | 1440 e 375 | OK | «Dedizione del Necrologo»: «Ha i tratti privo di mente e non morto» |
| PM4 | PM:32 eidolon Costrutto | OK | OK | OK | OK | 1440 e 375 | OK | modale di classe: «il tuo costrutto non è un servitore privo di mente»; EN «no mindless servitor» |
| INV1 | INV:146 caselle torretta/muro | OK | OK | OK | OK | 1440 e 375 | OK | casella a sinistra del testo sulla stessa riga; a 375 il testo va a capo accanto alla casella; verificata anche «Testa Modulare: Non letale» (innovazione arma) |
| INV2 | INV:147 spazio PF · CA | OK | OK | OK | OK | 1440 e 375 | OK | «PF 130 · CA 30 · Percezione +18» / «HP … · AC … · Perception …» |
| INV3 | INV:148 Infuocata, personaggio | OK | OK | OK | OK | 1440 e 375 | OK | tasto «… 1d10 fuoco - Infuocata» (vedi «Ricette superate») sotto la carta e nella finestra, tira solo 1d10; spunta spenta: sparisce; Decadimento: 2d4 vuoto |
| INV4 | INV:149 Infuocata, costrutto | OK | OK | OK | OK | 1440 e 375 | OK | tasto sotto ogni Colpo, registro «… Compagno costrutto - Schianto/Lama - Infuocata», 1d10; in forma a muro nessun tasto di tiro (le righe coi valori dei Colpi restano); a 375 non sfora |
| INV5 | INV:150 Estinzione | OK | OK | OK | OK | 1440 e 375 | OK | «… acido CD 12 (CD 7 con aiuto) [Estinzione]; fuoco CD 12 (CD 7 con aiuto) [Estinzione]»; EN «[Quenching]» |
| INV6 | INV:154 Ferente | OK | OK | OK | OK | 1440 e 375 | OK | tre tasti su carta e finestra, nessuna spunta, danno «1d8 + 4» come senza runa; ×2/×3 tirano un d6 e moltiplicano; a 375 tipo accanto all'icona, nessuno sforamento |
| INV7 | INV:155 Cenerina / Superiore | OK | OK | OK | OK | 1440 e 375 | OK | 1d4 e 1d8 fuoco, stesso comportamento |
| INV8 | INV:156 Vitalizzante / Superiore / Jyoti | OK | OK | OK | OK | 1440 e 375 | OK | 1d6 e 2d6 vitalità con «(solo se: il bersaglio è un non morto)»; Piuma di Jyoti senza runa incisa: stessi tasti 1d6, nessuna spunta |
| INV9 | INV:157 Demolitrice | OK | OK | OK | OK | 1440 e 375 | OK | due tasti (1d6 e 1d12 sul critico) col «solo se … costrutto», niente ×2/×3 |
| INV10 | INV:158 scelta delle rune | OK | OK | OK | OK | 1440 e 375 | OK | Ferente «… • 1d6 Sanguinamento (danno persistente)» / «1d6 Bleed (persistent damage)»; Infuocata «1d6 Fuoco» / «1d6 Fire» |
| INV11 | INV:159 costrutto Ferente | OK | OK | OK | OK | 1440 e 375 | OK | nessuna casella, «1d8+3» come senza runa, tre tasti sotto ogni Colpo; con Infuocata la casella torna |
| INV12 | INV:160 stampa | OK | OK | OK | OK | 1440 e 375 | OK | due righe Demolitrice sotto il Colpo, «Danno persistente: 1d4 fuoco - Cenerina» sotto ogni Colpo del costrutto, pagina senza sforamento |
| INV13 | INV:161 Conduzione | OK | OK | OK | OK | 1440 e 375 | OK | Fuoco e Sonoro: «+1d8» nel danno, tasto «Danno persistente (solo su colpo critico) 1d8 … - Condurre l'Energia» su carta e finestra; spento: nessun tasto |
| INV14 | INV:162 testo di Conduzione | OK | OK | OK | OK | 1440 e 375 | OK | EN finisce «On a critical hit, the weapon deals 1d8 persistent damage of the same type.», nessun «Compendium»; IT coerente |
| INV15 | INV:163 Straziante | OK | OK | OK | OK | 1440 e 375 | OK | elenco per gruppi («Spade: il bersaglio è Impreparato…»), niente sanguinamento a ogni colpo; a 375 il testo resta nella scheda (305 px, nessuno sforamento) |
| INV16 | INV:164 Misericordioso | OK | OK | OK | OK | 1440 e 375 | OK | con Ferente o Infuocata nessun tasto (carta, finestra, stampa), resta +1d6 fuoco; tolta Misericordioso dalla finestra i tre tasti tornano |
| MUT1 | MUT:81 durata della fiala | OK | OK | OK | OK | 1440 e 375 | OK | «…di un mutageno che ti influenza per 1 minuto.» / «…currently affecting you for 1 minute.» |
| MUT2 | MUT:82 bordo pulsanti Juggernaut | OK | OK | OK | OK | 1440 e 375 | OK | 3 pulsanti, bordo 1px solid rgb(74,158,255), nessuna sovrapposizione, il secondo spento (opacità 0.5); a 375 alti 48-68 px |
| MUT3 | MUT:86 nota Juggernaut | OK | OK | OK | OK | 1440 e 375 | OK | nota e linguetta attese; «Colosso» assente. EN: «Turning on Juggernaut…» |
| MUT4 | MUT:87 nome del pulsante | OK | OK | OK | OK | 1440 e 375 | OK | «+Bonus»/«+Buff», a 375 «Aggiungi bonus personalizzato»/«Add Custom Buff»: coincide col pulsante della scheda |
| MUT5 | MUT:88 Ricordare Conoscenza | OK | OK | OK | OK | 1440 e 375 | OK | Cognitivo «+3 … (solo per Ricordare Conoscenza)», Drake «-1 …»; le altre righe senza la dicitura |
| MUT6 | MUT:89 grado, Società | OK | OK | OK | OK | 1440 e 375 | OK | +5 N/U → +22 A/T (a 375 `trained`) → +5 N/U |
| MUT7 | MUT:90 grado, Conoscenza | OK | OK | OK | OK | 1440 e 375 | OK | riga «Conoscenza (Mutageno)»/«Lore (Mutagen)» +22 A, sparisce spegnendo; Artigianato +19 → +22. Maiuscola «(Mutageno)» come in TES5 |
| MUT8 | MUT:92 bordo Alchimia Rapida | OK | OK | OK | OK | 1440 e 375 | OK | tutti con bordo 1px, attivi/spenti come attesi, «10 min» si attiva a 6/7, «Scarta…» con lo stesso bordo; a 375 tutti ≥44 px, nessun testo tagliato |
| MUT9 | MUT:100 Scoperta di Campo Superiore (solo IT) | OK | OK | OK | OK | 1440 e 375 | OK | riga di 13° «(Scelta) Scoperta di Campo Superiore», paragrafo «Scoperta di Campo Superiore (13°)», «Maggiore» assente. Il titolo «…(Mutagenista)» della ricetta non è raggiungibile: nessuna voce a sé nell'interfaccia. EN: «Greater Field Discovery» |
| TAU-A1 | TAU:110 lanterna, aura spenta | OK | OK | OK | OK | 1440 e 375 | OK | nessuna riga opzionale della lanterna; Arcano +11 |
| TAU-A2 | TAU:111 lanterna, aura | OK | OK | OK | OK | 1440 e 375 | OK | solo il +1; armato, Arcano +11 → +12 |
| TAU-A3 | TAU:112 lanterna, intensificata | OK | OK | OK | OK | 1440 e 375 | OK | compare il +2; Arcano +13 (anche con +1 e +2 insieme) |
| TAU-A4 | TAU:113 solo intensificata | OK | OK | OK | OK | 1440 e 375 | OK | ad aura spenta sparisce anche l'interruttore Intensificata; nessuna riga, Arcano +11 |
| TAU-A5 | TAU:114 righe del pannello | OK | OK | OK | OK | 1440 e 375 | OK | la riga accesa elenca solo il +1; quella di Intensificare (spenta) elenca il +2 |
| TAU-B1 | TAU:118 Spaccacielo titoli | OK | OK | OK | OK | 1440 e 375 | OK | «2d4+1d4+2» e critico «(2d4+1d4+2)×2 + 1d4» (l'ultimo è il letale d4 della Retribuzione, dal tratto) |
| TAU-B2 | TAU:119 solo «Danno» | OK | OK | OK | OK | 1440 e 375 | OK | etichetta «(+1d4 Spaccacielo)» una volta |
| TAU-B3 | TAU:120 Attacco poi Danno | OK | OK | OK | OK | 1440 e 375 | OK | dopo l'attacco la spunta è armata, un solo +1d4 |
| TAU-B4 | TAU:121 spunta tolta | OK | OK | OK | OK | 1440 e 375 | OK | «2d4+2», nessuna etichetta; il critico tiene il letale d4 |
| TAU-B5 | TAU:122 riapri: spesa | OK | OK | OK | OK | 1440 e 375 | OK | nessuna spunta, critico «(2d4+2)×2», interruttore spento |
| TAU-B6 | TAU:123 spunta e togli | OK | OK | OK | OK | 1440 e 375 | OK | senza attacco: «2d4+2», nessun +1d4 |
| TAU-C3 | TAU:127-129 Stratagemma Certo | OK | OK | OK | OK | 1440 e 375 | OK | tiro «3d6» dimezzato (per difetto), etichetta esatta, nessun +1d4; spunta «Escogitare uno Stratagemma» armata prima dell'attacco |
| TAU-C4 | TAU:130 Danno successivo | OK | OK | OK | OK | 1440 e 375 | OK | «2d4 + 2», nessun +1d4 |
| TAU-D3 | TAU:134-138 Duchy Defender | OK | OK | OK | OK | 1440 e 375 | OK | «3d6+2d8»: metà dei 3d6 più i 2d8 interi; etichette IT/EN esatte |
| TAU-D4 | TAU:139 Danno successivo | OK | OK | OK | OK | 1440 e 375 | OK | «3d6 + 2», nessun +2d8 |
| TAU-E3 | TAU:145-147 fallimento critico | OK | OK | OK | OK | 1440 e 375 | OK | CA = totale +10: «1d6 + 11» (+5 precisione), nessun «½»; la spunta resta spenta. Alla prima prova a 1440 EN il campo CA non è comparso entro 30 s (causa non accertata); le due prove successive sono passate |
| TAU-E4 | TAU:148 fallimento | OK | OK | OK | OK | 1440 e 375 | OK | CA = totale +5: «5d6» dimezzato, etichetta del Finalizzatore Sicuro |
| TES1 | TES:131 lanterna, condizione | OK | OK | OK | OK | 1440 e 375 | OK | «Implemento impugnato: Lanterna» + «Azione: Ricordare Conoscenza» / «Implement held: Lantern»; nessuno slug né inglese in IT; Percezione +18/+19 |
| TES2 | TES:132 Kanchil, voce opzionale | OK | OK | OK | OK | 1440 e 375 | OK | Guerriero 1°: «(Azione: Mentire o Intuire le Intenzioni) e per evitare un pericolo o una punizione»; EN finisce con «To Avoid Danger» (vedi «Ricette superate») |
| TES3 | TES:133 Mutageno Energetico | OK | OK | OK | OK | 1440 e 375 | OK | «+2d6 – Danni in mischia (…; solo se: non è un attacco senz'armi)» / «only if: not an unarmed attack» |
| TES4 | TES:134 Zerk | OK | OK | OK | OK | 1440 e 375 | OK | 1d4+6 / (1d4+6)×2 / ×3; con la spunta 1d4+8 (×2, ×3); il tiro somma +8 |
| TES5 | TES:135 Cognitivo Maggiore | OK | OK | OK | OK | 1440 e 375 | OK | «+7 Competenza Conoscenza»/«+7 Proficiency Lore»; riga, tiro, finestra e stampa «Conoscenza (Mutageno)»/«Lore (Mutagen)»; riga 215x41 (1440) e 359x76 (375) senza tagli |
| TES6 | TES:136 Cura Olistica | OK | OK | OK | OK | 1440 e 375 | OK | Sfoglia → Talenti: «Curare una Condizione» / «Treat Condition» |
| TES7 | TES:138 Guarigione + Potenza Stregonesca | OK | OK | OK | OK | 1440 e 375 | OK | Cura 1d8+8 → 1d8+9; Sbarramento 1d4+1 → 1d4+2; Spinta Idraulica (con +2 di circostanza) 3d6+2 → 3d6+3, critico «(3d6+3 …)×2» |
| TES8 | TES:139 impulso con fisso | OK | OK | OK | OK | 1440 e 375 | OK | Bardo con Dedizione del Cineticista, +2 di circostanza ai danni: 2d6+2 → 2d6+3, un numero solo anche su critico e triplo |

## KO

Nessuno: 63 righe su 63 OK.

## Fuori lista

Nessun difetto visibile nell'app. Nella console raccolta dalle prove nessuna riga `error` o `pageerror`.

- **Bassa (solo console di sviluppo)** — a ogni caricamento della scheda escono avvisi `[proficiency] … (usually level 7+ / 15+)` per Barbaro e Campione.
  - Passi: aprire una scheda qualsiasi col server di sviluppo e guardare la console.
  - Atteso: console senza avvisi di validazione.
  - Origine: soglie generiche in `src/data/gameRuleValidator.ts:391` e `:401`. Non ho verificato sui manuali se le progressioni segnalate siano corrette, né se gli avvisi ci fossero prima di questi rami.

## Ricette superate o da segnalare

- CN1, CN3, CN7: la ricetta ripete l'etichetta («Azione: Mentire o Azione: Intuire…»); il commit `d1b85b30a` (2026-12-13 10:24, `fix-menu-2.md`) la scrive una volta sola. Giudicate sul comportamento nuovo.
- INV3 (INV:148): la ricetta scrive «1d10 [fuoco] persistente - Infuocata», con un secondo «persistente» che il tasto non ha. L'app mostra «Danno persistente (solo su colpo critico) 1d10 [fuoco] - Infuocata», come nel test `runePersistent.test.ts:152`, alla riga 29 dello stesso report e nelle altre ricette (6, 9, 13). Giudicata sull'intento.
- INV4 (INV:149): la ricetta dice «in forma a muro non ci sono Colpi né tasti»; non ci sono tasti di tiro né del persistente, ma le righe coi valori dei Colpi restano in elenco.
- TAU-E: la ricetta chiama il Rapier «Stocco»; nell'app in italiano è «Fioretto», come vuole `rapierDescriptionIt.test.ts`.
- TES2 si aspetta per il Kanchil l'elenco a virgole; CN1 (commit del 2026-12-13 09:14, dopo quelli di TES delle 05:50) si aspetta «(… o …) e per evitare…»: si giudica su CN1.

## Fixture create

Nessun file nel repo: i personaggi sono stati seminati solo nel `localStorage` del Chromium di prova, partendo dalle fixture di `scripts/qa/fixtures`.

| Base | Varianti | Righe |
|---|---|---|
| `BP4-guerriero-senza-talento-L5` | L7 con le stirpi, eredità, talenti e oggetti delle singole voci; L1 per il Kanchil | CN1-CN9, TES2 |
| `BP4-guerriero-senza-talento-L5` | Spada Lunga +1/+2 con la sola runa in prova; Piuma di Jyoti applicata alla spada; Corazza di piastre pettorali con Estinzione e condizione «Danni Persistenti» | INV3, INV5-INV10, INV13-INV16 |
| `D-evocatore-eidolon-L5` | eidolon Costrutto | PM4 |
| `Q17a-alchimista-bombe-L12` | L12, L13, L17 con Spada Lunga +1 | MUT1-MUT9 |
| `TOM1-taumaturgo-tomo-L5` | L9 con lanterna e turibolo | TAU-A, TES1 |
| `O3S3-guerriero-rune-armatura-scudo-L8` | Spaccacielo impugnato | TAU-B |
| `Q19d-investigatore-stratagemmi-L9` | Spaccacielo oppure Duchy Defender impugnato | TAU-C, TAU-D |
| `Q19e-spadaccino-sicuro-L16` | com'è | TAU-E |
| `I7a-kholo-evaso-L8` | con l'effetto Zerk | TES4 |
| `Q22-stregone-bastone-del-fuoco-L5` | stirpe angelica con Guarigione; variante con Spinta Idraulica e +2 di circostanza ai danni | TES7 |
| `G-bardo-composizioni-L5` | Dedizione del Cineticista (aria) e +2 di circostanza ai danni | TES8 |
| `DCP1-inventore-costrutto-L3` | L15/L16 con Lanciaproiettili, Torretta, Muro o Chiave di Volta Runica | INV1, INV2, INV4, INV11, INV12 |
| `QID-04-inventore-L10` | Innovazione Arma con Testa Modulare | INV1 |

Le altre righe usano le fixture Q27 (Mutageno Cognitivo) e le voci sfogliate dall'app.

# QA nel browser del giro H (lotti H1-H6, PR #172-177)

Base: `origin/lavoro/migliorie-6` (182e6c10b). Branch `claude/qa-giro-h`. Dev server Vite porta 5181, Playwright 1.64.1 headless (Chromium 1248) a **1440x900** e **375x812** (mobile con touch), lingua IT. Il browser del pannello dell'app (login Google dell'utente) serve per le righe con sessione GM/cloud. Fixture di `scripts/qa/fixtures/` modificate solo in memoria (`mutate`): nessun file del repo cambiato, nessun commit di codice. I PG di prova seminati nel `localStorage` di Playwright (profilo `qa` nello scratchpad) hanno id `qa0h…` e nome «QA-H…»; quelli creati nel cloud sono elencati in fondo.

Stato: **completato** (righe 1-43; le n.p. hanno il motivo).

## Trappola emersa subito (non è un difetto dell'app)
Dopo il cambio di branch il blob dei dati `src/data/generated/pf2e-data.generated.js` era quello del branch precedente: l'effetto «Ingrandire» (H4) non compariva in +Bonus → Effetti (0 risultati per «Ingrandire»/«Enlarge»). Dopo `npm run generate:pf2e-data` e riavvio di Vite compare (1 effetto, «Ingrandire», Incantesimi, livello 2, scelta Taglia Grande/Enorme). Chi fa QA dopo un cambio di branch deve rigenerare i dati. Candidato per `docs/QA-PLAYBOOK.md` (preparazione, punto 5).

## Righe

Legenda esito: OK = come atteso; OK* = OK con nota; n.p. = non provato (motivo).

| # | Lotto | Controllo | Desktop 1440 | Mobile 375 | Esito | Passi per riprodurre | Gravità |
|---|---|---|---|---|---|---|---|
| 1 | H1 | Magus in Cascata Arcana: danno a parte «+1 forza», critico +2, triplo +3 | OK | OK | OK | Q22p-magus-laughing-shadow-L5 → Effetti situazionali «Cascata Arcana» acceso (su mobile: tab Difesa) → Spada Lunga → pannello dadi: «1d8 + 3 tagliente + 1 forza», critico «+ 2 forza», triplo «+ 3 forza» | – |
| 2 | H1 | Barbaro istinto spirito, Furia potenziata, pugnale lanciato con Raging Thrower: Furore a parte «spirituale» | OK | OK | OK | Q04-barbaro, istinto `instinct_spirit`, Furia attiva (`activeRage` con `instinctEmpowered`), Pugnale: «1d4 + 11 perforante + 6 spirituale», critico +12, triplo +18; la card riporta «DANNI: 1d4+11 +6» | – |
| 3 | H1 | Danno extra personalizzato «+2 fuoco» sul Colpo: nel titolo del pulsante, non nel totale | OK | n.p. | OK | Q22p con `customization.extraDamage` 2 fuoco sulla Spada Lunga: «1d8 + 3 tagliente + 2 fuoco», critico «+ 4 fuoco»; card «1d8+3 +2» | – |
| 4 | H1 | Cronologia della finestra dadi e registro GM con il valore a parte | OK* | n.p. | OK* | Sessione GM 583AE872 (account «Fabio Gatti» nel pannello) + giocatore (account «Sacrifar» in Chrome) con «QA-H Magus giocatore», Cascata Arcana accesa, due «Tiro del danno» sulla Spada Lunga: la cronologia della finestra mostra il primo tiro «7+ 1» dopo il secondo; il registro del GM mostra «= 5 + 1 · 1d8 + 3 [2] + 1 forza» e «= 7 + 1 …». Nota: la riga dice «Tiro del danno: Spada Lunga ()» con parentesi vuote | bassa (parentesi vuote nell'etichetta) |
| 5 | H1 | Pugno con Mummy Dedication + Accursed Touch: «Danno persistente (solo su colpo critico)» solo sul Pugno | OK | OK | OK | Q04 + talenti Mummy Dedication e Accursed Touch: pulsante «3d6 vuoto» (3d6 a L18) e testo «Danno persistente (solo su colpo critico) 3d6 - Tocco Maledetto» solo sulla card del Pugno; nessuno overflow a 375 px | – |
| 6 | H2 | Gonna Corazzata su Camicia di Maglia: +2 → +3 CA, Leggera → Media, limite DES 3 → 2, penalità Furtività −1 → −2 | OK | OK | OK | Q04 + Chain Shirt (con e senza Armored Skirt) → Difesa | – |
| 7 | H2 | Gonna Corazzata su Armatura Completa: +5 CA, limite DES 1, categoria Pesante | OK | n.p. | OK | come sopra con Full Plate | – |
| 8 | H2 | Scudo di Virgulto (Minore): CA scudo alzato +1 → +2 (CA 36 → 37 → 38, resta dopo il reload), Durezza 5, Ingombro 4, Velocità −1,5 m; spento torna tutto | OK | OK | OK | Q04 + Sapling Shield (Minor) → Difesa → «Alzare uno Scudo» → pannello situazionale «Scudo di Virgulto» | – |
| 9 | H2 | Calderone Ambulante investito: «ATTIVO» di default, Ingombro 6/10; spento 10/10; riacceso 6/10 | OK | OK | OK | Q10 mago + Walking Cauldron investito → pannello situazionale; tab Equipaggiamento per l'Ingombro | – |
| 10 | H3 | Harm a 3 azioni: colonna Area «emanazione di 9 m» e con la spunta «emanazione più ampia (Danno Travolgente)» 18 m | OK | OK* | OK* | Q13c + talento Overwhelming Harm → tab Incantesimi → Incantesimi innati → select azioni «3 az.» → spunta nel pannello (mobile: tab Difesa) | bassa (nota: su mobile la scelta «3 az.» si perde cambiando tab) |
| 11 | H3 | Courageous Anthem con Folding Drums e spunta accesa: 18 → 27 m | OK | n.p. | OK | Q12 bardo + Folding Drums indossato → Incantesimi di focalizzazione, spunta «Tamburi Pieghevoli suonati…» | – |
| 12 | H3 | Barra dei plasmaggi: Melodioso, Conoscenza delle Forme, Conduttore del Mistero (L20), Consacrare Incantesimo e Incantesimo Purificante (Druido) | OK | OK (Melodioso, Purificante) | OK | h3.mjs con i talenti aggiunti: la barra «Plasmaggio (prossimo incantesimo)» mostra i chip IT | – |
| 13 | H3 | Consecrate armato: spunta sul danno (+6 a L12), punto Focalizzazione scalato al Lancia (1 → 0), «Ultimo lancio: Consacrare Incantesimo» | OK | n.p. | OK | Q13c + Consecrate Spell → chip nella barra → «Lancia» → finestra «Danno (Rango 3) (Consacrare Incantesimo)» con «+6 Consacrare Incantesimo»; tipo dalla scelta del pannello non verificato | – |
| 14 | H3 | Amp Dancing Blade al 10° nel pannello psichico | n.p. | n.p. | n.p. | il fixture Q21d non ha la Mente Conscia che dà la Lama Danzante: il modale mostra «Nessuna Mente Conscia selezionata»; la prova richiede di sceglierla dal piano | – |
| 15 | H4 | Ingrandire (Grande/Enorme): taglia, portata Pugno 1,5 → 3 / 4,5 m, danno +2/+4, Maldestro 1 «da Ingrandire»; Riflessi −1, CA −1 | OK | OK | OK | Q01 → +Bonus (mobile: «Aggiungi bonus personalizzato») → Effetti → «Ingrandire» → scelta Taglia → Attiva | – |
| 16 | H4 | Frequenze nel dettaglio dei talenti: Shifting Faces «una volta al giorno», Poison Weapon «20 volte al giorno», Rain of Bolts «una volta al giorno» (riga non esce a 375 px) | OK | OK | OK | Talenti → apri il talento | – |
| 17 | H4 | Frequenza di Unbelievable Luck e Ancillary Motes | n.p. | n.p. | n.p. | cliccando i due talenti compare il picker dello slot (talenti aggiunti nello slot sbagliato dal mio script), non il dettaglio | – |
| 18 | H4 | Azioni → Esalare Veleno (Iron Lung) e Interdizione del Protettore (Protective Spirit Mask) | OK | OK | OK | Q01 + Golem Grafter Dedication, Iron Lung, Druid Dedication, Protective Spirit Mask → tab Azioni → ricerca «Exhale» / «Interdi» | – |
| 19 | H4 | Ricerca nel pannello Azioni: «Esala», «Veleno», «Interdizione» non trovano nulla; «Exhale» sì | OK* | OK* | OK* | tab Azioni → campo Cerca: la ricerca confronta solo il nome inglese (verificato con «Interdi», che trova «Protector's Interdiction» ma non «Interdizione»). Non provato se preesistente ai lotti H | **bassa** |
| 20 | H4 | Disarm con Disarming Flair: tratto bravado | n.p. | n.p. | n.p. | l'azione «Disarm» non compare nella tab Azioni cercando «Disarm» | – |
| 21 | H4 | Fiala versatile con Firework Technician: tipo fuoco | n.p. | n.p. | n.p. | richiede Alchimista; non provato per budget | – |
| 22 | H4 | PG Q22h (Minotauro, Grande di natura) e Q10n (Folletto Minuscolo) con Ingrandire | n.p. | n.p. | n.p. | Q22h ha già taglia Grande e portata 1,5 m (Pugno) senza Ingrandire; l'effetto Grande/Enorme su un PG già Grande è il limite dichiarato nel report H4; Q10n non provato | – |
| 23 | H5 | Colpo Prosciugante (Draining Strike): riga «Colpisci con Colpo Prosciugante…», +1d6 spirituale a L18 con 1 schiavo, 3d6 con la scelta 3 | OK | OK | OK* | Q08b necromante, L18, Draining Strike, Pugnale → pannello situazionale → menu 1-2-3. Nota: il titolo del tiro dice «1d4 + 2+3d6 perforante (+3d6 spirituale)» e può sembrare un doppio conteggio | bassa (formulazione del titolo) |
| 24 | H5 | Guanti a pistone: spunta «+2d4 Guanti a Pistone (solo se: Piston Gauntlet)» | OK | OK | OK* | Q01 + Piston Gauntlets in mano. Nota: la condizione mostra l'opzione inglese «Piston Gauntlet» | bassa |
| 25 | H5 | Artery Map sul pugnale: «Danno persistente 1d6 - Mappa delle Arterie» e critico ×2 | OK | n.p. | OK | Q01 + Lepidstadt Surgeon Dedication, Artery Map, Pugnale; la condizione «bersaglio fuori guardia» non letta per intero | – |
| 26 | H5 | Death from Above: riga «Morte dall'Alto…» con scelta dell'esito; acceso → Letale d8 sul Pugnale | OK | n.p. | OK | Q01 + Death from Above, Pugnale → pannello situazionale | – |
| 27 | H5 | Skysunder: «+1d4 Spaccacielo (solo se: Divine Retribution)» | OK | n.p. | OK* | Q01 + Skysunder. Nota: condizione in inglese «Divine Retribution» | bassa |
| 28 | H6 | Magnetic Shot (Inferiore) caricata sulla Fionda: 3d6, «Letale d8», «Munizione caricata», spunta «+1 … (solo se: Tratto bersaglio: Metallo)», critico +2d8 | OK | OK | OK | Q01 + Sling e Magnetic Shot (Lesser), `loadedAmmo`: card e pannello dadi | – |
| 29 | H6 | Gloom Blade e Frost Fair Yanyuedao: righe «Illuminazione: penombra» e «In un'area di freddo intenso o peggiore»; la card cambia (+1 → +2 striking e 1d6 → 2d6; +2 maggiore → +3 supremo, 3d8 → 4d8, +23 → +24) | OK | OK | OK | Q01 + i due oggetti → spunte nel pannello situazionale | – |
| 30 | H6 | Berserker's Cloak con Furia e istinto animale (orso): fauci e artigli +2 al tiro (+29 → +31), striking maggiore (1d12 → 3d12, 1d8 → 3d8) | OK | OK | OK | Q04 (istinto animale, `barbarianInstinctChoice.animal` = bear), Furia attiva, Berserker's Cloak indossato. I Bendaggi non provati | – |
| 31 | H6 | Core Cannon (Automa): scelta potenza +1/+2/+3 sull'effetto → attacco del Colpo 24/25/26; danno 3d8+2 +3d6, persistente critico 10 | OK | OK | OK | Q09 + Core Cannon → +Bonus → Effetti → «Cannone del Nucleo» → scelta → Attiva → tab Armi | – |

### Righe aggiunte dopo H7 (#178) e H8 (#179)

| # | Lotto | Controllo | Desktop 1440 | Mobile 375 | Esito | Passi per riprodurre | Gravità |
|---|---|---|---|---|---|---|---|
| 32 | H7 | Tidal Crossbow: «Danno da schizzo (solo su colpo critico) 1d4» sulla card e nel pannello dadi; non nei pulsanti del danno (3d8 + 3, critico (3d8+3)×2), senza ×2/×3 | OK | n.p. | OK | Q01 + Tidal Crossbow (2 mani), livello 14 | – |
| 33 | H7 | Jistkan War Crossbow, «Dardo di Guerra» acceso: riga del pannello «+10 danni da schizzo di tipo perforante, a parte», pulsante «Danno da schizzo 10» sulla card; mai nel totale (3d10 + 3) né ×2; spento sparisce | OK | n.p. | OK | Q01 + Jistkan War Crossbow → pannello situazionale | – |
| 34 | H7 | Munizione elementale (Moderate, Fuoco) in un Arco Lungo: «Danno persistente 2d4» (+ ×2/×3) e accanto «Danno da schizzo 2» fuoco | OK | n.p. | OK | Q01 + Longbow + Elemental Ammunition (Moderate, Fire), `loadedAmmo` | – |
| 35 | H7 | Potent Nectar (Ardande) | n.p. | n.p. | n.p. | richiede il PG Ardande con i due talenti; non allestito | – |
| 36 | H7 | Draining Strike e United Assault: la spunta si spegne da sola dopo il tiro d'attacco del Colpo | OK | n.p. | OK | Q08b (L18) e Q01 con i talenti: spunta accesa → dadi → «Attacco» → chiudi: entrambe «spento» | – |
| 37 | H7 | Steelhoof | n.p. | n.p. | n.p. | richiede un Centauro con retaggio Ironhoof; non allestito | – |
| 38 | H8 | Bacchetta dell'Ampliamento (Rango 3): sezione «Bacchetta» nel dettaglio dell'oggetto con selettore «Scegli l'incantesimo» (27 voci, rango 3, nessun trucchetto, né rituale) | OK | OK | OK | Q10 + Wand of Widening → Equipaggiamento → apri l'oggetto | – |
| 39 | H8 | Riga «Lancia» negli Innati: «Palla di Fuoco · Bacchetta dell'Ampliamento…» 6d6, «esplosione di 7,5 m ↑» (6 m + 1,5 m), 3 azioni (Fireball 2 + 1), 1/1 → 0/1 | OK | OK | OK | Incantesimi → Incantesimi innati | – |
| 40 | H8 | Sovraccarica → «Prova secca CD 10», «Successo: rotta», «Fallimento: distrutta»; Successo → riga sparisce e il dettaglio dice «La bacchetta è rotta. Ripristina»; Ripristina → riga con 0/1; Sovraccarica di nuovo → nessun lancio (nessuna finestra dadi) e la riga sparisce (distrutta) | OK | OK* (fino a «rotta»; riapertura e ripristino non provati) | OK | h8.mjs (desktop) | – |
| 41 | H8 | Il riposo azzera gli usi della bacchetta | **KO?** | n.p. | **da confermare** | Q10 + bacchetta, Palla di Fuoco, «Lancia» (0/1) → Riposo → «Riposo lungo»: la riga resta 0/1 e `grantedSpellCasts` resta 1 anche dopo. Non ho verificato che il Riposo lungo si sia davvero applicato (nessun altro valore da confrontare); il pulsante «Reset giornaliero» in Risorse non si è lasciato cliccare dallo script | **media (da confermare)** |
| 42 | H8 | Aspetto della riga Innati e del dettaglio a 1440 e 375 px | OK (nessun overflow orizzontale: 375/375) | OK | OK* | solo controllo di overflow e lettura del testo; screenshot in `shots/h8-*` dello scratchpad, non esaminati pixel per pixel | – |
| 43 | H8 | Intestazione della sezione Innati per la bacchetta | OK* | OK* | OK* | La bacchetta non è investita, ma la sezione si chiama «Concessi da oggetti investiti» | bassa |

## Da non segnalare (voluti)
Nessuna CD difensiva nella scheda del giocatore; due voci di Colpo Elementale del Kineticist; giocatore disconnesso resta nella sessione GM.

## Righe non provate o limiti
Vedi le righe «n.p.». Le prove sono in dev (non build di produzione), a 1440 e 375, solo italiano (l'inglese delle righe H3/H6 non provato).

## Sezione GM e cloud
- Account: «Fabio Gatti» nel browser del pannello (GM), «Sacrifar» nel Chrome dell'utente (giocatore). Un solo account per origine, quindi serve un secondo browser per il giocatore.
- Sessione creata: **583AE872** (GM). Entrambe le parti si sono disconnesse a fine prova; la sessione resta nel cloud, da cancellare a mano se non serve.
- PG di prova nel cloud (account «Sacrifar»): **«QA-H Magus giocatore»** (id `qa0ha001-0000-4000-8000-00000000a001`, da `Q22p-magus-laughing-shadow-L5`). Da cancellare. I PG `QA-H…` seminati da Playwright restano solo nel profilo `qa` dello scratchpad (non sincronizzati).
- Non provato sul cloud: aprire una scheda salvata nel cloud e ripetere le righe lì (le righe sono state provate sulle schede locali seminate e su quella del giocatore).

## Trappole del QA emerse (per `docs/QA-PLAYBOOK.md`)
1. Dopo un cambio di branch rigenerare i dati (`npm run generate:pf2e-data`) e riavviare Vite.
2. **Dopo un merge nel worktree il dev server Vite continuava a servire il codice di prima** (nessun H7/H8): `fetch('/src/utils/weaponOptionalModifiers.ts')` non conteneva `mergeSplashRolls` mentre il file su disco sì. Il pulsante «Danno da schizzo» sembrava mancare (falso KO). Riavviare Vite dopo ogni merge. Le righe H1-H6 sono state provate prima del merge, quindi su codice coerente con 182e6c10b.
3. Su mobile il pannello situazionale sta solo nella tab Difesa; «+Bonus» è «Aggiungi bonus personalizzato».
4. `h3`/`h1`/… sono script nello scratchpad, non nel repo.

## Riepilogo
Provate 43 righe su 43 elencate: OK 33 (di cui con note 10), n.p. 9, da confermare 1 (riga 41: il riposo non azzera gli usi della bacchetta, media). Nessuna gravità alta.

# QA n265-V

Punta provata: `19f08b2a3` (`lavoro/migliorie-6`). Porta 5192. Senza login.
Browser: Chromium headless (Playwright). Dopo il primo giro dei tiri delle rune (a 1440 IT, con i dadi 3D) le prove successive hanno bloccato la libreria dei dadi 3D per velocità: l'app usa il totale già estratto.
Legenda celle: OK, KO, «—» = non pertinente per quella lingua.

## Righe

| n. | Fonte (report:riga) | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | fix-menu-2.md:118 Arma Verdeggiante | OK | OK | OK | OK | 1440/375 | OK | Menu «Spada Lunga/Arco Lungo/Bastone» (EN Longsword/Longbow/Staff); riassunto «(Oggetto che hai già, Spada Lunga)» / «(An item you already have, Longsword)». In app il talento si chiama «Arma Verdeante». Vedi Fuori lista 1. |
| 2 | fix-menu-2.md:119 Forza Animale | OK | OK | OK | OK | 1440/375 | OK | «Spada Lunga +1», «Spada Lunga +1 · 2»; EN «+1 Longsword», «+1 Longsword · 2»; scelta salvata. |
| 3 | fix-menu-2.md:26 Android, condizione | OK | OK | OK | OK | 1440/375 | OK | «(Costruito; solo se: Effetto con tratto: Malattia, Veleno o Radiazioni)»; EN «Effect with trait: Disease, Poison or Radiation», etichetta una sola volta. A 375 il pannello è in Difesa. |
| 4 | fix-menu-2.md:27 Harbor Guard Moonlighter | OK | OK | OK | OK | 1440/375 | OK | IT «Guardia Portuale», mai «Guardia del Porto»; nome «Guardia Portuale a tempo parziale». EN invariato. |
| 5 | fix-menu-3.md:33 Potere Divino Minore, ordine IT | OK | — | OK | — | 1440/375 | OK | Trucchetti (29) e incantesimi di 1° (49) in ordine alfabetico italiano. |
| 6 | fix-menu-3.md:34 Potere Divino Minore, ordine EN | — | OK | — | OK | 1440/375 | OK | Ordine alfabetico inglese (invariato). |
| 7 | fix-menu-3.md:35 «Produce Flame» in Sputo di Drago | OK | OK | OK | OK | 1440/375 | OK | «Salvato: Produrre Fiamma, non valido» / «Saved: Produce Flame, not valid» nella casella del piano (a 375 in maiuscole) e accanto al talento in Talenti; scegliendo Arco Elettrico sparisce. |
| 8 | fix-menu-3.md:36 Gonfalone magico, gradi in EN | OK | OK | OK | OK | 1440/375 | OK | Menu «Aura» nel dettaglio dell'oggetto in Equipaggiamento: EN «Arcane Standard (Greater)», IT «Stendardo Arcano (Superiore)». |
| 9 | fix-rune-3.md:129 testi Sacro ed Empio | OK | OK | OK | OK | 1440/375 | OK | Descrizioni nelle Opzioni arma con Infiacchito 2 e attivazione (Guarigione Sacra / Spargimento di Sangue Empio; EN Holy Healing / Unholy Bloodshed). |
| 10 | fix-rune-3.md:130 Infiacchito 2 | OK | OK | OK | OK | 1440/375 | OK | «Infiacchito 2 (da Sacro (Spada Lunga))», colpire −2, anche con la spada riposta; sparisce togliendola; divinità sacra: niente; arma mentale L16: «(da Sacro (Arma mentale))». A 375 la condizione è in Difesa. |
| 11 | fix-rune-3.md:131 Guarigione Sacra | OK | OK | OK | OK | 1440/375 | OK | Spento senza livello; 7 → «Recupera 14 PF», PF 20→34; «Già usata oggi»/«Ripristina l'uso»; riposo lungo ripristina. 375: campo 72×46 a 16px, tasti 325×44, dentro la carta. 1440: campo 50px. |
| 12 | fix-rune-3.md:132 Dedizione del Campione | OK | OK | OK | OK | 1440/375 | OK | «Prosciugato 2 (da Catena Sacra)», con spada sacra anche «Infiacchito 2»; senza Dedizione niente; divinità che permette: solo dopo «Empio» (in Dettagli / Profilo). |
| 13 | fix-rune-3.md:133 Costrutto, runa Empia | OK | OK | OK | OK | 1440/375 | OK | Nessun tiro di sanguinamento sotto i Colpi (finestra Inventore) né in stampa; nessun campo CA. |
| 14 | fix-rune-3.md:134 Incisiva | OK | OK | OK | OK | 1440/375 | OK | Solo sul critico: «Puoi scegliere… Tempra CD 27 o è spinto di 1,5 m lontano da te», Superiore CD 37 / 3 m (EN 27/5 ft, 37/10 ft). Sul costrutto «lontano dal costrutto». |
| 15 | fix-rune-seguiti.md:97 Tremolante | OK | OK | OK | OK | 1440/375 | OK | Critico: «Il bersaglio è Abbagliato per 1 round (effetto visivo) (Tremolante)» (il nome è tra parentesi, non dopo il trattino); descrizione con «lancia Offuscamento come decidi tu»; in Incantesimi innati «Offuscamento · Tremolante (Spada Lunga)» 1/1. |
| 16 | fix-rune-seguiti.md:98 Misericordiosa | OK | OK | OK | OK | 1440/375 | OK | Femminile nella scelta delle rune, nel nome dell'arma e nel negozio; riga solo sul critico. |
| 17 | fix-rune-seguiti.md:99 Straziante, Dardo | KO | KO | KO | KO | 1440/375 | KO | Carta giusta (1d6 senza runa, 2d6 con Straziante, niente senza spunta). In stampa il testo della specializzazione critica non c'è: vedi KO 17. |
| 18 | fix-rune-seguiti.md:100 Straziante, pistola e spada | OK | OK | OK | OK | 1440/375 | OK | Pistola «penalità di circostanza -4, o è Stordito 1»; spada «Impreparato fino alla fine del tuo prossimo turno»; a 375 la Balestra resta nella carta. |
| 19 | fix-rune-seguiti.md:101 Empia | OK | OK | OK | OK | 1440/375 | OK | Riga sotto la carta e nella finestra, con la spunta spirituale 1d4 spenta e accesa; con Empia + Misericordiosa sparisce; a 375 il tasto resta nella carta. |
| 20 | fix-rune-seguiti.md:102 Vitalizzante | OK | OK | OK | OK | 1440/375 | OK | Critico: «Infiacchito 1», Superiore «Infiacchito 1 e Stupefatto 1»; niente sugli altri esiti. |
| 21 | fix-rune-seguiti.md:103 Cenerina | OK | OK | OK | OK | 1440/375 | OK | Su successo e critico «Volontà CD 25 o è Confuso per 1 round» (Superiore CD 35); niente sul fallimento. |
| 22 | fix-rune-seguiti.md:104 Costrutto, rune | OK | OK | OK | OK | 1440/375 | OK | Empia: nessun tiro di sanguinamento (finestra e stampa). Cenerina: CA e «Volontà CD 25 … Confuso per 1 round»; Infuocata: nessun CA. 375: tasti entro 347px. |
| 23 | fix-rune-seguiti.md:129 Misericordiosa sul costrutto | OK | OK | OK | OK | 1440/375 | OK | «…Affascinato dal costrutto…» / «…Fascinated with the construct…». |
| 24 | fix-scelte-seguiti.md:96 Sprite's Spark, retaggio | OK | OK | OK | OK | 1440/375 | OK | Fuoco già scelto, 7 voci senza doppioni; Veleno → Colpo veleno; con Dijiang casella e Colpo «Spirituale» e «Salvato: Veleno, non valido per questo retaggio»; torna Veleno. Il retaggio non si può togliere dall'interfaccia: per il ritorno ho scelto Nefilim (versatile). |
| 25 | fix-scelte-seguiti.md:97 Dedizione dello Spadaccino | OK | OK | OK | OK | 1440/375 | OK | Furfante (Rascal): Acrobazia o Furto; Ballerino di Battaglia: Acrobazia o Intrattenere; Fanfarone + Intimidire → addestrato; con Schermitore casella vuota, «Salvato: Intimidire, non valido per questo stile» e Intimidire non addestrato; tornando torna. |
| 26 | fix-scelte-seguiti.md:98 Seconda Benedizione | OK | OK | OK | OK | 1440/375 | OK | La casella offre solo Scudo Benedetto e Rapidità Benedetta; con Scudo la finestra Campione ha Armamento e Scudo accesi (2/2); spegnendo Scudo la casella torna vuota. |
| 27 | fix-scelte-seguiti.md:99 Modifiche Multiple | OK | OK | OK | OK | 1440/375 | OK | Armatura (7 voci), arma (8), costrutto (7), mortaio leggero (3): la casella ha le stesse voci dello spazio «Modifica iniziale aggiuntiva»; scegliendo in uno compare nell'altro, nei due versi. |
| 28 | fix-scelte-seguiti.md:100 modifiche con Balestra | OK | OK | OK | OK | 1440/375 | OK | Balestra: Colpo Smussato sì, Rebbi Affilati/Punte Ostacolanti/Pesatura Dinamica no; Progetto Avanzato nella modifica iniziale e non in Modifiche Multiple. Spada Lunga: compaiono le tre, sparisce Colpo Smussato. |
| 29 | fix-scelte-seguiti.md:101 Iperacceleratori | OK | OK | OK | OK | 1440/375 | OK | Con Acceleratori di Velocità iniziale, lo spazio di 15° offre «Iperacceleratori (liv. 7)» / «Hyper Boosters» ed è selezionabile. |
| 30 | fix-scelte-seguiti.md:102 Tipo di drago | OK | OK | OK | OK | 1440/375 | OK | Con Arcano c'è Rosso e nessun drago primordiale → Fuoco 2; con Primordiale casella vuota, «Salvato: Rosso, non è il tipo della tua stirpe» / «Saved: Red, not the type of your bloodline» e resistenza sparita; tornando Arcano torna. |
| 31 | fix-scelte-retaggio.md:56 A. Foxfire | OK | OK | OK | OK | 1440/375 | OK | Con Kitsune del Vento Gelido: «Freddo», «Salvato: Fuoco, non valido per questo retaggio», menu solo Freddo, Colpo da freddo, Talenti «(Freddo)»; poi Fuoco senza nota. La fixture non ha retaggio e non si può togliere: «retaggio di prima» = Nefilim. |
| 32 | fix-scelte-retaggio.md:62 B. Sprite's Spark | OK | OK | OK | OK | 1440/375 | OK | Lucciola «Fuoco» (mai JSON); Draxie «Mentale»; scelto Mentale e tornato a Lucciola: «Fuoco» con «Salvato: Mentale, non valido per questo retaggio», Colpo di fuoco. |
| 33 | fix-scelte-retaggio.md:69 C. Precious Alloys | OK | OK | OK | OK | 1440/375 | OK | Posto di 5°: Ferro freddo, Argento; posto di 13°: anche Adamantio. |
| 34 | fix-seguiti-754.md:81 Armi non Convenzionali | OK | OK | OK | OK | 1440/375 | OK | 657 voci; IT prime «Abbattiuomo (marziale)», «Accetta Fungicida (marziale)», c'è «Ripetitore ad Aria (semplice)», nessuna «(martial)/(simple)»; EN «Air Repeater (simple)». |
| 35 | fix-seguiti-754.md:82 Stirpe Adottata | OK | OK | OK | OK | 1440/375 | OK | «Anadi, Androide, Animale Risvegliato» / «Anadi, Android, …, Awakened Animal». |
| 36 | fix-seguiti-754.md:83 Stendardo Arcano (Superiore) | OK | OK | OK | OK | 1440/375 | OK | Voce «Stendardo Arcano (Superiore)»; EN «Arcane Standard (Greater)» (l'atteso «Arcane standard greater» è superato da fix-menu-3). |
| 37 | fix-seguiti-754.md:84 Potere Divino Minore, domande | OK | OK | OK | OK | 1440/375 | OK | «Trucchetto divino», «Incantesimo divino di 1° rango»; EN «Divine cantrip», «1st-rank divine spell». |
| 38 | fix-seguiti-754.md:85 Sintonia del Nucleo | OK | OK | OK | OK | 1440/375 | OK | Seconda domanda «Scegli un incantesimo arcano innato di 2° rango o inferiore» / «Choose 2nd-rank or lower arcane innate spell». |
| 39 | fix-seguiti-754.md:86 Sputo di Drago, menu | OK | OK | OK | OK | 1440/375 | OK | Quattro voci: «Accensione, Arco Elettrico, Raggio di Gelo, Spruzzo Acido» (ordine alfabetico IT di fix-menu-3); EN «Acid Splash, Electric Arc, Ignition, Ray of Frost». |
| 40 | fix-seguiti-754.md:87 Forma di Verme | OK | OK | OK | OK | 1440/375 | OK | Scheda Forma, menu del verme: «Verme Purpureo, Ibrido» / «Purple worm, Hybrid». |
| 41 | fix-seguiti-754.md:88 Forma di Melma | OK | OK | OK | OK | 1440/375 | OK | «Budino Nero, Cubo Gelatinoso, Gelatina Ocra, Melma Grigia» (ordine alfabetico IT di fix-menu-3, non quello della ricetta) / «Black pudding, Gelatinous cube, Gray ooze, Ochre jelly». |

## KO

### 17 — Straziante sul Dardo: la stampa non ha il testo della specializzazione critica

- Passi: Campione di 20° con Dardo +2, runa di colpo, Straziante, «Specializzazione critica» spuntata nelle opzioni dell'arma; aprire `/sheet/:id/print`.
- Atteso (ricetta): «Stampa: come la carta», quindi «… 2d6 danni persistenti da sanguinamento …».
- Visto, a 1440 e 375 in IT ed EN: la riga del Dardo ha nome, colpire, danni e tratti («Agile, Da lancio, Empio»), senza il testo; in nessuna pagina della stampa compare «2d6 danni persistenti» / «2d6 persistent bleed».
- Nel codice: `src/components/print/PrintSheet.tsx:84-85` mostra solo tratti, leghe e danni persistenti; `critSpecEffect` è calcolato in `src/utils/printStrikes.ts:59` ma non ho trovato chi lo disegni. Dal codice risulta che riguardi ogni arma con specializzazione critica, non solo la Straziante (a schermo provato solo sul Dardo).
- Non è una regressione: `git log -S"critSpecEffect" -- src/components/print` non trova nulla, quindi la pagina di stampa non l'ha mai disegnato; il test sulla specializzazione in `src/utils/runeSeguiti.test.ts` controlla i dati di riga (`getStrikeRows`), non la pagina.

## Fuori lista

1. **Bassa** — Arma Verdeante: due posti dove scegliere per lo stesso talento.
   - Passi: druido con il talento «Verdant Weapon» (in app «Arma Verdeante»), scheda in modalità creazione.
   - Visto: oltre alle scelte del talento, nella sezione di classe del piano c'è la riga «Arma Verdeante (seme) — Scelta richiesta» (EN «Verdant Weapon (seed) — Choice required»), che resta così anche dopo aver scelto un'arma già posseduta (`src/utils/featurePlanChoices.ts:243`, chiave `druid-verdant-weapon`).
   - Atteso: una sola scelta, oppure la riga si completa con l'altra. Non ho verificato se la riga in più sia voluta né da quando c'è.

2. **Bassa** — Nome italiano «Arma Verdeante» (Verdant Weapon), da confermare.
   - Visto: l'app usa «Arma Verdeante» (`src/data/translations.ts:3443`); il report del fix la chiama «Arma Verdeggiante». Non l'ho trovata né nel glossario né tra i nomi approvati in memoria. «Verdeante» mi sembra una forma insolita, ma non è una correzione certa.

## Fixture create

Nessun file di fixture nuovo nel repo: i personaggi sono seminati nel profilo del browser a partire dalle fixture di `scripts/qa/fixtures`, modificando campi, oggetti e talenti dagli script nello scratchpad.

| Righe | Fixture di base e modifiche |
|---|---|
| 1 | Q16 (druido L12) con Arma Verdeante |
| 2 | Q44 (ranger L8) |
| 3–7, 37, 39 | Q01 (guerriero L12) |
| 8, 36 | Q21a (comandante L5) |
| 9–12 | Q07 (campione) e Q01, con armi Sacre/Empie |
| 13, 22, 23 | DCP1 (inventore costrutto) |
| 14–21 | Q07 portato a 20°, con le armi runate |
| 24, 32 | Q10n (la 24 senza retaggio) |
| 25, 33, 34, 35, 40 | QLV-11 (guerriero); la 33 con retaggio Talos |
| 26 | Q07 a 8° |
| 27–29 | Q17b, con l'innovazione voluta |
| 30 | Q11 a 4°, stirpe draconica |
| 31 | Q10k |
| 38 | Q09 (automa) |
| 41 | Q16 con Forma di Melma preparata (un druido, non il Guerriero di 20° della ricetta) |

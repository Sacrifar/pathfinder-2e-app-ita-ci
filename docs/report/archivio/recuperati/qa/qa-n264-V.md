# QA n264-V: ricontrollo nel browser dei fix uniti (8d7ef78e0)

Sessione QA n264-V, 2026-12-13. Porta 5194, dev server in locale, senza login e senza cloud. Viewport 1440x900 e 375x812 (Chromium di Playwright).

## Tabella

| n. | fonte | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | mutageni-libreria:1 | OK | OK | OK | OK | 1440 / 375 | OK | Cercato «Mutageno»/«Mutagen»: 65 voci, le 18 nuove ci sono tutte (in EN la terza Preda è «Prey Mutagen»). Nessun nome tagliato, nessun overflow. |
| 2 | mutageni-libreria:2 | OK | OK | OK | OK | 1440 / 375 | OK | Q27, Applereed (Inferiore): taglia Medio→Grande, CA 20→19, velocità 7,5→10,5 m (25→35 ft), Riflessi +12→+10, portata invariata 1,5 m (5 ft). |
| 3 | mutageni-libreria:3 | OK | OK | OK | OK | 1440 / 375 | OK | Braccio Flessibile (Inferiore): portata 3 m (10 ft) su Pugno e Spada Lunga, attacchi -1, danni -1; spunta «+1 Oggetto – Acrobazia» nel pannello situazionale, accesa porta il tiro di Acrobazia da +3 a +4 col nome del mutageno nel titolo. |
| 4 | mutageni-libreria:4 | OK | OK | OK | OK | 1440 / 375 | OK | Scelta Superiore/Maggiore: velocità 7,5→16,5 / 19,5 m (25→55 / 65 ft); interruttore «Schivata Tempestiva» (EN «Timely Dodge») CA 20→23 / 24, spento torna a 20. |
| 5 | mutageni-libreria:5 | OK | OK | OK | OK | 1440 / 375 | OK | +Condiz. → Danni Persistenti, poi Mutageno dell'Ittiosi: la carta mostra «sanguinamento: riuscita automatica [Mutageno dell'Ittiosi]» (EN «bleed: automatic success [Ichthyosis Mutagen]»); prima dell'effetto la riga non c'è. |
| 6 | mutageni-libreria:6 | OK | OK | OK | OK | 1440 / 375 | OK | Ecolocalizzazione (preciso 12 m), Percezione Tellurica (impreciso 18 m) (EN 40 ft / 60 ft); «Accecato (da Mutageno Pallestesico)» fra le condizioni; Percezione +11 prima e dopo; spunta +2 nel pannello situazionale. |
| 7 | mutageni-seguiti-2:1 | OK | OK | OK | OK | 1440 / 375 | OK | Q17a portata a 17° dall'interfaccia, Mutageno Energetico (Maggiore) («Energy Mutagen»): quattro pulsanti del cono (10+/20+/30+/40+ min: 3d6/6d6/9d6/12d6, CD 32) tutti dentro la carta, a 375 vanno a capo senza uscire; «20+» tira 6 dadi d6 (contati nei quattro screenshot; verdi, tipo scelto: Acido) con «Cono di energia: tiro salvezza base su Riflessi CD 32» e la carta sparisce. Secondo giro con «Fuoco» nella scelta «Energia» (solo 1440 IT): Resistenza Fuoco 20, debolezza agli altri tre tipi, «+2d6 Fuoco» sulla spada, 6 dadi arancioni. |
| 8 | mutageni-seguiti-2:2 | OK | OK | OK | OK | 1440 / 375 | OK | Spada Lunga +1: «+2d6 Acido Mutageno Energetico (Maggiore)» sotto i modificatori opzionali; sul Pugno la spunta non c'è. |
| 9 | mutageni-seguiti-2:3 | OK | OK | OK | OK | 1440 / 375 | OK | Q27 con armatura + Cuore di Drake: Cuoio + Inferiore CA 21→23 (non 24); Full Plate + Inferiore 23→23 (non 27); Full Plate + Maggiore 23→24 (non 30). |
| 10 | mutageni-seguiti-2:4 | OK | OK | OK | OK | 1440 / 375 | OK | Cognitivo (Maggiore), scelta «Conoscenza»: compare «Conoscenza (mutageno)» +12 (EN «Mutagen Lore» +12), spenta la carta sparisce e nulla resta salvato. Vedi Fuori lista 1 e 2. |
| 10bis | mutageni-seguiti-2, «Dopo la revisione» (riga in più) | OK | OK | OK | OK | 1440 / 375 | OK | Q17a (Des 19) + Scaly Hide, senza armatura: CA 28→29; dettaglio CA nella vista di stampa «Des +3 · … · Altro +2» (senza talento «Des +4 · Altro +0»). Sulla scheda non c'è un dettaglio della CA senza armatura. |
| 11 | condizioni-concesse:1 | OK | OK | OK | OK | 1440 / 375 | OK | QLV-12: «Danno subito dalla debolezza maledetta: Condannato 2» («Took cursed damage: Doomed 2») → carta «Condannato»/«Doomed» con valore 2 fra «-» e «+» e la X. |
| 12 | condizioni-concesse:2 | OK | OK | OK | OK | 1440 / 375 | OK | O3S4 oracolo: due volte «Usa Abilità Vincolata dalla Maledizione» → carta «Maldestro» 2 / «Maledizione oracolare: Sei Maldestro 2.» (EN «Clumsy» 2 / «Oracular Curse: You are Clumsy 2.»). |
| 13 | compagni-testi:1 | OK | OK | OK | OK | 1440 / 375 | OK | Pacchetto → Compagni → Compagni animali → Nuovo «Fern Hound» (Plant, Bestia, Servitore di Nethys), Ranger di prova → Compagno animale: «Tratti: Pianta, Bestia, Servitore di Nethys» (EN «Traits: Plant, Beast, Servitore di Nethys»), uguale in stampa. Il Ranger è una fixture seminata, non importata dal Menu. |
| 14 | compagni-testi:2 | OK | OK | OK | OK | 1440 / 375 | OK | «+ Aggiungi famiglio o compagno» / «+ Add familiar or companion». |
| 15 | compagni-testi:3 | OK | OK | OK | OK | 1440 / 375 | OK | O3S2 a 10°, «Armamento Radiante», Campione → Benedizioni: sotto «Potenziamenti» il testo inizia «Aggiungi le rune Astrale e Brillante alla lista» e finisce «solo un numero limitato di volte.» (EN «Add the astral and brilliant property runes …»). Fixture O3S2 seminata, non importata dal Menu. |
| 16 | compagni-testi:4 | OK | OK | OK | OK | 1440 / 375 | OK | Sfoglia → «Curare una Condizione»: «con la runa *Empio*» (EN «the unholy rune»); oggetto «Empio»: «Una runa *Empio* infonde potere infernale» (EN «An unholy rune instills fiendish power»). La ricetta chiama il talento «Curare Condizione»: in Sfoglia il nome è «Curare una Condizione». |
| 17 | compagni-testi:5 | OK | OK | OK | OK | 1440 / 375 | OK | Senza login: `/gm/monsters` → Archivio creature → «Sciame di Vermi di Ghiaccio» («Ice Worm Swarm»): niente «L'umile verme trivellatore», la descrizione finisce «a tutto ciò che toccano.» (EN «on anything they touch.»). |

## Totale

17 righe del brief più 1 in più (10bis): 18 OK, 0 KO, 0 NP. Fuori lista: 3 basse (la 4 vista solo nei dati), 1 cosmetica.

## KO

Nessuno.

## Fuori lista

1. **Bassa. «Mutagen Lore» in inglese nella scheda italiana** (stesso effetto della riga 10).
   - Passi: +Bonus → Effetti → «Mutageno Cognitivo (Maggiore)» → nella scelta dell'abilità «Conoscenza».
   - Visto, a 1440 e 375: l'anteprima e la carta accesa dicono «+7 Competenza Mutagen Lore».
   - Atteso: «+7 Competenza Conoscenza (mutageno)», come la riga fra le abilità.
   - Il nome inglese è definito in `src/utils/sheetStats.ts:261` (accanto a `nameIt: 'Conoscenza (mutageno)'`); `git log -S"Mutagen Lore"` indica `ee2e59f60`, uno dei fix di questo ricontrollo. Il punto che compone l'etichetta della carta: n.v.
2. **Bassa. Mutageno Cognitivo: l'abilità scelta resta «non addestrata» nel grado mostrato.**
   - Passi: stessi di sopra, con «Conoscenza» o «Diplomazia»; guardare le abilità di Q27.
   - Visto: il numero comprende la competenza (+7: Diplomazia +7, Conoscenza (mutageno) +12), ma a 1440 il grado è «N» (EN «U») e a 375 nessuna pillola A/E/M/L è accesa.
   - Atteso: grado «A» (EN «T») finché la carta è accesa.
   - File: n.v.
3. **Cosmetica. Testo della condizione nella spunta dell'Energetico** (pannello Effetti situazionali, scheda della riga 8).
   - Visto: «+2d6 – Danni in mischia (Mutageno Energetico (Maggiore); solo se: non: Effetto con tratto: Senz'armi)».
   - Atteso: una frase leggibile, per esempio «solo se: non è un attacco senz'armi».
   - Visto solo in italiano a 1440. File: n.v.
4. **Bassa, vista nei dati e non a schermo. Nome del talento diverso nel testo di «Cura Olistica».**
   - Visto: `src/data/i18n/feats.it.json:4175` (descrizione `1WfvvjjObPKeZyid`) dice «Curare Condizione».
   - Atteso: «Curare una Condizione», il nome del talento (stesso file, riga 3625).

## Fixture create

Nessun file nuovo nel repo. Le varianti stanno solo in memoria, negli script della sessione:

- Q27 + Leather Armor o Full Plate (`addItem`, riga 9).
- Q17a + Scaly Hide (`addFeat`, riga 10bis).
- Compagno «Fern Hound» creato dall'interfaccia in un profilo del browser usa e getta (riga 13); il Ranger è `C-ranger-compagno-custom.json` seminato.
- Effetti, condizioni, livelli e talento «Armamento Radiante» accesi o scelti dall'interfaccia.

## Note

- Script e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\s\773352910190\scratchpad\qa`.
- Console del browser: nessun `pageerror` né `console.error`; solo gli avvisi `[proficiency]` dei validatori in modalità sviluppo.
- Tiri: nel cono dell'Energetico (riga 7) il pannello dadi non scrive formula né tipo; numero e colore dei dadi sono stati letti sugli screenshot.
- Chiusura: dev server fermato, porta 5194 libera.
- Stampa «Occultato» senza numero (condizioni-concesse, «Seguito»): non era richiesta e non è stata provata.
- Dettagli delle misure a 1440: viewport 1440x900.

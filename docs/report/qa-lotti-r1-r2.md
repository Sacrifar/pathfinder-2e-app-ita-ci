# QA lotti R1 e R2 (verifica di #251 e #252)

Base: `origin/lavoro/migliorie-6` a 92f5f6100. Branch `claude/qa-lotti-r1-r2`. Porte 5181 (GM) e 5182 (giocatore), dati rigenerati, server riavviati (erano fermi). IT. 1440 (pannello a 1024 di larghezza reale) per la scheda; 375 per le righe 1-3 e 6. Solo report: nessun fix al codice. Pannello nascosto: tutto letto dal DOM.

PG seminati nel localStorage del GM (5181): `qa0o-drago` (Mago L10 dal fixture Q10o con `dragon-disciple-dedication`, `claws-of-the-dragon` e le cinque bacchette, indossate e investite) e `qa0o-dragonet` (Q22g portato a L18 con `form-a-flock`).

## Tabella

| # | Riga | Esito | Larghezza | Testo / numeri esatti |
|---|---|---|---|---|
| 1a | Colpi: artiglio | OK | 1440 e 375 | Tab Armi: «Artiglio · Agile · Accurata · Senz'armi · ATTACCO +16/+12/+8 · Portata 1,5 m · DANNI: 1d6», icona con aria-label «tagliente». Resta anche il Pugno 1d4 |
| 1b | Pannello situazionale | OK | 1440 | Voci: solo «+1 Circostanza – Tutti i tiri salvezza (Dedizione del Discepolo del Drago; solo se: Sonno, Paralisi)». Nessun «dragon claws», nessun «Resistenza 10/15/20» (neppure nel resto della scheda, a 375) |
| 1c | Description del talento (Sfoglia) | OK | 375 | «Artigli del Drago, Livello 4, Prerequisiti: Dedizione del Discepolo del Drago. …infliggono 1d6 danni taglienti… L'incantesimo Remaster Raffica di Artigli sostituisce il vecchio Artigli del Drago (Dragon Claws): non concede artigli né resistenza, quindi questo talento non aggiunge resistenza né modifica i suoi dadi di danno.» |
| 2a | Bacchetta della Raffica Cromatica (Rango 4), intera | OK | 1440 e 375 | Tab Incantesimi → Incantesimi innati: «Armatura Cromatica · Bacchetta della Raffica Cromatica (Rango 4) · 1/1 · Lancia · Esplosione dell'Armatura Cromatica: 4d6 fuoco, 4d6 acido, 4d6 elettricità, 4d6 veleno, 4d6 sonoro, 4d6 mentale, 4d6 forza» (7 pulsanti) |
| 2b | Con la bacchetta rotta (`wand.broken`) | OK | 1440 e 375 | Riga ridotta: «Esplosione dell'Armatura Cromatica · Bacchetta della Raffica Cromatica (Rango 4) (rotta o distrutta) · Esplosione dell'Armatura Cromatica: …» con gli stessi 7 pulsanti da 4d6; nessun «Lancia», nessun 1/1. La riga intera sparisce |
| 3a | Guerra Spirituale (Rango 4) | OK | 1440 e 375 | «Arma Spirituale (4) · Bacchetta della Guerra Spirituale (Incantesimo di Rango 4) · 36 m · 3d8 · 1/1 · Lancia» |
| 3b | Echi Tonanti (Rango 4) | OK | 1440 e 375 | «Esplosione Sonora (4) · Bacchetta degli Echi Tonanti (Incantesimo di Rango 4) · 9 m · 4d10 · 1/1 · Lancia» |
| 3c | Immagini Frantumate | OK | 1440 e 375 | «Immagine Speculare · Bacchetta delle Immagini Frantumate · 1/1 · Lancia», rango non scritto (base), accanto un pulsante «5 tagliente» (anomalia 2) |
| 3d | Effluvio Caustico | OK | 1440 e 375 | «Untuosità · Bacchetta dell'Effluvio Caustico · 9 m · 1/1 · Lancia · 1d6 acido / 1d6 acido persistente / 1d6 acido persistente / 1d6 acido», rango non scritto (base) |
| 4 | Testo danni di mostri con modificatore fisso | OK solo a livello di parser/dati | – | Non ho trovato una vista della UI per i mostri: letto il parser su Deinonychus Pack, Jaws and Claws: EN «1 1d6 piercing + 1d4 persistent, bleed damage 2 2d6+4 piercing + 2d4 … 3 3d6+6 piercing + 2d4…»; la voce IT nelle tabelle dei testi: «…2d6+4 danni perforanti più 2d4 danni persistenti da sanguinamento 3 3d6+6 danni perforanti…» |
| 5a | Sbarramento Acre in Sfoglia, senza PG | OK | 375 | «Ogni nemico nella tua aura subisce 5d6 danni da acido e 2d6 danni persistenti da acido… aumentano a 6d6 al 15° livello e a 7d6 al 18° livello» |
| 5b | Scheda di PG L18 | non verificabile | – | Il Draghetto L18 con «Formare uno Stormo» (talento che rimanda all'azione) non mostra «Sbarramento Acre» né nelle Azioni né nel talento: l'azione si legge solo in Sfoglia |
| 6 | Occhio Onniveggente | OK | 375 | «Questo occhio di vetro è leggermente inquietante a causa delle due iridi di cristallo dai colori vivaci… Armatura Ottieni resistenza 2 ai danni degli effetti di illusione. Arma (fortuna) Dopo che lanci un incantesimo di luce… Attivazione Lanciare un Incantesimo Effetto Lanci Luce.» Tutto in italiano; tratti «Magico / Cuore incantato» |
| 7 | Non regressione dei tiri | non verificato | – | I dadi 3D non atterrano nel pannello nascosto: ho cliccato «Lancia» di una riga e nessun errore in console, ma non ho visto il risultato. I numeri dei danni nella scheda sono quelli di prima (Frustata di Vitalità 6d6, Palla di Fuoco 6d6, Guarigione 3d8) |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Scheda del Mago L10 (Armatura Cromatica), pannello situazionale: la riga «Armatura Cromatica · spento · Il tipo di danno diventa {item|flags.system.rulesSelections.chromaticBurst} (Bacchetta della Raffica Cromatica (Rango 4))» mostra il segnaposto grezzo tra graffe invece del tipo (e il tipo non è scelto da un toggle).
2. Bacchetta delle Immagini Frantumate (Immagine Speculare): accanto a «Lancia» c'è un pulsante «5 tagliente», che non è un danno dell'incantesimo.
3. Effluvio Caustico (Untuosità): quattro pulsanti di danno («1d6 acido» ×2 + «1d6 acido persistente» ×2) con due coppie identiche.
4. Nel pannello Effetti situazionali a 1440 la voce situazionale del Discepolo del Drago dice «solo se: Sonno, Paralisi» con maiuscole e senza «contro»; non ho confrontato con il testo del talento.

## Dati di prova (da cancellare)
Nuovi (localStorage dell'account GM, 5181, non cloud): `qa0o-drago`, `qa0o-dragonet` (e `qa0n-scorpione` del lotto L4). Restano quelli dei giri K, L, L-2, L3 (`qa0k-*`, `qa0l-*`, `qa0m-*`, il mostro «QA Goblin» e le righe nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Tiri dei danni (arma e incantesimo): solo i testi, non i risultati dei dadi.
- Testi dei mostri nella UI (nessuna vista trovata); riga 5 a livello 18 nella scheda.
- Lato giocatore (5182) non usato. Pulsanti di danno della bacchetta rotta a 375 oltre a quelli letti sopra. Pannello situazionale a 375.
- Nessun `check:delegato`, nessun test: solo QA nel browser.

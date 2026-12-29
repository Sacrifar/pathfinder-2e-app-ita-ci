# QA n264-U: ricontrollo dei fix sui mutageni

Ramo `lavoro/migliorie-6`, punta `8d7ef78e0` (HEAD staccato nel worktree). Dev server porta 5193 (`npm run generate:pf2e-data` prima dell'avvio), Chromium headless. Larghezze 1440x900 e 375x812.

## Esito

17 righe: **17 OK, 0 KO**. Fuori lista: **0 alte, 1 media, 4 basse**. Nessun errore in console nei giri delle righe, nessuno scorrimento orizzontale della pagina.

## Righe

| n. | Fonte (report:numero) | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | fix-mutageni:1 Perfetto | OK | OK | OK | OK | 1440 / 375 | OK | L20: Tempra 28→29, Volontà 26 e Percezione 26 invariate, riga «Mutageno Perfetto»; al 19° tornano i -2 (Vol 23, Perc 23) |
| 2 | fix-mutageni:2 Perfetto, modale | OK | OK | OK | OK | 1440 / 375 | OK | PF correnti 208 invariati, Tempra 28 invariata, Riflessi 30→34, Velocità 7,5→13,5 m (EN 25→45 ft) |
| 3 | fix-mutageni:3 Persistente | OK | OK | OK | OK | 1440 / 375 | OK | «Fino alle prossime preparazioni giornaliere»; sul secondo spunta disattivata «già usato oggi»; riposo lungo: carte via, spunta di nuovo libera |
| 4 | fix-mutageni:4 Due mutageni | OK | OK | OK | OK | 1440 / 375 | OK | Promemoria su entrambe a L12, sparito a L13 |
| 5 | fix-mutageni:5 PF temporanei | OK | OK | OK | OK | 1440 / 375 | OK | L10, Int +4: PF temporanei 9; il pulsante «di nuovo tra 10 round» sparisce se premuto |
| 6 | fix-mutageni:6 Fiala di campo | OK | OK | OK | OK | 1440 / 375 | OK | L12: Volontà 16→18, Fiale 6→5, resistenza Fisico 6 (Fiale Avanzate), «È passato 1 minuto» ripristina; a 0 Fiale pulsante spento |
| 7 | fix-mutageni:7 Scoperta di Campo | OK | OK | OK | OK | 1440 / 375 | OK | L5: tiro di Tempra +12 e carta chiusa; a L4 il pulsante non c'è |
| 8 | fix-mutageni:8 Rivitalizzante e Rigurgita | OK | OK | OK | OK | 1440 / 375 | OK | L8: «4d6 PF» e «4d6 … entro 9 m, CD 24» (= CD di classe); ciascuno apre il tiro e chiude la carta |
| 9 | fix-mutageni:9 Ardente | OK | OK | OK | OK | 1440 / 375 | OK | Alla spunta si apre il tiro «danni persistenti da fuoco su di te» (totali fra 2 e 8); 1d4 persistente sul Pugno (carta arma e pannello), non sulla bomba; sparisce togliendo la spunta |
| 10 | fix-mutageni:10 Estendere ed Eterno | OK | OK | OK | OK | 1440 / 375 | OK | 20 minuti + riga Estendere Elisir; «Indefinita»; la seconda spunta chiude il primo; riposo lungo lascia solo quello; Corpo di Pietra (Superiore) senza spunta |
| 11 | fix-mutageni:11 Tutti i controlli | OK | OK | OK | OK | 1440 / 375 | OK | 3 spunte e 5 pulsanti, nessuno fuori dalla carta (964 px e 351 px). Sotto l'interruttore del modale niente scorrimento (a 375 scorre solo la barra delle linguette, da prima); per lo stile vedi fuori lista 2 |
| 12 | fix-mutageni-seguiti:1 Modale, Mutageni | OK | OK | OK | OK | 1440 / 375 | OK | Nessuna riga su Rivitalizzante, nessun «Bonus oggetto», nessun numero sulla linguetta; la nota cita «+Bonus» → Effetti (per l'EN vedi fuori lista 4) |
| 13 | fix-mutageni-seguiti:2 Libreria | OK | OK | OK | OK | 1440 / 375 | OK | Quattro gradi per Cognitivo, Argento Vivo, Bestiale, Cuore di Drake (livelli 1, 3, 11, 17) |
| 14 | fix-mutageni-seguiti:3 Argento Vivo | OK | OK | OK | OK | 1440 / 375 | OK | L10: PF 108→88, «Hai perso 20 PF…», Riflessi 18→20, Tempra 16→14, Velocità 7,5→10,5 m (EN 25→35 ft) |
| 15 | fix-mutageni-seguiti:4 Bestiale | OK | OK | OK | OK | 1440 / 375 | OK | L8: Artiglio 2d6, Fauci 2d8; con Fisico Mutante 2d8 e 2d10, Letale d10; Atletica 0→2, Riflessi 16→14 |
| 16 | fix-mutageni-seguiti:5 Cuore di Drake | OK | OK | OK | OK | 1440 / 375 | OK | Des +4: CA 24→26, Percezione 12→13, Riflessi e Volontà -1; «Ultima Ondata» toglie la carta |
| 17 | fix-mutageni-seguiti:6 Cognitivo | OK | OK | OK | OK | 1440 / 375 | OK | L12: scelte in italiano (Arcano, Artigianato, Occultismo, Società, Conoscenza), Atletica 0→-2, Acrobazia 4→2 |

A 375 la Percezione (righe 1, 2, 14) e la Velocità (righe 2, 14) sono lette dalle linguette Attacco e Profilo.

## Note sulle ricette

- La ricetta 17 non fissa il livello: usato il 12° perché il grado Superiore è di livello 11. La scelta «Conoscenza» viene dal giro seguiti-2.
- Il campo Mutagenista si salva come `classSpecializationId: tvdb1jkjl2bRZjSp` (ricavato scegliendolo una volta dal builder).

## KO

Nessuno.

## Fuori lista

1. **Media. Il modale Alchimista dà la durata sbagliata della fiala di campo.** Passi: Mutagenista → clic sul nome della classe → Panoramica, blocco delle fiale del campo. A schermo: «…fino all'inizio del tuo prossimo turno» (EN «until the beginning of your next turn»). Atteso: «per 1 minuto», come il pulsante sulla carta, il contatore a 10 round, il JSON del privilegio e Archives of Nethys (ResearchFields.aspx, Player Core 2 p. 61, «for 1 minute»; il txt del manuale dice ancora «prossimo turno»). Stringhe: `src/i18n/it.ts:6221`, `src/i18n/en.ts:6215` (l'inglese ha anche il refuso «one your», presente nel dato di origine).
2. **Bassa (visiva). Nel modale Alchimista i pulsanti dei mutageni non sembrano pulsanti.** Passi: Alchimista mutagenista → modale → Panoramica → accendere un mutageno fisico. «PF temporanei…», «Bevi una fiala di campo…», «Scoperta di Campo…», «Mutageno Rivitalizzante…» sono testo bianco centrato senza bordo (stile calcolato `border: none`); sulla carta gli stessi hanno bordo e colore blu. Sono gli stessi comandi della carta, che chiudono il mutageno o spendono una fiala. Causa: `.effect-ally-renew-btn` usa `--ally-color`, definita solo su `.situational-panel, .active-effects-list` (`src/styles/situational-effects.css:16`). A tutte le larghezze e lingue (misurato a 1440 IT e 375 EN).
3. **Bassa. Nelle note del modale il Juggernaut si chiama «Colosso».** Linguetta Mutageni e nota sotto «Mutageni fisici»: «Bestiale, Colosso e Argento Vivo», «Attivando il Colosso…», mentre libreria, carta e casella dicono «Mutageno Juggernaut». Nella stessa nota «Scoperta del Campo Superiore», sulla carta «Scoperta di Campo». `src/i18n/it.ts:6198` e `:6199`.
4. **Bassa. In inglese la nota del modale cita un pulsante che non c'è.** Linguetta Mutagens: «from “+Bonus” → Effects», ma il pulsante si chiama «+Buff» (a 375 «Add Custom Buff»). `src/i18n/en.ts:6193` contro `:5312`.
5. **Bassa. La carta non dice che il modificatore vale solo per Rievocare Conoscenze.** Cuore di Drake: «-1 Tutte le abilità (situazionale)»; Cognitivo: «+3 Oggetto Tutte le abilità (situazionale)» (EN «All Skills (situational)»). Nel JSON le regole hanno il predicato `action:recall-knowledge`. Atteso: la riga nomina Rievocare Conoscenze. File:riga n.v.

## Fixture create

Nessun file nel repo. Tutto seminato in memoria dalla fixture `O3S3-alchimista-bomba-progetti-L5`, riletta a ogni giro: campo Mutagenista, livello della riga, talenti con `addFeat`, risorsa «Fiale Versatili» 6/6 (0 nel caso senza fiale). Script nello scratchpad della sessione.

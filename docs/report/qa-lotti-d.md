# QA nel browser dei lotti D (D1 AdjustStrike, D2 Mind Smith/Stregone, D3 specializzazione critica/Rope Runner)

Stato provato: `lavoro/migliorie-6` a `d65e13c73` (PR #139, #140, #141 uniti). Dev server Vite sulla porta 5184 (fermato a fine lavoro). Kit Playwright 1.64.1 (Chromium 1248) fuori dal repo; un solo Chromium alla volta.
Larghezze: 1440 (desktop) e 375 (mobile); lingua IT per tutte le righe, più un passaggio EN (desktop 1440 e mobile 375). Personaggi: ricette in memoria sulla fixture `Q01-guerriero-arsenale-L12` (talenti, oggetti e livello rimpiazzati; `Q17b` per l'Inventore), seminati in `localStorage` e aperti con il giro − / + di livello (come da playbook). Niente codice dell'app toccato.

## Esito
**14 righe su 14: OK** (nessun KO). Alcune osservazioni minori (testi non tradotti, un'etichetta mancante, un limite di prova) sono nelle note: nessuna è un KO delle righe in lista.

| Riga | Esito | 1440 IT | 375 IT | EN |
|---|---|---|---|---|
| 1 Ghost Dedication L2: «Tocco Spettrale» sul pugno e sull'arma | OK | OK | OK | OK («Ghost Touch») |
| 2 Ghost Hunter: una sola riga, spunta → tratto Magico sui Colpi, tolta → sparisce | OK | OK | OK | OK |
| 3 Shadow of Death: a) divinità + arma prediletta una riga; b) senza divinità nessuna; c) divinità col pugno + posizione (Crane Stance) la riga c'è | OK | OK | OK | OK |
| 4 Bomba Silverscrap: etichetta «Argento» | OK | OK | OK | OK («Silver») |
| 5 Frasi IT delle conferme | OK (vedi note) | OK | OK | – |
| 6 Inventore + Megaton Strike: nessun doppione, niente «Instabile» sui Colpi | OK | OK | OK | OK |
| 7 Mind Smith: scelta runa + Ghost Blade nel pannello, runa e danno extra sul Colpo, senza forma niente voce | OK | OK | OK | OK |
| 8 Sorcerer Dedication + Advanced Blood Potency + Crossblooded L16: lignaggio diverso sì, stesso no | OK | OK | OK | OK |
| 9 Samsaran Weapon Memory L5: effetto sulle due armi scelte, non su un'altra | OK | OK | OK | OK |
| 10 Iruxi Armaments (Artiglio): effetto a L5, non a L4 | OK | OK | OK | OK |
| 11 Rope Runner: spunte «Scalare» (Atletica) ed «Equilibrio» (Acrobazia), interruttore acceso e spento | OK | OK | OK | OK |
| 12 Spike Launcher: testo dell'arco | OK (con riserva, vedi note) | OK | OK | OK |
| 13 Aristocratic Arms: solo spunta manuale, mai attiva da sola | OK | OK | OK | OK |
| 14 Signature Weapon: solo l'arma scelta, non la Spada Canora | OK | OK | OK | OK |

Tabella «righe fatte / mancanti» (a ogni gruppo): dopo D1 → fatte 1-6, mancanti 7-14; dopo D2 → fatte 1-8, mancanti 9-14; dopo D3 → fatte 1-14, mancanti nessuna.

## KO in dettaglio
Nessuno.

## Cosa è stato osservato per riga (dati letti dal DOM)
- **R1** Pugno e Spada Lunga mostrano il distintivo «Tocco Spettrale» a L2.
- **R2** Un solo rigo: «I Colpi che rispettano la regola ottengono: runa Tocco Spettrale, tratto Magico (Cacciatore di Fantasmi; solo se: Tratto bersaglio: Incorporeal)». Spuntato, pugno e spada mostrano «Magico» (arma senza rune: ottiene il tratto, come nel test); tolta la spunta spariscono.
- **R3** a) riga «tratto Morte (Ombra della Morte; solo se: Il bersaglio è: Condannato)», confermata solo la Spada Lunga prende «Morte», non il Pugnale né il pugno; b) senza divinità nessuna riga; c) divinità col pugno (Irori) + Posizione della Gru attiva: riga presente, confermata «Ala della Gru» prende «Morte».
- **R4** «Bomba di Rottami d'Argento (Inferiore)» mostra «Argento»; la Spada Lunga impugnata accanto no.
- **R6** Inventore L10 con `unstable-state` e `megaton-strike` accesi: nessuna riga «Megaton Strike» (c'è solo «Sovraccarico» dell'Inventore) e nessun «Instabile» sui Colpi.
- **R7** Pannello «Scelte giornaliere»: «Forgiatura Mentale Runica (runa dell'arma mentale)» (select: nessuna/Corrosivo/Fiammante/Gelo/Scossa/Tonante/Vitalizzante) e, in «Opzioni dei talenti», «Lama Spettrale» («Tocco Spettrale per 1 minuto (una volta all'ora)»). Con «Fiammante» la carta «Arma mentale» mostra la runa (casella «Fiammante») e il danno extra 1d6 fuoco. Senza forma dell'arma (`Mind Smith Dedication` senza scelta): niente carta «Arma mentale» e niente voce di runa.
- **R8** Dedizione `undead` + Crossblooded `draconic`: compare «+1 Stato – CA (Blood Magic; solo se: Magia del Sangue attiva (1 round))» (Scaly Hide). Dedizione `draconic` + Crossblooded `draconic`: nessuna voce.
- **R9** L5: Spada Lunga e Martello da Guerra mostrano testo + «Specializzazione critica: Abilitato»; il Fioretto no; a L4 nessuna.
- **R10** Lucertoloide L5: «Artiglio» con effetto brawling (rallentato 1) attivo; a L4 no.
- **R11** Nel pannello situazionale, «Modificatori opzionali per un tiro»: «successo → un grado migliore – Atletica (Corridore di Funi; solo se: Azione: Scalare)» e «… – Acrobazia (… Azione: Mantenere l'Equilibrio)», presenti sia con l'interruttore «Corridore di Funi» spento sia acceso. La finestra dadi dell'abilità non mostra le spunte (stanno solo nel pannello).
- **R12** Con la spunta manuale «Specializzazione critica» (Opzioni arma) sullo Spike Launcher il testo è quello dell'arco («il proiettile lo inchioda: è immobilizzato…»), non quello dell'arma da fuoco. Vedi riserva.
- **R13** Balestra con Chelaxian Scion (casata Thrune) + Aristocratic Arms: nessuna carta ha l'effetto; in Opzioni arma «Specializzazione critica» è una casella manuale non spuntata.
- **R14** Signature Weapon = spada lunga: la Spada Lunga ha l'effetto, la «Spada Canora» (Singing Sword, base spada lunga) no, il Fioretto no.

## Note sulle frasi italiane
- «I Colpi che rispettano la regola ottengono: runa Tocco Spettrale, tratto Magico (…)» si legge bene e le voci sono coerenti con «Tocco Spettrale», «Magico», «Morte».
- Testi inglesi rimasti nella UI italiana (da valutare, non bloccanti): «solo se: Tratto bersaglio: **Incorporeal**» (Ghost Hunter; atteso «Incorporeo») e la fonte «**Blood Magic**» nelle voci del pannello e dei modificatori («+1 Stato – CA (Blood Magic; …)», atteso «Magia del Sangue», come già nella condizione «Magia del Sangue attiva»).
- EN: «Strikes that meet the rule gain: rune Ghost Touch, trait Magical» e «trait Death» corretti.
- «Rope Runner» in IT è «Corridore di Funi», «Equilibrio» nell'etichetta è «Mantenere l'Equilibrio» (corretto rispetto all'azione).

## Altre osservazioni (fuori lista, non indagate)
1. **R12 con riserva**: non ho trovato una fonte *automatica* che dia la specializzazione critica al gruppo «armi da fuoco» e quindi allo Spike Launcher: il Pistolero L5 (Gunslinger Weapon Mastery, regola di privilegio di classe con `item:group:firearm`) non mostra alcun effetto né sul Colpitore né sul Moschetto a Pietra Focaia. Può essere voluto (le regole dei privilegi di classe non sono lette da `hasGrantedCriticalSpecialization`) o una lacuna fuori da questo lotto: da confermare dal coordinatore. Il test di unità copre `getAlternateCritSpecGroup` = `bow`; qui ho verificato il testo dell'arco nella carta con la spunta manuale.
2. **Ghost Blade (R7)**: con Lama Spettrale attiva la carta «Arma mentale» non mostra l'etichetta «Tocco Spettrale» (a differenza di Ghost Dedication, dove il distintivo c'è); la runa è comunque applicata ai dati (`propertyRunes`). Estetico/informativo.
3. Su mobile EN la prima lettura delle carte dopo il cambio di tab a volte è vuota (problema del mio script di attesa, non dell'app).
4. Nessun overflow orizzontale rilevato a 375 nelle schermate provate (controllo `scrollWidth`); nessun errore di console dell'app (solo i warning noti `[proficiency]` dei validatori).

## Non verificato
- Dadi/tiri veri (esito dei dadi): non rilevanti per le righe.
- La conferma manuale di Ghost Hunter e Shadow of Death non è stata provata con un bersaglio reale (solo spunta e distintivi).
- EN su mobile: letto solo il pannello situazionale e le carte dove si sono caricate (R1, R2, R3, R4, R9, R10, R12-R14).

## Screenshot
In `docs/report/img/qa-lotti-d/` (solo di riferimento: nessun KO): `r1`, `r2-on`, `r3a-on`, `r3c-on`, `r4`, `r6`, `r7a-prima/dopo`, `r7a-card`, `r8-*`, `r11-sit-*`, `r12`, `r13`, `r13-opzioni`, `r14` (suffisso `-1440-it` / `-375-it`).

Porta usata: 5184; dev server fermato.

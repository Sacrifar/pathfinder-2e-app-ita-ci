# Revisione #502: tranche 2, lotti l34-l36 dei testi delle creature (claude/tranche2-l34-l36)

HEAD `299912921`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l34-l36.it.json`, 186 + 151 + 137 = 474 voci);
- `effectNamesIt.ts`, con 3 voci;
- `creatureTextGuards.ts` e `.test.ts`, la guardia dei dadi;
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r502/`, nello scratchpad.

- **Campione di fedeltà: 34 voci,** una ogni 14 per lotto, più le voci segnalate dagli script e quelle dei dubbi (l34 #79-83, #110-111; l35 #30, #51, #66, #73, #110, #111).
- **Su tutte le 474 voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - luoghi, con la ricerca delle parole maiuscole uguali in inglese e in italiano;
  - rango, Purificare Afflizione, bleed e Requisiti.
- **Guardia dei dadi:** ho confrontato la regex vecchia e quella nuova su 8.535 voci (`r502/dice.mjs`): tutti i lotti delle creature in app e quelli delle PR #498, #499, #501 e #502.

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi

### B1: l35 #28 (Capsize), «Conoscenza della Navigazione»: la guardia della #500 diventa rossa
- Il testo dice «o contro la CD di **Conoscenza della Navigazione** del pilota».
- Dopo l'unione della #500 la guardia `creatureSkillNamesItScan` (regex `LORE`) lo segnala, perché `l35.it.json` non è nell'elenco chiuso.

**Correzione:** «Conoscenza (Navigazione)». Nei lotti non c'è nessuna «Esibizione» e nessuna «Intimidazione».

### B2: l35 #73 (Swift Blow), bleed reso «persistenti» senza persistent nell'inglese
- Inglese: «deals an extra 2d8 bleed with the Strike».
- Italiano: «2d8 danni persistenti da sanguinamento extra».

**Correzione:** «2d8 danni da sanguinamento extra».

**Voci giuste, non rilievi:**
- l35 #51 (Blade Barrage): «1d6 bleed» e, nella frase dopo, «until they heal the persistent bleed damage». L'inglese stesso chiama persistente quel danno, quindi «persistenti» va bene in tutte e due le frasi.
- l34 #9 e #12 hanno persistent nell'inglese.
- l34 #17 «2d6 danni da sanguinamento» non lo ha, ed è reso senza.

## La guardia dei dadi: giusta
- **Prima e dopo:** prima era `/\b\d+d\d+\b/`, ora è `/(?<!\d)\d+d\d+\b/`. Il look-behind sulla cifra impedisce di tagliare un numero («10d6» resta intero), e il `\b` in coda resta.
- **Confronto sulle 8.535 voci:** il risultato cambia solo in 2 voci, l35 Rain of Knives («deals4d6+13») e Run Them Over! («takes4d8+14»). In tutte e due passa da «dadi diversi» a «ok». Non c'è nessuna voce nuova segnalata.
- **Nessun falso positivo nei testi in app:** un frammento di id con la forma «lettera + NdN» a fine parola non compare. Anche se comparisse, sarebbe sia nell'inglese sia nell'italiano, e la guardia confronta i due elenchi.
- **Il test nuovo** copre il caso «It deals4d6+13».

## Richieste del coordinatore
- **Voidbracken e Lady's Whisper: non sono luoghi.**
  - **Lady's Whisper** è una creatura unica: «Lady's Whisper can choose whether or not it counts as undead…», l34 #79-83. Resta in originale come PNG, giustamente.
  - **Voidbracken** compare solo nel nome della creatura «Voidbracken Chuul», una variante di chuul di Abomination Vaults. Non è citato come luogo né nei testi, né nei dati Foundry, né nei manuali .txt.
  - «Bracken» vuol dire felce: è più probabile il nome della flora aliena delle Cripte che un toponimo.
  - Lasciarlo in originale va bene; la guardia dei luoghi non lo riguarda.
- **Luoghi tradotti:** Cripte dell'Abominio (già in app), Cripta Vuota, Luce del Guanto (come l'oggetto in `equipment.it.json:2198`), Cancello di Nhimbaloth, Faro di Vetro, Monastero di Rai Sho, Piano Materiale.
  - Restano invariati Absalom, Leng e il Maelstrom (piani e forme uguali in italiano, come da glossario).
  - Nessun luogo inglese è rimasto nel testo italiano.
- **Rango:** tutti gli incantesimi dicono «rango» (l34 #26, #32, #71; l35 #84; l36 #30, #63, #66, #80, #81, #106, #108, #110, #125).
  - Restano «livello» i livelli delle creature (l34 #88).
  - Restano «livello» anche i livelli di classe di l35 #33: «custode divino di 4° livello», «al 12°/19° livello». Sono corretti.
- **Purificare Afflizione:** l34 #71.
- **Requisiti:** sempre al plurale, nessun «Requisito».
- **`effectNamesIt.ts`:** le 3 voci coincidono con i nomi delle capacità in app.
  - Blood Magic = Magia del Sangue (`lotto-2.it.json:384`);
  - Bloodline Magic = Magia della Stirpe (`lotto-1.it.json:399`);
  - Blade Barrage = Sbarramento di Lame (`lotto-2.it.json:341`).
- **Nessun conflitto con le PR aperte:**
  - l22-l24 ha «Effetto: Magia della Stirpe di Darivan» per «Darivan's Bloodline Magic», un altro nome che continua a passare;
  - l28-l30 ha «Magia della Stirpe (Stirvyn Banyan)», coerente con la voce nuova.
- **Gli altri «Effetto:»:** 4 coincidono con il nome della capacità, e Ferita Infernale, Colpo Debilitante e Prosciugare la Vita il parser li conosce già.

## Nomi proposti e dubbi: cosa non va
Tutte le 83 proposte vanno bene.

Sui 5 dubbi:
1. **l35 #66, Lifesense:** in coda va bene «Senso Vitale», che è la regola del glossario (`GLOSSARIO-IT.md:251`, `it.ts` `senses.lifesense`, `translations.ts:2393`).
   - È l'intestazione a essere fuori regola: i nomi «Lifesense 60ft / 60 Feet / 40 Feet / 1,000 feet» = «Percezione della Vita …» nei `names` di `lotto-1/2`.
   - **Seguito fuori lotto:** «Senso Vitale N m» in quei 4 nomi.
2. **l35 #103, Shield Block:** il testo è giusto. L'intestazione si allinea con la #495.
3. **l35 #110, Damage Avoidance:** «Evitamento Danni» va bene, perché qui è la capacità del famiglio e il nome viene da `familiarAbilitiesIt.ts`. «Evitare i Danni» resta il nome della capacità di creatura (`creatures-summon-texts/lotto-1:68`). Le due coesistono; volendo, si possono uniformare fuori lotto.
4. **CD per piedi percorsi:** «5 per ogni 1,5 m» o «per ogni 3 m» va bene se segue l'inglese voce per voce (5 o 10 piedi).
5. **Gauntlight:** «Luce del Guanto» va bene, perché coincide con l'oggetto. Seguito fuori lotto: il background di Otari.

**Nota, non un rilievo:** «Abbot Tsujon» (l36 #37) tiene in inglese il titolo. «L'abate Tsujon» sarebbe più naturale, ma il report lo dichiara come PNG in originale e la decisione è approvata.

## Campione: fedeltà
Le 34 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (9, 12, 18 e 30 m; «colonne alte 30 m», «esplosioni di 1,5 m»).

Sono corretti anche:
- tiri salvezza «su …»;
- condizioni maiuscole e accordate: Invisibile, Abbagliata, Accecata, Prone, In Fuga, Spaventato, Afferrate;
- tratti: Sfoggio, Posizione, Movimento, Teletrasporto;
- «Prerequisiti», «terreno difficile maggiore», «Alzare uno Scudo», «Inghiottire Intero», «Rottura 36».

## Ricontrollo (038cdb19a): 0 alte, 0 medie, 0 basse
- **B1:** l35 #28 dice «Conoscenza (Navigazione)». Con le regex della guardia della #500, i tre lotti danno 0 Esibizione, 0 Intimidazione e 0 «Conoscenza della X».
- **B2:** l35 #73 dice «2d8 danni da sanguinamento extra».
- **l35 #51:** prima «1d6 danni da sanguinamento», poi «finché non guarisce dai danni persistenti da sanguinamento». Segue l'inglese frase per frase, quindi va bene.
- **Glossario:** la riga «Tranche 2 l34-l36» contiene:
  - i nomi approvati;
  - i luoghi tradotti;
  - «Lady's Whisper e chuul di Voidbracken in originale»;
  - i nomi Remaster.
- **Il resto:** il JSON è valido, e nient'altro cambia rispetto a `299912921`.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (380 s).
- La guardia della #500 l'ho riprodotta con le sue regex, non con vitest sullo stato unito.
- Nessuna prova nel browser.
- Le circa 440 voci fuori dal campione le ho controllate solo con i pattern e gli script.

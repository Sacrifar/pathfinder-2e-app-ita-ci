# Revisione PR #619: accordi con «fata/fate» e «fatato» sostantivo

PR #619, branch `claude/fix-accordo-fata`, head 05a898e67, base `origin/lavoro/migliorie-6` (8479a9954).
Commit esaminati: 4b0d0283d (accordi), 6f3d5e136 («fatato» sostantivo/tratto), 962242ed5 (copia del lurker in light), più i commit di documentazione.

## Esito
0 alte, 0 medie, 0 basse.

## Cosa ho controllato

### Lingua «Fatato» e nomi approvati
- Nel diff nessuna riga tolta contiene «Fatato» con la maiuscola: la lingua (il Fatato, Eidolon Fatato) non è toccata.
- Nessuna chiave dei JSON cambia: cambiano solo valori italiani (contate le chiavi delle righe tolte e aggiunte, tutte in coppia).
- Evoca Fata, Fata dei Denti, Fata dei Teschi e Conoscenza (Fate) sono invariati.

### 6f3d5e136: solo usi sostantivali o del tratto
Ho riletto con `--word-diff` tutte le 21 sostituzioni. Ognuna è un sostantivo («un fatato», «il fatato», «dai fatati», «tutti i fatati», «altri fatati») oppure il nome del tratto («il tratto fatato», «i tratti fatato», «in aggiunta a fatato»). Nessun aggettivo vero è stato cambiato.
- «del misterioso fatato» → «della misteriosa fata»: l'inglese è *the mysterious fey's power*, quindi è corretto.
- «il signore fatato» resta invariato, giustamente: lì è aggettivo.
- Il tratto scritto in minuscolo («il tratto fata») segue la convenzione di `feats.it.json`, dove i tratti nel testo sono in minuscolo («il tratto sacro», «il tratto uditivo»).
- Residui: a head non resta nessun «un/il/del/al/lo/ogni fatato» o «gli/questi/altri fatati» nei testi italiani di `src/data/i18n` e `src/i18n`.

### 4b0d0283d + 962242ed5: accordi
Tutti gli accordi sono corretti, comprese le copie dello stesso paragrafo in più creature (spiriti domestici ×3, brughadatch ×3, baobhan sith/nereidi in `n3a-02` e `n5a-01`).
- «Se offeso, però, lo spirito domestico»: il soggetto è maschile singolare, quindi giusto.
- «appaiono come fatine» traduce *appear as fairies*, che non è *fey*. È coerente con `n4c-02`, dove *"fey" or "fairy"* diventa «fata» o «fatina» (prima c'era «fata» due volte).
- «contro le creature non fatate» e «tutte le creature non fatate» rendono bene *non-fey*.
- La ricerca dei residui («fate» seguita da un aggettivo maschile plurale, «uno/questo/un/il fata») non trova altro. «Pur essendo imparentati con fate più gentili» e «nuckelavee … visti» si accordano con un soggetto maschile e sono giusti.

### Nuovi pattern di `glossario-vietati.json`
La scansione copre solo `it.ts` e `src/data/i18n/**.it.json`, quindi le parole inglesi come *Fate* (destino) non entrano.
- `fata-accordo`: non scatta sul verbo nei casi comuni («quando lo fate», «fate di tutto», «Fate Largo»), come prova il test.
- Falsi positivi teorici (rari, nessuno oggi a head):
  - l'interiezione «Dai fate presto» senza virgola;
  - «Voi tutti fate…».
  - Nessuno dei due merita una regola più stretta.
- `fata-sostantivo`: lascia fuori «tratti fatati» (fattezze), come dovuto. «dei fatati» potrebbe in teoria colpire un aggettivo anteposto («dei fatati boschi»), ma in italiano è raro e oggi non c'è.
- I test portano campioni vietati e ammessi per entrambe le regole, e la whitelist è invariata.

## Da ricontrollare nel browser
Lingua IT, 1440 e 375:
- descrizioni di Domovoi (spiriti domestici), Kelpie, Korred, Grimstalker, Lurker in Light («fatine»), Nereide, Brughadatch;
- talento «Pact of the Fey Paths» (`bSalPlHitGbYvsZM`): «la fata ruba», «la fata revoca».

## Non verificato
Non ho lanciato test né prove nel browser: ho fatto solo letture del diff e grep sul contenuto della head estratta nello scratchpad. Le frasi che parlano delle fate senza nominarle sono controllate solo nei paragrafi toccati e con i grep dei residui descritti sopra.

## Seguiti già segnalati dal delegato (fuori ambito, li condivido)
- `n5b-01`: «un simile congrega» → «una simile congrega».
- `feats.it.json` `dIIqejy4JAVuF0I8`: «a un potente magia fatata» → «a una potente magia fatata».
- `n3a-02`/`n5a-01`: «dei sanguinari baobhan sith» contro «una baobhan sith».

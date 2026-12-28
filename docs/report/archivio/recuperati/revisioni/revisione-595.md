# Revisione PR #595 (claude/fix-primordiale, 854e65c7c)

Base `bc9146fa0`. Sola lettura: niente test, niente browser.

## RIEPILOGO
**0 alte, 1 media, 0 basse.** La media nasce dall'unione con la #594 (Anziani). Correggo anche la mia revisione della #594: i Bastoni Fatati sono tre, non due.

## Media

### M1 — Il terzo Bastone Fatato: «un Eldest» dopo l'unione con la #594
`equipment-combat.it.json` ha **tre** varianti del Bastone Fatato, tutte con «il simbolo di un …»:

| riga | chiave | base `bc9146fa0` | #594 (4f74e7bf4) | #595 (854e65c7c) |
|---|---|---|---|---|
| 593 | `edAiZ7A9ojZpP7Xe` | un Primevo | un Primevo (non toccata) | **un Eldest** |
| 810 | `MoxAqfNzUvEmIy5e` | un Eldest | un Anziano | un Eldest (non toccata) |
| 935 | `XxaNwktHoAXVk694` | un Eldest | un Anziano | un Eldest (non toccata) |

- La #594 ha lasciato la riga 593 a «un Primevo», perché la vecchia eccezione della guardia (`simbolo di un Primevo`) la copriva. Nella mia revisione #594 ho scritto «due voci»: era sbagliato, sono tre.
- La #595 porta la 593 a «un Eldest», seguendo il glossario di prima della decisione di oggi.
- Unendo le due PR non c'è conflitto su questa riga, perché ognuna ne tocca altre. Il risultato però è «un Eldest» alla 593: la guardia nuova della #594 (`eldest-anziani`, `\bEldest\b`) va in rosso, e il testo resta in inglese.
- Fix: alla riga 593 scrivere «il simbolo di un **Anziano**». Va fatto nella PR che si unisce per seconda, oppure in tutte e due per sicurezza.

## Forma finale attesa, con tutte e due le PR

**`src/data/i18n/equipment-combat.it.json`**: le tre varianti dicono «il simbolo di un Anziano».
- 593 (`edAiZ7A9ojZpP7Xe`): «Alcuni bastoni fatati hanno il simbolo di un Anziano intarsiato in argento sulla superficie.»
- 810 (`MoxAqfNzUvEmIy5e`) e 935 (`XxaNwktHoAXVk694`): «il simbolo di un Anziano», come nella #594.

**`src/utils/seguiti3ItalianResidue.test.ts`, righe 43-44**: le due PR cambiano la stessa riga, quindi qui il conflitto è sicuro.
```ts
        // Non legati alla tradizione: "Primeval" (Vischio/Ululato Primevo).
        const allowed = /Primeval|[Vv]ischio [Pp]rimevo|Ululato Primevo/g;
```
- Dalla #595 si tiene il `const allowed` senza `simbolo di un Primevo`: dopo l'unione non resta nessun «un Primevo» da ammettere.
- Il commento non dice né «L'Eldest resta "Eldest"» (#595, superato dalla decisione di oggi) né «il simbolo di un Anziano (un tempo «un Primevo»)» (#594, non serve più, perché l'eccezione è tolta).
- Il test nuovo della #595 (righe 49-68) resta com'è.

## 1. Casi cambiati
Per ciascuno ho guardato l'inglese corrispondente: tutti traducono «primal».

| dove | inglese | prima → dopo |
|---|---|---|
| bestiary-texts lotto-1 | Primal Destruction / Hunt / Sink / Weapon | Distruzione / Caccia / Abisso / Arma **Primordiale** |
| bestiary-texts lotto-2 | Primal Fear / Purpose / Staff | Paura / Scopo / Bastone **Primordiale** |
| `n2b-02` praskith | «fey and primal spellcasters» | incantatori fatati e **primordiali** |
| `n6c-03` (3 sciami di vespe) | «druids and other primal enchanters» | ammaliatori **primordiali** |
| `n6c-03` tigre mannara | «an ancient primal curse» | un'antica maledizione **primordiale** |

- Accordo: «primordiale» non cambia fra maschile e femminile, quindi va bene con Distruzione, Caccia, Arma, Paura (femminili) e con Abisso, Scopo, Bastone (maschili). Al plurale «primordiali».
- Maiuscola: nei nomi delle capacità sì, nella prosa no. Coerente con «Ruggito Primordiale» (`actions.it.json:323`) e «Focalizzazione Primordiale» (glossario).

## 2. Casi lasciati: traducono davvero «primeval»
- `n2c-02:34`, `n2c-03:10, 16, 30, 32`: «draghi primevi» = «primeval dragons who soar between the stars».
- `n5a-01:78`: «rettili primevi» = «long-necked, primeval reptiles».
- `equipment.it.json:3805-3806, 4925`: Vischio Primevo (e Superiore) = Primeval Mistletoe, Stendardo dell'Ululato Primevo = Standard of the Primeval Howl. Anche «vischio primevo superiore» nella descrizione (`:6555`).
- Fuori da questi, in `src` (esclusi `src/data/pf2e` e i file generati) non resta nessun «primev*» nei testi italiani. Le altre occorrenze sono nei campi `en`.

## 3. Chiavi inglesi
Invariate.
- Nei lotti cambiano i valori, non le chiavi «Primal …».
- Nelle descrizioni cambia solo `"it"`: `id`, `name` ed `en` sono identici.
- In `equipment-combat` cambia il valore della chiave `edAiZ7A9ojZpP7Xe`.

## 4. Guardia nuova (`seguiti3ItalianResidue.test.ts:49-68`)
- Percorre tutti i JSON `src/data/i18n/creature*` (più di 100 file). Per le voci `{en, it}` confronta il numero di «primev» nell'italiano con il numero di «primeval» nell'inglese. Per le mappe chiave → valore (lotti dei nomi, `creatures-summon.json`) l'inglese è la chiave.
- **Falsi positivi oggi: nessuno.** Nei file delle creature «primev*» in italiano c'è solo dove l'inglese dice «primeval». Nessun elenco di stringhe senza inglese (per esempio gli `original` dei lotti dei nomi) contiene «primev».
- Limite teorico: in un elenco di stringhe senza inglese il confronto usa come «inglese» l'indice («0», «1»…). Un nome lasciato in originale con «Primeval» in un elenco `original` andrebbe in rosso. Oggi non ne esistono; se capitasse, basta saltare gli elenchi `original`.
- Il test vecchio (righe 37-47) continua a coprire i file `.ts` e `it.ts` elencati. Con l'eccezione `simbolo di un Primevo` tolta, nessun testo resta ammesso per eccezione.

## Da ricontrollare nel browser
1. GM → Bestiario: una creatura con Primal Weapon («Arma Primordiale») e una con Primal Fear o Purpose.
2. Descrizioni: Praskith, Sciame di Vespe, Tigre Mannara («maledizione primordiale»).
3. Dopo l'unione con la #594: Sfoglia → oggetti → le tre varianti del Bastone Fatato, tutte con «il simbolo di un Anziano».

## Non verificato
Test e guardie non rilanciati da me. Il delegato riporta test:guardie verde sulla propria base, ma non con la #594 unita: lì la guardia `eldest-anziani` andrebbe in rosso per M1.

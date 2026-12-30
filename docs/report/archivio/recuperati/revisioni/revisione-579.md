# Revisione PR #579 — condizioni maiuscole in feats.it.json

Punta b02da482e, base lavoro/migliorie-6 6075f6aa5 (merge-base). Un commit. Merge pulito (`git merge-tree --write-tree` → 2bc16dddade7…).
File: `src/data/i18n/feats.it.json` (402 descrizioni), `src/data/i18n/condizioniMaiuscole.feats.test.ts`, `docs/report/condizioni-maiuscole-feats.md`.

## Esito per punto del brief

1. **Diff solo maiuscole**: verificato con script su tutte le stringhe base/punta: stessa lunghezza, `toLowerCase` uguale, 0 violazioni; nessuna chiave aggiunta o tolta, sezioni dei nomi intatte; 765 parole cambiate.
2. **Falsi positivi / negativi**: ogni parola resa maiuscola ha la keyword della condizione nell'inglese del talento (controllo automatico su tutte), salvo i 3 «Stordito» già sbagliati prima (l'inglese dice Stupefied; segnalati dal delegato). Campioni a mano su Nascosto (~43), Controllato (19), Invisibile (14), Sovraccarico (6), Ferito, Morente, Privo di Sensi, Prosciugato, Non Individuato: corretti tranne B1. Falsi negativi: B2, B3 e gli atteggiamenti (M1).
3. **Forme femminili e plurali**: Priva di Sensi, Prosciugate, Non Individuata/e, Invisibili, Trattenuta: coerenti con `translations.ts` (sezione condizioni, :4392).
4. **Test**: regex delle minuscole con forme di più parole, lista chiusa EXCEPTIONS con conteggi (`id*n`), `inflicts:` tolto: struttura buona. Non copre atteggiamenti, Rotto, Osservato, Inosservato, Danni Persistenti (dichiarato dal delegato in «Non coperto»).

## Rilievi

### Alte
Nessuna.

### Medie
- **M1 — atteggiamenti lasciati minuscoli dove sono la condizione** (brief: «maiuscoli solo quando sono la condizione, "diventa Amichevole"»). In `src/data/i18n/feats.it.json` (punta):
  - :5961 `5s8FqK4YZTVOvP0v`, :8696 `mnHUemd21MtmV9FV`, :9121 `uFxUj8OgX04w5MXp` — «diventa ostile» → «diventa Ostile»;
  - :9751 `PwgiNjYvCM68ZyqS` — «non è ostile» / «Se è ostile» (×2) → Ostile;
  - :6766 `vwBD55BRDOatp4ZV` — «ti è amichevole» → Amichevole; :5330 `pLjvgeqwHrYdg411` — «è amichevole o utile» → Amichevole;
  - :9428 `dbbX170jFFMi8sac` — «atteggiamento iniziale … è indifferente», :10544 `gyaveZEySC9jqyj4` — «anche se è indifferente» → Indifferente.
  - Restano minuscoli i sensi descrittivi («più amichevoli del normale», «è disponibile per l'uso»).
  - Fix: maiuscole su queste 9 occorrenze; nel test una regex anche per gli atteggiamenti dopo «diventa/è/sei/ti è», con la sua lista chiusa.

### Basse
- **B1 — falso positivo** `feats.it.json:9800` `lmAuoHPxzQdaSUmN` (Cartwheel Dodge): «Non sei @UUID[Encumbered] o Sovraccarico». L'inglese è «or overburdened», che non è una condizione; in più collide con Encumbered = Sovraccarico (doppione). Fix: riformulare, es. «o oltre il limite di Ingombro» (o almeno minuscolo).
- **B2 — falso negativo** `feats.it.json:5655` `vcfeHDoaWEZtEcfz` (Distracting Shadows): «rimanere nascosto» = «remain hidden» nel contesto di Nascondersi/Muoversi Furtivamente → «Nascosto». Togliere l'id da EXCEPTIONS `condizioniMaiuscole.feats.test.ts:60`.
- **B3 — falso negativo** `feats.it.json:4295` `5npovgLMUlvtot2J` (Wrestler Dedication): «quando non sei sovraccarico» = «unencumbered» → «Sovraccarico». Togliere l'id da EXCEPTIONS `condizioniMaiuscole.feats.test.ts:70`.

### Note (non rilievi)
- Dubbi accettabili minuscoli: 3QLWe5oS9jGJ0Oq4 «creature nascoste che cercano di Evitare Attenzioni», PlhPpdwIV0rIAJ8K «cadere privo di sensi» (en «knocked out»), hPfqQpiq6W8RPCxz e e9H7w0X6yFEhn3h4 «impreparati/o» (modo di dire).
- Minuscoli corretti: «sovraccarico» del Kineticist (overflow), «condannato» nel senso di sentenza, prosciugato/nascosto per oggetti, «ferita/ferite».
- Preesistente: 3 «Stordito» per Stupefied (MMaUL7r99DY7nvds, MSyU208twPGKU16W, 56BMXlQlZtg39SMV) → «Stupefatto», da correggere in un lotto di traduzione.

## RIEPILOGO
0 alte, 1 media, 3 basse. Diff solo maiuscole verificato (0 violazioni, 765 parole), merge pulito. M1 atteggiamenti-condizione rimasti minuscoli (9 occorrenze, test senza copertura); B1 «o Sovraccarico» per overburdened; B2 «nascosto» e B3 «sovraccarico» da maiuscolare togliendoli dalle EXCEPTIONS.

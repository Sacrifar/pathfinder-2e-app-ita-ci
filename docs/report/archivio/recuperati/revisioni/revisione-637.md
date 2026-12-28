# Revisione PR #637: nomi italiani con «Spell» e altre parole inglesi (QA n270)

Branch `origin/claude/fix-nomi-spell-innati` (head `09bca17cb`), base `origin/lavoro/migliorie-6`. Ho solo letto il codice: nessun test.

**Esito: 0 alte, 0 medie, 0 basse.**

## I nomi nuovi esistevano già

Ho cercato ciascuno dei 32 nomi messi dalla PR sulla **base**, cioè prima della PR, nelle fonti di riferimento:
- `translations.ts`;
- `feats.it.json` e gli altri file `src/data/i18n/*.json`;
- `classFeatureNamesIt.ts`, `traitLabel.ts` e `spellText.ts`;
- `GLOSSARIO-IT.md`.

Risultato: tutti tranne uno erano già presenti con la stessa grafia. Per esempio:

| Nome nuovo | Dove c'era già |
|---|---|
| Magia dell'Efreeti | `translations.ts:2419` |
| Esperienza di Guerra | `classFeatureNamesIt.ts:757` |
| Semplicità Complessa | `classFeatureNamesIt.ts:794` |
| Colpo Letale | `classFeatureNamesIt.ts:818` |
| Scuola degli Incantesimi | `spellText.ts:220` |
| Accurata, Letale, Occultabile | `traitLabel.ts:65-66` (tratti) |
| Magia del Primo Mondo | coerente con «Primo Mondo» (decisione dell'utente su Eldest = Anziani) |

L'unica forma che non c'era è «**Riserva Ki**» (`monk.kiPool`, prima «Pool Ki»). Non è un termine nuovo da approvare: unisce «Riserva» per Pool, decisa dall'utente per «Riserva di Focalizzazione» (GLOSSARIO riga 53, come «Riserva di Esoterica» alla riga 100), con «Ki», già usato nella stessa finestra («Punti Ki», «incantesimi ki» approvato al lotto T2).

## Nessun nome approvato cambia

Ho cercato i nomi tolti sulla base, in GLOSSARIO, `translations.ts`, `feats.it.json` e `classFeatureNamesIt.ts`:
- Conoscenza Sicura;
- Magia del Mondo Fatato;
- Magia del Risveglio;
- Magia Nata nella Natura;
- Strega Marina Apprendista;
- Perizia nelle Spell Nagaji;
- Felino Liminale;
- Unghie Eldritch;
- Armamenti Selvaggi.

Nessuno compare in quelle fonti: erano rese scritte a mano in un solo registro e diverse da quelle ufficiali del progetto. Nessuno dei nomi approvati in memoria e nel GLOSSARIO è toccato.

## Le nuove guardie

- **Registro degli incantesimi innati** (`nomiModaliParita.test.ts`). Ogni `nameIt` del registro deve coincidere con il nome del talento o dell'eredità in `translations.ts` / `feats.it.json`.
  - Il test esige più di 25 confronti, quindi non può passare senza confrontare niente.
  - Impedisce che il registro torni a divergere: è il controllo che serviva.
- **Regola `spell-strike-feat-inglese`** (`glossario-vietati.json`). Il test ha cinque casi vietati e i casi ammessi:
  - il composto «Spellstrike»;
  - l'etichetta `#Spell Attack Roll`;
  - il nome inglese passato a `localizeSourceName`;
  - il pezzo di chiave `Feat`.

## Osservazioni (non rilievi)

- **Un caso che la regola non vede.** L'esclusione `(?![\"']\s*,)` salta una parola seguita da virgoletta e virgola, per ignorare i nomi inglesi passati come argomento. Così però sfugge anche un testo italiano che *finisce* con «Spell» / «Strike» dentro un elenco (per esempio `nameIt: 'Primo Strike',`). La regola resta utile, e il nuovo test del registro copre il caso dei nomi, quindi non lo considero un rilievo. Se in futuro serve, si può restringere l'esclusione agli argomenti di funzione.
- **Una voce probabilmente inutile.** `glossario-whitelist.json:42` ammette ancora «Warfare Expertise», che in `it.ts` non c'è più. Una voce in più non indebolisce nulla, ma si può togliere.
- **Fuori ambito (preesistente).** Nel Remaster il Ki del Monaco è diventato Qi, mentre l'app dice ancora «Ki» ovunque. Qui non va toccato: se ne occupa il glossario.
- **Nomi rimasti in inglese.** I nomi degli avatar dell'Animista («Cosmic Notary», «Medusa of Merciless Mysteries») sono termini nuovi da far approvare all'utente, come scrive il delegato.

## Da ricontrollare nel browser

Le 2 righe del report del delegato (Inventore, modale in italiano; Kitsune, linguetta Incantesimi). In più, tutte in IT a 1440:

1. **Monaco, finestra della classe:** l'etichetta della riserva è «Riserva Ki».
2. **Monaco con Perfected Form, pannello situazionale:** «Forma Perfetta (primo Colpo del turno)».
3. **Comandante, iniziativa:** «Esperienza di Guerra: posso osservare almeno un avversario».

## Comandi

Solo lettura: `gh pr view`, `git diff`, `git show`, `git grep`. Ho cercato i 32 nomi nuovi e i 9 vecchi sulla base.

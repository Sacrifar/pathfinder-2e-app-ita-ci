# Classificazione delle creature uniche (alleato / neutrale / nemico)

Riepilogo, conteggi e casi incerti: [../png-unici.md](../png-unici.md). Elenco usato dall'app: [src/data/creatureNpcDefaults.ts](../../../src/data/creatureNpcDefaults.ts) (alleati e neutrali).

## Formato dei file `.tsv`

Nessuna intestazione, colonne separate da un carattere TAB, una riga per creatura:

1. slug (id dell'indice creature)
2. nome
3. fonte (titolo della pubblicazione)
4. classe: `alleato` | `neutrale` | `nemico`
5. motivo breve (parole nostre, mai testo copiato)
6. prova: `descrizione` | `deduzione` | `manuale <titolo>` | `web <URL>`
7. certezza: `alta` | `media` | `bassa`

## Come leggerli

- `bNN-pK.tsv`: primo giro, 12 blocchi (NN) divisi in parti (K), 1.296 righe in tutto, ognuna una volta sola.
- `seconda-passata/rNN.tsv`: seconda passata sui 251 casi «possibile alleato/neutrale» del primo giro. **La riga di `seconda-passata/` sostituisce quella del primo giro con lo stesso slug.**
- Le righe di alleati e neutrali a certezza `bassa` non partono come PNG (nel dubbio, nemico); oggi sono state tutte riportate a `nemico` nei file.
- Un alleato o neutrale ha sempre come prova `descrizione`, `manuale …` o `web <URL>` di una pagina letta durante la classificazione, mai `deduzione`.

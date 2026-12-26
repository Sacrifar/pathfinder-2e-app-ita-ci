# Fix residui selettore talenti

## 1. Avviso risultati nell'altra scheda — chiuso
`FeatBrowser.tsx`: con una ricerca attiva e risultati in altre schede compare sopra la lista un avviso con un link cliccabile per scheda (es. "Dedicazioni (3)") che apre quella scheda; vale anche se la scheda corrente ha risultati. Stringa `feats.kind.otherTabsHint` in en/it; stile in `desktop.css`. Il vecchio testo non cliccabile nella lista vuota è sostituito.

## 2. "negromante" — chiuso (con residui dichiarati)
`feats.it.json`: Advanced Death Dealing (IDXCr8LjtIKs2ETJ) e xX9qEsxYh01N3rdX ora "Necromante". Restano "negromante/negromantico" come nomi comuni (creature, aggettivo) in altre descrizioni, e in `translations.ts` r.100 ("è un negromante", descrizione classe), non toccato perché il file è modificato da un'altra sessione. Nota: `it.ts` usa "Negromante" per titolo/etichette del modale mentre nameIt è "Necromante": due grafie della classe, decisione al coordinatore.

## 3. Animist's Power — 13 è corretto
Testo: un talento da animista, livello animista = metà livello, esclusi wandering. Misurato: slot di livello 8-14 → 13 opzioni (5 di 1°, 5 di 2°, 3 di 4°; Conceal Spell ed Enhanced Familiar contano, hanno il tratto animist). 12 compare solo se uno è già posseduto. Test aggiunto in `advancedMulticlassFeats.test.ts`.

## Verifiche
Test del file 14/14 verdi; eslint pulito. `tsc -b`: 2 errori NON miei, chiave duplicata `senses.motion-sense` in en.ts:917 / it.ts:918 (altra sessione).

## Da ricontrollare nel browser
- Scheda, slot talento di classe di un PG con archetipi: digitare "Avanzat" → compare l'avviso con link; clic apre l'altra scheda con i risultati.

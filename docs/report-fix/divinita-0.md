# Divinità, parte 0: struttura, glossario, prime 80

## Stato
- Tutti i punti FATTI. Blocco 000-079: 80/80 divinità complete (tutti i campi presenti nell'originale). Test 4/4 verdi, `tsc -b` 0, lint 0 errori, `check:delegato -- --shared` VERDE (solo AVV su file altrui).
- Note di traduzione: `deity-ceyannan` edicts ha nell'originale una parola spuria ("searches Attend…"), omessa. `atheists-and-free-agents`: editti/anatemi "none" = "nessuno". Colori/animali al minuscolo. Non toccato `members` (3 pantheon nel blocco).
- Non verificato nel browser (vedi sotto).

## Formato definitivo e istruzioni per i traduttori (10 righe)
1. Leggi `docs/DELEGA.md`, `docs/LEZIONI-AGENTI.md` e la sezione "Divinità" di `docs/GLOSSARIO-IT.md` (forma: infinito, minuscole, nomi propri invariati).
2. Il tuo blocco è `src/data/i18n/deities/<fascia>.it.json` (fasce per indice in `DEITY_DATA`: 000-079, 080-159, 160-239, 240-319, 320-399, 400-fine; l'ultimo file contiene anche gli indici 480-482: le divinità sono 483, non 481).
3. Elenca le tue divinità con uno script Node nello scratchpad che legge `src/data/deitiesData.ts` (eval dell'array dopo `DEITY_DATA: DeityData[] = `) e prende `slice(from, to+1)`.
4. Formato: `{ "deity-abadar": { "title": "…", "areasOfConcern": "…", "edicts": "…", "anathema": "…", "symbol": "…", "sacredAnimal": "…", "sacredColors": "…" } }`. Solo i campi presenti nell'originale; nessun campo vuoto. Non tradurre `name`, `group` (tabella a parte già fatta), `members`.
5. Scrivi il file con uno script Node che parte da un tuo oggetto di traduzioni e salva con `JSON.stringify(obj, null, 2)`; valida con `JSON.parse`. Mai editare a mano righe lunghe.
6. Non toccare gli altri file della cartella né `deitiesData.ts`.
7. Verifica: `npx vitest run src/data/deityTranslations.test.ts` (rosso solo per id orfano, file sbagliato, campo sconosciuto o vuoto). Il test stampa la copertura per fascia (campi completi / totale).
8. Il test controlla anche che il campo esista nell'originale; omettere un campo presente nell'originale lascia l'inglese (voluto per i parziali).
9. Termine nuovo non nel glossario: scegli e aggiungi una riga alla sezione "Divinità" (rileggi prima la zona: più sessioni scrivono).
10. Chiusura: `npm run check:delegato -- --shared --allow "src/data/i18n/deities/<tuo file>,docs/GLOSSARIO-IT.md"`.

## Meccanismo (punto 1)
- `src/data/deityTranslations.ts`: importa i 6 JSON, `DEITY_BLOCKS` (fasce), `getDeityText(deity, field, language)` (ripiego sull'inglese), `DEITY_GROUP_IT` + `getDeityGroupLabel` (tabella gruppi, tutti 35 tradotti).
- `DeityBrowser.tsx`: titolo, aree di interesse, editti, anatemi, gruppo (lista filtro e riga fonte) localizzati; aggiunte righe Simbolo / Animale sacro / Colori sacri (nuove chiavi `deity.symbol|sacredAnimal|sacredColors` in en.ts/it.ts; prima queste tre non erano mostrate). La ricerca cerca anche nel testo italiano delle aree.
- `ContentBrowser.tsx` (vista divinità): editti e anatemi localizzati; la vista mostra solo domini, arma, font, editti e anatemi (non titolo/aree/simbolo, che non c'erano).
- `deityDescriptions.json`: 426 descrizioni lunghe in INGLESE, senza traduzione. NON tradotte (come da brief).
- Test: `src/data/deityTranslations.test.ts`.

## Da ricontrollare nel browser
- Lingua IT, scheda → selezione divinità (DeityBrowser) → Abadar (dopo il punto 3): titolo, aree, editti, anatemi, simbolo, animale, colori in italiano; il menu Gruppo in italiano. 1440 e 375 px.
- Una divinità non tradotta (es. dall'indice 100 in poi): mostra l'inglese per tutti i campi, nessun errore in console.
- Browse → Divinità (ContentBrowser), IT: editti/anatemi tradotti per Abadar.
- Righe nuove Simbolo/Animale sacro/Colori sacri: controllare il layout su mobile (testi lunghi).

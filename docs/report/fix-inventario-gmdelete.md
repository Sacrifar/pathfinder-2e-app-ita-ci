# Inventario di `testoIt`: GMDeleteConfirm

## Esito

`testoIt.audit` torna verde. `GMDeleteConfirm.tsx` (la conferma di «Elimina» nelle librerie del GM, da `4b404c5f6`) mancava dall'inventario dell'audit: ora è montato.

## File e comportamento

- `src/audit/testoItComponenti.ts`: due scenari del componente, «incontri» e «oggetti», ciascuno con l'etichetta che passa il chiamante (`gm.enclib.delete` e `actions.delete`, dal dizionario italiano). L'audit controlla il testo della domanda, i due pulsanti e l'`aria-label`. Il nome cancellato è testo del GM ed è escluso dal controllo, come negli altri scenari.

Il codice dell'app non cambia.

## Comandi eseguiti (con risultato)

- `testoIt.audit` (config degli audit, `maxForks=2`, modo normale): 10 verdi, 3 saltati, 140 s. In `audit-out/testoIt.json` il componente risulta montato dai due scenari.
- `check:delegato --base origin/lavoro/migliorie-6`: verde.
- `test:guardie`: non lanciato, il brief chiede solo `testoIt` e `check:delegato`; cambia un file di scenari dell'audit che le guardie non eseguono.

## Checklist

1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: sì, nessun caso nuovo nell'audit.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a., l'app non cambia.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, scenari letti da `audit-out/testoIt.json`.
11. Regola dal manuale: n.a.
12. Advisor: n.a., aggiunta di due scenari dettata dal brief.
13. Estensione ad altri oggetti: n.a., l'inventario segnalava solo questo componente.
14. Test di tutta l'area: in parte, anche `testoItEn.audit` legge `testoItComponenti.ts` e non è stato lanciato (sotto).
15. Tutte le strade dello stesso dato: sì, i due chiamanti del componente.
16. Collisioni e doppioni: sì, i due scenari hanno varianti diverse.

## Test visti rossi prima del fix

- `testoIt.audit.test.ts` › «inventario: ogni componente è montato (anche dal solo campione) oppure è in NON_MONTATI con il motivo»: rosso su `896a880c2`, il ramo poi unito in `70ef80788`, con `GMDeleteConfirm.tsx` come unico componente mancante.

## Da ricontrollare nel browser

Niente.

## Non verificato

- `testoItEn.audit`: monta gli stessi scenari e non è stato lanciato (richiesta: solo `testoIt`). Non ha un controllo d'inventario e cerca valori grezzi e slug, che i due scenari non contengono.
- Giro completo dell'audit (`AUDIT_FULL=1`) e le altre suite.

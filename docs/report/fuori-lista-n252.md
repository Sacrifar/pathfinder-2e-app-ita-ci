# Fuori lista QA n252 e seguiti della #571

## Esito
Fatto per i 3 punti e per i 4 rilievi bassi della revisione della #575. Branch `claude/fuori-lista-n252` (da `origin/lavoro/migliorie-6`, c8fb12827).

Revisione #575:
- B1: maiuscole e corsivo per Suggestione Subconscia, Muro di Pietra, Desiderio (due volte) e, dal ricontrollo sull'inglese, Offuscamento: 13 corrette, 205 nomi comuni.
- B2: tolte le 15 etichette irraggiungibili (`parseGrantedItems` salta i `GrantItem` con filtro `item:tag:`), le loro chiavi i18n e l'eccezione di `grantedFlag.ikon`.
- B3: la targhetta del tipo (`grantedTypeKey`) sparisce se uguale al nome; per i flag dinamici viene da `choices.itemType`, senza il quale non compare.
- B4: thirdAdept → «Beneficio Adepto». furyInstinct → «Capacità d'Istinto» / «Instinct Ability»: in `classFeatureNamesIt.ts` non c'è, ma `feats.it.json` ha già il talento «Instinct Ability» = «Capacità d'Istinto»; usato quello invece di «Capacità dell'Istinto» per non avere due rese (decisione del delegato su quella del coordinatore).

1. **Incantesimi minuscoli in `equipment.it.json`**: classificate le occorrenze (il nuovo scan conta ogni occorrenza: 218 dopo le correzioni della #571). Criterio: quando il testo parla dell'incantesimo (testo inglese «X spell», «cast X», nome dell'incantesimo) → maiuscola e corsivo; altrimenti nome comune. Corrette 13: Scudo, Ammaliamento, Ingrandire, Tradurre, Dominare, Incubo, Vista Verace, Guarigione, Suggestione Subconscia, Muro di Pietra, Desiderio (due), Offuscamento. Le altre 205 sono nomi comuni (luce, palla di fuoco come area, tratto «scrutamento»/«teletrasporto», «incantesimo di guarigione/di luce» = un incantesimo di quel tipo, «la ragnatela», …): `equipmentSpellNamesCase.test.ts` le tiene in una lista chiusa (nome: quante volte), così una minuscola nuova o una risolta rende rosso il test.
2. **Aiuto PNG al tocco**: riga visibile sotto, come le altre righe di aiuto del GM. Editor: `<p class="gm-npc-field-hint">` a tutta riga nella griglia dei campi; «Aggiungi combattente rapido»: `<p class="gm-session-hint">` (classe già esistente). Legate alla casella con `aria-describedby`; il `title` resta.
3. **Flag in «Talenti concessi»**: etichette in `grantedFlagLabel.ts` + chiavi `grantedFlag.*` in `en.ts`/`it.ts`, solo con termini già presenti. `slingersReload` («Ricarica del Frombolieri», glossario) e `thirdAdept` (poi «Beneficio Adepto», vedi B4) decisi dal coordinatore e applicati dopo la prima consegna; «Arma Verdeante» uniformata anche in `druid.verdantWeapon`. Un test scorre tutti i talenti e fallisce se compare un flag senza nome.

## File e comportamento
`src/data/i18n/equipment.it.json`, `equipmentSpellNamesCase.test.ts`, `src/components/desktop/GMMonsterEditor.tsx`, `GMAddCreaturePopover.tsx` (e i loro test), `src/styles/gm-monsters.css`, `src/utils/grantedFlagLabel.ts` (+test), `src/i18n/en.ts`, `it.ts`, `docs/report/proposte-flag-talenti.md`.

## Comandi eseguiti
- Test mirati (4 file, maxForks=2): 24/24 verdi. `eslint` sui file toccati: 0 errori (3 avvisi react-refresh preesistenti in GMMonsterEditor).
- `npx tsc -b`: nessun errore. `test:guardie: esito`: prima corsa rossa solo per `grantedFlag.ikon` uguale in IT e EN (aggiunto a `IDENTICHE_VOLUTE` in `itDictionaryEnglishScan.test.ts`, «Ikon» è invariato nel glossario); corsa principale, audit e isolati verdi per il resto, file corretto rilanciato da solo: verde.

## Checklist
1 rosso prima: sì per le liste chiuse (viste rosse con lista vuota/incompleta); i test DOM sono nati col codice. 2 EN/IT: sì. 3 nomi inglesi: nessuno in attesa. 4 slug/_id: n.a. 5 livello: n.a. 6 situazionale: n.a. 7 dati salvati: n.a. 8 desktop e mobile: stesso componente; da guardare a 1440 e 375. 9 doppia applicazione: n.a. 10 report fedele: sì. 11 regola: n.a. 12 advisor: n.a. 13 estensione: ogni flag è elencato nel file delle proposte. 14 test dell'area: lanciati i 4 file toccati. 15-16: n.a.

## Test visti rossi prima del fix
- `equipmentSpellNamesCase.test.ts › le minuscole rimaste…`: rosso con la lista vuota (l'elenco completo).
- `grantedFlagLabel.test.ts › ogni riferimento dinamico…`: rosso con i flag di Adept Storyteller, Spell Trickster, initialDeed e initiateBenefit senza nome.
- I due test DOM dell'aiuto PNG sono nati dopo il codice (cercano un elemento che prima non esisteva).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola in `gm-monsters.css`, accanto a `.gm-npc-field`, perché vale solo per l'editor dei mostri.
- Elementi toccati: `.gm-npc-field-hint` (editor), nessuna regola nuova per il popover.
| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gm-npc-field-hint | assente | non misurato: nessun browser | assente | non misurato: nessun browser |

## Da ricontrollare nel browser
- `/gm/monsters`, editor di una creatura (1440 e 375, in 375 vista «Mostro»): sotto la casella «PNG (personaggio non giocante)» c'è la riga di aiuto, senza sovrapposizioni con i campi.
- `/gm/monsters`, Sessione → «+ Creatura» → combattente rapido (1440 e 375): sotto i campi c'è «PNG non ostile: …», il pannello non sfora.
- Navigatore dei talenti, «Talenti concessi» di Devout Blessing (Benedizione), Mortal Herald Dedication (Divinità), Scion of Many Planes (Lignaggio), Practiced Reloads (Ricarica del Frombolieri), Verdant Weapon (Arma Verdeante): nome in italiano, senza targhetta doppia o «Talento» a sproposito.

## Non verificato
Browser. Le classificazioni dei nomi comuni sono state fatte sul testo italiano e sull'inglese delle voci dubbie, non riga per riga su tutte le 205. `test:guardie` non rilanciato dopo i fix della revisione (non richiesto): rilanciati i 3 file toccati (12/12), `tsc -b` ed `eslint` puliti.

## Termini nuovi
Instinct Ability → Capacità d'Istinto (già in `feats.it.json`); Adept Benefit → Beneficio Adepto (coordinatore).

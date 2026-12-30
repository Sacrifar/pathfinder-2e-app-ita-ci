# L-K16-1 UI: oggetti concessi da talenti / patrimoni / background

Branch `claude/k16-grantitem-ui` (da `claude/k16-grantitem` + merge di `origin/lavoro/k16-fix`; unico conflitto, in `docs/report/copertura-regole.md`, risolto tenendo le due righe nuove). Logica: `docs/report/k16-grantitem.md`.

## Fatto

**Punto 1, inventario (GearPanel)**
- Voce concessa: etichetta «Concesso da <fonte localizzata>» accanto al nome (`GrantedItemBadge`, classe `.granted-badge`). La fonte si risolve da `grantedBy` (`feat:`, `heritage:`, `background:`, `ancestry:`) in `utils/grantedItemsLabels.ts` (`getGrantedSource`, `grantedSourceName`).
- Voce inattiva: riga grigia (`.gear-item.granted-inactive`, opacità + scala di grigi), etichetta «Inattivo (livello N)» (N = livello del talento sopra il livello del PG; se la fonte è solo non valida, p. es. ascendenza cambiata, «Inattivo» senza livello), non trascinabile, niente investitura, niente selettore di posizione (touch), `+` disabilitato. Resta il `−` (rimuovere): è l'unico modo di eliminarla dal pannello, e chiede conferma.
- Eliminare una voce concessa (`−` a quantità 1, rimozione di un contenitore concesso, rimozione di un'arma concessa dal pannello Armi): `confirm()` con «Concesso da un talento o da un'origine: <oggetto (fonte)>. Se lo elimini, NON ti verrà ridato. Continuare?» (`confirmGrantedRemoval`). Annullando non cambia nulla.
- Dettaglio oggetto (modale): «Impugna» / «Ripristina» / «Scambia» disabilitati con titolo «Oggetto inattivo: non si può impugnare né indossare» (`inactiveUseButtonProps`); anche i gestori escono subito se la voce è inattiva.

**Punto 2, Armi / Difesa**
- WeaponsPanel: `wieldExistingWeapon` sostituito da `wieldActiveWeaponCopy` (non sceglie mai una copia inattiva: con la sola copia inattiva si aggiunge una copia nuova). Una carta di arma inattiva già impugnata resta visibile, grigia, con etichetta, senza investitura; tiro d'attacco e `1H/2H` disabilitati con titolo.
- DefensePanel: equipaggiare / comprare un'armatura o uno scudo con la sola copia inattiva in inventario → `alert('Oggetto inattivo: non si può impugnare né indossare')` e nessuna modifica; con una copia attiva accanto a una inattiva si passa la chiave della copia attiva a `equipArmorFromInventory`/`equipShieldFromInventory` (`pickEquippableCopy`), così non si indossa mai quella inattiva.

## Conferma alla vendita (autorizzata dal coordinatore: `GearSellSection.tsx` aggiunto all'area)

`GearSellSection.sell()` chiama `confirmGrantedRemoval(venduti, 'sell', …)` prima di vendere (anche prima del ramo «fondo comune»): se una riga è una voce concessa, `confirm()` con «Concesso da un talento o da un'origine: <oggetto (fonte)>. Se lo vendi, NON ti verrà ridato. Continuare?»; annullando non si vende né si paga nulla. Il progetto non ha un componente di dialogo di conferma (grep `ConfirmDialog`/`useConfirm`: nessun risultato; gli altri pannelli usano `confirm()`), quindi è `window.confirm` come altrove. Test: `GearSellSectionGranted.test.tsx` (DOM finto, Clan Pistol concesso): annulla → `onCharacterUpdate` non chiamato; conferma → l'arma esce; voce non concessa → nessuna conferma.

## Conteggio degli investiti (fatto dopo il merge di `claude/k16-grantitem-2`)

`GearPanel` (contatore «Investiti n / max») e `InvestToggleLogic.toggleItemInvestment` (limite) usano `countInvestedItems` di `utils/grantedItemsActive.ts`: una voce concessa inattiva e investita non conta. Prova (`GearPanelGranted.test.tsx`): Tengu Feather Fan inattivo e investito + 9 oggetti attivi investiti → il decimo si può investire (`toggled`; con 10 contati sarebbe `limit`) e il contatore dice «9 / 10». Il merge di `claude/k16-grantitem-2` aveva un solo conflitto, in `docs/report/copertura-regole.md` (risolto prendendo le righe di grantedItem-2, più recenti).

(La stampa, `printInventory.ts`, era già stata sistemata da `claude/k16-grantitem-2`.)

## Decisioni / terminologia

- «Concesso da», «Inattivo (livello N)»: come da brief. Nessun termine nuovo.
- Il `−` resta sulle voci inattive (per poterle eliminare); il resto dei pulsanti d'azione no.

## Prove

- `src/utils/grantedItemsLabels.test.ts` (6): fonte, livello di risveglio (attiva → nessuno; sotto livello → 5; ascendenza cambiata → nessuno), conferma (solo voce concessa; annullando torna `false`; testo con nome e fonte), pulsanti disabilitati, `wieldActiveWeaponCopy`, `pickEquippableCopy`.
- `src/components/desktop/GearPanelGranted.test.tsx` (6, render del pannello Gear con lingua EN/IT): voce concessa → «Granted by …» / «Concesso da …»; inattiva → `granted-inactive`, «Inactive (level 5)» / «Inattivo (livello 5)», `draggable="false"`, `+` disabilitato; Orc Warmask: attivo ha l'investitura, inattivo no; voce a mano senza etichetta.
- `npx tsc -b` pulito; eslint 0 problemi; `check:delegato` VERDE (base `origin/lavoro/k16-fix`).
- Non verificato: i gestori `confirm()`/`alert()` e i pulsanti del modale dettaglio non hanno test di clic (non c'è DOM): coperti solo dalle funzioni pure.

## CSS

Regole `.granted-badge`, `.granted-badge.inactive`, `.gear-item.granted-inactive` / `.weapon-card.granted-inactive` in `src/styles/desktop.css`, accanto a `.gear-status`: è il file del pannello Inventario/Armi (CSS-MAPPA, riga «Scheda desktop e suoi pannelli»), e le altre regole `.gear-item` stanno lì. Niente `!important`, niente `style={{}}`. Sul mobile valgono le regole generali `.mobile-sheet-content .gear-item` (wrap); la nuova etichetta è nowrap, `font-size` 10px.

## Da ricontrollare nel browser

Personaggio di prova: Tengu con Tengu Feather Fan al livello 5 (PG al 5, poi sceso al 3) e Orc con Orc Warmask; per l'armatura inattiva Kashrishi con Tough Skin e ascendenza cambiata. Larghezze: 1440 e 375 px.

1. Scheda → Inventario: la voce concessa mostra «Concesso da <talento>» senza andare a capo male né sovrapporsi a quantità / investitura (1440 e 375).
2. Scendere di livello sotto il talento: la riga diventa grigia con «Inattivo (livello N)»; il `+` è spento; il pulsante di investitura non c'è; a 375 px la riga resta leggibile (le due etichette vanno a capo).
3. `−` su una voce concessa a quantità 1: appare la conferma «…NON ti verrà ridato»; Annulla lascia la voce, OK la elimina e al ricalcolo non ricompare.
4. Aprire il dettaglio di un'arma/armatura/scudo inattivo: i pulsanti Impugna / Ripristina / Scambia sono spenti e il tooltip spiega perché.
5. Pannello Armi: un'arma concessa già impugnata e poi inattiva (livello sceso) è grigia, tiro d'attacco spento.
6. Pannello Difesa → Equipaggia armatura con solo la copia inattiva: compare il messaggio di blocco e l'armatura non si indossa.
7. Vendita di una voce concessa dal contenitore «Vendi»: conferma prima di vendere.

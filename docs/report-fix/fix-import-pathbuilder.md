# Fix import Pathbuilder: Bestiary Scholar / Masterful Obfuscation (Horatio)

Esito: caso 3, scelta NON deducibile dall'export. Nessun file modificato; decisione al coordinatore.

## Regola dei talenti (dal JSON)
- Bestiary Scholar: "choose one of the following skills in which you have attained master proficiency: Arcana, Crafting, Nature, Occultism, or Religion."
- Masterful Obfuscation: "choose one skill with the Recall Knowledge action in which you have attained master proficiency."
Entrambi con `system.rules` vuoto: la scelta sta solo nel testo.

## Cosa contiene l'export di Horatio
- `feats`: `["Masterful Obfuscation",null,"Skill Feat",10,"Skill Feat 10","standardChoice",null]` e `["Bestiary Scholar",null,"Archetype Feat",10,"Free Archetype 10","standardChoice",null]`: l'etichetta (indice 1) e il genitore (indice 6) sono null, nessun suffisso nel nome.
- `specials`: nessuna voce legata ai due talenti.
- `proficiencies` (livello 20, valori 2/4/6/8 = addestrato/esperto/maestro/leggendario): arcana 8, nature 8, occultism 8, society 8, stealth 8, survival 8, religion 2, crafting 2, medicine 2.

## Perché non si deduce
Il grado e' quello a livello 20, non quello al livello 10 in cui i talenti sono stati presi, e comunque piu' candidati ammessi hanno lo stesso grado: per Bestiary Scholar Arcana, Nature, Occultism (tutti 8; Crafting e Religion a 2); per Masterful Obfuscation Arcana, Nature, Occultism, Society (tutti 8). Nessun criterio affidabile sceglie una sola abilita'; scegliere "la prima" sarebbe un'invenzione.

## Opzioni
A. (consigliata) La diagnostica e' corretta nel merito: la scelta si fa a mano dopo l'import. Aggiornare la baseline di Horatio in `src/utils/pathbuilderImport.test.ts:309` (riga `['Horatio', horatioFixture, []]`) con le due diagnostiche attese, come gia' fatto per i Captivator di un'altra fixture (la tabella ha già baseline non vuote documentate).
B. Criterio piu' debole: se esattamente una sola abilita' ammessa e' master o superiore, compilarla; altrimenti lasciare la diagnostica. Per Horatio non cambierebbe nulla (restano diagnostiche), quindi non risolve il test.

## Comandi eseguiti
Solo letture (Read/Grep/node di sola lettura sulla fixture). Nessun test, tsc o eslint lanciato: nessun codice cambiato.

## Non verificato
Il test rosso non e' stato rilanciato. Non verificato se anche ErTigre/Kertas hanno i due talenti (in tal caso la loro baseline e' gia' verde).

## Decisione richiesta
Scegliere A (aggiornare la baseline di Horatio) o altro criterio.

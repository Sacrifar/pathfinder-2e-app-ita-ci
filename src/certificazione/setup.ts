/**
 * Il banco gira senza i log informativi, come la build di produzione (terser toglie `console.log`/`info`/`debug`): in test vitest li
 * raccoglie uno a uno, e il calcolo delle dedizioni disponibili ne scrive centinaia di migliaia che finirebbero nei tempi misurati.
 */
console.log = console.info = console.debug = () => undefined;

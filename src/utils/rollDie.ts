/** One local die, also used when the player only wants to note the result. */
export function rollDie(sides: number): number {
    return Math.floor(Math.random() * sides) + 1;
}

export function cartellaProfilo(base: string, nome: string): string;
export function eliminaProfilo(dir: string): Promise<void>;
export function apriConProfilo<C extends { close: (...args: never[]) => Promise<unknown> }>(
    dir: string,
    apri: () => Promise<C>,
    opzioni?: { nuovo?: boolean; tieni?: boolean },
): Promise<C>;

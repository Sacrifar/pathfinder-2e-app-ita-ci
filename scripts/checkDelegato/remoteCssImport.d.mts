export function blankCssComments(css: string): string;
export function findRemoteCssImports(css: string): { line: number; text: string }[];
export function remoteCssImportMessages(path: string, css: string): string[];

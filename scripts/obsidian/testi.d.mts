export interface InventoryZone { position: number; zone: string; bugs: number; uncovered: number; risk: number }
export interface Inventory { zones: InventoryZone[]; zonesWarning: string | undefined; risk: string; registry: string }

export function warningBlock(message: string): string;
export function section(markdown: string, title: string, file: string, warnings: string[]): string;
export function parseInventory(markdown: string, warnings: string[]): Inventory;
export function namesTheUser(text: string): boolean;
export function userDecisionsOnly(text: string, warnings: string[]): string;
export function glossaryDecisions(markdown: string, warnings: string[]): string;

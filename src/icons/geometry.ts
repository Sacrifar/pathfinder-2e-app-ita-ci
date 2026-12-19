import { line } from './sets/line';
import { interfaceIcons } from './interface';
import { equipmentIcons } from './equipment';
import { natureIcons } from './nature';
import { featureIcons } from './features';
import { damageIcons } from './damage';

/** Canonical drawings. PF2e actions are filled, all other paths use the same outline. */
export const iconGeometry = {
  ...line,
  ...interfaceIcons,
  ...equipmentIcons,
  ...natureIcons,
  ...featureIcons,
  ...damageIcons,
};

export type GeometryName = keyof typeof iconGeometry;

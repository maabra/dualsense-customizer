// Layout of the part picture sheet. The render script and the menu both read it.
import {advancedParts,parts} from './catalog.js';

export const iconSheet='icons/dualsense-parts-v2.webp';
export const iconColumns=8;
// Groups first, then single pieces. The touchpad is both, so it appears once.
export const iconKeys=[...new Set([...parts,...advancedParts].map(([key])=>key))];
export const iconRows=Math.ceil(iconKeys.length/iconColumns);

/** Where a part's picture sits, as a CSS background position. */
export function iconPosition(part){
  const index=iconKeys.indexOf(part);
  return `${index%iconColumns/(iconColumns-1)*100}% ${Math.floor(index/iconColumns)/(iconRows-1)*100}%`;
}

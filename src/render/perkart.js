/* The little icon of each perk: pictures named after the perk id, tile and edge already on them */
import { PERKS } from '../data/perks.js';

export const perkIcon = i => 'assets/perks/' + PERKS[i].id + '.webp';

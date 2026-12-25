import { ACT1 } from './act1.js'; import { ACT2 } from './act2.js'; import { ACT3 } from './act3.js'; import { ACT4 } from './act4.js'; import { ACT5 } from './act5.js'; import { SWITCH, FIRST } from './extra.js';
export const MISSIONS = [...ACT1, ...ACT2, ...ACT3, ...ACT4, ...ACT5];
const after = (id, M) => MISSIONS.splice(MISSIONS.findIndex(q => q.id === id) + 1, 0, M); after('mole', SWITCH); after('laps', FIRST);

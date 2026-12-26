import { ACT1 } from './act1.js'; import { ACT2 } from './act2.js'; import { ACT3 } from './act3.js'; import { ACT4 } from './act4.js'; import { ACT5 } from './act5.js'; import { SWITCH, FIRST } from './extra.js';
import { DAYS } from './days.js';
import * as L from './legends.js';
const D = id => DAYS.find(q => q.id === id);
export const MISSIONS = [D('monday'), D('fares'), D('sunday'), ...ACT1, ...ACT2, ...ACT3, ...ACT4, ...ACT5];
const after = (id, M) => MISSIONS.splice(MISSIONS.findIndex(q => q.id === id) + 1, 0, M); after('mole', SWITCH); after('laps', FIRST); after('cards', D('lesson')); after('wet', D('sea')); after('diver', D('dad')); after('birth', D('plates'));
// the set pieces
after('lesson', L.CASH); after('tail', L.METER); after('race', L.OVERTURE); after('odometer', L.THIRTEEN); after('mother', L.ICE); after('switch', L.REHEARSAL); after('yoghurt', L.JUMP); after('onair', L.ECHELON); after('epilogue', L.FROST);

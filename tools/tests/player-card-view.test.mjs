import assert from 'node:assert/strict';
import {playerCardView} from '../../ui/player-card-view.mjs';
const base={id:0,name:'선수',position:'ST',seasonLabel:'STANDARD',seasonColor:'#aeb6c1',ovr:86,enhancement:1};
let v=playerCardView(base);assert.equal(v.id,0);assert.equal(v.ovr,86);assert(Object.isFrozen(v));assert.equal(v.tier,'bronze');
for(const [enhancement,tier] of [[4,'bronze'],[5,'silver'],[7,'silver'],[8,'gold'],[10,'gold'],[11,'immortal']])assert.equal(playerCardView({...base,enhancement}).tier,tier);
assert.equal(playerCardView({...base,seasonColor:'url(x)'}).seasonColor,'#aeb6c1');
assert.equal(playerCardView({...base,locked:true,theList:true}).theList,true);
assert.throws(()=>playerCardView({...base,enhancement:12}));assert.throws(()=>playerCardView({...base,ovr:NaN}));assert.throws(()=>playerCardView({...base,id:-1}));
console.log('15 player-card assertions passed');

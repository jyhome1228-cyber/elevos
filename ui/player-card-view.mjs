// C06: presentation-only adapter. Callers provide resolved display labels and OVR; never recalculate game stats.
export function playerCardView(p){
 if(!p||!Number.isSafeInteger(p.id)||p.id<0||typeof p.name!=='string'||!p.name.trim()||typeof p.position!=='string'||!p.position.trim()||typeof p.seasonLabel!=='string'||!p.seasonLabel.trim())throw new TypeError('Invalid player card identity');
 if(!Number.isFinite(p.ovr)||p.ovr<0||p.ovr>300||!Number.isInteger(p.enhancement)||p.enhancement<1||p.enhancement>11)throw new TypeError('Invalid displayed player values');
 const tier=p.enhancement===11?'immortal':p.enhancement>=8?'gold':p.enhancement>=5?'silver':'bronze';
 const accent=typeof p.seasonColor==='string'&&/^#[0-9a-f]{6}$/i.test(p.seasonColor)?p.seasonColor:'#aeb6c1';
 return Object.freeze({id:p.id,name:p.name,position:p.position,seasonLabel:p.seasonLabel,seasonColor:accent,ovr:p.ovr,enhancement:p.enhancement,tier,locked:p.locked===true,theList:p.theList===true});
}

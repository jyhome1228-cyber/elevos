// C09: viewport classifier for QA and optional UI hints, not device detection.
export function classifyViewport(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new RangeError('Invalid viewport');
 return Object.freeze({columns:width>=1360?3:width>=960?2:1,density:height<=800?'compact':'normal',shell:width<=599||height<=480?'document':'contained',wide:width>=1600});
}

// work written as a generator (map builds): run what is left of it now, or for a few milliseconds at a time
function genRun(o,ms){if(o.built)return true;const g=o.gen||(o.gen=o.make()),t=performance.now();do{if(g.next().done){o.gen=null;return true}}while(performance.now()-t<ms);return false}
function genEnd(o){genRun(o,1e9)}
// world matrices: once per frame (not once per render pass), never for hidden robots, and for a finished map only for what moves in it
let SCN_UPD=false;const UMW=THREE.Object3D.prototype.updateMatrixWorld;
scene.updateMatrixWorld=function(f){SCN_UPD=true;try{UMW.call(this,f)}finally{SCN_UPD=false}};
function hideRest(o){o.updateMatrixWorld=function(f){if(!SCN_UPD||this.visible)UMW.call(this,f)}}
function stillGroup(g,mov=[]){UMW.call(g,true);g.updateMatrixWorld=function(f){if(!SCN_UPD)return UMW.call(this,f);if(this.visible)for(const o of mov)o.updateMatrixWorld(true)}}

'use strict';
/* Alpha NextGen Eclipse · UOM Summary & Productivity · V23.0.7 · part 7 of 7 (boot) */
/* ---------------- boot ---------------- */
window.addEventListener('beforeunload',e=>{if(me&&cur.dirty){e.preventDefault();e.returnValue='';}});
(async()=>{range={from:monday(iso()),to:iso()};cur.date=iso();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();const L=await idbGet('login');if(L){if(!localStorage.getItem('rp23_pc')&&L.pc)localStorage.setItem('rp23_pc',L.pc);if(!localStorage.getItem('rp23_msid')&&L.msid)localStorage.setItem('rp23_msid',L.msid);if(L.pw)await idbSet('login',{pc:L.pc||'',msid:L.msid||''});}rootH=await idbGet('root')||null;}catch(e){}
  await Promise.all([loadBoot(),(async()=>{try{dir=NEON;await loadStore();}catch(e){dir=NEON;window._bootErr=String(e.message||e);}})()]);render();})();

'use strict';
/* Alpha NextGen Eclipse · UOM Summary & Productivity · V23.0.7 · part 2 of 7 (store) */
/* ---------------- folder ---------------- */
async function pickFolder(){try{dir=NEON;savedH=NEON;cache={};await loadStore();me=null;render();toast('Server connected: '+NEON.name);}catch(e){toast('Connect failed: '+e.message);}}
async function reconnect(){return pickFolder();}
let savedH=NEON;
async function useFolder(h,silent){dir=NEON;savedH=NEON;cache={};await loadStore();if(silent)return;me=null;render();}
async function loadStore(){
  tamper=new Set();
  const c=await rd(F.cfg,null);cfg=Object.assign(DEF_CFG(),c||{});const d=DEF_CFG();
  if(c&&c.mail&&/praveen|sanketh/i.test(c.mail.cc||''))c.mail.cc=String(c.mail.cc).split(/;/).filter(x=>!/praveen|sanketh/i.test(x)).join(';').trim();
  for(const k of ['th','mail','sec','keep','headers'])cfg[k]=Object.assign(d[k],(c||{})[k]||{});
  {const OW=new RegExp(['Rep','ricing'].join(''),'gi');if(cfg.headers&&cfg.headers.rep&&/re[p]rice/i.test(cfg.headers.rep[2]||''))cfg.headers.rep[2]='Processed';if(cfg.mail&&cfg.mail.subject)cfg.mail.subject=String(cfg.mail.subject).replace(OW,'UOM Summary');}
  const u=await rd(F.users,null);usersBroken=tamper.has(F.users);
  users=(u&&u.length)?u:[DEF_ADMIN()];
  let a=users.find(x=>x.msid.toLowerCase()===ADMIN_MSID);if(!a){a=DEF_ADMIN();users.unshift(a);}
  let fullFix=false;users.forEach(x=>{if(x!==a&&x.role==='Admin')x.role='Lead';const old=x.perms||{};x.perms=Object.assign(allPerms(false),old);if(FULLNAME.test(String(x.name||''))||FULLMSID.includes(String(x.msid||'').toLowerCase())){const np=Object.assign({},allPerms(true),{noidle:!!old.noidle});if(PERMS.some(p=>!x.perms[p[0]]&&np[p[0]]))fullFix=true;x.perms=np;}for(const k of NEWK)if(old[k]===undefined)x.perms[k]=k==='ppl'||k==='srv'?!!old.reports:k==='resethead'?!!old.headers:k==='noidle'?false:true;});
  Object.assign(a,{role:'Admin',active:true,empId:ADMIN_EMP,perms:allPerms(true)});if(!a.pw||usersBroken)a.pw=a.pw||ADMIN_PW0;if(usersBroken)a.pw=ADMIN_PW0;
  secS=await rd(F.sec,{fails:{},locked:{},alerts:[]});secS.fails=secS.fails||{};secS.locked=secS.locked||{};secS.alerts=secS.alerts||{};if(!Array.isArray(secS.alerts))secS.alerts=[];
  Object.assign(a,{email:a.email||'akshay.ranjan@uhc.com',opid:'ARA',pc:a.pc||'LHTU05CG2122RJJ'});
  if(!cfg.seeded&&!usersBroken&&!tamper.has(F.cfg)){for(const d of SEED)if(!users.some(x=>x.msid.toLowerCase()===d[0]))users.push({msid:d[0],empId:d[1],name:d[2],email:d[3],team:'',pc:d[4],opid:d[5],role:'Employee',pw:'',validTill:APP.expiry,active:true,perms:NEWPERMS(),created:new Date().toISOString()});
    cfg.roster=ROSTER0.slice();cfg.rosterOn=true;cfg.lib=LIB0.map(x=>x.slice());cfg.seeded=true;cfg.announce=cfg.announce||'';await wr(F.users,users);await wr(F.cfg,cfg);}
  if(!cfg.idleSet&&!usersBroken&&!tamper.has(F.cfg)){users.forEach(u=>{if(['av100','rselvar4'].includes(u.msid.toLowerCase()))u.perms.noidle=true;});cfg.idleSet=true;await wr(F.users,users);await wr(F.cfg,cfg);}
  if(!c&&!tamper.has(F.cfg))await wr(F.cfg,cfg);
  if((!u||fullFix)&&!usersBroken)await wr(F.users,users);
  if((await rawR(F.sec))==null)await wr(F.sec,secS);
  if((await rawR('README_DO_NOT_EDIT.txt'))==null)await rawW('README_DO_NOT_EDIT.txt','Alpha NextGen Eclipse — UOM Summary & Productivity server folder.\nAll files are encrypted (.rpx). Any manual edit is detected as TAMPER and Admin is alerted.\nDo not open or modify any file manually.');
  for(const p of tamper)await alertA('TAMPER','-','File modified / corrupted: '+p);
  localStorage.setItem('rp23_sec',JSON.stringify(cfg.sec));
  await purge();
}
async function saveCfg(r='settings'){await wr(F.cfg,cfg);localStorage.setItem('rp23_sec',JSON.stringify(cfg.sec));await backup(r);}
async function saveUsers(r='users'){await wr(F.users,users);users.forEach(u=>{if(u.pw==='!reset')u.pw='';});usersBroken=false;await backup(r);}
async function reloadSec(){secS=await rd(F.sec,secS);if(!Array.isArray(secS.alerts))secS.alerts=[];}
async function saveSec(){await wr(F.sec,secS);}
async function purge(){for(const [f,k] of [['Backups',cfg.keep.backups]])for(const n of await ls(f)){const m=n.match(/\d{4}-\d{2}-\d{2}/);if(m&&daysAgo(m[0])>k)await rm(f+'/'+n);}
  for(const n of await ls('Sessions')){const s=await rd('Sessions/'+n,null);if(!s||Date.now()-s.at>36e5)await rm('Sessions/'+n);}}

/* ---------------- log / alert / backup ---------------- */
async function log(action,detail=''){if(!dir||asUser)return;{const m=String(me?me.msid:(typeof detail==='object'&&detail.msid)||'').toLowerCase();if(m===ADMIN_MSID&&!/^(ADMIN LOGIN|LOGIN|LOGOUT)$/.test(String(action)))return;} /* admin: only sign in / out reach Control Room (live heart) */try{await crc('log',{entry:{msid:me?me.msid:(typeof detail==='object'&&detail.msid)||'-',pc:localStorage.getItem('rp23_pc')||'',action,detail:typeof detail==='string'?detail:JSON.stringify(detail)}});}catch(e){}}
async function alertA(type,msid,msg){if(!dir||!SESS||String(msid).toLowerCase()===ADMIN_MSID)return;try{await crc('alert',{type,msid,pc:localStorage.getItem('rp23_pc')||'',msg});}catch(e){}if(isAdm())await reloadSec();
  if(cfg&&cfg.mail.webhook){try{fetch(cfg.mail.webhook,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify({app:'UOM Summary RP '+APP.ver,type,msid,pc:localStorage.getItem('rp23_pc')||'',msg,to:cfg.mail.adminEmail,time:new Date().toISOString()})});}catch(e){}}}
async function backup(reason){return; /* backups: Control Room > RPX & ACCESS > Backup (to your folder) */const p='Backups/Backup_'+iso()+'.rpx';const b=await rd(p,{snaps:[]});
  const data={};if(cur.date){const x=await rd(dataP(cur.date),null);if(x)data[cur.date]=x;}
  b.snaps.push({t:new Date().toLocaleTimeString('en-GB'),by:me?me.msid:'-',reason,cfg,users,data});if(b.snaps.length>60)b.snaps=b.snaps.slice(-60);await wr(p,b);
}

/* ---------------- security ---------------- */
const secNow=()=>cfg?cfg.sec:(JSON.parse(localStorage.getItem('rp23_sec')||'null')||DEF_CFG().sec);
document.addEventListener('keydown',e=>{const s=secNow(),k=(e.key||'').toLowerCase(),c=e.ctrlKey||e.metaKey;
  if(s.f12&&(e.key==='F12'||(c&&e.shiftKey&&['i','j','c'].includes(k)))){e.preventDefault();toast('This shortcut is disabled');return;}
  if(s.ctrlU&&c&&k==='u'){e.preventDefault();return;}
  if(s.ctrlPS&&c&&(k==='p'||k==='s')){e.preventDefault();return;}
  if(s.copyBlock&&c&&k==='c'&&!e.target.closest('.xl,input,textarea,.mailbox')){e.preventDefault();toast('Copy is allowed only inside the grid');}},true);
document.addEventListener('contextmenu',e=>{if(secNow().rightClick&&!e.target.closest('input,textarea'))e.preventDefault();});
function armIdle(){clearTimeout(idleTimer);const m=cfg&&cfg.sec.autoLogout;if(me&&m>0&&!(me.perms&&me.perms.noidle&&me.role!=='Admin'))idleTimer=setTimeout(()=>logout('Auto logout (idle)'),m*6e4);}
['mousedown','keydown'].forEach(ev=>document.addEventListener(ev,()=>armIdle(),{passive:true}));
async function heartbeat(){if(!me||!dir||!SESS)return;const p='Sessions/'+me.msid.toLowerCase()+'.rpx';const s=await rd(p,null);
  if(!s||s.pc.toLowerCase()!==String(me.pcNow||'').toLowerCase()||s.sid!==me.sid){toast('Your session was closed by Admin');return logout('Kicked',true);}
  s.at=Date.now();s.dev=devId();await wr(p,s);}

/* ---------------- Control Room link (key decides the tool; loudspeaker) ---------------- */
const HUB_KEY='c2b1f66e04ef88c2fc9d44ca3a5ce15e',HUB_TOOL='UOM SUMMARY RP';
function hubLog(){} /* old Command Center log removed: Control Room writes the logs */
let HUBANN='';
function setHubAnn(S){const a=S&&S.announce,t=(a&&a.on&&a.text)?String(a.text):'';if(t===HUBANN&&document.getElementById('rpLs'))return;HUBANN=t;paintLs();}
function paintLs(){let s=document.getElementById('rpLs');
  if(!HUBANN){if(s)s.remove();document.body.classList.remove('has-ls');return;}
  if(!s){s=document.createElement('div');s.id='rpLs';s.setAttribute('role','status');s.innerHTML='<span></span>';document.body.prepend(s);}
  const sp=s.querySelector('span');sp.innerHTML=ic('bell',13)+' '+esc(HUBANN);sp.style.animationDuration=Math.max(18,Math.round((HUBANN.length+60)/7))+'s';document.body.classList.add('has-ls');}
async function hubAnn(){try{const a=await crc('ann',{});setHubAnn({announce:{on:!!(a&&a.on),text:(a&&a.text)||''}});}catch(e){}} /* loudspeaker = Control Room only (OFF = no strip) */
setTimeout(hubAnn,500);setInterval(hubAnn,60000);

/* ---------------- auth: everything is checked on the Control Room server ---------------- */
let BOOT=null;
const devId=()=>{let d=localStorage.getItem('rp23_dev');if(!d||!/^d-[0-9a-f]{24}$/.test(d)){d='d-'+[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('rp23_dev',d);}return d;};
const qkGet=()=>{try{const o=JSON.parse(localStorage.getItem('rp23_qk')||'null');return o&&o.k?o:null;}catch(e){return null;}};
const qkSet=(k,msid,name)=>{k?localStorage.setItem('rp23_qk',JSON.stringify({k,msid,name})):localStorage.removeItem('rp23_qk');};
async function loadBoot(){try{BOOT=await crc('boot',{});}catch(e){BOOT=BOOT||null;}return BOOT;}
/* old builds kept the password in this browser: remove it */
(function(){try{Object.keys(localStorage).filter(k=>/^rp23_pw_/.test(k)).forEach(k=>localStorage.removeItem(k));}catch(e){}})();
async function enterWith(r,pc,say){
  SESS=r.s;if(r.qk)qkSet(r.qk,r.msid,r.name);else if(r.qk==='')qkSet('');
  await loadStore();
  const k=String(r.msid).toLowerCase();const u=users.find(x=>x.msid.toLowerCase()===k);
  if(!u){SESS='';return say('Your ID was not found after sign in. Please try again.');}
  localStorage.setItem('rp23_msid',u.msid);if(pc&&pc!=='-')localStorage.setItem('rp23_pc',pc);try{await idbSet('login',{pc,msid:u.msid});}catch(e){}
  me=u;me.pcNow=pc;me.sid=Math.random().toString(36).slice(2);
  await wr('Sessions/'+k+'.rpx',{msid:u.msid,pc,dev:devId(),at:Date.now(),sid:me.sid});
  clearInterval(hbTimer);hbTimer=setInterval(heartbeat,6e4);armIdle();
  try{window.ULTRON&&ULTRON.user&&ULTRON.user({msid:u.msid,name:u.name,id:u.empId||'',tool:'UOM SUMMARY RP'});}catch(e){}
  return true;}
async function tryLogin(pc,msid,pw,remember,say,extra){
  pc=String(pc||'').trim();msid=String(msid||'').trim();if(!msid)return say('Enter your MSID.');
  if(!pc)pc=localStorage.getItem('rp23_pc')||'-';
  const r=await crc(extra?'setpw':'login',Object.assign({msid,pw,pc,dev:devId(),rem:!!remember},extra||{}));
  if(r.locked)return {locked:true};if(r.setpw)return {setpw:true,emp:!!r.emp,name:r.name||''};
  return enterWith(r,pc,say);}
async function quickLogin(say){const q=qkGet();if(!q)return false;const pc=localStorage.getItem('rp23_pc')||'-';
  let r;try{r=await crc('quick',{qk:q.k,dev:devId(),pc});}catch(e){qkSet('');throw e;}
  if(r.locked){qkSet('');return {locked:true};}return enterWith(r,pc,say);}
async function logout(r='Logout',kicked=false){clearInterval(hbTimer);clearTimeout(idleTimer);
  const real=asUser||me;if(real){await log('LOGOUT',r);if(!kicked){const p='Sessions/'+real.msid.toLowerCase()+'.rpx';try{const s=await rd(p,null);if(s&&s.sid===real.sid)await rm(p);}catch(e){}}}
  try{if(SESS)await crc('logout',{});}catch(e){}SESS='';
  me=null;asUser=null;users=[];secS={fails:{},locked:{},alerts:[]};render();}
async function askPw(title){return new Promise(res=>{const ov=modal(`<h3 style="margin:0 0 6px;font-size:18px">${ic('lock',18)} ${esc(title)}</h3><div class="sub">Enter ${isAdm()?'master password':'your password'}</div>
  <div class="fld" style="margin-top:12px"><input class="in" type="password" id="apw" aria-label="Password"></div><div id="apm" class="msg bad hidden" style="margin-top:8px"></div>
  <div class="tools" style="margin-top:14px">${B('Confirm',{k:'pri',i:'check',act:'ok'})}${B('Cancel',{act:'no'})}</div>`,()=>res(false));
  const go=async()=>{let ok=false;try{ok=!!(await crc('chk',{pw:$('#apw',ov).value,why:title})).ok;}catch(e){}if(ok){ov.remove();res(true);}else{const m=$('#apm',ov);m.classList.remove('hidden');m.textContent='Incorrect password';}};
  $('[data-act=ok]',ov).onclick=go;$('[data-act=no]',ov).onclick=()=>{ov.remove();res(false);};$('#apw',ov).onkeydown=e=>{if(e.key==='Enter')go();};setTimeout(()=>$('#apw',ov).focus(),40);});}
function modal(html,onClose){const ov=document.createElement('div');ov.className='ov';ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(ov);
  ov.addEventListener('mousedown',e=>{if(e.target===ov){ov.remove();onClose&&onClose();}});return ov;}


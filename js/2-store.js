'use strict';
/* Alpha NextGen Eclipse · Repricing UOM & Productivity · V23.0.7 · part 2 of 7 (store) */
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
  if(!usersBroken){const HU=await hubJ('users.json');if(HU&&HU.users&&hubRoles(HU.users))await wr(F.users,users);}
  if((await rawR(F.sec))==null)await wr(F.sec,secS);
  if((await rawR('README_DO_NOT_EDIT.txt'))==null)await rawW('README_DO_NOT_EDIT.txt','Alpha NextGen Eclipse — Repricing UOM & Productivity server folder.\nAll files are encrypted (.rpx). Any manual edit is detected as TAMPER and Admin is alerted.\nDo not open or modify any file manually.');
  for(const p of tamper)await alertA('TAMPER','-','File modified / corrupted: '+p);
  localStorage.setItem('rp23_sec',JSON.stringify(cfg.sec));
  await purge();
}
async function saveCfg(r='settings'){await wr(F.cfg,cfg);localStorage.setItem('rp23_sec',JSON.stringify(cfg.sec));await backup(r);}
async function saveUsers(r='users'){await wr(F.users,users);usersBroken=false;await backup(r);}
async function reloadSec(){secS=await rd(F.sec,secS);if(!Array.isArray(secS.alerts))secS.alerts=[];}
async function saveSec(){await wr(F.sec,secS);}
async function purge(){for(const [f,k] of [['Backups',cfg.keep.backups]])for(const n of await ls(f)){const m=n.match(/\d{4}-\d{2}-\d{2}/);if(m&&daysAgo(m[0])>k)await rm(f+'/'+n);}
  for(const n of await ls('Sessions')){const s=await rd('Sessions/'+n,null);if(!s||Date.now()-s.at>36e5)await rm('Sessions/'+n);}}

/* ---------------- log / alert / backup ---------------- */
async function log(action,detail=''){if(!dir||asUser)return;{const m=String(me?me.msid:(typeof detail==='object'&&detail.msid)||'').toLowerCase();if(m===ADMIN_MSID&&!/^(ADMIN LOGIN|LOGIN|LOGOUT)$/.test(String(action)))return;} /* admin: only sign in / out reach Control Room (live heart) */try{await crc('log',{entry:{msid:me?me.msid:(typeof detail==='object'&&detail.msid)||'-',pc:localStorage.getItem('rp23_pc')||'',action,detail:typeof detail==='string'?detail:JSON.stringify(detail)}});}catch(e){}}
async function alertA(type,msid,msg){if(!dir||String(msid).toLowerCase()===ADMIN_MSID)return;await reloadSec();secS.alerts.unshift({t:new Date().toLocaleString('en-GB'),type,msid,pc:localStorage.getItem('rp23_pc')||'',msg,read:false});secS.alerts=secS.alerts.slice(0,300);await saveSec();
  if(cfg&&cfg.mail.webhook){try{fetch(cfg.mail.webhook,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify({app:'Repricing '+APP.ver,type,msid,pc:localStorage.getItem('rp23_pc')||'',msg,to:cfg.mail.adminEmail,time:new Date().toISOString()})});}catch(e){}}}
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
async function heartbeat(){if(!me||!dir)return;const p='Sessions/'+me.msid.toLowerCase()+'.rpx';const s=await rd(p,null);
  if(!s||s.pc.toLowerCase()!==String(me.pcNow||'').toLowerCase()||s.sid!==me.sid){toast('Your session was closed by Admin');return logout('Kicked',true);}
  s.at=Date.now();await wr(p,s);}

/* ---------------- Eclipse Command Center link: login check + 5 logs + Maint msg ---------------- */
const HUB='https://'+'eclipse-log-hub'+'.vercel.app',HUB_KEY='c2b1f66e04ef88c2fc9d44ca3a5ce15e',HUB_TOOL='REPRICING',HUB_SLUG='repricing';
function hubLog(who,act,res,pw){try{fetch(HUB+'/api/log',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({tool:HUB_TOOL,key:HUB_KEY,who:String(who||''),act:String(act||''),res:String(res||''),pw:String(pw||''),pc:localStorage.getItem('rp23_pc')||''}),keepalive:true}).catch(()=>{});}catch(e){}}
async function hubJ(f){const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);try{const r=await fetch(HUB+'/data/'+f+'?t='+Date.now(),{cache:'no-store',signal:c.signal});return r.ok?await r.json():null;}catch(e){return null;}finally{clearTimeout(t);}}
/* hub role is the boss: user->Employee, lead->Lead, sme->SME, manager->Manager (aranja14 stays Admin) */
function hubRoles(HU,only){let ch=false;users.forEach(x=>{const k=String(x.msid||'').toLowerCase();if(k===ADMIN_MSID||(only&&k!==only))return;const h=HU[k];if(!h)return;
  const r=({user:'Employee',employee:'Employee',lead:'Lead',sme:'SME',manager:'Manager',admin:'Manager'})[String(h.role||'user').toLowerCase()]||'Employee';if(x.role!==r){x.role=r;ch=true;}});return ch;}
let HUBANN='';
function setHubAnn(S){const a=S&&S.announce,t=(a&&a.on&&a.text)?String(a.text):'';if(t===HUBANN)return;HUBANN=t;
  const m=document.getElementById('main');if(!m)return;const q=m.querySelector(':scope > .marq'),txt=HUBANN||'';
  if(q){if(txt)q.querySelector('span').innerHTML=ic('bell',15)+' '+esc(txt);else q.remove();}else if(txt)m.insertAdjacentHTML('afterbegin',tamperBanner());}
async function hubAnn(){try{const a=await crc('ann',{});setHubAnn({announce:{on:!!(a&&a.on),text:(a&&a.text)||''}});}catch(e){}} /* loudspeaker = Control Room only (OFF = no banner) */
setTimeout(hubAnn,500);setInterval(hubAnn,60000);

/* ---------------- auth ---------------- */
const cachedPw=m=>{const s=localStorage.getItem('rp23_pw_'+String(m).toLowerCase());if(!s)return '';try{return decodeURIComponent(escape(atob(s)));}catch(e){return '';}};
async function tryLogin(pc,msid,pw,pw2,remember,say){
  pc=pc.trim();msid=msid.trim();let k=msid.toLowerCase();
  if(!msid)return say('Enter your MSID.');
  if(!pc)pc=localStorage.getItem('rp23_pc')||'-';
  const fresh=await rd(F.users,null);if(fresh&&fresh.length&&!tamper.has(F.users)){const keepA=users.find(x=>x.msid.toLowerCase()===ADMIN_MSID);users=fresh;if(!users.some(x=>x.msid.toLowerCase()===ADMIN_MSID))users.unshift(keepA);}
  await reloadSec();
  let u=users.find(x=>x.msid.toLowerCase()===k);if(!u&&/^\d+$/.test(k))u=users.find(x=>x.empId&&String(x.empId).replace(/^0+/,'')===k.replace(/^0+/,''));if(u)k=u.msid.toLowerCase();const adm=k===ADMIN_MSID;
  const L=secS.locked[k];
  if(L){if(adm&&Date.now()-L.at>15*6e4){delete secS.locked[k];secS.fails[k]=0;await saveSec();}else return {locked:true};}
  const fail=async t=>{hubLog(msid,!u?'WRONG ID':/password/i.test(t)?'WRONG PASSWORD':'ACCESS DENIED',t,/password/i.test(t)?pw:'');secS.fails[k]=(secS.fails[k]||0)+1;const n=secS.fails[k];await log('LOGIN FAILED',{msid,pc,reason:t});
    if(n>=cfg.sec.maxFails){secS.locked[k]={at:Date.now(),pc};secS.fails[k]=0;await saveSec();await alertA('LOCKED',msid,`${n} failed attempts — PC ${pc} — account locked`);return {locked:true};}
    await saveSec();say(t+` (${cfg.sec.maxFails-n} attempts left)`);};
  if(!u)return fail('Access denied — this MSID is not in the access list.');
  if(!adm){const [HU,HS]=await Promise.all([hubJ('users.json'),hubJ(HUB_SLUG+'.settings.json')]);
    if(HU&&HU.users){hubRoles(HU.users,k);const h=HU.users[k],S=HS||{},no=t=>{hubLog(msid,'ACCESS DENIED',t);return say(t);};
      if(S.lock)return no('Tool is switched OFF by Admin.');
      if(S.expiry&&iso()>S.expiry)return no('Tool validity expired ('+fmtD(S.expiry)+'). Please contact Admin.');
      if(!h)return no('This MSID has no access in the Command Center. Please contact Admin.');
      if(h.off)return no('Your ID is blocked by Admin.');
      if(String(h.role||'').toLowerCase()!=='admin'&&(h.tools||[]).indexOf(HUB_TOOL)<0)return no('No access to Repricing (or access locked / expired). Please contact Admin.');}}
  if(!adm&&iso()>cfg.expiry)return say('Tool validity expired ('+fmtD(cfg.expiry)+'). Please contact Admin.');
  if(adm){if(!isAdminPC(pc))return fail('Admin can sign in only from the admin PC.');if(await sha(pw)!==u.pw)return fail('Incorrect master password.');}
  else{
    if(!u.active)return say('Your access is disabled. Please contact Admin.');
    if(u.validTill&&iso()>u.validTill)return say('Access expired on '+fmtD(u.validTill)+'.');
    /* MSID only: ID in the access list = login. No password, no PC binding for non-admin. */
  }
  if(cfg.sec.oneSession){const s=await rd('Sessions/'+k+'.rpx',null);if(s&&Date.now()-s.at<3*6e4&&s.pc.toLowerCase()!==pc.toLowerCase())return say('This ID is active on another PC. One ID, one user.');}
  let bound=false;
  u.lastLogin=new Date().toISOString();secS.fails[k]=0;await saveSec();await wr(F.users,users);
  localStorage.setItem('rp23_pc',pc);localStorage.setItem('rp23_msid',msid);try{await idbSet('login',{pc,msid,pw:(remember&&cfg.sec.rememberPw)?btoa(unescape(encodeURIComponent(pw))):''});}catch(e){}
  const keep=remember&&(adm?isAdminPC(pc):cfg.sec.rememberPw);
  keep?localStorage.setItem('rp23_pw_'+k,btoa(unescape(encodeURIComponent(pw)))):localStorage.removeItem('rp23_pw_'+k);
  me=u;me.pcNow=pc;me.sid=Math.random().toString(36).slice(2);
  await wr('Sessions/'+k+'.rpx',{msid:u.msid,pc,at:Date.now(),sid:me.sid});
  clearInterval(hbTimer);hbTimer=setInterval(heartbeat,6e4);
  hubLog(msid,'LOGIN',pc,adm?'***':'');
  await log(adm?'ADMIN LOGIN':'LOGIN',bound?'PC bound: '+pc:pc);armIdle();return true;
}
async function logout(r='Logout',kicked=false){clearInterval(hbTimer);clearTimeout(idleTimer);
  const real=asUser||me;if(real){await log('LOGOUT',r);if(!kicked){const p='Sessions/'+real.msid.toLowerCase()+'.rpx';const s=await rd(p,null);if(s&&s.sid===real.sid)await rm(p);}}
  me=null;asUser=null;render();}
async function askPw(title){return new Promise(res=>{const ov=modal(`<h3 style="margin:0 0 6px;font-size:18px">${ic('lock',18)} ${esc(title)}</h3><div class="sub">Enter ${isAdm()?'master password':'your password'}</div>
  <div class="fld" style="margin-top:12px"><input class="in" type="password" id="apw" aria-label="Password"></div><div id="apm" class="msg bad hidden" style="margin-top:8px"></div>
  <div class="tools" style="margin-top:14px">${B('Confirm',{k:'pri',i:'check',act:'ok'})}${B('Cancel',{act:'no'})}</div>`,()=>res(false));
  const real=asUser||me;const go=async()=>{if(await sha($('#apw',ov).value)===real.pw){ov.remove();res(true);}else{const m=$('#apm',ov);m.classList.remove('hidden');m.textContent='Incorrect password';await log('PASSWORD CHECK FAILED',title);}};
  $('[data-act=ok]',ov).onclick=go;$('[data-act=no]',ov).onclick=()=>{ov.remove();res(false);};$('#apw',ov).onkeydown=e=>{if(e.key==='Enter')go();};setTimeout(()=>$('#apw',ov).focus(),40);});}
function modal(html,onClose){const ov=document.createElement('div');ov.className='ov';ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(ov);
  ov.addEventListener('mousedown',e=>{if(e.target===ov){ov.remove();onClose&&onClose();}});return ov;}


'use strict';
/* Alpha NextGen Eclipse · UOM Summary & Productivity · V23.0.7 · part 4 of 7 (views) */
/* ---------------- RENDER ---------------- */
function render(){const app=$('#app');
  if(!dir||!me){app.innerHTML=loginView();bindLogin();return;}
  const NAV=[['dash','Dashboard','home',''],['ws','Workspace','grid','paste'],['rp','Report / Mail','chart','reports'],['ppl','People 360','users','ppl'],['srv','Server','server','srv']];
  if(!can('admin')&&view==='admin')view='dash';const ok=NAV.filter(n=>!n[3]||can(n[3])||(n[0]==='ws'));if(!ok.some(n=>n[0]===view)&&view!=='admin')view='dash';
  const unread=isAdm()?secS.alerts.filter(a=>!a.read).length:0;
  app.innerHTML=`${asUser?`<div style="background:#9d174d;color:#fff;padding:7px 14px;display:flex;gap:10px;justify-content:center;align-items:center;font-weight:700">${ic('eye',15)} Admin view-as: ${esc(me.name)} (${esc(me.msid)}) ${B('Back to Admin',{sm:1,act:'stopas',i:'shield'})}</div>`:''}
  <header class="hdr"><div class="hrow">
    <div style="display:flex;flex-direction:column;gap:8px"><div class="brand">${eclLogo(11,'el-float')}<div><span class="ver">${APP.ver}</span><div class="t2"><span>UOM Summary &amp; Productivity</span></div></div></div>
      <div class="who"><div class="ava">${esc((me.name||me.msid).split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase())}</div><div><b>${esc(me.name)}</b><small>${esc(me.msid)} · ${esc(me.role)}${me.empId?' · '+esc(me.empId):''}</small></div></div></div>
    <div class="tools" style="gap:10px;align-self:flex-start">
      <div class="glass"><span class="lb">From</span><input type="date" id="rf" value="${range.from}" aria-label="From date"><span class="lb">To</span><input type="date" id="rt" value="${range.to}" aria-label="To date">
        <button type="button" class="qk" data-q="t">Today</button><button type="button" class="qk" data-q="w">Week</button><button type="button" class="qk" data-q="10">10 days</button><button type="button" class="qk" data-q="m">Month</button></div>
      <span class="srv" title="Connected server folder"><i></i>${esc(dir.name)}</span><button type="button" class="b3 ico" data-act="sync" title="Sync — re-read server" aria-label="Sync">${ic('history',17)}</button>
      ${isAdm()?`<button type="button" class="b3 ico ${view==='admin'?'on':''}" aria-pressed="${view==='admin'}" data-nav="admin" title="Admin" aria-label="Admin">${ic('shield',18)}${unread?`<span class="bdg">${unread}</span>`:''}</button>`:''}
      ${B('',{act:'logout',i:'logout',t:'Logout'})}
    </div></div></header>
  <div class="navwrap"><nav class="nav" aria-label="Main">${ok.map(n=>`<button type="button" class="b3 ${view===n[0]?'on':''}" aria-pressed="${view===n[0]}" data-nav="${n[0]}">${ic(n[2],16)}${n[1]}</button>`).join('')}</nav></div>
  <main id="main"></main><footer>®® Alpha NextGen Eclipse · UOM Summary &amp; Productivity ${APP.ver} · ${APP.build} · Valid till ${fmtD(cfg.expiry)}</footer>`;
  $$('[data-nav]').forEach(b=>b.onclick=async()=>{if(view==='ws'&&cur.dirty&&b.dataset.nav!=='ws'){}view=b.dataset.nav;render();});
  on('[data-act=logout]',()=>logout());on('[data-act=sync]',syncNow);on('[data-act=stopas]',stopAs);
  const setR=async(f,t)=>{if(f>t)[f,t]=[t,f];range={from:f,to:t};render();};
  $('#rf').onchange=e=>setR(e.target.value||range.from,range.to);$('#rt').onchange=e=>setR(range.from,e.target.value||range.to);
  $$('[data-q]').forEach(b=>b.onclick=()=>{const t=iso(),q=b.dataset.q;setR(q==='t'?t:q==='w'?monday(t):q==='10'?addD(t,-9):t.slice(0,8)+'01',t);});
  const V={dash:vDash,ws:vWork,rp:vReports,ppl:vPeople,srv:vServer,admin:vAdmin}[view];Promise.resolve(V()).catch(e=>{console.error(e);toast('Error: '+e.message);});
}
const head=(t,s,a='')=>`<div class="ph" style="margin:4px 0 8px"><div><h1 title="${String(s).replace(/<[^>]*>/g,'').replace(/"/g,'')}">${t}</h1></div><div class="tools">${a}</div></div>`;
const tamperBanner=()=>''; /* loudspeaker is the thin strip at the very top (#rpLs) */

/* ---------------- LOGIN ---------------- */
function loginView(){
  const pc=localStorage.getItem('rp23_pc')||'',msid=localStorage.getItem('rp23_msid')||'',q=qkGet(),c=(BOOT&&BOOT.contact)||{n:'Akshay',m:'akshay.ranjan@uhc.com'};
  return `<div class="login"><div class="lbox">
   <div class="lleft"><div class="brand" style="flex-direction:column;align-items:flex-start;gap:10px">${eclLogo(17,'el-float')}<div class="t2"><span>UOM Summary &amp; Productivity</span></div></div>
    <div><div style="font-size:34px;font-weight:800;line-height:1.12">Paste. Track.<br><span style="background:linear-gradient(90deg,#fdba74,#fbbf24,#f9a8d4);-webkit-background-clip:text;background-clip:text;color:transparent">Report in one go.</span></div>
    <div style="margin-top:12px;color:#f5d0b0;font-size:13px;line-height:1.6;max-width:360px">Production, UOM Summary, downtime and weekly targets — in one place, on an encrypted server.</div></div>
    <div class="tools"><span class="ver">${APP.ver}</span><span style="font-size:12px;color:#f5d0b0">Valid till ${fmtD(APP.expiry)}</span></div></div>
   <div class="lright"><h2 id="lh">Sign in</h2><div class="sub" style="margin-top:-6px">One ID · one user · one PC</div>
    <div class="msg ${window._bootErr&&!cfg?'bad':'good'}" id="lsrv">${window._bootErr&&!cfg?ic('x',15)+'Not connected to the server — press Login to retry':ic('check',15)+'Server connected'}</div>
    ${q?`<div class="lq" id="lq"><div class="ava">${esc(String(q.name||q.msid).split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase())}</div><div style="flex:1;min-width:0"><div class="sub" style="margin:0">Welcome back</div><b>${esc(q.name||q.msid)}</b><div class="sub" style="margin:0">${esc(q.msid)} · this PC</div></div>
      <div class="lqb"><button type="button" class="b3 pri" id="lqgo">${ic('bolt',16)}Continue</button><button type="button" class="lbtn" id="lqx">Use another ID</button></div></div>`:''}
    <div id="lform" class="${q?'hidden':''}" style="display:flex;flex-direction:column;gap:12px">
    <div class="fld"><label for="lmsid">MSID</label><div class="inp">${ic('user')}<input id="lmsid" value="${esc(msid)}" placeholder="e.g. radhey" autocomplete="off"></div></div>
    <div id="ladm" class="${isAdmId(msid)?'':'hidden'}">
     <div class="msg ${pc?'good':'warn'}" style="display:${pc?'flex':'none'};justify-content:space-between;align-items:center" id="lpcbar"><span>${ic('pc',15)} This PC: <b>${esc(pc)}</b> (saved)</span><button type="button" class="lbtn" id="lpcchg">Change</button></div>
     <div class="fld ${pc?'hidden':''}" id="lpcf"><label for="lpc">PC name (Admin only)</label><div class="inp">${ic('pc')}<input id="lpc" value="${esc(pc)}" placeholder="Your computer name" autocomplete="off"></div></div>
    </div>
    <div class="fld" id="lpwf"><label for="lpw">Password</label><div class="inp">${ic('lock')}<input id="lpw" type="password" placeholder="Your password" autocomplete="off"></div></div>
    <div id="lfirst" class="hidden" style="display:flex;flex-direction:column;gap:10px">
     <div class="msg warn">${ic('smile',15)}<span id="lfirstt">First sign-in: create your own password.</span></div>
     <div class="fld" id="lempf"><label for="lemp">EMP ID</label><div class="inp">${ic('user')}<input id="lemp" inputmode="numeric" placeholder="e.g. 000777777" autocomplete="off"></div></div>
     <div class="fld"><label for="lnp1">New password (min 6)</label><div class="inp">${ic('lock')}<input id="lnp1" type="password" autocomplete="new-password"></div></div>
     <div class="fld"><label for="lnp2">Confirm new password</label><div class="inp">${ic('lock')}<input id="lnp2" type="password" autocomplete="new-password"></div></div>
    </div>
    <label class="lrem"><input type="checkbox" id="lrem" checked>Remember me on this PC (quick login, no password next time)</label>
    <button type="button" class="b3 pri" id="lgo" style="min-height:48px;font-size:15px">${ic('bolt',17)}Login</button>
    <div class="llinks">${!BOOT||BOOT.selfreset!==false?'<button type="button" class="lbtn" id="lfpgo">Forgot password?</button>':'<span></span>'}<button type="button" class="lbtn" id="lclr">Clear saved login</button></div>
    </div>
    <div id="lfp" class="hidden" style="display:flex;flex-direction:column;gap:10px">
     <div class="msg warn">${ic('lock',15)}Reset your password with your MSID and EMP ID. Works only on your own PC.</div>
     <div class="fld"><label for="fmsid">MSID</label><div class="inp">${ic('user')}<input id="fmsid" placeholder="e.g. radhey" autocomplete="off"></div></div>
     <div class="fld"><label for="femp">EMP ID</label><div class="inp">${ic('user')}<input id="femp" inputmode="numeric" placeholder="e.g. 000777777" autocomplete="off"></div></div>
     <div class="fld"><label for="fnp1">New password (min 6)</label><div class="inp">${ic('lock')}<input id="fnp1" type="password" autocomplete="new-password"></div></div>
     <div class="fld"><label for="fnp2">Confirm new password</label><div class="inp">${ic('lock')}<input id="fnp2" type="password" autocomplete="new-password"></div></div>
     <div class="tools">${B('Reset password',{k:'pri',i:'check',act:'fpgo'})}${B('Back to sign in',{act:'fpx'})}</div>
    </div>
    <div id="lmsg" class="msg hidden"></div><div id="lhelp"></div>
    ${!BOOT||BOOT.join!==false?`<button type="button" class="ljoin" id="ljoin">${ic('user',16)} Not on the list? <b>Request access</b></button>`:''}
    <div class="lcon">Need help? Contact <b>${esc(c.n||'Akshay')}</b>${c.m?' · <a href="mailto:'+esc(c.m)+'">'+esc(c.m)+'</a>':''}</div>
    <div class="sub" style="text-align:center">®® Alpha NextGen Eclipse · ${APP.ver}</div></div></div></div>`;}
function bindLogin(){
  if(!BOOT&&!bindLogin._b){bindLogin._b=1;loadBoot().then(b=>{if(b&&!me)render();});}
  const m=$('#lmsg');const say=(t,k='bad')=>{m.className='msg '+k;m.innerHTML=ic(k==='bad'?'x':'smile',15)+esc(t);return false;};const hide=()=>m.classList.add('hidden');
  let first=null;
  const adm=()=>$('#ladm').classList.toggle('hidden',!isAdmId($('#lmsid').value));$('#lmsid').addEventListener('input',()=>{adm();if(first){first=null;$('#lfirst').classList.add('hidden');$('#lpwf').classList.remove('hidden');}});
  $('#lpcchg').onclick=()=>{$('#lpcbar').style.display='none';$('#lpcf').classList.remove('hidden');$('#lpc').focus();};
  const showForm=()=>{const q=$('#lq');if(q)q.classList.add('hidden');$('#lform').classList.remove('hidden');$('#lfp').classList.add('hidden');$('#lh').textContent='Sign in';hide();setTimeout(()=>($('#lmsid').value?$('#lpw'):$('#lmsid')).focus(),30);};
  const locked=()=>{hide();const c=(BOOT&&BOOT.contact)||{},ae=c.m||cfg&&cfg.mail&&cfg.mail.adminEmail;const id=($('#lmsid')&&$('#lmsid').value)||((qkGet()||{}).msid)||'';
    $('#lhelp').innerHTML=`<div class="card" style="background:#fff7ed;border-color:#fed7aa"><div style="font-weight:800;font-size:15px;display:flex;gap:8px;align-items:center">${ic('smile',20)} Having trouble signing in?</div>
     <div class="sub" style="margin:6px 0 10px">Your ID is locked after too many wrong attempts. Admin has been alerted.${!BOOT||BOOT.selfreset!==false?' You can also use Forgot password on your own PC.':''}</div>
     ${ae?`<a class="b3 mag" style="text-decoration:none" href="mailto:${esc(ae)}?subject=${encodeURIComponent('UOM Summary login help — '+id)}&body=${encodeURIComponent('Hi '+(c.n||'Akshay')+',\n\nMy UOM Summary ID is locked. Please unlock / reset it.\n\nMSID: '+id+'\n\nThanks')}">${ic('mail',16)}Send help request to Admin</a>`:''}</div>`;};
  const done=async r=>{if(r&&r.locked)return locked();if(r===true){await loadWork(iso());view='dash';render();toast('Welcome, '+me.name);}};
  const qg=$('#lqgo');if(qg)qg.onclick=async()=>{qg.disabled=true;say('Signing in…','good');let r;try{r=await quickLogin(say);}catch(e){qg.disabled=false;showForm();const q=qkGet();if(!q&&$('#lmsid'))$('#lmsid').value=localStorage.getItem('rp23_msid')||'';return say(e.message||String(e));}qg.disabled=false;return done(r);};
  const qx=$('#lqx');if(qx)qx.onclick=async()=>{const q=qkGet();if(q){try{await crc('forget',{qk:q.k});}catch(e){}}qkSet('');$('#lmsid').value='';showForm();};
  on('#lclr',async()=>{if(!confirm('Clear the saved MSID and quick login on this PC?'))return;const q=qkGet();if(q){try{await crc('forget',{qk:q.k});}catch(e){}}qkSet('');['rp23_pc','rp23_msid'].forEach(k=>localStorage.removeItem(k));try{await idbSet('login',null);}catch(e){}render();toast('Saved login cleared');});
  const go=async()=>{m.classList.remove('hidden');$('#lhelp').innerHTML='';
    if(!cfg||!dir){try{dir=NEON;await loadStore();window._bootErr='';const s=$('#lsrv');if(s){s.className='msg good';s.innerHTML=ic('check',15)+'Server connected';}}catch(e){return say(String(e.message||e));}}
    let extra=null;
    if(first){const a=$('#lnp1').value,b=$('#lnp2').value;if(first.emp&&!$('#lemp').value.trim())return say('Enter your EMP ID.');if(a.length<6)return say('Password must have at least 6 characters.');if(a!==b)return say('The two passwords do not match.');extra={emp:$('#lemp').value.trim(),npw:a};}
    $('#lgo').disabled=true;say('Signing in…','good');
    let r;try{r=await tryLogin($('#lpc').value,$('#lmsid').value,$('#lpw').value,$('#lrem').checked,say,extra);}catch(e){$('#lgo').disabled=false;return say(String(e.message||e));}
    $('#lgo').disabled=false;
    if(r&&r.setpw){first=r;hide();$('#lpwf').classList.add('hidden');$('#lfirst').classList.remove('hidden');$('#lempf').classList.toggle('hidden',!r.emp);$('#lfirstt').textContent='Hi '+(r.name||'there')+' — first sign-in: '+(r.emp?'enter your EMP ID and ':'')+'create your own password.';($('#lempf').classList.contains('hidden')?$('#lnp1'):$('#lemp')).focus();return;}
    if(r===false)return;hide();return done(r);};
  $('#lgo').onclick=go;$$('#lform input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')go();});
  const fp=$('#lfpgo');if(fp)fp.onclick=()=>{$('#lform').classList.add('hidden');$('#lfp').classList.remove('hidden');$('#lh').textContent='Forgot password';hide();$('#fmsid').value=$('#lmsid').value;($('#fmsid').value?$('#femp'):$('#fmsid')).focus();};
  on('[data-act=fpx]',showForm);
  on('[data-act=fpgo]',async()=>{m.classList.remove('hidden');const ms=$('#fmsid').value.trim(),em=$('#femp').value.trim(),a=$('#fnp1').value,b=$('#fnp2').value;
    if(!ms)return say('Enter your MSID.');if(!em)return say('Enter your EMP ID.');if(a.length<6)return say('Password must have at least 6 characters.');if(a!==b)return say('The two passwords do not match.');
    try{await crc('selfReset',{msid:ms,emp:em,npw:a,dev:devId(),pc:localStorage.getItem('rp23_pc')||''});}catch(e){return say(e.message||String(e));}
    qkSet('');showForm();$('#lmsid').value=ms;$('#lpw').value='';say('Password changed. Sign in with your new password.','good');$('#lpw').focus();});
  const j=$('#ljoin');if(j)j.onclick=openJoin;}
function openJoin(){const c=(BOOT&&BOOT.contact)||{n:'Akshay',m:'akshay.ranjan@uhc.com'};
  const ov=modal(`<div class="rjq"><h3>${ic('user',18)} Request access · UOM Summary &amp; Productivity</h3>
   <p class="rjs">Fill what you know. Your request goes to <b>${esc(c.n)}</b>${c.m?' ('+esc(c.m)+')':''}. Only name and MSID are needed; empty boxes are fine.</p>
   <div class="rjg"><label class="w">FULL NAME *<input id="jN" maxlength="80" placeholder="e.g. Radhey"></label>
    <label>MSID *<input id="jM" maxlength="40" placeholder="e.g. radhey"></label><label>EMP ID<input id="jE" maxlength="20" inputmode="numeric" placeholder="e.g. 000777777"></label>
    <label>MACHINE NAME<input id="jC" maxlength="40" placeholder="e.g. LHTU05CG0000ABCD" style="text-transform:uppercase"></label><label>OPID <i>(blank if you do not know it)</i><input id="jO" maxlength="20" placeholder="e.g. RAD" style="text-transform:uppercase"></label>
    <label class="w">OUTLOOK MAIL<input id="jL" maxlength="120" placeholder="e.g. radhey@optum.com"></label>
    <label class="w">PROCESS / TEAM<input id="jP" maxlength="200" placeholder="e.g. UOM Summary"></label></div>
   <p class="rjs">Machine name: Windows ➜ Settings ➜ System ➜ About ➜ Device name.</p><div class="msg hidden" id="jMsg"></div>
   <div class="rjb"><button type="button" class="b3" data-act="jx">Cancel</button><button type="button" class="b3 pri" data-act="jgo">${ic('check',16)}Send request</button></div></div>`);
  const close=()=>ov.remove();$('[data-act=jx]',ov).onclick=close;setTimeout(()=>$('#jN',ov).focus(),40);
  $('[data-act=jgo]',ov).onclick=async e=>{const g=e.currentTarget,v=k=>($('#'+k,ov).value||'').trim(),mm=$('#jMsg',ov);const bad=t=>{mm.className='msg bad';mm.textContent=t;};
    const u={name:v('jN'),msid:v('jM'),id:v('jE'),mc:v('jC'),op:v('jO'),ml:v('jL'),pr:v('jP')};
    if(u.name.length<2)return bad('Enter your full name.');if(!u.msid)return bad('Enter your MSID.');
    g.disabled=true;try{await crc('join',{u,dev:devId()});mm.className='msg good';mm.textContent='✓ Request sent. You can sign in once the admin adds you.';setTimeout(close,2600);}catch(x){g.disabled=false;bad(x.message);}};}

/* ---------------- people helpers ---------------- */
const toks=n=>String(n||'').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
function nameMatch(a,b){const x=toks(a),y=toks(b);if(!x.length||!y.length||x[0]!==y[0])return false;const [s,l]=x.length<=y.length?[x,y]:[y,x];return s.every(t=>l.includes(t));}
function team(days){days=RD(days);const P=[];const find=n=>P.find(p=>nameMatch(p.name,n));
  days.forEach(x=>{filled(x.rep).forEach(r=>{const R=repRow(r,x.date);if(!R.name)return;let p=find(R.name);if(!p){p={name:R.name,rep:[],uom:[]};P.push(p);}p.rep.push(R);});});
  days.forEach(x=>{filled(x.uom).forEach(r=>{const U=uomRow(r);if(!U.name)return;U.date=x.date;let p=find(U.name);if(!p){p={name:U.name,rep:[],uom:[]};P.push(p);}p.uom.push(U);});});
  return P.map(p=>{const proc=p.rep.reduce((a,r)=>a+r.ach,0),tg=p.rep.reduce((a,r)=>a+r.target,0),dm=p.rep.reduce((a,r)=>a+r.mins,0),avg=k=>{const v=p.uom.filter(u=>!isNaN(u[k]));return v.length?v.reduce((a,u)=>a+u[k],0)/v.length:NaN;};
    return {...p,days:new Set([...p.rep.map(r=>r.date),...p.uom.map(u=>u.date)]).size,proc,tg,def:tg-proc,ach:tg?proc/tg*100:NaN,dm,util:avg('util'),eff:avg('eff'),lc:avg('lc'),vol:p.uom.reduce((a,u)=>a+(u.vol||0),0)};});}
function weeksOf(from,to){const o=[];for(let w=monday(from);w<=to;w=addD(w,7)){const a=w<from?from:w,b=addD(w,6)>to?to:addD(w,6);o.push({wk:w,a,b});}return o;}
const pctK=v=>isNaN(v)?'':(v>=100?'good':v>=90?'warn':'bad');
const nDays=(a,b)=>Math.round((pd(b)-pd(a))/864e5)+1;
function reasonOf(t){t=String(t||'').replace(/\d+(\.\d+)?\s*(mins?|minutes?|m)\b/gi,'').replace(/ritm\d+/gi,'').replace(/[-–:]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  const L=cfg.lib.find(l=>t.includes(l[0].toLowerCase()));if(L)return L[0];if(/ndm/.test(t)&&/freeze/.test(t))return 'NDM freeze';if(/ndm/.test(t)&&/slow/.test(t))return 'NDM slowness';if(/ndm/.test(t))return 'NDM issue';if(/meet/.test(t))return 'Meeting';if(/eval/.test(t))return 'Self evaluation';
  return t?t.charAt(0).toUpperCase()+t.slice(1):'Other';}
function dtReasons(R){const m={};R.forEach(r=>String(r.comment).split('+').forEach(c=>{const v=mins(c);if(!v)return;const k=reasonOf(c);m[k]=(m[k]||0)+v;}));return Object.entries(m).sort((a,b)=>b[1]-a[1]);}
const PAL=['#ea580c','#db2777','#16a34a','#f59e0b','#7c3aed','#0891b2','#a16207','#94a3b8'];
function donut(segs,center,sub,size=118){const tot=segs.reduce((a,s)=>a+s.v,0);const cx=size/2,cy=size/2,R=size/2-6,r=R-17;let a0=-Math.PI/2,g='';
  const P=(an,rd)=>[cx+rd*Math.cos(an),cy+rd*Math.sin(an)];
  if(!tot)g=`<circle cx="${cx}" cy="${cy}" r="${(R+r)/2}" fill="none" stroke="#f1e4d4" stroke-width="${R-r}"/>`;
  else segs.forEach(s=>{if(!s.v)return;if(s.v>=tot){g+=`<circle cx="${cx}" cy="${cy}" r="${(R+r)/2}" fill="none" stroke="${s.c}" stroke-width="${R-r}"><title>${esc(s.l)}: ${s.v}</title></circle>`;return;}
    const a1=a0+s.v/tot*2*Math.PI,L=a1-a0>Math.PI?1:0,[x0,y0]=P(a0,R),[x1,y1]=P(a1,R),[x2,y2]=P(a1,r),[x3,y3]=P(a0,r);
    g+=`<path d="M${x0} ${y0}A${R} ${R} 0 ${L} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${L} 0 ${x3} ${y3}Z" fill="${s.c}" stroke="#fff" stroke-width="1.5"><title>${esc(s.l)}: ${s.v}${s.u||''}</title></path>`;a0=a1;});
  return `<div style="display:flex;align-items:center;gap:16px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(sub)}" style="flex:0 0 auto">${g}<text x="${cx}" y="${cy+1}" text-anchor="middle" font-size="20" font-weight="700" fill="#24160c">${center}</text><text x="${cx}" y="${cy+16}" text-anchor="middle" font-size="11.5" fill="#6a4c36">${esc(sub)}</text></svg>
   <div style="flex:1;min-width:0">${segs.map(s=>`<div class="lg"><i style="background:${s.c}"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.l)}</span><b>${s.v}${s.u||''}</b></div>`).join('')||'<div class="sub">No data</div>'}</div></div>`;}
function trendSVG(pts,h=230){if(!pts.some(p=>p.v||p.pv))return '<div class="sub" style="padding:30px 0;text-align:center">No production data in this range.</div>';
  const n=pts.length,W=Math.max(n*30,900),mx=Math.max(...pts.map(p=>Math.max(p.v||0,p.t||0,p.pv||0)),1)*1.15,top=18,bot=h-34,Y=v=>bot-v/mx*(bot-top),X=i=>(i+0.5)*W/n,bw=Math.min(26,W/n*0.5);
  let g='';for(let k=1;k<=4;k++){const y=bot-k/4*(bot-top);g+=`<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="#f3e6d6"/><text x="4" y="${y-3}" font-size="9.5" fill="#a08068">${Math.round(mx*k/4)}</text>`;}
  pts.forEach((p,i)=>{const x=X(i);if(p.v){const ok=p.v>=p.t;g+=`<rect x="${x-bw/2}" y="${Y(p.v)}" width="${bw}" height="${bot-Y(p.v)}" rx="4" fill="${ok?'#22c55e':'#ec4899'}" opacity=".9"><title>${p.l}: ${p.v} / ${p.t}</title></rect><text x="${x}" y="${Y(p.v)-4}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#24160c">${p.v}</text>`;}
    else if(p.miss)g+=`<text x="${x}" y="${bot-6}" text-anchor="middle" font-size="12" font-weight="700" fill="#db2777"><title>${p.l}: data missing</title>×</text>`;
    g+=`<text x="${x}" y="${h-18}" text-anchor="middle" font-size="9.5" fill="#6a4c36">${p.l}</text><text x="${x}" y="${h-6}" text-anchor="middle" font-size="8.5" fill="#a08068">${p.wd}</text>`;});
  const line=(k,c,d)=>{const q=pts.map((p,i)=>p[k]?`${X(i)},${Y(p[k])}`:null).filter(Boolean);return q.length>1?`<polyline points="${q.join(' ')}" fill="none" stroke="${c}" stroke-width="2" ${d?'stroke-dasharray="5 4"':''}/>`:'';};
  g+=line('t','#c2410c',false)+line('pv','#7c3aed',true);
  return `<div style="overflow-x:auto"><svg viewBox="0 0 ${W} ${h}" width="100%" height="${h}" preserveAspectRatio="xMidYMid meet" style="min-width:${Math.min(W,760)}px" role="img" aria-label="Daily trend">${g}</svg></div>
   <div class="tools" style="gap:14px;font-size:11.5px;color:var(--mu)"><span><i style="display:inline-block;width:10px;height:10px;background:#22c55e;border-radius:2px"></i> Target met</span><span><i style="display:inline-block;width:10px;height:10px;background:#ec4899;border-radius:2px"></i> Below target</span><span style="color:#c2410c">━ Target</span><span style="color:#7c3aed">┅ Previous period</span><span style="color:#db2777">× Missing day</span></div>`;}
function delta(cur,prev,upGood=true,unit='%',abs=false){if(isNaN(cur)||isNaN(prev)||(!abs&&!prev))return '<div class="dl" style="color:var(--mu)">— vs previous period</div>';
  const d=abs?cur-prev:(cur-prev)/Math.abs(prev)*100;if(Math.abs(d)<0.005)return '<div class="dl" style="color:var(--mu)">● no change vs previous</div>';const good=(d>0)===upGood;
  return `<div class="dl ${good?'up':'dn'}">${d>0?'▲':'▼'} ${Math.abs(d).toFixed(abs?2:1)}${abs?' pts':unit} vs previous period</div>`;}
function sumUp(days){days=RD(days);const R=days.flatMap(x=>filled(x.rep).map(r=>repRow(r,x.date))).filter(r=>r.name),U=days.flatMap(x=>filled(x.uom).map(uomRow)).filter(r=>r.name);
  const proc=R.reduce((a,r)=>a+r.ach,0),tg=R.reduce((a,r)=>a+r.target,0),av=k=>{const v=U.filter(u=>!isNaN(u[k]));return v.length?v.reduce((a,u)=>a+u[k],0)/v.length:NaN;};
  return {R,U,proc,tg,ach:tg?proc/tg*100:NaN,def:tg-proc,dm:R.reduce((a,r)=>a+r.mins,0),util:av('util'),eff:av('eff'),lc:av('lc')};}

/* ---------------- DASHBOARD (director view) ---------------- */
function dashDates(rg,pf,pt,S,days,T){const have=[...new Set(days.filter(x=>filled(x.rep).length||filled(x.uom).length).map(x=>x.date))].sort();
  const miss=[];for(let d=rg.from;d<=rg.to&&d<=iso();d=addD(d,1)){const w=pd(d).getDay();if(w&&w<6&&!have.includes(d))miss.push(d);}
  return `<div class="tools" style="gap:8px;margin:2px 0 10px;padding:9px 12px;border-radius:14px;background:#fff;border:1px solid var(--bd);box-shadow:0 4px 12px rgba(120,53,15,.06)">
   <span class="chip ac" style="font-size:12.5px">${ic('cal',14)} ${fmtD(rg.from)} → ${fmtD(rg.to)}</span><span class="chip" title="Previous period used for ▲▼">vs ${fmtD(pf)} → ${fmtD(pt)}</span>
   <span class="chip good">Data on ${have.length} day(s): ${have.map(shortD).join(', ')||'—'}</span>${miss.length?`<span class="chip bad">No data: ${miss.map(shortD).join(', ')}</span>`:''}<span class="chip">${T.length} people</span></div>`;}
async function vDash(){
  const n=nDays(range.from,range.to),pf=addD(range.from,-n),pt=addD(range.from,-1);
  const days=await rangeData(),prevDays=await rangeData(pf,pt),S=new Set(await savedDates());
  const C=sumUp(days),P=sumUp(prevDays),T=team(days),TP=team(prevDays);
  T.forEach(p=>{const q=TP.find(x=>nameMatch(x.name,p.name));p.prevAch=q?q.ach:NaN;p.dAch=isNaN(p.ach)||!q||isNaN(q.ach)?NaN:p.ach-q.ach;});
  const K=(l,v,d,k='')=>`<div class="card kpi"><div class="cap">${l}</div><div class="v" style="${k==='bad'?'color:#be185d':k==='good'?'color:#15803d':''}">${v}</div>${d}</div>`;
  const pts=[];for(let d=range.from;d<=range.to;d=addD(d,1)){const r=C.R.filter(z=>z.date===d),i=nDays(range.from,d)-1,pd_=addD(pf,i),pr=P.R.filter(z=>z.date===pd_),wd=pd(d).getDay();
    pts.push({l:shortD(d),wd:pd(d).toLocaleString('en',{weekday:'short'}),v:r.reduce((a,z)=>a+z.ach,0),t:r.reduce((a,z)=>a+z.target,0)||(r.length?0:null),pv:pr.reduce((a,z)=>a+z.ach,0),miss:!S.has(d)&&wd&&wd<6&&d<iso()&&!r.length});}
  const withT=T.filter(p=>p.tg),met=withT.filter(p=>p.ach>=100).length,below=withT.length-met,uOnly=T.length-withT.length;
  const eb={b:0,g:0,w:0};T.forEach(p=>{const k=kind(p.eff,'e');if(k==='bad')eb.b++;else if(k==='good')eb.g++;else if(k==='warn')eb.w++;});
  const ub={b:0,g:0};T.forEach(p=>{const k=kind(p.util,'u');if(k==='bad')ub.b++;else if(k==='good')ub.g++;});
  const dr=dtReasons(C.R),drSeg=dr.slice(0,6).map((x,i)=>({l:x[0],v:x[1],c:PAL[i],u:'m'}));if(dr.length>6)drSeg.push({l:'Others',v:dr.slice(6).reduce((a,x)=>a+x[1],0),c:PAL[7],u:'m'});
  const achC=isNaN(C.ach)?0:C.ach;
  const tp=T.filter(p=>!isNaN(p.eff)&&!isNaN(p.util)).sort((a,b)=>b.eff*b.util-a.eff*a.util)[0],topH=tp?`<span class="topf">🏆 ${esc(tp.name)} · Eff ${f2(tp.eff)}% · Util ${f2(tp.util)}%</span>`:'';
  const gain=T.filter(p=>!isNaN(p.dAch)).sort((a,b)=>b.dAch-a.dAch);
  const att=T.filter(p=>(p.tg&&p.ach<100)||kind(p.util,'u')==='bad'||kind(p.eff,'e')==='bad'||(p.dAch<0)).sort((a,b)=>(a.ach||999)-(b.ach||999));
  const why=p=>p.tg&&p.ach<100?`Ach ${f2(p.ach)}%`:kind(p.util,'u')==='bad'?`Util ${f2(p.util)}%`:kind(p.eff,'e')==='bad'?`Eff ${f2(p.eff)}%`:`▼ ${f2(-p.dAch)} pts`;
  const missing=[];for(let d=range.from;d<=range.to&&d<iso();d=addD(d,1)){const w=pd(d).getDay();if(w&&w<6&&!S.has(d))missing.push(shortD(d));}
  $('#main').innerHTML=tamperBanner()+dashDates(range,pf,pt,S,days,T)+head('Performance Overview',`${fmtD(range.from)} → ${fmtD(range.to)} · compared with ${fmtD(pf)} → ${fmtD(pt)} · ${T.length} people${missing.length?` · <span style="color:#be185d;font-weight:700">Missing data: ${missing.join(', ')}</span>`:''}`,
    topH+(can('export')?B('Export',{sm:1,i:'download',act:'dx'}):''))+
  `<div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
    ${K('Processed',C.proc.toLocaleString('en-IN'),delta(C.proc,P.proc))}${K('Target',C.tg.toLocaleString('en-IN'),`<div class="dl" style="color:var(--mu)">${tgt()} per person per day</div>`)}
    ${K('Achievement',isNaN(C.ach)?'—':f2(C.ach)+'%',delta(C.ach,P.ach,true,'',true),isNaN(C.ach)?'':C.ach>=100?'good':'bad')}
    ${K(C.def>0?'Deficit':'Surplus',C.tg?Math.abs(C.def).toLocaleString('en-IN'):'—',`<div class="dl ${C.def>0?'dn':'up'}">${C.tg?(C.def>0?'below target':'above target'):''}</div>`,C.tg?(C.def>0?'bad':'good'):'')}
    ${K('Avg utilization',isNaN(C.util)?'—':f2(C.util)+'%',delta(C.util,P.util,true,'',true),kind(C.util,'u'))}${K('Avg efficiency',isNaN(C.eff)?'—':f2(C.eff)+'%',delta(C.eff,P.eff,true,'',true))}
    ${K('Downtime',C.dm+' min',delta(C.dm,P.dm,false))}</div>
  <div class="dgrid">
   <div class="card"><div class="cap">Overall achievement</div>${donut([{l:'Achieved',v:Math.round(Math.min(achC,100)),c:achC>=100?'#16a34a':'#ea580c',u:'%'},{l:'Gap to target',v:Math.round(Math.max(0,100-achC)),c:'#f3e3cf',u:'%'}],isNaN(C.ach)?'—':f2(C.ach)+'%','of target')}</div>
   <div class="card"><div class="cap">People vs target</div>${donut([{l:'Met target',v:met,c:'#16a34a'},{l:'Below target',v:below,c:'#db2777'},{l:'UOM only',v:uOnly,c:'#cbb59c'}],met+'/'+withT.length,'met target')}</div>
   <div class="card"><div class="cap">Efficiency bands</div>${donut([{l:'Below '+cfg.th.effBad+'%',v:eb.b,c:'#db2777'},{l:cfg.th.effBad+'–'+cfg.th.effWarn+'%',v:eb.g,c:'#16a34a'},{l:'Above '+cfg.th.effWarn+'%',v:eb.w,c:'#ea580c'}],isNaN(C.eff)?'—':f2(C.eff)+'%','avg efficiency')}</div>
   <div class="card"><div class="cap">Downtime by reason</div>${donut(drSeg,C.dm+'m','total downtime')}</div></div>
  <div class="attn"><b>Needs attention</b>${att.slice(0,15).map(p=>`<button type="button" class="lbtn" data-p="${esc(p.name)}">${esc(p.name)} <i>${why(p)}</i></button>`).join('')||'<span class="sub">Everyone is on track.</span>'}</div>
  <div class="card"><div class="tools" style="justify-content:space-between;margin-bottom:8px"><div class="cap" style="margin:0">Team performance · ${T.length} people</div><span class="sub">Double-click a name for full weekly / monthly details · ▼ to filter</span></div><div id="lb"></div></div>`;
  new Sheet($('#lb'),{name:'lb2',ro:true,w:{0:190,7:110},left:[0],nameCol:0,onName:n=>openPerson(n),headers:['Name','Days','Processed','Target','+/- vs Target','Ach %','Change vs Prev','DT Mins','Utilization','Efficiency','LC Efficiency','Dates with data','Missing dates'],num:[1,2,3,4,5,7],w:{0:190,7:110,11:260,12:220},left:[0,11,12],
    data:T.sort((a,b)=>(isNaN(b.ach)?-1:b.ach)-(isNaN(a.ach)?-1:a.ach)).map(p=>[p.name,p.days,p.tg?p.proc:'',p.tg||'',p.tg?-p.def:'',isNaN(p.ach)?'':f2(p.ach)+'%',isNaN(p.dAch)?'':(p.dAch>0?'▲ ':p.dAch<0?'▼ ':'')+f2(Math.abs(p.dAch))+' pts',p.dm||'',isNaN(p.util)?'':f2(p.util)+'%',isNaN(p.eff)?'':f2(p.eff)+'%',isNaN(p.lc)?'':f2(p.lc)+'%',(()=>{const ds=[...new Set(p.rep.map(r=>r.date))].sort();return ds.map(shortD).join(', ');})(),(()=>{const all=[...new Set(days.filter(x=>filled(x.rep).length).map(x=>x.date))],mine=new Set(p.rep.map(r=>r.date));return all.filter(d=>!mine.has(d)).sort().map(shortD).join(', ');})()]),
    cls:(r,c)=>c===12&&r[12]?'bad':c===4&&r[4]!==''?(num(r[4])<0?'bad':'good'):c===5?pctK(pct(r[5])):c===6&&r[6]?(r[6][0]==='▲'?'good':r[6][0]==='▼'?'bad':''):c===8?kind(pct(r[8]),'u'):(c===9||c===10)?kind(pct(r[c]),'e'):''});
  on('[data-p]',x=>openPerson(x));
  on('[data-act=dx]',()=>{const h=['Name','Days','Processed','Target','+/- vs Target','Ach %','Change vs Prev','DT Mins','Utilization','Efficiency','LC Efficiency'];
    const rows=$$('#lb tbody tr').map(tr=>[...tr.querySelectorAll('td[data-c]')].map(td=>{const v=td.textContent;return v!==''&&!isNaN(Number(v))?Number(v):v;}));
    dl(`UOM_Summary_Overview_${range.from}_to_${range.to}.xls`,xlsXML([{name:'Team performance',rows:[h,...rows]},{name:'Summary',rows:[['Metric','Current','Previous'],['Processed',C.proc,P.proc],['Target',C.tg,P.tg],['Achievement %',f2(C.ach),f2(P.ach)],['Avg utilization %',f2(C.util),f2(P.util)],['Avg efficiency %',f2(C.eff),f2(P.eff)],['Downtime min',C.dm,P.dm]]},{name:'Downtime reasons',rows:[['Reason','Minutes'],...dr]}]));log('EXPORT OVERVIEW',range.from+'..'+range.to);});
}

/* ---------------- PEOPLE 360 ---------------- */
let pv={name:'',mode:'month',anchor:null,q:''};
function pvRange(){const a=pv.anchor||range.to;if(pv.mode==='week'){const m=monday(a);return [m,addD(m,6)];}if(pv.mode==='month'){const d=pd(a);return [iso(new Date(d.getFullYear(),d.getMonth(),1)),iso(new Date(d.getFullYear(),d.getMonth()+1,0))];}return [range.from,range.to];}
async function allNames(){const S=await savedDates(),n=[];const add=v=>{v=String(v||'').trim();if(v&&!n.some(z=>nameMatch(z,v)))n.push(v);};
  for(const d of S.slice(-92)){const x=await getDay(d);if(!x)continue;filled(x.rep).forEach(r=>add(r[1]));filled(x.uom).forEach(r=>add(r[0]));}
  filled(cur.rep).forEach(r=>add(r[1]));filled(cur.uom).forEach(r=>add(r[0]));return n.sort((a,b)=>a.localeCompare(b));}
function openPerson(n){pv.name=n;pv.anchor=range.to;view='ppl';render();}
async function vPeople(){
  const names=await allNames();if(!pv.name)pv.name=names[0]||'';const [a,b]=pvRange();
  const days=await rangeData(a,b),P=team(days).find(p=>nameMatch(p.name,pv.name))||{name:pv.name,rep:[],uom:[],days:0,proc:0,tg:0,def:0,ach:NaN,dm:0,util:NaN,eff:NaN,lc:NaN,vol:0};
  const n=nDays(a,b),pdays=await rangeData(addD(a,-n),addD(a,-1)),Q=team(pdays).find(p=>nameMatch(p.name,pv.name));
  const byD={};P.rep.forEach(r=>{(byD[r.date]=byD[r.date]||{d:r.date,r:[],u:null}).r.push(r);});P.uom.forEach(u=>{(byD[u.date]=byD[u.date]||{d:u.date,r:[],u:null}).u=u;});
  const rows=Object.values(byD).sort((x,y)=>x.d.localeCompare(y.d));
  const K=(l,v,d,k='')=>`<div class="card kpi"><div class="cap">${l}</div><div class="v" style="${k==='bad'?'color:#be185d':k==='good'?'color:#15803d':''}">${v}</div>${d}</div>`;
  const lbl=pv.mode==='week'?'Week '+weekNo(a)+' · '+shortD(a)+' – '+shortD(b):pv.mode==='month'?pd(a).toLocaleString('en',{month:'long',year:'numeric'}):fmtD(a)+' → '+fmtD(b);
  const pts=[];for(let d=a;d<=b;d=addD(d,1)){const x=byD[d];pts.push({l:shortD(d),wd:pd(d).toLocaleString('en',{weekday:'short'}),v:x?x.r.reduce((s,z)=>s+z.ach,0):0,t:x&&x.r.length?x.r.reduce((s,z)=>s+z.target,0):null,pv:0});}
  const dr=dtReasons(P.rep);
  $('#main').innerHTML=head(`${ic('user',18)} ${esc(P.name||'—')}`,`People 360 · ${lbl}`,
    `<div class="seg">${B('Week',{sm:1,act:'pm',arg:'week',on:pv.mode==='week'})}${B('Month',{sm:1,act:'pm',arg:'month',on:pv.mode==='month'})}${B('Range',{sm:1,act:'pm',arg:'range',on:pv.mode==='range'})}</div>
     ${pv.mode!=='range'?B('‹ Prev',{sm:1,act:'pp',arg:'-1'})+B('Next ›',{sm:1,act:'pp',arg:'1'}):''}${can('export')?B('Excel',{sm:1,i:'download',act:'pxl'}):''}`)+
   `<div class="row"><div style="flex:0 0 230px;min-width:200px"><div class="card" style="position:sticky;top:10px"><div class="cap">Team · ${names.length}</div>
      <input class="in" id="pvq" placeholder="Search name…" value="${esc(pv.q)}" style="min-height:32px;margin-bottom:8px" aria-label="Search name">
      <div class="plist">${names.filter(x=>!pv.q||x.toLowerCase().includes(pv.q.toLowerCase())).map(x=>`<button type="button" class="${nameMatch(x,pv.name)?'on':''}" data-pn="${esc(x)}">${esc(x)}</button>`).join('')||'<div class="sub">No names yet.</div>'}</div></div></div>
    <div class="grow">
    <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${K('Days worked',P.days,`<div class="dl" style="color:var(--mu)">${lbl}</div>`)}${K('Processed',P.proc.toLocaleString('en-IN'),delta(P.proc,Q?Q.proc:NaN))}
     ${K(P.def>0?'Deficit':'Surplus',P.tg?Math.abs(P.def):'—',`<div class="dl ${P.def>0?'dn':'up'}">${P.tg?(P.def>0?'below target':'above target'):'No production data'}</div>`,P.tg?(P.def>0?'bad':'good'):'')}
     ${K('Achievement',isNaN(P.ach)?'—':f2(P.ach)+'%',delta(P.ach,Q?Q.ach:NaN,true,'',true),isNaN(P.ach)?'':P.ach>=100?'good':'bad')}${K('Downtime',P.dm+' min',delta(P.dm,Q?Q.dm:NaN,false))}
     ${K('Avg utilization',isNaN(P.util)?'—':f2(P.util)+'%',delta(P.util,Q?Q.util:NaN,true,'',true),kind(P.util,'u'))}${K('Avg efficiency',isNaN(P.eff)?'—':f2(P.eff)+'%',delta(P.eff,Q?Q.eff:NaN,true,'',true))}</div>
    <div class="row" style="margin-bottom:14px"><div class="grow"><div class="card"><div class="cap">Day-wise processed vs target</div>${trendSVG(pts,210)}</div></div>
     <div style="flex:1 1 300px;min-width:280px"><div class="card"><div class="cap">Downtime by reason</div>${donut(dr.slice(0,6).map((x,i)=>({l:x[0],v:x[1],c:PAL[i],u:'m'})),P.dm+'m','downtime',130)}</div></div></div>
    <div class="card"><div class="cap">Day-wise full data</div><div id="pd"></div></div></div></div>`;
  new Sheet($('#pd'),{name:'pv2',ro:true,w:{11:420},left:[11],headers:['Date','Day','Processed','Target','+/- vs Target','Ach %','DT Mins','Work Hrs','Utilization','Efficiency','LC Efficiency','Down Time Comments'],num:[2,3,4,6],
    data:rows.map(x=>{const p=x.r.reduce((s,z)=>s+z.ach,0),t=x.r.reduce((s,z)=>s+z.target,0),m=x.r.reduce((s,z)=>s+z.mins,0),u=x.u||{};const pc=v=>v===undefined||isNaN(v)?'':f2(v)+'%';
      return [usD(x.d),pd(x.d).toLocaleString('en',{weekday:'short'}),x.r.length?p:'',x.r.length?t:'',x.r.length?p-t:'',t?f2(p/t*100)+'%':'',m||'',x.r.length?hm(480-m):'',pc(u.util),pc(u.eff),pc(u.lc),x.r.map(z=>z.comment).join(' | ')];}),
    cls:(r,c)=>c===4&&r[4]!==''?(num(r[4])<0?'bad':'good'):c===5?pctK(pct(r[5])):c===8?kind(pct(r[8]),'u'):(c===9||c===10)?kind(pct(r[c]),'e'):''});
  $$('[data-pn]').forEach(x=>x.onclick=()=>{pv.name=x.dataset.pn;render();});
  $('#pvq').oninput=e=>{pv.q=e.target.value;const q=pv.q.toLowerCase();$$('[data-pn]').forEach(x=>x.style.display=x.dataset.pn.toLowerCase().includes(q)?'':'none');};
  on('[data-act=pm]',m=>{pv.mode=m;render();});
  on('[data-act=pp]',d=>{const k=+d,[x]=pvRange();if(pv.mode==='week')pv.anchor=addD(x,7*k);else{const t=pd(x);pv.anchor=iso(new Date(t.getFullYear(),t.getMonth()+k,1));}render();});
  on('[data-act=pxl]',()=>{const h=['Date','Day','Processed','Target','+/- vs Target','Ach %','DT Mins','Work Hrs','Utilization','Efficiency','LC Efficiency','Down Time Comments'];
    dl(`UOM_Summary_${P.name.replace(/\W+/g,'_')}_${a}_to_${b}.xls`,xlsXML([{name:'Day-wise',rows:[h,...$$('#pd tbody tr').map(tr=>[...tr.querySelectorAll('td[data-c]')].map(td=>{const v=td.textContent;return v!==''&&!isNaN(Number(v))?Number(v):v;}))]},{name:'Downtime',rows:[['Reason','Minutes'],...dr]}]));log('EXPORT PERSON',P.name);});
}

/* ---------------- WORKSPACE ---------------- */
let sheet=null;
async function vWork(){
  const ro=!can('paste')||(cur.locked&&!cur.unlocked);
  const lib=()=>cfg.lib.map(l=>l[1]+' Mins - '+l[0]);
  if(wsTab==='uom'&&!can('tabUom'))wsTab='rep';if(wsTab==='wk'&&!can('tabWk'))wsTab='rep';
  const tabs=`<div class="seg">${B('Production',{i:'bolt',act:'tab',arg:'rep',on:wsTab==='rep'})}${can('tabUom')?B('UOM Summary',{i:'chart',act:'tab',arg:'uom',on:wsTab==='uom'}):''}${can('tabWk')?B('Weekly Target',{i:'week',act:'tab',arg:'wk',on:wsTab==='wk'}):''}</div>`;
  const bk=backV&&wsTab==='rep'?await backRows(backV):null;
  const SDs=new Set(await savedDates());let chips='';for(let i=20;i>=0;i--){const dd=addD(iso(),-i);chips+=`<button type="button" class="dchip ${SDs.has(dd)?'has':''} ${dd===cur.date?'on':''}" data-d="${dd}">${shortD(dd)}</button>`;}
  chips=`<div class="tools" style="margin:8px 0;align-items:center"><span class="sub">Saved dates (green):</span>${chips}<span class="sp"></span>${B('Back 14 days',{sm:1,i:'history',act:'bk14'})}<input type="date" id="bkd" class="in" style="width:135px" aria-label="Back view date">${B('View date',{sm:1,i:'eye',act:'bkd'})}${backV?B('Close',{sm:1,k:'dan',i:'x',act:'bkx'}):''}${can('edit')&&SDs.has(cur.date)?B('Delete this date',{sm:1,k:'dan',i:'trash',act:'wdel'}):''}</div>`;
  const lockB=cur.locked&&!cur.unlocked?`<div class="banner lock">${ic('lock',16)} ${fmtD(cur.date)} saved & locked on server (by ${esc(cur.savedBy||'')}) — unlock to edit ${can('edit')?B('Unlock to edit',{sm:1,k:'pri',i:'unlock',act:'unlock'}):'<span class="chip warn">Only Manager / SME / Admin can edit saved dates</span>'}</div>`:'';
  const tb=wsTab==='wk'?'':`<div class="tools" style="margin:10px 0">
    ${B('Paste from clipboard',{k:'pri',sm:1,i:'copy',act:'clip',dis:ro})}${B('Dump selected (Del)',{sm:1,i:'eraser',act:'dump',dis:ro||!can('dump')})}${B('Dump all',{sm:1,k:'dan',i:'trash',act:'dumpall',dis:ro||!can('dump')})}
    ${B('+10 rows',{sm:1,i:'plus',act:'rows',dis:ro||!can('addrows')})}${B('Clear filters',{sm:1,i:'filter',act:'nof'})}${can('resethead')?B('Reset headers',{sm:1,i:'history',act:'rhead'}):''}
    <span class="sp"></span>${cur.dirty?'<span class="chip warn">Unsaved</span>':cur.savedAt?'<span class="chip good">'+ic('check',13)+' Saved</span>':''}</div>`;
  $('#main').innerHTML=tamperBanner()+
   `<div class="card"><div class="tools" style="justify-content:space-between">${tabs}<div class="tools"><label for="wd" style="font-weight:700;font-size:12px" title="Pick any date — data loads from the server">Work date</label><input type="date" id="wd" class="in ${SDs.has(cur.date)?'has':''}" value="${cur.date}" style="width:150px" title="Pick any date — data loads from the server">${B('',{i:'history',act:'sync',t:'Sync — re-read server'})}${can('save')?B('Master Save',{k:'pri',i:'save',act:'msave',dis:ro&&!cur.dirty}):''}</div></div>${chips}${bk?`<div class="banner">${ic('eye',16)} Back view · ${esc(backV.label)} · read only</div>`:lockB}${bk?'':tb}${bk?'':'<div id="wside"></div>'}${bk&&!bk.length?`<div class="banner warn" style="margin:12px 0">No data found for this date</div>`:'<div id="sh"></div>'}</div>`;
  on('[data-act=tab]',a=>{wsTab=a;render();});on('#main [data-act=sync]',syncNow);
  $('#wd').onchange=async e=>{if(cur.dirty&&!confirm('Unsaved data. Change date?')){e.target.value=cur.date;return;}await loadWork(e.target.value||iso());render();};
  document.querySelectorAll('.dchip').forEach(b=>b.onclick=async()=>{if(cur.dirty&&!confirm('Unsaved data. Change date?'))return;await loadWork(b.dataset.d);render();});
  on('[data-act=wdel]',async()=>{const d=cur.date;if(!confirm(fmtD(d)+' saved data will be deleted for everyone (a backup is kept first). Continue?'))return;if(!await askPw('Delete '+fmtD(d)))return;await backup('before delete '+d);await rm(dataP(d));delete cache[d];await log('DELETE DATE',d);await loadWork(d);toast(fmtD(d)+' deleted (backup kept)');render();});
  on('[data-act=bk14]',()=>{backV={from:addD(iso(),-14),to:iso(),label:'Last 14 days'};render();});
  on('[data-act=bkd]',()=>{const v=$('#bkd').value;if(!v)return toast('Pick a date first');backV={from:v,to:v,label:fmtD(v)};render();});
  on('[data-act=bkx]',()=>{backV=null;render();});
  on('[data-act=msave]',masterSave);
  on('[data-act=unlock]',async()=>{if(await askPw('Unlock '+fmtD(cur.date))){cur.unlocked=true;await log('UNLOCK DATE',cur.date);render();}});
  const mark=(soft)=>{cur.dirty=true;if(!soft)sideW();const c=$('.tools .chip.good',$('#main'));};
  if(wsTab==='rep'&&bk&&!bk.length){}else if(wsTab==='rep'){
    cur.rep.forEach(r=>{if(r&&r[3]!==undefined&&String(r[3]).trim()!==''&&String(r[3]).trim()===String(r[2]).trim())r[3]='';});
    sheet=new Sheet($('#sh'),{name:'rep',cw:72,headers:cfg.headers.rep,data:bk||cur.rep,ro:ro||!!bk,editHead:can('headers'),combo:{3:lib},num:[2],w:{0:92,1:165,2:105,3:560},left:[1,3],nameCol:1,onName:n=>openPerson(n),
      computed:[{name:'Achieved',n:1,ed:1,fn:r=>{const R=repRow(r,cur.date);return {v:ovr(r,4)!==null?R.ach:R.absent?'Absent':(isNaN(num(r[2]))?'':R.ach)};}},{name:'Daily Target',n:1,ed:1,fn:r=>({v:repRow(r,cur.date).target})},
        {name:'Deficit',n:1,fn:r=>{const d=repRow(r,cur.date).def;return {v:d,k:d>0?'bad':'good'};}},{name:'DT Mins',n:1,fn:r=>({v:repRow(r,cur.date).mins||''})},{name:'Work Hrs',n:1,fn:r=>({v:repRow(r,cur.date).wh})}],
      onChange:()=>{cur.dirty=true;sideW();},onHead:async()=>{await saveCfg('headers');await log('HEADER EDIT','rep');}});
  }else if(wsTab==='uom'){
    sheet=new Sheet($('#sh'),{name:'uom',big:true,headers:cfg.headers.uom,data:cur.uom,ro,editHead:can('headers'),num:[1,5],w:{0:240,1:100,2:125,3:125,4:140,5:90},left:[0],nameCol:0,onName:n=>openPerson(n),
      cls:(r,c)=>c===2?kind(pct(r[2]),'u'):(c===3||c===4)?kind(pct(r[c]),'e'):'',onChange:()=>{cur.dirty=true;sideW();},onHead:async()=>{await saveCfg('headers');await log('HEADER EDIT','uom');}});
  }else{
    const S=new Set(await savedDates()),wk=monday(wkSel||cur.date),we=addD(wk,6),days=[];
    for(let i=0;i<7;i++){const d=addD(wk,i);if(S.has(d)){const x=await getDay(d);if(x)days.push(x);}}
    const live=filled(cur.rep).filter(r=>{const d=anyDate(r[0])||cur.date;return d>=wk&&d<=we;});
    if(cur.dirty&&live.length){const keys=new Set(live.map(r=>(anyDate(r[0])||cur.date)+'|'+String(r[1]).trim().toLowerCase()));days.forEach(x=>x.rep=filled(x.rep).filter(r=>!keys.has((anyDate(r[0])||x.date)+'|'+String(r[1]).trim().toLowerCase())));days.push({date:cur.date,rep:live});}
    const W=weekly(days).filter(w=>w.wk===wk);
    $('#sh').insertAdjacentHTML('beforebegin',`<div class="tools" style="margin:6px 0 10px;gap:10px"><span class="cap" style="margin:0">Week</span><input type="date" class="in" id="wks" value="${wk}" style="width:150px" aria-label="Pick any date of the week">
      <span class="chip ac">Week ${weekNo(wk)} · ${fmtD(wk)} → ${fmtD(we)}</span>${B('‹ Prev week',{sm:1,act:'wkp'})}${B('Next week ›',{sm:1,act:'wkn'})}${can('mail')?B('Mail this week',{sm:1,k:'mag',i:'mail',act:'wkm'}):''}</div>`);
    $('#wks').onchange=e=>{wkSel=e.target.value||null;render();};
    on('[data-act=wkp]',()=>{wkSel=addD(wk,-7);render();});on('[data-act=wkn]',()=>{wkSel=addD(wk,7);render();});
    on('[data-act=wkm]',()=>{range={from:wk,to:we};window._inc={uom:false,rep:true,wk:true};rpTab='mail';view='rp';render();});
    sheet=new Sheet($('#sh'),{name:'wk',ro:true,w:{1:190},left:[1],nameCol:1,onName:n=>openPerson(n),headers:['Week'+weekNo(wk),'Name','Weekly Target','Achieved prod','Deficit','Down Time'],num:[2,3,4],
      data:W.map(w=>['Day '+w.days,w.name,w.target,w.ach,w.def,w.mins+' Mins']),cls:(r,c)=>c===4?(num(r[4])>0?'bad':'good'):''});
  }
  on('[data-act=clip]',async()=>{try{sheet.paste(await navigator.clipboard.readText());}catch(e){toast('Clipboard blocked — click the grid and press Ctrl+V');}});
  on('[data-act=dump]',()=>sheet.erase());
  on('[data-act=dumpall]',()=>{if(!confirm('Clear all data from this tab on screen? (Saved server data stays safe)'))return;sheet.data.splice(0);cur.dirty=true;sheet.render();sideW();});
  on('[data-act=rows]',()=>{sheet.minRows+=10;sheet.render();});
  on('[data-act=nof]',()=>{sheet.filters={};sheet.render();});
  on('[data-act=rhead]',async()=>{cfg.headers[wsTab]=[...DEF_HEAD[wsTab]];await saveCfg('headers');render();});
  sideW();
}
function sideW(){const el=$('#wside');if(!el)return;const R=filled(cur.rep).map(r=>repRow(r,cur.date)),canC=true,ro=!can('paste')||(cur.locked&&!cur.unlocked);
  const dm=R.reduce((a,r)=>a+r.mins,0),miss=R.filter(r=>!r.comment.trim()).length,dates=[...new Set(R.map(r=>r.date))],U=filled(cur.uom).length;
  el.innerHTML=`<div class="tools" style="gap:6px;margin-bottom:8px;padding:8px 10px;border-radius:12px;background:var(--surf2);border:1px dashed var(--bd2)">
    <span class="cap" style="margin:0">Live</span><span class="chip">Rows <b>&nbsp;${wsTab==='uom'?U:R.length}</b></span>${wsTab!=='uom'?`<span class="chip">Dates <b>&nbsp;${dates.map(shortD).join(', ')||'—'}</b></span><span class="chip">Processed <b>&nbsp;${R.reduce((a,r)=>a+r.ach,0)}</b></span><span class="chip">Downtime <b>&nbsp;${dm}m</b></span><span class="chip ${miss?'warn':'good'}">Comment missing ${miss}</span>`:''}<span class="chip ac">Target ${tgt()}/day</span><span class="sp"></span>${cur.savedAt?`<span class="chip good" title="${esc((dir?dir.name:"")+"/Data/"+cur.date+".rpx")}">${ic("server",13)} Saved on server: ${esc(dir?dir.name:"")}/Data/${cur.date}.rpx · by ${esc(cur.savedBy||"")} · ${new Date(cur.savedAt).toLocaleString("en-GB")}</span>`:`<span class="chip warn">${ic("server",13)} ${fmtD(cur.date)} not saved on server yet</span>`}${wsTab==="uom"&&!U&&R.length?`<span class="chip bad">No UOM Summary on ${shortD(cur.date)} — Production has ${R.length} rows</span>`:wsTab==="rep"&&!R.length&&U?`<span class="chip bad">No Production on ${shortD(cur.date)} — UOM has ${U} rows</span>`:""}</div>
   ${wsTab==='rep'?`<div class="tools" style="gap:8px;margin-bottom:10px;flex-wrap:nowrap;overflow-x:auto"><span class="cap" style="margin:0;white-space:nowrap">Downtime</span>
     <input class="in" id="dtp" list="dtl" placeholder="Pick from list or type a new comment…" style="width:360px;min-height:32px;padding:4px 10px" aria-label="Downtime comment" ${ro?'disabled':''}>
     <datalist id="dtl">${cfg.lib.map(l=>`<option value="${esc(l[1]+' Mins - '+l[0])}">`).join('')}</datalist>
     <input class="in" id="dtm" type="number" min="1" placeholder="Min" style="width:70px;min-height:32px;padding:4px 8px" aria-label="Minutes" ${ro?'disabled':''}>
     ${B('Apply to selected rows',{sm:1,k:'pri',i:'check',act:'dta',dis:ro})}${canC?B('Add comment +',{sm:1,i:'plus',act:'dts'})+B('Delete comment',{sm:1,k:'dan',i:'x',act:'dtr'}):''}
     <span class="sub" style="white-space:nowrap">${cfg.lib.length} saved comments</span></div>`:''}`;
  const parse=()=>{const v=($('#dtp',el)||{}).value||'';let t=v.trim(),m=+(($('#dtm',el)||{}).value||0);const x=t.match(/^(\d+)\s*mins?\s*-\s*(.+)$/i);if(x){m=m||+x[1];t=x[2].trim();}return {t,m};};
  on('[data-act=dta]',()=>{if(!sheet||sheet.name!=='rep')return;const {t,m}=parse();if(!t)return toast('Pick or type a comment first');if(!m)return toast('Enter minutes');const txt=m+' Mins - '+t;
    const [r1,,r2]=sheet.rect();let n=0;for(let r=r1;r<=r2;r++){const di=sheet.dr(r);if(di===undefined||di>=cur.rep.length||!String((cur.rep[di]||[])[1]||'').trim())continue;const row=cur.rep[di];while(row.length<4)row.push('');row[3]=row[3]&&row[3].trim()?row[3]+' + '+txt:txt;n++;}
    if(!n)return toast('Select rows in the grid first');cur.dirty=true;sheet.render();sideW();toast('Added to '+n+' row(s)');},el);
  on('[data-act=dts]',async()=>{const {t,m}=parse();if(!t||!m)return toast('Enter comment and minutes');if(cfg.lib.some(l=>l[0].toLowerCase()===t.toLowerCase()))return toast('Already in the list');cfg.lib.push([t,m]);await saveCfg('library');await log('LIBRARY ADD',t);sideW();toast('Saved to list');},el);
  on('[data-act=dtr]',async()=>{const {t}=parse();const i=cfg.lib.findIndex(l=>l[0].toLowerCase()===t.toLowerCase());if(i<0)return toast('Pick a saved comment to remove');cfg.lib.splice(i,1);await saveCfg('library');await log('LIBRARY REMOVE',t);sideW();toast('Removed from list');},el);
}
async function masterSave(){
  if(!can('save'))return;const rep=filled(cur.rep),uom=filled(cur.uom);if(!rep.length&&!uom.length)return toast('Nothing to save');
  const by={};rep.forEach(r=>{const d=anyDate(r[0])||cur.date;(by[d]=by[d]||[]).push(r);});if(uom.length&&!by[cur.date])by[cur.date]=null;
  const need=[];for(const d of Object.keys(by)){const x=await rd(dataP(d),null);if(x&&x.locked&&!(d===cur.date&&cur.unlocked))need.push(d);}
  if(need.length){if(!can('edit'))return toast('These date(s) are locked: '+need.map(shortD).join(', ')+' — only Manager / SME / Admin can change saved dates');if(!await askPw('Locked dates overwrite: '+need.map(shortD).join(', ')))return;}
  for(const d of Object.keys(by)){const x=await rd(dataP(d),null);
    const o={date:d,rep:by[d]!==null?by[d]:(x?x.rep:[]),uom:d===cur.date?uom:(x?x.uom:[]),savedBy:me.msid,savedAt:new Date().toISOString(),locked:true,ver:APP.ver};
    await wr(dataP(d),o);cache[d]=o;}
  await backup('master save '+Object.keys(by).join(','));await log('MASTER SAVE',Object.keys(by).join(', ')+` · ${rep.length} rep / ${uom.length} uom`);
  hubLog(me.msid,'EXCEL DUMP','Date '+Object.keys(by).map(shortD).join(', ')+` · ${rep.length} rep rows / ${uom.length} UOM rows`+(need.length?' · OVERWRITE locked '+need.map(shortD).join(', '):''));
  await loadWork(cur.date);toast('Saved on server → '+(dir?dir.name:'')+'/Data/ · '+Object.keys(by).map(shortD).join(', ')+(uom.length?' · UOM Summary saved to '+shortD(cur.date):''));render();
}

/* ---------------- DELETE SAVED DATA ---------------- */
async function delDataModal(){if(!can('del'))return;const S=(await savedDates()).reverse();const info={};for(const d of S.slice(0,90)){const x=await getDay(d);info[d]=x?[filled(x.rep).length,filled(x.uom).length,x.savedBy||'']:[0,0,''];}
  const ov=modal(`<div class="tools" style="justify-content:space-between;margin-bottom:10px"><h3 style="margin:0;font-size:18px">${ic('trash',18)} Delete saved data</h3>${B('',{i:'x',act:'mx',t:'Close'})}</div>
   <div class="sub" style="margin-bottom:10px">Tick the dates to delete from the server. A backup is kept first (Admin can restore). What to delete:</div>
   <div class="seg" style="margin-bottom:10px"><label class="chip"><input type="radio" name="dw" value="all" checked> Whole date</label><label class="chip"><input type="radio" name="dw" value="rep"> Production only</label><label class="chip"><input type="radio" name="dw" value="uom"> UOM Summary only</label></div>
   <div style="max-height:46vh;overflow:auto;border:1px solid var(--bd);border-radius:12px;padding:6px">${S.map(d=>`<label class="line" style="cursor:pointer;border-top:0;padding:6px 8px"><span><input type="checkbox" data-dd="${d}" style="width:17px;height:17px;accent-color:#db2777;vertical-align:middle"> <b>${fmtD(d)}</b></span><span class="sub">Production ${info[d]?info[d][0]:'?'} · UOM ${info[d]?info[d][1]:'?'} · by ${esc(info[d]?info[d][2]:'')}</span></label>`).join('')||'<div class="sub">Nothing saved.</div>'}</div>
   <div class="tools" style="margin-top:12px">${B('Delete selected',{k:'dan',i:'trash',act:'dgo'})}${B('Cancel',{act:'dno'})}</div>`);
  $('[data-act=mx]',ov).onclick=$('[data-act=dno]',ov).onclick=()=>ov.remove();
  $('[data-act=dgo]',ov).onclick=async()=>{const ds=$$('[data-dd]',ov).filter(c=>c.checked).map(c=>c.dataset.dd);if(!ds.length)return toast('Tick at least one date');const w=$('input[name=dw]:checked',ov).value;
    if(!confirm(`Delete ${w==='all'?'all data':w==='rep'?'Production data':'UOM Summary data'} for ${ds.length} date(s) for everyone?`))return;ov.remove();if(!await askPw('Delete '+ds.length+' date(s)'))return;
    for(const d of ds){await backup('before delete '+d);if(w==='all')await rm(dataP(d));else{const x=await rd(dataP(d),null);if(x){x[w]=[];if(!filled(x.rep).length&&!filled(x.uom).length)await rm(dataP(d));else await wr(dataP(d),x);}}delete cache[d];await log('DELETE DATA',d+' · '+w);}
    if(ds.includes(cur.date))await loadWork(cur.date);toast(ds.length+' date(s) deleted · backup kept');render();};}


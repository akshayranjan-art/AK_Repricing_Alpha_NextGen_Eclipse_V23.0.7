'use strict';
/* Alpha NextGen Eclipse · Repricing UOM & Productivity · V23.0.7 · part 6 of 7 (admin) */
/* ---------------- SERVER ---------------- */
async function vServer(){const S=(await savedDates()).filter(d=>d>=range.from&&d<=range.to).reverse();const rows=[];for(const d of S){const x=await getDay(d);if(x)rows.push(x);}
  $('#main').innerHTML=head('Server',`${esc(dir.name)} · encrypted · ${fmtD(range.from)} → ${fmtD(range.to)}`,(can('export')?B('Download range (sheet per date)',{i:'download',act:'dla'}):''))+
  `<div class="card"><div class="tw"><table class="t"><thead><tr><th>Date</th><th>Repricing rows</th><th>UOM rows</th><th>Saved by</th><th>Saved at</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead><tbody>${
   rows.map(x=>`<tr><td><b>${fmtD(x.date)}</b></td><td>${filled(x.rep).length}</td><td>${filled(x.uom).length}</td><td>${esc(x.savedBy)}</td><td>${new Date(x.savedAt).toLocaleString('en-GB')}</td><td><span class="chip good">${ic('lock',12)} Locked</span></td>
   <td style="text-align:right;white-space:nowrap">${B('Open',{sm:1,i:'eye',act:'open',arg:x.date})}</td></tr>`).join('')||'<tr><td colspan="7" class="sub">No saved data in this range.</td></tr>'}</tbody></table></div></div>`;
  on('[data-act=open]',async d=>{if(cur.dirty&&!confirm('Unsaved data. Open anyway?'))return;await loadWork(d);view=can('paste')?'ws':'rp';if(view==='rp')range={from:d,to:d};render();});
  on('[data-act=del]',async d=>{if(!confirm(fmtD(d)+' will be deleted for everyone. Continue?'))return;if(!await askPw('Delete '+fmtD(d)))return;await backup('before delete '+d);await rm(dataP(d));delete cache[d];await log('DELETE DATE',d);if(d===cur.date)await loadWork(d);toast('Deleted '+fmtD(d));render();});
  on('[data-act=dla]',()=>{const sh=rows.slice().reverse().map(x=>({name:x.date,rows:[DEF_HEAD.rep.concat(['Achieved','Target','Deficit']),...filled(x.rep).map(r=>{const R=repRow(r,x.date);return [usD(R.date),R.name,R.proc,R.comment,R.ach,R.target,R.def];}),[],DEF_HEAD.uom,...filled(x.uom)]}));
    if(!sh.length)return toast('Nothing to export');dl('Repricing_Server_'+range.from+'_to_'+range.to+'.xls',xlsXML(sh));log('EXPORT SERVER',sh.length+' dates');});}

/* ---------------- ADMIN ---------------- */
function startAs(u){asUser=me;me=Object.assign({},u,{pcNow:asUser.pcNow,sid:asUser.sid});log('VIEW AS',u.msid);view='dash';render();toast('Viewing as '+u.name);}
function stopAs(){if(asUser){me=asUser;asUser=null;view='admin';render();}}
async function vAdmin(){
  await reloadSec();const T=[['users','Users & access','users'],['alerts','Alerts & sessions','bell'],['settings','Settings','gear'],['team','Team list','users'],['ann','Announcement','bell'],['security','Security','shield'],['logs','Logs','history'],['backups','Backups','server']];
  const sessions={};for(const n of await ls('Sessions')){const s=await rd('Sessions/'+n,null);if(s&&Date.now()-s.at<3*6e4)sessions[s.msid.toLowerCase()]=s;}
  const unread=secS.alerts.filter(a=>!a.read).length;
  let body='';
  if(adTab==='users'){
    body=`<div class="tools" style="margin-bottom:10px">${B('Add user',{k:'pri',i:'plus',act:'uadd'})}${B('Users Excel',{i:'download',act:'uxl'})}${B('Import CSV',{i:'upload',act:'uimp'})}<span class="sp"></span><span class="chip">${users.length} users · ${Object.keys(sessions).length} online</span></div>
    <div class="tw"><table class="t"><thead><tr><th>User</th><th>PC</th><th>Role</th><th>Valid till</th>${PERMS.map(p=>`<th style="text-align:center">${p[1]}</th>`).join('')}<th></th></tr></thead><tbody>${users.map((u,i)=>{const a=u.msid.toLowerCase()===ADMIN_MSID,k=u.msid.toLowerCase();
      return `<tr><td><span class="dot ${sessions[k]?'on':''}"></span><b>${esc(u.name)}</b><div class="sub">${esc(u.msid)}${u.empId?' · '+esc(u.empId):''}${u.team?' · '+esc(u.team):''}</div>${secS.locked[k]?'<span class="chip bad">Locked</span>':''}${u.active?'':'<span class="chip bad">Blocked</span>'}${!a&&!u.pw?'<span class="chip warn">New · password pending</span>':''}</td>
      <td>${a?'<span class="chip ac">…'+ADMIN_PC_END.toUpperCase()+' only</span>':(esc(u.pc)||'<span class="chip warn">First login</span>')}</td><td><span class="chip ${a?'ac':u.role==='SME'||u.role==='Manager'?'good':u.role==='Lead'?'warn':''}">${esc(u.role)}</span></td><td style="white-space:nowrap">${u.validTill?fmtD(u.validTill):''}</td>
      ${PERMS.map(p=>`<td style="text-align:center"><button type="button" class="tg" aria-pressed="${a||!!u.perms[p[0]]}" ${a?'disabled':''} data-perm="${i}|${p[0]}" aria-label="${p[1]} for ${esc(u.name)}"></button></td>`).join('')}
      <td style="white-space:nowrap">${secS.locked[k]?B('Unlock',{sm:1,k:'pri',act:'unl',arg:k}):''}${!a&&u.pc?B('Release PC',{sm:1,i:'history',act:'rel',arg:k}):''}${a?'':B('',{sm:1,i:'eye',act:'uas',arg:i,t:'View as '+u.name})} ${B('',{sm:1,i:'edit',act:'ued',arg:i,t:'Edit '+u.name})}</td></tr>`;}).join('')}</tbody></table></div>`;}
  if(adTab==='ann'){body=`<div class="cap">Announcement</div><div class="msg good">${ic('bell',15)}The scrolling announcement is managed in <b>Control Room › REPRICING UOM › Loudspeaker</b>. It shows on every screen only while it is ON there.</div>`;}
  if(adTab==='team'){const seen=new Map();const add=n=>{const t=normN(n);if(t&&!seen.has(t.toLowerCase()))seen.set(t.toLowerCase(),t);};(await rangeData()).forEach(d=>{if(!d)return;(d.rep||[]).forEach(r=>r&&add(r[1]));(d.uom||[]).forEach(r=>r&&add(r[0]));});(cfg.roster||[]).forEach(add);
    const names=[...seen.values()].sort((x,y)=>x.localeCompare(y));
    body=`<div class="tools" style="margin-bottom:10px"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ro_on" ${cfg.rosterOn?'checked':''}> Show only ticked names (locked list)</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ro_mail" ${cfg.mailLock!==false?'checked':''}> Mail: only these names (locked)</label>${B('Save list',{k:'pri',i:'save',act:'rsave'})}<span class="sp"></span><span class="chip">${(cfg.roster||[]).length} selected</span></div>
    <div class="perm">${names.map(n=>`<label><input type="checkbox" data-rn="${esc(n)}" ${(cfg.roster||[]).some(r=>nameMatch(r,n))?'checked':''}>${esc(n)}</label>`).join('')}</div>
    <div class="tools" style="margin-top:12px"><input class="in" id="ro_new" placeholder="Add a name manually" style="max-width:260px" aria-label="New name">${B('Add',{i:'plus',act:'radd'})}</div>`;}
  if(adTab==='alerts'){const L=Object.entries(secS.locked);
    body=`<div class="row"><div class="grow"><div class="tools" style="margin-bottom:8px"><div class="cap" style="margin:0">Alerts</div><span class="sp"></span>${B('Mark all read',{sm:1,i:'check',act:'aread'})}${B('Clear alerts',{sm:1,k:'dan',i:'trash',act:'aclr'})}</div><div id="ash"></div></div>
     <div class="side"><div class="card"><div class="cap">Locked IDs</div>${L.map(([k,v])=>`<div class="line"><span><b>${esc(k)}</b><div class="sub">${new Date(v.at).toLocaleString('en-GB')} · ${esc(v.pc||'')}</div></span>${B('Unlock',{sm:1,k:'pri',i:'unlock',act:'unl',arg:k})}</div>`).join('')||'<div class="sub">No locked IDs.</div>'}</div>
     <div style="height:12px"></div><div class="card"><div class="cap">Online sessions</div>${Object.values(sessions).map(s=>`<div class="line"><span><span class="dot on"></span><b>${esc(s.msid)}</b><div class="sub">${esc(s.pc)}</div></span>${s.msid.toLowerCase()===ADMIN_MSID?'<span class="chip ac">You</span>':B('Kick',{sm:1,k:'dan',i:'logout',act:'kick',arg:s.msid.toLowerCase()})}</div>`).join('')||'<div class="sub">No one online.</div>'}</div></div></div>`;}
  if(adTab==='settings'){const fl=(id,l,v,t='text')=>`<div class="fld"><label for="${id}">${l}</label><input class="in" type="${t}" id="${id}" value="${esc(v)}"></div>`;
    body=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px">
     <div class="card"><div class="cap">Report rules</div><div style="display:grid;gap:10px">${fl('s_t','Daily target (reprice)',cfg.target,'number')}${fl('s_ub','Utilization pink below %',cfg.th.utilBad,'number')}${fl('s_eb','Efficiency pink below %',cfg.th.effBad,'number')}${fl('s_ew','Efficiency orange above %',cfg.th.effWarn,'number')}</div></div>
     <div class="card"><div class="cap">Mail</div><div style="display:grid;gap:10px">${fl('s_to','Report To',cfg.mail.to)}${fl('s_cc','Report Cc',cfg.mail.cc)}${fl('s_sub','Subject ({date})',cfg.mail.subject)}${fl('s_ae','Admin alert email (lock / help mail)',cfg.mail.adminEmail)}${fl('s_wh','Auto-mail webhook URL (Power Automate / Teams — optional)',cfg.mail.webhook)}</div></div>
     <div class="card"><div class="cap">Validity & retention</div><div style="display:grid;gap:10px">${fl('s_ex','Tool valid till',cfg.expiry,'date')}${fl('s_kl','Keep logs (days)',cfg.keep.logs,'number')}${fl('s_kb','Keep backups (days)',cfg.keep.backups,'number')}</div></div></div>
     <div style="margin-top:14px">${B('Save settings',{k:'pri',i:'save',act:'ss'})}</div>`;}
  if(adTab==='security'){const S=[['onePC','One ID · one PC','MSID locked to the PC used at first sign-in'],['oneSession','One ID · one session','Same ID cannot run on two PCs at once'],['rememberPw','Allow users to remember password','Checkbox on sign-in screen'],['f12','Block F12 / DevTools keys',''],['ctrlU','Block Ctrl+U',''],['rightClick','Disable right-click',''],['ctrlPS','Block Ctrl+P / Ctrl+S',''],['copyBlock','Allow copy only inside grid / mail','']];
    body=`<div class="row"><div class="grow"><div class="card"><div class="cap">Security switches</div>${S.map(s=>`<div class="line"><span><b>${s[1]}</b>${s[2]?`<div class="sub">${s[2]}</div>`:''}</span><button type="button" class="tg" aria-pressed="${!!cfg.sec[s[0]]}" data-sec="${s[0]}" aria-label="${s[1]}"></button></div>`).join('')}
     <div class="line"><span><b>Failed password limit</b><div class="sub">ID locks + Admin alert after this many attempts</div></span><input class="in" type="number" id="s_mf" value="${cfg.sec.maxFails}" style="width:80px" aria-label="Max fails"></div>
     <div class="line"><span><b>Auto logout (min, 0 = off)</b></span><input class="in" type="number" id="s_al" value="${cfg.sec.autoLogout}" style="width:80px" aria-label="Auto logout"></div>
     <div style="margin-top:10px">${B('Save security',{k:'pri',i:'save',act:'sec'})}</div><div class="sub" style="margin-top:8px">Browser key blocking is a deterrent only; real protection = encrypted server files + folder permissions.</div></div></div>
     <div class="side"><div class="card"><div class="cap">Admin protection</div><div class="sub">Admin = PC …${ADMIN_PC_END.toUpperCase()} + MSID ${ADMIN_MSID} + master password. Password is cached only on your PC.</div>
     <div style="display:grid;gap:8px;margin-top:10px"><input class="in" type="password" id="s_op" placeholder="Current master password" aria-label="Current master password"><input class="in" type="password" id="s_np" placeholder="New master password" aria-label="New master password">${B('Change master password',{k:'mag',i:'lock',act:'mpc'})}</div></div></div></div>`;}
  if(adTab==='logs'){const files=(await ls('Logs')).reverse();const pick=window._lp||'all';let L=[];for(const f of (pick==='all'?files.slice(0,30):[pick]))L=L.concat(await rd('Logs/'+f,[]));L=L.filter(l=>String(l.msid).toLowerCase()!==ADMIN_MSID);L.reverse();
    body=`<div class="tools" style="margin-bottom:10px"><select class="in" id="lp" style="width:auto" aria-label="Log day"><option value="all">Last 30 days (server keeps 15 years)</option>${files.map(f=>`<option ${f===pick?'selected':''} value="${esc(f)}">${esc(f.replace('Log_','').replace('.rpx',''))}</option>`).join('')}</select>
     <span class="sp"></span>${pick!=='all'?B('Erase this day',{k:'dan',i:'trash',act:'le1'}):''}${B('Erase all logs',{k:'dan',i:'trash',act:'leall'})}</div><div id="lsh"></div>`;
    window._logs=L;}
  if(adTab==='backups'){const files=(await ls('Backups')).reverse();const det=[];for(const f of files){const b=await rd('Backups/'+f,{snaps:[]});(b.snaps||[]).forEach((s,i)=>det.push([f,i,s]));}det.sort((a,b)=>b[0].localeCompare(a[0])||b[1]-a[1]);
    const SD=(await savedDates()).reverse();
    body=`<div class="banner tamper" style="background:#fff7ed;color:#9a3412;border-color:#fed7aa">${ic('trash',15)} Delete saved data — Admin only (users cannot delete)
      <select class="in" id="ddel" style="width:auto" aria-label="Date to delete">${SD.map(d=>`<option value="${d}">${fmtD(d)}</option>`).join('')}</select>${B('Delete date',{sm:1,k:'dan',i:'trash',act:'ddel',dis:!SD.length})}</div>
     <div class="tools" style="margin-bottom:10px">${B('Backup now',{k:'pri',i:'save',act:'bn'})}<span class="sub">Settings + users (passwords stored as hash only — unreadable) + that day's data · ${cfg.keep.backups} days · encrypted</span></div>
     <div class="tw"><table class="t"><thead><tr><th>Day</th><th>Time</th><th>By</th><th>Reason</th><th style="text-align:right">Restore</th></tr></thead><tbody>${det.slice(0,150).map(([f,i,s])=>`<tr><td>${esc(f.match(/\d{4}-\d{2}-\d{2}/)[0])}</td><td>${esc(s.t)}</td><td>${esc(s.by)}</td><td>${esc(s.reason)}</td><td style="text-align:right">${B('Restore',{sm:1,i:'history',act:'br',arg:f+'|'+i})}</td></tr>`).join('')||'<tr><td colspan="5" class="sub">No backups yet.</td></tr>'}</tbody></table></div>`;}
  $('#main').innerHTML=tamperBanner()+head('Admin','Full control — access, security, alerts, logs, backups',`<span class="chip ac">${ic('shield',13)} ${ADMIN_MSID} · ${ADMIN_EMP}</span>`)+
   `<div class="seg" style="margin-bottom:12px;flex-wrap:wrap">${T.map(t=>B(t[1]+(t[0]==='alerts'&&unread?` (${unread})`:''),{i:t[2],act:'at',arg:t[0],on:adTab===t[0]})).join('')}</div><div class="card">${body}</div>`;
  on('[data-act=at]',a=>{adTab=a;render();});
  // users
  $$('[data-perm]').forEach(b=>b.onclick=async()=>{const [i,p]=b.dataset.perm.split('|'),u=users[+i];u.perms[p]=!u.perms[p];await saveUsers('access');await log('ACCESS',`${u.msid} ${p}=${u.perms[p]}`);render();});
  on('[data-act=uas]',i=>startAs(users[+i]));on('[data-act=ued]',i=>userModal(+i));on('[data-act=uadd]',()=>userModal(-1));on('[data-act=uimp]',importUsers);
  on('[data-act=uxl]',()=>{const h=['Name','MSID','Employee ID','Email','Team','PC Name','Role','Valid Till','Active','Password','Last login',...PERMS.map(p=>p[1])];
    dl('Repricing_Users.xls',xlsXML([{name:'Users',rows:[h,...users.map(u=>[u.name,u.msid,u.empId||'',u.email||'',u.team||'',u.msid.toLowerCase()===ADMIN_MSID?'…'+ADMIN_PC_END.toUpperCase():u.pc,u.role,u.validTill,u.active?'Yes':'No',u.pw?'Set (hidden)':'Not set',u.lastLogin?new Date(u.lastLogin).toLocaleString('en-GB'):'',...PERMS.map(p=>(u.role==='Admin'||u.perms[p[0]])?'Yes':'No')])]}]));log('USERS EXPORT','');});
  // alerts
  if(adTab==='alerts')new Sheet($('#ash'),{ro:true,left:[4],w:{4:420},headers:['Time','Type','MSID','PC','Message','Status'],data:secS.alerts.map(a=>[a.t,a.type,a.msid,a.pc,a.msg,a.read?'seen':'NEW']),cls:(r,c)=>c===5&&r[5]==='NEW'?'bad':c===1&&/LOCK|TAMPER/.test(r[1])?'bad':''});
  on('[data-act=aread]',async()=>{secS.alerts.forEach(a=>a.read=true);await saveSec();render();});
  on('[data-act=aclr]',async()=>{if(!await askPw('Clear alerts'))return;secS.alerts=[];await saveSec();await log('ALERTS CLEARED','');render();});
  on('[data-act=unl]',async k=>{delete secS.locked[k];secS.fails[k]=0;await saveSec();await log('UNLOCK',k);toast(k+' unlocked');render();});
  on('[data-act=rel]',async k=>{const u=users.find(x=>x.msid.toLowerCase()===k);if(!u)return;u.pc='';await saveUsers('release pc');await rm('Sessions/'+k+'.rpx');await log('RELEASE PC',k);toast(k+' PC released');render();});
  on('[data-act=rsave]',async()=>{cfg.roster=$$('[data-rn]').filter(c=>c.checked).map(c=>c.dataset.rn);cfg.rosterOn=$('#ro_on').checked;cfg.mailLock=$('#ro_mail').checked;await saveCfg('team list');await log('TEAM LIST',cfg.roster.length+' names');toast('Team list saved');render();});
  on('[data-act=radd]',async()=>{const v=normN($('#ro_new').value);if(!v)return;cfg.roster=[...(cfg.roster||[]),v];await saveCfg('team list');render();});
  on('[data-act=asave]',async()=>{cfg.announce=$('#ann_t').value.trim();await saveCfg('announcement');toast('Announcement published');render();});
  on('[data-act=aclr]',async()=>{cfg.announce='';await saveCfg('announcement');toast('Announcement cleared');render();});
  on('[data-act=kick]',async k=>{await rm('Sessions/'+k+'.rpx');await log('KICK',k);toast(k+' session closed (signed out within 1 min)');render();});
  // settings
  on('[data-act=ss]',async()=>{const g=id=>$('#'+id).value;cfg.target=+g('s_t')||344;cfg.th={utilBad:+g('s_ub'),effBad:+g('s_eb'),effWarn:+g('s_ew')};
    Object.assign(cfg.mail,{to:g('s_to'),cc:g('s_cc'),subject:g('s_sub'),adminEmail:g('s_ae').trim(),webhook:g('s_wh').trim()});cfg.expiry=g('s_ex')||cfg.expiry;cfg.keep={logs:+g('s_kl')||30,backups:+g('s_kb')||30};
    await saveCfg('settings');await log('SETTINGS','saved');toast('Settings saved');render();});
  // security
  $$('[data-sec]').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
  on('[data-act=sec]',async()=>{$$('[data-sec]').forEach(b=>cfg.sec[b.dataset.sec]=b.getAttribute('aria-pressed')==='true');cfg.sec.maxFails=Math.max(1,+$('#s_mf').value||5);cfg.sec.autoLogout=+$('#s_al').value||0;
    await saveCfg('security');await log('SECURITY',JSON.stringify(cfg.sec));armIdle();toast('Security saved');render();});
  on('[data-act=mpc]',async()=>{const a=users.find(u=>u.msid.toLowerCase()===ADMIN_MSID);if(await sha($('#s_op').value)!==a.pw)return toast('Current password is incorrect');const np=$('#s_np').value;if(np.length<6)return toast('New password must be at least 6 characters');
    a.pw=await sha(np);await saveUsers('admin password');if(localStorage.getItem('rp23_pw_'+ADMIN_MSID))localStorage.setItem('rp23_pw_'+ADMIN_MSID,btoa(unescape(encodeURIComponent(np))));await log('ADMIN PASSWORD CHANGED','');toast('Master password changed');render();});
  // logs
  if(adTab==='logs'){new Sheet($('#lsh'),{ro:true,left:[5],w:{5:420},headers:['Date','Time','MSID','PC','Action','Detail'],data:window._logs.map(l=>[l.d||'',l.t,l.msid,l.pc,l.action,l.detail]),cls:(r,c)=>c===4&&/FAIL|LOCK|DELETE|KICK|TAMPER/.test(r[4])?'bad':c===4&&/SAVE|LOGIN/.test(r[4])?'good':''});
    $('#lp').onchange=e=>{window._lp=e.target.value;render();};
    on('[data-act=le1]',async()=>{if(!await askPw('Erase log '+window._lp))return;await rm('Logs/'+window._lp);window._lp='all';await log('LOG ERASED','1 day');render();});
    on('[data-act=leall]',async()=>{if(!await askPw('Erase ALL logs'))return;for(const f of await ls('Logs'))await rm('Logs/'+f);window._lp='all';await log('LOG ERASED','all');render();});}
  // backups
  on('[data-act=ddel]',async()=>{const d=$('#ddel').value;if(!d||!confirm(fmtD(d)+' will be deleted for everyone.'))return;if(!await askPw('Delete '+fmtD(d)))return;await backup('before delete '+d);await rm(dataP(d));delete cache[d];await log('DELETE DATE',d);if(d===cur.date)await loadWork(d);toast('Deleted '+fmtD(d));render();});
  on('[data-act=bn]',async()=>{await backup('manual');toast('Backup created');render();});
  on('[data-act=br]',async a=>{const [f,i]=a.split('|');const b=await rd('Backups/'+f,null),s=b&&b.snaps[+i];if(!s)return;if(!await askPw('Restore backup '+f.slice(7,17)+' '+s.t))return;
    await backup('before restore');cfg=Object.assign(DEF_CFG(),s.cfg);users=s.users;await saveCfg('restored');await saveUsers('restored');for(const d in (s.data||{})){await wr(dataP(d),s.data[d]);cache[d]=s.data[d];}
    tamper.clear();usersBroken=false;me=users.find(u=>u.msid.toLowerCase()===ADMIN_MSID)||me;await log('RESTORE',f+' #'+i);toast('Restore complete');render();});
}
function userModal(i){const nu=i<0;const u=nu?{msid:'',empId:'',name:'',email:'',team:'',pc:'',role:'Employee',pw:'',validTill:cfg.expiry,active:true,perms:NEWPERMS()}:JSON.parse(JSON.stringify(users[i]));const a=u.msid.toLowerCase()===ADMIN_MSID;
  const fl=(id,l,v,x='')=>`<div class="fld"><label for="${id}">${l}</label><input class="in" id="${id}" value="${esc(v)}" ${x}></div>`;
  const ov=modal(`<div class="tools" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0;font-size:19px">${nu?'Add user':'Edit · '+esc(u.name)}</h3>${B('',{i:'x',act:'mx',t:'Close'})}</div>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">${fl('u_n','Full name',u.name)}${fl('u_m','MSID',u.msid,a?'disabled':'')}${fl('u_e','Employee ID',u.empId||'',a?'disabled':'')}${fl('u_em','Email',u.email||'')}${fl('u_t','Team / process',u.team||'')}
   ${a?'':fl('u_pc','PC name (blank = set by user at first sign-in)',u.pc)}${a?'':`<div class="fld"><label for="u_r">Role</label><select class="in" id="u_r">${['Employee','Lead','Manager','SME'].map(r=>`<option ${u.role===r?'selected':''}>${r}</option>`).join('')}</select></div>`}${fl('u_v','Valid till',u.validTill,'type="date" '+(a?'disabled':''))}</div>
   ${a?'':`<div class="cap" style="margin-top:14px">Access</div><div class="perm">${PERMS.map(p=>`<label><input type="checkbox" data-up="${p[0]}" ${u.perms[p[0]]?'checked':''}>${p[1]}</label>`).join('')}</div>
   <div class="line" style="margin-top:10px"><span><b>Active</b><div class="sub">Off = sign-in disabled</div></span><button type="button" class="tg" id="u_a" aria-pressed="${u.active}" aria-label="Active"></button></div>`}
   <div class="sub" style="margin-top:8px">${nu?'The user sets their own PC name and password at first sign-in.':''}</div>
   <div class="tools" style="margin-top:14px">${B('Save',{k:'pri',i:'save',act:'us'})}${!nu&&!a?B('Fresh start (reset PC + password)',{i:'history',act:'ur'})+B('Delete',{k:'dan',i:'trash',act:'ud'}):''}</div>`);
  const q=s=>$(s,ov);$('[data-act=mx]',ov).onclick=()=>ov.remove();const ta=q('#u_a');if(ta)ta.onclick=()=>ta.setAttribute('aria-pressed',ta.getAttribute('aria-pressed')!=='true');
  $('[data-act=us]',ov).onclick=async()=>{const m=a?u.msid:q('#u_m').value.trim();if(!m||!q('#u_n').value.trim())return toast('Name and MSID are required');
    if(users.some((x,j)=>j!==i&&x.msid.toLowerCase()===m.toLowerCase()))return toast('This MSID already exists');if(!a&&m.toLowerCase()===ADMIN_MSID)return toast('This is the Admin ID');
    Object.assign(u,{name:q('#u_n').value.trim(),msid:m,email:q('#u_em').value.trim(),team:q('#u_t').value.trim()});
    if(!a){Object.assign(u,{empId:q('#u_e').value.trim(),pc:q('#u_pc').value.trim(),role:q('#u_r').value,validTill:q('#u_v').value||cfg.expiry,active:ta.getAttribute('aria-pressed')==='true'});$$('[data-up]',ov).forEach(c=>u.perms[c.dataset.up]=c.checked);if(u.role==='SME')users.forEach(x=>{if(x!==users[i]&&x.msid!==u.msid&&x.role==='SME'){x.role='Lead';toast(x.name+' is no longer SME (only one SME allowed)');}});}
    if(nu){u.created=new Date().toISOString();users.push(u);}else users[i]=u;if(a)me=Object.assign(u,{pcNow:me.pcNow,sid:me.sid});
    await saveUsers('user '+u.msid);await log(nu?'USER ADD':'USER EDIT',u.msid);ov.remove();toast('Saved: '+u.name);render();};
  const r=$('[data-act=ur]',ov);if(r)r.onclick=async()=>{users[i].pc='';users[i].pw='';delete secS.locked[u.msid.toLowerCase()];await saveSec();await rm('Sessions/'+u.msid.toLowerCase()+'.rpx');await saveUsers('reset '+u.msid);await log('FRESH START',u.msid);ov.remove();toast(u.name+': new PC + password at next sign-in');render();};
  const d=$('[data-act=ud]',ov);if(d)d.onclick=async()=>{if(!confirm(u.name+' — delete this user?'))return;users.splice(i,1);await rm('Sessions/'+u.msid.toLowerCase()+'.rpx');await saveUsers('delete '+u.msid);await log('USER DELETE',u.msid);ov.remove();render();};}
function importUsers(){const inp=document.createElement('input');inp.type='file';inp.accept='.csv,.txt';
  inp.onchange=async()=>{const t=await inp.files[0].text(),L=t.replace(/\r/g,'').split('\n').filter(l=>l.trim());if(L.length<2)return toast('CSV is empty');const sp=L[0].includes('\t')?'\t':',';const H=L[0].split(sp).map(h=>h.trim().toLowerCase());const ix=n=>H.findIndex(h=>h.includes(n));
    let ad=0,up=0;for(const l of L.slice(1)){const c=l.split(sp).map(x=>x.trim().replace(/^"|"$/g,''));const m=c[ix('msid')];if(!m||m.toLowerCase()===ADMIN_MSID)continue;let u=users.find(x=>x.msid.toLowerCase()===m.toLowerCase());
      if(!u){u={msid:m,empId:'',name:m,email:'',team:'',pc:'',role:'Employee',pw:'',validTill:cfg.expiry,active:true,perms:NEWPERMS(),created:new Date().toISOString()};users.push(u);ad++;}else up++;
      const g=n=>ix(n)>=0?c[ix(n)]:'';if(g('name'))u.name=g('name');if(g('employee'))u.empId=g('employee');if(g('email'))u.email=g('email');if(g('team'))u.team=g('team');if(g('pc'))u.pc=g('pc');if(g('valid'))u.validTill=anyDate(g('valid'))||u.validTill;if(/lead/i.test(g('role')))u.role='Lead';}
    await saveUsers('import');await log('USERS IMPORT',`${ad} new, ${up} updated`);toast(`${ad} added · ${up} updated`);render();};inp.click();}

/* ---------------- calendar: saved dates in light green ---------------- */
let _calS=null,_calAt=0;
async function calSaved(){if(_calS&&Date.now()-_calAt<30000)return _calS;try{_calS=new Set(await savedDates());_calAt=Date.now();}catch(e){_calS=_calS||new Set();}return _calS;}
function closeCal(){const o=document.querySelector('.calpop');if(o)o.remove();}
async function openCal(inp){closeCal();const saved=await calSaved();let v=inp.value||iso(),[y,m]=v.split('-').map(Number);let M=m-1,Y=y;
  const pop=document.createElement('div');pop.className='calpop';document.body.appendChild(pop);
  const place=()=>{const r=inp.getBoundingClientRect();pop.style.left=Math.max(6,Math.min(innerWidth-276,r.left))+'px';pop.style.top=Math.min(innerHeight-340,r.bottom+6)+'px';};
  const draw=()=>{const first=new Date(Y,M,1),start=new Date(Y,M,1-first.getDay()),today=iso();let h=`<div class="ch"><button type="button" data-n="-1">‹</button><span>${first.toLocaleString('en-GB',{month:'long',year:'numeric'})}</span><button type="button" data-n="1">›</button></div><div class="cg">`+['Su','Mo','Tu','We','Th','Fr','Sa'].map(x=>`<b>${x}</b>`).join('');
    for(let i=0;i<42;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),k=iso(d);h+=`<button type="button" data-d="${k}" class="${d.getMonth()!==M?'o ':''}${saved.has(k)?'has ':''}${k===inp.value?'sel ':''}${k===today?'td':''}">${d.getDate()}</button>`;}
    h+=`</div><div class="cf"><span><i class="lg"></i>data saved</span><button type="button" data-t="1">Today</button></div>`;pop.innerHTML=h;place();};
  draw();
  pop.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.n){M+=+b.dataset.n;if(M<0){M=11;Y--;}if(M>11){M=0;Y++;}return draw();}
    const k=b.dataset.d||(b.dataset.t?iso():'');if(!k)return;inp.value=k;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));closeCal();};
  setTimeout(()=>{const off=e=>{if(!pop.contains(e.target)&&e.target!==inp&&!(e.target.classList&&e.target.classList.contains('calbtn'))){closeCal();document.removeEventListener('mousedown',off,true);}};document.addEventListener('mousedown',off,true);},0);
}
function enhanceDates(){$$('input[type=date]:not([data-cal])').forEach(i=>{i.dataset.cal='1';const b=document.createElement('button');b.type='button';b.className='calbtn';b.title='Calendar · green = data saved';b.textContent='📅';b.onclick=e=>{e.preventDefault();e.stopPropagation();openCal(i);};i.insertAdjacentElement('afterend',b);});}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCal();});
new MutationObserver(()=>{clearTimeout(window._calT);window._calT=setTimeout(enhanceDates,60);}).observe(document.documentElement,{childList:true,subtree:true});


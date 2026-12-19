'use strict';
/* Alpha NextGen Eclipse · Repricing UOM & Productivity · V23.0.7 · part 5 of 7 (reports) */
/* ---------------- REPORTS ---------------- */
const mailTeam=()=>cfg&&cfg.mailLock!==false&&cfg.roster&&cfg.roster.length?cfg.roster:null;
const inTeam=n=>{const t=mailTeam();return !t||t.some(r=>nameMatch(r,n));};
const inMail=n=>inTeam(n)&&(!mailSel||[...mailSel].some(x=>nameMatch(x,n)));
function rpHook(sh){const c=sh.nameCol;if(mailSel){const vals=new Set();sh.data.forEach(r=>{const v=String(r[c]??'').trim();if(v&&inMail(v))vals.add(v);});sh.filters[c]=vals;sh.render();}
  sh.onFilter=(cc,set)=>{if(cc!==c)return;mailSel=set?new Set(set):null;toast(mailSel?mailSel.size+' people selected — Mail will use the same':'All people selected');};return sh;}
let rsheet=null;
async function vReports(){rsheet=null;
  const days=await rangeData();
  const U=days.flatMap(x=>filled(x.uom).map(r=>({d:x.date,...uomRow(r)}))).filter(r=>r.name);
  const R=days.flatMap(x=>filled(x.rep).map(r=>repRow(r,x.date))).filter(r=>r.name);
  const W=weekly(days);
  const tabs=`<div class="seg">${B('UOM Summary',{i:'chart',act:'rt',arg:'uom',on:rpTab==='uom'})}${B('Reprice Tracker',{i:'bolt',act:'rt',arg:'rep',on:rpTab==='rep'})}${B('Weekly Target',{i:'week',act:'rt',arg:'wk',on:rpTab==='wk'})}${can('mail')?B('Mail',{i:'mail',act:'rt',arg:'mail',on:rpTab==='mail'}):''}</div>`;
  const dPick=(rpTab==='mail'||rpTab==='rep'||rpTab==='uom')?`<span class="cap" style="margin:0">From</span><input type="date" class="in" id="rdf" value="${range.from}" style="width:145px" aria-label="From date"><span class="cap" style="margin:0">To</span><input type="date" class="in" id="rdt" value="${range.to}" style="width:145px" aria-label="To date">`:'';
  const wkPick0=(rpTab==='wk'||rpTab==='mail')?`<span class="cap" style="margin:0">Week</span><input type="date" class="in" id="rwk" value="${monday(range.from)}" style="width:150px" aria-label="Pick a week">${B('This week',{sm:1,act:'rwt'})}${rpTab==='wk'&&can('mail')?B('Mail this week',{sm:1,k:'mag',i:'mail',act:'rwm'}):''}`:'';const wkPick=dPick+wkPick0;
  $('#main').innerHTML=head('Report / Mail',`${fmtD(range.from)} → ${fmtD(range.to)} · set range with From/To above or pick a week · double-click a name for full details`,(can('del')?B('Delete saved data',{k:'dan',i:'trash',act:'rdel'}):'')+(can('export')?B('Excel (all)',{i:'download',act:'xl'}):''))+
    `<div class="card"><div class="tools" style="margin-bottom:10px">${tabs}<span class="sp"></span>${wkPick}${rpTab==='uom'?`<div class="seg">${B('Per day',{sm:1,act:'um',arg:'day',on:uomMode==='day'})}${B('Combined',{sm:1,act:'um',arg:'all',on:uomMode==='all'})}</div>`:''}</div><div id="rs"></div></div>`;
  const setRR=(f,t)=>{if(!f||!t)return;if(f>t)[f,t]=[t,f];range={from:f,to:t};render();};
  const rdf=$('#rdf'),rdt=$('#rdt');if(rdf){rdf.onchange=()=>setRR(rdf.value,rdt.value);rdt.onchange=()=>setRR(rdf.value,rdt.value);}
  const rw=$('#rwk');if(rw)rw.onchange=e=>{const m=monday(e.target.value||iso());range={from:m,to:addD(m,6)};render();};
  on('[data-act=rwt]',()=>{const m=monday(iso());range={from:m,to:addD(m,6)};render();});
  on('[data-act=rwm]',()=>{const m=monday(range.from);range={from:m,to:addD(m,6)};window._inc={uom:false,rep:true,wk:true};rpTab='mail';render();});
  on('[data-act=rdel]',delDataModal);
  on('[data-act=rt]',a=>{rpTab=a;render();});on('[data-act=um]',a=>{uomMode=a;render();});on('[data-act=xl]',()=>exportRange(days));
  if(rpTab==='uom'){let rows;
    if(uomMode==='day')rows=U.map(r=>[shortD(r.d),r.name,isNaN(r.vol)?'':r.vol,f2(r.util)+'%',f2(r.eff)+'%',f2(r.lc)+'%',f2(r.ou)]);
    else{const g={};U.forEach(r=>{const k=r.name.toUpperCase();g[k]=g[k]||{n:r.name,v:0,u:0,e:0,l:0,o:0,c:0};const x=g[k];x.v+=r.vol||0;x.u+=r.util||0;x.e+=r.eff||0;x.l+=r.lc||0;x.o+=r.ou||0;x.c++;});
      rows=Object.values(g).map(x=>[x.c+' days',x.n,x.v,f2(x.u/x.c)+'%',f2(x.e/x.c)+'%',f2(x.l/x.c)+'%',f2(x.o)]);}
    rsheet=new Sheet($('#rs'),{name:'r_uom',ro:true,w:{1:210},left:[1],nameCol:1,onName:n=>openPerson(n),headers:['Date','Name','Volume','Utilization','Efficiency','LC Efficiency','O/U'],data:rows,num:[2,6],cls:(r,c)=>c===3?kind(pct(r[3]),'u'):(c===4||c===5)?kind(pct(r[c]),'e'):''});}
  else if(rpTab==='rep')rsheet=new Sheet($('#rs'),{name:'r_rep',ro:true,w:{1:170,7:520},left:[1,7],nameCol:1,onName:n=>openPerson(n),headers:['Date','Name','Processed- Reprice','Total/ Achieved','Daily Target','Deficit','DT Mins','Down Time Comments'],num:[2,3,4,5,6],
    data:R.map(r=>[usD(r.date),r.name,r.proc,r.ach,r.target,r.def,r.mins||'',r.comment]),cls:(r,c)=>c===5?(num(r[5])>0?'bad':'good'):''});
  else if(rpTab==='wk')rsheet=new Sheet($('#rs'),{name:'r_wk',ro:true,w:{3:190},left:[3],nameCol:3,onName:n=>openPerson(n),headers:['Week of','Week','Day','Name','Weekly Target- Reprice','Achieved prod','Deficit','Down Time'],num:[4,5,6],
    data:W.map(w=>[shortD(w.wk),'Week'+weekNo(w.wk),'Day '+w.days,w.name,w.target,w.ach,w.def,w.mins+' Mins']),cls:(r,c)=>c===6?(num(r[6])>0?'bad':'good'):''});
  else vMail(days,U,R,W);
  if(rpTab!=='mail'&&rsheet)rpHook(rsheet);
}
function greetNames(){const to=($('#mto')&&$('#mto').value)||cfg.mail.to||'',cc=($('#mcc')&&$('#mcc').value)||cfg.mail.cc||'';
  const nm=x=>{x=x.trim().replace(/<.*?>/g,'').replace(/["']/g,'');if(!x)return '';if(x.includes('@')){x=x.split('@')[0].split(/[._\-]/)[0];}else if(x.includes(',')){x=x.split(',').pop();}else x=x.split(/\s+/)[0];x=x.trim().split(/\s+/)[0]||'';return x?x.charAt(0).toUpperCase()+x.slice(1).toLowerCase():'';};
  const parts=(to+';'+cc).split(';').flatMap(p=>p.includes('@')?p.split(/[,\s]+/):[p]);
  const meT=toks(me.name).concat([String(me.msid||'').toUpperCase()]),out=[];
  parts.map(nm).forEach(n=>{if(!n)return;if(meT.includes(n.toUpperCase())||(n.toUpperCase()==='RAJU'&&meT.includes('RAJA'))||(n.toUpperCase()==='RAJA'&&meT.includes('RAJU')))return;if(!out.includes(n))out.push(n);});
  return out.length?out.join(', '):'Team';}
function mailHTML(days,R,W,inc){
  const col={good:'#92D050',warn:'#FFA500',bad:'#FF99CC','':'#ffffff'};const F="font-family:Arial;font-size:13px";
  const th=(s,bg='#4CAF19',c='#000')=>`<th style="background:${bg};color:${c};border:1px solid #000;padding:6px 10px;${F}">${s}</th>`;
  const td=(s,bg='#fff',al='center')=>`<td style="background:${bg};border:1px solid #000;padding:5px 10px;text-align:${al};${F}">${esc(s)}</td>`;
  let h=`<p style="font-family:Calibri,Arial;font-size:14px">Hi ${esc(greetNames())},<br><br>Please find the Repricing UOM &amp; Productivity report for ${range.from===range.to?fmtD(range.from):fmtD(range.from)+' to '+fmtD(range.to)}.</p>`;
  R=R.filter(r=>inMail(r.name));W=W.filter(w=>inMail(w.name));
  if(inc.uom)days.forEach(x=>{const U=filled(x.uom).map(uomRow).filter(r=>r.name&&inMail(r.name));if(!U.length)return;
    h+=`<table style="border-collapse:collapse;margin-bottom:12px"><tr><th colspan="6" style="background:#A9D08E;border:1px solid #000;padding:6px;${F}">${shortD(x.date)}</th></tr><tr>${['Name','Volume','Utilization','Efficiency','LC Efficiency','O/U'].map(s=>th(s)).join('')}</tr>`+
    U.map(r=>`<tr>${td(r.name.toUpperCase(),'#fff','left')}${td(isNaN(r.vol)?'':r.vol)}${td(f2(r.util)+'%',col[kind(r.util,'u')])}${td(f2(r.eff)+'%',col[kind(r.eff,'e')])}${td(f2(r.lc)+'%',col[kind(r.lc,'e')])}${td(f2(r.ou))}</tr>`).join('')+'</table>';});
  if(inc.rep&&R.length)h+=`<table style="border-collapse:collapse;margin-bottom:12px"><tr>${['Date','Name','Processed- Reprice','Total/ Achieved','Daily Target','Deficit','Down Time Comments'].map(s=>th(s,'#0070C0','#fff')).join('')}</tr>`+
    R.map(r=>`<tr>${td(usD(r.date))}${td(r.name,'#fff','left')}${td(r.proc)}${td(r.ach)}${td(r.target,'#DDEBF7')}${td(r.def)}${td(r.comment,'#fff','left')}</tr>`).join('')+'</table>';
  if(inc.wk&&W.length)h+=`<table style="border-collapse:collapse;margin-bottom:12px"><tr>${['Week','Name','Weekly Target- Reprice','Achieved prod','Deficit','Down Time'].map(s=>th(s,'#F4B084')).join('')}</tr>`+
    W.map(w=>`<tr>${td('Week'+weekNo(w.wk)+' · Day '+w.days,'#0070C0')}${td(w.name,'#fff','left')}${td(w.target,'#F8CBAD')}${td(w.ach)}${td(w.def)}${td(w.mins+' Mins')}</tr>`).join('')+'</table>';
  return h+`<p style="font-family:Calibri,Arial;font-size:14px">Warm Regards<br><b>${esc(me.name)}</b></p>`;}
function vMail(days,U,R,W){const inc=window._inc||(window._inc={uom:true,rep:true,wk:true});
  const subj=(cfg.mail.subject||'').replace('{date}',range.from===range.to?fmtD(range.to):fmtD(range.from)+' – '+fmtD(range.to));
  $('#rs').innerHTML=`<div class="row"><div class="grow"><div class="line" style="border:0"><span style="width:64px" class="sub">To</span><input class="in" id="mto" value="${esc(cfg.mail.to)}" aria-label="To"></div>
   <div class="line"><span style="width:64px" class="sub">Cc</span><input class="in" id="mcc" value="${esc(cfg.mail.cc)}" aria-label="Cc"></div><div class="line"><span style="width:64px" class="sub">Subject</span><input class="in" id="msub" value="${esc(subj)}" aria-label="Subject"></div>
   <div class="mailbox" id="mbody" style="margin-top:10px">${mailHTML(days,R,W,inc)}</div></div>
   <div class="side"><div class="cap">Include</div>${[['uom','UOM Summary'],['rep','Reprice Tracker'],['wk','Weekly Target']].map(x=>`<div class="line"><span>${x[1]}</span><button type="button" class="tg" aria-pressed="${inc[x[0]]}" data-inc="${x[0]}" aria-label="${x[1]}"></button></div>`).join('')}
   <div class="cap" style="margin-top:14px">People in mail · ${mailSel?mailSel.size+' selected':'All'}${mailTeam()?' · '+ic('lock',12)+' team list':''}</div>
   <div class="tools" style="gap:6px;margin-bottom:6px">${B('All',{sm:1,act:'mpa'})}${B('None',{sm:1,act:'mpn'})}</div>
   <div style="max-height:220px;overflow:auto;border:1px solid var(--bd);border-radius:10px;padding:4px">${(()=>{const n=[];[...U.map(r=>r.name),...R.map(r=>r.name)].forEach(v=>{if(v&&inTeam(v)&&!n.some(z=>nameMatch(z,v)))n.push(v);});return n.sort((a,b)=>a.localeCompare(b));})().map(v=>`<label style="display:flex;gap:7px;align-items:center;padding:4px 6px;font-size:12.5px;cursor:pointer"><input type="checkbox" data-mp="${esc(v)}" ${inMail(v)?'checked':''} style="accent-color:#16a34a">${esc(v)}</label>`).join('')}</div>
   <div class="tools" style="flex-direction:column;align-items:stretch;margin-top:12px">${B('Copy for Outlook',{k:'pri',i:'copy',act:'mcopy'})}${B('Open Outlook',{k:'mag',i:'mail',act:'mopen'})}${can('export')?B('Download Excel',{i:'download',act:'xl2'}):''}</div>
   <div class="sub" style="margin-top:10px">Open Outlook copies the report automatically — just press Ctrl+V in the mail body. Download the Excel file and attach it (browsers cannot attach files automatically).</div></div></div>`;
  $$('[data-inc]').forEach(b=>b.onclick=()=>{inc[b.dataset.inc]=!inc[b.dataset.inc];vMail(days,U,R,W);});
  ['#mto','#mcc'].forEach(id=>{const el=$(id);if(el)el.oninput=()=>{$('#mbody').innerHTML=mailHTML(days,R,W,inc);};});
  $('#mbody').innerHTML=mailHTML(days,R,W,inc);
  $$('[data-mp]').forEach(c=>c.onchange=()=>{const all=$$('[data-mp]');const sel=all.filter(x=>x.checked).map(x=>x.dataset.mp);mailSel=sel.length===all.length?null:new Set(sel);vMail(days,U,R,W);});
  on('[data-act=mpa]',()=>{mailSel=null;vMail(days,U,R,W);});on('[data-act=mpn]',()=>{mailSel=new Set();vMail(days,U,R,W);});
  on('[data-act=mcopy]',async()=>{const el=$('#mbody');try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([el.innerHTML],{type:'text/html'}),'text/plain':new Blob([el.innerText],{type:'text/plain'})})]);}
    catch(e){const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy');s.removeAllRanges();}toast('Copied — press Ctrl+V in Outlook');await log('MAIL COPY',range.from+'..'+range.to);});
  on('[data-act=mopen]',async()=>{const el=$('#mbody');try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([el.innerHTML],{type:'text/html'}),'text/plain':new Blob([el.innerText],{type:'text/plain'})})]);}catch(e){const r=document.createRange();r.selectNodeContents(el);const g=getSelection();g.removeAllRanges();g.addRange(r);document.execCommand('copy');g.removeAllRanges();}
    toast('Report copied — in Outlook just press Ctrl+V');log('MAIL OPEN',range.from+'..'+range.to);const q=encodeURIComponent;location.href=`mailto:${q($('#mto').value)}?cc=${q($('#mcc').value)}&subject=${q($('#msub').value)}&body=${q('')}`;});
  on('[data-act=xl2]',()=>exportRange(days));}

/* ---------------- EXCEL ---------------- */
function xlsXML(sheets){let o='<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#C2410C" ss:Pattern="Solid"/></Style><Style ss:ID="g"><Interior ss:Color="#92D050" ss:Pattern="Solid"/></Style><Style ss:ID="o"><Interior ss:Color="#FFA500" ss:Pattern="Solid"/></Style><Style ss:ID="p"><Interior ss:Color="#FF99CC" ss:Pattern="Solid"/></Style></Styles>';
  const used=new Set();for(const s of sheets){let n=String(s.name).replace(/[\\\/\?\*\[\]:]/g,'-').slice(0,31);while(used.has(n))n=n.slice(0,27)+'_'+used.size;used.add(n);o+=`<Worksheet ss:Name="${esc(n)}"><Table>`;
    s.rows.forEach((r,i)=>{o+='<Row>'+r.map((c,j)=>{const st=i===0?' ss:StyleID="h"':(s.st&&s.st[i]&&s.st[i][j]?` ss:StyleID="${s.st[i][j]}"`:'');const isN=typeof c==='number'&&isFinite(c);return `<Cell${st}><Data ss:Type="${isN?'Number':'String'}">${esc(c)}</Data></Cell>`;}).join('')+'</Row>';});o+='</Table></Worksheet>';}
  return o+'</Workbook>';}
function dl(name,content,type='application/vnd.ms-excel'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
async function exportRange(days){const sm={good:'g',warn:'o',bad:'p'};const U=days.flatMap(x=>filled(x.uom).map(r=>({d:x.date,...uomRow(r)}))).filter(r=>r.name);
  const R=days.flatMap(x=>filled(x.rep).map(r=>repRow(r,x.date))).filter(r=>r.name),W=weekly(days);
  const s1={name:'UOM Summary',rows:[['Date','Name','Volume','Utilization','Efficiency','LC Efficiency','O/U'],...U.map(r=>[shortD(r.d),r.name,r.vol,f2(r.util)+'%',f2(r.eff)+'%',f2(r.lc)+'%',isNaN(r.ou)?'':r.ou])],st:[[],...U.map(r=>[0,0,0,sm[kind(r.util,'u')],sm[kind(r.eff,'e')],sm[kind(r.lc,'e')],0])]};
  const s2={name:'Reprice Tracker',rows:[['Date','Name','Processed- Reprice','Total/ Achieved','Daily Target','Deficit','DT Mins','Down Time Comments'],...R.map(r=>[usD(r.date),r.name,r.proc,r.ach,r.target,r.def,r.mins,r.comment])]};
  const s3={name:'Weekly Target',rows:[['Week of','Week','Day','Name','Weekly Target- Reprice','Achieved prod','Deficit','Down Time'],...W.map(w=>[shortD(w.wk),'Week'+weekNo(w.wk),'Day '+w.days,w.name,w.target,w.ach,w.def,w.mins+' Mins'])]};
  dl(`Repricing_UOM_${range.from}_to_${range.to}.xls`,xlsXML([s1,s2,s3]));await log('EXPORT',range.from+'..'+range.to);}


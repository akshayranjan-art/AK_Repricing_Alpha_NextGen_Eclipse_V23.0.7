'use strict';
/* Alpha NextGen Eclipse · Repricing UOM & Productivity · V23.0.7 · part 3 of 7 (data) */
/* =====================================================================
   SHEET — Excel-like grid: drag-select, Delete/Backspace erase, Ctrl+C/V,
   type to edit, double-click edit, combo dropdown, header filters + sort
   ===================================================================== */
class Sheet{
  constructor(el,o){this.el=el;Object.assign(this,{headers:[],data:[],combo:{},computed:[],ro:false,editHead:false,minRows:22,cls:null,num:[],w:{},left:[],nameCol:-1,onName:null,big:false,cw:74,onChange(){},onHead(){},name:'sheet'},o);
    try{this.wd=JSON.parse(localStorage.getItem('rp23_w_'+this.name)||'{}');}catch(e){this.wd={};}
    this.filters={};this.a=[0,0];this.b=[0,0];this.drag=false;this.render();}
  get nH(){return this.headers.length;} get nC(){return this.nH+this.computed.length;}
  empty(r){return !r||!r.some(x=>String(x??'').trim());}
  val(r,c){if(c<this.nH)return String((r||[])[c]??'').trim();const x=this.computed[c-this.nH].fn(r||[]);return String(x.v??'');}
  pass(r){for(const c in this.filters){const s=this.filters[c];if(s&&!s.has(this.val(r,+c)))return false;}return true;}
  build(){const f=Object.values(this.filters).some(Boolean);this.view=[];this.data.forEach((r,i)=>{if((f||this.ro)&&this.empty(r))return;if(this.pass(r))this.view.push(i);});
    if(!this.ro&&!f){const n=Math.max(this.minRows-this.view.length,6);for(let k=0;k<n;k++)this.view.push(this.data.length+k);}}
  render(){
    this.build();const H=this.headers,L='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const W=c=>this.wd[c]||this.w[c]||(c>=this.nH?this.cw:130);let tw=42;for(let c=0;c<this.nC;c++)tw+=W(c);
    let h=`<colgroup><col style="width:42px">${[...Array(this.nC)].map((_,c)=>`<col data-cw="${c}" style="width:${W(c)}px">`).join('')}</colgroup><thead><tr><th class="lt rn"></th>${[...Array(this.nC)].map((_,c)=>`<th class="lt">${L[c]||''}</th>`).join('')}</tr><tr><th class="hd rn">#</th>`;
    for(let c=0;c<this.nC;c++){const nm=c<this.nH?H[c]:this.computed[c-this.nH].name;h+=`<th class="hd ${c>=this.nH?'cmp':''}" data-h="${c}"><span class="hn" title="${esc(nm)}">${esc(nm)}</span><button type="button" class="fb ${this.filters[c]?'on':''}" data-fc="${c}" aria-label="Filter ${esc(nm)}">▼</button><span class="rz" data-rz="${c}" title="Drag to resize column"></span></th>`;}
    h+='</tr></thead><tbody>';
    this.view.forEach((di,vr)=>{const r=this.data[di]||[];h+=`<tr><td class="rn">${vr+1}</td>`;
      for(let c=0;c<this.nC;c++){let v,k='';if(c<this.nH){v=r[c]??'';if(this.cls&&!this.empty(r))k=this.cls(r,c)||'';}else if(!this.empty(r)){const x=this.computed[c-this.nH].fn(r);v=x.v;k='cmp '+(this.computed[c-this.nH].ed?'edc ':'')+(x.k||'');}else{v='';k='cmp'+(this.computed[c-this.nH].ed?' edc':'');}
        if(this.num.includes(c)||(c>=this.nH&&this.computed[c-this.nH].n))k+=' n';if(this.left.includes(c))k+=' lft';
        if(c===this.nameCol&&this.onName&&String(v).trim())k+=' nm';
        h+=`<td data-r="${vr}" data-c="${c}" class="${k}" ${String(v).length>18?`title="${esc(v)}"`:''}>${esc(v)}</td>`;}
      h+='</tr>';});
    h+='</tbody>';
    this.el.innerHTML=`<div class="xl ${this.ro?'ro':''} ${this.big?'big':''}" tabindex="0"><table class="g" style="width:${tw}px">${h}</table></div><div class="sbar"></div>`;
    this.box=$('.xl',this.el);this.bind();this.paint();}
  td(r,c){return this.box.querySelector(`td[data-r="${r}"][data-c="${c}"]`);}
  rect(){return [Math.min(this.a[0],this.b[0]),Math.min(this.a[1],this.b[1]),Math.max(this.a[0],this.b[0]),Math.max(this.a[1],this.b[1])];}
  paint(){const [r1,c1,r2,c2]=this.rect();$$('td.sel,td.cur',this.box).forEach(t=>t.classList.remove('sel','cur'));
    let n=0,s=0,cnt=0;for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++){const t=this.td(r,c);if(!t)continue;t.classList.add('sel');const x=num(t.textContent);if(t.textContent.trim())cnt++;if(!isNaN(x)){s+=x;n++;}}
    const t=this.td(this.a[0],this.a[1]);if(t)t.classList.add('cur');
    const rows=this.data.filter(r=>!this.empty(r)).length,shown=this.view.filter(i=>i<this.data.length&&!this.empty(this.data[i])).length;
    $('.sbar',this.el).innerHTML=`<span>Rows <b>${shown}</b>${shown!==rows?' / '+rows:''}</span><span>Selected <b>${r2-r1+1}×${c2-c1+1}</b></span><span>Count <b>${cnt}</b></span>${n?`<span>Sum <b>${+s.toFixed(2)}</b></span><span>Avg <b>${(s/n).toFixed(2)}</b></span>`:''}${Object.values(this.filters).some(Boolean)?'<span class="chip good">Filter ON</span>':''}${this.ro?'<span class="chip">Read only</span>':''}`;}
  dr(vr){return this.view[vr];}
  ensure(di){while(this.data.length<=di)this.data.push([]);return this.data[di];}
  editable(c){return c<this.nH||!!(this.computed[c-this.nH]&&this.computed[c-this.nH].ed);}
  setCell(vr,c,v){if(!this.editable(c))return;let di=this.dr(vr);if(di===undefined)di=this.data.length;const r=this.ensure(di);while(r.length<this.nH)r.push('');r[c]=v;}
  bind(){
    const B=this.box;
    B.addEventListener('mousedown',e=>{const t=e.target.closest('td[data-r]');if(!t)return;if(this.ed)this.commit();e.preventDefault();B.focus();const p=[+t.dataset.r,+t.dataset.c];
      if(e.shiftKey)this.b=p;else{this.a=p;this.b=p;}this.drag=true;this.paint();});
    B.addEventListener('mouseover',e=>{if(!this.drag)return;const t=e.target.closest('td[data-r]');if(!t)return;this.b=[+t.dataset.r,+t.dataset.c];this.paint();});
    B.addEventListener('mousedown',()=>{const up=()=>{this.drag=false;document.removeEventListener('mouseup',up);};document.addEventListener('mouseup',up);});
    B.addEventListener('dblclick',e=>{const t=e.target.closest('td[data-r]');if(!t)return;const c=+t.dataset.c;
      if(this.onName&&c===this.nameCol&&(this.ro||e.ctrlKey)&&t.textContent.trim())return this.onName(t.textContent.trim());this.edit(+t.dataset.r,c);});
    $$('.rz',B).forEach(z=>z.onmousedown=e=>{e.preventDefault();e.stopPropagation();const c=+z.dataset.rz,col=B.querySelector(`col[data-cw="${c}"]`),tb=$('table.g',B),x0=e.clientX,w0=col.getBoundingClientRect().width||parseFloat(col.style.width),t0=tb.offsetWidth;z.classList.add('on');
      const mv=ev=>{const w=Math.max(50,w0+ev.clientX-x0);col.style.width=w+'px';tb.style.width=(t0+w-w0)+'px';this.wd[c]=Math.round(w);};
      const up=()=>{z.classList.remove('on');document.removeEventListener('mousemove',mv);document.removeEventListener('mouseup',up);localStorage.setItem('rp23_w_'+this.name,JSON.stringify(this.wd));};
      document.addEventListener('mousemove',mv);document.addEventListener('mouseup',up);});
    B.addEventListener('keydown',e=>this.key(e));
    B.addEventListener('paste',e=>{if(this.ed||this.ro)return;e.preventDefault();this.paste(e.clipboardData.getData('text/plain'));});
    B.addEventListener('copy',e=>{if(this.ed)return;e.preventDefault();e.clipboardData.setData('text/plain',this.tsv());toast('Copied');});
    $$('.fb,.rz',B).forEach(b=>b.addEventListener('mousedown',e=>e.stopPropagation()));
    $$('.fb',B).forEach(b=>b.onclick=e=>{e.stopPropagation();this.fpop(+b.dataset.fc,b);});
    if(this.editHead)$$('th.hd[data-h]',B).forEach(th=>th.ondblclick=()=>{const c=+th.dataset.h;if(c>=this.nH)return;const nm=prompt('New header name',this.headers[c]);if(nm&&nm.trim()){this.headers[c]=nm.trim();this.onHead();this.render();}});
  }
  tsv(){const [r1,c1,r2,c2]=this.rect();const o=[];for(let r=r1;r<=r2;r++){const row=[];for(let c=c1;c<=c2;c++){const t=this.td(r,c);row.push(t?t.textContent:'');}o.push(row.join('\t'));}return o.join('\n');}
  move(dr,dc,ext){const mr=this.view.length-1,mc=this.nC-1;const p=ext?this.b:this.a;const n=[Math.max(0,Math.min(mr,p[0]+dr)),Math.max(0,Math.min(mc,p[1]+dc))];
    if(ext)this.b=n;else{this.a=n;this.b=n;}this.paint();const t=this.td(...n);t&&t.scrollIntoView({block:'nearest',inline:'nearest'});}
  key(e){if(this.ed)return;const c=e.ctrlKey||e.metaKey,k=e.key;
    if(k==='ArrowDown'){e.preventDefault();return this.move(1,0,e.shiftKey);}if(k==='ArrowUp'){e.preventDefault();return this.move(-1,0,e.shiftKey);}
    if(k==='ArrowRight'){e.preventDefault();return this.move(0,1,e.shiftKey);}if(k==='ArrowLeft'){e.preventDefault();return this.move(0,-1,e.shiftKey);}
    if(k==='Tab'){e.preventDefault();return this.move(0,e.shiftKey?-1:1);}if(k==='Enter'){e.preventDefault();return this.move(1,0);}
    if(c&&k.toLowerCase()==='a'){e.preventDefault();this.a=[0,0];this.b=[this.view.length-1,this.nC-1];return this.paint();}
    if(c&&k.toLowerCase()==='c'){if(!navigator.clipboard)return;e.preventDefault();navigator.clipboard.writeText(this.tsv()).then(()=>toast('Copied')).catch(()=>{});return;}
    if(c&&k.toLowerCase()==='v')return;
    if(this.ro)return;
    if(k==='Delete'||k==='Backspace'){e.preventDefault();return this.erase();}
    if(k==='F2'){e.preventDefault();return this.edit(...this.a);}
    if(k.length===1&&!c&&!e.altKey){e.preventDefault();this.edit(this.a[0],this.a[1],k);}}
  erase(){if(this.ro)return;const [r1,c1,r2,c2]=this.rect();let n=0;for(let r=r1;r<=r2;r++){const di=this.dr(r);if(di===undefined||di>=this.data.length)continue;for(let c=c1;c<=c2;c++){if(!this.editable(c))continue;if(this.data[di][c]){this.data[di][c]='';n++;}}}
    this.compact();this.onChange();this.render();toast(n+' cells cleared');}
  compact(){while(this.data.length&&this.empty(this.data[this.data.length-1]))this.data.pop();}
  edit(r,c,first){if(this.ro||!this.editable(c))return;const t=this.td(r,c);if(!t)return;const di=this.dr(r),cur=(this.data[di]||[])[c]??'';
    t.classList.add('ed');const lid=this.combo[c]?'dl_'+this.name+c:'';t.innerHTML=`<input ${lid?`list="${lid}"`:''} aria-label="Cell">${lid?`<datalist id="${lid}">${this.combo[c]().map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:''}`;
    const i=$('input',t);i.value=first!==undefined?first:cur;this.ed={r,c,i};i.focus();if(first===undefined)i.select();
    i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();this.commit();this.move(1,0);}else if(e.key==='Tab'){e.preventDefault();this.commit();this.move(0,e.shiftKey?-1:1);}else if(e.key==='Escape'){this.ed=null;this.render();this.box.focus();}};
    i.onblur=()=>setTimeout(()=>{if(this.ed&&this.ed.i===i)this.commit(true);},120);}
  commit(silent){const e=this.ed;if(!e)return;this.ed=null;this.setCell(e.r,e.c,e.i.value.trim());this.compact();this.onChange();this.render();if(!silent)this.box.focus();}
  paste(txt){if(this.ro)return;let L=String(txt).replace(/\r/g,'').split('\n');while(L.length&&!L[L.length-1].trim())L.pop();if(!L.length)return;
    let g=L.map(l=>l.split('\t'));const hn=this.headers.map(x=>x.toLowerCase().replace(/[^a-z]/g,''));
    if(g[0].filter(x=>hn.includes(String(x).toLowerCase().replace(/[^a-z]/g,''))).length>=2)g.shift();if(!g.length)return;
    const [r0,c0]=this.rect();
    if(this.name==='rep'&&c0===0)g=g.map(r=>{const x=r.slice(0,3);const cm=r.slice(3).map(t=>String(t).trim()).find(t=>t&&isNaN(num(t))&&!/^absent$/i.test(t));x.push(cm||'');return x;});const tgt=g.map((_,i)=>{const di=this.view[r0+i];return di===undefined?null:di;});
    g.forEach((row,i)=>{let di=tgt[i];if(di===null)di=Math.max(this.data.length,...tgt.filter(x=>x!==null).map(x=>x+1));tgt[i]=di;const r=this.ensure(di);while(r.length<this.nH)r.push('');
      row.forEach((v,j)=>{if(this.editable(c0+j))r[c0+j]=String(v).trim();});});
    this.compact();this.onChange();this.render();toast(g.length+' rows pasted');}
  fpop(c,btn){$$('.fpop').forEach(p=>p.remove());const vals={};this.data.forEach(r=>{if(this.empty(r))return;const v=this.val(r,c);vals[v]=(vals[v]||0)+1;});
    const keys=Object.keys(vals).sort((x,y)=>{const a=num(x),b=num(y);return !isNaN(a)&&!isNaN(b)?a-b:x.localeCompare(y);});const cur=this.filters[c];
    const p=document.createElement('div');p.className='fpop';const rc=btn.getBoundingClientRect();p.style.left=Math.max(scrollX+8,Math.min(rc.left+scrollX-110,scrollX+innerWidth-268))+'px';p.style.top=(rc.bottom+scrollY+6)+'px';
    p.innerHTML=`<div class="tools">${B('A→Z',{sm:1,act:'az'})}${B('Z→A',{sm:1,act:'za'})}<span class="sp"></span>${B('Clear',{sm:1,k:'dan',act:'cl'})}</div>
      <input class="in" placeholder="Search…" style="margin-top:8px" aria-label="Search values"><div class="lst"><label><input type="checkbox" data-all checked>(Select all)</label>${keys.map(k=>`<label><input type="checkbox" data-v="${esc(k)}" ${!cur||cur.has(k)?'checked':''}>${esc(k||'(Blanks)')} <span class="sub">(${vals[k]})</span></label>`).join('')}</div>
      <div class="tools">${B('OK',{k:'pri',sm:1,act:'ok'})}${B('Cancel',{sm:1,act:'x'})}</div>`;
    document.body.appendChild(p);const close=()=>p.remove();
    $('input.in',p).oninput=e=>{const q=e.target.value.toLowerCase();$$('label',$('.lst',p)).forEach((l,i)=>{if(i)l.style.display=l.textContent.toLowerCase().includes(q)?'':'none';});};
    $('[data-all]',p).onchange=e=>$$('[data-v]',p).forEach(x=>{if(x.closest('label').style.display!=='none')x.checked=e.target.checked;});
    const sort=d=>{const em=this.data.filter(r=>this.empty(r)),fl=this.data.filter(r=>!this.empty(r));fl.sort((x,y)=>{const a=this.val(x,c),b=this.val(y,c),na=num(a),nb=num(b);return d*(!isNaN(na)&&!isNaN(nb)?na-nb:a.localeCompare(b));});this.data.splice(0,this.data.length,...fl,...em);this.compact();this.onChange(true);close();this.render();};
    $('[data-act=az]',p).onclick=()=>sort(1);$('[data-act=za]',p).onclick=()=>sort(-1);
    $('[data-act=cl]',p).onclick=()=>{delete this.filters[c];close();this.render();this.onFilter&&this.onFilter(c,null);};$('[data-act=x]',p).onclick=close;
    $('[data-act=ok]',p).onclick=()=>{const s=new Set($$('[data-v]',p).filter(x=>x.checked).map(x=>x.dataset.v));this.filters[c]=s.size===keys.length?null:s;close();this.render();this.onFilter&&this.onFilter(c,this.filters[c]);};
    setTimeout(()=>document.addEventListener('mousedown',function h(e){if(!p.contains(e.target)){p.remove();document.removeEventListener('mousedown',h);}}),0);}
}

/* ---------------- data ---------------- */
const tgt=()=>cfg.target;
const ABS=/absent|leave|holiday|week\s*off|^\s*(al|pl|sl|wo|lop)\s*$/i;
const ovr=(r,i)=>{const v=r[i];if(v===undefined||v===null||String(v).trim()==='')return null;const n=num(v);return isNaN(n)?null:n;};
const repRow=(r,d)=>{const absent=ABS.test(String(r[2]||''))||ABS.test(String(r[4]||''));const p=num(r[2]);const a=ovr(r,4)??(isNaN(p)?0:p);
  const tg=ovr(r,5)??(absent?0:tgt());const df=absent&&ovr(r,4)===null?0:tg-a;const m=mins(r[3]);
  return {date:anyDate(r[0])||d,name:String(r[1]||'').trim(),absent,proc:absent&&!a?'Absent':a,ach:a,target:tg,def:df,comment:String(r[3]||''),mins:m,wh:absent?'0.00':hm(480-m)};};
const uomRow=r=>({name:String(r[0]||'').trim(),vol:num(r[1]),util:pct(r[2]),eff:pct(r[3]),lc:pct(r[4]),ou:num(r[5])});
const filled=a=>(a||[]).filter(r=>r&&r.some(x=>String(x??'').trim()));
async function savedDates(){const s=new Set((await ls('Data')).map(n=>n.trim()).filter(n=>/^\d{4}-\d{2}-\d{2}\.rpx$/i.test(n)).map(n=>n.slice(0,10)));
  return [...s].sort();}
async function syncNow(){try{srvErr='';dir=NEON;cache={};const keep=me;await loadStore();me=users.find(u=>keep&&u.msid.toLowerCase()===keep.msid.toLowerCase())?Object.assign(users.find(u=>u.msid.toLowerCase()===keep.msid.toLowerCase()),{pcNow:keep.pcNow,sid:keep.sid}):keep;
  if(cur.date&&!cur.dirty)await loadWork(cur.date);const n=(await savedDates()).length;toast(srvErr?'Server read problem: '+srvErr:'Synced · '+n+' saved date(s) found on server');render();}catch(e){toast('Sync failed: '+e.message);}}
async function getDay(d){if(cache[d]!==undefined)return cache[d];cache[d]=await rd(dataP(d),null);return cache[d];}
async function rangeData(from=range.from,to=range.to){const S=new Set(await savedDates());const out=[];for(let d=from;d<=to;d=addD(d,1)){let x=S.has(d)?await getDay(d):null;
  if(d===cur.date&&(cur.dirty||!x))x={date:d,rep:filled(cur.rep),uom:filled(cur.uom),live:true};if(x)out.push(x);}return out;}
async function backRows(v){const S=new Set(await savedDates()),out=[],seen=new Set();for(let d=v.from;d<=v.to;d=addD(d,1)){if(!S.has(d))continue;const y=await getDay(d);((y&&y.rep)||[]).forEach(r=>{if(!r||!String(r[1]||'').trim())return;const k=(anyDate(r[0])||d)+'|'+String(r[1]).trim().toLowerCase();if(!seen.has(k)){seen.add(k);out.push(JSON.parse(JSON.stringify(r)));}});}out.sort((a,b)=>String(anyDate(a[0])||'9').localeCompare(String(anyDate(b[0])||'9')));return out;}
async function loadWork(d){cur.date=d;delete cache[d];const x=await getDay(d);cur.rep=x?JSON.parse(JSON.stringify(x.rep||[])):[];cur.uom=x?JSON.parse(JSON.stringify(x.uom||[])):[];
  cur.locked=!!(x&&x.locked);cur.unlocked=false;cur.dirty=false;cur.savedAt=x?x.savedAt:null;cur.savedBy=x?x.savedBy:null;}
function weekly(days){const W={};days.forEach(x=>filled(x.rep).forEach(r=>{const R=repRow(r,x.date);if(!R.name)return;const wk=monday(R.date),k=wk+'|'+R.name.toLowerCase();
  W[k]=W[k]||{wk,name:R.name,dates:new Set(),ach:0,mins:0,tg:0,df:0};W[k].dates.add(R.date);W[k].ach+=R.ach;W[k].mins+=R.mins;W[k].tg+=R.target;W[k].df+=R.def;}));
  return Object.values(W).sort((a,b)=>a.wk.localeCompare(b.wk)||a.name.localeCompare(b.name)).map(w=>({...w,days:w.dates.size,target:w.tg,def:w.df}));}


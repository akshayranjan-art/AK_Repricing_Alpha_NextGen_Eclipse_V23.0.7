'use strict';
/* Alpha NextGen Eclipse · UOM Summary & Productivity · V23.0.7 · part 1 of 7 (core) */
/* =====================================================================
   Alpha NextGen Eclipse — UOM Summary & Productivity · V23.0.7
   Server folder = encrypted store (.rpx). Admin locked to aranja14 / PC …2RJJ.
   ===================================================================== */
const APP={ver:'V23.0.7',build:'Build 7 · Final · Nov 2026',expiry:'2027-12-31'};
const ADMIN_MSID='aranja14',ADMIN_EMP='001328467',ADMIN_PC_END='2rjj';
const ADMIN_PW0='00dcb9f336caaa235697f9b0242da315b6d74753897d1f563244858e59b3db14';
const ROSTER0=['Raja Selvarasu','Sanjay G C','Somashekar N','Chaithanya PP','Nayana C S'];
const SEED=[['rselvar4','001038361','Raja Selvarasu','raja.selvarasu@optum.com','LHTU05CG230322J','U8P'],['av100','000890351','Abhinay S V','abhinay.v@optum.com','LHTU05CG2122K58','ABV'],['sn141','002300314','Somashekar N','somashekar_n@optum.com','LHTU05CG2303229','SNO'],['sc72','002241706','Sanjay G C','sanjay.chandrusheker@optum.com','','F1V'],['cpp1','001874044','Chaithanya PP','chaithanya.p@optum.com','','MHH'],['ncs2','001843870','Nayana C S','nayana.cs@uhc.com','','NCS']];
const LIB0=[['NDM issue',30],['NDM freeze + manual resolving',30],['NDM slowness',20],['Meeting with manager',30],['Huddle',30],['Meeting with Vinesh',20],['Automation meeting',50],['Self evaluation',15],['System restart',15]];
const normN=n=>String(n||'').replace(/^'+/,'').trim();
const rosterOn=()=>!!(cfg&&cfg.rosterOn&&cfg.roster&&cfg.roster.length);
function RD(days){if(!rosterOn())return days;const ok=n=>cfg.roster.some(r=>nameMatch(r,normN(n)));return days.map(x=>x?Object.assign({},x,{rep:(x.rep||[]).filter(r=>r&&ok(r[1])),uom:(x.uom||[]).filter(r=>r&&ok(r[0]))}):x);}
const isAdmId=v=>{v=String(v||'').trim().toLowerCase();return v===ADMIN_MSID||v.replace(/^0+/,'')===ADMIN_EMP.replace(/^0+/,'');};
const isAdminPC=pc=>String(pc||'').trim().toLowerCase().endsWith(ADMIN_PC_END);
const PERMS=[['paste','Paste & edit'],['headers','Edit headers'],['save','Master save'],['reports','Reports'],['mail','Mail report'],['export','Excel export'],['comments','Downtime library'],['tabUom','UOM Summary tab'],['tabWk','Weekly Target tab'],['dump','Dump selected / all'],['addrows','+10 rows'],['resethead','Reset headers'],['ppl','People 360'],['srv','Server tab'],['del','Delete saved data'],['edit','Unlock / edit saved date'],['noidle','No idle auto-logout']];
const NEWK=['tabUom','tabWk','dump','addrows','resethead','ppl','srv','noidle'];
const allPerms=v=>Object.fromEntries(PERMS.map(p=>[p[0],v]));
const NEWPERMS=()=>Object.assign(allPerms(false),{paste:true,save:true,reports:true,mail:true,export:true,tabUom:true,tabWk:true,dump:true,addrows:true,ppl:true,srv:true});
const DEF_HEAD={rep:['Date','Name','Processed','Down Time Comments'],uom:['Name','Volume','Utilization','Efficiency','LC Efficiency','O/U']};
const SRV=()=>localStorage.getItem('rp23_srvname')||'UOM Summary and Productivity Tools';let rootH=null;
const F={cfg:'UOM_RP_Config.rpx',users:'UOM_RP_Users.rpx',sec:'UOM_RP_Security.rpx'};
const DEF_CFG=()=>({ver:APP.ver,expiry:APP.expiry,target:344,
  th:{utilBad:85,effBad:90,effWarn:110},
  mail:{to:'Kumar, Vinesh',cc:'',subject:'UOM Summary & Productivity — {date}',adminEmail:'',webhook:''},
  sec:{f12:true,ctrlU:true,rightClick:true,ctrlPS:true,copyBlock:false,onePC:true,oneSession:true,rememberPw:true,autoLogout:0,maxFails:5},
  keep:{logs:30,backups:30},headers:JSON.parse(JSON.stringify(DEF_HEAD)),
  lib:[['NDM issue',30],['NDM freeze + manual resolving',30],['Meeting with manager',30],['One to one',20],['QVC meeting',35],['Doing reports',15],['System restart',15],['Self evaluation',15],['NDM slowness',20]]});
const DEF_ADMIN=()=>({msid:ADMIN_MSID,empId:ADMIN_EMP,name:'Akshay Ranjan',email:'',team:'Admin',pc:'',role:'Admin',pw:ADMIN_PW0,validTill:APP.expiry,active:true,perms:allPerms(true),created:new Date().toISOString()});

let dir=null,cfg=null,users=[],secS={fails:{},locked:{},alerts:[]},me=null,asUser=null;
let mailSel=null,wkSel=null,backV=null,view='dash',wsTab='rep',rpTab='uom',adTab='users',uomMode='day';
let range={from:null,to:null};
let cur={date:null,rep:[],uom:[],locked:false,unlocked:false,dirty:false,savedAt:null,savedBy:null};
let tamper=new Set(),usersBroken=false,hbTimer=null,idleTimer=null,cache={};

/* ---------------- utils ---------------- */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const z2=n=>String(n).padStart(2,'0');
const iso=(d=new Date())=>d.getFullYear()+'-'+z2(d.getMonth()+1)+'-'+z2(d.getDate());
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d);};
const fmtD=s=>pd(s).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
const shortD=s=>{const d=pd(s);return d.getDate()+'-'+d.toLocaleString('en',{month:'short'});};
const usD=s=>{const d=pd(s);return (d.getMonth()+1)+'/'+d.getDate()+'/'+d.getFullYear();};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const s=String(v??'').replace(/[,%\s]/g,'');return s===''?NaN:Number(s);};
const pct=v=>{const r=String(v??'');let n=num(v);if(isNaN(n))return NaN;if(!r.includes('%')&&Math.abs(n)<=3)n*=100;return n;};
const f2=n=>isNaN(n)?'':Number(n).toFixed(2);
const mins=t=>{let s=0;String(t||'').replace(/(\d+(?:\.\d+)?)\s*(?:mins?|minutes?|m)\b/gi,(_,n)=>{s+=Number(n);});return s;};
const hm=m=>{m=Math.max(0,m);return Math.floor(m/60)+'.'+z2(Math.round(m%60));};
const daysAgo=s=>Math.floor((pd(iso())-pd(s))/864e5);
const monday=s=>{const d=pd(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d);};
const weekNo=s=>Math.ceil(pd(monday(s)).getDate()/7);
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function anyDate(v){const s=String(v??'').trim();if(!s)return null;let m;
  if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return m[1]+'-'+z2(m[2])+'-'+z2(m[3]);
  if(m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/)){let y=+m[3];if(y<100)y+=2000;return y+'-'+z2(m[1])+'-'+z2(m[2]);}
  if(m=s.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[A-Za-z]*[-\s]?(\d{2,4})?$/)){const mo=MON[m[2].toLowerCase()];if(!mo)return null;let y=m[3]?+m[3]:new Date().getFullYear();if(y<100)y+=2000;return y+'-'+z2(mo)+'-'+z2(m[1]);}
  if(/^\d{5}$/.test(s)){const d=new Date(Date.UTC(1899,11,30)+Number(s)*864e5);return d.getUTCFullYear()+'-'+z2(d.getUTCMonth()+1)+'-'+z2(d.getUTCDate());}
  return null;}
function toast(t){const e=document.createElement('div');e.textContent=t;$('#toast').appendChild(e);setTimeout(()=>e.remove(),3800);}
const isAdm=()=>!!me&&me.role==='Admin'&&String(me.msid).toLowerCase()===ADMIN_MSID&&!asUser;
const can=p=>{if(!me)return false;if(p==='admin')return isAdm();if(me.role==='Admin'&&!asUser)return true;if(['SME','Manager'].includes(me.role))return p!=='noidle'||!!(me.perms&&me.perms.noidle);return !!(me.perms&&me.perms[p]);};
const FULLNAME=/raja\s*selvarasu|\braju\b|abhinay|abninay/i,FULLMSID=['rselvar4','av100'];
const kind=(v,t)=>{const T=cfg.th;if(isNaN(v))return '';if(t==='u')return v<T.utilBad?'bad':'good';return v<T.effBad?'bad':(v>T.effWarn?'warn':'good');};
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('rp23|'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}

/* ---------------- icons ---------------- */
const IC={home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',grid:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',server:'<rect x="4" y="3" width="16" height="7" rx="2"/><rect x="4" y="14" width="16" height="7" rx="2"/><path d="M8 6.5h.01M8 17.5h.01"/>',
 shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',plug:'<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',pc:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',save:'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
 check:'<path d="M5 12l5 5 9-10"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',download:'<path d="M12 4v12M7 11l5 5 5-5M4 18v2h16v-2"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
 bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',plus:'<path d="M12 5v14M5 12h14"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',logout:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
 history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5 6.5-5s5.7 1.5 6.5 5"/><circle cx="17" cy="9" r="2.5"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
 eraser:'<path d="M3 17l8-8 7 7-4 4H7z"/><path d="M14 20h7"/>',filter:'<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',week:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h3M12 14h5"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'};
const ic=(n,s=17)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||''}</svg>`;
let _eln=0;const ECL=String.raw`<div class="ecl-logo" role="img" aria-label="OPTUM Alpha NEXTgeN Eclipse"><div class="el-b"><div class="el-l1"><svg class="el-O" style="width:4.2em;height:4.2em" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="O"><defs><linearGradient id="ecloa" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#d63a00"/><stop offset="1" stop-color="#ffc94a"/></linearGradient><linearGradient id="eclol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="eclos" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="eclok"><rect width="120" height="120" fill="#000"/><circle cx="60" cy="60" r="50" fill="#fff"/><circle cx="74" cy="52" r="44" fill="#000"/></mask><mask id="ecloj"><rect width="120" height="120" fill="#000"/><circle cx="68" cy="54" r="36" fill="#fff"/><circle cx="58" cy="64" r="33" fill="#000"/></mask></defs><rect class="el-dp" width="120" height="120" fill="#3a0d00" mask="url(#eclok)" transform="translate(3 4.5)"/><rect class="el-dp" width="120" height="120" fill="#3a0d00" mask="url(#eclok)" transform="translate(1.5 2.2)"/><rect width="120" height="120" fill="url(#ecloa)" mask="url(#eclok)"/><rect width="120" height="120" fill="url(#eclol)" mask="url(#eclok)"/><g mask="url(#eclok)"><rect class="el-sw" x="-40" y="-10" width="26" height="140" fill="url(#eclos)"/></g><rect width="120" height="120" fill="#3a2218" mask="url(#ecloj)"/><rect width="120" height="120" fill="url(#eclol)" opacity=".45" mask="url(#ecloj)"/><g transform="translate(66 58) scale(.4) translate(-100 -100)"><defs><linearGradient id="ecloz1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".55" stop-color="#ff8a1f"/><stop offset="1" stop-color="#e02a00"/></linearGradient><radialGradient id="eclozm" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#16256a"/><stop offset="1" stop-color="#04071a"/></radialGradient><radialGradient id="eclozo"><stop offset=".55" stop-color="#ff8a1f" stop-opacity=".6"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></radialGradient><radialGradient id="eclozx"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff0a0"/><stop offset="1" stop-color="#fff0a0" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="92" fill="url(#eclozo)"/><g class="el-rr" stroke="url(#ecloz1)" stroke-width="3" stroke-linecap="round" opacity=".8"><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(0 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(30 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(60 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(90 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(120 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(150 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(180 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(210 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(240 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(270 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(300 100 100)"/><line x1="100" y1="10" x2="100" y2="-4" transform="rotate(330 100 100)"/></g><circle cx="100" cy="100" r="64" fill="url(#eclozm)" stroke="url(#ecloz1)" stroke-width="6"/><ellipse cx="100" cy="66" rx="46" ry="24" fill="#fff" opacity=".13"/><g class="el-ff"><path d="M138 34L143 58L167 64L143 70L138 94L133 70L109 64L133 58Z" fill="url(#eclozx)"/><circle cx="138" cy="64" r="4" fill="#fff"/></g><circle r="3.5" fill="#fff"><animateMotion dur="16s" repeatCount="indefinite" path="M100 30A70 70 0 1 1 99.9 30"/></circle></g></svg><span class="el-t el-pt" data-t="PTUM" style="--d:0s"><b>PTUM</b></span></div><div class="el-l2"><span class="el-wd"><svg class="el-A" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="eclaa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".55" stop-color="#ff8a1f"/><stop offset="1" stop-color="#e02a00"/></linearGradient><linearGradient id="eclash" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/><animateTransform attributeName="gradientTransform" type="translate" values="-1 0;1 0;1 0" keyTimes="0;.55;1" dur="3.5s" repeatCount="indefinite"/></linearGradient><radialGradient id="eclax"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff0a0"/><stop offset="1" stop-color="#fff0a0" stop-opacity="0"/></radialGradient></defs><path d="M10 98L50 8L90 98" fill="none" stroke="#3a0d00" stroke-width="15" stroke-miterlimit="8" transform="translate(3 4)"/><path d="M10 98L50 8L90 98" fill="none" stroke="url(#eclaa)" stroke-width="15" stroke-miterlimit="8"/><path d="M10 98L50 8L90 98" fill="none" stroke="url(#eclash)" stroke-width="15" stroke-miterlimit="8"/><polygon points="0,72 104,36 52,68" fill="#fff" opacity=".95"/><g class="el-ff"><path d="M84 8L87 24L103 28L87 32L84 48L81 32L65 28L81 24Z" fill="url(#eclax)"/></g></svg><span class="el-t el-lp" data-t="LPHA" style="--d:0s"><b>LPHA</b></span></span><span class="el-t el-nx" data-t="NEXTgeN" style="--d:0s"><b>NEXTgeN</b></span><span class="el-t el-ec" data-t="ECLIPSE" style="--d:0.4s"><b>ECLIPSE</b></span></div></div></div>`;
const eclLogo=(px=13,cls='')=>{_eln++;return ECL.replace(/ecl[a-z0-9]+/g,m=>m+'_'+_eln).replace('class="ecl-logo"','class="ecl-logo '+cls+'" style="font-size:'+px+'px"');};
const logo=(s=46)=>`<svg width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="lg" cx="40%" cy="35%"><stop offset="0" stop-color="#fde68a"/><stop offset=".55" stop-color="#f97316"/><stop offset="1" stop-color="#9d174d"/></radialGradient></defs><circle cx="24" cy="24" r="19" fill="url(#lg)"/><circle cx="31" cy="18" r="16" fill="#2a170c"/><circle cx="24" cy="24" r="22" fill="none" stroke="#fbbf24" stroke-width="1.2" stroke-dasharray="2 4" opacity=".8"/></svg>`;
const B=(label,o={})=>`<button type="button" class="b3 ${o.k||''} ${o.sm?'sm':''} ${o.on?'on':''} ${label?'':'ico'}" ${o.act?`data-act="${o.act}"`:''} ${o.arg!==undefined?`data-arg="${esc(o.arg)}"`:''} ${o.dis?'disabled':''} ${o.t?`title="${esc(o.t)}" aria-label="${esc(o.t)}"`:''} ${o.on!==undefined?`aria-pressed="${!!o.on}"`:''}>${o.i?ic(o.i,o.sm?15:17):''}${label}</button>`;
const on=(sel,fn,root=document)=>$$(sel,root).forEach(e=>e.onclick=ev=>fn(e.dataset.arg,e,ev));

/* ---------------- crypto store ---------------- */
let KEY=null;const _k=['AnE#Rp23','0rb!t-Saffr0n','2rjj~eclipse','V23.0.7'];
async function key(){if(KEY)return KEY;const b=await crypto.subtle.importKey('raw',new TextEncoder().encode(_k.join('|')),'PBKDF2',false,['deriveKey']);
  KEY=await crypto.subtle.deriveKey({name:'PBKDF2',salt:new TextEncoder().encode('AlphaNextGenEclipse.'+['Rep','ricing'].join('')),iterations:60000,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);return KEY;}
function b64(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
function ub64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
async function enc(o){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),new TextEncoder().encode(JSON.stringify(o))));const a=new Uint8Array(12+ct.length);a.set(iv);a.set(ct,12);return 'RPX1:'+b64(a);}
async function dec(t){if(!t.startsWith('RPX1:'))throw new Error('t');const a=ub64(t.slice(5).trim());return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},await key(),a.slice(12))));}

function idb(){return new Promise((r,j)=>{const q=indexedDB.open('rp23b',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error);});}
async function idbSet(k,v){const d=await idb();return new Promise(r=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>r();});}
async function idbGet(k){const d=await idb();return new Promise(r=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(null);});}
async function dh(p,c=true){let h=dir;for(const x of p.split('/').filter(Boolean))h=await h.getDirectoryHandle(x,{create:c});return h;}
/* ---- Control Room server: Users + Security + Logs live there (not in the OneDrive folder) ---- */
/* Control Room has two links (same server, same Neon data): Cloudflare first, Vercel as backup (office network) */
const CR_URLS=['https://'+'alpha-control-room-7-7-7'+'.pages.dev','https://'+'alpha-control-room'+'.vercel.app'];
let CR_URL=(()=>{try{return localStorage.getItem('rp_cr')||CR_URLS[0]}catch(e){return CR_URLS[0]}})();
const NEON={name:' data',cr:1};
let SESS=''; /* signed-in session key from the Control Room server (never the password) */
const crPath=p=>p!=='README_DO_NOT_EDIT.txt'&&!/^Backups\//.test(p);
async function crOne(url,op,x){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch(url+'/api/rpx',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(Object.assign({op,tool:HUB_TOOL,key:HUB_KEY,s:SESS},x||{})),signal:c.signal});
    const j=await r.json();return j;}finally{clearTimeout(t);}}
const OWN=location.origin; /* this tool's own server (functions/api/rpx.js) comes first; Control Room links are the backup */
async function crc(op,x){let last=null;const why=[];const nm=u=>u===OWN?'Own server':/vercel/.test(u)?'Vercel':'Cloudflare';
  for(const url of [OWN,CR_URL].concat(CR_URLS.filter(u=>u!==CR_URL&&u!==OWN)).filter((u,i,a)=>/^https?:/.test(u)&&a.indexOf(u)===i)){
    let j;try{j=await crOne(url,op,x);}catch(e){last=e;why.push(nm(url)+': '+(e.name==='AbortError'?'timeout':e.message));continue;} /* link not reachable: try the other one */
    if(url!==CR_URL&&url!==OWN&&j.ok){CR_URL=url;try{localStorage.setItem('rp_cr',url)}catch(e){}}
    if(!j.ok&&/bad key|not stored on the Control Room|Unknown op|not the saved link|Database not connected/i.test(j.err||'')){last=new Error(j.err);why.push(nm(url)+': '+j.err);continue;} /* that Control Room link runs older code: try the other link */
    if(!j.ok){if(/Session expired/i.test(j.err||'')&&me){SESS='';setTimeout(()=>{toast('Session expired. Please sign in again.');me=null;asUser=null;render();},0);}throw new Error(j.err||'Control Room server error');}return j.r||{};}
  throw new Error('Control Room server not reachable · '+(why.join(' | ')||'no answer'));}
async function rawR(p){if(!crPath(p))return null;const r=await crc('get',{path:p});return r.text==null?null:r.text;}
async function rawW(p,t){if(!crPath(p))return;await crc('put',{path:p,text:t});}
let srvErr='';
async function ls(p){if(!crPath(p+'/x'))return [];try{return ((await crc('ls',{dir:p})).names||[]).sort();}catch(e){srvErr=e.message;return [];}}
async function probe(p){try{return (await rawR(p))!=null;}catch(e){return false;}}
async function rm(p){if(!crPath(p))return;try{await crc('rm',{path:p});}catch(e){toast(e.message);}}
async function rd(p,def){const t=await rawR(p);if(t==null)return def;try{return await dec(t);}catch(e){tamper.add(p);return def;}}
async function wr(p,o){await rawW(p,await enc(o));tamper.delete(p);}
const dataP=d=>'Data/'+d+'.rpx';


/* Teman Jamming · dasar: elemen & state utama, teori chord, diagram jari, suling, render layar. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
const $=id=>document.getElementById(id);
const keyEl=$('key'),genEl=$('genre'),progEl=$('prog'),bpmEl=$('bpm');
NOTES.forEach((n,i)=>keyEl.add(new Option(n,i)));
{const og={};Object.keys(GEN).forEach(k=>{
  const g=GEN[k].grp||'Umum';
  if(!og[g]){og[g]=document.createElement('optgroup');og[g].label=g;genEl.appendChild(og[g])}
  og[g].appendChild(new Option(GEN[k].n,k));
});}
PROGS.forEach((p,i)=>progEl.add(new Option(p.n,i)));
let barsPer=1,padOn=false,bpm=100,capo=0,tune=0,inst='',BL=8; /* BL = langkah 8th per bar: 8 (4/4), 7 (7/8), 10 (5/4) */
const METERS={8:'4/4',7:'7/8',10:'5/4'};
const capoEl=$('capo');
for(let i=0;i<=7;i++)capoEl.add(new Option(i?'Capo fret '+i:'Tanpa capo',i));

function chord(deg,key){
  const A=Array.isArray(deg);
  const r=(key+(A?deg[0]:SC[deg]))%12, q=A?deg[1]:Q[deg];
  const iv=q==='5'?[0,7]:q==='m'?[0,3,7]:q==='dim'?[0,3,6]:[0,4,7];
  return {root:r,q,name:NOTES[r]+q,tones:iv.map(x=>NOTES[(r+x)%12]).join(' · '),iv};
}
function prog(){const d=PROGS[+progEl.value].d;return (d.length?d:[0]).map(x=>chord(x,+keyEl.value))}
function chordAt(bar){const p=prog();return p[Math.floor(bar/barsPer)%p.length]}
/* capo: bunyi tetap, bentuk jari turun sebanyak fret capo */
function view(c){
  if(!capo||inst)return {c,name:c.name};
  const r=(c.root-capo+12)%12,v={root:r,q:c.q,iv:c.iv,name:NOTES[r]+c.q,tones:c.tones};
  return {c:v,name:v.name};
}
const sub=c=>capo&&!inst?'Capo '+capo+' · bunyi '+c.name:c.tones;

/* ---------- diagram jari (senar 6 → 1, -1 = tidak dipetik, 0 = senar kosong) ---------- */
const OPEN={'C':[-1,3,2,0,1,0],'D':[-1,-1,0,2,3,2],'E':[0,2,2,1,0,0],'G':[3,2,0,0,0,3],'A':[-1,0,2,2,2,0],'Am':[-1,0,2,2,1,0],'Dm':[-1,-1,0,2,3,1],'Em':[0,2,2,0,0,0]};
function shape(c){
  if(OPEN[c.name])return OPEN[c.name];
  const E=(c.root+8)%12,A=(c.root+3)%12,m=c.q==='m';
  if(c.q==='5')return E<=A?[E,E+2,E+2,-1,-1,-1]:[-1,A,A+2,A+2,-1,-1];
  if(c.q==='dim')return [-1,A,A+1,A+2,A+1,-1];
  return E<=A?[E,E+2,E+2,m?E:E+1,E,E]:[-1,A,A+2,A+2,m?A+1:A+2,A];
}
/* nomor jari: 1 telunjuk, 2 tengah, 3 manis, 4 kelingking (0 = tidak dipakai) */
const FOPEN={'C':[0,3,2,0,1,0],'D':[0,0,0,1,3,2],'E':[0,2,3,1,0,0],'G':[2,1,0,0,0,3],'A':[0,0,1,2,3,0],'Am':[0,0,2,3,1,0],'Dm':[0,0,0,2,3,1],'Em':[0,2,3,0,0,0]};
function fingers(c,s){
  if(FOPEN[c.name])return FOPEN[c.name];
  const E=(c.root+8)%12,A=(c.root+3)%12,m=c.q==='m';
  let f;
  if(c.q==='5'){
    const n=s.filter(x=>x>0).length,seq=n===3?[1,3,4]:n===2?[1,2]:[1];let k=0;
    f=s.map(x=>x>0?seq[k++]:0);
  }
  else if(c.q==='dim')f=[0,1,2,4,3,0];
  else if(E<=A)f=m?[1,3,4,1,1,1]:[1,4,3,2,1,1];
  else f=m?[0,1,3,4,2,1]:[0,1,2,3,4,1];
  return f.map((x,i)=>s[i]>0?x:0);
}
function dgSvg(c){
  const s=shape(c),fg=fingers(c,s),fr=s.filter(x=>x>0),mx=fr.length?Math.max(...fr):0,mn=fr.length?Math.min(...fr):1,st=mx<=5?1:mn;
  const bi=[];fg.forEach((x,i)=>{if(x===1&&s[i]>0)bi.push(i)});
  const bar=bi.length>=2&&bi.every(i=>s[i]===s[bi[0]]);
  const cyOf=f=>26+(f-st)*17+8.5;
  let o=`<svg viewBox='0 0 100 120' role='img' aria-label='Chord ${c.name}'>`;
  for(let i=0;i<6;i++){const x=24+i*13;o+=`<line class='ln' x1='${x}' y1='26' x2='${x}' y2='111' stroke-width='1.2'/>`}
  for(let i=0;i<=5;i++){const y=26+i*17;o+=`<line class='ln' x1='24' y1='${y}' x2='89' y2='${y}' stroke-width='${i===0&&st===1?4:1}'/>`}
  if(st>1)o+=`<text class='tx' x='2' y='39' font-size='11'>${st}fr</text>`;
  if(bar){const x1=24+bi[0]*13-6,x2=24+bi[bi.length-1]*13+6;
    o+=`<rect class='fd' x='${x1}' y='${cyOf(s[bi[0]])-6}' width='${x2-x1}' height='12' rx='6'/>`;}
  const num=(x,y,n)=>`<text x='${x}' y='${y+3.2}' font-size='9' font-weight='700' text-anchor='middle' fill='#fff'>${n}</text>`;
  s.forEach((f,i)=>{const x=24+i*13;
    if(f<0)o+=`<text class='mu' x='${x}' y='19' font-size='12' text-anchor='middle'>×</text>`;
    else if(f===0)o+=`<circle class='op' cx='${x}' cy='14' r='3.5'/>`;
    else{
      const y=cyOf(f),inBar=bar&&bi.includes(i);
      if(!inBar)o+=`<circle class='fd' cx='${x}' cy='${y}' r='6'/>`;
      if(!inBar||i===bi[0])o+=num(x,y,fg[i]);
    }});
  return o+'</svg>';
}
function showDg(c,n){
  if(inst){showSl(c,n);return}
  const a=view(c),b=view(n);
  $('dg').innerHTML=`<figure>${dgSvg(a.c)}<figcaption>Sekarang · ${a.name}</figcaption></figure><figure class='sm'>${dgSvg(b.c)}<figcaption>Berikutnya · ${b.name}</figcaption></figure>`;
}

/* ---------- suling ----------
   notes = nada suling dari rendah ke tinggi (angka 0-11 = C..B). h = jumlah lubang.
   Asumsi diagram: lubang dibuka satu per satu dari bawah. Nada ke-(h+1) dst = tiup lebih kuat. */
const SUL={
 sunda:{n:'Suling Sunda · 6 lubang',s:'Suling Sunda',h:6,notes:[2,5,6,7,9,11,0]},
 degung:{n:'Suling Degung · 4 lubang',s:'Suling Degung',h:4,notes:[6,11,0,2,5,7]},
 doremi:{n:'Suling Doremi · C',s:'Suling Doremi',h:6,notes:[0,2,4,5,7,9,11]}
};
const DOREMI=['do','','re','','mi','fa','','sol','','la','','si'];
const slName=pc=>inst==='doremi'&&DOREMI[pc]?DOREMI[pc]+' ('+NOTES[pc]+')':NOTES[pc];
/* 2 = nada chord, 1 = cocok (tangga nada kunci atau nada progresi), 0 = hindari */
function slRole(pc,c){
  if(c.iv.some(x=>(c.root+x)%12===pc))return 2;
  const k=+keyEl.value;
  if(SC.some(x=>(k+x)%12===pc))return 1;
  if(prog().some(ch=>ch.iv.some(x=>(ch.root+x)%12===pc)))return 1;
  return 0;
}
const slList=(S,c)=>S.notes.map((pc,i)=>({i,pc,r:slRole(pc,c)}));
function flSvg(S,i){
  const h=S.h,open=Math.min(i,h);
  let o=`<svg viewBox='0 0 60 140' role='img' aria-label='Nada ${NOTES[S.notes[i]]}, ${open} lubang terbuka'>`;
  o+=`<rect class='op' x='18' y='6' width='24' height='128' rx='7'/><rect class='fd' x='22' y='10' width='16' height='6' rx='3'/>`;
  const y0=44,y1=124,st=h>1?(y1-y0)/(h-1):0;
  for(let k=0;k<h;k++){
    const y=y0+k*st;
    o+=k>=h-open?`<circle class='op' cx='30' cy='${y}' r='6'/>`:`<circle class='fd' cx='30' cy='${y}' r='6'/>`;
  }
  return o+'</svg>';
}
function showSl(c,n){
  const S=SUL[inst],cur=slList(S,c),nx=slList(S,n);
  const ct=cur.filter(x=>x.r===2),ok=cur.filter(x=>x.r===1),bad=cur.filter(x=>x.r===0);
  const fig=ct.length?ct:ok.slice(0,3);
  $('dg').classList.add('fl');
  $('dg').innerHTML=fig.length?fig.map(x=>`<figure>${flSvg(S,x.i)}<figcaption><b>${slName(x.pc)}</b>${x.r===2?'nada chord':'cocok'}${x.i>S.h?'<br>tiup lebih kuat':''}</figcaption></figure>`).join(''):'<div class="empty">Tidak ada nada suling yang cocok untuk chord ini.</div>';
  const nm=a=>a.map(x=>slName(x.pc)).join(' · ')||'–';
  $('slx').innerHTML=(ct.length?'':'Suling ini tidak punya nada chord untuk chord ini; pakai nada cocok.<br>')+`Cocok: <b>${nm(ok)}</b><br>Hindari: <b>${nm(bad)}</b><br>Berikutnya, nada chord: <b>${nm(nx.filter(x=>x.r===2))}</b>`;
}
function applyInst(){
  const on=!!inst;
  $('dg').classList.toggle('fl',on);
  $('slx').hidden=!on;$('strumw').hidden=on;$('lgS').hidden=!on;$('lgG').hidden=on;$('capow').hidden=on;
  $('insth').textContent=on?SUL[inst].n+'. Layar menampilkan nada suling yang cocok dengan chord yang sedang berjalan.':'Layar menampilkan chord dan diagram jari gitar.';
  $('instsum').textContent=on?SUL[inst].n:'Gitar';
  lastBar=-1;renderStatic();
}

function renderStatic(){
  const p=prog();
  $('chips').innerHTML=p.map((c,i)=>`<div class="chip" data-i="${i}">${view(c).name}</div>`).join('');
  paintStrumRow();paintTab();
  if(!playing){const n=p[1]||p[0];$('cur').textContent=view(p[0]).name;$('tones').textContent=sub(p[0]);$('nxt').textContent='Berikutnya: '+view(n).name;showDg(p[0],n)}
  updSum();
}
function updSum(){$('sum').textContent='Kunci '+NOTES[+keyEl.value]+' · '+GEN[genEl.value].n+(inst?' · '+SUL[inst].s:capo?' · Capo '+capo:'')+(BL!==8?' · '+METERS[BL]:'')}
function renderDots(){const e=document.querySelector('.dots');if(e)e.innerHTML='<div class="dot"></div>'.repeat(Math.ceil(BL/2))}
function setBpm(v){bpm=Math.max(50,Math.min(180,v));bpmEl.value=bpm;$('bpmv').textContent=bpm+' BPM';$('mtv').textContent=bpm+' BPM';$('fgtv').textContent=bpm+' BPM';$('pstv').textContent=bpm+' BPM';$('hptv').textContent=bpm+' BPM';$('brtv').textContent=bpm+' BPM'}

/* ---------- layar tetap menyala (satu pengatur untuk semua) ----------
   Nyala.set('jam'|'rekam'|'gulir'|'putar', true/false). Layar dijaga selama ada yang aktif,
   plus TAHAN setelah semuanya berhenti (jeda sebentar tidak membuat layar mati). */
const Nyala=(()=>{
  const TAHAN=3*60*1000,aktif=new Set();
  let kunci=null,minta=false,tunda=0,tahan=false,dikabari=false;
  const perlu=()=>aktif.size>0||tahan;
  const tulis=t=>{const e=document.getElementById('wlst');if(e)e.textContent=t};
  const gagal=t=>{tulis(t);if(!dikabari&&typeof toast==='function'){dikabari=true;toast(t)}};
  async function ambil(){
    if(kunci||minta||!perlu()||document.visibilityState!=='visible')return;
    if(!('wakeLock' in navigator)){gagal('Browser ini tidak bisa menahan layar tetap menyala');return}
    minta=true;
    try{
      const k=await navigator.wakeLock.request('screen');
      if(!perlu())k.release().catch(()=>{});
      else{
        kunci=k;tulis('🔆 Layar tetap menyala');
        k.addEventListener('release',()=>{if(kunci===k){kunci=null;tulis('')}});
      }
    }catch(e){gagal('Layar tidak bisa ditahan menyala (cek mode hemat daya)')}
    minta=false;
  }
  function lepas(){const k=kunci;kunci=null;tulis('');if(k)k.release().catch(()=>{})}
  function set(nama,ya){
    if(ya){aktif.add(nama);clearTimeout(tunda);tahan=false;ambil();return}
    if(!aktif.delete(nama)||aktif.size)return;
    tahan=true;clearTimeout(tunda);
    tunda=setTimeout(()=>{tahan=false;lepas()},TAHAN);
  }
  /* sistem melepas kunci saat pindah aplikasi/hemat daya: ambil lagi */
  document.addEventListener('visibilitychange',ambil);
  document.addEventListener('pointerdown',ambil,true);
  /* pemutar <audio>/<video> di halaman (mis. dengar hasil rekaman) */
  const media=e=>{if(e.target instanceof HTMLMediaElement)set('putar',e.type==='play')};
  ['play','pause','ended','emptied'].forEach(n=>document.addEventListener(n,media,true));
  return {set};
})();

/* js/program.js Teman Jamming · program latihan bertahap: 5 level, sesi harian ±25 menit, syarat naik level. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* Selesai-tidaknya langkah dihitung dari menit latihan yang sudah dicatat 'tj-log' (alat yang sama: jam, barre, jari, penta, teknik, telinga),
   dibandingkan dengan menit saat langkah dimulai. Langkah tanpa alat (setem, lagu) dicentang manual. Kemajuan disimpan di localStorage 'tj-prog'. */
const PGK='tj-prog';
const pg={lv:3,d:'',cnt:'',cur:'',rot:0,base:{},done:{},days:{},chk:{}};
try{
  const v=JSON.parse(localStorage.getItem(PGK)||'null');
  if(v&&typeof v==='object'){
    if(v.lv>=1&&v.lv<=5)pg.lv=v.lv|0;
    ['d','cnt'].forEach(k=>{if(typeof v[k]==='string')pg[k]=v[k].slice(0,10)});
    if(typeof v.cur==='string')pg.cur=v.cur.slice(0,4);
    if(isFinite(v.rot)&&v.rot>=0)pg.rot=v.rot|0;
    ['base','done','days'].forEach(k=>{
      if(v[k]&&typeof v[k]==='object')Object.keys(v[k]).forEach(x=>{
        const n=+v[k][x];
        if(/^[1-5](:[a-z])?$/.test(x)&&isFinite(n)&&n>=0)pg[k][x]=n;
      });
    });
    if(v.chk&&typeof v.chk==='object')Object.keys(v.chk).forEach(x=>{
      if(/^[1-5]$/.test(x)&&Array.isArray(v.chk[x]))pg.chk[x]=v.chk[x].slice(0,3).map(Boolean);
    });
  }
}catch(e){}
function pgSave(){try{localStorage.setItem(PGK,JSON.stringify(pg))}catch(e){}}

/* ---------- pembuka langkah: mengatur app lalu menjalankan ---------- */
const pgCv=n=>{const m=/m$/.test(n),r=m?n.slice(0,-1):n;return NOTES.indexOf(r)+'|'+(m?'m':'')};
function pgTool(id){
  if(playing)stop();
  if(tr.on)trOff(true,true);
  showTool(id);
}
function pgMove(a,b,from,to,bars){
  if(playing)stop();
  trA.value=pgCv(a);trB.value=pgCv(b);
  $('trf').value=from;$('trf').oninput({target:$('trf')});
  $('trt').value=to;$('trt').oninput({target:$('trt')});
  $('trb').value=bars;$('tre').value=4;
  $('trgo').onclick();
}
function pgJam(o){
  if(playing)stop();
  if(tr.on)trOff(false,true);
  forceGuitar();
  genEl.value=o.gen;genEl.onchange();
  if(o.key!=null)keyEl.value=o.key;
  if(o.prog!=null)progEl.value=o.prog;
  capo=0;capoEl.value=0;
  barsPer=o.bars||1;
  pmOn=!!o.pm;
  setGMode(o.mode||'s');
  if(o.bpm)setBpm(o.bpm);
  syncToggles();lastBar=-1;renderBuilder();renderStatic();paintSed();
  closeSheet();start();
}

/* ---------- isi program ---------- */
const pgPick=(a,r)=>a[r%a.length];
const PG_L=[
{n:'Dasar',s:'Chord terbuka bersih, pindah antar chord, strum turun-naik',
 who:'Untuk yang chord terbukanya belum rapi.',
 up:['Em ⇄ Am dan G ⇄ C bersih di 80 BPM, 4 putaran tanpa putus','Satu lagu 4 chord dimainkan dari awal sampai akhir tanpa berhenti','Strum turun-naik stabil tanpa melihat tangan kanan'],
 steps(r){
  const P=pgPick([['Em','Am'],['Am','C'],['G','C'],['G','D'],['D','A'],['E','A']],r);
  const J=pgPick([{p:0,k:7},{p:3,k:7},{p:1,k:7},{p:3,k:2},{p:3,k:9}],r);
  return [
   {k:'a',t:'Setem gitar',d:'Satu per satu sampai semua senar pas. Gitar sumbang membuat latihan sia-sia.',min:1,man:1,lb:'Buka penyetel',go:()=>pgTool('tlTuner')},
   {k:'b',t:'Pindah chord '+P[0]+' ⇄ '+P[1],d:'Pelan dan bersih. Angkat semua jari bersamaan, jangan satu-satu. Tempo naik sendiri.',min:8,tool:'jam',go:()=>pgMove(P[0],P[1],50,80,2)},
   {k:'c',t:'Strum mengikuti iringan',d:'Tangan kanan terus bergerak turun-naik walau tidak mengenai senar. Ikuti lampu di pola strum.',min:10,tool:'jam',go:()=>pgJam({gen:'pop',key:J.k,prog:J.p,bpm:70})},
   {k:'d',t:'Satu lagu penuh',d:'Tanpa app: satu lagu dari awal sampai akhir tanpa berhenti, walau ada salah.',min:5,man:1}
  ];
 }},
{n:'Ritme & kecepatan',s:'Pindah chord lebih cepat, variasi pola strum, petikan dasar',
 who:'Chord terbuka sudah bisa, tapi pindahnya belum cepat dan stabil.',
 up:['G ⇄ C bersih di 110 BPM, 4 putaran','Satu lagu dimainkan sambil bernyanyi tanpa kehilangan ritme','Menguasai 3 pola strum berbeda dan petikan dasar'],
 steps(r){
  const P=pgPick([['G','C'],['C','Am'],['D','G'],['Em','D'],['A','D'],['E','A']],r);
  const G=pgPick([['pop',90],['rock',100],['reggae',80],['country',100],['ska',110],['balada',72]],r);
  return [
   {k:'a',t:'Pindah chord '+P[0]+' ⇄ '+P[1]+' (cepat)',d:'1 bar per chord. Kalau berantakan, turunkan tempo; kecepatan datang dari kebersihan.',min:8,tool:'jam',go:()=>pgMove(P[0],P[1],70,110,1)},
   {k:'b',t:'Variasi pola: '+GEN[G[0]].n,d:'Satu genre per hari. Perhatikan beda penekanan tiap pola, jangan hanya meniru arahnya.',min:10,tool:'jam',go:()=>pgJam({gen:G[0],key:7,prog:0,bpm:G[1]})},
   {k:'c',t:'Petikan (arpeggio)',d:'Satu senar per ketukan, jari tetap rileks. Rasakan akar chord di bass.',min:6,tool:'jam',go:()=>pgJam({gen:'balada',key:7,prog:0,mode:'p',bpm:72})},
   {k:'d',t:'Lagu sambil bernyanyi',d:'Tanpa app: satu lagu sambil bernyanyi pelan. Kalau tangan kacau saat nyanyi, kembali ke strum tanpa suara dulu.',min:6,man:1}
  ];
 }},
{n:'Barre',s:'Barre bersih di F dan Bm, pindah dari/ke barre, stamina jari telunjuk',
 who:'Chord dasar dan power chord sudah bisa, barre baru sebagian.',
 up:['F barre: 6 senar berbunyi jelas, 4 dari 5 percobaan','Bm barre sama bersihnya','F ⇄ C di 80 BPM, 4 putaran tanpa senar mati'],
 steps(r){
  const P=pgPick([['F','C'],['Bm','A'],['F','A#'],['Bm','G'],['Gm','D'],['F#m','Bm']],r);
  const J=pgPick([{p:1,k:5},{p:2,k:2},{p:0,k:5},{p:2,k:4}],r);
  return [
   {k:'a',t:'Latihan barre',d:'Cek senar satu per satu. Rebahkan telunjuk, pakai sisi tulangnya, dekat fret, bukan di tengah ruas.',min:6,tool:'barre',lb:'Buka latihan barre',go:()=>pgTool('tlBarre')},
   {k:'b',t:'Pindah barre '+P[0]+' ⇄ '+P[1],d:'2 bar per chord, pelan. Cek tiap senar berbunyi sebelum menaikkan tempo.',min:8,tool:'jam',go:()=>pgMove(P[0],P[1],50,80,2)},
   {k:'c',t:'Jamming progresi berbarre',d:'Strum mengikuti iringan. Kalau barre mati, lanjutkan ritme dulu lalu perbaiki di putaran berikutnya.',min:8,tool:'jam',go:()=>pgJam({gen:'pop',key:J.k,prog:J.p,bpm:70})},
   {k:'d',t:'Lagu yang ada barre-nya',d:'Tanpa app: satu lagu dengan F atau Bm, pelan tapi tidak berhenti.',min:5,man:1}
  ];
 }},
{n:'Power chord & rock',s:'Power chord cepat, palm mute, riff: Nirvana, Boomerang',
 who:'Barre sudah cukup bersih, mau rock/grunge yang rapat.',
 up:['Pindah power chord di 120 BPM tanpa senar berdengung','Palm mute stabil 8 ketukan di 130 BPM','Satu lagu Nirvana atau Boomerang penuh bersama iringan app'],
 steps(r){
  const G=pgPick([['grunge',100],['punk',130],['altrock',110],['slowgrunge',76]],r);
  return [
   {k:'a',t:'Power chord: '+GEN[G[0]].n,d:'Hanya senar 6-4. Jari yang menganggur meredam senar lain. Strum sempit dan padat.',min:8,tool:'jam',go:()=>pgJam({gen:G[0],bpm:G[1]})},
   {k:'b',t:'Palm mute',d:'Sisi telapak tangan kanan menyentuh senar dekat jembatan. Tekanan ringan, bukan menekan mati.',min:6,tool:'jam',go:()=>pgJam({gen:'punk',bpm:120,pm:true})},
   {k:'c',t:'Riff',d:'Ikuti riff di tab. Mulai pelan, naikkan hanya kalau semua nada bersih.',min:6,tool:'jam',go:()=>pgJam({gen:'grunge',mode:'r',bpm:90})},
   {k:'d',t:'Satu lagu Nirvana atau Boomerang',d:'Tanpa app: dari awal sampai akhir. Pilih yang temponya masih terjangkau dulu.',min:6,man:1}
  ];
 }},
{n:'Lead & telinga',s:'Pentatonik, hammer-on/pull-off/slide, melatih telinga, solo di atas progresi',
 who:'Ritme sudah mantap, mulai lead dan solo.',
 up:[],
 steps(){
  return [
   {k:'a',t:'Tangga nada pentatonik',d:'Satu posisi per hari sampai tanpa melihat diagram. Nyanyikan nadanya sambil main.',min:8,tool:'penta',lb:'Buka pentatonik',go:()=>pgTool('tlPenta')},
   {k:'b',t:'Hammer-on, pull-off, slide',d:'Tenaga dari jari, bukan dari petikan. Nada kedua harus sekeras nada pertama.',min:6,tool:'teknik',lb:'Buka latihan teknik',go:()=>pgTool('tlHammer')},
   {k:'c',t:'Latihan telinga',d:'Tebak jenis chord dan nada. Akurasi lebih penting dari jumlah soal.',min:5,tool:'telinga',lb:'Buka latihan telinga',go:()=>pgTool('tlEar')},
   {k:'d',t:'Solo pentatonik di atas iringan',d:'Iringan A5-G5-F5-G5. Mainkan pentatonik minor A, 2-3 nada saja per frasa, beri jeda.',min:8,tool:'jam',go:()=>pgJam({gen:'grunge',key:9,prog:7,bpm:90})}
  ];
 }}
];

/* ---------- keadaan ---------- */
const pgToday=()=>dk(new Date());
const pgSec=t=>(logGet(pgToday()).by[t]||0);
const pgSteps=()=>PG_L[pg.lv-1].steps(pg.rot).map(s=>{s.id=pg.lv+':'+s.k;return s});
function pgDayRoll(){
  const t=pgToday();
  if(pg.d===t)return;
  pg.d=t;pg.done={};pg.base={};pg.cur='';pg.rot=pg.days[pg.lv]||0;pgSave();
}
function pgProg(s){
  if(pg.done[s.id])return 1;
  if(s.man||pg.base[s.id]==null)return 0;
  return Math.max(0,Math.min(1,(pgSec(s.tool)-pg.base[s.id])/(s.min*60)));
}
const pgMmss=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
function pgFinish(s,i,S){
  pg.done[s.id]=1;if(pg.cur===s.id)pg.cur='';
  const all=S.every(x=>pg.done[x.id]);
  if(all&&pg.cnt!==pg.d){pg.cnt=pg.d;pg.days[pg.lv]=(pg.days[pg.lv]||0)+1}
  pgSave();
  const m=all?'Sesi hari ini selesai. Besok variasinya berganti.':'Langkah '+(i+1)+' selesai. Ketuk untuk langkah berikutnya.';
  pgFl={t:'✓ '+m,until:Date.now()+30000};toast(m);
  if(!$('tlProg').hidden)pgPaint();
}
let pgFl=null;
function pgCheck(){
  if(!pg.cur)return;
  const S=pgSteps(),i=S.findIndex(s=>s.id===pg.cur);
  if(i<0){pg.cur='';pgSave();return}
  if(pgProg(S[i])>=1)pgFinish(S[i],i,S);
}
function pgSum(){
  const S=pgSteps(),n=S.filter(s=>pg.done[s.id]).length,t='Level '+pg.lv+' · '+n+' dari '+S.length+' langkah hari ini';
  if($('pgsum').textContent!==t)$('pgsum').textContent=t;
}
function pgStatus(){
  let h='';
  if(pg.cur){
    const S=pgSteps(),i=S.findIndex(s=>s.id===pg.cur);
    if(i>=0){const s=S[i],left=Math.max(0,Math.ceil(s.min*60-(pgSec(s.tool)-pg.base[s.id])));h='Langkah <b>'+(i+1)+'/'+S.length+'</b> · '+esc(s.t)+' · sisa <b>'+pgMmss(left)+'</b>'}
  }else if(pgFl&&Date.now()<pgFl.until)h=esc(pgFl.t);
  const e=$('pgst');
  e.hidden=!h;if(e.innerHTML!==h)e.innerHTML=h;
}

/* ---------- tampilan ---------- */
function pgPaint(){
  const L=PG_L[pg.lv-1],S=pgSteps(),tot=S.reduce((a,s)=>a+s.min,0),ck=pg.chk[pg.lv]||[];
  const lv=[1,2,3,4,5].map(n=>`<button data-a="lv" data-n="${n}" class="${n===pg.lv?'on':''}" aria-label="Level ${n}: ${esc(PG_L[n-1].n)}">${n}</button>`).join('');
  const steps=S.map((s,i)=>{
    const ok=!!pg.done[s.id],p=pgProg(s),run=pg.cur===s.id;
    const info=s.man?s.min+' mnt · centang manual':ok?s.min+' mnt · selesai':run?pgMmss(Math.round(p*s.min*60))+' / '+pgMmss(s.min*60):s.min+' mnt';
    const btn=ok?`<button class="q" data-a="re" data-i="${i}">Ulangi</button>`
      :(s.go?`<button data-a="go" data-i="${i}">${esc(s.lb||(run?'Lanjut':'Mulai'))}</button>`:'')+(s.man?`<button class="q" data-a="man" data-i="${i}">✓ Sudah</button>`:'');
    return `<div class="pgs${ok?' ok':''}"><b>${i+1}. ${esc(s.t)}</b><small>${esc(s.d)}</small>`
      +(s.man?'':`<div class="pgbar"><i style="width:${Math.round(p*100)}%"></i></div>`)
      +`<div class="pgm"><span>${info}</span>${btn}</div></div>`;
  }).join('');
  const all=L.up.length>0&&L.up.every((_,i)=>ck[i]);
  const up=L.up.map((x,i)=>`<button class="pgck" data-a="ck" data-i="${i}"><span class="cb${ck[i]?' on':''}">${ck[i]?'✓':''}</span><span>${esc(x)}</span></button>`).join('');
  $('pgbody').innerHTML=
    `<div class="card"><label class="mt0">Sesi hari ini · ±${tot} menit</label>${steps}`
    +`<div class="hint">Langkah selesai otomatis saat menitnya terpenuhi (dihitung dari catatan latihan). Variasinya berganti tiap sesi selesai.</div></div>`
    +`<div class="card"><label class="mt0">Ganti level</label><div class="pgl">${lv}</div>`
    +`<div class="hint"><b>${esc(L.n)}</b> · ${esc(L.s)}</div><div class="hint">${esc(L.who)} Level tidak terkunci, boleh pindah kapan saja.</div></div>`
    +(L.up.length
      ?`<div class="card"><label class="mt0">Siap naik level?</label>${up}<button class="wb" data-a="up"${all?'':' disabled'}>Naik ke Level ${pg.lv+1}</button>`
        +`<div class="hint">Centang hanya yang benar-benar bisa, dites sendiri (rekam kalau perlu). Jangan centang karena ingin cepat naik.</div></div>`
      :`<div class="card"><label class="mt0">Level terakhir</label><div class="hint">Tidak ada level setelah ini. Tujuannya: menerapkan semuanya ke lagu sungguhan dan ke live.</div></div>`);
  pgSum();
}
$('pgbody').onclick=e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,i=+b.dataset.i,S=pgSteps(),s=S[i];
  if(a==='lv'){
    const n=+b.dataset.n;
    if(n!==pg.lv){pg.lv=n;pg.rot=pg.days[n]||0;pg.cur='';pgSave()}
    pgPaint();
  }else if(a==='go'&&s){
    if(!s.man){pg.base[s.id]=pgSec(s.tool);pg.cur=s.id;pgSave()}
    s.go();
  }else if(a==='man'&&s){pgFinish(s,i,S);pgPaint()}
  else if(a==='re'&&s){delete pg.done[s.id];delete pg.base[s.id];pgSave();pgPaint()}
  else if(a==='ck'){
    const c=(pg.chk[pg.lv]||[]).slice(0,3);c[i]=!c[i];
    for(let k=0;k<3;k++)c[k]=!!c[k];
    pg.chk[pg.lv]=c;pgSave();pgPaint();
  }else if(a==='up'&&pg.lv<5){
    pg.lv++;pg.rot=pg.days[pg.lv]||0;pg.cur='';pgSave();pgPaint();
    $('shb').scrollTop=0;toast('Naik ke Level '+pg.lv+': '+PG_L[pg.lv-1].n);
  }
};
$('pgst').onclick=()=>{if(playing)stop();openSheet('tLatih','tlProg')};

/* tampilkan program saat panel dibuka dari hub */
const pgShowTool=showTool;
showTool=function(id){pgShowTool(id);if(id==='tlProg')pgPaint();pgSum()};
setInterval(()=>{if(document.hidden)return;pgDayRoll();pgCheck();pgStatus();pgSum()},1000);
pgDayRoll();pgSum();pgStatus();

/* Teman Jamming · gitar sintesis, strumming, petikan (arpeggio), tab 6 senar. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---------- latihan: gitar sintesis, pindah chord, strumming, penyetel ---------- */
const OPENM=[40,45,50,55,59,64]; /* senar 6→1: E2 A2 D3 G3 B3 E4 */
let strumOv=null; /* null = pakai pola bawaan genre */
const strumPat=()=>strumOv||GEN[genEl.value].strum;
const sdir=x=>x?x[0]:'',sacc=x=>!!x&&x.length>1;
const arw=x=>{const d=sdir(x),a=sacc(x);return d==='D'?(a?'⇓':'↓'):d==='U'?(a?'⇑':'↑'):d==='X'?'✕':'·'};
const arwName=x=>{const d=sdir(x),a=sacc(x);return (d==='D'?'turun':d==='U'?'naik':d==='X'?'teredam':'diam')+(a?' aksen':'')};
/* petikan gitar sintesis: gergaji + lowpass yang menutup cepat, bukan rekaman */
function pluckSyn(t,midi,vol,dur,pm){
  const f0=mf(midi),o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  o.type='sawtooth';o.detune.value=tune;o.frequency.value=f0;
  f.type='lowpass';f.Q.value=.7;
  if(pm){f.frequency.setValueAtTime(Math.min(2200,f0*5),t);f.frequency.exponentialRampToValueAtTime(Math.max(260,f0*1.2),t+.09)}
  else{f.frequency.setValueAtTime(Math.min(7000,f0*10),t);f.frequency.exponentialRampToValueAtTime(Math.max(500,f0*2.2),t+.3)}
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.004);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(f);f.connect(g);g.connect(bus.gtr);o.start(t);o.stop(t+dur+.02);
}
/* ---- gitar akustik berbasis sampel (nilon Yamaha C315, rekaman sendiri) ----
   `pluck()` = satu-satunya pintu bunyi gitar: kalau pilihan “Akustik” nyala dan sampel sudah termuat,
   nada diputar dari sampel terdekat (playbackRate = 2^(selisih semiton/12)); kalau tidak, jatuh ke `pluckSyn()`.
   Strum, petikan, riff, latihan, dan ekspor offline semuanya lewat `pluck()`, jadi ikut otomatis.
   `legato()` (hammer-on/pull-off/slide, di hammer-barre.js) juga memakai sampel: satu sampel yang nadanya digeser lewat playbackRate. */
const SNK='tj-snd',SMPDIR='sampel/nylon/',SMPG=1.4; /* SMPG = pengali volume supaya setara gitar sintesis; sesuaikan kalau terlalu pelan/keras */
const SMPDEF=[40,43,46,49,52,55,58,61,64,67,70,73,76,79]; /* E2 G2 A#2 C#3 E3 G3 A#3 C#4 E4 G4 A#4 C#5 E5 G5, dipakai kalau manifest.json tidak terbaca */
let gSnd='syn',smpBuf={},smpMidi=[],smpP=null,smpSt='idle'; /* gSnd: 'syn' | 'nyl'; smpSt: idle | loading | ok | fail */
try{const v=JSON.parse(localStorage.getItem(SNK)||'null');if(v&&v.s==='nyl')gSnd='nyl'}catch(e){}
function saveSnd(){try{localStorage.setItem(SNK,JSON.stringify({s:gSnd}))}catch(e){}}
/* manifest dibaca longgar: larik angka MIDI, larik objek {midi|note, file}, atau objek berisi notes/samples/files */
function smpList(m){
  let a=Array.isArray(m)?m:m&&(m.notes||m.samples||m.files);
  if(a&&!Array.isArray(a)&&typeof a==='object')a=Object.keys(a);
  const out=[];
  (Array.isArray(a)?a:[]).forEach(x=>{
    const o=x&&typeof x==='object',n=parseInt(o?(x.midi!=null?x.midi:x.note):x,10);
    if(n>=24&&n<=108&&!out.some(q=>q.m===n))out.push({m:n,f:(o&&typeof x.file==='string'&&x.file)||n+'.wav'});
  });
  return out.sort((p,q)=>p.m-q.m);
}
function smpDecode(ab){ /* konteks offline kecil: tidak perlu menunggu sentuhan pengguna, buffer-nya bisa dipakai konteks apa pun */
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new OAC(1,1,44100);
  return new Promise((res,rej)=>{const p=c.decodeAudioData(ab,res,rej);if(p&&p.catch)p.catch(rej)});
}
function smpLoad(){
  if(smpSt==='ok')return Promise.resolve(true);
  if(smpP)return smpP;
  smpSt='loading';paintSnd();
  smpP=(async()=>{
    let list=[];
    try{const r=await fetch(SMPDIR+'manifest.json');if(r.ok)list=smpList(await r.json())}catch(e){}
    if(!list.length)list=SMPDEF.map(m=>({m,f:m+'.wav'}));
    const got={};
    await Promise.all(list.map(async o=>{
      try{const r=await fetch(SMPDIR+o.f);if(!r.ok)return;got[o.m]=await smpDecode(await r.arrayBuffer())}catch(e){}
    }));
    const ms=Object.keys(got).map(Number).sort((a,b)=>a-b);
    if(!ms.length){smpSt='fail';smpP=null;paintSnd();return false}
    smpBuf=got;smpMidi=ms;smpSt='ok';paintSnd();return true;
  })();
  return smpP;
}
/* putar nada dari sampel terdekat; false = tidak bisa (pemanggil jatuh ke sintesis) */
function pluckSmp(t,midi,vol,dur,pm){
  if(!smpMidi.length)return false;
  let m=smpMidi[0];
  for(const x of smpMidi)if(Math.abs(x-midi)<Math.abs(m-midi))m=x;
  const b=smpBuf[m];if(!b)return false;
  const s=ctx.createBufferSource(),g=ctx.createGain(),v=vol*SMPG;
  s.buffer=b;s.playbackRate.value=Math.pow(2,(midi-m)/12+tune/1200);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);
  let end;
  if(pm){ /* palm mute: sampel yang sama, envelope pendek + lowpass */
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=1100;f.Q.value=.7;
    g.gain.setValueAtTime(v,t+.03);end=t+Math.max(.08,Math.min(dur,.15));g.gain.exponentialRampToValueAtTime(.001,end);
    s.connect(f);f.connect(g);
  }else{
    const r=Math.min(.2,dur*.4);
    g.gain.setValueAtTime(v,t+Math.max(.01,dur-r));end=t+dur+.05;g.gain.exponentialRampToValueAtTime(.001,end);
    s.connect(g);
  }
  g.connect(bus.gtr);s.start(t);s.stop(end+.03);
  return true;
}
function pluck(t,midi,vol,dur,pm){
  if(gSnd==='nyl'&&smpSt==='ok'&&pluckSmp(t,midi,vol,dur,pm))return;
  pluckSyn(t,midi,vol,dur,pm);
}
const SNDH={
  syn:'Suara sintesis bawaan: ringan dan tanpa berkas tambahan.',
  load:'Memuat sampel gitar nilon…',
  ok:'Gitar nilon Yamaha C315 (rekaman sendiri). Dipakai di strum, petikan, riff, latihan, dan ekspor. Hammer-on, pull-off, dan slide memakai sampel yang sama dengan nada digeser.',
  fail:'Sampel belum ditemukan di folder sampel/nylon/ (sejajar teman-jamming.html). Sementara memakai suara sintesis. Ketuk “Akustik” lagi untuk mencoba memuat ulang.'
};
function paintSnd(){
  if(!$('snd'))return;
  document.querySelectorAll('#snd button').forEach(b=>b.classList.toggle('on',b.dataset.v===gSnd));
  $('sndh').textContent=gSnd==='syn'?SNDH.syn:smpSt==='ok'?SNDH.ok:smpSt==='fail'?SNDH.fail:SNDH.load;
}
function sndHear(){ /* contoh bunyi singkat (C mayor) supaya pilihan langsung terdengar */
  if(playing)return;
  if(!ctx)init();ctx.resume();
  const t=ctx.currentTime+.03;
  [48,52,55,60].forEach((m,k)=>pluck(t+k*.07,m,.2,1.2,false));
}
async function setSnd(v){
  gSnd=v;saveSnd();paintSnd();
  if(v==='nyl'){
    const ok=await smpLoad();
    if(gSnd!=='nyl')return; /* pilihan diganti selagi memuat */
    if(!ok)toast('Sampel gitar nilon belum ditemukan, memakai suara sintesis');
  }
  sndHear();
}
document.querySelectorAll('#snd button').forEach(b=>b.onclick=()=>setSnd(b.dataset.v));

/* “cek” strum teredam: derau pendek lewat bandpass + sentakan nada rendah yang sangat singkat */
function muted(t,vol){
  const sr=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
  sr.buffer=noise;sr.loop=true;fl.type='bandpass';fl.frequency.value=1700;fl.Q.value=1.1;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*2.2,t+.003);
  g.gain.exponentialRampToValueAtTime(.001,t+.07);
  sr.connect(fl);fl.connect(g);g.connect(bus.gtr);sr.start(t,Math.random()*.5);sr.stop(t+.09);
  [OPENM[2],OPENM[3],OPENM[4]].forEach((m,k)=>pluck(t+k*.008,m+2,vol*.35,.05,true));
}
/* D = semua senar dari senar 6; U = 4 senar teratas dari senar 1; X = teredam. Aksen (>) = lebih keras. Palm mute = pendek & tumpul. Nada mengikuti bentuk jari + capo */
function strum(t,c,x){
  const dir=sdir(x),acc=sacc(x),am=acc?1.5:1;
  if(dir==='X'){muted(t,.2*vr(.1));return}
  const s=shape(view(c).c),off=capo?capo:0;
  let ids=[];s.forEach((f,i)=>{if(f>=0)ids.push(i)});
  if(dir==='U')ids=ids.reverse().slice(0,4);
  const dur=pmOn?.16:Math.min(1.5,Math.max(.45,60/bpm*1.1)),vol=(dir==='D'?.2:.13)*vr(.1)*am*(pmOn?1.15:1);
  ids.forEach((i,k)=>pluck(t+k*.012,OPENM[i]+s[i]+off,vol*(1-k*.04),dur,pmOn));
}
function forceGuitar(){if(!inst)return;inst='';instEl.value='';saveInst();applyInst()}

/* ---- strumming ---- */
const SPRE=[
 {n:'Dasar',p:['D','','D','','D','','D','']},
 {n:'Turun-naik',p:['D','U','D','U','D','U','D','U']},
 {n:'Pop klasik',p:['D','','D','U','','U','D','U']},
 {n:'Folk',p:['D','','D','U','','U','D','']},
 {n:'Sinkop manis',p:['D','','D','U','','U','','U']},
 {n:'Balada',p:['D','','','U','D','U','','']},
 {n:'Balada lambat',p:['D','','','','D','','','U']},
 {n:'Country',p:['D','','D','U','','D','D','U']},
 {n:'Bossa',p:['D','','','U','D','U','','U']},
 {n:'Funk',p:['D','','','U','','U','D','']},
 {n:'Dangdut',p:['D','U','','U','D','U','','U']},
 {n:'Rock',p:['D','','D','U','D','','D','U']},
 {n:'Alt rock',p:['D','D','D','U','D','D','D','U']},
 {n:'Sludge',p:['D','','','D','D','','U','']},
 {n:'Punk (turun terus)',p:['D','D','D','D','D','D','D','D']},
 {n:'Off-beat',p:['','U','','U','','U','','U']},
 {n:'Funk chuck',p:['D','X','','U','X','U','D','X']},
 {n:'Latin teredam',p:['D','','X','U','','U','X','U']},
 {n:'Rock aksen',p:['D>','','D','U','D>','','D','U']},
 {n:'Pop aksen',p:['D>','','D','U','','U','D>','U']},
 {n:'Kosong',p:['','','','','','','','']},
 {n:'Turun-naik 16th',p:['D','U','D','U','D','U','D','U','D','U','D','U','D','U','D','U']},
 {n:'Funk chuck 16',p:['D','X','','U','','U','X','U','D','X','','U','','U','X','U']},
 {n:'Rock mengalir 16',p:['D','','D','U','','U','D','U','D','','D','U','','U','D','U']},
 {n:'Sinkop 16',p:['D','','','U','','U','','U','D','','','U','','U','','U']},
 {n:'Latin 16',p:['D','','','U','','','D','','','U','D','','','','D','U']}
];
const pkOrd=c=>c==='R'?9:c==='F'?8:+c;
const pkTxt=x=>x?x.split('').sort((a,b)=>pkOrd(b)-pkOrd(a)).join(''):'·';
function paintStrumRow(){
  if(riffOn){
    const b=riffCur%riff.bars;
    $('strumcap').textContent='Riff (angka = fret, garis bawah = palm mute'+(riff.bars>1?', bar '+(b+1)+'/'+riff.bars:'')+(riff.dyn[b]!==1?', '+RFDN[riff.dyn[b]]:'')+(riff.steps.some(x=>x.t)?'; h = hammer-on, p = pull-off, / = slide':'')+')';
    const R=RL();
    $('strum').className='strum rf'+(R===16?' s16':'');
    $('strum').innerHTML=riff.steps.slice(b*R,b*R+R).map(x=>`<div class="sc${x.pm?' pm':''}">${x.t?(x.t==='s'?'/':x.t):''}${x.n.length?x.n.map(o=>o[1]).join('+'):'·'}</div>`).join('');
    return;
  }
  if(pickOn){$('strumcap').textContent='Pola petikan (angka = senar, R/F = bass akar/kelima)';$('strum').className='strum';$('strum').innerHTML=pickPat.map(x=>`<div class="sc">${pkTxt(x)}</div>`).join('');return}
  $('strumcap').textContent='Pola strumming (↓ turun, ↑ naik)';
  const P=strumPat();$('strum').className='strum'+(P.length===16?' s16':'');$('strum').innerHTML=P.map(x=>`<div class="sc">${arw(x)}</div>`).join('')}
function paintSed(){
  const P=strumPat(),L=P.length;
  $('sed').className='strum'+(L===16?' s16':'');
  $('sed').innerHTML=P.map((x,i)=>`<button class="se${x?' f':''}" data-i="${i}" aria-label="Ketukan ${i+1}: ${arwName(x)}">${arw(x)}</button>`).join('');
  $('sct').className='sct'+(L===16?' s16':'');
  $('sct').innerHTML=(L===16?['1','e','&','a','2','e','&','a','3','e','&','a','4','e','&','a']:['1','&','2','&','3','&','4','&']).map(x=>`<span>${x}</span>`).join('');
  $('spre').innerHTML=SPRE.map((q,i)=>({q,i})).filter(o=>L===16||o.q.p.length===8).map(o=>`<button data-p="${o.i}">${o.q.n}<small>${o.q.p.map(arw).join('')}</small></button>`).join('');
  const a=$('sacc');a.textContent='Mode aksen: '+(accMode?'nyala':'mati');a.classList.toggle('on',accMode);
  const m=$('spm');m.textContent='Palm mute: '+(pmOn?'nyala':'mati');m.classList.toggle('on',pmOn);
  const x=$('sx');x.textContent='Strum teredam ✕: '+(xMode?'nyala':'mati');x.classList.toggle('on',xMode);
  const g=$('s16');g.textContent='Grid 16 ketukan: '+(L===16?'nyala':'mati');g.classList.toggle('on',L===16);
  paintGMode();
}
$('sed').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const i=+b.dataset.i,p=strumPat().slice(),d=sdir(p[i]);
  if(accMode){
    if(d==='D'||d==='U')p[i]=sacc(p[i])?d:d+'>';
    else{toast('Aksen hanya untuk ↓ atau ↑');return}
  }else p[i]=d===''?'D':d==='D'?'U':(d==='U'&&xMode)?'X':'';
  strumOv=p;paintStrumRow();paintSed();
};
$('spre').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const q=SPRE[+b.dataset.p].p.slice();
  if(q.length===8&&strumPat().length===16){const w=[];q.forEach(x=>w.push(x,''));strumOv=w}else strumOv=q;
  paintStrumRow();paintSed();
};
$('sacc').onclick=()=>{accMode=!accMode;paintSed()};
$('spm').onclick=()=>{pmOn=!pmOn;paintSed();saveMix()};
$('sx').onclick=()=>{xMode=!xMode;paintSed()};
$('s16').onclick=()=>{
  const P=strumPat();
  if(P.length===8){const w=[];P.forEach(x=>w.push(x,''));strumOv=w}
  else{
    const lost=P.some((x,i)=>i%2&&x);
    strumOv=P.filter((x,i)=>i%2===0);
    if(lost)toast('Ketukan “e” dan “a” dibuang saat kembali ke 8 ketukan');
  }
  paintStrumRow();paintSed();
};

/* ---- petikan (arpeggio): tiap ketukan = daftar nomor senar (1 = paling tipis, 6 = paling tebal) ---- */
const PKK='tj-pick',PKN=['E','B','G','D','A','E'];
const PICKP=[
 {n:'Bass jalan',p:['6','','5','','6','','5','']},
 {n:'Dasar',p:['6','3','2','3','5','3','2','3']},
 {n:'Naik-turun',p:['6','4','3','2','1','2','3','4']},
 {n:'Folk',p:['6','','21','2','5','','21','2']},
 {n:'Balada',p:['6','','3','2','1','2','3','']},
 {n:'Travis dasar',p:['R','3','F','2','R','3','F','2']},
 {n:'Travis tinggi',p:['R','2','F','1','R','2','F','1']},
 {n:'Travis jepit',p:['R1','3','F','2','R1','3','F','2']}
];
const pkClean=x=>typeof x==='string'?[...new Set(x.replace(/[^1-6RF]/g,''))].sort().join(''):'';
let pickPat=PICKP[0].p.slice(),pickTop=false,pickTh=false;
try{
  const v=JSON.parse(localStorage.getItem(PKK)||'null');
  if(v&&Array.isArray(v.p)&&v.p.length===8)pickPat=v.p.map(pkClean);
  pickTop=!!(v&&v.top);pickTh=!!(v&&v.th);
}catch(e){}
const pkHasTop=()=>pickPat.some(x=>/[1-3]/.test(x));
const pkHasTh=()=>pickPat.some(x=>/[RF]/.test(x));
function savePick(){try{localStorage.setItem(PKK,JSON.stringify({p:pickPat,top:pickTop,th:pickTh}))}catch(e){}}
/* nada mengikuti bentuk jari + capo. Hasil: daftar {i: indeks senar 0=senar 6, f: fret}.
   Angka 1-6 = senar itu; kalau senar bass tidak dipetik di chord itu, pindah ke senar terdekat yang dipetik.
   R = bass akar (senar terendah yang berbunyi akar), F = bass kelima: dicari di senar tepat di bawah akar
   (fret ≤ 3), kalau tidak bisa, di senar bentuk chord yang berbunyi kelima. */
function pickNotes(s,x,vc){
  const out=[],add=(i,f)=>{if(!out.some(o=>o.i===i))out.push({i,f})};
  const pc=(i,f)=>(OPENM[i]+f)%12,rp=vc.root,fp=(rp+vc.iv[vc.iv.length-1])%12;
  let ri=-1;
  for(let i=0;i<4;i++)if(s[i]>=0&&pc(i,s[i])===rp){ri=i;break}
  if(ri<0)for(let i=0;i<4;i++)if(s[i]>=0){ri=i;break}
  for(const ch of x){
    if(ch==='R'){if(ri>=0)add(ri,s[ri]);continue}
    if(ch==='F'){
      let f=-1;
      if(ri>0){f=(fp-OPENM[ri-1]%12+12)%12;if(f>3)f=-1}
      if(f>=0){add(ri-1,f);continue}
      let j=-1;
      for(let i=0;i<4;i++)if(i!==ri&&s[i]>=0&&pc(i,s[i])===fp){j=i;break}
      if(j<0)for(let i=ri+1;i<4;i++)if(s[i]>=0){j=i;break}
      if(j>=0)add(j,s[j]);
      continue;
    }
    let i=6-(+ch);
    if(s[i]<0){if(i<3){while(i<=3&&s[i]<0)i++;if(i>3)i=-1}else i=-1}
    if(i>=0)add(i,s[i]);
  }
  return out.sort((a,b)=>a.i-b.i);
}
function pick(t,c,x){
  const vc=view(c).c,s=shape(vc),off=capo?capo:0,notes=pickNotes(s,x,vc);
  const dur=pmOn?.16:Math.min(2.2,Math.max(.8,60/bpm*2.2));
  notes.forEach((o,k)=>pluck(t+k*.006,OPENM[o.i]+o.f+off,(o.i<3?.22:.17)*vr(.1)*(pmOn?1.15:1),dur,pmOn));
}
function paintPick(){
  const top=pickTop||pkHasTop(),th=pickTh||pkHasTh(),rows=[...(top?[1,2,3,4,5,6]:[4,5,6]),...(th?['R','F']:[])];
  let h='<span></span>'+['1','&','2','&','3','&','4','&'].map(x=>`<span class="pkc">${x}</span>`).join('');
  rows.forEach(n=>{
    h+=`<span class="pkl">${n}<small>${n==='R'?'akar':n==='F'?'kelima':PKN[n-1]}</small></span>`;
    for(let c=0;c<8;c++){const on=pickPat[c].includes(n);h+=`<button class="pk${on?' f':''}" data-c="${c}" data-n="${n}" aria-label="${n==='R'?'Bass akar':n==='F'?'Bass kelima':'Senar '+n}, ketukan ${c+1}: ${on?'ada nada':'kosong'}">${on?'●':''}</button>`}
  });
  $('pkg').innerHTML=h;paintTab();
  $('ppre').innerHTML=PICKP.map((q,i)=>`<button data-p="${i}">${q.n}<small>${q.p.map(pkTxt).join(' ')}</small></button>`).join('');
  const t=$('pktop');t.textContent='Senar 3-2-1: '+(top?'tampil':'disembunyikan');t.classList.toggle('on',top);
  const u=$('pkth');u.textContent='Bass akar/kelima: '+(th?'tampil':'disembunyikan');u.classList.toggle('on',th);
}
/* tab 6 senar: angka fret untuk chord yang sedang jalan; hanya digambar kalau panelnya terbuka */
let tabC=null;
const PIMA=['p','p','p','i','m','a'];
function paintTab(){
  if(!$('pktab').open)return;
  const c=tabC||chordAt(0),v=view(c),s=shape(v.c),cols=pickPat.map(x=>pickNotes(s,x,v.c));
  $('tabcn').textContent='Chord: '+v.name;
  let h='';
  for(let n=1;n<=6;n++){
    const i=6-n;
    h+=`<span class="tbl">${PKN[n-1]}</span>`;
    for(let k=0;k<8;k++){const o=cols[k].find(q=>q.i===i);h+=`<span class="tbc${o?' f':''}" data-c="${k}">${o?o.f:'–'}</span>`}
  }
  /* baris jari kanan: p ibu jari (senar 6-4), i telunjuk (3), m tengah (2), a manis (1) */
  h+='<span class="tbl tbfl">jari</span>';
  for(let k=0;k<8;k++){
    const L=[...new Set(cols[k].map(o=>PIMA[o.i]))].join('+');
    h+=`<span class="tbf${L?' f':''}" data-c="${k}">${L||'–'}</span>`;
  }
  $('tabn').innerHTML=h;
}
$('pktab').ontoggle=paintTab;
$('pkg').onclick=e=>{
  const b=e.target.closest('button.pk');if(!b)return;
  const c=+b.dataset.c,n=b.dataset.n,set=new Set(pickPat[c]);
  set.has(n)?set.delete(n):set.add(n);
  pickPat[c]=pkClean([...set].join(''));
  paintPick();paintStrumRow();savePick();
};
$('ppre').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  pickPat=PICKP[+b.dataset.p].p.map(pkClean);
  paintPick();paintStrumRow();savePick();
};
$('pktop').onclick=()=>{
  if(pickTop||pkHasTop()){
    if(pkHasTop()){toast('Masih ada nada di senar 3-2-1: kosongkan dulu kalau mau disembunyikan');return}
    pickTop=false;
  }else pickTop=true;
  paintPick();savePick();
};
$('pkth').onclick=()=>{
  if(pickTh||pkHasTh()){
    if(pkHasTh()){toast('Masih ada nada bass akar/kelima: kosongkan dulu kalau mau disembunyikan');return}
    pickTh=false;
  }else pickTh=true;
  paintPick();savePick();
};
$('pkclr').onclick=()=>{pickPat=pickPat.map(()=>'');paintPick();paintStrumRow();savePick()};

/* ---- mode gitar iringan (tab Iringan): satu pilihan saja, editor yang tampil = yang sedang berbunyi.
   '' = mati (pola strumming tetap tampil sebagai panduan), 's' = strum, 'p' = petik, 'r' = riff ---- */
const gMode=()=>riffOn?'r':pickOn?'p':gtrOn?'s':'';
const GMH={
  '':'Gitar tidak berbunyi. Pola strumming di bawah tetap tampil di layar utama sebagai panduan tanganmu.',
  s:'Gitar memainkan pola strumming di bawah bersama drum dan bass.',
  p:'Gitar memainkan petikan (arpeggio) di bawah bersama drum dan bass.',
  r:'Gitar memainkan riff di bawah bersama drum dan bass.'
};
function paintGMode(){
  const m=gMode();
  document.querySelectorAll('#gmode button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
  $('gmh').textContent=GMH[m];
  $('gedS').hidden=m==='p'||m==='r';$('gedP').hidden=m!=='p';$('gedR').hidden=m!=='r';
}
function setGMode(m){
  gtrOn=m==='s';pickOn=m==='p';riffOn=m==='r';
  if(m&&inst){forceGuitar();toast('Instrumen diganti ke Gitar')}
  paintSed();paintPick();paintRf();paintStrumRow();saveMix();
}
document.querySelectorAll('#gmode button').forEach(b=>b.onclick=()=>setGMode(b.dataset.m));
$('gogo').onclick=()=>{if(gMode())forceGuitar();closeSheet();if(!playing)start()};

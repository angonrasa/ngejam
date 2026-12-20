/* js/layar-lirik.js Teman Jamming · layar chord & lirik di mode Rekam. Capo per lagu (tampilan bentuk jari, 0-7) dan Ubah kunci/transpose per lagu (-6..+6; hanya chord di layar yang berubah, bukan bunyi iringan); panel "Atur" memuat huruf, capo, tempo; layar tetap menyala selama gulir jalan. Gulir berbasis waktu (bukan mendengar): lama tiap baris = jumlah chord x 3 detik (satu bar),
   dibagi kecepatan yang diingat per lagu (tidak lagi bergantung pada tempo iringan). Posisi disimpan sebagai angka baris (mis. 3.4 = 40% di baris ke-3) supaya ganti tempo/kecepatan tidak melompat.
   Jalan otomatis saat rekam mulai; sentuh layar = jeda; ketuk baris = lompat ke sana. */
(function(){
const g=id=>document.getElementById(id);
if(!g('lyv')||!window.LIRIK)return;
const KP='tj-lirik-pick',KS='tj-lirik-speeds',KZ='tj-lirik-size',KC='tj-lirik-capo',KT='tj-lirik-trans',KE='tj-lirik-dengar',BAR=3; /* kecepatan disimpan PER LAGU (nama lagu -> pengali); 1.0× = 3 detik per bar */
let sess=null,offT=0,fz=24,lines=[],durs=[],P=0,run=false,last=0,raf=0,speed=1,lastNow=-1,cur='',spd={},cap=0,cpo={},tr=0,trs={},curP=null,curBy='',curArt='',curI=-1,lpT=0,lp=0,lpO=0,edM=null,earOn=false,earSt='off',fmP=null,fmT=0,fmV=[],hb=null,hT=0,mks=[],stk=[],jc=0; /* jc: bertambah tiap gulir dipindah (penanda/ketuk baris), dibaca pendengar chord */
try{const v=JSON.parse(localStorage.getItem(KC)||'{}');if(v&&typeof v==='object')cpo=v}catch(e){}
try{const v=JSON.parse(localStorage.getItem(KT)||'{}');if(v&&typeof v==='object')trs=v}catch(e){}
try{const v=JSON.parse(localStorage.getItem(KS)||'{}');if(v&&typeof v==='object')spd=v}catch(e){}
try{const v=parseInt(localStorage.getItem(KZ),10);if(v>=16&&v<=40)fz=v}catch(e){}
const dirt=()=>{if(sess)sess.ok=false};
function setFz(v){fz=Math.max(16,Math.min(40,v));g('lyv').style.setProperty('--lyf',fz+'px');try{localStorage.setItem(KZ,String(fz))}catch(e){}if(!run)pos()}
const barSec=()=>BAR;

function build(){
  try{const v=JSON.parse(localStorage.getItem(KS)||'{}');if(v&&typeof v==='object')spd=v}catch(e){}
  try{const v=JSON.parse(localStorage.getItem(KC)||'{}');if(v&&typeof v==='object')cpo=v}catch(e){}
  try{const v=JSON.parse(localStorage.getItem(KT)||'{}');if(v&&typeof v==='object')trs=v}catch(e){}
  const sel=g('lrPick'),L=LIRIK.list();
  let want='';try{want=localStorage.getItem(KP)||''}catch(e){}
  /* lagu ber-pencipta dikumpulkan di kelompok "Karya asli" paling atas; nilai option tetap nomor lagu */
  const opt=(a)=>a.map(([s,i])=>'<option value="'+i+'">'+(s.p?'\u2726 ':'')+esc(s.n)+'</option>').join('');
  const grp=(t,a)=>a.length?'<optgroup label="'+esc(t)+'">'+opt(a)+'</optgroup>':'';
  const A=L.map((s,i)=>[s,i]),K1=A.filter(x=>x[0].p),K2=A.filter(x=>!x[0].p),ART=[];
  K2.forEach(x=>{const a=x[0].a;if(a&&!ART.includes(a))ART.push(a)}); /* lagu cover dikelompokkan per artis (field a); tanpa artis masuk "Lagu lain" */
  sel.innerHTML=!L.length?'<option value="">Belum ada lagu</option>':(K1.length||ART.length)?grp('Angonrasa',K1)+ART.map(a=>grp(a,K2.filter(x=>x[0].a===a))).join('')+grp('Lagu lain',K2.filter(x=>!x[0].a)):opt(A);
  let i=L.findIndex(s=>s.n===want);if(i<0)i=0;
  if(L.length)sel.value=String(i);
  show(L.length?i:-1);
}
function show(i){
  stop();P=0;stk=[];lastNow=-1;curI=i;closeEd();
  const body=g('lyBody'),v=g('lyv');v.scrollTop=0;
  const d=i>=0&&LIRIK.get(i);
  if(!d){body.innerHTML='<div class="hint">Belum ada lagu. Buka Alat → Lagu &amp; lirik, lalu tempel lagu.</div>';lines=[];durs=[];return}
  cur=d.name;curBy=d.pencipta;curArt=d.artis||'';try{localStorage.setItem(KP,d.name)}catch(e){}
  try{const KR='tj-lirik-recent';let r=JSON.parse(localStorage.getItem(KR)||'[]');if(!Array.isArray(r))r=[];localStorage.setItem(KR,JSON.stringify([d.name].concat(r.filter(x=>x!==d.name)).slice(0,5)))}catch(e){} /* 5 lagu terakhir dipakai, dibaca pemilih lagu (panel.js) */
  const sv=+spd[cur];setSpeed(sv>=.4&&sv<=3?sv:1,true);
  curP=d.parsed;{const cv=+cpo[cur];cap=cv>=0&&cv<=7?cv|0:0}{const tv=+trs[cur];tr=tv>=-6&&tv<=6?tv|0:0}
  paintBody();paintCapo();
  calcDurs();
}
/* baris riff = baris chord TANPA lirik di bagian yang judulnya memuat "riff". Isinya nada, bukan chord: gulir jalan menurut waktu dan
   pendengar chord diistirahatkan. Lama per baris 2 bar; bisa diatur lewat judul, mis. "Verse - Riff 4 bar". */
let riff=[];
/* baris riff ditampilkan rapat: nada berderet, tanpa ruang kosong tempat lirik */
document.head.insertAdjacentHTML('beforeend','<style>#lyBody .art-ly{margin:2px 0 14px;font-size:.62em;font-weight:600;letter-spacing:.14em;text-transform:uppercase;opacity:.55}</style>');
document.head.insertAdjacentHTML('beforeend','<style>#lyBody .lln.riff{display:flex;flex-wrap:wrap;column-gap:.6em;row-gap:0;margin:0 0 .4em;padding-top:0;padding-bottom:0;line-height:1.5}#lyBody .lln.riff .cw{margin:0;padding:0;min-width:0}#lyBody .lln.riff .cw i{display:none}</style>');
function calcDurs(){
  const cn=[],rb=[];riff=[];
  curP.secs.forEach(s=>{
    const isR=/riff/i.test(s.label),m=/(\d+)\s*bar/i.exec(s.label),bar=m?Math.max(1,Math.min(16,+m[1])):2;
    s.lines.forEach(l=>{if(l.k==='gap')return;const tx=(l.seg||[]).map(x=>x.t||'').join('').trim(),r=isR&&(l.seg||[]).some(x=>x.c)&&(!tx||/^\(.*\)$/.test(tx)); /* catatan dalam kurung bukan lirik */
   riff.push(r);rb.push(bar);cn.push((l.seg||[]).filter(x=>x.c).length)});
  });
  lines.forEach((el,k)=>el.classList.toggle('riff',!!riff[k]));
  fmP=null; /* peta chord untuk pendengar dibangun ulang */
  /* baris tanpa chord ("Instrumental", catatan) hanya setengah bar supaya gulir awal tidak terasa diam; kalau lagunya sama sekali tanpa chord, semua baris tetap 1 bar */
  const anyC=cn.some(n=>n>0);durs=cn.map((n,i)=>riff[i]?rb[i]:n?n:(anyC?.5:1));
  /* penanda ulang bagian: peta nomor baris -> tujuan lompat; tumpukan kembalian dikosongkan */
  mks=[];stk=[];LIRIK.marks(curP).forEach(m=>{if(m.ok)mks[m.idx]=m});
}
/* chord ditampilkan sebagai bentuk jari sesuai capo; teks asli tidak diubah */
function paintBody(){
  clearHeard();
  g('lyBody').innerHTML=(curBy?'<div class="kry kry-ly">Angonrasa</div>':curArt?'<div class="art-ly">'+esc(curArt)+'</div>':'')+LIRIK.render(curP,cap,tr);
  lines=[].slice.call(g('lyBody').querySelectorAll('.lln'));
  lines.forEach((el,k)=>{el.dataset.i=k;el.classList.toggle('riff',!!riff[k])});
  lastNow=-1;if(lines.length&&P>0)pos();
}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sg=v=>(v>0?'+':'\u2212')+Math.abs(v);
/* kontrol capo + ubah kunci: nilai, lencana di pojok layar, ringkasan hidup (chord pertama lagu: bunyi -> bentuk jari), tombol Atur ulang */
function paintCapo(){
  g('capV').textContent=cap?'Capo '+cap:'Tanpa capo';
  g('trV').textContent=tr?sg(tr):'Asli';
  const b=g('lyCapo'),bt=g('lyBT'),bc=g('lyBC');
  const be=g('lyBE'),lis=earOn&&earSt==='listen';
  b.hidden=!(cap||tr||lis);bt.hidden=!tr;bc.hidden=!cap;be.hidden=!lis;
  bt.textContent='Kunci '+(tr?sg(tr):'');bc.textContent='Capo '+cap;
  const sm=g('lySum'),fc=curP?LIRIK.firstChord(curP):'',on=!!((cap||tr)&&fc);
  if(on)sm.innerHTML='Bunyi: <b>'+esc(LIRIK.shape(fc,-tr))+'</b> \u2192 Mainkan bentuk: <b>'+esc(LIRIK.shape(fc,cap-tr))+'</b>';
  sm.hidden=!on;
  g('lyReset').hidden=!(cap||tr);
  g('lySugR').hidden=true;
}
function setCapo(v){
  cap=Math.max(0,Math.min(7,v|0));
  if(cur){if(cap)cpo[cur]=cap;else delete cpo[cur];try{localStorage.setItem(KC,JSON.stringify(cpo))}catch(e){}}
  if(curP)paintBody();paintCapo();
}
function setTr(v){
  tr=Math.max(-6,Math.min(6,v|0));
  if(cur){if(tr)trs[cur]=tr;else delete trs[cur];try{localStorage.setItem(KT,JSON.stringify(trs))}catch(e){}}
  if(curP)paintBody();paintCapo();
}
function resetKey(){
  cap=0;tr=0;
  if(cur){delete cpo[cur];delete trs[cur];try{localStorage.setItem(KC,JSON.stringify(cpo));localStorage.setItem(KT,JSON.stringify(trs))}catch(e){}}
  if(curP)paintBody();paintCapo();
}
/* layar tetap menyala selama gulir berjalan */
function wlOn(){Nyala.set('gulir',true)}
function wlOff(){Nyala.set('gulir',false)}
const IC={play:'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',pause:'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>'};
/* kabari dengar-chord.js: gulir mulai/berhenti jalan (supaya mic bisa dibuka saat play tanpa rekam) */
const runEv=()=>{try{window.dispatchEvent(new CustomEvent('ly-run',{detail:{run}}))}catch(e){}};
function paintBtn(){g('lyPlay').innerHTML=run?IC.pause:IC.play}
function pos(){
  if(!lines.length)return;
  const v=g('lyv'),n=lines.length;if(!(P>=0))P=0;const i=Math.min(n-1,Math.floor(P)),f=Math.min(1,P-i);
  if(i!==lastNow){if(lines[lastNow])lines[lastNow].classList.remove('now');lines[i].classList.add('now');lastNow=i}
  const t0=lines[i].offsetTop,t1=i+1<n?lines[i+1].offsetTop:t0+lines[i].offsetHeight;
  v.scrollTop=Math.max(0,t0+(t1-t0)*f-v.clientHeight*.33);
}
/* dt tidak boleh negatif: stempel waktu frame kadang sedikit lebih kecil dari waktu go() dipanggil, yang dulu membuat P jadi NaN dan loop mati diam-diam */
const waitEnd=()=>earOn&&earSt==='listen'&&document.body.classList.contains('rk-on');
function frame(ts){
  if(!run)return;
  const dt=last?Math.max(0,Math.min(.25,(ts-last)/1000)):0;last=ts;
  if(!(P>=0))P=0;
  const i=Math.max(0,Math.min(lines.length-1,Math.floor(P)));
  P+=dt/((durs[i]||1)*barSec()/speed);
  {const r=LIRIK.follow(P,i,mks,stk);if(r.jumped){dirt();P=r.P;lastNow=-1;jc++}} /* kecepatan rekaman tidak lagi sebanding dengan lagu satu kali putar */
  if(P>=lines.length){
    P=lines.length;pos();
    /* lirik habis tapi mic masih mendengarkan saat merekam: gulir menunggu di akhir (tidak berhenti), siapa tahu lagu kembali ke reff */
    if(waitEnd()){raf=requestAnimationFrame(frame);return}
    run=false;paintBtn();wlOff();runEv();return;
  }
  pos();raf=requestAnimationFrame(frame);
}
function go(){
  if(!lines.length||run)return;
  if(P>=lines.length){P=0;stk=[]}
  run=true;last=0;paintBtn();wlOn();raf=requestAnimationFrame(frame);runEv();
}
function stop(){run=false;cancelAnimationFrame(raf);paintBtn();wlOff();clearHeard();runEv()}
function setSpeed(v,noSave){speed=Math.round(Math.max(.4,Math.min(3,v))*10)/10;g('lySv').textContent=speed.toFixed(1)+'×';if(noSave||!cur)return;spd[cur]=speed;try{localStorage.setItem(KS,JSON.stringify(spd))}catch(e){}}

/* kalibrasi dari rekaman bersih (tanpa jeda/lompat/ubah kecepatan, mulai dari atas): lama rekaman vs perkiraan gulir -> tawarkan kecepatan baru */
function hideOffer(){clearTimeout(offT);g('lyOffer').hidden=true}
function offer(ss){
  const n=lines.length,D=(performance.now()-ss.t0)/1000;
  const Tt=durs.reduce((a,b)=>a+b,0)*barSec()/ss.sp;
  if(!n||D<20||Tt<=0)return;
  /* hanya tawarkan kalau gulir sudah (hampir) sampai akhir dan rekaman tidak jauh lebih lama dari perkiraan: selain itu tidak bisa dibedakan antara
     'selesai lebih cepat', 'berhenti di tengah', dan 'diam lama di akhir', jadi tidak menebak */
  if(P<n*.85||D>Tt*1.25)return;
  const nv=Math.round(Math.max(.4,Math.min(3,ss.sp*Tt/D))*10)/10;
  if(Math.abs(nv-ss.sp)<.1)return;
  g('lyOfferT').textContent='Dari rekaman tadi, kecepatan lagu ini kira-kira '+nv.toFixed(1)+'× (sekarang '+ss.sp.toFixed(1)+'×).';
  g('lyOk').onclick=()=>{setSpeed(nv);hideOffer();toast('Kecepatan lagu ini: '+nv.toFixed(1)+'×')};
  g('lyNo').onclick=hideOffer;
  g('lyOffer').hidden=false;clearTimeout(offT);offT=setTimeout(hideOffer,25000);
}
g('lrPick').onchange=()=>{hideOffer();show(+g('lrPick').value)};
g('lyPlay').onclick=()=>{dirt();run?stop():go()};
g('lyBack').onclick=()=>{dirt();const was=run;stop();P=0;stk=[];lastNow=-1;lines.forEach(e=>e.classList.remove('now'));g('lyv').scrollTop=0;if(was)go();else pos()};
g('capM').onclick=()=>setCapo(cap-1);
g('capP').onclick=()=>setCapo(cap+1);
g('lySet').addEventListener('click',e=>{const q=e.target.closest('.lyq');if(!q)return;const h=g(q.dataset.h);if(!h)return;h.hidden=!h.hidden;q.setAttribute('aria-expanded',String(!h.hidden));q.classList.toggle('on',!h.hidden)});
g('trM').onclick=()=>setTr(tr-1);
g('trP').onclick=()=>setTr(tr+1);
g('lyReset').onclick=resetKey;
function closeSet(){g('lySet').hidden=true;g('lyAtur').setAttribute('aria-pressed','false')}
g('lyAtur').onclick=()=>{const o=g('lySet').hidden;g('lySet').hidden=!o;g('lyAtur').setAttribute('aria-pressed',String(o))};
g('fzM').onclick=()=>setFz(fz-2);
g('fzP').onclick=()=>setFz(fz+2);
g('lySm').onclick=()=>{dirt();setSpeed(speed-.1)};
g('lyPl').onclick=()=>{dirt();setSpeed(speed+.1)};
/* sentuh/geser layar = gitaris mau lihat sendiri: jeda gulir otomatis; ketuk baris = lompat ke baris itu dan lanjut */
g('lyv').addEventListener('touchstart',()=>{dirt();if(run)stop()},{passive:true});
g('lyv').addEventListener('wheel',()=>{dirt();if(run)stop()},{passive:true});
g('lyv').onclick=e=>{if(Date.now()-lp<700){lp=0;return}const l=e.target.closest('.lln');if(!l)return;dirt();stk=[];P=+l.dataset.i;lastNow=-1;jc++;pos();go()};

/* saran capo: capo (0-7) yang membuat paling banyak chord berbentuk terbuka, dihitung dengan kunci yang sedang dipakai */
let sugV=0;
g('lySug').onclick=()=>{
  if(!curP){toast('Belum ada lagu');return}
  const r=LIRIK.suggestCapo(curP,tr),t=g('lySugT'),ok=g('lySugOk'),R=g('lySugR');
  if(!r.total){t.textContent='Lagu ini belum punya chord yang terbaca.';ok.hidden=true;R.hidden=false;return}
  sugV=r.best;const now=r.scores[cap],bs=r.scores[r.best],lab=r.best?'Capo '+r.best:'Tanpa capo';
  if(bs<=now){t.textContent=(cap?'Capo '+cap:'Tanpa capo')+' sudah yang paling mudah: '+now+' dari '+r.total+' chord berbentuk terbuka.';ok.hidden=true}
  else{t.textContent=lab+' paling mudah: '+bs+' dari '+r.total+' chord berbentuk terbuka (sekarang '+now+').';ok.textContent='Pakai '+lab.toLowerCase();ok.hidden=false}
  R.hidden=false;
};
g('lySugOk').onclick=()=>{setCapo(sugV);toast('Capo: '+(sugV||'tanpa capo'))};

/* koreksi chord: tahan chord di lirik -> ubah/hapus di teks asli lagu */
function closeEd(){edM=null;const e=g('lyEd');if(e)e.hidden=true}
function openEd(b){
  edM={r:+b.dataset.r,c:b.dataset.o,col:b.dataset.col!==undefined?+b.dataset.col:undefined,n:b.dataset.n!==undefined?+b.dataset.n:undefined};
  closeSet();g('lyEd').hidden=false;g('lyEdI').value=edM.c;
  g('lyEdN').textContent=(cap||tr)?'Yang diubah adalah chord asli di teks lagu (bunyi), bukan bentuk jari.':'Mengubah chord ini di teks lagu.';
  setTimeout(()=>{try{g('lyEdI').focus();g('lyEdI').select()}catch(e){}},50);
}
function saveEd(del){
  if(!edM||curI<0)return;
  let v=del?'':g('lyEdI').value.trim();
  if(v)v=v[0].toUpperCase()+v.slice(1);
  if(v&&!LIRIK.isChord(v)){g('lyEdN').textContent='"'+v+'" bukan nama chord yang dikenal. Contoh: Am, F#m, C/E, G7.';return}
  const nr=LIRIK.editChord(LIRIK.raw(curI),edM,v);
  if(nr==null){g('lyEdN').textContent='Chord ini tidak bisa diubah di posisinya. Ubah lewat Alat → Lagu & lirik.';return}
  const np=LIRIK.update(curI,nr);
  if(!np){toast('Gagal menyimpan: penyimpanan browser penuh');return}
  const sv=g('lyv').scrollTop;curP=np;calcDurs();paintBody();paintCapo();g('lyv').scrollTop=sv;
  closeEd();toast(del?'Chord dihapus':'Chord diubah');
}
g('lyEdOk').onclick=()=>saveEd(false);
g('lyEdDel').onclick=()=>saveEd(true);
g('lyEdX').onclick=closeEd;
g('lyEdI').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();saveEd(false)}};
const chB=e=>e.target.closest&&e.target.closest('b[data-r]');
g('lyv').addEventListener('touchstart',e=>{
  clearTimeout(lpT);if(!chB(e)||document.body.classList.contains('rk-on'))return;
  const b=chB(e);lpT=setTimeout(()=>{lpO=1;openEd(b)},550);
},{passive:true});
['touchmove','touchcancel'].forEach(n=>g('lyv').addEventListener(n,()=>clearTimeout(lpT),{passive:true}));
g('lyv').addEventListener('touchend',()=>{clearTimeout(lpT);if(lpO){lpO=0;lp=Date.now()}},{passive:true});
g('lyv').addEventListener('contextmenu',e=>{if(chB(e))e.preventDefault()});

/* Tahap 5: gulir ikut mendengar chord (dengar-chord.js). Di sini hanya sambungan: peta chord yang BERBUNYI per baris, dan geseran posisi.
   Gulir berbasis waktu tetap dasar; geseran hanya saat gulir jalan, dan membatalkan tawaran kalibrasi kecepatan (rekaman tidak lagi "bersih"). */
function fmap(){
  if(fmP!==curP||fmT!==tr){
    fmP=curP;fmT=tr;fmV=[];
    if(curP)curP.secs.forEach(s=>s.lines.forEach(l=>{if(l.k==='gap')return;fmV.push(riff[fmV.length]?[]:l.seg.filter(x=>x.c).map(x=>LIRIK.shape(x.c,-tr)))}));
  }
  return fmV;
}
/* tanda "chord ini terdengar": chord ke-k di baris i diberi warna (kelas heard), padam sendiri 0,7 dtk setelah tidak terdengar lagi */
function clearHeard(){clearTimeout(hT);if(hb){hb.classList.remove('heard');hb=null}}
function markHeard(i,k){
  const ln=lines[i];if(!ln)return;
  const b=[].filter.call(ln.querySelectorAll('.cw b'),x=>x.textContent)[k];if(!b)return;
  if(hb!==b){if(hb)hb.classList.remove('heard');hb=b;b.classList.add('heard')}
  clearTimeout(hT);hT=setTimeout(clearHeard,700);
}
window.LYFOLLOW={
  state:()=>({run:run&&!riff[Math.floor(P)],P,jc,sound:fmap()}), /* di baris riff pendengar di-reset */
  heard:markHeard,
  jump:t=>{
    if(!run||!lines.length||!(t>=0))return;
    dirt();stk=[];P=Math.max(0,Math.min(lines.length-.001,t));lastNow=-1;jc++;pos();
    const sc=lines[Math.floor(P)].closest('.lsec'),lb=sc&&sc.querySelector('.llab');
    toast(lb&&lb.textContent.trim()?'Kembali ke '+lb.textContent.trim():'Gulir pindah ke bagian yang kamu mainkan');
  },
  nudge:t=>{if(!run||!lines.length||!(t>=0))return;dirt();for(let j=Math.floor(Math.min(P,t));j<=Math.floor(Math.max(P,t));j++)if(riff[j])return; /* jangan melompati riff */
    const dl=Math.max(-1.2,Math.min(1.2,(t-P)*.7)); /* satu geseran maksimal 1,2 baris: koreksi bertahap, bukan loncat */
    P=Math.max(0,Math.min(lines.length-.001,P+dl));lastNow=-1;pos()}
};
function paintEar(){const b=g('lyEar');b.textContent=earOn?'Nyala':'Mati';b.setAttribute('aria-pressed',String(earOn));paintCapo()}
g('lyEar').onclick=()=>{
  earOn=!earOn;try{localStorage.setItem(KE,earOn?'1':'0')}catch(e){}
  if(window.DENGAR)DENGAR.enable(earOn);
  if(earOn)toast('Akan mendengarkan chord saat gulir jalan');
  paintEar();
};
if(window.DENGAR){
  DENGAR.onstatus=s=>{earSt=s;paintCapo()};
  try{const sv=localStorage.getItem(KE);earOn=sv===null?true:sv==='1'}catch(e){earOn=true} /* default NYALA; kalau pernah dimatikan manual, pilihan itu diingat */
  DENGAR.enable(earOn);
}
paintEar();
/* rekam mulai -> gulir jalan; rekam berhenti -> jeda. Pindah ke mode Jamming -> jeda */
const hr=g('hRec');
if(hr)new MutationObserver(()=>{
  const r=hr.classList.contains('rec');document.body.classList.toggle('rk-on',r);
  if(r){hideOffer();closeSet();closeEd();sess=lines.length&&P<.5?{t0:performance.now(),sp:speed,ok:true}:null;go()}
  else{const ss=sess;sess=null;if(ss&&ss.ok)offer(ss);stop()}
}).observe(hr,{attributes:true,attributeFilter:['class']});
new MutationObserver(()=>{if(document.body.dataset.mode!=='rekam'){dirt();stop()}}).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
document.addEventListener('lirik-change',build);
window.addEventListener('resize',()=>{if(!run)pos()});
setFz(fz);build();
})();

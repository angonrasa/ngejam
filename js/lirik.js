/* js/lirik.js Teman Jamming · lagu & lirik: tempel teks "chord di atas lirik", diurai jadi bagian-baris-segmen, disimpan di localStorage 'tj-lirik'.
   Parser murni (tanpa DOM) supaya bisa diuji. Layar rekam (langkah berikutnya) memakai LIRIK.render(). */
(function(root){
const CH=/^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|\+|°|ø)?(?:[#b+-]?\d{1,2})*(?:(?:sus|add|maj|dim|aug)\d{0,2})*(?:\([^)]*\))?(?:\/[A-G][#b]?)?$/;
const FILL=/^(?:-|–|—|\/|%|:|x\d+|\d+x|\(\d+x\)|\(x\d+\)|n\.?c\.?)$/i;
const KW='intro|verse|ayat|bait|chorus|reff?|refrain|pre[- ]?chorus|bridge|interlude|outro|coda|ending|tag|hook|bagian';
const SEC_B=new RegExp('^\\s*[\\[\\(]\\s*(?:'+KW+'|instrumental|solo)\\b[^\\]\\)\\n]{0,40}[\\]\\)]\\s*:?\\s*$','i');
const SEC_P=new RegExp('^\\s*(?:'+KW+'|solo)\\b[ \\d]{0,3}:?\\s*$','i');
const SEC={test:l=>SEC_B.test(l)||SEC_P.test(l)};
/* PENANDA ULANG BAGIAN: baris sendiri di lirik, mis. (Kembali ke Reff), [Ulang Reff 2x], atau >> Reff. Saat gulir sampai di situ, lompat ke bagian bernama itu, putar sampai bagian itu habis, lalu lanjut setelah penanda.
   Harus berkurung atau berawalan >> supaya lirik biasa yang kebetulan berawalan "ulang..." tidak salah baca. */
const MK_B=/^\s*[\[\(]\s*(?:ulang(?:i)?|kembali|balik|lompat|repeat|back)(?:\s+(?:ke|to))?\s+([^\]\)\n]{1,40}?)\s*[\]\)]\s*$/i;
const MK_A=/^\s*(?:>>|»|↺|↻)\s*(.{1,40}?)\s*$/;
function markLine(line){
  const m=MK_B.exec(line)||MK_A.exec(line);if(!m)return null;
  let t=m[1].replace(/^(?:kembali\s+ke|balik\s+ke|ulang(?:i)?|ke)\s+/i,'').trim(),n=1;
  const c=/\s*(?:x\s*(\d{1,2})|(\d{1,2})\s*x)\s*$/i.exec(t);
  if(c){n=Math.max(1,Math.min(9,+(c[1]||c[2])));t=t.slice(0,c.index).trim()}
  return t?{t,n}:null;
}
const strip=t=>t.replace(/^\|+|\|+$/g,'');
function chordLine(line){
  const re=/\S+/g,cs=[];let m,ok=true,fl=false;
  while((m=re.exec(line))){
    const t=strip(m[0]);
    if(!t||FILL.test(t)){fl=true;continue}
    if(CH.test(t))cs.push({c:t,col:m.index+m[0].indexOf(t)});else{ok=false;break}
  }
  if(!ok||!cs.length)return null;cs.fl=fl;return cs;
}
function inline(line){
  if(!/\[[A-G][^\]]*\]/.test(line))return null;
  const seg=[],re=/\[([^\]]+)\]/g;let last=0,m,pend='',any=false;
  while((m=re.exec(line))){
    if(!CH.test(m[1]))continue;
    const t=line.slice(last,m.index);
    if(t||pend)seg.push({c:pend,t});
    pend=m[1];last=m.index+m[0].length;any=true;
  }
  if(!any)return null;
  seg.push({c:pend,t:line.slice(last)});
  return seg;
}
function pair(cs,ly,ri){
  const seg=[];
  if(cs[0].col>0&&ly.slice(0,cs[0].col).trim())seg.push({c:'',t:ly.slice(0,cs[0].col)});
  cs.forEach((x,i)=>{const e=i+1<cs.length?cs[i+1].col:ly.length;seg.push({c:x.c,t:x.col<ly.length?ly.slice(x.col,e):'',r:ri,col:x.col})});
  return seg;
}
function parse(raw){
  const L=String(raw||'').replace(/\r/g,'').replace(/\t/g,'    ').split('\n');
  const secs=[],st={ch:0,ly:0,mk:0,chords:{}};
  let cur=null;const open=l=>{cur={label:l||'',lines:[]};secs.push(cur)};
  const add=x=>{if(!cur)open('');cur.lines.push(x)};
  for(let i=0;i<L.length;i++){
    const line=L[i].replace(/\s+$/,'');
    if(!line.trim()){if(cur&&cur.lines.length&&cur.lines[cur.lines.length-1].k!=='gap')cur.lines.push({k:'gap'});continue}
    if(SEC.test(line)&&!chordLine(line)){open(line.replace(/^[\s\[\(]+|[\]\)\s:]+$/g,''));continue}
    const mk=markLine(line);
    if(mk){add({k:'mk',seg:[],t:mk.t,n:mk.n});st.mk++;continue}
    const il=inline(line);
    if(il){let nn=0;il.forEach(x=>{if(x.c){x.r=i;x.n=nn++}});add({k:'ly',seg:il});st.ly++;il.forEach(s=>{if(s.c)st.chords[s.c]=1});continue}
    const cs=chordLine(line);
    if(cs){
      cs.forEach(x=>st.chords[x.c]=1);
      const nx=i+1<L.length?L[i+1].replace(/\s+$/,''):'';
      if(!cs.fl&&nx.trim()&&!chordLine(nx)&&!SEC.test(nx)&&!inline(nx)){add({k:'ly',seg:pair(cs,nx,i)});st.ly++;st.ch++;i++}
      else{add({k:'ch',seg:cs.map(x=>({c:x.c,t:'',r:i,col:x.col}))});st.ch++}
      continue;
    }
    add({k:'ly',seg:[{c:'',t:line}]});st.ly++;
  }
  secs.forEach(s=>{while(s.lines.length&&s.lines[s.lines.length-1].k==='gap')s.lines.pop()});
  return{secs:secs.filter(s=>s.label||s.lines.length),st:{chordLines:st.ch,lyricLines:st.ly,marks:st.mk,sections:secs.length,chords:Object.keys(st.chords)}};
}
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* capo N: chord yang ditampilkan = bentuk jari (turun N semitone), bunyinya tetap sama dengan teks asli */
/* ejaan nada hasil geseran mengikuti kebiasaan gitaris: chord mayor pakai Db Eb Ab Bb dan F# (bukan C# D# G# A#); chord minor pakai C#m F#m G#m dan Ebm Bbm */
const MAJ=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'],MIN=['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'],NB={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const tn=(n,k,T)=>T[(((NB[n[0]]+(n[1]==='#'?1:n[1]==='b'?-1:0)-k)%12)+12)%12];
function shape(c,cap){
  if(!cap)return c;
  const m=/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(c);if(!m)return c;
  const T=/^(?:m(?!aj)|min)/.test(m[2])?MIN:MAJ;
  return tn(m[1],cap,T)+m[2]+(m[3]?'/'+tn(m[3],cap,T):'');
}
/* baris lirik ber-chord dirender PER KATA: chord menempel di kata yang pas, sisa kalimat mengalir dan turun baris secara alami.
   (Dulu satu segmen = satu kotak utuh, jadi segmen panjang membungkus di dalam kotaknya dan memaksa chord berikutnya jatuh ke baris baru.)
   Potongan kata yang bersambung lintas segmen (chord di tengah kata) dan chord di ujung baris dibungkus nowrap supaya tidak terpisah. */
function bt(c,m){return'<b'+(m&&m.r!==undefined&&m.c?' data-r="'+m.r+'"'+(m.col!==undefined?' data-col="'+m.col+'"':' data-n="'+m.n+'"')+' data-o="'+E(m.c)+'"':'')+'>'+E(c)+'</b>'}
function cwHtml(c,w,m){
  return'<span class="cw" style="vertical-align:bottom">'+bt(c,m)+'<i>'+(w==='\u00a0'?'&nbsp;':E(w))+'</i></span>';
}
function lyHtml(seg,cap){
  if(!seg.some(s=>s.c))return seg.map(g=>'<span class="cw"><b></b><i>'+(E(g.t)||'&nbsp;')+'</i></span>').join('');
  const P=[];let ends=false;
  seg.forEach(sg=>{
    const c=sg.c?shape(sg.c,cap|0):'',t=sg.t||'';
    if(!t){if(c){P.push({c,w:'\u00a0',glue:ends,m:sg});ends=true}return}
    let left=c;
    (t.match(/\s+|\S+/g)||[]).forEach((tk,k)=>{
      if(/^\s/.test(tk)){
        if(k===0&&left){P.push({c:left,w:'\u00a0',glue:false,m:sg});left=''}
        else P.push({s:1});
        ends=false;
      }else{
        P.push({c:left,w:tk,glue:k===0&&ends,m:left?sg:null});left='';ends=true;
      }
    });
  });
  let out='',grp=[];
  const flush=()=>{if(grp.length){out+=grp.length>1?'<span class="nb" style="white-space:nowrap">'+grp.join('')+'</span>':grp[0];grp=[]}};
  P.forEach(p=>{
    if(p.s){flush();out+=' ';return}
    if(!p.glue)flush();
    grp.push(cwHtml(p.c,p.w,p.m));
  });
  flush();
  return out;
}
/* baris tab gitar (mis. "e|---3--2---|", "Eb|--3--|"): tanpa chord, diawali nama senar lalu "|", isinya garis, angka, dan tanda teknik. Dirender monospace rapat lewat CSS .lln.tab */
const TABL=/^\s*[A-Ga-g][#b]?\s?\|[-0-9|~\/\\^()hpbrsxXtT.<>*+=\s]*$/;
function isTab(seg){
  if(seg.some(x=>x.c))return false;
  const t=seg.map(x=>x.t||'').join('');
  return t.indexOf('--')>=0&&TABL.test(t);
}
/* baris Arab (sholawat dll): huruf Arab lebih banyak daripada huruf Latin -> baris dirender kanan ke kiri (dir=rtl), font LPMQ lewat CSS .lln.ar */
const AR_RE=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
function isAr(seg){
  const t=seg.map(x=>x.t||'').join('');
  const a=(t.match(AR_RE)||[]).length;
  return a>0&&a>=(t.match(/[A-Za-z]/g)||[]).length;
}
/* cap = capo (bentuk jari turun N semitone, bunyi tetap); tr = transpose (kunci lagu naik N semitone, bunyi ikut berubah).
   Chord yang tampil = bentuk jari = teks asli digeser (tr - cap) semitone. */
function render(p,cap,tr){
  const k=(cap|0)-(tr|0);
  return p.secs.map(s=>'<div class="lsec">'+(s.label?'<div class="llab">'+E(s.label)+'</div>':'')+s.lines.map(l=>{
    if(l.k==='gap')return'<div class="lgap"></div>';
    if(l.k==='mk')return'<div class="lln lmk">\u21ba Kembali ke '+E(l.t)+(l.n>1?' ('+l.n+'\u00d7)':'')+'</div>';
    if(l.k==='ly'&&isTab(l.seg))return'<div class="lln tab">'+E(l.seg.map(x=>x.t||'').join(''))+'</div>';
    if(l.k==='ly')return isAr(l.seg)?'<div class="lln ar" dir="rtl">'+lyHtml(l.seg,k)+'</div>':'<div class="lln">'+lyHtml(l.seg,k)+'</div>';
    return'<div class="lln lch">'+l.seg.map(g=>'<span class="cw">'+bt(shape(g.c,k),g)+'<i>'+(E(g.t)||'&nbsp;')+'</i></span>').join('')+'</div>';
  }).join('')+'</div>').join('');
}

/* nama bagian dinormalkan supaya "Reff", "Chorus", "Refrain" dianggap sama, begitu juga "Verse", "Bait", "Ayat" */
function nm(t){
  return String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/^(?:refrain|refren|reff|ref|chorus)(?=\s|$)/,'reff').replace(/^(?:ayat|bait|verse)(?=\s|$)/,'verse');
}
/* semua penanda di lagu + tujuannya. idx = nomor baris (hanya baris bukan-gap, sama dengan urutan baris di layar). Tujuan = bagian bernama itu, paling dekat DI ATAS penanda;
   kalau tidak ada di atas, yang pertama di bawahnya. Bagian yang memuat penanda itu sendiri tidak dipakai. start/end = rentang baris tujuan, ret = baris setelah penanda. */
function marks(p){
  const secs=[],mk=[];let idx=0;
  p.secs.forEach(s=>{const st=idx;s.lines.forEach(l=>{if(l.k==='gap')return;if(l.k==='mk')mk.push({idx,t:l.t,n:l.n,own:s.label,os:st});idx++});secs.push({label:s.label,start:st,end:idx})});
  return mk.map(m=>{
    const tn=nm(m.t),c=secs.filter(s=>s.label&&s.end>s.start&&!(s.start<=m.idx&&m.idx<s.end)&&(nm(s.label)===tn||nm(s.label).startsWith(tn+' ')));
    /* penanda di dalam bagiannya sendiri (nama sama) = ulang bagian itu, dari awalnya sampai sebelum penanda */
    const on=m.own?nm(m.own):'';
    if(on&&m.idx>m.os&&(on===tn||(!c.length&&on.startsWith(tn+' '))))return{idx:m.idx,t:m.t,n:m.n,ok:true,start:m.os,end:m.idx,ret:m.idx+1};
    const up=c.filter(s=>s.end<=m.idx).sort((a,b)=>b.start-a.start)[0],dn=c.filter(s=>s.start>m.idx).sort((a,b)=>a.start-b.start)[0],t=up||dn;
    return{idx:m.idx,t:m.t,n:m.n,ok:!!t,start:t?t.start:0,end:t?t.end:0,ret:m.idx+1};
  });
}
/* satu langkah gulir: P = posisi setelah maju, i = baris sebelum maju (tidak dipakai lagi, dipertahankan agar pemanggil tidak berubah), mks = {idx: penanda}, stk = tumpukan kembalian (dimutasi).
   Begitu gulir TIBA di baris penanda -> langsung lompat ke awal tujuan (baris penanda tidak ditunggu: gitaris sudah memainkan chord terakhir bagian itu dan lanjut ke bagian tujuan).
   Sampai di akhir tujuan -> ulang (kalau n>1) atau kembali ke baris setelah penanda. Kedalaman dibatasi 4 supaya penanda saling-lompat tidak berputar selamanya. */
function follow(P,i,mks,stk){
  const sk=stk[stk.length-1];
  if(sk&&P>=sk.end){if(sk.left>1){sk.left--;return{P:sk.start,jumped:true}}stk.pop();return{P:sk.ret,jumped:true}}
  const m=mks[Math.floor(P)];
  if(m&&stk.length<4){stk.push({ret:m.ret,start:m.start,end:m.end,left:m.n});return{P:m.start,jumped:true}}
  return{P,jumped:false};
}

/* koreksi chord: ganti satu chord di TEKS ASLI lagu (bukan bentuk jari). m = {r,col|n,c}; nc kosong = hapus chord. Kolom chord lain dijaga supaya tetap sejajar dengan lirik */
function isChord(t){return CH.test(String(t||''))}
function editChord(raw,m,nc){
  const L=String(raw||'').replace(/\r/g,'').replace(/\t/g,'    ').split('\n');
  let ln=L[m.r];if(ln==null)return null;
  nc=String(nc||'').trim();if(nc&&!CH.test(nc))return null;
  if(m.col!==undefined&&!isNaN(m.col)){
    const old=m.c;if(ln.substr(m.col,old.length)!==old)return null;
    let rest=ln.slice(m.col+old.length);
    if(!nc)ln=ln.slice(0,m.col)+' '.repeat(old.length)+rest;
    else{
      const d=nc.length-old.length;
      if(d>0){const sp=rest.match(/^ */)[0].length;rest=rest.slice(Math.min(d,Math.max(0,sp-1)))}
      else if(d<0&&rest.trim())rest=' '.repeat(-d)+rest;
      ln=ln.slice(0,m.col)+nc+rest;
    }
  }else{
    let k=0,ok=false;
    ln=ln.replace(/\[([^\]]+)\]/g,(all,c)=>{if(!CH.test(c))return all;if(k++===m.n){ok=true;return nc?'['+nc+']':''}return all});
    if(!ok)return null;
  }
  L[m.r]=ln.replace(/\s+$/,'');
  return L.join('\n');
}
/* chord "mudah" = bentuk terbuka: akar alami (tanpa # atau b), mayor C D E G A, minor A D E; tambahan 7, maj7, sus, add boleh; dim/aug tidak */
function easy(c){
  const m=/^([A-G][#b]?)(m(?!aj)|min)?(.*)$/.exec(String(c).split('/')[0]);if(!m)return false;
  const r=m[1],mn=!!m[2];
  if(r.length>1||/dim|aug|[\u00b0\u00f8+]|b5|#5/.test(m[3]))return false;
  return mn?'ADE'.indexOf(r)>=0:'CDEGA'.indexOf(r)>=0;
}
function suggestCapo(p,tr){
  const all=[];p.secs.forEach(s=>s.lines.forEach(l=>{if(l.seg)l.seg.forEach(g=>{if(g.c)all.push(g.c)})}));
  const sc=[];for(let c=0;c<=7;c++)sc.push(all.reduce((a,x)=>a+(easy(shape(x,c-(tr|0)))?1:0),0));
  let best=0;for(let c=1;c<=7;c++)if(sc[c]>sc[best])best=c;
  return{best,scores:sc,total:all.length};
}
/* chord pertama lagu (untuk baris ringkasan bunyi → bentuk jari) */
function firstChord(p){
  for(const s of p.secs)for(const l of s.lines){if(l.seg)for(const g of l.seg)if(g.c)return g.c}
  return '';
}
const CONTOH={n:'Pejuang Sunyi',p:'Hanan',raw:`[Intro]
Instrumental
Am – F – C – G 2x
(Bisa diiringi petikan gitar lambat, seperti embusan angin malam)

[Verse 1]
Am                            F
Pejuang sunyi terus menyendiri
C                           G
Dalam sepi tak bertepi
Am                F
Menelusuri jalan penuh duri
C                         G
Tanpa puji menghantui
Am                              F
Resah jiwa, gelisah tak henti
C                            G
Menanti terang yang sejati

[Reff]
F                             G
Deriiiiiiiita mendera hidupnya
F                             G
Mengembarai tanpa kata
Am                          G
Penuh makna, oooohhh
Am                          G
Penuh makna, oooohhh

[Interlude]
Instrumental petikan ringan, bisa diulang 1-2 kali
Am – F – C – G

[Bridge – dramatis dan klimaks]
Dm                     Am
Di tengah badai yang mengguncang
E                             Am
Menyerah pasrah jiwanya tenang
Dm                     Am
Bukan dunia yang ia damba
F                       E
Tapi wajah Tuhan yang ia Cinta


[Outro – lembut dan haru]
Am                              F
Pejuang sunyi, tak dikenal dunia
C                            G
Penghuni langit kagum padanya
Am                              F
Tak mengemis harta, tak cari kuasa
C                         G         Am
Memendam dalam... rindu cintaNya
Am                              F
Resah jiwa, gelisah tak henti
C                            G
Menanti terang yang sejati`};
root.LIRIK={parse,render,shape,firstChord,isChord,editChord,suggestCapo,marks,follow,contoh:CONTOH};
if(typeof module!=='undefined')module.exports={parse,render,shape,firstChord,isChord,editChord,suggestCapo,marks,follow,contoh:CONTOH};
if(typeof document==='undefined')return;

/* ---------- penyimpanan + UI tab "Lagu & lirik" ---------- */
const K='tj-lirik',MAX=20000;
let songs=[];
try{const v=JSON.parse(localStorage.getItem(K)||'[]');if(Array.isArray(v))songs=v.filter(s=>s&&typeof s.n==='string'&&typeof s.raw==='string')}catch(e){}
/* lagu contoh bawaan: dimasukkan sekali saja (kalau dihapus tidak muncul lagi) */
try{if(!localStorage.getItem(K+'-seed')){if(!songs.some(x=>x.n===CONTOH.n))songs.unshift({n:CONTOH.n,raw:CONTOH.raw,p:CONTOH.p});localStorage.setItem(K,JSON.stringify(songs));localStorage.setItem(K+'-seed','1')}}catch(e){}
songs.forEach(s=>{if(s.n===CONTOH.n&&s.p===undefined&&s.raw===CONTOH.raw)s.p=CONTOH.p});
const persist=()=>{try{localStorage.setItem(K,JSON.stringify(songs));return true}catch(e){return false}};
root.LIRIK.list=()=>songs.slice();
root.LIRIK.get=i=>songs[i]?{name:songs[i].n,pencipta:songs[i].p||'',artis:songs[i].a||'',parsed:parse(songs[i].raw)}:null;
root.LIRIK.raw=i=>songs[i]?songs[i].raw:null;
/* simpan hasil koreksi chord; tidak memicu 'lirik-change' supaya layar lirik tidak melompat ke awal */
root.LIRIK.update=(i,raw)=>{if(!songs[i])return null;const old=songs[i].raw;songs[i].raw=raw;if(!persist()){songs[i].raw=old;return null}document.dispatchEvent(new Event('lirik-saved'));return parse(raw)};
const g=id=>document.getElementById(id);
if(!g('lrRaw'))return;
let armed=-1,armT=0,pvT=0;
function stat(){
  const p=parse(g('lrRaw').value);
  g('lrPrev').innerHTML=render(p);
  const s=p.st;
  g('lrStat').textContent=!g('lrRaw').value.trim()?'Tempel teks lagu: chord di baris sendiri, lirik di baris bawahnya.'
    :!s.chords.length?'Belum ada chord yang terbaca. Pastikan chord ada di baris sendiri di atas lirik.'
    :s.sections+' bagian · '+s.lyricLines+' baris lirik · chord terbaca: '+s.chords.join(' ')+(s.marks?' · '+s.marks+' penanda ulang':'');
  const bad=marks(p).filter(x=>!x.ok);
  if(bad.length)g('lrStat').textContent+='. Penanda \u21ba '+bad.map(x=>'"'+x.t+'"').join(', ')+' tidak menemukan bagian dengan nama itu (cek nama di [ ... ]).';
}
function list(){
  g('lrN').textContent=songs.length+' tersimpan';
  g('lrList').innerHTML=songs.length?songs.map((s,i)=>'<div class="song"><div class="i"><b>'+E(s.n)+'</b>'+(s.p?'<em class="kry">Angonrasa</em>':'')+'</div><button data-e="'+i+'">Ubah</button><button data-d="'+i+'" class="'+(armed===i?'arm':'')+'">'+(armed===i?'Yakin?':'Hapus')+'</button></div>').join(''):'<div class="hint">Belum ada lagu. Tempel di bawah.</div>';
}
g('lrRaw').oninput=()=>{clearTimeout(pvT);pvT=setTimeout(stat,200)};
g('lrList').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.e!==undefined){const s=songs[+b.dataset.e];g('lrName').value=s.n;g('lrBy').checked=!!s.p;g('lrRaw').value=s.raw;stat();g('lrName').scrollIntoView({block:'center'});return}
  const i=+b.dataset.d;
  if(armed===i){clearTimeout(armT);songs.splice(i,1);persist();armed=-1;list();document.dispatchEvent(new Event('lirik-change'));return}
  armed=i;list();clearTimeout(armT);armT=setTimeout(()=>{armed=-1;list()},3000);
};
g('lrSave').onclick=()=>{
  const raw=g('lrRaw').value.replace(/\s+$/,'');
  if(!raw.trim()){toast('Tempel teks lagu dulu');return}
  if(raw.length>MAX){toast('Teks terlalu panjang (maks '+MAX+' karakter)');return}
  const n=g('lrName').value.trim()||('Lagu '+(songs.length+1)),j=songs.findIndex(s=>s.n===n);
  const s={n,raw,p:g('lrBy').checked?'Hanan':''}; /* p:'Hanan' = lagu ori (diberi pita); kosong = lagu biasa */
  if(j>=0&&songs[j].a)s.a=songs[j].a; /* artis tidak diedit di form ini, jangan hilang saat disimpan ulang */
  if(j>=0)songs[j]=s;else songs.unshift(s);
  if(!persist()){toast('Gagal menyimpan: penyimpanan browser penuh');return}
  list();toast('Tersimpan: '+n);document.dispatchEvent(new Event('lirik-change'));
};
g('lrClear').onclick=()=>{g('lrName').value='';g('lrBy').checked=false;g('lrRaw').value='';stat()};
/* sisipkan penanda ulang tepat di bawah baris tempat kursor berada, lalu pilih kata "Reff" supaya langsung bisa diganti nama bagiannya */
if(g('lrMk'))g('lrMk').onclick=()=>{
  const t=g('lrRaw'),v=t.value,p=typeof t.selectionStart==='number'?t.selectionStart:v.length;
  let le=v.indexOf('\n',p);if(le<0)le=v.length;
  const ins=(v?'\n':'')+'(Kembali ke Reff)',a=le+ins.indexOf('Reff');
  t.value=v.slice(0,le)+ins+v.slice(le);
  t.focus();try{t.setSelectionRange(a,a+4)}catch(e){}stat();
};

/* ---------- cadangan & pulihkan: satu berkas JSON berisi lagu lirik, progresi-ku, dan kecepatan per lagu ---------- */
const KSP='tj-lirik-speeds',KCP='tj-lirik-capo',KTP='tj-lirik-trans',KPR='tj-songs',KFV='tj-lirik-fav',KBT='tj-backup-t',KBS='tj-backup-sig';
const rd=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}};
function snapshot(){return{lirik:songs.map(s=>{const o={n:s.n,raw:s.raw};if(s.p)o.p=s.p;if(s.a)o.a=s.a;return o}),progresi:rd(KPR,[]),kecepatan:rd(KSP,{}),capo:rd(KCP,{}),transpose:rd(KTP,{}),favorit:(a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[])(rd(KFV,[]))}}
function sig(o){const t=JSON.stringify(o);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return t.length+':'+h}
function bkInfo(){
  const o=snapshot(),n=o.lirik.length+o.progresi.length;let t=0,s='';
  try{t=+localStorage.getItem(KBT)||0;s=localStorage.getItem(KBS)||''}catch(e){}
  const el=g('lrBk');if(!el)return;
  if(!n){el.textContent='Belum ada lagu untuk dicadangkan.';return}
  if(!t){el.textContent='Belum pernah diunduh. '+o.lirik.length+' lagu lirik dan '+o.progresi.length+' progresi siap dicadangkan.';return}
  const d=new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
  el.textContent=s===sig(o)?'Cadangan terakhir '+d+'. Belum ada perubahan sejak itu.':'Cadangan terakhir '+d+'. Ada perubahan sejak itu: unduh lagi.';
}
g('lrExp').onclick=()=>{
  const o=snapshot();
  if(!o.lirik.length&&!o.progresi.length){toast('Belum ada lagu untuk dicadangkan');return}
  const out={app:'teman-jamming',v:1,dibuat:new Date().toISOString(),lirik:o.lirik,progresi:o.progresi,kecepatan:o.kecepatan,capo:o.capo,transpose:o.transpose,favorit:o.favorit};
  try{
    const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}));
    a.href=u;a.download='teman-jamming-cadangan-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
    try{localStorage.setItem(KBT,String(Date.now()));localStorage.setItem(KBS,sig(o))}catch(e){}
    toast('Cadangan diunduh');bkInfo();
  }catch(e){toast('Gagal mengunduh cadangan')}
};
g('lrImp').onclick=()=>{
  if(document.getElementById('hRec')&&document.getElementById('hRec').classList.contains('rec')){toast('Hentikan rekaman dulu');return}
  g('lrFile').value='';g('lrFile').click();
};
g('lrFile').onchange=()=>{
  const f=g('lrFile').files&&g('lrFile').files[0];if(!f)return;
  if(f.size>5e6){toast('Berkas terlalu besar untuk cadangan lagu');return}
  const fr=new FileReader();
  fr.onerror=()=>toast('Berkas tidak bisa dibaca');
  fr.onload=()=>{
    let d;try{d=JSON.parse(String(fr.result))}catch(e){toast('Bukan berkas cadangan yang valid');return}
    if(!d||d.app!=='teman-jamming'||(!Array.isArray(d.lirik)&&!Array.isArray(d.progresi))){toast('Bukan berkas cadangan Teman Jamming');return}
    const L=(Array.isArray(d.lirik)?d.lirik:[]).filter(s=>s&&typeof s.n==='string'&&typeof s.raw==='string'&&s.n.trim()&&s.raw.length<=MAX).map(s=>{const o={n:s.n.slice(0,40),raw:s.raw};if(typeof s.p==='string'&&s.p.trim())o.p=s.p.trim().slice(0,30);if(typeof s.a==='string'&&s.a.trim())o.a=s.a.trim().slice(0,40);return o});
    const P=(Array.isArray(d.progresi)?d.progresi:[]).filter(s=>s&&typeof s.name==='string'&&Array.isArray(s.seq));
    let nL=0,nP=0;
    L.forEach(s=>{const j=songs.findIndex(x=>x.n===s.n);if(j>=0){if(songs[j].raw!==s.raw||(s.p&&songs[j].p!==s.p)||(s.a&&songs[j].a!==s.a)){songs[j]=s;nL++}}else{songs.push(s);nL++}});
    const cur=rd(KPR,[]),pr=Array.isArray(cur)?cur.filter(s=>s&&Array.isArray(s.seq)):[];
    P.forEach(s=>{const j=pr.findIndex(x=>x.name===s.name);if(j>=0){if(JSON.stringify(pr[j])!==JSON.stringify(s)){pr[j]=s;nP++}}else{pr.push(s);nP++}});
    const sp=rd(KSP,{}),ks=d.kecepatan&&typeof d.kecepatan==='object'?d.kecepatan:{};
    Object.keys(ks).forEach(k=>{const v=+ks[k];if(v>=.4&&v<=3)sp[k]=v});
    const cp=rd(KCP,{}),kc=d.capo&&typeof d.capo==='object'?d.capo:{};
    Object.keys(kc).forEach(k=>{const v=+kc[k];if(v>=1&&v<=7&&v===Math.floor(v))cp[k]=v});
    const tp=rd(KTP,{}),kt=d.transpose&&typeof d.transpose==='object'?d.transpose:{};
    Object.keys(kt).forEach(k=>{const v=+kt[k];if(v>=-6&&v<=6&&v!==0&&v===Math.floor(v))tp[k]=v});
    const fv0=rd(KFV,[]),fav=Array.isArray(fv0)?fv0.filter(x=>typeof x==='string'):[];
    (Array.isArray(d.favorit)?d.favorit:[]).forEach(x=>{if(typeof x==='string'&&x.trim()&&!fav.includes(x.slice(0,40)))fav.push(x.slice(0,40))});
    try{
      localStorage.setItem(KFV,JSON.stringify(fav));
      localStorage.setItem(KTP,JSON.stringify(tp));
      localStorage.setItem(KCP,JSON.stringify(cp));
      localStorage.setItem(K,JSON.stringify(songs));localStorage.setItem(K+'-seed','1');
      localStorage.setItem(KPR,JSON.stringify(pr));localStorage.setItem(KSP,JSON.stringify(sp));
    }catch(e){toast('Gagal memulihkan: penyimpanan browser penuh');return}
    list();stat();document.dispatchEvent(new Event('lirik-change'));bkInfo();
    toast('Dipulihkan: '+nL+' lagu lirik, '+nP+' progresi. Memuat ulang…');
    setTimeout(()=>location.reload(),1400);
  };
  fr.readAsText(f);
};
list();stat();bkInfo();
document.addEventListener('lirik-change',bkInfo);
document.addEventListener('lirik-saved',bkInfo);

/* ---------- lagu bawaan dari folder lagu di sebelah index.html (tiap berkas formatnya sama dengan berkas "Unduh cadangan") ----------
   Tiap lagu dimasukkan SEKALI (dicatat di 'tj-lirik-bawaan'), jadi yang dihapus di app tidak muncul lagi. Revisi di berkas ikut masuk
   hanya untuk bagian yang belum diubah pengguna di app: isi yang terakhir diambil dari berkas dicatat di 'tj-lirik-bawaan-isi'. */
const dipakai=new Set(); /* judul kembar di beberapa berkas: yang pertama yang berlaku */
function muatBawaan(d,paksa){ /* paksa = tombol "Ambil versi terbaru": timpa judul yang sama, kembalikan yang terhapus */
  const L=d&&Array.isArray(d.lirik)?d.lirik:[];
  const lama=rd(K+'-bawaan',[]),sudah=Array.isArray(lama)?lama.slice():[],isi=rd(K+'-bawaan-isi',{});
  const sp=rd(KSP,{}),cp=rd(KCP,{}),tp=rd(KTP,{});
  const asal=JSON.stringify(songs);let berubah=false;
  L.forEach(s=>{
    if(!s||typeof s.n!=='string'||typeof s.raw!=='string'||!s.n.trim()||!s.raw.trim()||s.raw.length>MAX)return;
    const n=s.n.trim().slice(0,40);
    if(dipakai.has(n))return;dipakai.add(n);
    const v=+((d.kecepatan||{})[s.n]),c=+((d.capo||{})[s.n]),t=+((d.transpose||{})[s.n]);
    const f={raw:s.raw,p:typeof s.p==='string'?s.p.trim().slice(0,30):'',a:typeof s.a==='string'?s.a.trim().slice(0,40):'',
      v:v>=.4&&v<=3?v:1,c:c>=1&&c<=7&&c===Math.floor(c)?c:0,t:t>=-6&&t<=6&&t===Math.floor(t)?t:0};
    const set=(o,val,def)=>{if(val===def)delete o[n];else o[n]=val};
    let x=songs.find(y=>y.n===n);const r=isi[n];
    if(!x){
      if(!paksa&&sudah.includes(n))return; /* pernah dihapus pengguna */
      x={n,raw:f.raw};if(f.p)x.p=f.p;songs.push(x);berubah=true;
      set(sp,f.v,1);set(cp,f.c,0);set(tp,f.t,0);
    }else if(paksa){
      x.raw=f.raw;if(f.p)x.p=f.p;else delete x.p;berubah=true;
      set(sp,f.v,1);set(cp,f.c,0);set(tp,f.t,0);
    }else if(r){
      if(x.raw===r.raw&&f.raw!==r.raw){x.raw=f.raw;berubah=true}
      if((x.p||'')===r.p&&f.p!==r.p){x.p=f.p;berubah=true}
      [[sp,'v',1],[cp,'c',0],[tp,'t',0]].forEach(([o,k,def])=>{
        const kini=o[n]===undefined?def:+o[n];
        if(kini===r[k]&&f[k]!==r[k]){set(o,f[k],def);berubah=true}
      });
    }else{
      /* dipasang oleh versi sebelumnya: mulai dilacak hanya kalau teksnya masih sama dengan berkas */
      if(x.raw!==f.raw){if(x.p===undefined&&n===CONTOH.n&&x.raw===CONTOH.raw){x.p=f.p;berubah=true}return}
      if(x.p===undefined&&f.p){x.p=f.p;berubah=true}
    }
    if(x&&(x.a||'')!==f.a){if(f.a)x.a=f.a;else delete x.a;berubah=true} /* artis tidak bisa diedit di app, jadi selalu ikut berkas */
    if(!sudah.includes(n))sudah.push(n);
    isi[n]=f;
  });
  if(berubah&&!persist()){songs=JSON.parse(asal);return false}
  try{
    localStorage.setItem(KSP,JSON.stringify(sp));localStorage.setItem(KCP,JSON.stringify(cp));localStorage.setItem(KTP,JSON.stringify(tp));
    localStorage.setItem(K+'-bawaan',JSON.stringify(sudah));localStorage.setItem(K+'-bawaan-isi',JSON.stringify(isi));
  }catch(e){}
  if(berubah){armed=-1;list();document.dispatchEvent(new Event('lirik-change'))}
  return true;
}
/* lagu/daftar.json = daftar nama berkas lagu di folder lagu, dibaca berurutan. Berkas yang rusak/tidak ada dilewati, yang lain tetap masuk. */
const ambil=f=>fetch('lagu/'+f,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(e=>{console.warn('lagu/'+f+' tidak terbaca:',e);return null});
if(typeof fetch==='function')ambil('daftar.json').then(async L=>{
  if(!Array.isArray(L))return;
  for(const f of L){if(typeof f!=='string')continue;const d=await ambil(f);if(d)muatBawaan(d)}
});

/* tombol manual: ambil ulang lagu bawaan. Dua kali ketuk supaya editan tidak tertimpa tanpa sengaja. Lagu dengan judul lain tidak disentuh. */
const baris=g('lrImp')&&g('lrImp').parentNode;
if(baris&&typeof fetch==='function'){
  const b=document.createElement('button'),LABEL='Ambil versi terbaru lagu bawaan';let t=0,yakin=false;
  b.type='button';b.textContent=LABEL;
  const wadah=document.createElement('div');wadah.className='svr';wadah.style.marginTop='10px';wadah.appendChild(b);
  baris.parentNode.insertBefore(wadah,baris.nextSibling);
  const reset=()=>{yakin=false;b.textContent=LABEL};
  b.onclick=async()=>{
    const hr=g('hRec');if(hr&&hr.classList.contains('rec')){toast('Hentikan rekaman dulu');return}
    if(!yakin){yakin=true;b.textContent='Timpa editan di lagu bawaan? Ketuk lagi';t=setTimeout(reset,4000);return}
    clearTimeout(t);reset();b.disabled=true;
    const L=await ambil('daftar.json'),D=[];
    if(Array.isArray(L))for(const f of L){if(typeof f!=='string')continue;const d=await ambil(f);if(d)D.push(d)}
    b.disabled=false;
    if(!D.length){toast('Lagu bawaan tidak bisa diambil. Cek internet.');return}
    dipakai.clear();
    let ok=true;D.forEach(d=>{if(!muatBawaan(d,true))ok=false});
    toast(ok?'Lagu bawaan sudah versi terbaru':'Gagal menyimpan: penyimpanan browser penuh');
  };
}
})(typeof window!=='undefined'?window:globalThis);

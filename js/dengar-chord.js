/* js/dengar-chord.js Teman Jamming · Tahap 5: gulir lirik ikut mendengar chord.
   Mic (yang sama dengan Studio rekam, lewat event 'rk-mic') -> spektrum -> chroma 12 nada -> dicocokkan HANYA dengan chord di sekitar posisi gulir sekarang
   (bukan menebak chord bebas). Kalau chord yang terdengar stabil dan letaknya beda dari posisi gulir, posisi digeser sebagian ke sana.
   Gulir berbasis waktu tetap jadi dasar: kalau mic diam/ragu/mati, tidak ada yang berubah. Bagian murni (tanpa DOM) bisa diuji di Node. */
(function(root){
const NN={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const unit=v=>{let s=0;for(let i=0;i<v.length;i++)s+=v[i]*v[i];s=Math.sqrt(s);return s>0?v.map(x=>x/s):v};
const cos=(a,b)=>{let s=0;for(let i=0;i<12;i++)s+=a[i]*b[i];return s};

/* nama chord -> {key, vec}. key = akar + jenis (Am7 dan Am sama-sama "9:m"), vec = templat 12 nada */
const cache=new Map();
function parse(c){
  c=String(c||'');if(cache.has(c))return cache.get(c);
  const m=/^([A-G])([#b]?)([^\/]*)(?:\/([A-G])([#b]?))?$/.exec(c);let out=null;
  if(m){
    const pc=(NN[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,r=m[3];
    let iv,ty;
    if(/^(?:dim|\u00b0)/.test(r)){iv=[0,3,6];ty='d'}
    else if(/^(?:m(?!aj)|min)/.test(r)){iv=[0,3,7];ty='m'}
    else if(/^(?:aug|\+)/.test(r)){iv=[0,4,8];ty='a'}
    else if(/^sus2/.test(r)){iv=[0,2,7];ty='s2'}
    else if(/^sus/.test(r)){iv=[0,5,7];ty='s4'}
    else if(/^5$/.test(r)){iv=[0,7];ty='5'}
    else{iv=[0,4,7];ty='M'}
    const v=new Array(12).fill(0);iv.forEach(i=>{v[(pc+i)%12]=1});
    const bump=(i,w)=>{const k=(pc+i)%12;if(v[k]<w)v[k]=w};
    if(/maj7|M7/.test(r))bump(11,.6);else if(/7/.test(r))bump(10,.6);
    if(/6/.test(r))bump(9,.6);
    if(/9/.test(r)&&!/sus2/.test(r))bump(2,.5);
    if(m[4]){const b=(NN[m[4]]+(m[5]==='#'?1:m[5]==='b'?-1:0)+12)%12;if(v[b]<.7)v[b]=.7}
    out={key:pc+':'+ty,vec:unit(v)};
  }
  cache.set(c,out);return out;
}
/* semua triad mayor/minor: pembanding "adakah chord lain yang jauh lebih cocok" */
const TRI=[];for(let p=0;p<12;p++)['M','m'].forEach(t=>{const v=new Array(12).fill(0);[0,t==='M'?4:3,7].forEach(i=>{v[(p+i)%12]=1});TRI.push(unit(v))});

/* spektrum (dB dari AnalyserNode) -> chroma 12 nada ternormalisasi. Hanya puncak spektrum antara 100 Hz dan 1,6 kHz yang jatuh dekat nada tempered */
function chromaFrom(db,sr,fft){
  const hz=sr/fft,k0=Math.max(2,Math.ceil(100/hz)),k1=Math.min(db.length-2,Math.floor(1600/hz));
  let mx=0;const mag=new Float32Array(k1+2);
  for(let k=k0-1;k<=k1+1;k++){const m=Math.pow(10,db[k]/20);mag[k]=m;if(k>=k0&&k<=k1&&m>mx)mx=m}
  if(!(mx>0))return null;
  const ch=new Array(12).fill(0),th=mx*.1;
  for(let k=k0;k<=k1;k++){
    const m=mag[k];if(m<th||m<mag[k-1]||m<mag[k+1])continue;
    /* interpolasi parabola supaya frekuensi puncak lebih tepat dari lebar bin */
    const a=Math.log(mag[k-1]+1e-12),b=Math.log(m+1e-12),c=Math.log(mag[k+1]+1e-12),d=a-2*b+c,off=d?0.5*(a-c)/d:0;
    const f=(k+Math.max(-.5,Math.min(.5,off)))*hz,p=12*Math.log2(f/440)+69,r=Math.round(p);
    if(Math.abs(p-r)>.4)continue;
    ch[((r%12)+12)%12]+=m*(1-Math.abs(p-r));
  }
  const s=unit(ch);return s.some(x=>x>0)?s:null;
}

/* inti pengikut: frame demi frame -> target posisi gulir (angka baris) atau null.
   fr = {chroma, rms, now(ms), st:{run,P,sound:[ [nama chord yang BERBUNYI per baris] ]}}
   ACUAN UTAMA = chord yang terdeteksi TERAKHIR di lirik (anchor, nomor urut chord di seluruh lagu), bukan posisi gulir.
   Chord yang terdengar dicari hanya di dekat anchor (3 mundur, 8 maju), dipilih yang paling dekat dengan maju diutamakan. Jadi walau chord yang terdengar benar,
   kalau letaknya bukan urutan berikutnya (nama chord sama muncul di baris lain), tidak ada loncatan jauh. Posisi gulir cuma dipakai kalau belum ada anchor. */
function core(){
  const BACK=3,FWD=8,NEAR=8,PW=0,PCAP=2;
  let last='',run=0,cd=0,hv=null,mlast='',mrun=0,mmiss=0,anchor=-1,hist=[],gl='',grun=0,gmiss=0,rcd=0,reloc=null,cs=null,ent=[],runs=[],uq=[],nopick=0;
  const miss=()=>{if(++mmiss>2){mlast='';mrun=0}};
  const gmissF=()=>{if(++gmiss>2){gl='';grun=0}};
  /* peta seluruh chord lagu: ent[f] = chord ke-f (urut dari atas), runs = deret chord berbeda berurutan (untuk pencocokan urutan), uq = chord unik */
  function prep(snd){
    if(cs===snd)return;
    cs=snd;ent=[];uq=[];runs=[];anchor=-1;hist=[];gl='';grun=0;const seen={};
    snd.forEach((L,i)=>L.forEach((c,k)=>{
      const q=parse(c),cn=L.length,e={f:ent.length,i,k,cn,key:q?q.key:null,q,pos:i+k/cn,end:i+(k+1)/cn};
      ent.push(e);if(!q)return;
      if(!seen[q.key]){seen[q.key]=1;uq.push(q)}
      const r=runs[runs.length-1];
      if(r&&r.key===q.key&&r.es[r.es.length-1].f===e.f-1)r.es.push(e);else runs.push({key:q.key,es:[e]});
    }));
  }
  /* anchor masih dipakai selama letaknya tidak jauh dari posisi gulir (kalau gulir dipindah manual atau lompat penanda, anchor dilepas) */
  const anchorOk=st=>anchor>=0&&anchor<ent.length&&Math.abs(ent[anchor].i+.5-st.P)<=3.5;
  /* kandidat chord untuk satu nama: dekat anchor kalau ada, kalau tidak sekitar posisi gulir */
  function near(st,pred){
    const out=[];
    if(anchorOk(st)){for(let f=Math.max(0,anchor-BACK);f<=Math.min(ent.length-1,anchor+FWD);f++)if(ent[f].key&&pred(ent[f]))out.push(ent[f])}
    else{const lo=Math.floor(st.P-1.3),hi=Math.ceil(st.P+2.5);ent.forEach(e=>{if(e.key&&e.i>=lo&&e.i<=hi&&pred(e))out.push(e)})}
    return out;
  }
  /* pilih satu kandidat: dengan anchor = paling dekat dari anchor (maju diutamakan), tanpa anchor = paling dekat dari posisi gulir. need = jumlah frame bukti yang diperlukan */
  function choose(st,cand,mr){
    if(!cand.length)return null;
    const P=st.P,dist=c=>P<c.pos?c.pos-P:P>=c.end?P-c.end:0;
    let pick=null,need=2;
    if(anchorOk(st)){
      /* biaya = jarak urutan dari anchor (maju lebih murah) + sedikit jarak ke posisi gulir. Suku kedua hanya memutus seri antar chord senama yang SAMA-SAMA di dekat anchor
         (mis. chord yang masih ditahan vs chord senama 4 posisi di depannya, kalau chord di antaranya tidak terdengar); jangkauannya tetap dibatasi jendela anchor */
      cand.forEach(c=>{c.dl=c.f-anchor;c.sc=(c.dl>=0?c.dl:-c.dl*2+1)+PW*2*Math.min(dist(c),PCAP)});
      cand.forEach(c=>{if(!pick||c.sc<pick.sc)pick=c});
      const dl=pick.dl;need=dl===0||dl===1?2:(dl>=2&&dl<=3?3:4);
    }else cand.forEach(c=>{if(!pick||dist(c)<dist(pick))pick=c});
    return mr>=need?pick:null;
  }
  /* PINDAH BAGIAN (lagu kembali ke reff, dll): dicatat URUTAN 4 chord berbeda yang terdengar stabil, dicocokkan dengan SELURUH lagu. Lompat hanya kalau urutan itu TIDAK ada
     di dekat anchor (8 chord) tapi ada di tempat lain; yang dipilih yang paling dekat dari anchor. Lagu dengan progresi berulang tidak pernah memicu lompat jauh. */
  function tryReloc(st,now){
    const M=4;if(grun<3||hist.length<M||now<rcd||runs.length<M)return;
    const H=hist.slice(-M),useA=anchorOk(st),P=st.P;let best=null,close=false;
    for(let j=0;j+M<=runs.length;j++){
      let ok=true;for(let t=0;t<M;t++)if(runs[j+t].key!==H[t]){ok=false;break}
      if(!ok)continue;
      runs[j+M-1].es.forEach(e=>{
        const d=useA?Math.abs(e.f-anchor):Math.abs(e.pos-P);
        if(useA?d<=NEAR:d<=2.5)close=true;else if(!best||d<best.d)best={d,e};
      });
    }
    if(close||!best)return;
    reloc=best.e.pos+.15/best.e.cn;rcd=now+4000;hist=[H[M-1]];anchor=-1;mlast='';mrun=0;
  }
  return{
    feed(fr){
      const st=fr.st;hv=null;reloc=null;
      if(!st||!st.run||!st.sound||!st.sound.length){last='';run=0;mlast='';mrun=0;mmiss=0;anchor=-1;hist=[];gl='';grun=0;gmiss=0;return null}
      if(!fr.chroma||!(fr.rms>.005)){last='';run=0;miss();gmissF();return null}
      prep(st.sound);
      if(anchor>=0&&!anchorOk(st))anchor=-1;
      /* chord pembanding: yang ada di dekat anchor (atau posisi gulir) */
      const seen={},list=[];
      near(st,()=>true).forEach(e=>{if(!seen[e.key]){seen[e.key]=1;list.push(e.q)}});
      let b=null;list.forEach(q=>{const s=cos(fr.chroma,q.vec);if(!b||s>b.s)b={q,s}});
      let all=0;TRI.forEach(v=>{const s=cos(fr.chroma,v);if(s>all)all=s});
      let gb=null;uq.forEach(q=>{const s=cos(fr.chroma,q.vec);if(!gb||s>gb.s)gb={q,s}});
      if(gb&&gb.s>=.66&&gb.s>=all*.9){
        if(gb.q.key===gl)grun++;else{gl=gb.q.key;grun=1}gmiss=0;
        if(grun===3&&hist[hist.length-1]!==gl){hist.push(gl);if(hist.length>6)hist.shift()}
      }else gmissF();
      tryReloc(st,fr.now);
      /* jalur penanda (tampilan) lebih longgar dari jalur geser gulir: 2 frame cocok, ambang lebih rendah, 2 frame meleset berturut-turut tidak mengulang hitungan */
      const mok=b&&b.s>=.62&&b.s>=all*.88;
      if(mok){if(b.q.key===mlast)mrun++;else{mlast=b.q.key;mrun=1}mmiss=0}else miss();
      let pick=null;
      if(mrun>=2&&mlast){pick=choose(st,near(st,e=>e.key===mlast),mrun);if(pick){anchor=pick.f;hv={i:pick.i,k:pick.k}}}
      /* anchor tersangkut (±1,8 dtk tidak ada chord yang cocok di dekatnya): lepas, kembali memakai posisi gulir supaya bisa pulih */
      if(pick)nopick=0;else if(++nopick>=15){nopick=0;anchor=-1}
      /* jalur geser gulir: ketat (ambang tinggi, 3 frame), dan targetnya CHORD YANG SAMA dengan yang ditandai, jadi tidak pernah ke chord lain yang kebetulan senama */
      if(!b||b.s<.72||b.s<all*.93){last='';run=0;return null}
      if(b.q.key===last)run++;else{last=b.q.key;run=1}
      if(run<3||fr.now<cd||!pick)return null;
      const P=st.P,d=P<pick.pos?pick.pos-P:P>=pick.end?P-pick.end:0;
      if(d<=.12)return null;
      cd=fr.now+1500;
      return pick.pos+.15/pick.cn;
    },
    heard(){return hv},
    relocated(){return reloc},
    reset(){last='';run=0;cd=0;hv=null;mlast='';mrun=0;mmiss=0;anchor=-1;hist=[];gl='';grun=0;gmiss=0;rcd=0;reloc=null;cs=null;nopick=0}
  };
}

root.DENGAR={parse,chromaFrom,core,enable(){},isOn:()=>false,onstatus:null};
if(typeof module!=='undefined')module.exports=root.DENGAR;
if(typeof window==='undefined'||typeof document==='undefined')return;

/* ---------- sambungan ke mic Studio rekam dan layar lirik ---------- */
let en=false,mic=null,an=null,db=null,td=null,timer=0,C=core(),status='off';
function setSt(s){if(s!==status){status=s;if(root.DENGAR.onstatus)try{root.DENGAR.onstatus(s)}catch(e){}}}
function sync(){
  if(en&&mic&&!an){
    try{
      an=mic.ctx.createAnalyser();an.fftSize=8192;an.smoothingTimeConstant=0;an.minDecibels=-110;an.maxDecibels=-10;
      mic.src.connect(an);db=new Float32Array(an.frequencyBinCount);td=new Float32Array(an.fftSize);C.reset();
    }catch(e){an=null}
  }
  if((!en||!mic)&&an){try{mic.src&&mic.src.disconnect(an)}catch(e){}try{an.disconnect()}catch(e){}an=null}
  if(an&&!timer)timer=setInterval(tick,120);
  if(!an&&timer){clearInterval(timer);timer=0}
  setSt(!en?'off':an?'listen':'wait');
}
function tick(){
  const L=window.LYFOLLOW;if(!an||!L)return;
  const st=L.state();if(!st.run){C.reset();return}
  an.getFloatFrequencyData(db);an.getFloatTimeDomainData(td);
  let s=0;for(let i=0;i<td.length;i++)s+=td[i]*td[i];
  const t=C.feed({chroma:chromaFrom(db,mic.ctx.sampleRate,an.fftSize),rms:Math.sqrt(s/td.length),now:performance.now(),st});
  const rl=C.relocated();
  if(rl!=null&&L.jump)L.jump(rl);else if(t!=null)L.nudge(t);
  const h=C.heard();if(h&&L.heard)L.heard(h.i,h.k);
}
window.addEventListener('rk-mic',e=>{const d=e.detail||{};mic=d.on&&d.ctx&&d.src?{ctx:d.ctx,src:d.src}:null;sync()});
root.DENGAR.enable=v=>{en=!!v;C.reset();sync()};
root.DENGAR.isOn=()=>en;
})(typeof window!=='undefined'?window:globalThis);

/* js/dengar-chord.js Teman Jamming · Tahap 5: gulir lirik ikut mendengar chord.
   Mic (Studio rekam lewat event 'rk-mic'; atau mic sendiri saat gulir jalan tanpa rekam, lewat event 'ly-run') -> spektrum -> chroma 12 nada -> dicocokkan HANYA dengan chord di sekitar posisi gulir sekarang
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
   BERURUTAN: tanda ada di satu chord (anchor = nomor urut chord di seluruh lagu) dan hanya boleh maju ke chord BERIKUTNYA. Tidak pernah mundur.
   Satu-satunya pengecualian: satu chord terlewat, dan butuh bukti lebih kuat (±0,8 dtk). Tidak ada lompat otomatis ke bagian lain: pakai penanda ulang di lirik atau ketuk barisnya.
   Posisi gulir hanya dipakai untuk menentukan titik awal, dan setelah gulir dipindah (ketuk baris, penanda ulang). */
function core(tickMs){
  const T=tickMs||120,JUMP=1.5,LOST=Math.round(6000/T); /* JUMP: gulir berpindah sejauh ini dalam satu frame = dipindah dari luar. LOST: ±6 dtk tidak ada yang cocok = cari titik awal lagi */
  let cs=null,ent=[],anchor=-1,lastP=null,lastJ=null,tight=false,pend=-1,prun=0,nopick=0,hv=null,cd=0,dbg={why:'-'};
  const forget=()=>{anchor=-1;pend=-1;prun=0;nopick=0};
  /* setelah gulir dipindah, bunyi di mic masih sisa chord terakhir di posisi LAMA: cari titik awal hanya di baris tujuan (bukan baris-baris di bawahnya), sampai ada yang cocok */
  /* peta seluruh chord lagu: ent[f] = chord ke-f (urut dari atas) */
  function prep(snd){
    if(cs===snd)return;
    cs=snd;ent=[];forget();
    snd.forEach((L,i)=>L.forEach((c,k)=>{
      const q=parse(c),cn=L.length;if(!q)return;
      const e={f:ent.length,i,k,cn,key:q.key,q,pos:i+k/cn,end:i+(k+1)/cn};
      ent.push(e);
    }));
  }
  /* chord berikutnya yang BUNYINYA beda dari chord ke-f */
  const after=f=>{for(let j=f+1;j<ent.length;j++)if(ent[j].key!==ent[f].key)return j;return -1};
  /* bukti berturut-turut untuk satu calon tujuan */
  function vote(f,need){if(f===pend)prun++;else{pend=f;prun=1}return prun>=need}
  return{
    feed(fr){
      const st=fr.st;hv=null;
      if(!st||!st.run||!st.sound||!st.sound.length){forget();lastP=null;return null}
      prep(st.sound);
      if(lastP!=null&&Math.abs(st.P-lastP)>JUMP)forget();
      if(st.jc!==undefined&&lastJ!==null&&st.jc!==lastJ){forget();tight=true} /* gulir dipindah (penanda ulang/ketuk baris), walau jaraknya dekat: cari titik awal lagi */
      lastJ=st.jc===undefined?null:st.jc;
      lastP=st.P;
      if(!fr.chroma||!(fr.rms>.005)){pend=-1;prun=0;dbg={why:'sepi (rms<.005)',rms:fr.rms};return null}
      if(!ent.length)return null;
      /* chord senama berturut-turut tidak bisa dibedakan dari bunyi: yang ini ikut gulir */
      while(anchor>=0&&anchor+1<ent.length&&ent[anchor+1].key===ent[anchor].key&&st.P>=ent[anchor+1].pos)anchor++;
      let all=0;TRI.forEach(v=>{const s=cos(fr.chroma,v);if(s>all)all=s});
      const sc=q=>cos(fr.chroma,q.vec),ok=s=>s>=.62&&s>=all*.88;
      let s=0; /* skor chord yang ditandai pada frame ini */
      if(anchor<0){
        /* titik awal: chord yang cocok, paling dekat dengan posisi gulir */
        const P=st.P,dist=e=>P<e.pos?e.pos-P:P>=e.end?P-e.end:0;
        let b=null;
        ent.forEach(e=>{if(tight?e.i!==Math.floor(P):(e.i<Math.floor(P-1)||e.i>P+2))return;const v=sc(e.q);if(!ok(v))return;
          if(!b||v>b.v+.03||(v>b.v-.03&&dist(e)<dist(b.e)))b={e,v}});
        if(!b){pend=-1;prun=0;dbg={why:'cari: tak ada chord cocok',rms:fr.rms,all};return null}
        if(!vote(b.e.f,3)){dbg={why:'cari: bukti '+prun+'/3',rms:fr.rms,s:b.v};return null}
        anchor=b.e.f;pend=-1;prun=0;s=b.v;tight=false;
      }else{
        const cur=ent[anchor],n1=after(anchor),n2=n1<0?-1:after(n1);
        const s0=sc(cur.q),s1=n1<0?0:sc(ent[n1].q),s2=n2<0||ent[n2].key===cur.key?0:sc(ent[n2].q);
        s=s0;
        if(ok(s1)&&s1>s0+.04&&s1>=s2-.05){if(vote(n1,3)){anchor=n1;s=s1;pend=-1;prun=0}}
        else if(s2>=.72&&s2>=all*.93&&s2>Math.max(s0,s1)+.1){if(vote(n2,Math.round(840/T))){anchor=n2;s=s2;pend=-1;prun=0}}
        else{pend=-1;prun=0}
      }
      dbg={why:ok(s)?'ok':'skor chord kini kurang',rms:fr.rms,s,all,a:anchor>=0?ent[anchor].q.key:null};
      if(!ok(s)){if(++nopick>=LOST)forget();return null}
      nopick=0;
      const e=ent[anchor];hv={i:e.i,k:e.k};
      /* geser gulir ke chord yang sama dengan yang ditandai */
      if(s<.72||s<all*.93||fr.now<cd)return null;
      const P=st.P,d=P<e.pos?e.pos-P:P>=e.end?P-e.end:0;
      if(d<=.12)return null;
      cd=fr.now+1500;
      return e.pos+.15/e.cn;
    },
    heard(){return hv},
    dbg(){return dbg},
    reset(){forget();tight=false;lastP=null;lastJ=null;hv=null;cd=0;cs=null}
  };
}

root.DENGAR={parse,chromaFrom,core,enable(){},isOn:()=>false,onstatus:null};
if(typeof module!=='undefined')module.exports=root.DENGAR;
if(typeof window==='undefined'||typeof document==='undefined')return;

/* ---------- sambungan ke mic dan layar lirik ---------- */
/* Sumber mic: (1) mic Studio rekam lewat event 'rk-mic' (dipakai saat merekam, TIDAK diubah); (2) mic sendiri, dibuka hanya saat gulir jalan tanpa rekam
   (event 'ly-run' dari layar-lirik.js). Begitu Studio rekam menyalakan mic-nya, mic sendiri dilepas dan analyser pindah ke mic rekam. */
const TICK=60; /* ms antar pengecekan: makin kecil makin cepat hijau (bukti 3 frame berturut-turut = ±0,18 dtk) */
let en=false,rk=null,own=null,mic=null,an=null,anSrc=null,db=null,td=null,timer=0,C=core(TICK),status='off',runF=false,opening=false,denied=false,ownT=0;
function setSt(s){if(s!==status){status=s;if(root.DENGAR.onstatus)try{root.DENGAR.onstatus(s)}catch(e){}}}
function sync(){
  mic=rk||own;
  if(an&&(!en||!mic||anSrc!==mic.src)){try{anSrc&&anSrc.disconnect(an)}catch(e){}try{an.disconnect()}catch(e){}an=null;anSrc=null}
  if(en&&mic&&!an){
    try{
      an=mic.ctx.createAnalyser();an.fftSize=8192;an.smoothingTimeConstant=0;an.minDecibels=-110;an.maxDecibels=-10;
      mic.src.connect(an);anSrc=mic.src;db=new Float32Array(an.frequencyBinCount);td=new Float32Array(an.fftSize);C.reset();
    }catch(e){an=null;anSrc=null}
  }
  if(an&&!timer)timer=setInterval(tick,TICK);
  if(!an&&timer){clearInterval(timer);timer=0}
  setSt(!en?'off':an?'listen':'wait');
}
function closeOwn(){
  clearTimeout(ownT);const o=own;if(!o)return;
  own=null;sync();
  try{o.stream.getTracks().forEach(t=>t.stop())}catch(e){}
  try{o.ctx.close()}catch(e){}
}
async function openOwn(){
  clearTimeout(ownT);
  if(own||opening||rk||!en||denied||!runF)return;
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))return;
  opening=true;
  try{
    const AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
    let stream;
    /* tanpa echoCancellation/noiseSuppression/AGC: pemrosesan itu merusak bunyi gitar untuk deteksi chord */
    try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
    catch(e){try{ctx.close()}catch(_){}throw e}
    if(ctx.state==='suspended')try{await ctx.resume()}catch(e){}
    /* selama menunggu izin, keadaan bisa berubah (gulir dijeda, rekam mulai, fitur dimatikan): lepas lagi */
    if(!en||rk||!runF){try{stream.getTracks().forEach(t=>t.stop())}catch(e){}try{ctx.close()}catch(e){}return}
    own={ctx,stream,src:ctx.createMediaStreamSource(stream)};sync();
  }catch(e){
    denied=true;if(typeof window.toast==='function')window.toast('Mikrofon tidak bisa dipakai untuk mendengar chord')
  }finally{opening=false}
}
/* HUD diagnosa: buka halaman dengan ?dbg=1 (tidak tampil kalau tanpa itu).
   Angka TIDAK hilang saat berhenti main: tiap "serangan bunyi" (mulai bunyi sampai senyap 1,2 dtk) dicatat satu baris riwayat:
   berapa detik sampai hijau, rms puncak, skor tertinggi, dan alasan yang paling sering. Cukup foto/ss riwayat itu setelah main. */
const HUD=/[?&]dbg=1/.test(location.search);let hudEl=null;
const hs={on:false,t0:0,tl:0,pk:0,ms:0,g:-1,why:{},log:[],gp:0};
function hudEnd(){
  const w=Object.keys(hs.why).sort((a,b)=>hs.why[b]-hs.why[a]).slice(0,2).map(k=>k+' x'+hs.why[k]).join(', ');
  hs.log.unshift((hs.g>=0?'HIJAU '+hs.g.toFixed(1)+' dtk':'TIDAK hijau')+' | rms puncak '+hs.pk.toFixed(3)+' | skor maks '+hs.ms.toFixed(2)+' (perlu .62) | '+w);
  if(hs.log.length>6)hs.log.pop();
  hs.on=false;
}
function hud(d,h,now){
  if(!hudEl){hudEl=document.createElement('div');hudEl.style.cssText='position:fixed;left:4px;right:4px;bottom:4px;z-index:99999;background:rgba(0,0,0,.85);color:#9f9;font:11px/1.35 monospace;padding:4px 7px;border-radius:6px;pointer-events:none;white-space:pre-wrap';document.body.appendChild(hudEl)}
  const f=x=>typeof x==='number'?x.toFixed(2):'-',rms=typeof d.rms==='number'?d.rms:0,loud=rms>.005;
  if(rms>hs.gp)hs.gp=rms;
  if(loud){
    if(!hs.on){hs.on=true;hs.t0=now;hs.pk=0;hs.ms=0;hs.g=-1;hs.why={}}
    hs.tl=now;if(rms>hs.pk)hs.pk=rms;
    if(typeof d.s==='number'&&d.s>hs.ms)hs.ms=d.s;
    const k=(d.why||'-').replace(/\d\/\d/,'n/3');hs.why[k]=(hs.why[k]||0)+1;
    if(h&&hs.g<0)hs.g=(now-hs.t0)/1000;
  }else if(hs.on&&now-hs.tl>1200)hudEnd();
  let t='sekarang: rms '+rms.toFixed(4)+' | '+(d.why||'-')+' | skor '+f(d.s)+' / terbaik '+f(d.all)+(d.a?' | jangkar '+d.a:'')+(h?' | HIJAU':'')+'\n';
  t+='rms puncak sesi: '+hs.gp.toFixed(4)+(hs.on?' | sedang bunyi '+((now-hs.t0)/1000).toFixed(1)+' dtk, '+(hs.g>=0?'sudah hijau di '+hs.g.toFixed(1)+' dtk':'belum hijau'):'')+'\n';
  t+=hs.log.length?'RIWAYAT (terbaru di atas):\n'+hs.log.join('\n'):'RIWAYAT: (belum ada, petik chord dulu)';
  hudEl.textContent=t;
}
function tick(){
  const L=window.LYFOLLOW;if(!an||!L)return;
  const st=L.state();if(!st.run){C.reset();return}
  an.getFloatFrequencyData(db);an.getFloatTimeDomainData(td);
  let s=0;for(let i=0;i<td.length;i++)s+=td[i]*td[i];
  const t=C.feed({chroma:chromaFrom(db,mic.ctx.sampleRate,an.fftSize),rms:Math.sqrt(s/td.length),now:performance.now(),st});
  if(t!=null)L.nudge(t);
  const h=C.heard();if(h&&L.heard)L.heard(h.i,h.k);
  if(HUD)hud(C.dbg(),!!h,performance.now());
}
window.addEventListener('rk-mic',e=>{
  const d=e.detail||{};
  rk=d.on&&d.ctx&&d.src?{ctx:d.ctx,src:d.src}:null;
  closeOwn(); /* melepas mic sendiri kalau ada (selalu aman dipanggil) */
  sync();     /* WAJIB tanpa syarat: kalau own kosong, closeOwn() tidak memanggil sync(), jadi analyser mic rekam tidak pernah dibuat */
  if(!rk)openOwn();
});
window.addEventListener('ly-run',e=>{
  runF=!!(e.detail&&e.detail.run);
  if(runF)openOwn();
  else{clearTimeout(ownT);ownT=setTimeout(closeOwn,2000)} /* jeda sebentar: pause/lanjut cepat tidak membuka-tutup mic berulang */
});
root.DENGAR.enable=v=>{en=!!v;C.reset();if(!en)closeOwn();else openOwn();sync()};
root.DENGAR.isOn=()=>en;
})(typeof window!=='undefined'?window:globalThis);

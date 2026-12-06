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
   BERURUTAN: tanda ada di satu chord (anchor = nomor urut chord di seluruh lagu) dan hanya boleh maju ke chord BERIKUTNYA. Tidak pernah mundur.
   Satu-satunya pengecualian: satu chord terlewat, dan butuh bukti lebih kuat (±0,8 dtk). Tidak ada lompat otomatis ke bagian lain: pakai penanda ulang di lirik atau ketuk barisnya.
   Posisi gulir hanya dipakai untuk menentukan titik awal, dan setelah gulir dipindah (ketuk baris, penanda ulang). */
function core(){
  const JUMP=1.5,LOST=50; /* JUMP: gulir berpindah sejauh ini dalam satu frame = dipindah dari luar. LOST: ±6 dtk tidak ada yang cocok = cari titik awal lagi */
  let cs=null,ent=[],anchor=-1,lastP=null,pend=-1,prun=0,nopick=0,hv=null,cd=0;
  const forget=()=>{anchor=-1;pend=-1;prun=0;nopick=0};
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
      lastP=st.P;
      if(!fr.chroma||!(fr.rms>.005)){pend=-1;prun=0;return null}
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
        ent.forEach(e=>{if(e.i<Math.floor(P-1)||e.i>P+2)return;const v=sc(e.q);if(!ok(v))return;
          if(!b||v>b.v+.03||(v>b.v-.03&&dist(e)<dist(b.e)))b={e,v}});
        if(!b){pend=-1;prun=0;return null}
        if(!vote(b.e.f,3))return null;
        anchor=b.e.f;pend=-1;prun=0;s=b.v;
      }else{
        const cur=ent[anchor],n1=after(anchor),n2=n1<0?-1:after(n1);
        const s0=sc(cur.q),s1=n1<0?0:sc(ent[n1].q),s2=n2<0||ent[n2].key===cur.key?0:sc(ent[n2].q);
        s=s0;
        if(ok(s1)&&s1>s0+.04&&s1>=s2-.05){if(vote(n1,3)){anchor=n1;s=s1;pend=-1;prun=0}}
        else if(s2>=.72&&s2>=all*.93&&s2>Math.max(s0,s1)+.1){if(vote(n2,7)){anchor=n2;s=s2;pend=-1;prun=0}}
        else{pend=-1;prun=0}
      }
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
    reset(){forget();lastP=null;hv=null;cd=0;cs=null}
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
  if(t!=null)L.nudge(t);
  const h=C.heard();if(h&&L.heard)L.heard(h.i,h.k);
}
window.addEventListener('rk-mic',e=>{const d=e.detail||{};mic=d.on&&d.ctx&&d.src?{ctx:d.ctx,src:d.src}:null;sync()});
root.DENGAR.enable=v=>{en=!!v;C.reset();sync()};
root.DENGAR.isOn=()=>en;
})(typeof window!=='undefined'?window:globalThis);

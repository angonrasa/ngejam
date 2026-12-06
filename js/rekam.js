/* js/rekam.js Teman Jamming · Studio Rekam: kartu suara digital. Mic → pembersih noise (spektral) → gerbang hening → penguat otomatis → kompresor → EQ → haluskan nada tinggi → reverb → limiter, bisa direkam bareng backing jamming. Skrip biasa (bukan module): dimuat setelah program.js, semua berbagi lingkup global, jadi seluruh kode dibungkus IIFE (awalan rk). */
(function(){
const RK='tj-rek',MAXMIN=10;
const PRE={mentah:{comp:false,rev:0,vol:100},hangat:{comp:true,rev:30,vol:100},konser:{comp:true,rev:60,vol:110}};
/* sy = sinkron mic (ms) yang menunda backing di hasil rekaman; null = otomatis dari latensi perangkat */
const S={p:'konser',rev:PRE.konser.rev,vol:PRE.konser.vol,hi:40,nz:40,cl:60,eq:[0,0,0],agc:true,ns:false,mon:false,bk:false,sy:null};
/* RKV: versi default. Pengaturan tersimpan dari versi lama (default Hangat) tidak boleh menimpa default baru Konser; setelan lain (EQ, noise, sinkron) tetap dipakai */
const RKV=3; /* v2: default preset Konser; v3: peredam noise bawaan HP default mati */
try{const o=JSON.parse(localStorage.getItem(RK)||'null');if(o&&typeof o==='object'){
  const baru=o.v>=2; /* simpanan lama: preset, reverb, volume kembali ke default Konser */
  if(baru&&PRE[o.p])S.p=o.p;
  ['rev','vol','hi','nz','cl'].forEach(k=>{if((baru||k==='hi'||k==='nz')&&isFinite(o[k]))S[k]=+o[k]});
  if(Array.isArray(o.eq)&&o.eq.length===3)S.eq=o.eq.map(x=>Math.max(-12,Math.min(12,+x||0)));
  ['agc','bk'].forEach(k=>{if(typeof o[k]==='boolean')S[k]=o[k]});
  if(o.v>=3&&typeof o.ns==='boolean')S.ns=o.ns; /* simpanan sebelum v3 berisi default lama (nyala), jadi tidak dipakai */
  if(o.sy==null)S.sy=null;else if(isFinite(o.sy))S.sy=Math.max(0,Math.min(150,Math.round(+o.sy)));
}}catch(e){}
const save=()=>{try{localStorage.setItem(RK,JSON.stringify(Object.assign({v:RKV},S)))}catch(e){}};

/* ---------- worklet: noise gate + perekam PCM stereo ---------- */
const GATE=`
class G extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [{name:'thr',defaultValue:-60,minValue:-120,maxValue:0,automationRate:'k-rate'}]}
 constructor(){super();this.env=0;this.g=1;this.holdN=0;this.isOpen=true;this.last=null;
  this.dec=Math.exp(-1/(0.04*sampleRate));this.ga=1-Math.exp(-1/(0.002*sampleRate));this.gr=1-Math.exp(-1/(0.25*sampleRate));this.hold=Math.floor(0.35*sampleRate)}
 process(ins,outs,p){const i=ins[0]&&ins[0][0],o=outs[0]&&outs[0][0];if(!o)return true;if(!i){o.fill(0);return true}
  const thr=Math.pow(10,p.thr[0]/20),lo=thr*0.5,fl=0.01;
  for(let n=0;n<i.length;n++){const a=Math.abs(i[n]);this.env=a>this.env?a:this.env*this.dec;
   if(this.env>thr){this.isOpen=true;this.holdN=this.hold}else if(this.holdN>0){this.holdN--}else if(this.env<lo){this.isOpen=false}
   const t=this.isOpen?1:fl;this.g+=(t-this.g)*(t>this.g?this.ga:this.gr);o[n]=i[n]*this.g}
  if(this.isOpen!==this.last){this.last=this.isOpen;this.port.postMessage(this.isOpen)}return true}}
registerProcessor('tjgate',G);`;
/* perekam: true = mulai; 'flush' = kirim sisa buffer lalu berhenti dan kabari 'done' */
const REC=`
class R extends AudioWorkletProcessor{
 constructor(){super();this.on=false;this.buf=new Int16Array(4096);this.n=0;
  this.port.onmessage=e=>{
   if(e.data==='flush'){
    if(this.n>0){const c=this.buf.slice(0,this.n);this.port.postMessage(c.buffer,[c.buffer])}
    this.n=0;this.on=false;this.port.postMessage('done');return}
   this.on=!!e.data;this.n=0}}
 process(ins){const a=ins[0]&&ins[0][0];if(!this.on||!a)return true;const b=ins[0][1]||a;
  for(let k=0;k<a.length;k++){const l=Math.max(-1,Math.min(1,a[k])),r=Math.max(-1,Math.min(1,b[k]));
   this.buf[this.n++]=l<0?l*32768:l*32767;this.buf[this.n++]=r<0?r*32768:r*32767;
   if(this.n===this.buf.length){const c=this.buf.slice();this.n=0;this.port.postMessage(c.buffer,[c.buffer])}}
  return true}}
registerProcessor('tjrec',R);`;
/* ---------- worklet: pembersih noise spektral ----------
   Beda dengan gerbang: noise dikurangi PER FREKUENSI, juga selagi gitar/vokal berbunyi. Profil noise diukur dari ruangan (tombol "Ukur noise").
   Belum ada profil atau kekuatan 0 = suara lewat apa adanya. Latensi tetap NRN sampel. */
const NRN=1024;
const NR=`
const N=1024,H=256,B=N/2+1;
class D extends AudioWorkletProcessor{
 static get parameterDescriptors(){return [{name:'amt',defaultValue:60,minValue:0,maxValue:100,automationRate:'k-rate'}]}
 constructor(){super();
  this.inb=new Float32Array(N);this.ola=new Float32Array(N);this.n=0;
  this.re=new Float64Array(N);this.im=new Float64Array(N);
  this.w=new Float64Array(N);for(let i=0;i<N;i++)this.w[i]=Math.sqrt(.5-.5*Math.cos(2*Math.PI*i/N));
  this.cs=new Float64Array(N/2);this.sn=new Float64Array(N/2);for(let i=0;i<N/2;i++){this.cs[i]=Math.cos(2*Math.PI*i/N);this.sn[i]=Math.sin(2*Math.PI*i/N)}
  this.rv=new Uint16Array(N);for(let i=0;i<N;i++){let r=0;for(let b=0;b<10;b++)r|=((i>>b)&1)<<(9-b);this.rv[i]=r}
  this.noise=null;this.prev=new Float64Array(B);this.G=new Float64Array(B);this.learn=null;this.left=0;
  this.port.onmessage=e=>{const d=e.data||{};
   if(d.learn){this.left=Math.round(d.learn*sampleRate/H);this.learn=[]}
   if('prof' in d){this.noise=d.prof&&d.prof.length===B?Float64Array.from(d.prof):null;this.prev.fill(0)}}}
 fft(inv){const re=this.re,im=this.im;
  for(let i=0;i<N;i++){const j=this.rv[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=N;len<<=1){const h=len>>1,st=N/len;
   for(let i=0;i<N;i+=len)for(let k=0;k<h;k++){const c=this.cs[k*st],s=inv?this.sn[k*st]:-this.sn[k*st],a=i+k,b=a+h;
    const tr=re[b]*c-im[b]*s,ti=re[b]*s+im[b]*c;re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti}}}
 finish(){const L=this.learn,m=L.length,prof=new Array(B),col=new Float64Array(m);
  for(let k=0;k<B;k++){for(let f=0;f<m;f++)col[f]=L[f][k];col.sort();prof[k]=col[m>>1]/0.69} /* median: bunyi sesaat (batuk, motor lewat) tidak ikut jadi profil */
  this.learn=null;this.noise=Float64Array.from(prof);this.prev.fill(0);this.port.postMessage({prof})}
 frame(amt){const re=this.re,im=this.im,w=this.w;
  for(let i=0;i<N;i++){re[i]=this.inb[i]*w[i];im[i]=0}
  this.fft(false);
  if(this.learn){const p=new Float64Array(B);for(let k=0;k<B;k++)p[k]=re[k]*re[k]+im[k]*im[k];this.learn.push(p);if(--this.left<=0)this.finish()}
  if(this.noise&&amt>0){
   const gmin=Math.pow(10,-(6+amt*0.2)/20),G=this.G;
   for(let k=0;k<B;k++){const P=re[k]*re[k]+im[k]*im[k],nz=this.noise[k]*1.5+1e-12;
    const xi=0.96*this.prev[k]/nz+0.04*Math.max(P/nz-1,0);G[k]=Math.max(gmin,xi/(1+xi));this.prev[k]=G[k]*G[k]*P}
   let a=G[0];for(let k=0;k<B;k++){const b=G[k],c=k+1<B?G[k+1]:b,g=0.25*a+0.5*b+0.25*c;a=b; /* ratakan antar frekuensi supaya tidak berkicau */
    re[k]*=g;im[k]*=g;if(k>0&&k<N/2){re[N-k]*=g;im[N-k]*=g}}}
  this.fft(true);
  this.ola.copyWithin(0,H);this.ola.fill(0,N-H);
  for(let i=0;i<N;i++)this.ola[i]+=re[i]*w[i]/(2*N);
  this.inb.copyWithin(0,H)}
 process(ins,outs,p){const i=ins[0]&&ins[0][0],o=outs[0]&&outs[0][0];if(!o)return true;
  for(let n=0;n<o.length;n++){this.inb[N-H+this.n]=i?i[n]:0;o[n]=this.ola[this.n];if(++this.n===H){this.n=0;this.frame(p.amt[0])}}
  return true}}
registerProcessor('tjnr',D);`;
/* profil noise disimpan supaya tidak perlu ukur ulang tiap kali (mic mati otomatis setelah merekam) */
const KNR='tj-rek-noise';
function loadProf(sr){try{const o=JSON.parse(localStorage.getItem(KNR)||'null');return o&&o.sr===sr&&Array.isArray(o.p)&&o.p.length===NRN/2+1?o.p:null}catch(e){return null}}
function saveProf(sr,p){try{localStorage.setItem(KNR,JSON.stringify({sr,p:p.map(x=>+x.toPrecision(4))}))}catch(e){}}
function dropProf(){try{localStorage.removeItem(KNR)}catch(e){}}
async function addMod(code){
  const u=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));
  try{await ctx.audioWorklet.addModule(u)}finally{URL.revokeObjectURL(u)}
}

/* ---------- state ---------- */
let on=false,starting=false,stream=null,N=null,gateOpen=true,raf=0,wake=null,calibUntil=0,calibMax=-90,calPh=0,calT=0,hasProf=false;
/* rekaman disimpan sebagai potongan Blob ±4 detik (browser boleh menaruhnya di luar heap JS), bukan satu array besar */
let rec=false,finalizing=false,finT=0,stopMsg='',segs=[],pend=[],pendLen=0,recLen=0,recRate=44100,outUrl=null,outBlob=null,busy=false;
let armed=false,armT=0,counting=false,cntT=0,idleT=0;
const IDLE=120000; /* mic yang dinyalakan manual (cek level) mati sendiri kalau tidak dipakai merekam */
let autoDb=12,peakOut=-90,agcLast=0,agcShown=null,hotUntil=0,hotMsg='',bkTap=null;
const AGC_T=-6,AGC_START=12,AGC_MAX=30,SEG=48000*2*4;
const bIn=new Float32Array(1024),bOut=new Float32Array(1024),bNr=new Float32Array(1024);
/* tambahan tunda backing di hasil rekaman, mengimbangi latensi pembersih noise */
const nrLag=()=>N&&N.nr?NRN/ctx.sampleRate:0;
const g=id=>document.getElementById(id);
const nzThr=()=>S.nz===0?-120:-80+S.nz*.5;
const mmss=s=>{s=Math.floor(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const recSecs=()=>recLen/2/recRate;
/* perkiraan keterlambatan mic = latensi dasar + latensi keluaran perangkat (ms) */
const autoSync=()=>{const c=typeof ctx!=='undefined'&&ctx;return c?Math.max(0,Math.min(150,Math.round(((c.baseLatency||0)+(c.outputLatency||0))*1000))):40};
const syncMs=()=>S.sy==null?autoSync():S.sy;

function impulse(c,secs,decay){
  const len=Math.floor(c.sampleRate*secs),b=c.createBuffer(2,len,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay)}
  return b;
}

/* ---------- terapkan pengaturan ke graf ---------- */
function fill(el){el.style.setProperty('--p',((el.value-el.min)/(el.max-el.min)*100)+'%')}
function paintUI(){
  const set=(id,v,t)=>{const e=g(id);e.value=v;fill(e);g(id+'V').textContent=t};
  set('rkRev',S.rev,S.rev+'%');set('rkVol',S.vol,S.vol+'%');set('rkHi',S.hi,S.hi+'%');
  set('rkCl',S.cl,S.cl===0?'Mati':S.cl+'%');
  set('rkNz',S.nz,S.nz===0?'Mati':Math.round(nzThr())+' dB');
  ['rkE0','rkE1','rkE2'].forEach((id,i)=>set(id,S.eq[i],(S.eq[i]>0?'+':'')+S.eq[i]+' dB'));
  set('rkSy',syncMs(),(S.sy==null?'otomatis · ':'')+syncMs()+' ms');
  document.querySelectorAll('#rkPre button').forEach(b=>b.classList.toggle('on',b.dataset.p===S.p));
  [['rkAgc',S.agc],['rkNs',S.ns],['rkMon',S.mon],['rkBk',S.bk]].forEach(([id,v])=>{const b=g(id);b.setAttribute('aria-pressed',v);b.classList.toggle('on',v)});
  g('rkAgcI').textContent=S.agc?'Penguat mic otomatis: +'+Math.round(autoDb)+' dB':'Penguat mic tetap: +'+AGC_START+' dB';
  g('rkGo').textContent=S.bk?'● Rekam + putar backing':'● Rekam (mic saja)';
}
function applyAll(){
  paintUI();
  if(!N||!ctx)return;
  const t=ctx.currentTime,p=PRE[S.p]||PRE.hangat;
  N.comp.threshold.value=p.comp?-28:0;N.comp.ratio.value=p.comp?4:1;
  const r=S.rev/100;N.wet.gain.setTargetAtTime(r*.9,t,.03);N.dry.gain.setTargetAtTime(1-r*.35,t,.03);
  N.out.gain.setTargetAtTime(S.vol/100,t,.03);
  N.hiPeak.gain.value=-S.hi*.06;N.hiShelf.gain.value=-S.hi*.08;
  N.e0.gain.value=S.eq[0];N.e1.gain.value=S.eq[1];N.e2.gain.value=S.eq[2];
  if(N.gate)N.gate.parameters.get('thr').value=nzThr();
  if(N.nr)N.nr.parameters.get('amt').value=S.cl;
  N.mon.gain.setTargetAtTime(S.mon?1:0,t,.03);
  if(bkTap)bkTap.gain.setTargetAtTime(S.bk?1:0,t,.03);
  if(N.bkd)N.bkd.delayTime.setTargetAtTime(syncMs()/1000+nrLag(),t,.02);
}
function setPre(){if(N)N.pre.gain.setTargetAtTime(Math.pow(10,autoDb/20),ctx.currentTime,.12)}

/* ---------- mic hidup / mati ---------- */
function idleArm(){
  clearTimeout(idleT);
  idleT=setTimeout(()=>{
    if(!on)return;
    if(rec||finalizing||counting||calPh||starting){idleArm();return}
    micOff();g('rkSt').textContent='Mic dimatikan otomatis karena 2 menit tidak merekam.';toast('Mic dimatikan otomatis');
  },IDLE);
}
/* mic ikut perekam: setelah rekaman selesai (atau dibuang karena terlalu pendek) mic langsung dimatikan, pesan hasil tetap tampil */
function autoOff(){
  setTimeout(()=>{
    if(!on||rec||finalizing||counting||starting)return;
    const m=g('rkSt').textContent;micOff();g('rkSt').textContent=m;
  },0);
}
window.rkBusy=()=>rec||finalizing||counting;
async function micOn(){
  if(on||starting)return;
  if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
    g('rkSt').textContent='Mic butuh HTTPS atau localhost. Buka app dari alamat https:// (mis. GitHub Pages), bukan file lokal.';return}
  starting=true;g('rkMic').disabled=true;g('rkGo').disabled=true;
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:S.ns,autoGainControl:false,channelCount:1}});
  }catch(e){
    starting=false;g('rkMic').disabled=false;g('rkGo').disabled=false;
    g('rkSt').textContent=e&&e.name==='NotAllowedError'?'Izin mikrofon ditolak. Izinkan lewat pengaturan situs di browser, lalu coba lagi.':'Mic tidak bisa dibuka'+(e&&e.name?' ('+e.name+')':'')+'.';
    return;
  }
  try{
    if(!ctx)init();
    await ctx.resume();
    const c=ctx,src=c.createMediaStreamSource(stream),n={src};
    let hasMods=false;
    if(c.audioWorklet){
      try{
        if(!c.__rkMods){await addMod(GATE);await addMod(NR);await addMod(REC);c.__rkMods=true}
        hasMods=true;
      }catch(e){hasMods=!!c.__rkMods}
    }
    n.gate=null;n.nr=null;hasProf=false;gateOpen=true;
    if(hasMods){
      n.nr=new AudioWorkletNode(c,'tjnr',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit',outputChannelCount:[1]});
      const prof=loadProf(c.sampleRate);
      if(prof){n.nr.port.postMessage({prof});hasProf=true}
      n.nr.port.onmessage=e=>{
        const p=e.data&&e.data.prof;if(!p||calPh!==1)return;
        saveProf(c.sampleRate,p);hasProf=true;
        /* tahap 2: ukur sisa noise SESUDAH dibersihkan, untuk batas gerbang hening */
        calPh=2;calibMax=-90;calibUntil=performance.now()+1200;
      };
      n.gate=new AudioWorkletNode(c,'tjgate',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
      n.gate.port.onmessage=e=>{gateOpen=!!e.data;paintGate()};
    }
    n.hp=c.createBiquadFilter();n.hp.type='highpass';n.hp.frequency.value=80;
    n.pre=c.createGain();autoDb=AGC_START;peakOut=-90;agcLast=0;agcShown=null;n.pre.gain.value=Math.pow(10,autoDb/20);
    n.comp=c.createDynamicsCompressor();n.comp.attack.value=.01;n.comp.release.value=.25;n.comp.knee.value=20;
    n.e0=c.createBiquadFilter();n.e0.type='lowshelf';n.e0.frequency.value=150;
    n.e1=c.createBiquadFilter();n.e1.type='peaking';n.e1.frequency.value=1200;n.e1.Q.value=.8;
    n.e2=c.createBiquadFilter();n.e2.type='highshelf';n.e2.frequency.value=4500;
    n.hiPeak=c.createBiquadFilter();n.hiPeak.type='peaking';n.hiPeak.frequency.value=3500;n.hiPeak.Q.value=1.1;
    n.hiShelf=c.createBiquadFilter();n.hiShelf.type='highshelf';n.hiShelf.frequency.value=6000;
    n.top=c.createBiquadFilter();n.top.type='lowpass';n.top.frequency.value=11000;n.top.Q.value=.7071;
    n.dry=c.createGain();n.wet=c.createGain();
    n.conv=c.createConvolver();n.conv.buffer=impulse(c,2.2,2.5);
    n.tone=c.createBiquadFilter();n.tone.type='lowpass';n.tone.frequency.value=4500;
    n.out=c.createGain();
    n.lim=c.createDynamicsCompressor();n.lim.threshold.value=-2;n.lim.knee.value=0;n.lim.ratio.value=20;n.lim.attack.value=.003;n.lim.release.value=.08;
    n.anIn=c.createAnalyser();n.anIn.fftSize=1024;
    n.anNr=c.createAnalyser();n.anNr.fftSize=1024;
    n.anOut=c.createAnalyser();n.anOut.fftSize=1024;n.anOut.smoothingTimeConstant=.72;n.anOut.minDecibels=-90;n.anOut.maxDecibels=-15;
    n.mon=c.createGain();n.mon.gain.value=0; /* dengar diri sendiri: default mati supaya tidak bergema di speaker */
    src.connect(n.anIn);
    if(n.gate){src.connect(n.nr);n.nr.connect(n.anNr);n.nr.connect(n.gate);n.gate.connect(n.hp)}else{src.connect(n.hp);src.connect(n.anNr)}
    n.hp.connect(n.pre);n.pre.connect(n.comp);n.comp.connect(n.e0);n.e0.connect(n.e1);n.e1.connect(n.e2);
    n.e2.connect(n.hiPeak);n.hiPeak.connect(n.hiShelf);n.hiShelf.connect(n.top);
    n.top.connect(n.dry);n.top.connect(n.conv);n.conv.connect(n.tone);n.tone.connect(n.wet);
    n.dry.connect(n.out);n.wet.connect(n.out);n.out.connect(n.lim);
    n.lim.connect(n.anOut);n.lim.connect(n.mon);n.mon.connect(c.destination);
    /* jalur rekam: mic + (opsional) backing yang ditunda (sinkron mic) → limiter → perekam PCM stereo.
       Jalur dengar (mon) tidak ikut tertunda; hanya hasil rekaman yang disejajarkan. */
    n.rmix=c.createGain();
    n.rlim=c.createDynamicsCompressor();n.rlim.threshold.value=-1.5;n.rlim.knee.value=0;n.rlim.ratio.value=20;n.rlim.attack.value=.003;n.rlim.release.value=.1;
    n.lim.connect(n.rmix);
    n.bkd=c.createDelay(.25);n.bkd.delayTime.value=syncMs()/1000+(n.nr?NRN/c.sampleRate:0);
    bkTap=c.createGain();bkTap.gain.value=S.bk?1:0;master.connect(bkTap);bkTap.connect(n.bkd);n.bkd.connect(n.rmix);
    n.rmix.connect(n.rlim);
    n.pcm=null;
    if(hasMods){
      n.pcm=new AudioWorkletNode(c,'tjrec',{numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:'explicit',outputChannelCount:[2]});
      n.pcm.port.onmessage=e=>{
        const d=e.data;
        if(d==='done'){recFinish();return}
        if(!(rec||finalizing))return;
        pushChunk(new Int16Array(d));
        if(rec&&recSecs()>=MAXMIN*60){stopMsg='Rekaman dibatasi '+MAXMIN+' menit supaya memori aman.';recStop()}
      };
      n.zero=c.createGain();n.zero.gain.value=0;
      n.rlim.connect(n.pcm);n.pcm.connect(n.zero);n.zero.connect(c.destination);
      recRate=c.sampleRate;
    }
    N=n;on=true;
    try{window.dispatchEvent(new CustomEvent('rk-mic',{detail:{on:true,ctx:c,src:src}}))}catch(e){}
    stream.getAudioTracks()[0].onended=()=>{if(on){micOff();g('rkSt').textContent='Mic terputus. Nyalakan lagi kalau sudah tersambung.'}};
    applyAll();
    const lat=Math.round(((c.baseLatency||0)+(c.outputLatency||0))*1000),lb=(stream.getAudioTracks()[0].label||'');
    g('rkSt').textContent='Mic hidup'+(lb?': '+lb:'')+(lat>0?' · latensi ±'+lat+' ms':'')+(hasMods?(hasProf||!S.cl?'':' · pembersih noise belum aktif: tekan “Ukur noise” sekali'):' · peredam noise & rekam tidak didukung browser ini');
    getWake();paintRun();meter();idleArm();
  }catch(e){
    try{stream.getTracks().forEach(t=>t.stop())}catch(_){}
    stream=null;N=null;on=false;
    g('rkSt').textContent='Gagal menyiapkan audio'+(e&&e.message?' ('+e.message+')':'')+'.';
  }
  starting=false;g('rkMic').disabled=false;g('rkGo').disabled=false;paintRun();
}
function micOff(){
  if(!on)return;
  if(rec)recStop(true);
  clearTimeout(cntT);counting=false;clearTimeout(idleT);
  if(calPh)endCalib();
  on=false;cancelAnimationFrame(raf);dropWake();
  try{window.dispatchEvent(new CustomEvent('rk-mic',{detail:{on:false}}))}catch(e){}
  try{stream.getAudioTracks()[0].onended=null}catch(e){}
  try{stream.getTracks().forEach(t=>t.stop())}catch(e){}
  try{if(N.gate)N.gate.port.onmessage=null}catch(e){}
  try{if(N.nr)N.nr.port.onmessage=null}catch(e){}
  try{if(N.pcm)N.pcm.port.onmessage=null}catch(e){}
  const all=[N.src,N.nr,N.anNr,N.gate,N.hp,N.pre,N.comp,N.e0,N.e1,N.e2,N.hiPeak,N.hiShelf,N.top,N.dry,N.wet,N.conv,N.tone,N.out,N.lim,N.anIn,N.anOut,N.mon,N.rmix,N.rlim,N.bkd,N.pcm,N.zero,bkTap];
  all.forEach(x=>{try{x&&x.disconnect()}catch(e){}});
  try{master.disconnect(bkTap)}catch(e){}
  stream=null;N=null;bkTap=null;
  g('rkSt').textContent='Mic mati.';
  paintRun();paintMeters(-90,-90);
}

/* ---------- meter, penguat otomatis, ukur noise ---------- */
function level(an,buf){an.getFloatTimeDomainData(buf);let p=0;for(let i=0;i<buf.length;i++){const v=Math.abs(buf[i]);if(v>p)p=v}return p>0?20*Math.log10(p):-90}
function bar(id,db){g(id).style.width=Math.max(0,Math.min(100,(db+60)/60*100))+'%';g(id+'D').textContent=db>-90?Math.round(db)+' dB':'-- dB'}
function paintMeters(a,b){bar('rkMi',a);bar('rkMo',b)}
function paintGate(){
  const t=!on?'Gerbang hening: –':!N.gate?'Gerbang hening: tidak didukung':S.nz===0?'Gerbang hening: mati':gateOpen?'Suara terdeteksi':'Hening, noise diredam';
  g('rkGate').textContent=t;
}
function meter(){
  if(!on||!N)return;
  const dIn=level(N.anIn,bIn),dNr=level(N.anNr,bNr),dOut=level(N.anOut,bOut),now=performance.now();
  paintMeters(dIn,dOut);
  /* penguat mic otomatis */
  const dt=agcLast?Math.min(.1,(now-agcLast)/1000):.016;agcLast=now;
  peakOut=Math.max(dOut,peakOut-4*dt);
  if(S.agc&&!calPh&&dNr>Math.max(nzThr(),-55)+6){
    const err=AGC_T-peakOut;
    if(err<0)autoDb-=Math.min(-err,25*dt);else if(err>1.5)autoDb+=Math.min(err,3*dt);
    autoDb=Math.max(0,Math.min(AGC_MAX,autoDb));setPre();
  }
  const sh=Math.round(autoDb);
  if(sh!==agcShown){agcShown=sh;g('rkAgcI').textContent=(S.agc?'Penguat mic otomatis: +':'Penguat mic tetap: +')+sh+' dB'}
  if(calibUntil){
    calibMax=Math.max(calibMax,calPh===2?dNr:dIn);
    if(now>=calibUntil&&calPh===2)finishCalib();else g('rkCal').textContent='Mengukur… tetap diam';
  }
  if(dIn>-3){hotUntil=now+1500;hotMsg='Mic terlalu keras. Jauhkan mic dari mulut/gitar.'}
  else if(dOut>-1.5){hotUntil=now+1500;hotMsg='Keluaran mentok. Kecilkan Volume.'}
  const hot=now<hotUntil;g('rkClip').classList.toggle('hot',hot);g('rkClip').textContent=hot?hotMsg:'Volume aman';
  if(rec){g('rkTime').textContent=mmss(recSecs());badge()}
  raf=requestAnimationFrame(meter);
}
function startCalib(){
  if(!on||!N){g('rkSt').textContent='Nyalakan mic dulu, baru ukur noise.';return}
  if(rec||finalizing||counting){g('rkSt').textContent='Hentikan rekaman dulu, baru ukur noise.';return}
  calibMax=-90;g('rkCal').disabled=true;g('rkCal').textContent='Mengukur… tetap diam';
  if(N.nr){ /* tahap 1: pembersih noise mempelajari 2 detik; tahap 2 dimulai saat profilnya sampai */
    calPh=1;calibUntil=0;N.nr.port.postMessage({learn:2});
    calT=setTimeout(()=>{if(calPh){endCalib();g('rkSt').textContent='Pengukuran gagal. Coba lagi.'}},6000);
  }else{calPh=2;calibUntil=performance.now()+2000}
}
function endCalib(){
  calPh=0;calibUntil=0;clearTimeout(calT);g('rkCal').disabled=!on;g('rkCal').textContent='Ukur noise sekitar (diam 3 detik)';
}
function finishCalib(){
  endCalib();
  if(calibMax<=-90){g('rkSt').textContent='Tidak ada sinyal terukur. Cek mic.';return}
  const thr=Math.min(-30,calibMax+4);
  S.nz=Math.max(1,Math.round((thr+80)/.5));save();applyAll();
  g('rkSt').textContent=(hasProf?'Noise ruangan sudah dipelajari. ':'')+'Sisa noise ±'+Math.round(calibMax)+' dB, batas gerbang '+Math.round(nzThr())+' dB. Ukur lagi kalau pindah tempat.';
}

/* ---------- layar tetap menyala selama mic hidup ---------- */
async function getWake(){try{if(on&&'wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){wake=null}}
function dropWake(){try{wake&&wake.release()}catch(e){}wake=null}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){getWake();if(on&&ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})}});

/* ---------- rekam ---------- */
function pushChunk(a){pend.push(a);pendLen+=a.length;recLen+=a.length;if(pendLen>=SEG)flushPend()}
function flushPend(){if(pend.length){segs.push(new Blob(pend));pend=[];pendLen=0}}
function resetRec(){segs=[];pend=[];pendLen=0;recLen=0}
function paintRec(){
  g('rkRec').textContent=rec?'■ Berhenti rekam':'● Mulai rekam';g('rkRec').classList.toggle('rec',rec);
  g('rkGo').hidden=rec;g('rkSy').disabled=rec;g('rkSyA').disabled=rec;
}
function recStart_(){
  if(finalizing)return;
  if(calPh)endCalib();
  if(!on||!N||!N.pcm){g('rkSt').textContent=on?'Browser ini belum mendukung perekam (AudioWorklet).':'Nyalakan mic dulu.';return}
  clearOut();resetRec();stopMsg='';armed=false;
  if(S.sy==null)applyAll(); /* segarkan perkiraan latensi sebelum mulai */
  rec=true;
  N.pcm.port.postMessage(true);
  g('rkTime').textContent='00:00';
  g('rkSt').textContent='Merekam'+(S.bk?' (mic + backing)':' (mic saja)')+'. Rekaman jalan terus walau panel ditutup.';
  paintRec();badge();
}
/* berhenti: minta worklet mengirim sisa buffer dulu (±23 ms terakhir), lalu rekaman dirangkai di recFinish.
   now=true (mic dimatikan/diulang) = langsung rangkai tanpa menunggu */
function recStop(now){
  if(!rec)return;
  rec=false;armed=false;clearTimeout(armT);finalizing=true;
  paintRec();
  if(!now&&N&&N.pcm){
    try{N.pcm.port.postMessage('flush');finT=setTimeout(recFinish,400)}catch(e){recFinish()}
  }else recFinish();
  badge();
}
function recFinish(){
  clearTimeout(finT);
  if(!finalizing)return;
  finalizing=false;
  flushPend();
  const secs=recLen/2/recRate,n=recLen;
  if(n<recRate*2*.3){g('rkSt').textContent='Rekaman terlalu pendek, dibuang.';resetRec();badge();autoOff();return}
  outBlob=wavBlob(segs,n,recRate);resetRec(); /* potongan dibuang; tidak ada salinan penuh di memori */
  outUrl=URL.createObjectURL(outBlob);
  const a=g('rkAud');a.src=outUrl;g('rkOut').hidden=false;g('rkMp3S').textContent='';
  g('rkOutI').textContent='Durasi '+mmss(secs)+' · WAV stereo ±'+(outBlob.size/1048576).toFixed(1)+' MB';
  g('rkSt').textContent=stopMsg||'Rekaman selesai. Putar, lalu unduh di bawah.';
  badge();autoOff();
}
function clearOut(){
  try{g('rkAud').pause()}catch(e){}
  if(outUrl){URL.revokeObjectURL(outUrl);outUrl=null}
  outBlob=null;g('rkAud').removeAttribute('src');g('rkOut').hidden=true;
}
/* WAV 16-bit stereo: header 44 byte + potongan PCM (Blob), tanpa menyalin data */
function wavBlob(parts,n,rate){
  const buf=new ArrayBuffer(44),v=new DataView(buf);
  const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);
  w(36,'data');v.setUint32(40,n*2,true);
  return new Blob([buf].concat(parts),{type:'audio/wav'}); /* little-endian di semua HP/PC modern */
}
/* MP3 dibaca bertahap dari Blob WAV (±0,4 dtk per putaran), jadi memori tetap kecil */
async function mp3FromBlob(blob,rate,onProg){
  if(typeof lamejs==='undefined'||!lamejs.Mp3Encoder)throw new Error('lamejs tidak termuat');
  const enc=new lamejs.Mp3Encoder(2,rate,128),parts=[],B=1152,total=(blob.size-44)/2,STEP=B*16*2;
  for(let s=0;s<total;s+=STEP){
    const e=Math.min(s+STEP,total);
    const pcm=new Int16Array(await blob.slice(44+s*2,44+e*2).arrayBuffer()),fr=pcm.length/2;
    for(let i=0;i<fr;i+=B){
      const m=Math.min(i+B,fr),L=new Int16Array(m-i),R=new Int16Array(m-i);
      for(let j=i;j<m;j++){L[j-i]=pcm[j*2];R[j-i]=pcm[j*2+1]}
      const d=enc.encodeBuffer(L,R);if(d.length)parts.push(d);
    }
    onProg(Math.round(s/total*100));
  }
  const f=enc.flush();if(f.length)parts.push(f);
  return new Blob(parts,{type:'audio/mpeg'});
}
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())};
function saveFile(blob,name){
  const u=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),30000);
}
async function doMp3(){
  if(!outBlob||busy)return;busy=true;g('rkMp3').disabled=true;g('rkMp3S').textContent='Mengubah ke MP3… 0%';
  try{
    const mp3=await mp3FromBlob(outBlob,recRate,p=>{g('rkMp3S').textContent='Mengubah ke MP3… '+p+'%'});
    saveFile(mp3,'studio-rekam-'+stamp()+'.mp3');
    g('rkMp3S').textContent='MP3 siap ('+(mp3.size/1048576).toFixed(1)+' MB). Cek folder unduhan.';
  }catch(e){
    g('rkMp3S').textContent=typeof lamejs==='undefined'?'lame.min.js tidak ditemukan. Taruh di folder yang sama dengan index.html.':'Gagal membuat MP3. Pakai WAV saja.';
  }
  busy=false;g('rkMp3').disabled=false;
}
async function doShare(){
  if(!outBlob)return;
  const f=new File([outBlob],'studio-rekam-'+stamp()+'.wav',{type:'audio/wav'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:f.name});return}
    toast('Perangkat ini tidak bisa bagikan file langsung. Pakai Unduh.');
  }catch(e){if(!e||e.name!=='AbortError')toast('Gagal membagikan. Pakai Unduh.')}
}
/* satu tombol: nyalakan mic (kalau belum), putar backing, mulai rekam, tutup panel supaya chord terlihat.
   Kalau hitungan mundur nyala, rekaman baru mulai tepat di ketukan 1 (4 klik hitungan tidak ikut terekam) */
async function recGo(){
  if(rec||finalizing||starting||counting)return;
  if(!on){await micOn();if(!on)return}
  if(!N||!N.pcm){recStart_();return}
  let wait=0;
  if(S.bk&&typeof playing!=='undefined'&&!playing&&typeof start==='function'){
    start();
    if(typeof countOn!=='undefined'&&countOn&&typeof bpm!=='undefined')wait=.15+240/bpm; /* start(): +0,15 dtk, lalu 8 langkah 8th = 240/bpm dtk */
  }
  if(wait>0){
    counting=true;badge();
    g('rkSt').textContent='Hitungan mundur… rekaman mulai di ketukan 1.';
    cntT=setTimeout(()=>{counting=false;if(on&&typeof playing!=='undefined'&&playing)recStart_();badge()},wait*1000);
    closeSheet();return;
  }
  recStart_();
  if(rec)closeSheet();
}

/* ---------- lencana di bar bawah (kelihatan walau panel ditutup) ---------- */
function badge(){
  const b=g('rkbadge');
  b.hidden=!on;if(!on)return;
  b.classList.toggle('rec',rec);b.classList.toggle('arm',rec&&armed);
  b.textContent=counting?'⏱ Hitungan mundur… rekaman mulai di ketukan 1':rec?(armed?'■ Ketuk sekali lagi untuk berhenti':'● Rekam '+mmss(recSecs())+' · ketuk 2× untuk berhenti'):'🎤 Mic hidup · ketuk untuk buka Studio';
}
function paintRun(){
  g('rkMic').textContent=on?'Matikan mic':'Nyalakan mic';g('rkMic').classList.toggle('on',on);
  g('rkRec').disabled=!on;
  g('rkCal').disabled=!on||!!calPh;
  paintGate();paintRec();badge();
}

/* ---------- event ---------- */
g('rkMic').onclick=()=>on?micOff():micOn();
g('rkGo').onclick=recGo;
g('rkRec').onclick=()=>rec?recStop():recStart_();
g('rkCal').onclick=startCalib;
/* ketuk pertama = siaga, ketuk kedua dalam 3 detik = berhenti (supaya tidak berhenti karena salah ketuk) */
g('rkbadge').onclick=()=>{
  if(!rec){openSheet('tRekam');return}
  if(armed){recStop();return}
  armed=true;badge();clearTimeout(armT);armT=setTimeout(()=>{armed=false;badge()},3000);
};
g('rkWav').onclick=()=>{if(outBlob)saveFile(outBlob,'studio-rekam-'+stamp()+'.wav')};
g('rkMp3').onclick=doMp3;
g('rkShare').onclick=doShare;
g('rkReset').onclick=()=>{S.eq=[0,0,0];save();applyAll()};
document.querySelectorAll('#rkPre button').forEach(b=>b.onclick=()=>{
  const p=PRE[b.dataset.p];S.p=b.dataset.p;S.rev=p.rev;S.vol=p.vol;save();applyAll();
});
[['rkRev','rev'],['rkVol','vol'],['rkHi','hi'],['rkCl','cl'],['rkNz','nz']].forEach(([id,k])=>g(id).oninput=()=>{S[k]=+g(id).value;applyAll()});
[['rkRev','rev'],['rkVol','vol'],['rkHi','hi'],['rkCl','cl'],['rkNz','nz']].forEach(([id])=>g(id).onchange=save);
['rkE0','rkE1','rkE2'].forEach((id,i)=>{g(id).oninput=()=>{S.eq[i]=+g(id).value;applyAll()};g(id).onchange=save});
g('rkSy').oninput=()=>{S.sy=+g('rkSy').value;applyAll()};
g('rkSy').onchange=save;
g('rkSyA').onclick=()=>{S.sy=null;save();applyAll()};
g('rkAgc').onclick=()=>{S.agc=!S.agc;if(!S.agc){autoDb=AGC_START;setPre();agcShown=null}save();applyAll()};
g('rkBk').onclick=()=>{S.bk=!S.bk;save();applyAll()};
g('rkMon').onclick=()=>{S.mon=!S.mon;save();applyAll();if(S.mon)toast('Pakai headset, kalau tidak akan berdenging (feedback).')};
g('rkNs').onclick=async()=>{
  S.ns=!S.ns;dropProf();save();paintUI(); /* karakter noise berubah, profil lama tidak berlaku */
  if(on){ /* noise suppression ditentukan saat mic dibuka: mulai ulang mic */
    if(rec)recStop(true);micOff();await micOn();
  }
};
window.addEventListener('pagehide',()=>{if(on)micOff()});
paintUI();paintRun();
})();

/* Teman Jamming · penyetel gitar (YIN) + metronom & tap tempo. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---- penyetel gitar: deteksi pitch YIN dari mikrofon ---- */
const TSTR=[{n:'E',o:2,f:82.407},{n:'A',o:2,f:110},{n:'D',o:3,f:146.832},{n:'G',o:3,f:195.998},{n:'B',o:3,f:246.942},{n:'E',o:4,f:329.628}];
let tunerOn=false,tctx=null,tstream=null,tan=null,tbuf=null,tTimer=null,thist=[];
$('t6').innerHTML=TSTR.map((s,i)=>`<div class="chip" data-i="${i}">${6-i} · ${s.n}</div>`).join('');
function yin(buf,sr){
  const W=buf.length>>1,tmin=Math.floor(sr/500),tmax=Math.min(W-2,Math.floor(sr/60));
  const d=new Float32Array(tmax+2),n=new Float32Array(tmax+2);
  for(let t=1;t<=tmax;t++){let s=0;for(let i=0;i<W;i++){const x=buf[i]-buf[i+t];s+=x*x}d[t]=s}
  let run=0;n[0]=1;
  for(let t=1;t<=tmax;t++){run+=d[t];n[t]=run>0?d[t]*t/run:1}
  let t=tmin,found=false;
  while(t<tmax){
    if(n[t]<.12){while(t+1<tmax&&n[t+1]<n[t])t++;found=true;break}
    t++;
  }
  if(!found){
    let m=tmin;for(let k=tmin;k<=tmax;k++)if(n[k]<n[m])m=k;
    if(n[m]>.3)return -1;
    t=m;
  }
  let tp=t;
  if(t>1&&t<tmax){
    const a=n[t-1],b=n[t],c=n[t+1],den=a-2*b+c;
    if(den!==0)tp=t+(a-c)/(2*den);
  }
  return sr/tp;
}
function tPaint(f,msg){
  const note=$('tnote'),mk=$('tmk'),chips=document.querySelectorAll('#t6 .chip');
  const off=()=>chips.forEach(x=>x.classList.remove('on'));
  if(f==null){
    note.textContent='–';$('tstr').textContent='';mk.style.left='50%';mk.classList.remove('ok');
    $('tcents').textContent=msg||'';off();return;
  }
  let bi=0,bc=1e9;
  TSTR.forEach((s,i)=>{const x=1200*Math.log2(f/s.f);if(Math.abs(x)<Math.abs(bc)){bc=x;bi=i}});
  if(Math.abs(bc)>200){
    const m=Math.round(69+12*Math.log2(f/440));
    note.textContent=NOTES[((m%12)+12)%12];
    $('tstr').textContent=Math.round(f)+' Hz · di luar setelan standar';
    mk.style.left='50%';mk.classList.remove('ok');
    $('tcents').textContent='Petik satu senar, atau setelanmu bukan standar';off();return;
  }
  const s=TSTR[bi],ok=Math.abs(bc)<=5;
  note.textContent=s.n;
  $('tstr').textContent='Senar '+(6-bi)+' · '+s.n+s.o+' · '+f.toFixed(1)+' Hz';
  mk.style.left=(50+Math.max(-50,Math.min(50,bc))*.94)+'%';mk.classList.toggle('ok',ok);
  $('tcents').textContent=ok?'Pas ✓':(bc<0?'Terlalu rendah · kencangkan senar':'Terlalu tinggi · kendurkan senar')+' ('+(bc>0?'+':'')+Math.round(bc)+' sen)';
  chips.forEach((x,i)=>x.classList.toggle('on',i===bi));
}
function tunerTick(){
  if(!tunerOn)return;
  tan.getFloatTimeDomainData(tbuf);
  let r=0;for(let i=0;i<tbuf.length;i++)r+=tbuf[i]*tbuf[i];
  if(Math.sqrt(r/tbuf.length)<.008){thist=[];tPaint(null,'Petik satu senar, biarkan berdenging');return}
  const f=yin(tbuf,tctx.sampleRate);
  if(f<0){tPaint(null,'Nada belum jelas…');return}
  thist.push(f);if(thist.length>5)thist.shift();
  tPaint(thist.slice().sort((a,b)=>a-b)[thist.length>>1]);
}
async function tunerStart(){
  if(tunerOn)return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
    $('tst').textContent='Browser ini tidak bisa mengakses mikrofon. Buka lewat HTTPS (misalnya GitHub Pages) atau localhost.';return;
  }
  if(playing)stop();
  mtStop();fgStop();psStop();hpStop();brStop();
  try{
    tstream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  }catch(e){
    $('tst').textContent=e&&e.name==='NotAllowedError'?'Izin mikrofon ditolak. Izinkan lewat pengaturan situs di browser, lalu coba lagi.':'Mikrofon tidak bisa dibuka'+(e&&e.name?' ('+e.name+')':'')+'.';
    return;
  }
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    tctx=new AC();if(tctx.state==='suspended')await tctx.resume();
    const src=tctx.createMediaStreamSource(tstream);
    tan=tctx.createAnalyser();tan.fftSize=4096;tan.smoothingTimeConstant=0;
    src.connect(tan); /* tidak disambung ke speaker: tidak ada gema */
    tbuf=new Float32Array(tan.fftSize);
  }catch(e){
    tstream.getTracks().forEach(x=>x.stop());tstream=null;
    $('tst').textContent='Gagal menyiapkan penyetel di perangkat ini.';return;
  }
  tunerOn=true;thist=[];
  $('tgo').textContent='Matikan mikrofon';$('tgo').classList.add('on');
  tPaint(null,'Petik satu senar, biarkan berdenging');
  tTimer=setInterval(tunerTick,90);
}
function tunerStop(){
  if(!tunerOn)return;
  tunerOn=false;clearInterval(tTimer);
  try{tstream.getTracks().forEach(x=>x.stop())}catch(e){}
  try{tctx.close()}catch(e){}
  tstream=tctx=tan=null;
  $('tgo').textContent='Nyalakan mikrofon';$('tgo').classList.remove('on');
  tPaint(null,'Mikrofon mati');
}
$('tgo').onclick=()=>tunerOn?tunerStop():tunerStart();
document.addEventListener('visibilitychange',()=>{if(document.hidden)tunerStop()});

/* ---- metronom murni + tap tempo: penjadwal sendiri, terpisah dari play(); tempo = bpm bersama ---- */
const mt={on:false,n:0,next:0,timer:null,q:[],beats:4,sub:1};
let taps=[];
function mtClick(t,l){ /* l: 2 = ketukan 1, 1 = ketukan biasa, 0 = bagian & */
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type='square';o.frequency.value=l===2?1900:l===1?1300:900;
  g.gain.setValueAtTime(l===2?.35:l===1?.28:.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+.06);
}
function mtDots(){$('mtd').innerHTML=Array.from({length:mt.beats},(_,i)=>`<span class="mtdot${i===0?' a':''}"></span>`).join('')}
function mtSched(){
  while(mt.next<ctx.currentTime+.12){
    const per=mt.beats*mt.sub,i=mt.n%per,sb=i%mt.sub,beat=Math.floor(i/mt.sub);
    mtClick(mt.next,sb?0:beat===0?2:1);
    mt.q.push({t:mt.next,beat:sb?-1:beat});
    mt.next+=60/bpm/mt.sub;mt.n++;
  }
}
function mtDraw(){
  if(!mt.on)return;
  while(mt.q.length&&mt.q[0].t<=ctx.currentTime){
    const {beat}=mt.q.shift();
    if(beat>=0)document.querySelectorAll('.mtdot').forEach((d,i)=>d.classList.toggle('on',i===beat));
  }
  requestAnimationFrame(mtDraw);
}
function mtStart(){
  if(!ctx)init();
  if(playing)stop();
  if(tunerOn)tunerStop();
  fgStop();psStop();hpStop();brStop();
  ctx.resume();
  mt.on=true;mt.n=0;mt.q=[];mt.next=ctx.currentTime+.1;
  mt.timer=setInterval(mtSched,25);requestAnimationFrame(mtDraw);
  $('mtgo').textContent='Hentikan metronom';
}
function mtStop(){
  if(!mt.on)return;
  mt.on=false;clearInterval(mt.timer);mt.q=[];
  document.querySelectorAll('.mtdot').forEach(d=>d.classList.remove('on'));
  $('mtgo').textContent='Mulai metronom';
}
$('mtgo').onclick=()=>mt.on?mtStop():mtStart();
$('mtm').onclick=()=>setBpm(bpm-1);
$('mtp').onclick=()=>setBpm(bpm+1);
$('mtb').onchange=e=>{mt.beats=+e.target.value;mt.n=0;mtDots()};
$('mts').onchange=e=>{mt.sub=+e.target.value;mt.n=0};
$('mtap').onclick=()=>{
  const now=performance.now();
  if(taps.length&&now-taps[taps.length-1]>2000)taps=[];
  taps.push(now);if(taps.length>6)taps.shift();
  if(taps.length<2){$('mtst').textContent='Ketuk lagi sesuai irama…';return}
  const raw=Math.round(60000/((taps[taps.length-1]-taps[0])/(taps.length-1)));
  setBpm(raw);
  $('mtst').textContent='Terdeteksi '+raw+' BPM dari '+taps.length+' ketukan'+(raw<50||raw>180?' · di luar rentang, dibulatkan ke '+bpm+' BPM':'')+'. Berhenti mengetuk 2 detik untuk mengulang.';
};
mtDots();

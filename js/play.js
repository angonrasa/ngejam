/* Teman Jamming · pemutar: play/sched/draw/start/stop, tombol utama, layar tidak mati, layar penuh, capo. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
function play(n,t){
  const s=n%BL,bar=Math.floor(n/BL),G0=GEN[genEl.value],sd=60/bpm/2,c=chordAt(bar);
  const G=BL===8?G0:{...G0,...METERP[BL],perc:null,rim:null,open:null},fs=s-(BL-8); /* fs = langkah setara 4/4 untuk drum fill (4 langkah terakhir bar) */
  const F=fillOn&&bar%4===3&&s>=BL-4?(FILL[genEl.value]||FILL.pop):null,inF=!!F&&fs in F;
  if(fillOn&&bar>0&&bar%4===0&&s===0)crash(t);
  if(inF)hit(F[fs],t);
  else{
    if(G.kick.includes(s))kick(t);
    if(G.snare.includes(s))snare(t);
    if(G.perc&&s in G.perc)hit(G.perc[s],t);
    if(G.rim&&G.rim[bar%2].includes(s))rim(t);
    if(G.hat.includes(s))hat(t,s%2===0,!!G.open&&G.open.includes(s));
  }
  if(s in G.bass)bass(t,36+c.root+G.bass[s],sd*G.len);
  if(padOn&&s===0&&bar%barsPer===0)pad(t,c,sd*BL*barsPer,G.padv);
  if(gtrOn&&!inst){
    const P=strumPat();
    if(P.length===16){const a=P[(s*2)%16],b=P[(s*2+1)%16];if(a)strum(t,c,a);if(b)strum(t+sd/2,c,b)}
    else{const x=P[s%8];if(x)strum(t,c,x)}
  }
  if(pickOn&&!inst&&pickPat[s%8])pick(t,c,pickPat[s%8]);
  if(riffOn&&!inst)riffPlay(n,t,c,sd);
}
function sched(){
  while(nextT<ctx.currentTime+.12){
    if(step<0){if((step+8)%2===0)click(nextT,step===-8)}else play(step,nextT);
    queue.push({t:nextT,n:step});
    nextT+=60/bpm/2;step++;
  }
}
function markStep(k){
  document.querySelectorAll('.sc').forEach((d,i)=>d.classList.toggle('on',i===k));
  document.querySelectorAll('.se').forEach((d,i)=>d.classList.toggle('on',i===k));
  document.querySelectorAll('.pk,.tbc,.tbf').forEach(d=>d.classList.toggle('on',pickOn&&+d.dataset.c===k));
  document.querySelectorAll('.rfc').forEach(d=>d.classList.toggle('on',riffOn&&rfBar===riffCur&&+d.dataset.c===k));
}
let lastBar=-1;
function draw(){
  if(!playing)return;
  while(queue.length&&queue[0].t<=ctx.currentTime){
    const {n}=queue.shift(),s=n<0?((n%8)+8)%8:n%BL,bar=Math.floor(n/BL);
    if(n<0){
      document.querySelectorAll('.dot').forEach((d,i)=>d.classList.toggle('on',i===Math.floor(s/2)));
      if(s%2===0){$('cur').textContent=s/2+1;$('tones').textContent='Hitungan mundur…';$('nxt').textContent='Mulai dari: '+view(chordAt(0)).name}
      continue;
    }
    document.querySelectorAll('.dot').forEach((d,i)=>d.classList.toggle('on',i===Math.floor(s/2)));
    if(bar!==lastBar){
      lastBar=bar;trTick(bar);
      if(riffOn){riffCur=bar%riff.bars;paintStrumRow()}
      const c=chordAt(bar);tabC=c;paintTab();
      const nx=chordAt(bar+barsPer-(bar%barsPer));
      $('cur').textContent=view(c).name;$('tones').textContent=sub(c);showDg(c,nx);
      $('nxt').textContent='Berikutnya: '+view(nx).name;
      const idx=Math.floor(bar/barsPer)%prog().length;
      document.querySelectorAll('.chip').forEach((d,i)=>d.classList.toggle('on',i===idx));
    }
    {const L=(riffOn&&riff.x16)?16:(pickOn||riffOn)?8:strumPat().length,k=s*(L/8);markStep(k);if(L===16)setTimeout(()=>{if(playing)markStep(k+1)},15000/bpm)}
  }
  requestAnimationFrame(draw);
}
function start(){
  if(!ctx)init();
  if(tunerOn)tunerStop();mtStop();fgStop();psStop();hpStop();brStop();if(tr.on)setBpm(tr.from);
  ctx.resume();step=countOn?-8:0;lastBar=-1;queue=[];nextT=ctx.currentTime+.15;
  playing=true;timer=setInterval(sched,25);requestAnimationFrame(draw);
  $('go').textContent='■ Berhenti';$('go').classList.add('run');lockOn();
}
function stop(){
  playing=false;tabC=null;riffCur=0;clearInterval(timer);queue=[];lockOff();$('go').classList.remove('run');
  $('go').textContent='▶ Mulai';
  document.querySelectorAll('.dot,.sc,.se,.pk,.tbc,.tbf,.chip').forEach(d=>d.classList.remove('on'));
  renderStatic();
}

/* ---------- events ---------- */
$('go').onclick=()=>playing?stop():start();
[keyEl,progEl].forEach(e=>e.onchange=()=>{if(tr.on)trOff(false,true);lastBar=-1;renderStatic();renderBuilder()});
let padAuto=false;
genEl.onchange=()=>{
  strumOv=null;paintSed();
  const G=GEN[genEl.value],D=G.def;
  setBpm(G.bpm);
  if(D){progEl.value=D.prog;keyEl.value=D.key;lastBar=-1}
  if(D&&D.pad&&!padOn){padOn=true;padAuto=true}
  else if(!(D&&D.pad)&&padAuto){padOn=false;padAuto=false}
  syncToggles();renderBuilder();applyKit();renderStatic();
};
bpmEl.oninput=()=>setBpm(+bpmEl.value);
$('m').onclick=()=>setBpm(bpm-1);
$('p').onclick=()=>setBpm(bpm+1);
$('bars').onclick=e=>{barsPer=barsPer===1?2:1;e.target.textContent=barsPer+' bar / chord';e.target.classList.toggle('on',barsPer===2);lastBar=-1};
$('pad').onclick=e=>{padAuto=false;padOn=!padOn;e.target.textContent='Pad chord: '+(padOn?'nyala':'mati');e.target.classList.toggle('on',padOn)};

/* ---------- layar tidak mati selama jamming ---------- */
let wl=null;
const wlMsg=t=>{$('wlst').textContent=t};
async function lockOn(){
  if(!('wakeLock' in navigator)){wlMsg('Perangkat ini belum mendukung layar-tetap-menyala');return}
  if(wl)return;
  try{
    const l=await navigator.wakeLock.request('screen');
    if(!playing){l.release();return}
    wl=l;l.addEventListener('release',()=>{if(wl===l)wl=null});
    wlMsg('🔆 Layar tetap menyala selama jamming');
  }catch(e){wlMsg('Layar tidak bisa dikunci menyala (cek mode hemat daya)')}
}
function lockOff(){try{if(wl)wl.release()}catch(e){}wl=null;wlMsg('')}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&playing)lockOn()});

/* ---------- layar penuh ---------- */
const FSE=document.documentElement,fsReq=FSE.requestFullscreen||FSE.webkitRequestFullscreen,fsExit=document.exitFullscreen||document.webkitExitFullscreen;
const inFs=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function paintFs(){const b=$('fs'),on=inFs();b.dataset.on=on?'1':'';b.setAttribute('aria-label',on?'Keluar layar penuh':'Layar penuh')}
if(!fsReq)$('fs').hidden=true;
$('fs').onclick=async()=>{
  try{if(inFs())await fsExit.call(document);else await fsReq.call(FSE)}
  catch(e){toast('Layar penuh tidak tersedia di perangkat ini')}
};
document.addEventListener('fullscreenchange',paintFs);
document.addEventListener('webkitfullscreenchange',paintFs);

/* ---------- capo ---------- */
capoEl.onchange=()=>{capo=+capoEl.value;lastBar=-1;renderStatic()};

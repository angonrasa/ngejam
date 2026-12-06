/* Teman Jamming · hammer-on / pull-off / slide + latihan barre. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---- hammer-on, pull-off, slide: satu oscillator yang nadanya berganti tanpa dipetik ulang (legato) ---- */
const HPT=[
 {n:'Hammer-on (h)',k:'h',max:3,min0:0},
 {n:'Pull-off (p)',k:'p',max:3,min0:0},
 {n:'Slide naik (/)',k:'su',max:5,min0:1},
 {n:'Slide turun (\\)',k:'sd',max:5,min0:1},
 {n:'Trill (h dan p bergantian)',k:'t',max:3,min0:0}
];
const hp={on:false,n:0,next:0,timer:null,q:[],div:1,click:true,pick:false,tq:0,str:3,fr:5,dist:2};
['e tipis','B','G','D','A','E tebal'].forEach((n,i)=>$('hpstr').add(new Option('Senar '+(i+1)+' ('+n+')',i+1)));$('hpstr').value=hp.str;
HPT.forEach((t,i)=>$('hptq').add(new Option(t.n,i)));
/* slide harus mulai dari fret berbunyi (≥1); hammer/pull-off boleh dari/ke senar terbuka tapi dibatasi 3 fret (satu jari per fret) */
function hpOpts(){
  const T=HPT[hp.tq],fr=$('hpfr'),ds=$('hpdist');
  fr.innerHTML='';ds.innerHTML='';
  for(let i=T.min0;i<=9;i++)fr.add(new Option(i?'Fret '+i:'Senar terbuka (0)',i));
  for(let i=1;i<=T.max;i++)ds.add(new Option(i+' fret',i));
  hp.fr=Math.max(T.min0,Math.min(9,hp.fr));hp.dist=Math.min(T.max,hp.dist);
  fr.value=hp.fr;ds.value=hp.dist;
}
/* langkah satu figur: u = posisi dalam slot (0–1), t = p petik · h hammer-on · o pull-off · s slide, g = awal luncuran, fi = jari */
function hpSteps(){
  const sa=hp.fr,sb=hp.fr+hp.dist,k=HPT[hp.tq].k,sl=k==='su'||k==='sd';
  const fin=f=>sl?1:(sa>0?Math.min(4,1+f-sa):(f?Math.min(4,f):0));
  const st=(u,f,t,g)=>({u,f,t,fi:fin(f),g});
  if(k==='h')return [st(0,sa,'p'),st(.5,sb,'h')];
  if(k==='p')return [st(0,sb,'p'),st(.5,sa,'o')];
  if(k==='su')return [st(0,sa,'p'),st(.65,sb,'s',.35)];
  if(k==='sd')return [st(0,sb,'p'),st(.65,sa,'s',.35)];
  return [st(0,sa,'p'),st(.25,sb,'h'),st(.5,sa,'o'),st(.75,sb,'h')];
}
function hpNote(){
  const sa=hp.fr,sb=hp.fr+hp.dist;
  const s={h:sa+'h'+sb,p:sb+'p'+sa,su:sa+'/'+sb,sd:sb+'\\'+sa,t:sa+'h'+sb+'p'+sa+'h'+sb}[HPT[hp.tq].k];
  $('hpnt').textContent='Tab senar '+hp.str+': '+s+' (diulang)';
}
function hpPaint(){
  const sa=hp.fr,fm={};
  hpSteps().forEach(x=>{fm[x.f]=x.fi});
  let h='';
  for(let f=sa;f<=sa+hp.dist;f++){
    const fi=fm[f];
    h+=`<span class="hpc${fi===undefined?' m':''}" data-f="${f}">${f}<small>${fi===undefined?'':fi?'jari '+fi:'terbuka'}</small></span>`;
  }
  $('hpg').className='hpg n'+(hp.dist+1);
  $('hpg').innerHTML=h;
  hpNote();
}
function hpMark(x){
  document.querySelectorAll('.hpc').forEach(d=>d.classList.remove('on'));
  if(!x){$('hpn').textContent='–';$('hps').textContent='';return}
  const d=document.querySelector(`.hpc[data-f="${x.f}"]`);
  if(d)d.classList.add('on');
  $('hpn').textContent=x.f;
  const lab=hp.pick?'dipetik':{p:'dipetik',h:'hammer-on',o:'pull-off',s:'slide'}[x.t];
  $('hps').textContent=lab+' · senar '+hp.str+' · fret '+x.f+(x.fi?' · jari '+x.fi:x.f===0?' · senar terbuka':'');
}
/* st: [{u: detik dari awal, m: nada MIDI, k: p/h/o/s, g: detik awal luncuran}]. Hammer-on/pull-off = lompat frekuensi + sentakan volume kecil (lebih lembut dari petikan); slide = luncuran frekuensi mulus.
   Mode Akustik (sampel termuat): satu sampel terdekat ke tengah rentang nada, nadanya digeser lewat playbackRate (lompat = hammer/pull, luncuran = slide); selebihnya sama dengan sintesis */
function legato(t,st,vol,dur){
  const sm=gSnd==='nyl'&&smpSt==='ok'&&smpMidi.length>0,g=ctx.createGain(),end=t+dur,mids=st.map(x=>x.m);
  let src,par,pv,fl=null;
  if(sm){
    const mid=(Math.min(...mids)+Math.max(...mids))/2;
    let b=smpMidi[0];for(const x of smpMidi)if(Math.abs(x-mid)<Math.abs(b-mid))b=x;
    src=ctx.createBufferSource();src.buffer=smpBuf[b];par=src.playbackRate;
    pv=m=>Math.pow(2,(m-b)/12+tune/1200);vol*=SMPG;
  }else{
    const fh=mf(Math.max(...mids));
    src=ctx.createOscillator();src.type='sawtooth';src.detune.value=tune;par=src.frequency;pv=mf;
    fl=ctx.createBiquadFilter();fl.type='lowpass';fl.Q.value=.7;
    fl.frequency.setValueAtTime(Math.min(7000,fh*10),t);fl.frequency.exponentialRampToValueAtTime(Math.max(500,fh*2.2),t+.3);
  }
  par.setValueAtTime(pv(st[0].m),t);
  let lv=vol,lt=t+.004;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,lt);
  for(let i=1;i<st.length;i++){
    const x=st[i],te=t+x.u,cur=Math.max(.001,lv*Math.pow(.001/lv,(te-lt)/(end-lt)));
    g.gain.exponentialRampToValueAtTime(cur,te);
    if(x.k==='s'){
      par.setValueAtTime(pv(st[i-1].m),t+x.g);
      par.exponentialRampToValueAtTime(pv(x.m),te);
      lv=cur;lt=te;
    }else{
      par.setValueAtTime(pv(x.m),te);
      const b=Math.max(cur,vol*(x.k==='h'?.55:.5));
      g.gain.linearRampToValueAtTime(b,te+.006);
      lv=b;lt=te+.006;
    }
  }
  g.gain.exponentialRampToValueAtTime(.001,end);
  if(fl){src.connect(fl);fl.connect(g)}else src.connect(g);
  g.connect(bus.gtr);src.start(t);src.stop(end+.02);
}
function hpFigure(t,d){
  const st=hpSteps(),base=OPENM[6-hp.str],v=.22*vr(.08),dur=Math.max(.3,d*1.5);
  if(hp.pick)st.forEach(x=>pluck(t+x.u*d,base+x.f,v,dur,false));
  else legato(t,st.map(x=>({u:x.u*d,m:base+x.f,k:x.t,g:(x.g||0)*d})),v,dur);
  st.forEach(x=>hp.q.push({t:t+x.u*d,x}));
}
function hpSched(){
  const d=60/bpm/hp.div;
  while(hp.next<ctx.currentTime+.12){
    hpFigure(hp.next,d);
    if(hp.click&&hp.n%hp.div===0)mtClick(hp.next,(hp.n/hp.div)%4===0?2:1);
    hp.next+=d;hp.n++;
  }
}
function hpDraw(){
  if(!hp.on)return;
  while(hp.q.length&&hp.q[0].t<=ctx.currentTime)hpMark(hp.q.shift().x);
  requestAnimationFrame(hpDraw);
}
function hpStart(){
  if(!ctx)init();
  if(playing)stop();
  if(tunerOn)tunerStop();
  mtStop();fgStop();psStop();brStop();
  ctx.resume();
  hp.on=true;hp.n=0;hp.q=[];hp.next=ctx.currentTime+.1;
  hp.timer=setInterval(hpSched,25);requestAnimationFrame(hpDraw);
  $('hpgo').textContent='Hentikan latihan teknik';
}
function hpStop(){
  if(!hp.on)return;
  hp.on=false;clearInterval(hp.timer);hp.q=[];hpMark(null);
  $('hpgo').textContent='Mulai latihan teknik';
}
function hpChange(){
  hpPaint();
  if(hp.on){hp.n=0;hp.q=[];hp.next=ctx.currentTime+.05;hpMark(null)}
}
$('hpgo').onclick=()=>hp.on?hpStop():hpStart();
$('hptm').onclick=()=>setBpm(bpm-1);
$('hptp').onclick=()=>setBpm(bpm+1);
$('hptq').onchange=e=>{hp.tq=+e.target.value;hpOpts();hpChange()};
$('hpstr').onchange=e=>{hp.str=+e.target.value;hpChange()};
$('hpfr').onchange=e=>{hp.fr=+e.target.value;hpChange()};
$('hpdist').onchange=e=>{hp.dist=+e.target.value;hpChange()};
$('hpdiv').onchange=e=>{hp.div=+e.target.value;hpChange()};
$('hpc').onclick=e=>{hp.click=!hp.click;e.target.textContent='Klik ketukan: '+(hp.click?'nyala':'mati');e.target.classList.toggle('on',hp.click)};
$('hppk').onclick=e=>{hp.pick=!hp.pick;e.target.textContent='Dipetik semua: '+(hp.pick?'nyala':'mati');e.target.classList.toggle('on',hp.pick)};
hpOpts();hpPaint();

/* ---- latihan barre: cek senar satu per satu + tahan & lepas; bentuk jari dari shape()/fingers(), capo diabaikan ---- */
const BRCH=[
 {n:'F',r:5,q:''},{n:'Bm',r:11,q:'m'},{n:'B♭',r:10,q:''},{n:'F#m',r:6,q:'m'},
 {n:'Gm',r:7,q:'m'},{n:'Cm',r:0,q:'m'},{n:'Fm',r:5,q:'m'},{n:'B',r:11,q:''}
];
const br={on:false,n:0,next:0,timer:null,q:[],seq:[],click:true,mode:'cek',ch:0,hold:4,s:[],f:[]};
BRCH.forEach((b,i)=>$('brch').add(new Option(b.n,i)));
function brPaint(){
  const b=BRCH[br.ch],c=chord([b.r,b.q],0),s=shape(c),fr=s.filter(x=>x>0),E=(c.root+8)%12,A=(c.root+3)%12;
  br.s=s;br.f=fingers(c,s);
  $('brd').innerHTML=dgSvg(c);
  $('brnt').textContent=b.n+' · bentuk '+(E<=A?'E':'A')+' · barre di fret '+Math.min(...fr);
  $('brstr').innerHTML=s.map((f,i)=>`<div class="chip" data-i="${i}">${6-i} · ${TSTR[i].n}${f<0?' ×':''}</div>`).join('');
}
function brBuild(){
  const o=[];
  if(br.mode==='cek'){br.s.forEach((f,i)=>{if(f>=0)o.push({k:'s',i})});o.push({k:'a'},{k:'r'})}
  else{for(let j=0;j<br.hold;j++)o.push({k:j?'h':'a',j});for(let j=0;j<4;j++)o.push({k:'r',j})}
  return o;
}
function brPlay(t,x,d){
  const s=br.s;
  if(x.k==='s'){pluck(t,OPENM[x.i]+s[x.i],.24*vr(.08),Math.max(.5,d*1.6),false);return}
  if(x.k==='r')return;
  const ids=[];s.forEach((f,i)=>{if(f>=0)ids.push(i)});
  const v=x.k==='h'?.16:.2;
  ids.forEach((i,k)=>pluck(t+k*.012,OPENM[i]+s[i],v*(1-k*.04)*vr(.1),Math.max(.5,d*1.1),false));
}
function brSched(){
  const L=br.seq.length,d=60/bpm;
  while(br.next<ctx.currentTime+.12){
    const x=br.seq[br.n%L];
    brPlay(br.next,x,d);
    if(br.click)mtClick(br.next,br.n%4===0?2:1);
    br.q.push({t:br.next,x});
    br.next+=d;br.n++;
  }
}
function brMark(e){
  const n=$('brn'),s=$('brs'),x=e&&e.x,chips=document.querySelectorAll('#brstr .chip');
  chips.forEach(d=>d.classList.remove('on'));
  n.classList.toggle('rest',!x||x.k==='r');
  if(!x){n.textContent='–';s.textContent='';return}
  if(x.k==='s'){
    n.textContent='Senar '+(6-x.i);
    s.textContent='fret '+br.s[x.i]+(br.f[x.i]?' · jari '+br.f[x.i]:'')+' · harus jernih, tanpa “krek” atau mati';
    if(chips[x.i])chips[x.i].classList.add('on');
  }else if(x.k==='a'){
    if(br.mode==='cek'){n.textContent='Semua senar';s.textContent='Strum: semua senar harus bunyi jernih'}
    else{n.textContent='TEKAN';s.textContent='Pasang barre, tahan '+br.hold+' ketukan'}
    chips.forEach(d=>d.classList.add('on'));
  }else if(x.k==='h'){
    n.textContent='TAHAN';s.textContent='Ketukan '+(x.j+1)+' dari '+br.hold+' · jaga tekanan tetap ringan dan rata';
    chips.forEach(d=>d.classList.add('on'));
  }else{
    n.textContent='LEPAS';s.textContent=br.mode==='cek'?'Lepaskan tekanan, rilekskan tangan':'Rilekskan tangan ('+((x.j||0)+1)+'/4), lalu pasang lagi tanpa melihat';
  }
}
function brDraw(){
  if(!br.on)return;
  while(br.q.length&&br.q[0].t<=ctx.currentTime)brMark(br.q.shift());
  requestAnimationFrame(brDraw);
}
function brStart(){
  if(!ctx)init();
  if(playing)stop();
  if(tunerOn)tunerStop();
  mtStop();fgStop();psStop();hpStop();
  ctx.resume();
  br.seq=brBuild();br.on=true;br.n=0;br.q=[];br.next=ctx.currentTime+.1;
  br.timer=setInterval(brSched,25);requestAnimationFrame(brDraw);
  $('brgo').textContent='Hentikan latihan barre';
}
function brStop(){
  if(!br.on)return;
  br.on=false;clearInterval(br.timer);br.q=[];brMark(null);
  $('brgo').textContent='Mulai latihan barre';
}
function brChange(){
  brPaint();
  if(br.on){br.seq=brBuild();br.n=0;br.q=[];br.next=ctx.currentTime+.05;brMark(null)}
}
$('brgo').onclick=()=>br.on?brStop():brStart();
$('brtm').onclick=()=>setBpm(bpm-1);
$('brtp').onclick=()=>setBpm(bpm+1);
$('brch').onchange=e=>{br.ch=+e.target.value;brChange()};
$('brmode').onchange=e=>{br.mode=e.target.value;$('brhw').hidden=br.mode==='cek';brChange()};
$('brhold').onchange=e=>{br.hold=+e.target.value;brChange()};
$('brc').onclick=e=>{br.click=!br.click;e.target.textContent='Klik ketukan: '+(br.click?'nyala':'mati');e.target.classList.toggle('on',br.click)};
brPaint();

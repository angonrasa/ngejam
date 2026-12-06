/* Teman Jamming · mesin audio: mixer, kit drum, bass, pad, hit drum. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---------- audio ---------- */
let ctx,master,noise,roomG,playing=false,step=0,nextT=0,timer,queue=[],bus={};
const MIX={drum:{v:70,m:false},bass:{v:70,m:false},pad:{v:70,m:false},gtr:{v:70,m:false}},MK='tj-mix';
let countOn=true,fillOn=true,gtrOn=false,pickOn=false,pmOn=false,accMode=false,xMode=false,riffOn=false;
const gainOf=k=>MIX[k].m?0:MIX[k].v/70;
function applyMix(k){if(bus[k])bus[k].gain.setTargetAtTime(gainOf(k),ctx.currentTime,.015)}
try{
  const v=JSON.parse(localStorage.getItem(MK)||'null');
  if(v&&typeof v==='object'){
    Object.keys(MIX).forEach(k=>{const x=v[k];if(x&&isFinite(x.v)){MIX[k].v=Math.max(0,Math.min(100,+x.v));MIX[k].m=!!x.m}});
    if(typeof v.countOn==='boolean')countOn=v.countOn;
    if(typeof v.fillOn==='boolean')fillOn=v.fillOn;
    if(typeof v.gtrOn==='boolean')gtrOn=v.gtrOn;
    if(typeof v.pmOn==='boolean')pmOn=v.pmOn;
    if(typeof v.pickOn==='boolean')pickOn=v.pickOn&&!gtrOn;
    if(typeof v.riffOn==='boolean')riffOn=v.riffOn&&!gtrOn&&!pickOn;
    if(v.bl===7||v.bl===10)BL=v.bl;
  }
}catch(e){}
function saveMix(){try{localStorage.setItem(MK,JSON.stringify({drum:MIX.drum,bass:MIX.bass,pad:MIX.pad,gtr:MIX.gtr,countOn,fillOn,gtrOn,pickOn,pmOn,riffOn,bl:BL}))}catch(e){}}
/* graf audio dipakai bersama oleh pemutaran langsung dan ekspor (offline) */
function build(c){
  const comp=c.createDynamicsCompressor(),m=c.createGain(),b={};
  m.gain.value=.9;m.connect(comp);comp.connect(c.destination);
  Object.keys(MIX).forEach(k=>{b[k]=c.createGain();b[k].gain.value=gainOf(k);b[k].connect(m)});
  const L=Math.floor(c.sampleRate*.5),ir=c.createBuffer(2,L,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,2.5)}
  const room=c.createConvolver(),rg=c.createGain();
  room.buffer=ir;rg.gain.value=K().room;
  b.drum.connect(rg);rg.connect(room);room.connect(m);
  const nb=c.createBuffer(1,c.sampleRate,c.sampleRate),d=nb.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  return {m,b,rg,nb};
}
function init(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  const g=build(ctx);master=g.m;bus=g.b;roomG=g.rg;noise=g.nb;
}
function applyKit(){if(roomG&&ctx&&ctx.state!=='closed')try{roomG.gain.setTargetAtTime(K().room,ctx.currentTime,.05)}catch(e){}}
const mf=m=>440*Math.pow(2,(m-69)/12);
const vr=a=>1+(Math.random()*2-1)*a; /* variasi volume tipis supaya tidak kaku */
function osc(t,type,f1,f2,tf,vol,dur){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.detune.value=tune;o.frequency.setValueAtTime(f1,t);
  if(f2!==f1)o.frequency.exponentialRampToValueAtTime(f2,t+tf);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.002);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(bus.drum);o.start(t);o.stop(t+dur+.02);
}
function nz(t,type,f,q,vol,dur){
  const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=noise;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.002);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(fl);fl.connect(g);g.connect(bus.drum);s.start(t,Math.random()*.5);s.stop(t+dur+.02);
}
/* ---------- kit drum per genre (semuanya sintesis, bukan rekaman) ----------
   kick: f1→f2 (Hz), tf waktu turun nada, v volume, d lama, t1/t2 lapisan segitiga, cf/cv ketukan beater
   snare: b nada badan, bv/bd volume+lama badan, nf/nv/nd kawat, hv/hd lapisan atas
   hat: hf/bf filter, v/bv volume, c tertutup, o terbuka (detik)
   tom: s skala nada, m rasio pukulan, v volume, d lama
   crash: f/bf filter, v/bv volume, d/bd lama; room: kadar gema ruang */
const KITS={
 pop:{room:.16,
  kick:{f1:130,f2:48,tf:.09,v:.95,d:.34,t1:95,t2:70,cf:2800,cv:.22},
  snare:{b:215,bv:.4,bd:.12,nf:3200,nv:.45,nd:.2,hv:.2,hd:.14},
  hat:{hf:7500,bf:10000,v:.3,bv:.18,c:.05,o:.28},
  tom:{s:1,m:1.25,v:.8,d:.4},
  crash:{f:3500,v:.3,d:1.4,bf:7000,bv:.25,bd:1}},
 rock:{room:.27,
  kick:{f1:120,f2:50,tf:.1,v:1,d:.4,t1:90,t2:65,cf:3400,cv:.38},
  snare:{b:200,bv:.6,bd:.17,nf:3000,nv:.62,nd:.27,hv:.32,hd:.2},
  hat:{hf:7000,bf:9500,v:.3,bv:.2,c:.06,o:.35},
  tom:{s:.95,m:1.35,v:.95,d:.55},
  crash:{f:3200,v:.38,d:1.9,bf:6500,bv:.3,bd:1.3}},
 grunge:{room:.36,
  kick:{f1:105,f2:40,tf:.12,v:1,d:.52,t1:80,t2:55,cf:1800,cv:.16},
  snare:{b:168,bv:.62,bd:.22,nf:2300,nv:.55,nd:.36,hv:.14,hd:.26},
  hat:{hf:6200,bf:8200,v:.28,bv:.2,c:.1,o:.42},
  tom:{s:.82,m:1.3,v:.95,d:.65},
  crash:{f:2600,v:.42,d:2.4,bf:5200,bv:.34,bd:1.7}},
 dangdut:{room:.07,
  kick:{f1:130,f2:48,tf:.09,v:.95,d:.34,t1:95,t2:70,cf:2800,cv:.22},
  snare:{b:215,bv:.4,bd:.12,nf:3200,nv:.45,nd:.2,hv:.2,hd:.14},
  hat:{hf:5500,bf:8000,v:.24,bv:.16,c:.07,o:.25},
  tom:{s:1,m:1.25,v:.8,d:.4},
  crash:{f:3500,v:.3,d:1.4,bf:7000,bv:.25,bd:1}},
 soft:{room:.2,
  kick:{f1:100,f2:50,tf:.08,v:.7,d:.26,t1:80,t2:62,cf:1600,cv:.1},
  snare:{b:190,bv:.12,bd:.08,nf:5200,nv:.26,nd:.24,hv:.1,hd:.12},
  hat:{hf:8000,bf:10500,v:.18,bv:.12,c:.04,o:.2},
  tom:{s:1.05,m:1.2,v:.6,d:.35},
  crash:{f:4200,v:.2,d:1.2,bf:8000,bv:.15,bd:.9}},
 tight:{room:.09,
  kick:{f1:140,f2:55,tf:.07,v:.9,d:.2,t1:105,t2:75,cf:3200,cv:.26},
  snare:{b:245,bv:.45,bd:.08,nf:3800,nv:.4,nd:.1,hv:.2,hd:.07},
  hat:{hf:8500,bf:11000,v:.3,bv:.18,c:.035,o:.2},
  tom:{s:1.1,m:1.25,v:.8,d:.28},
  crash:{f:3800,v:.3,d:1.1,bf:7500,bv:.22,bd:.8}},
 punk:{room:.1,
  kick:{f1:125,f2:52,tf:.07,v:1,d:.22,t1:95,t2:68,cf:3600,cv:.32},
  snare:{b:230,bv:.55,bd:.1,nf:3400,nv:.6,nd:.2,hv:.35,hd:.14},
  hat:{hf:7200,bf:9800,v:.32,bv:.2,c:.05,o:.3},
  tom:{s:1,m:1.3,v:.9,d:.4},
  crash:{f:3400,v:.4,d:1.5,bf:6800,bv:.3,bd:1.1}},
 metal:{room:.3,
  kick:{f1:150,f2:58,tf:.05,v:1,d:.16,t1:110,t2:80,cf:4200,cv:.45},
  snare:{b:215,bv:.55,bd:.14,nf:3400,nv:.62,nd:.24,hv:.34,hd:.17},
  hat:{hf:7600,bf:10200,v:.3,bv:.2,c:.045,o:.32},
  tom:{s:.95,m:1.3,v:.95,d:.5},
  crash:{f:3000,v:.42,d:2.4,bf:6200,bv:.34,bd:1.6}},
 epic:{room:.38,
  kick:{f1:110,f2:46,tf:.1,v:.85,d:.4,t1:85,t2:60,cf:1900,cv:.14},
  snare:{b:195,bv:.3,bd:.14,nf:3400,nv:.38,nd:.3,hv:.2,hd:.18},
  hat:{hf:8000,bf:10500,v:.2,bv:.13,c:.05,o:.26},
  tom:{s:.9,m:1.25,v:.85,d:.7},
  crash:{f:3200,v:.35,d:2.2,bf:6400,bv:.3,bd:1.5}},
 rebana:{room:.24,
  kick:{f1:100,f2:50,tf:.08,v:.7,d:.26,t1:80,t2:62,cf:1600,cv:.1},
  snare:{b:190,bv:.12,bd:.08,nf:5200,nv:.26,nd:.24,hv:.1,hd:.12},
  hat:{hf:8000,bf:10500,v:.18,bv:.12,c:.04,o:.2},
  tom:{s:1.05,m:1.2,v:.6,d:.35},
  crash:{f:7000,v:.14,d:.4,bf:9500,bv:.1,bd:.35}} /* crash di sini = kerincingan rebana pendek, bukan simbal */
};
const KITOF={pop:'pop',rock:'rock',grunge:'grunge',dangdut:'dangdut',balada:'soft',bossa:'soft',funk:'tight',reggae:'tight',ska:'tight',country:'tight',punk:'punk',slowgrunge:'grunge',unplug:'soft',altrock:'rock',symmetal:'metal',powermetal:'metal',symrock:'epic',symballad:'epic',gothic:'grunge',sholawat:'rebana',hadrah:'rebana',qasidah:'rebana',syahdu:'rebana'};
const K=()=>KITS[KITOF[genEl.value]]||KITS.pop;
function kick(t){
  const k=K().kick,v=vr(.08);
  osc(t,'sine',k.f1,k.f2,k.tf,k.v*v,k.d);      /* badan */
  osc(t,'triangle',k.t1,k.t2,.05,.3*v,.12);    /* supaya terdengar di speaker HP */
  nz(t,'lowpass',k.cf,.7,k.cv*v,.012);         /* ketukan beater */
}
function snare(t){
  const k=K().snare,v=vr(.1);
  osc(t,'sine',k.b,k.b*.86,.03,k.bv*v,k.bd);
  osc(t,'sine',k.b*1.53,k.b*1.4,.03,k.bv*.38*v,k.bd*.7);
  nz(t,'bandpass',k.nf,.5,k.nv*v,k.nd);        /* kawat snare */
  nz(t,'highpass',1800,.7,k.hv*v,k.hd);
}
function hat(t,acc,open){
  const k=K().hat,v=(acc?1:.55)*vr(.15),d=open?k.o:k.c;
  nz(t,'highpass',k.hf,.8,k.v*v,d);
  nz(t,'bandpass',k.bf,1.2,k.bv*v,d*.8);
}
function tom(t,f){
  const k=K().tom,v=vr(.08);
  osc(t,'sine',f*k.s*k.m,f*k.s,.1,k.v*v,k.d);
  nz(t,'bandpass',1500,.8,.15*v,.03);
}
function crash(t){
  const k=K().crash;
  nz(t,'highpass',k.f,.5,k.v,k.d);
  nz(t,'bandpass',k.bf,.8,k.bv,k.bd);
}
function rim(t){
  const v=vr(.1);
  osc(t,'sine',900,760,.01,.35*v,.04);
  nz(t,'bandpass',2000,1.5,.3*v,.04);
}
/* kendang: dung = pukulan tengah (dalam, bergema), tak = tepi kulit (kering, tajam), tung = nada tengah terbuka */
function dung(t){
  const v=vr(.08);
  osc(t,'sine',175,105,.1,.95*v,.36);
  osc(t,'triangle',350,230,.06,.22*v,.15);
  nz(t,'lowpass',1400,.7,.16*v,.03);
}
function tak(t){
  const v=vr(.1);
  osc(t,'sine',520,400,.02,.32*v,.07);
  nz(t,'bandpass',3200,1.2,.42*v,.06);
  nz(t,'highpass',5000,.3,.18*v,.035);
}
function tung(t){
  const v=vr(.08);
  osc(t,'sine',300,240,.05,.6*v,.22);
  osc(t,'sine',600,480,.05,.15*v,.1);
  nz(t,'bandpass',1800,1,.14*v,.03);
}
/* rebana / hadrah (bingkai kulit): dum = pukulan tengah, dalam dan agak bergema + sedikit kerincingan; tek = ketukan jari ringan di tepi; jing = kerincingan logam rebana */
function dum(t){
  const v=vr(.08);
  osc(t,'sine',150,88,.12,.95*v,.45);
  osc(t,'triangle',300,190,.07,.2*v,.2);
  nz(t,'lowpass',1000,.7,.18*v,.04);
  nz(t,'bandpass',6500,.8,.06*v,.18);
}
function tek(t){
  const v=vr(.12);
  osc(t,'sine',760,620,.015,.22*v,.05);
  nz(t,'bandpass',4200,1.4,.3*v,.045);
}
function jing(t){
  const v=vr(.12);
  nz(t,'highpass',7000,.6,.28*v,.22);
  nz(t,'bandpass',9500,2,.14*v,.3);
}
function bass(t,midi,dur){
  const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  o.type='sawtooth';o.detune.value=tune;o.frequency.value=mf(midi);
  f.type='lowpass';f.frequency.value=420;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.55,t+.01);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(f);f.connect(g);g.connect(bus.bass);o.start(t);o.stop(t+dur+.02);
}
function pad(t,c,dur,m){
  m=m||1;
  const base=60+c.root-(c.root>=6?12:0),at=m>1?Math.min(.3,dur/4):.05,v=.07*m;
  c.iv.forEach(x=>{
    for(let k=0;k<(m>1?2:1);k++){ /* genre simfonik: dua lapis sedikit berbeda nada, terdengar seperti ansambel string */
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type='triangle';o.detune.value=tune+(k?9:0);o.frequency.value=mf(base+x);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);
      g.gain.setValueAtTime(v,t+dur-.1);g.gain.linearRampToValueAtTime(0,t+dur);
      o.connect(g);g.connect(bus.pad);o.start(t);o.stop(t+dur+.02);
    }
  });
}
const TOMF={t3:200,t2:150,t1:105};
function click(t,accent){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type='square';o.frequency.value=accent?1900:1300;
  g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+.06);
}
function hit(x,t){
  if(x==='sn')snare(t);else if(x==='rim')rim(t);else if(x==='dung')dung(t);else if(x==='tak')tak(t);else if(x==='tung')tung(t);else if(x==='dum')dum(t);else if(x==='tek')tek(t);else if(x==='jing')jing(t);else if(x in TOMF)tom(t,TOMF[x]);
}

/* Teman Jamming · latihan jari 1-2-3-4 + tangga nada pentatonik. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---- latihan jari 1-2-3-4 (kromatik / spider): nada = senar + fret; jari = fret - fret awal + 1 ---- */
const FGP=[
 {n:'Kromatik 1-2-3-4',o:[0,1,2,3]},
 {n:'Kromatik 1-3-2-4',o:[0,2,1,3]},
 {n:'Kromatik 1-4-2-3',o:[0,3,1,2]},
 {n:'Spider 1-2-3-4 (silang senar)',sp:1}
];
const fg={on:false,n:0,next:0,timer:null,q:[],seq:[],div:1,click:true,pat:0,start:1,dir:0};
FGP.forEach((p,i)=>$('fgpat').add(new Option(p.n,i)));
for(let i=1;i<=9;i++)$('fgfr').add(new Option('Fret '+i,i));
function fgBuild(){
  const P=FGP[fg.pat],s=[];
  if(P.sp){for(let a=0;a<5;a++)s.push({s:a,o:0},{s:a+1,o:1},{s:a,o:2},{s:a+1,o:3})}
  else for(let a=0;a<6;a++)P.o.forEach(o=>s.push({s:a,o}));
  if(fg.dir===1)s.reverse();
  else if(fg.dir===2)s.push(...s.slice(1,-1).reverse());
  return s;
}
function fgPaint(){
  const f=fg.start;
  let h='<span></span>'+[0,1,2,3].map(o=>`<span class="fgh">${f+o}</span>`).join('');
  for(let n=1;n<=6;n++){
    h+=`<span class="fgl">${n}</span>`;
    for(let o=0;o<4;o++)h+=`<span class="fgc" data-s="${6-n}" data-o="${o}">${o+1}</span>`;
  }
  $('fgg').innerHTML=h;
}
function fgMark(x){
  document.querySelectorAll('.fgc').forEach(d=>d.classList.remove('on'));
  if(!x){$('fgn').textContent='–';$('fgs').textContent='';return}
  const d=document.querySelector(`.fgc[data-s="${x.s}"][data-o="${x.o}"]`);
  if(d)d.classList.add('on');
  $('fgn').textContent=x.o+1;
  $('fgs').textContent='Jari '+(x.o+1)+' · senar '+(6-x.s)+' · fret '+(fg.start+x.o);
}
function fgSched(){
  const L=fg.seq.length,d=60/bpm/fg.div;
  while(fg.next<ctx.currentTime+.12){
    const x=fg.seq[fg.n%L];
    pluck(fg.next,OPENM[x.s]+fg.start+x.o,.22*vr(.08),Math.max(.25,d*1.4),false);
    if(fg.click&&fg.n%fg.div===0)mtClick(fg.next,(fg.n/fg.div)%4===0?2:1);
    fg.q.push({t:fg.next,x});
    fg.next+=d;fg.n++;
  }
}
function fgDraw(){
  if(!fg.on)return;
  while(fg.q.length&&fg.q[0].t<=ctx.currentTime)fgMark(fg.q.shift().x);
  requestAnimationFrame(fgDraw);
}
function fgStart(){
  if(!ctx)init();
  if(playing)stop();
  if(tunerOn)tunerStop();
  mtStop();psStop();hpStop();brStop();
  ctx.resume();
  fg.seq=fgBuild();fg.on=true;fg.n=0;fg.q=[];fg.next=ctx.currentTime+.1;
  fg.timer=setInterval(fgSched,25);requestAnimationFrame(fgDraw);
  $('fggo').textContent='Hentikan latihan jari';
}
function fgStop(){
  if(!fg.on)return;
  fg.on=false;clearInterval(fg.timer);fg.q=[];fgMark(null);
  $('fggo').textContent='Mulai latihan jari';
}
function fgChange(){
  fgPaint();
  if(fg.on){fg.seq=fgBuild();fg.n=0;fg.q=[];fg.next=ctx.currentTime+.05;fgMark(null)}
}
$('fggo').onclick=()=>fg.on?fgStop():fgStart();
$('fgtm').onclick=()=>setBpm(bpm-1);
$('fgtp').onclick=()=>setBpm(bpm+1);
$('fgpat').onchange=e=>{fg.pat=+e.target.value;fgChange()};
$('fgfr').onchange=e=>{fg.start=+e.target.value;fgChange()};
$('fgdir').onchange=e=>{fg.dir=+e.target.value;fgChange()};
$('fgdiv').onchange=e=>{fg.div=+e.target.value;fgChange()};
$('fgc').onclick=e=>{fg.click=!fg.click;e.target.textContent='Klik ketukan: '+(fg.click?'nyala':'mati');e.target.classList.toggle('on',fg.click)};
fgPaint();

/* ---- tangga nada pentatonik + diagram fret: 5 posisi (kotak), 2 nada per senar = 12 nada berurutan naik (senar 6 → 1) ---- */
const PSC=[
 {n:'Pentatonik minor',iv:[0,3,5,7,10]},
 {n:'Pentatonik mayor',iv:[0,2,4,7,9]}
];
const ps={on:false,n:0,next:0,timer:null,q:[],seq:[],div:1,click:true,root:9,type:0,pos:0,dir:0,box:null};
NOTES.forEach((n,i)=>$('psroot').add(new Option(n,i)));$('psroot').value=ps.root;
PSC.forEach((p,i)=>$('pstype').add(new Option(p.n,i)));
for(let i=1;i<=5;i++)$('pspos').add(new Option('Posisi '+i,i-1));
/* posisi k mulai dari nada skala ke-k di senar 6 (fret 0–11); tiap senar melanjutkan nada skala berikutnya; kalau ada fret < 0, naik satu oktaf */
function psBuild(){
  const pcs=PSC[ps.type].iv.map(x=>(ps.root+x)%12),tones=[];
  for(let m=40;m<=100;m++)if(pcs.includes(m%12))tones.push(m);
  let p=40+(pcs[ps.pos]-4+12)%12,nt;
  for(let k=0;k<2;k++,p+=12){
    const i0=tones.indexOf(p);
    nt=[];
    for(let s=0;s<6;s++)for(let j=0;j<2;j++){const m=tones[i0+2*s+j];nt.push({s,f:m-OPENM[s],m})}
    if(nt.every(x=>x.f>=0))break;
  }
  return {nt,lo:Math.min(...nt.map(x=>x.f)),hi:Math.max(...nt.map(x=>x.f))};
}
function psPaint(){
  const b=ps.box=psBuild(),pcs=PSC[ps.type].iv.map(x=>(ps.root+x)%12);
  let h='<span></span>'+[0,1,2,3,4].map(c=>`<span class="psh">${b.lo+c}</span>`).join('');
  for(let n=1;n<=6;n++){
    h+=`<span class="psl">${n}</span>`;
    for(let c=0;c<5;c++){
      const x=b.nt.find(y=>y.s===6-n&&y.f===b.lo+c);
      h+=x?`<span class="psc${x.m%12===ps.root?' r':''}" data-s="${x.s}" data-f="${x.f}">${NOTES[x.m%12]}</span>`:'<span class="psc e">·</span>';
    }
  }
  $('psg').innerHTML=h;
  $('psnt').textContent=NOTES[ps.root]+' '+PSC[ps.type].n.toLowerCase()+': '+pcs.map(p=>NOTES[p]).join(' · ')+' — posisi '+(ps.pos+1)+', fret '+b.lo+'–'+b.hi;
}
function psSeq(){
  const s=ps.box.nt.slice();
  if(ps.dir===1)s.reverse();
  else if(ps.dir===2)s.push(...s.slice(1,-1).reverse());
  return s;
}
function psMark(x){
  document.querySelectorAll('.psc').forEach(d=>d.classList.remove('on'));
  if(!x){$('psn').textContent='–';$('pss').textContent='';return}
  const d=document.querySelector(`.psc[data-s="${x.s}"][data-f="${x.f}"]`);
  if(d)d.classList.add('on');
  $('psn').textContent=NOTES[x.m%12];
  $('pss').textContent='Senar '+(6-x.s)+' · fret '+x.f+(x.m%12===ps.root?' · nada dasar':'');
}
function psSched(){
  const L=ps.seq.length,d=60/bpm/ps.div;
  while(ps.next<ctx.currentTime+.12){
    const x=ps.seq[ps.n%L];
    pluck(ps.next,x.m,.22*vr(.08),Math.max(.25,d*1.4),false);
    if(ps.click&&ps.n%ps.div===0)mtClick(ps.next,(ps.n/ps.div)%4===0?2:1);
    ps.q.push({t:ps.next,x});
    ps.next+=d;ps.n++;
  }
}
function psDraw(){
  if(!ps.on)return;
  while(ps.q.length&&ps.q[0].t<=ctx.currentTime)psMark(ps.q.shift().x);
  requestAnimationFrame(psDraw);
}
function psStart(){
  if(!ctx)init();
  if(playing)stop();
  if(tunerOn)tunerStop();
  mtStop();fgStop();hpStop();brStop();
  ctx.resume();
  ps.seq=psSeq();ps.on=true;ps.n=0;ps.q=[];ps.next=ctx.currentTime+.1;
  ps.timer=setInterval(psSched,25);requestAnimationFrame(psDraw);
  $('psgo').textContent='Hentikan tangga nada';
}
function psStop(){
  if(!ps.on)return;
  ps.on=false;clearInterval(ps.timer);ps.q=[];psMark(null);
  $('psgo').textContent='Mainkan tangga nada';
}
function psChange(){
  psPaint();
  if(ps.on){ps.seq=psSeq();ps.n=0;ps.q=[];ps.next=ctx.currentTime+.05;psMark(null)}
}
$('psgo').onclick=()=>ps.on?psStop():psStart();
$('pstm').onclick=()=>setBpm(bpm-1);
$('pstp').onclick=()=>setBpm(bpm+1);
$('psroot').onchange=e=>{ps.root=+e.target.value;psChange()};
$('pstype').onchange=e=>{ps.type=+e.target.value;psChange()};
$('pspos').onchange=e=>{ps.pos=+e.target.value;psChange()};
$('psdir').onchange=e=>{ps.dir=+e.target.value;psChange()};
$('psdiv').onchange=e=>{ps.div=+e.target.value;psChange()};
$('psclk').onclick=e=>{ps.click=!ps.click;e.target.textContent='Klik ketukan: '+(ps.click?'nyala':'mati');e.target.classList.toggle('on',ps.click)};
psPaint();

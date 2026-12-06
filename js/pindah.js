/* Teman Jamming · latihan pindah chord. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---- latihan pindah chord: dua chord bergantian, tempo naik otomatis ---- */
const tr={on:false,from:60,to:100,every:4,na:'',nb:'',bak:null};
const trA=$('trA'),trB=$('trB');
const chordFrom=v=>{const p=v.split('|');return {root:+p[0],q:p[1]}};
function buildTr(){
  const basic=['C','D','E','G','A','Am','Dm','Em'];
  const opt=n=>{const m=n.endsWith('m');return new Option(n,NOTES.indexOf(m?n.slice(0,-1):n)+'|'+(m?'m':''))};
  const rest=[];NOTES.forEach(n=>{rest.push(n);rest.push(n+'m')});
  [trA,trB].forEach(sel=>{
    const g1=document.createElement('optgroup');g1.label='Chord dasar';
    basic.forEach(n=>g1.appendChild(opt(n)));
    const g2=document.createElement('optgroup');g2.label='Chord lain (barre)';
    rest.filter(n=>!basic.includes(n)).forEach(n=>g2.appendChild(opt(n)));
    sel.appendChild(g1);sel.appendChild(g2);
  });
  trA.value='7|';trB.value='0|'; /* G ⇄ C */
  paintTr();
}
function paintTr(){
  $('trx').hidden=!tr.on;
  $('trgo').textContent=tr.on?'Terapkan ulang & mulai':'Mulai latihan';
}
$('trf').oninput=e=>{
  const v=+e.target.value;$('trfv').textContent=v+' BPM';
  if(+$('trt').value<v){$('trt').value=v;$('trtv').textContent=v+' BPM'}
};
$('trt').oninput=e=>{
  const v=+e.target.value;$('trtv').textContent=v+' BPM';
  if(+$('trf').value>v){$('trf').value=v;$('trfv').textContent=v+' BPM'}
};
function trStatus(bar){
  const e=$('trst');
  if(!tr.on){e.hidden=true;return}
  const L=Math.max(seq.length*barsPer,1),loop=bar>=0?Math.floor(bar/L)+1:1;
  e.hidden=false;
  e.innerHTML=`Latihan <b>${esc(tr.na)} ⇄ ${esc(tr.nb)}</b> · putaran ${loop} · <b>${bpm} BPM</b>`+(bpm>=tr.to?' · target tercapai ✓':' → target '+tr.to);
}
function trTick(bar){
  if(!tr.on)return;
  const L=seq.length*barsPer;
  if(L>0&&bar>0&&bar%L===0&&(bar/L)%tr.every===0&&bpm<tr.to)setBpm(Math.min(tr.to,bpm+5));
  trStatus(bar);
}
function trOff(restore,quiet){
  if(!tr.on)return;
  tr.on=false;
  if(restore&&tr.bak){
    const b=tr.bak;
    seq.length=0;b.seq.forEach(d=>seq.push(d));
    progEl.value=b.prog;setBpm(b.bpm);barsPer=b.barsPer;capo=b.capo;capoEl.value=capo;
    syncToggles();lastBar=-1;renderBuilder();renderStatic();
  }
  tr.bak=null;paintTr();$('trst').hidden=true;
  if(quiet)toast('Mode latihan dimatikan');
}
$('trgo').onclick=()=>{
  if(trA.value===trB.value){toast('Pilih dua chord yang berbeda');return}
  const A=chordFrom(trA.value),B=chordFrom(trB.value),k=+keyEl.value;
  if(!tr.on)tr.bak={seq:seq.map(cp),prog:progEl.value,bpm,barsPer,capo};
  tr.from=+$('trf').value;tr.to=Math.max(+$('trt').value,tr.from);tr.every=+$('tre').value;
  tr.na=trA.selectedOptions[0].text;tr.nb=trB.selectedOptions[0].text;tr.on=true;
  forceGuitar();
  capo=0;capoEl.value=0;
  barsPer=+$('trb').value;syncToggles();
  seq.length=0;seq.push([(A.root-k+12)%12,A.q],[(B.root-k+12)%12,B.q]);
  seqChanged(true);
  paintTr();closeSheet();
  if(playing)stop();
  start();trStatus(-1);
};
$('trx').onclick=()=>{trOff(true,true)};

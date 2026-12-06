/* Teman Jamming · mesin riff. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---- mesin riff: langkah per 8th note, tiap langkah = daftar nada [indeks senar 0=senar 6, fret] + palm mute; dimainkan di play() lewat pluck() ---- */
const RFK='tj-riff';
const RFP=[
 {n:'Chugging 8th',s:['6:0','m6:0','m6:0','m6:0','6:0','m6:0','m6:0','m6:0']},
 {n:'Power chord bergerak',s:['6:0 5:2','','m6:0','','6:3 5:5','','6:5 5:7','m6:5']},
 {n:'Oktaf',s:['6:0','','4:2','','6:0','','4:2','']},
 {n:'Pentatonik naik (Em)',s:['6:0','6:3','5:0','5:2','4:0','4:2','3:0','3:2']},
 /* gaya grunge: riff orisinal; d = dinamika per bar (0 pelan, 1 normal, 2 keras) */
 {n:'Grunge: pelan–keras (4 bar)',d:[0,0,2,2],s:[
  'm6:0','m6:0','','m6:0','m6:3','','m6:0','m6:0',
  'm6:0','m6:0','','m6:0','m6:5','','m6:3','m6:2',
  '6:0 5:2','','6:0 5:2','6:0 5:2','6:3 5:5','','6:3 5:5','',
  '6:5 5:7','','6:5 5:7','6:3 5:5','6:0 5:2','','6:0 5:2','']},
 {n:'Grunge: power chord keras',d:[2],s:['6:0 5:2 4:2','','6:0 5:2 4:2','','6:0 5:2 4:2','','6:0 5:2 4:2','6:0 5:2 4:2']},
 {n:'Grunge: kromatik melata',d:[1],s:['6:0','','6:1','6:2','','6:2','6:1','6:0']},
 {n:'Grunge: sludge berat',d:[2],s:['6:0 5:2','','','6:0 5:2','','m6:0','m6:0','m6:0']},
 {n:'Punk 8th downstroke',d:[2],s:['6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2']}
 ,
 /* gaya hard rock: riff orisinal; awalan di notasi: h = hammer-on, p = pull-off, / = slide (menyambung ke nada ketukan sebelumnya di senar yang sama) */
 {n:'Hard rock: pentatonik blues (2 bar)',d:[1,1],s:[
  '6:0','','6:3','6:0','5:0','5:1','h5:2','',
  '4:2','p4:0','','5:2','5:0','','6:3','6:0']},
 {n:'Hard rock: slide power chord',d:[1],s:['6:0 5:2','','6:0 5:2','','6:3 5:5','/6:5 5:7','','6:0 5:2']},
 {n:'Hard rock: intro arpeggio (Em–A)',d:[0,0],s:[
  '5:2','4:2','3:0','2:0','1:0','2:0','3:0','4:2',
  '5:0','4:2','3:2','2:2','1:0','2:2','3:2','4:2']},
 {n:'Hard rock: boogie slide',d:[1],s:['6:0','6:0','','6:3','/6:5','','6:3','6:0']},
 /* gaya prog metal: m = langkah 8th per bar (7 = 7/8, dihitung 2+2+3; 10 = 5/4); memilih contoh otomatis mengubah birama seluruh lagu */
 {n:'Prog: 7/8 chugging (2 bar)',m:7,d:[1,1],s:[
  '6:0 5:2','m6:0','6:0 5:2','m6:0','6:3 5:5','m6:3','m6:3',
  '6:0 5:2','m6:0','6:0 5:2','m6:0','6:5 5:7','m6:5','m6:3']},
 {n:'Prog: 7/8 pentatonik (2 bar)',m:7,d:[1,1],s:[
  '6:0','6:3','5:0','5:2','4:0','h4:2','3:0',
  '3:2','3:0','4:2','p4:0','5:2','5:0','6:3']},
 {n:'Prog: 7/8 arpeggio bersih',m:7,d:[0],s:['5:2','4:2','3:0','2:0','3:0','4:2','5:2']},
 {n:'Prog: 5/4 chugging',m:10,d:[2],s:['6:0 5:2','m6:0','m6:0','m6:0','6:3','m6:3','6:5 5:7','m6:5','m6:5','']},
 {n:'Prog: 5/4 lari pentatonik',m:10,d:[1],s:['6:0','6:3','5:0','5:2','4:0','4:2','3:0','3:2','4:2','4:0']},
 /* gaya metal simfonik: x = grid 16 ketukan (16 langkah per bar, hanya 4/4); gallop = 8th + dua 16th palm mute per ketukan (langkah 1, 3, 4 dari tiap 4) */
 {n:'Metal simfonik: gallop palm mute',x:1,d:[1],s:[
  'm6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0']},
 {n:'Metal simfonik: gallop + power chord (2 bar)',x:1,d:[1,2],s:[
  'm6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0','6:0 5:2','','','6:0 5:2',
  'm6:3','','m6:3','m6:3','m6:3','','m6:3','m6:3','m6:5','','m6:5','m6:5','6:7 5:9','','6:5 5:7','6:3 5:5']},
 {n:'Metal simfonik: chugging 16th',x:1,d:[2],s:[
  '6:0','m6:0','m6:0','m6:0','6:0','m6:0','m6:0','m6:0','6:0','m6:0','m6:0','m6:0','6:0','m6:0','m6:0','m6:0']},
 {n:'Metal simfonik: minor harmonik naik–turun (2 bar)',x:1,d:[1,1],s:[
  '6:0','6:2','6:3','6:5','5:2','5:3','5:6','5:7','4:4','4:5','4:7','4:9','4:10','3:8','3:9','2:8',
  '3:9','3:8','4:10','4:9','4:7','4:5','4:4','5:7','5:6','5:3','5:2','6:5','6:3','6:2','6:0','m6:0']},
 {n:'Metal simfonik: gallop Em–C–D–Em (4 bar)',x:1,d:[1,1,1,2],s:[
  'm6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0',
  'm6:8','','m6:8','m6:8','m6:8','','m6:8','m6:8','m6:8','','m6:8','m6:8','m6:8','','m6:8','m6:8',
  'm6:10','','m6:10','m6:10','m6:10','','m6:10','m6:10','m6:10','','m6:10','m6:10','m6:10','','m6:10','m6:10',
  'm6:0','','m6:0','m6:0','m6:0','','m6:0','m6:0','6:0 5:2','','','6:0 5:2','6:0 5:2','','6:0 5:2','']},
 /* gaya klasik rock dan pop-punk: riff orisinal, 8th note biasa (4/4) */
 {n:'Klasik rock: boogie 5–6',d:[1],s:['6:0 5:2','6:0 5:2','6:0 5:4','6:0 5:4','6:0 5:2','6:0 5:2','6:0 5:4','6:0 5:4']},
 {n:'Klasik rock: riff pentatonik (2 bar)',d:[1,1],s:[
  '6:0','','6:3','','6:5','6:3','6:0','',
  '5:2','','5:0','','6:3','','6:0','m6:0']},
 {n:'Klasik rock: power chord sinkop',d:[2],s:['6:0 5:2 4:2','','','6:0 5:2 4:2','','','6:3 5:5 4:5','6:0 5:2 4:2']},
 {n:'Klasik rock: hammer-on blues',d:[1],s:['5:0','h5:2','','5:0','4:0','h4:2','','m6:0']},
 {n:'Pop-punk: power chord palm mute',d:[2],s:['6:0 5:2','m6:0 5:2','m6:0 5:2','m6:0 5:2','6:0 5:2','m6:0 5:2','m6:0 5:2','m6:0 5:2']},
 {n:'Pop-punk: stop-start',d:[2],s:['6:0 5:2','','6:0 5:2','m6:0 5:2','','6:0 5:2','m6:0 5:2','']},
 {n:'Pop-punk: palm mute + hook (2 bar)',d:[1,1],s:[
  'm6:0','m6:0','m6:0','m6:0','m6:0','3:0','2:0','3:0',
  'm6:0','m6:0','m6:0','m6:0','m6:0','3:2','3:0','4:2']},
 {n:'Pop-punk: off-beat',d:[1],s:['','6:0 5:2','','6:0 5:2','','6:0 5:2','','6:0 5:2']},
 {n:'Pop-punk: pelan–keras (4 bar)',d:[0,0,1,2],s:[
  'm6:0','m6:0','m6:0','m6:0','m6:0','m6:0','m6:0','m6:0',
  'm6:0','m6:0','m6:0','m6:0','m6:0','m6:0','m6:0','m6:0',
  '6:0 5:2','','6:0 5:2','6:0 5:2','','6:0 5:2','6:0 5:2','',
  '6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2','6:0 5:2']}
];
const RFD=[.55,1,1.4],RFDN=['pelan','normal','keras'];
/* notasi contoh: "senar:fret" dipisah spasi, awalan m = palm mute, '' = diam */
const rfParse=a=>a.map(x=>{
  const pm=x[0]==='m';let t=(pm?x.slice(1):x).trim(),tk='';
  if(/^[hp/]/.test(t)){tk=t[0]==='/'?'s':t[0];t=t.slice(1).trim()}
  return {pm,t:tk,n:t?t.split(/\s+/).map(q=>{const p=q.split(':');return [6-(+p[0]),+p[1]]}).sort((a,b)=>a[0]-b[0]):[]};
});
const RFT=['','h','p','s'],RFTN={'':'tidak ada',h:'hammer-on',p:'pull-off',s:'slide'};
const rfEmpty=n=>Array.from({length:n},()=>({pm:false,t:'',n:[]}));
/* ubah jumlah langkah per bar (m0 → m1): potong atau tambah langkah kosong di akhir tiap bar */
const rfFit=(st,bars,m0,m1)=>{const o=[];for(let b=0;b<bars;b++)o.push(...st.slice(b*m0,b*m0+Math.min(m0,m1)),...rfEmpty(Math.max(0,m1-m0)));return o};
let riff={r0:4,bars:1,follow:true,x16:false,dyn:[1],steps:rfParse(RFP[1].s)},rfBar=0,rfSel=null,rfAdv=true,riffCur=0,rfTk=false,rfHalf=0;
const RL=()=>riff.x16?16:BL; /* langkah riff per bar: 16 kalau grid 16 ketukan (hanya 4/4), selain itu = BL */
const rfTo16=st=>st.flatMap(x=>[x,{pm:false,t:'',n:[]}]),rfTo8=st=>st.filter((x,i)=>i%2===0);
try{
  const v=JSON.parse(localStorage.getItem(RFK)||'null');
  if(v&&typeof v==='object'&&[1,2,4].includes(v.bars)&&Array.isArray(v.steps)&&v.steps.length===(v.x16&&v.m!==7&&v.m!==10?16:v.m===7||v.m===10?v.m:8)*v.bars&&v.steps.every(x=>x&&Array.isArray(x.n)&&x.n.every(o=>Array.isArray(o)&&Number.isInteger(o[0])&&o[0]>=0&&o[0]<=5&&Number.isInteger(o[1])&&o[1]>=0&&o[1]<=24))){
    riff.bars=v.bars;riff.x16=!!v.x16&&v.m!==7&&v.m!==10;
    riff.dyn=Array.isArray(v.dyn)&&v.dyn.length===v.bars&&v.dyn.every(d=>d===0||d===1||d===2)?v.dyn.slice():Array(v.bars).fill(1);
    riff.steps=v.steps.map(x=>({pm:!!x.pm,t:RFT.includes(x.t)?x.t:'',n:x.n.map(o=>[o[0],o[1]]).sort((a,b)=>a[0]-b[0])}));
    if(Number.isInteger(v.r0)&&v.r0>=0&&v.r0<=11)riff.r0=v.r0;
    if(typeof v.follow==='boolean')riff.follow=v.follow;
    if(typeof v.adv==='boolean')rfAdv=v.adv;
  }
}catch(e){}
if(riff.x16&&BL!==8){riff.steps=rfTo8(riff.steps);riff.x16=false}
if(riff.steps.length!==RL()*riff.bars)riff.steps=rfFit(riff.steps,riff.bars,riff.steps.length/riff.bars,RL());
function saveRiff(){try{localStorage.setItem(RFK,JSON.stringify({r0:riff.r0,bars:riff.bars,follow:riff.follow,adv:rfAdv,dyn:riff.dyn,m:BL,x16:riff.x16,steps:riff.steps}))}catch(e){}}
/* geser fret: ke akar chord yang jalan (Ikuti chord) atau ke kunci; naik satu oktaf ke bawah kalau terlalu tinggi dan masih muat */
function riffShift(c){
  const tgt=riff.follow?c.root:+keyEl.value;
  let sh=(tgt-riff.r0+12)%12,lo=99,hi=0;
  riff.steps.forEach(x=>x.n.forEach(o=>{lo=Math.min(lo,o[1]);hi=Math.max(hi,o[1])}));
  if(lo<99&&(sh>6||hi+sh>17)&&lo+sh-12>=0)sh-=12;
  return sh;
}
/* teknik (t = h/p/s) di sebuah langkah = nada itu disambung dari nada ketukan sebelumnya di senar yang sama (satu bunyi lewat legato(), tanpa dipetik ulang) */
/* n = nomor 8th note. Grid 16 ketukan: tiap 8th memainkan dua langkah (t dan t+sd/2); selain itu satu langkah */
function riffPlay(n,t,c,sd){
  const L=riff.steps.length;
  if(riff.x16){const i=(n*2)%L;riffStep(i,t,c,sd/2,n===0);riffStep(i+1,t+sd/2,c,sd/2,false)}
  else riffStep(n%L,t,c,sd,n===0);
}
/* i = indeks langkah, sd = lama satu langkah (detik), first = langkah paling awal pemutaran */
function riffStep(i,t,c,sd,first){
  const L=riff.steps.length,x=riff.steps[i];
  if(!x||!x.n.length)return;
  const at=j=>riff.steps[((j%L)+L)%L];
  const sh=riffShift(c),pm=x.pm,dur=pm?.16:Math.min(1.5,sd*2.2),dv=RFD[riff.dyn[Math.floor(i/RL())]]??1;
  x.n.forEach((o,k)=>{
    const s=o[0],vol=(s<3?.2:.16)*vr(.1)*(pm?1.15:1)*dv,m0=OPENM[s]+o[1]+sh;
    /* nada penyambung dimainkan oleh nada sebelumnya (kecuali di ketukan pertama putaran pertama) */
    if(x.t&&!first&&at(i-1).n.some(q=>q[0]===s))return;
    const chain=[{m:m0,u:0}];
    for(let j=1;j<L;j++){
      const y=at(i+j),q=y.t&&y.n.find(z=>z[0]===s);
      if(!q)break;
      const u=j*sd;
      chain.push({m:OPENM[s]+q[1]+sh,u,k:y.t,g:y.t==='s'?u-Math.min(sd*.7,.2):0});
    }
    if(chain.length>1)legato(t+k*.005,chain,vol,(chain.length-1)*sd+dur);
    else pluck(t+k*.005,m0,vol,dur,pm);
  });
}
const RFCS={16:['1','e','&','a','2','e','&','a','3','e','&','a','4','e','&','a'],8:['1','&','2','&','3','&','4','&'],7:['1','2','1','2','1','2','3'],10:['1','&','2','&','3','&','4','&','5','&']}; /* label ketukan per birama (7/8 dihitung 12-12-123) */
function paintRf(){
  const on=(id,t,v)=>{const b=$(id);b.textContent=t+': '+(v?'nyala':'mati');b.classList.toggle('on',v)};
  const R=RL(),x16=R===16,W=x16?8:R,c0=x16?rfHalf*8:0,LB=x16?RFCS[16]:RFCS[BL];
  on('rffol','Ikuti chord',riff.follow);on('rfadv','Maju otomatis',rfAdv);on('rfx16','Grid 16 ketukan (gallop)',x16);
  $('rfbars').value=riff.bars;$('rfroot').value=riff.r0;$('rfmet').value=BL;$('rfg').className='pkg'+(BL!==8?' m'+BL:'');
  document.querySelectorAll('#rfdyn button').forEach(b=>b.classList.toggle('on',+b.dataset.d===riff.dyn[rfBar]));
  $('rfbt').hidden=riff.bars<2;$('rfcp').hidden=riff.bars<2;
  $('rfbt').innerHTML=Array.from({length:riff.bars},(_,i)=>`<button data-b="${i}"${i===rfBar?' class="on"':''}>Bar ${i+1}${riff.dyn[i]!==1?' · '+RFDN[riff.dyn[i]]:''}</button>`).join('');
  $('rfhf').hidden=!x16;
  document.querySelectorAll('#rfhf button').forEach(b=>b.classList.toggle('on',+b.dataset.h===rfHalf));
  let h='<span></span>'+LB.slice(c0,c0+W).map(x=>`<span class="pkc">${x}</span>`).join('')+'<span class="pkl">PM</span>';
  for(let k=0;k<W;k++){const c=c0+k,st=riff.steps[rfBar*R+c];h+=`<button class="rfm${st.pm?' f':''}" data-c="${c}" aria-label="Palm mute, ketukan ${LB[c]}: ${st.pm?'nyala':'mati'}">${st.pm?'PM':''}</button>`}
  const tkOn=rfTk||riff.steps.some(x=>x.t);
  if(tkOn){
    h+='<span class="pkl">Tk</span>';
    for(let k=0;k<W;k++){const c=c0+k,st=riff.steps[rfBar*R+c];h+=`<button class="rft${st.t?' f':''}" data-c="${c}" aria-label="Teknik, ketukan ${LB[c]}: ${RFTN[st.t||'']}">${st.t==='s'?'/':st.t||''}</button>`}
  }
  $('rftk').textContent='Teknik hammer / pull-off / slide: '+(tkOn?'nyala':'mati');$('rftk').classList.toggle('on',tkOn);
  for(let n=1;n<=6;n++){
    const si=6-n;
    h+=`<span class="pkl">${n}<small>${PKN[n-1]}</small></span>`;
    for(let k=0;k<W;k++){
      const c=c0+k,o=riff.steps[rfBar*R+c].n.find(q=>q[0]===si),sel=rfSel&&rfSel.c===c&&rfSel.s===si;
      h+=`<button class="rfc${o?' f':''}${sel?' sel':''}" data-c="${c}" data-s="${si}" aria-label="Senar ${n}, ketukan ${LB[c]}: ${o?'fret '+o[1]:'kosong'}">${o?o[1]:''}</button>`;
    }
  }
  $('rfg').innerHTML=h;
  $('rfsel').textContent=rfSel?'Dipilih: senar '+(6-rfSel.s)+', ketukan '+LB[rfSel.c]+' (bar '+(rfBar+1)+'). Ketuk nomor fret di bawah.':'Ketuk kotak untuk memilih, lalu ketuk nomor fret.';
  paintGMode();
  if(riffOn)paintStrumRow();
}
/* grid 16 ketukan (1 e & a): tiap langkah 8th dibagi dua. Hanya 4/4. Kembali ke 8 membuang langkah “e” dan “a” */
function rfSet16(on,quiet){
  if(on===riff.x16)return;
  if(on&&BL!==8){toast('Grid 16 ketukan hanya untuk birama 4/4');return}
  if(on){
    if(!quiet&&riff.steps.some(x=>x.t))toast('Teknik h / p / slide perlu dipasang ulang di grid 16');
    riff.steps=rfTo16(riff.steps);
  }else{
    if(!quiet&&riff.steps.some((x,i)=>i%2&&(x.n.length||x.pm||x.t)))toast('Ketukan “e” dan “a” dibuang saat kembali ke 8 ketukan');
    riff.steps=rfTo8(riff.steps);
  }
  riff.x16=on;rfSel=null;rfHalf=0;
  if(!quiet){paintRf();saveRiff()}
}
function setMeter(m,keep){
  if(m===BL)return;
  const was=playing&&!keep;
  if(was)stop();
  rfSet16(false,true);
  riff.steps=rfFit(riff.steps,riff.bars,BL,m);BL=m;rfSel=null;lastBar=-1;
  renderDots();updSum();paintRf();saveMix();saveRiff();
  if(was)start();
}
function rfApply(p){
  const m=p.m||8,was=playing&&m!==BL;
  if(was)stop();
  setMeter(m,true);
  riff.x16=!!p.x&&BL===8;rfHalf=0;
  riff.r0=4;riff.steps=rfParse(p.s);riff.bars=p.s.length/RL();riff.dyn=p.d?p.d.slice():Array(riff.bars).fill(1);
  rfBar=0;rfSel=null;paintRf();saveRiff();
  if(was)start();
}
$('rfkp').innerHTML=Array.from({length:16},(_,i)=>`<button data-f="${i}">${i}</button>`).join('')+'<button data-f="-1" aria-label="Hapus nada">✕</button>';
NOTES.forEach((n,i)=>$('rfroot').add(new Option(n,i)));
/* contoh riff dikelompokkan lewat awalan nama sebelum “:” (tanpa awalan = Dasar) */
const RFGN={'Grunge':'Grunge','Hard rock':'Hard rock','Prog':'Prog metal (ritme ganjil)','Metal simfonik':'Metal simfonik (grid 16 ketukan)'},rfGrp=[];
RFP.forEach((p,i)=>{
  const j=p.n.indexOf(':'),k=j<0?'Dasar':(RFGN[p.n.slice(0,j)]||p.n.slice(0,j));
  let g=rfGrp.find(x=>x.k===k);if(!g)rfGrp.push(g={k,a:[]});
  g.a.push([i,j<0?p.n:p.n.slice(j+1).trim()]);
});
$('rfpre').innerHTML=rfGrp.map(g=>`<div class="cap">${g.k}</div><div class="pre">${g.a.map(([i,n])=>`<button data-p="${i}">${n}</button>`).join('')}</div>`).join('');
$('rfg').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const c=+b.dataset.c;
  if(b.classList.contains('rfm')){const st=riff.steps[rfBar*RL()+c];st.pm=!st.pm}
  else if(b.classList.contains('rft')){const st=riff.steps[rfBar*RL()+c];st.t=RFT[(RFT.indexOf(st.t||'')+1)%RFT.length]}
  else rfSel={c,s:+b.dataset.s};
  paintRf();saveRiff();
};
$('rfkp').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(!rfSel){toast('Pilih kotak dulu');return}
  const f=+b.dataset.f,st=riff.steps[rfBar*RL()+rfSel.c];
  st.n=st.n.filter(o=>o[0]!==rfSel.s);
  if(f>=0){
    st.n.push([rfSel.s,f]);st.n.sort((a,b)=>a[0]-b[0]);
    if(!playing){if(!ctx)init();ctx.resume();pluck(ctx.currentTime+.02,OPENM[rfSel.s]+f,.24,.9,false)}
  }
  if(rfAdv&&rfSel.c<RL()-1){rfSel={c:rfSel.c+1,s:rfSel.s};if(riff.x16)rfHalf=rfSel.c>=8?1:0}
  paintRf();saveRiff();
};
$('rftk').onclick=()=>{
  if(riff.steps.some(x=>x.t)){toast('Masih ada teknik di riff: hapus dulu');return}
  rfTk=!rfTk;paintRf();
};
$('rfdyn').onclick=e=>{const b=e.target.closest('button');if(!b)return;riff.dyn[rfBar]=+b.dataset.d;paintRf();saveRiff()};
$('rfhf').onclick=e=>{const b=e.target.closest('button');if(!b)return;rfHalf=+b.dataset.h;rfSel=null;paintRf()};
$('rfx16').onclick=()=>rfSet16(!riff.x16);
$('rfbt').onclick=e=>{const b=e.target.closest('button');if(!b)return;rfBar=+b.dataset.b;paintRf()};
$('rfpre').onclick=e=>{const b=e.target.closest('button');if(!b)return;rfApply(RFP[+b.dataset.p])};
$('rffol').onclick=()=>{riff.follow=!riff.follow;paintRf();saveRiff()};
$('rfadv').onclick=()=>{rfAdv=!rfAdv;paintRf();saveRiff()};
$('rfcp').onclick=()=>{
  const R=RL(),src=riff.steps.slice(rfBar*R,rfBar*R+R);
  for(let b=0;b<riff.bars;b++)if(b!==rfBar)src.forEach((x,i)=>{riff.steps[b*R+i]={pm:x.pm,t:x.t||'',n:x.n.map(o=>[o[0],o[1]])}});
  paintRf();saveRiff();toast('Bar '+(rfBar+1)+' disalin ke semua bar');
};
$('rfbars').onchange=e=>{
  const b=+e.target.value,L=b*RL();
  if(L>riff.steps.length)riff.steps.push(...rfEmpty(L-riff.steps.length));else riff.steps.length=L;
  if(b>riff.dyn.length)riff.dyn.push(...Array(b-riff.dyn.length).fill(1));else riff.dyn.length=b;
  riff.bars=b;rfBar=Math.min(rfBar,b-1);rfSel=null;paintRf();saveRiff();
};
$('rfmet').onchange=e=>setMeter(+e.target.value);
$('rfroot').onchange=e=>{riff.r0=+e.target.value;saveRiff()};
$('rfclr').onclick=()=>{riff.steps=rfEmpty(riff.bars*RL());rfSel=null;paintRf();saveRiff()};
paintRf();

/* Teman Jamming · latihan telinga + catatan latihan harian & streak. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---- latihan telinga: tebak jenis chord / chord dalam kunci / nada; kunci acak tiap soal, bunyi lewat pluck(), tanpa state tersimpan ---- */
const EA_SOL=['do','re','mi','fa','sol','la','si'],EA_ROM=['I','ii','iii','IV','V','vi','vii°'];
const EA_QN={'':'Mayor','m':'Minor','5':'Power (5)','dim':'Dim'};
const EA_LV={q:[['','m'],['','m','5'],['','m','5','dim']],d:[[0,3,4],[0,3,4,5],[0,1,2,3,4,5,6]],n:[[0,2,4],[0,1,2,4,5],[0,1,2,3,4,5,6]]};
const EA_CAP={q:'Dengarkan satu chord, lalu tebak jenisnya. Nada dasar acak tiap soal.',d:'Kamu dengar chord I (“rumah”) lalu satu chord lain di kunci yang sama. Tebak derajatnya.',n:'Kamu dengar nada do (nada rumah) lalu satu nada di tangga nada mayor. Tebak nada keberapa.'};
const EA_TIP={
 q:{'':'Mayor terdengar terang dan mantap.','m':'Minor terdengar sendu dan murung.','5':'Power chord (5) tidak terang dan tidak sendu: kosong dan kuat, tanpa nada ketiga.','dim':'Diminished terdengar tegang dan tidak stabil, seperti ingin bergerak.'},
 d:['I: “rumah”, tenang dan terasa selesai.','ii: lembut, sering menuju V.','iii: samar, jarang jadi pusat.','IV: lapang dan terbuka, menjauh dari rumah.','V: menggantung, ingin pulang ke I.','vi: sendu, seperti versi minor dari rumah.','vii°: tegang, ingin naik ke I.'],
 n:['do: nada rumah, paling stabil.','re: menggantung, ingin turun ke do atau naik ke mi.','mi: terang dan tenang.','fa: cenderung turun ke mi.','sol: kuat dan stabil.','la: sendu, seperti nada rumah versi minor.','si: tegang, ingin naik ke do.']
};
const ea={mode:'q',lvl:0,q:null,locked:false,right:0,total:0,streak:0,best:0,opts:[]};
const eaLab=v=>ea.mode==='q'?EA_QN[v]:ea.mode==='d'?EA_ROM[v]:EA_SOL[v];
function eaScore(){$('easc').textContent=ea.total?'Benar '+ea.right+' dari '+ea.total+' · beruntun '+ea.streak+' (terbaik '+ea.best+')':''}
function eaReset(){
  ea.q=null;ea.locked=false;ea.right=ea.total=ea.streak=ea.best=0;
  ea.opts=EA_LV[ea.mode][ea.lvl];
  $('eaopt').innerHTML=ea.opts.map((v,i)=>`<button data-i="${i}" disabled>${eaLab(v)}${ea.mode==='d'?'<small>'+(Q[v]==='m'?'minor':Q[v]==='dim'?'dim':'mayor')+'</small>':ea.mode==='n'?'<small>'+(v+1)+'</small>':''}</button>`).join('');
  $('eacap').textContent=EA_CAP[ea.mode];
  $('eaky').hidden=ea.mode==='q';
  $('eaky').textContent=ea.mode==='d'?'Dengar chord I lagi':'Dengar nada do lagi';
  $('eapl').textContent='▶ Mulai soal';
  $('ean').textContent='?';$('ean').className='';
  $('eas').textContent='Tekan “Mulai soal”, dengarkan, lalu pilih jawabanmu.';
  $('eanx').hidden=true;
  eaScore();
}
function eaPrep(){
  if(!ctx)init();
  if(playing)stop();
  if(tunerOn)tunerStop();
  mtStop();fgStop();psStop();hpStop();brStop();
  ctx.resume();
  return ctx.currentTime+.08;
}
function eaChord(t,c,dur){
  const s=shape(c),ids=[];
  s.forEach((f,i)=>{if(f>=0)ids.push(i)});
  ids.forEach((i,k)=>pluck(t+k*.014,OPENM[i]+s[i],.22*(1-k*.04),dur,false));
}
function eaPlayTonic(){
  if(!ea.q)return;
  const t=eaPrep(),r=ea.q.r;
  if(ea.mode==='d')eaChord(t,chord(0,r),1.4);
  else pluck(t,52+r,.26,1.4,false);
}
function eaPlayQ(){
  if(!ea.q)return;
  const t=eaPrep(),r=ea.q.r,v=ea.q.v;
  if(ea.mode==='q')eaChord(t,chord([r,v],0),2);
  else if(ea.mode==='d'){eaChord(t,chord(0,r),1.3);eaChord(t+1.6,chord(v,r),2)}
  else{pluck(t,52+r,.26,1.2,false);pluck(t+1.1,52+r+SC[v],.26,1.6,false)}
}
function eaNew(){
  const o=ea.opts,r=Math.floor(Math.random()*12);
  let ai=Math.floor(Math.random()*o.length);
  if(ea.q&&o.length>1&&ai===ea.q.ai)ai=(ai+1+Math.floor(Math.random()*(o.length-1)))%o.length;
  ea.q={ai,r,v:o[ai]};ea.locked=false;
  document.querySelectorAll('#eaopt button').forEach(b=>{b.disabled=false;b.className=''});
  $('ean').textContent='?';$('ean').className='';
  $('eas').textContent='Pilih jawabanmu. Kamu bisa mendengar lagi kapan saja.';
  $('eapl').textContent='▶ Dengarkan lagi';
  $('eanx').hidden=true;
  eaPlayQ();
}
function eaAnswer(i){
  if(!ea.q||ea.locked)return;
  ea.locked=true;
  const q=ea.q,ok=i===q.ai,r=q.r,v=q.v;
  ea.total++;logEar(ok);
  if(ok){ea.right++;ea.streak++;ea.best=Math.max(ea.best,ea.streak)}else ea.streak=0;
  document.querySelectorAll('#eaopt button').forEach((b,k)=>{b.disabled=true;if(k===q.ai)b.classList.add('ok');else if(k===i)b.classList.add('no')});
  let nm,tip;
  if(ea.mode==='q'){nm=chord([r,v],0).name;tip=EA_TIP.q[v]}
  else if(ea.mode==='d'){nm=EA_ROM[v]+' · '+chord(v,r).name+' (kunci '+NOTES[r]+')';tip=EA_TIP.d[v]}
  else{nm=EA_SOL[v]+' ('+NOTES[(r+SC[v])%12]+')';tip=EA_TIP.n[v]+' Kunci '+NOTES[r]+'.'}
  $('ean').textContent=nm;$('ean').className=ok?'ok':'no';
  $('eas').textContent=(ok?'Benar ✓ ':'Belum tepat, jawabannya ini. ')+tip;
  $('eanx').hidden=false;
  eaScore();
}
$('eaopt').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)eaAnswer(+b.dataset.i)};
$('eapl').onclick=()=>ea.q?eaPlayQ():eaNew();
$('eaky').onclick=eaPlayTonic;
$('eanx').onclick=eaNew;
$('eamode').onchange=e=>{ea.mode=e.target.value;eaReset()};
$('ealvl').onchange=e=>{ea.lvl=+e.target.value;eaReset()};
eaReset();

/* ---- catatan latihan harian + streak: menit dihitung otomatis per alat, disimpan di localStorage 'tj-log' ---- */
const LGK='tj-log',LGG=[5,10,15,20,30,45,60];
const LGN={jam:'Jamming & ritme',metro:'Metronom',jari:'Latihan jari',penta:'Pentatonik',teknik:'Hammer-on & slide',barre:'Barre',telinga:'Latihan telinga'};
const LGD=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
let log={goal:10,days:{}},logDirty=0,lgArm=false,lgArmT;
{
  const num=x=>isFinite(x)&&x>0?Math.floor(+x):0;
  try{
    const v=JSON.parse(localStorage.getItem(LGK)||'null');
    if(v&&typeof v==='object'){
      if(LGG.includes(v.goal))log.goal=v.goal;
      if(v.days&&typeof v.days==='object')Object.keys(v.days).forEach(k=>{
        const d=v.days[k];
        if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||!d||typeof d!=='object')return;
        const o={sec:num(d.sec),by:{},ea:num(d.ea),ear:num(d.ear),note:typeof d.note==='string'?d.note.slice(0,80):''};
        if(d.by&&typeof d.by==='object')Object.keys(LGN).forEach(t=>{const n=num(d.by[t]);if(n)o.by[t]=n});
        log.days[k]=o;
      });
    }
  }catch(e){}
}
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const lgNew=()=>({sec:0,by:{},ea:0,ear:0,note:''});
const logGet=k=>log.days[k]||lgNew();
const logDay=k=>log.days[k]||(log.days[k]=lgNew());
function saveLog(){
  logDirty=0;
  const ks=Object.keys(log.days).sort();
  while(ks.length>400)delete log.days[ks.shift()];
  try{localStorage.setItem(LGK,JSON.stringify(log))}catch(e){}
}
function logAdd(t,s){
  const d=logDay(dk(new Date()));
  d.sec+=s;d.by[t]=(d.by[t]||0)+s;
  if(++logDirty>=10)saveLog();
}
function logEar(ok){
  logAdd('telinga',20);
  const d=logDay(dk(new Date()));
  d.ea++;if(ok)d.ear++;
  saveLog();
}
const logActive=()=>playing?'jam':mt.on?'metro':fg.on?'jari':ps.on?'penta':hp.on?'teknik':br.on?'barre':'';
setInterval(()=>{
  if(document.hidden)return;
  const t=logActive();
  if(t)logAdd(t,1);
},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&logDirty)saveLog()});
window.addEventListener('pagehide',()=>{if(logDirty)saveLog()});
function logStreak(){
  const g=log.goal*60,ok=k=>logGet(k).sec>=g;
  let n=0;const c=new Date();
  if(!ok(dk(c)))c.setDate(c.getDate()-1);
  while(ok(dk(c))){n++;c.setDate(c.getDate()-1)}
  let best=0,run=0,prev=null;
  Object.keys(log.days).sort().forEach(k=>{
    if(!ok(k)){run=0;prev=null;return}
    if(prev&&Math.round((new Date(k+'T00:00:00')-new Date(prev+'T00:00:00'))/864e5)===1)run++;else run=1;
    prev=k;best=Math.max(best,run);
  });
  return {n,best:Math.max(best,n)};
}
const lgFmt=s=>s<60?s+' dtk':Math.floor(s/60)+' mnt';
function logPaint(){
  const g=log.goal,now=new Date(),td=logGet(dk(now)),st=logStreak(),tm=Math.floor(td.sec/60);
  $('lgst').textContent='🔥 '+st.n+' hari';
  $('lgsub').textContent='Hari ini '+tm+' dari '+g+' menit · streak terbaik '+st.best+' hari';
  $('lgfill').style.width=Math.min(100,td.sec/(g*60)*100)+'%';
  $('lgbar').classList.toggle('ok',td.sec>=g*60);
  $('lgsm').textContent='Streak '+st.n+' hari · hari ini '+tm+' menit';
  const days=[];
  for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);days.push({d,k:dk(d),v:logGet(dk(d)),i})}
  const mx=Math.max(g*60*1.5,...days.map(x=>x.v.sec));
  $('lgw').innerHTML=days.map(x=>`<div class="lgd${x.v.sec>=g*60?' ok':''}${x.i===0?' t':''}"><div class="lgc"><i style="height:${Math.round(x.v.sec/mx*100)}%"></i></div><span>${LGD[x.d.getDay()]}</span><small>${Math.floor(x.v.sec/60)}</small></div>`).join('');
  const wk=days.reduce((a,x)=>a+x.v.sec,0),all=Object.keys(log.days).reduce((a,k)=>a+log.days[k].sec,0),np=Object.keys(log.days).filter(k=>log.days[k].sec>0).length;
  $('lgs').innerHTML=`<div><b>${Math.floor(wk/60)}</b><span>menit 7 hari</span></div><div><b>${Math.floor(all/60)}</b><span>menit total</span></div><div><b>${np}</b><span>hari berlatih</span></div>`;
  const by=Object.keys(td.by).sort((a,b)=>td.by[b]-td.by[a]);
  $('lgby').innerHTML=by.length?by.map(t=>`<div class="lgr"><b>${esc(LGN[t]||t)}</b><span>${lgFmt(td.by[t])}${t==='telinga'&&td.ea?' · '+td.ear+' benar dari '+td.ea+' soal':''}</span></div>`).join(''):'<div class="empty">Belum ada latihan hari ini.</div>';
  const gs=$('lggoal');
  if(!gs.options.length)LGG.forEach(m=>gs.add(new Option(m+' menit / hari',m)));
  gs.value=g;
  const ni=$('lgnote');
  if(document.activeElement!==ni)ni.value=td.note;
  const nk=Object.keys(log.days).filter(k=>log.days[k].note).sort().reverse().slice(0,5);
  $('lgnl').innerHTML=nk.map(k=>{const d=new Date(k+'T00:00:00');return `<div class="lgn"><b>${LGD[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}</b> ${esc(log.days[k].note)}</div>`}).join('');
}
$('lggoal').onchange=e=>{log.goal=+e.target.value;saveLog();logPaint()};
$('lgns').onclick=()=>{
  const t=$('lgnote').value.trim().slice(0,80),k=dk(new Date());
  if(!t&&!log.days[k])return;
  logDay(k).note=t;saveLog();logPaint();toast(t?'Catatan tersimpan':'Catatan dihapus');
};
$('lgrs').onclick=e=>{
  if(lgArm){clearTimeout(lgArmT);lgArm=false;log.days={};saveLog();e.target.textContent='Hapus semua catatan';logPaint();toast('Semua catatan dihapus')}
  else{lgArm=true;e.target.textContent='Yakin? Ketuk lagi untuk menghapus';clearTimeout(lgArmT);lgArmT=setTimeout(()=>{lgArm=false;e.target.textContent='Hapus semua catatan'},3000)}
};
logPaint();

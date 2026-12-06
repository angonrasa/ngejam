/* Teman Jamming · panel 4 tab (Lagu · Iringan · Mixer · Latih), mixer, progresi sendiri, Lagu-ku, instrumen. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---------- panel pengaturan (tersembunyi sampai dibutuhkan) ---------- */
const sheet=$('sheet'),back=$('back');
function stopTools(){tunerStop();mtStop();fgStop();psStop();hpStop();brStop()}
function showTool(id){
  stopTools();logPaint();
  document.querySelectorAll('#tLatih .tool').forEach(t=>t.hidden=t.id!==id);
  $('lhub').hidden=!!id;
  $('shb').scrollTop=0;
}
function showTab(id){
  if(id!=='tLatih')stopTools();
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.t===id));
  document.querySelectorAll('.pn').forEach(p=>p.classList.toggle('on',p.id===id));
  $('shb').scrollTop=0;
}
function openSheet(tab,tool){tab=tab||'tLagu';showTab(tab);if(tab==='tLatih')showTool(tool||'');sheet.classList.add('open');back.classList.add('open');sheet.setAttribute('aria-hidden','false')}
function closeSheet(){stopTools();sheet.classList.remove('open');back.classList.remove('open');sheet.setAttribute('aria-hidden','true')}
$('oSet').onclick=()=>openSheet('tLagu');
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{openSheet(b.dataset.open,b.dataset.tool);if(b.dataset.sub){const d=$(b.dataset.sub);d.open=true;d.scrollIntoView({block:'start'})}});
document.querySelectorAll('[data-tool-open]').forEach(b=>b.onclick=()=>showTool(b.dataset.toolOpen));
document.querySelectorAll('.tbk').forEach(b=>b.onclick=()=>showTool(''));
$('oStrum').onclick=()=>openSheet('tIring');
$('shx').onclick=closeSheet;
back.onclick=closeSheet;
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{showTab(b.dataset.t);if(b.dataset.t==='tLatih')showTool('')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
let tT;
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('on'),2600)}

/* ---------- mixer + hitungan mundur ---------- */
function paintMix(){
  document.querySelectorAll('.mx').forEach(r=>{
    const k=r.dataset.ch,m=MIX[k];
    r.querySelector('input').value=m.v;
    r.querySelector('.mv').textContent=m.m?'mati':m.v;
    const b=r.querySelector('.mt');b.classList.toggle('on',m.m);
  });
  const f=$('fil');f.textContent='Drum fill tiap 4 bar: '+(fillOn?'nyala':'mati');f.classList.toggle('on',fillOn);
  const c=$('cin');c.textContent='Hitungan mundur 1 bar: '+(countOn?'nyala':'mati');c.classList.toggle('on',countOn);
}
document.querySelectorAll('.mx').forEach(r=>{
  const k=r.dataset.ch;
  r.querySelector('input').oninput=e=>{MIX[k].v=+e.target.value;MIX[k].m=false;paintMix();applyMix(k);saveMix()};
  r.querySelector('.mt').onclick=()=>{MIX[k].m=!MIX[k].m;paintMix();applyMix(k);saveMix()};
});
$('fil').onclick=()=>{fillOn=!fillOn;paintMix();saveMix()};
$('cin').onclick=()=>{countOn=!countOn;paintMix();saveMix()};
paintMix();

/* ---------- progresi sendiri + lagu-ku ---------- */
const MAXSEQ=8,ROM=['I','ii','iii','IV','V','vi','vii°'];
const BORROW=[[10,'','♭VII'],[8,'','♭VI'],[3,'','♭III'],[0,'m','i'],[5,'m','iv'],[1,'','♭II']];
const seq=[],CUSTOM=PROGS.length,SK='tj-songs';
PROGS.push({n:'Progresi sendiri',d:seq});
progEl.add(new Option(PROGS[CUSTOM].n,CUSTOM));
const cp=d=>Array.isArray(d)?[d[0],d[1]]:d;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let songs=[];
try{const v=JSON.parse(localStorage.getItem(SK)||'[]');if(Array.isArray(v))songs=v.filter(s=>s&&Array.isArray(s.seq))}catch(e){}
function persist(){try{localStorage.setItem(SK,JSON.stringify(songs));return true}catch(e){return false}}
function hint(t){$('seqh').textContent=t}
function renderBuilder(){
  const k=+keyEl.value;
  $('pal').innerHTML=ROM.map((r,i)=>`<button data-d="${i}">${chord(i,k).name}<small>${r}</small></button>`).join('');
  $('pal2').innerHTML=BORROW.map((b,i)=>`<button data-b="${i}">${chord([b[0],b[1]],k).name}<small>${b[2]}</small></button>`).join('');
  $('seq').innerHTML=seq.length?seq.map((d,i)=>`<button data-i="${i}">${chord(d,k).name} ×</button>`).join(''):'<span class="empty">Belum ada chord</span>';
  hint(seq.length>=MAXSEQ?'Maksimal '+MAXSEQ+' chord. Ketuk chord di susunan untuk menghapus.':'Ketuk chord di atas untuk menambah (maks '+MAXSEQ+'). Ketuk chord di susunan untuk menghapus.');
}
function seqChanged(fromTr){if(!fromTr&&tr.on)trOff(false,true);progEl.value=CUSTOM;lastBar=-1;renderBuilder();renderStatic()}
function syncToggles(){
  const b=$('bars'),p=$('pad');
  b.textContent=barsPer+' bar / chord';b.classList.toggle('on',barsPer===2);
  p.textContent='Pad chord: '+(padOn?'nyala':'mati');p.classList.toggle('on',padOn);
}
function renderSongs(){
  $('songsum').textContent=songs.length+' tersimpan';
  $('songs').innerHTML=songs.length?songs.map((s,i)=>`<div class="song"><div class="i"><b>${esc(s.name)}</b><span>${s.seq.map(d=>chord(d,s.key).name).join(' ')} · ${GEN[s.genre]?GEN[s.genre].n:'Pop'} · ${s.bpm} BPM${s.capo>0?' · Capo '+(s.capo|0):''}</span></div><button class="o" data-o="${i}">Buka</button><button data-x="${i}">Hapus</button></div>`).join(''):'<div class="empty">Belum ada lagu tersimpan. Buka “Susun progresi sendiri” di atas, lalu simpan.</div>';
}
function openSong(i){
  const s=songs[i];if(!s)return;
  keyEl.value=s.key;genEl.value=GEN[s.genre]?s.genre:'pop';setBpm(s.bpm||100);
  barsPer=s.barsPer===2?2:1;padOn=!!s.pad;padAuto=false;syncToggles();
  capo=s.capo>0&&s.capo<=7?s.capo|0:0;capoEl.value=capo;
  seq.length=0;s.seq.slice(0,MAXSEQ).forEach(d=>seq.push(cp(d)));
  $('sname').value=s.name;seqChanged();
  hint('“'+s.name+'” dibuka. Tekan Mulai untuk jamming.');
  closeSheet();toast('“'+s.name+'” dibuka. Tekan Mulai.');
}
$('pal').onclick=e=>{const b=e.target.closest('button');if(!b||seq.length>=MAXSEQ)return;seq.push(+b.dataset.d);seqChanged()};
$('pal2').onclick=e=>{const b=e.target.closest('button');if(!b||seq.length>=MAXSEQ)return;const x=BORROW[+b.dataset.b];seq.push([x[0],x[1]]);seqChanged()};
$('seq').onclick=e=>{const b=e.target.closest('button');if(!b)return;seq.splice(+b.dataset.i,1);seqChanged()};
$('clr').onclick=()=>{seq.length=0;seqChanged()};
$('fromP').onclick=()=>{
  if(+progEl.value===CUSTOM)return;
  const d=PROGS[+progEl.value].d;seq.length=0;d.slice(0,MAXSEQ).forEach(x=>seq.push(cp(x)));seqChanged();
};
$('save').onclick=()=>{
  if(!seq.length){hint('Tambah chord dulu sebelum menyimpan.');return}
  const name=$('sname').value.trim()||('Lagu '+(songs.length+1));
  const item={name,key:+keyEl.value,genre:genEl.value,bpm,barsPer,pad:padOn,capo,seq:seq.map(cp)};
  const j=songs.findIndex(s=>s.name===name);
  if(j>=0)songs[j]=item;else songs.unshift(item);
  const ok=persist();
  renderSongs();
  hint(ok?'“'+name+'” '+(j>=0?'diperbarui.':'tersimpan.'):'Tersimpan sementara saja: penyimpanan browser tidak tersedia.');
};
let armed=-1,armT;
$('songs').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.o!==undefined)return openSong(+b.dataset.o);
  const i=+b.dataset.x;
  if(armed===i){clearTimeout(armT);songs.splice(i,1);persist();armed=-1;renderSongs()}
  else{armed=i;b.textContent='Yakin?';clearTimeout(armT);armT=setTimeout(()=>{armed=-1;renderSongs()},3000)}
};

/* ---------- instrumen + penyetel halus ---------- */
const IK='tj-inst',instEl=$('inst');
instEl.add(new Option('Gitar',''));
Object.keys(SUL).forEach(k=>instEl.add(new Option(SUL[k].n,k)));
try{
  const v=JSON.parse(localStorage.getItem(IK)||'null');
  if(v&&typeof v==='object'){
    if(v.inst===''||SUL[v.inst])inst=v.inst;
    if(isFinite(v.tune))tune=Math.max(-50,Math.min(50,Math.round(+v.tune/5)*5));
  }
}catch(e){}
function saveInst(){try{localStorage.setItem(IK,JSON.stringify({inst,tune}))}catch(e){}}
function paintTune(){$('tune').value=tune;$('tunev').textContent=(tune>0?'+':'')+tune+' sen'}
instEl.value=inst;paintTune();
instEl.onchange=()=>{inst=instEl.value;saveInst();applyInst()};
$('tune').oninput=e=>{tune=+e.target.value;paintTune();saveInst()};

/* ---------- pemilih kustom: menggantikan dialog bawaan HP untuk semua <select> ----------
   <select> asli tetap ada (disembunyikan) dan tetap jadi sumber nilai; tombol hanya menampilkan dan mengubahnya,
   lalu memicu event "change" seperti biasa. Nilai yang diubah lewat kode (mis. buka lagu) ikut tersinkron. */
(function(){
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ICO=n=>'<svg class="ico" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
  const zsBack=document.createElement('div');zsBack.id='zsBack';
  const zsSheet=document.createElement('section');zsSheet.id='zsSheet';
  zsSheet.setAttribute('role','dialog');zsSheet.setAttribute('aria-modal','true');zsSheet.setAttribute('aria-hidden','true');
  zsSheet.innerHTML='<div class="zsh"><b id="zsT"></b><button id="zsX" aria-label="Tutup">'+ICO('x')+'</button></div><div class="zsl" id="zsL" role="listbox"></div>';
  document.body.append(zsBack,zsSheet);
  const zsL=zsSheet.querySelector('#zsL');
  let cur=null,curBtn=null;
  const dV=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
  const dI=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'selectedIndex');

  function parts(sel,o){
    let t=o.text,g=o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:'';
    if(sel.id==='prog'){const m=t.match(/^([^:()]{2,24}):\s+(.*)$/);if(m){g=m[1];t=m[2]}else g='Umum'}
    let s='';const m2=t.match(/^(.*\S)\s*\(([^()]+)\)\s*$/);if(m2){t=m2[1];s=m2[2]}
    return {g,t,s};
  }
  function titleOf(sel){
    let l=sel.previousElementSibling;
    while(l&&l.tagName!=='LABEL')l=l.previousElementSibling;
    if(l)return l.firstChild&&l.firstChild.nodeType===3?l.firstChild.textContent.trim().replace(/:$/,''):l.textContent.trim();
    return sel.getAttribute('aria-label')||'Pilih';
  }
  function openPick(sel,btn){
    cur=sel;curBtn=btn;
    const groups=[],map={};
    [...sel.options].forEach((o,i)=>{
      const p=parts(sel,o);let G=map[p.g];
      if(!G){G=map[p.g]={name:p.g,items:[]};groups.push(G)}
      G.items.push({o,i,p});
    });
    zsL.innerHTML=groups.map(G=>(groups.length>1&&G.name?'<div class="zsg">'+E(G.name)+'</div>':'')
      +'<div class="zsc">'+G.items.map(it=>'<button type="button" class="zso'+(it.o.selected?' on':'')+'" role="option" aria-selected="'+it.o.selected+'" data-i="'+it.i+'"'+(it.o.disabled?' disabled':'')+'><span class="zst"><b>'+E(it.p.t)+'</b>'+(it.p.s?'<small>'+E(it.p.s)+'</small>':'')+'</span><i class="zsr"></i></button>').join('')+'</div>').join('');
    zsSheet.querySelector('#zsT').textContent=titleOf(sel);
    zsBack.classList.add('open');zsSheet.classList.add('open');zsSheet.setAttribute('aria-hidden','false');
    zsL.scrollTop=0;
    const on=zsL.querySelector('.on');if(on)on.scrollIntoView({block:'center'});
  }
  function closePick(){
    zsBack.classList.remove('open');zsSheet.classList.remove('open');zsSheet.setAttribute('aria-hidden','true');
    const b=curBtn;cur=curBtn=null;if(b)try{b.focus({preventScroll:true})}catch(e){}
  }
  zsL.onclick=e=>{
    const b=e.target.closest('.zso');if(!b||!cur)return;
    const sel=cur,i=+b.dataset.i,changed=sel.selectedIndex!==i;
    sel.selectedIndex=i;
    if(changed)sel.dispatchEvent(new Event('change',{bubbles:true}));
    closePick();
  };
  zsBack.onclick=closePick;
  zsSheet.querySelector('#zsX').onclick=closePick;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur){e.stopImmediatePropagation();closePick()}},true);

  document.querySelectorAll('select').forEach(sel=>{
    const b=document.createElement('button');
    b.type='button';b.className='selb';b.setAttribute('aria-haspopup','listbox');
    b.innerHTML='<span class="sbt"></span>'+ICO('chev');
    const al=sel.getAttribute('aria-label');if(al)b.setAttribute('aria-label',al);
    sel.classList.add('selh');sel.tabIndex=-1;sel.after(b);
    const sync=()=>{const o=sel.options[sel.selectedIndex];b.querySelector('.sbt').textContent=o?o.text:'';b.hidden=sel.hidden;b.disabled=sel.disabled};
    Object.defineProperty(sel,'value',{configurable:true,get(){return dV.get.call(this)},set(v){dV.set.call(this,v);sync()}});
    Object.defineProperty(sel,'selectedIndex',{configurable:true,get(){return dI.get.call(this)},set(v){dI.set.call(this,v);sync()}});
    new MutationObserver(sync).observe(sel,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
    sel.addEventListener('change',sync);
    b.onclick=()=>openPick(sel,b);
    sync();
  });
})();

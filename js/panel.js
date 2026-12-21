/* js/panel.js Teman Jamming · panel 4 tab (Lagu · Iringan · Mixer · Latih), mixer, progresi sendiri, Progresi-ku, instrumen. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---------- fader studio: pengganti <input type=range> ----------
   Slider asli tetap ada (tersembunyi) supaya semua kode lama (.value, oninput, onchange) jalan apa adanya.
   Yang bergerak hanya kalau TUASNYA dipegang; menggeser layar lewat jalur slider tidak mengubah nilai.
   Ketuk dua kali pada tuas = kembali ke nilai awal. Keyboard: panah, PageUp/PageDown, Home/End. */
(function(){
  const VD=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
  function up(inp){
    const vert=!!inp.closest('.mixer,.eqb');
    const min=+inp.min,max=+inp.max,step=+inp.step||1,def=+inp.defaultValue;
    const fd=document.createElement('div');fd.className='fdr'+(vert?' v':'');
    fd.innerHTML='<div class="fslot"><span class="ffill"></span></div><div class="fscale">'+'<i></i>'.repeat(11)+'</div><button type="button" class="fcap" role="slider"></button>';
    const cap=fd.querySelector('.fcap');
    cap.setAttribute('aria-label',inp.getAttribute('aria-label')||'');
    cap.setAttribute('aria-valuemin',min);cap.setAttribute('aria-valuemax',max);
    if(vert)cap.setAttribute('aria-orientation','vertical');
    inp.classList.add('fsrc');inp.tabIndex=-1;inp.setAttribute('aria-hidden','true');
    inp.after(fd);
    const val=()=>+VD.get.call(inp);
    const frac=v=>max>min?(v-min)/(max-min):0;
    function paint(){
      const v=val(),f=frac(v),z=min<0?frac(0):0;
      fd.style.setProperty('--f',f);
      fd.style.setProperty('--a',Math.min(f,z));
      fd.style.setProperty('--b',Math.max(f,z));
      cap.setAttribute('aria-valuenow',v);
    }
    Object.defineProperty(inp,'value',{get(){return VD.get.call(inp)},set(v){VD.set.call(inp,v);paint()},configurable:true});
    function put(v,fire){
      v=Math.max(min,Math.min(max,Math.round((v-min)/step)*step+min));
      if(v===val())return;
      VD.set.call(inp,v);paint();
      inp.dispatchEvent(new Event('input',{bubbles:true}));
      if(fire)inp.dispatchEvent(new Event('change',{bubbles:true}));
    }
    let d=null,moved=false,lastUp=0;
    const len=()=>{const r=fd.getBoundingClientRect();return vert?r.height-cap.offsetHeight:r.width-cap.offsetWidth};
    cap.addEventListener('pointerdown',e=>{
      if(inp.disabled)return;
      d={p:vert?e.clientY:e.clientX,f:frac(val()),id:e.pointerId};moved=false;
      cap.setPointerCapture(e.pointerId);cap.classList.add('act');e.preventDefault();if(navigator.vibrate)navigator.vibrate(5);
    });
    cap.addEventListener('pointermove',e=>{
      if(!d||e.pointerId!==d.id)return;
      const dp=vert?-(e.clientY-d.p):e.clientX-d.p,L=len();
      if(L<=0)return;
      if(Math.abs(dp)>2)moved=true;
      put(min+Math.max(0,Math.min(1,d.f+dp/L))*(max-min),false);
    });
    const end=()=>{
      if(!d)return;d=null;cap.classList.remove('act');
      if(moved){inp.dispatchEvent(new Event('change',{bubbles:true}));lastUp=0}
      else{const n=Date.now();if(n-lastUp<320){put(def,true);if(navigator.vibrate)navigator.vibrate(12);lastUp=0}else lastUp=n}
    };
    cap.addEventListener('pointerup',end);cap.addEventListener('pointercancel',end);
    cap.addEventListener('keydown',e=>{
      const k=e.key,s=({ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10})[k];
      if(s){put(val()+s*step,true);e.preventDefault()}
      else if(k==='Home'){put(min,true);e.preventDefault()}
      else if(k==='End'){put(max,true);e.preventDefault()}
    });
    paint();
  }
  document.querySelectorAll('input[type=range]').forEach(up);
})();

/* ---------- panel pengaturan (tersembunyi sampai dibutuhkan) ---------- */
const sheet=$('sheet'),back=$('back');
let toolFrom='';
function stopTools(){tunerStop();mtStop();fgStop();psStop();hpStop();brStop()}
function showTool(id){
  stopTools();logPaint();
  document.querySelectorAll('#tLatih .tool').forEach(t=>t.hidden=t.id!==id);
  $('lhub').hidden=!!id;
  const r=id&&document.querySelector('[data-tool-open="'+id+'"] b');
  $('shT').textContent=r?r.textContent:'Latihan';
  document.querySelectorAll('.tbk').forEach(b=>{b.lastChild.textContent=toolFrom==='tAlat'?'Alat':'Semua latihan'});
  $('shb').scrollTop=0;
}
function showTab(id){
  if(id!=='tLatih')stopTools();
  $('shT').textContent=({tLagu:'Lagu',tIring:'Iringan',tMix:'Mixer',tRekam:'Rekam',tLatih:'Latihan',tAlat:'Alat',tLirik:'Lagu & lirik'})[id]||'Menu';
  document.querySelectorAll('.pn').forEach(p=>p.classList.toggle('on',p.id===id));
  $('shb').scrollTop=0;
}
function openSheet(tab,tool){tab=tab||'tLagu';showTab(tab);if(tab==='tLatih')showTool(tool||'');sheet.classList.add('open');back.classList.add('open');sheet.setAttribute('aria-hidden','false')}
function closeSheet(){toolFrom='';stopTools();sheet.classList.remove('open');back.classList.remove('open');sheet.setAttribute('aria-hidden','true')}
$('oSet').onclick=()=>openSheet('tLagu');
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{toolFrom=b.dataset.from||'';openSheet(b.dataset.open,b.dataset.tool);if(b.dataset.sub){const d=$(b.dataset.sub);d.open=true;d.scrollIntoView({block:'start'})}});
document.querySelectorAll('[data-tool-open]').forEach(b=>b.onclick=()=>showTool(b.dataset.toolOpen));
document.querySelectorAll('.tbk').forEach(b=>b.onclick=()=>{if(toolFrom==='tAlat'){stopTools();showTab('tAlat')}else showTool('')});
$('oStrum').onclick=()=>openSheet('tIring');
$('shx').onclick=closeSheet;
back.onclick=closeSheet;
/* tarik header ke bawah untuk menutup (seperti sheet iOS) */
(function(){
  const h=document.querySelector('.shh');let y0=null,dy=0;
  h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;dy=0;h.setPointerCapture(e.pointerId);sheet.style.transition='none'});
  h.addEventListener('pointermove',e=>{if(y0==null)return;dy=Math.max(0,e.clientY-y0);sheet.style.transform='translateY('+dy+'px)'});
  const end=()=>{if(y0==null)return;y0=null;sheet.style.transition='';sheet.style.transform='';if(dy>90)closeSheet();dy=0};
  h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
})();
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

/* ---------- progresi sendiri + progresi-ku (disimpan di localStorage tj-songs) ---------- */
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
  $('songs').innerHTML=songs.length?songs.map((s,i)=>`<div class="song"><div class="i"><b>${esc(s.name)}</b><span>${s.seq.map(d=>chord(d,s.key).name).join(' ')} · ${GEN[s.genre]?GEN[s.genre].n:'Pop'} · ${s.bpm} BPM${s.capo>0?' · Capo '+(s.capo|0):''}</span></div><button class="o" data-o="${i}">Buka</button><button data-x="${i}">Hapus</button></div>`).join(''):'<div class="empty">Belum ada progresi tersimpan. Buka “Susun progresi sendiri” di atas, lalu simpan. Untuk lagu dengan lirik, pakai Alat → Lagu & lirik.</div>';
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
  const name=$('sname').value.trim()||('Progresi '+(songs.length+1));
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
  zsSheet.innerHTML='<div class="zsh"><b id="zsT"></b><button id="zsX" aria-label="Tutup">'+ICO('x')+'</button></div><div class="zsq" id="zsQw" hidden><input type="search" id="zsQ" placeholder="Cari judul atau artis" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Cari di daftar"></div><div class="zsl" id="zsL" role="listbox"></div>';
  document.body.append(zsBack,zsSheet);
  const zsL=zsSheet.querySelector('#zsL'),zsQ=zsSheet.querySelector('#zsQ'),zsQw=zsSheet.querySelector('#zsQw');
  let cur=null,curBtn=null,grp=[],openG=new Set(),fold=false,rec=[];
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
  /* daftar panjang (>8 pilihan): kotak cari; >12 pilihan dan >2 kelompok: kelompok dilipat (yang berisi pilihan sekarang tetap terbuka);
     daftar lagu (lrPick): cari juga di isi lirik (harakat diabaikan), bintang Favorit, dan "Terakhir dipakai" di atas. Pilihan pendek tampil seperti biasa. */
  const KFAV='tj-lirik-fav',nz=s=>String(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,''),nmOf=it=>it.o.text.replace(/^\u2726\s*/,'');
  let favs=[],favOn=false,allIt=[],lyc={};
  const saveFav=()=>{try{localStorage.setItem(KFAV,JSON.stringify(favs))}catch(e){}};
  const row=it=>'<button type="button" class="zso'+(it.o.selected?' on':'')+'" role="option" aria-selected="'+it.o.selected+'" data-i="'+it.i+'"'+(it.o.disabled?' disabled':'')+'><span class="zst"><b>'+E(it.p.t)+'</b>'+(it.p.s?'<small>'+E(it.p.s)+'</small>':'')+'</span>'+(favOn?'<span class="zsf'+(favs.includes(nmOf(it))?' on':'')+'" role="button" aria-label="Favorit" data-n="'+E(nmOf(it))+'">'+(favs.includes(nmOf(it))?'\u2605':'\u2606')+'</span>':'')+'<i class="zsr"></i></button>';
  /* isi lirik (tanpa chord, tanpa harakat) untuk satu lagu; dihitung sekali per pembukaan */
  function lyOf(it){
    if(lyc[it.i]!==undefined)return lyc[it.i];
    let t='';try{const d=window.LIRIK&&LIRIK.get(+it.o.value);if(d)d.parsed.secs.forEach(s=>s.lines.forEach(l=>{if(l.seg)t+=l.seg.map(x=>x.t||'').join('')+' '}))}catch(e){}
    return lyc[it.i]=t.replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/\s+/g,' ').trim();
  }
  function renderPick(){
    const qn=nz(zsQ.value.trim()),sr=!!qn,keep=zsL.scrollTop,ly=favOn&&qn.length>=2;
    const match=it=>{
      if(nz(it.p.t+' '+it.p.s+' '+it.p.g).includes(qn))return it;
      if(!ly)return null;
      const t=lyOf(it),j=t.toLowerCase().indexOf(qn);if(j<0)return null;
      return{o:it.o,i:it.i,p:{g:it.p.g,t:it.p.t,s:'\u2026'+t.slice(Math.max(0,j-12),j+qn.length+28).trim()+'\u2026'}};
    };
    let h='';
    if(!sr&&favOn){const fi=favs.map(n=>allIt.find(x=>nmOf(x)===n)).filter(Boolean).sort((x,y)=>nmOf(x).localeCompare(nmOf(y)));
      if(fi.length)h+='<div class="zsg">Favorit \u2605</div><div class="zsc">'+fi.map(row).join('')+'</div>'}
    if(!sr&&rec.length>1)h+='<div class="zsg">Terakhir dipakai</div><div class="zsc">'+rec.map(row).join('')+'</div>';
    grp.forEach((G,k)=>{
      const its=sr?G.items.map(match).filter(Boolean):G.items;
      if(!its.length)return;
      const head=grp.length>1&&G.name,open=sr||!fold||!head||openG.has(k);
      if(head)h+=fold&&!sr?'<button type="button" class="zsg zsgh" data-k="'+k+'" aria-expanded="'+open+'"><span>'+E(G.name)+' <em>'+G.items.length+'</em></span>'+ICO('chev')+'</button>':'<div class="zsg">'+E(G.name)+'</div>';
      h+='<div class="zsc"'+(open?'':' hidden')+'>'+its.map(row).join('')+'</div>';
    });
    zsL.innerHTML=h||'<div class="zsg">Tidak ada yang cocok</div>';
    zsL.scrollTop=keep;
  }
  function openPick(sel,btn){
    cur=sel;curBtn=btn;
    grp=[];rec=[];allIt=[];lyc={};const map={};
    [...sel.options].forEach((o,i)=>{
      const p=parts(sel,o);let G=map[p.g];
      if(!G){G=map[p.g]={name:p.g,items:[]};grp.push(G)}
      const it={o,i,p};G.items.push(it);allIt.push(it);
    });
    const many=sel.options.length>8;
    fold=grp.length>2&&sel.options.length>12;
    openG=new Set();grp.forEach((G,k)=>{if(G.items.some(it=>it.o.selected))openG.add(k)});
    favOn=sel.id==='lrPick';favs=[];
    if(favOn){
      try{const f=JSON.parse(localStorage.getItem(KFAV)||'[]');if(Array.isArray(f))favs=f.filter(x=>typeof x==='string')}catch(e){}
      if(many)try{const r=JSON.parse(localStorage.getItem('tj-lirik-recent')||'[]');
        if(Array.isArray(r))r.forEach(n=>{if(favs.includes(n))return;const it=allIt.find(x=>nmOf(x)===n);if(it&&!rec.includes(it))rec.push(it)})}catch(e){}
      rec=rec.slice(0,5);
    }
    zsQ.value='';zsQ.placeholder=favOn?'Cari judul, artis, atau lirik':'Cari di daftar';zsQw.hidden=!many;
    zsL.scrollTop=0;renderPick();
    zsSheet.querySelector('#zsT').textContent=titleOf(sel);
    zsBack.classList.add('open');zsSheet.classList.add('open');zsSheet.setAttribute('aria-hidden','false');
    zsL.scrollTop=0;
    if(rec.length<2&&!favs.length){const on=zsL.querySelector('.zso.on');if(on)on.scrollIntoView({block:'center'})}
  }
  function closePick(){
    zsBack.classList.remove('open');zsSheet.classList.remove('open');zsSheet.setAttribute('aria-hidden','true');
    zsQ.value='';
    const b=curBtn;cur=curBtn=null;if(b)try{b.focus({preventScroll:true})}catch(e){}
  }
  zsQ.oninput=()=>{renderPick();zsL.scrollTop=0};
  zsL.onclick=e=>{
    const st=e.target.closest('.zsf');
    if(st&&cur){const n=st.dataset.n,k=favs.indexOf(n);if(k>=0)favs.splice(k,1);else favs.push(n);saveFav();renderPick();return}
    const h=e.target.closest('.zsgh');
    if(h&&cur){const k=+h.dataset.k;if(openG.has(k))openG.delete(k);else openG.add(k);renderPick();return}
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

/* ---------- tombol "X: nyala/mati" -> saklar gaya iOS (teks tetap ditulis kode lama) ---------- */
(function(){
  const R=/^(.*): (nyala|mati|tampil|disembunyikan)$/;
  function draw(el){
    const m=R.exec(el.textContent.trim());if(!m)return;
    const on=m[2]==='nyala'||m[2]==='tampil',sp=document.createElement('span');
    sp.textContent=m[1];el.replaceChildren(sp,document.createElement('i'));
    el.classList.add('rksw');el.classList.toggle('on',on);el.setAttribute('aria-pressed',on);
    if(el.parentElement.classList.contains('tg'))el.parentElement.classList.add('tgs');
  }
  const mo=new MutationObserver(ms=>{const s=new Set();ms.forEach(m=>{const b=m.target.nodeType===1?m.target:m.target.parentElement;const e=b&&b.closest('button');if(e)s.add(e)});s.forEach(draw)});
  document.querySelectorAll('#sheet button').forEach(b=>{
    if(!R.test(b.textContent.trim()))return;
    draw(b);mo.observe(b,{childList:true,characterData:true,subtree:true});
  });
})();

/* ---------- penjelasan panjang disembunyikan di balik tombol "Penjelasan" ---------- */
document.querySelectorAll('#sheet .hint:not([id]):not(.hp)').forEach(h=>{
  if(h.closest('details')||h.textContent.length<90)return;
  h.classList.add('hl');
  const b=document.createElement('button');b.type='button';b.className='qm';b.setAttribute('aria-expanded','false');
  b.innerHTML='<span class="qq">?</span>Penjelasan';
  b.onclick=()=>b.setAttribute('aria-expanded',h.classList.toggle('show'));
  h.before(b);
});

/* ---------- tombol Rekam di beranda: rekam itu aksi, bukan tempat ---------- */
(function(){
  const b=$('hRec'),t=$('hRecT'),rk=$('rkRec'),tm=$('rkTime'),bd=$('rkbadge'),out=$('rkOut');
  const paint=()=>{
    const rec=rk.classList.contains('rec'),cnt=/Hitungan/.test(bd.textContent);
    b.classList.toggle('rec',rec);
    t.textContent=rec?'Berhenti '+tm.textContent:cnt?'Menghitung…':'Rekam';
  };
  b.onclick=()=>{if(rk.classList.contains('rec'))rk.click();else $('rkGo').click()};
  const mic=$('rkMic');
  new MutationObserver(()=>b.classList.toggle('mic',mic.classList.contains('on'))).observe(mic,{attributes:true,attributeFilter:['class']});
  const o=new MutationObserver(paint);
  o.observe(rk,{attributes:true,attributeFilter:['class']});
  o.observe(tm,{childList:true,characterData:true,subtree:true});
  o.observe(bd,{childList:true,characterData:true,subtree:true});
  /* hasil rekaman siap -> langsung buka supaya bisa didengar */
  new MutationObserver(()=>{if(!out.hidden){openSheet('tRekam');setTimeout(()=>out.scrollIntoView({block:'start'}),60)}}).observe(out,{attributes:true,attributeFilter:['hidden']});
  paint();
})();

/* ---------- pemilih Gaya (genre) di tab Iringan ---------- */
(function(){
  const box=$('gaya'),grp={};
  Object.keys(GEN).forEach(k=>{const g=GEN[k].grp||'Umum';(grp[g]=grp[g]||[]).push(k)});
  box.innerHTML=Object.keys(grp).map((g,i)=>{
    const items=grp[g].map(k=>`<button type="button" data-g="${k}">${esc(GEN[k].n)}<small>${GEN[k].bpm} BPM</small></button>`).join('');
    return i===0?`<div class="pre">${items}</div>`:`<details class="adv gg"><summary>${esc(g)}</summary><div class="pre">${items}</div></details>`;
  }).join('');
  function sync(){
    box.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('on',b.dataset.g===genEl.value));
    box.querySelectorAll('details').forEach(d=>{if(d.querySelector('.on'))d.open=true});
  }
  box.onclick=e=>{
    const b=e.target.closest('[data-g]');if(!b)return;
    genEl.value=b.dataset.g;genEl.onchange();sync();
    const G=GEN[b.dataset.g];
    toast(G.n+' · '+G.bpm+' BPM'+(G.def?' · kunci & progresi ikut menyesuaikan':''));
  };
  const st=showTab;
  showTab=function(id){st(id);if(id==='tIring')sync()};
  sync();
})();


/* ---------- mode Rekam | Jamming + pil Iringan di mode Rekam ---------- */
(function(){
  const K='tj-mode',seg=document.querySelectorAll('.seg [data-m]');
  const set=m=>{
    if(m!=='rekam'&&m!=='jam')m='rekam';
    document.body.dataset.mode=m;
    seg.forEach(b=>b.classList.toggle('on',b.dataset.m===m));
    try{localStorage.setItem(K,m)}catch(e){}
  };
  seg.forEach(b=>b.onclick=()=>{
    if(b.dataset.m===document.body.dataset.mode)return;
    /* mode dikunci selama merekam atau hitungan mundur, supaya layar lirik & tombol berhenti tidak hilang di tengah rekaman */
    if(typeof rkBusy==='function'&&rkBusy()){toast('Hentikan rekaman dulu untuk pindah mode');return}
    if(b.dataset.m==='rekam'&&typeof playing!=='undefined'&&playing)stop();
    set(b.dataset.m);
  });
  let m='rekam';try{m=localStorage.getItem(K)||'rekam'}catch(e){}
  set(m);
  const bk=$('rkBk'),bp=$('bkp'),bt=$('bkpT');
  const sync=()=>{const on=bk.getAttribute('aria-pressed')==='true';bp.setAttribute('aria-pressed',on);bt.textContent='Iringan: '+(on?'hidup':'mati');document.body.classList.toggle('bk-on',on)};
  bp.onclick=()=>{bk.click();setTimeout(()=>toast(bt.textContent),0)};
  new MutationObserver(sync).observe(bk,{attributes:true,attributeFilter:['aria-pressed']});
  sync();
})();

/* ---------- tema warna (Alat): simpan di localStorage 'tj-accent'; index.html membacanya lebih awal supaya tidak berkedip ---------- */
(function(){
  const box=$('swa');if(!box)return;
  const K='tj-accent',btns=box.querySelectorAll('[data-a]'),nm=$('swn');
  const cur=()=>document.documentElement.dataset.accent||'tosca';
  const paint=()=>{btns.forEach(b=>{const on=b.dataset.a===cur();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});const b=box.querySelector('.on');if(nm&&b)nm.textContent='Tema sekarang: '+b.getAttribute('aria-label')};
  box.onclick=e=>{
    const b=e.target.closest('[data-a]');if(!b)return;
    document.documentElement.dataset.accent=b.dataset.a;
    try{localStorage.setItem(K,b.dataset.a)}catch(x){}
    paint();
  };
  paint();
})();

/* ---------- tempo dari mode Rekam: memakai setBpm yang sama dengan tombol − + di Jamming (satu tempo untuk keduanya) ---------- */
(function(){
  const v=$('lyTv'),src=$('bpmv');if(!v||!src)return;
  const show=()=>{v.textContent=src.textContent};
  const step=d=>{if(typeof setBpm!=='function'||typeof bpm==='undefined')return;setBpm(Math.max(50,Math.min(180,bpm+d)));show()};
  [['lyT5m',-5],['lyT1m',-1],['lyT1p',1],['lyT5p',5]].forEach(([id,d])=>{$(id).onclick=()=>step(d)});
  new MutationObserver(show).observe(src,{childList:true,characterData:true,subtree:true});
  show();
})();

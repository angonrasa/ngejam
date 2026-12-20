(()=>{
const $=id=>document.getElementById(id),L=window.LIRIK;
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TYPES=['Intro','Verse','Pre-Chorus','Reff','Interlude','Bridge','Outro'];
let files={},list=[],server=false,S=null,blocks=[],hist=[],hi=0,dirty=false,tab='susun';
const say=t=>{$('msg').textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>$('msg').textContent='',2500)};

/* ---- teks <-> blok. baris: {t,c:[[kolom,chord]]} atau {s} (baris chord saja, disimpan apa adanya) */
const info=l=>L.parse(l);
const isCh=l=>l.indexOf('[')<0&&info(l).st.chordLines===1;
const toks=l=>[...l.matchAll(/\S+/g)].map(m=>[m.index,m[0].replace(/^\|+|\|+$/g,'')]);
function toBlocks(raw){
  const R=String(raw||'').replace(/\r/g,'').replace(/\t/g,'    ').split('\n'),B=[];let b=null;
  const add=x=>{if(!b)B.push(b={n:'',l:[]});b.l.push(x)};
  for(let i=0;i<R.length;i++){
    const l=R[i].trimEnd(),p=info(l);
    if(p.secs[0]&&p.secs[0].label&&!p.secs[0].lines.length){B.push(b={n:p.secs[0].label,l:[]});continue}
    if(isCh(l)){
      const t=toks(l),n=(R[i+1]||'').trimEnd(),q=info(n);
      if(t.every(x=>L.isChord(x[1]))&&n.trim()&&!isCh(n)&&!q.st.marks&&!(q.secs[0]&&q.secs[0].label)&&!/\[[A-G]/.test(n)){add({t:n,c:t});i++}else add({s:l});
      continue;
    }
    const c=[];let cut=0;
    const text=l.replace(/\[([^\]]+)\]/g,(a,x,o)=>{if(!L.isChord(x))return a;c.push([o-cut,x]);cut+=a.length;return''});
    add({t:text,c});
  }
  B.forEach(x=>{while(x.l.length&&x.l[x.l.length-1].t==='')if(x.l[x.l.length-1].c.length)break;else x.l.pop()});
  return B;
}
function chordRow(c){let s='';[...c].sort((a,b)=>a[0]-b[0]).forEach(([k,x])=>{s=s.padEnd(Math.max(k,s?s.length+1:0))+x});return s}
const toRaw=B=>B.map(b=>{
  const o=b.n?['['+b.n+']']:[];
  b.l.forEach((l,i)=>{
    if(l.s!==undefined){o.push(l.s);const n=b.l[i+1];if(n&&n.t&&!n.c.length)o.push('');return}
    if(l.c.length)o.push(chordRow(l.c));
    if(l.t||!l.c.length)o.push(l.t);
  });
  return o.join('\n');
}).join('\n\n');

/* ---- muat & daftar */
const get=u=>fetch(u,{cache:'no-store'}).then(r=>r.ok?r:null).catch(()=>null);
async function load(){
  server=!!await get('api/cek');
  const d=await get('lagu/daftar.json');
  for(const f of d?await d.json():[]){
    const r=await get('lagu/'+f);
    try{files[f]=await r.json()}catch(e){say('Berkas '+f+' tidak terbaca')}
  }
  if(!d&&!Object.keys(files).length)files['koleksi.json']={app:'teman-jamming',v:1,lirik:[]};
  $('mode').textContent=server?'Tersambung server: simpan langsung ke folder lagu.':'Tanpa server: Simpan akan mengunduh berkas.';
  drawList();
}
function all(){
  const a=[];Object.keys(files).forEach(f=>(files[f].lirik||[]).forEach(s=>a.push({f,s})));
  L.list().forEach(s=>{if(!a.some(x=>x.s.n===s.n))a.push({f:'',s})});
  return a;
}
const opts=()=>Object.keys(files).map(f=>'<option>'+E(f)+'</option>').join('');
function drawList(){
  const sel=$('fFile').value;$('fFile').innerHTML='<option value="">Semua berkas</option>'+opts();$('fFile').value=sel;
  const q=$('q').value.toLowerCase(),f=$('fFile').value;
  list=all().filter(x=>(!f||x.f===f)&&[x.s.n,x.s.a,x.s.raw].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.s.n.localeCompare(b.s.n));
  $('count').textContent=list.length+' lagu';
  $('songs').innerHTML=list.map((x,i)=>'<button class="song" data-i="'+i+'"><b>'+(x.s.p?'✦ ':'')+E(x.s.n)+'</b><small>'+E([x.s.a,x.f||'hanya di app, belum masuk berkas'].filter(Boolean).join(' · '))+'</small></button>').join('');
}

/* ---- editor */
function open(x){
  const s=x?x.s:{n:'',raw:''},d=x&&files[x.f]||{};
  S={old:x?s.n:null,f:x?x.f:'',song:s};
  $('title').value=s.n;$('artis').value=s.a||'';$('ori').checked=!!s.p;
  $('capo').value=(d.capo||{})[s.n]||0;$('tr').value=(d.transpose||{})[s.n]||0;$('spd').value=(d.kecepatan||{})[s.n]||1;
  $('eFile').innerHTML=opts();$('eFile').value=S.f||$('fFile').value||Object.keys(files)[0]||'';
  blocks=toBlocks(s.raw);hist=[JSON.stringify(blocks)];hi=0;dirty=false;
  $('vList').hidden=true;$('vEdit').hidden=false;show('susun');scrollTo(0,0);
}
function commit(){hist.length=hi+1;hist.push(JSON.stringify(blocks));if(hist.length>60)hist.shift();hi=hist.length-1;dirty=true;draw()}
function step(d){if(!hist[hi+d])return;hi+=d;blocks=JSON.parse(hist[hi]);dirty=true;show(tab)}
function show(t){
  tab=t;['susun','teks','lihat'].forEach(k=>$('t'+k[0].toUpperCase()+k.slice(1)).hidden=k!==t);
  document.querySelectorAll('[data-tab]').forEach(b=>b.className=b.dataset.tab===t?'on':'');
  if(t==='teks')$('raw').value=toRaw(blocks);
  if(t==='lihat')$('prev').innerHTML=L.render(L.parse(toRaw(blocks)),+$('capo').value,+$('tr').value);
  draw();
}
function words(t){const w=[...t.matchAll(/\S+/g)].map(m=>[m.index,m[0]]);return w.length?w:[[0,'']]}
/* chord milik kata ke-j: dari awal kata itu sampai sebelum kata berikutnya */
const wordOf=(w,k)=>{let j=0;w.forEach((x,i)=>{if(x[0]<=k)j=i});return j};
const btn=(a,t,x='')=>'<button data-a="'+a+'" '+x+'>'+t+'</button>';
/* baris lirik Arab (huruf Arab >= huruf Latin): kata disusun kanan ke kiri lewat CSS .ln.ar */
const isAr=t=>{t=String(t||'');const a=(t.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g)||[]).length;return a>0&&a>=(t.match(/[A-Za-z]/g)||[]).length};
function draw(){
  $('blocks').innerHTML=blocks.map((b,i)=>'<div class="blk" data-b="'+i+'"><div class="bh">'+btn('name',E(b.n||'Tanpa nama')+' ▾','class="nm"')+btn('up','↑')+btn('dn','↓')+btn('dup','⧉')+btn('rm','✕')+'</div>'+
    b.l.map((l,j)=>{
      let h;
      if(l.s!==undefined)h=btn('row','<b>'+E(l.s)+'</b>','class="w"');
      else{const w=words(l.t);h=w.map((x,k)=>btn('w','<b>'+E(l.c.filter(c=>wordOf(w,c[0])===k).map(c=>c[1]).join(' '))+'</b>'+(E(x[1])||(l.c.length?'':'(jeda)')),'class="w" data-w="'+k+'"')).join('')}
      return'<div class="ln'+(l.s===undefined&&isAr(l.t)?' ar':'')+'" data-l="'+j+'"><div class="ws">'+h+'</div>'+btn('edit','✎','class="ed" aria-label="Ubah baris"')+'</div>';
    }).join('')+'<div class="chips">'+btn('add','+ Lirik')+btn('addCh','+ Baris chord')+btn('mark','+ Ulang bagian')+'</div></div>').join('');
}
function sheet(html,on){$('sheetBody').innerHTML=html+'<div class="row">'+btn('x','Tutup')+'</div>';$('sheet').onclick=e=>{const t=e.target.closest('button');if(e.target===$('sheet')||t&&t.dataset.a==='x')return $('sheet').close();if(t)on(t)};if(!$('sheet').open)$('sheet').showModal()}
const done=()=>{$('sheet').close();commit()};
function ask(title,val,ok){sheet('<p>'+title+'</p><textarea id="in" rows="4">'+E(val)+'</textarea><div class="row">'+btn('ok','Pakai','class="gold"')+'</div>',t=>{if(t.dataset.a==='ok'){ok($('in').value);done()}})}
function pick(cur,ok){
  let root=(/^[A-G][#b]?/.exec(cur)||['C'])[0];
  const used=[...new Set(toRaw(blocks).split('\n').filter(isCh).flatMap(l=>toks(l).map(x=>x[1])).filter(L.isChord))].slice(0,12);
  const grid=a=>'<div class="g">'+a.join('')+'</div>',b=(c,on)=>btn('c',c,'data-c="'+c+'"'+(on?' class="on"':''));
  const paint=()=>sheet((used.length?'<p class="mut">Dipakai di lagu ini</p>'+grid(used.map(c=>b(c,c===cur))):'')+'<p class="mut">Nada dasar, lalu jenis</p>'+grid(['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'].map(r=>btn('r',r,'data-c="'+r+'"'+(r===root?' class="on"':''))))+grid(['','m','7','m7','maj7','sus4','add9','dim'].map(q=>b(root+q)))+'<div class="row"><input id="in" placeholder="Lainnya, mis. D/F#" value="'+E(cur)+'">'+btn('ok','Pakai')+btn('del','Hapus')+'</div>',t=>{
    const a=t.dataset.a;
    if(a==='r'){root=t.dataset.c;return paint()}
    const v=a==='c'?t.dataset.c:a==='del'?'':$('in').value.trim();
    if(v&&!L.isChord(v))return say('Chord tidak dikenali');
    ok(v);done();
  });
  paint();
}
$('blocks').onclick=e=>{
  const t=e.target.closest('button');if(!t)return;
  const i=+t.closest('.blk').dataset.b,b=blocks[i],j=t.closest('.ln')?+t.closest('.ln').dataset.l:-1,l=b.l[j],a=t.dataset.a;
  if(a==='up'||a==='dn'){const k=i+(a==='up'?-1:1);if(blocks[k]){blocks.splice(i,1);blocks.splice(k,0,b);commit()}}
  else if(a==='dup'){blocks.splice(i+1,0,JSON.parse(JSON.stringify(b)));commit()}
  else if(a==='rm'){blocks.splice(i,1);commit();say('Bagian dihapus. Ketuk ↶ untuk membatalkan.')}
  else if(a==='name')sheet('<div class="g">'+TYPES.map(n=>btn('t',n)).join('')+'</div><input id="in" value="'+E(b.n)+'">'+btn('ok','Pakai nama ini'),x=>{if(x.dataset.a==='t'){const n=x.textContent,same=blocks.filter(y=>y!==b&&y.n.startsWith(n)).length;b.n=n+(n==='Verse'?' '+(same+1):'')}else b.n=$('in').value.replace(/[\[\]]/g,'').trim();done()});
  else if(a==='add')ask('Tempel atau ketik lirik, satu baris per baris. Chord dipasang setelahnya.','',v=>v.split('\n').forEach(x=>b.l.push({t:x.trimEnd(),c:[]})));
  else if(a==='addCh')ask('Chord berurutan, mis. Am F C G 2x','',v=>{if(v.trim())b.l.push({s:v.trim().replace(/\s+/g,'   ')})});
  else if(a==='mark')ask('Kembali ke bagian mana?','Reff',v=>b.l.push({t:'(Kembali ke '+v.trim()+')',c:[]}));
  else if(a==='row')ask('Baris chord',l.s,v=>l.s=v.replace(/\n/g,' '));
  else if(a==='edit')ask('Ubah baris. Kosongkan untuk menghapus.',l.s!==undefined?l.s:l.t,v=>{
    v=v.replace(/\n/g,' ').trimEnd();
    if(!v){b.l.splice(j,1);return}
    if(l.s!==undefined){l.s=v;return}
    const o=words(l.t),n=words(v);l.c=l.c.map(([k,c])=>{const w=wordOf(o,k);return[n[Math.min(w,n.length-1)][0],c]});l.t=v;
  });
  else if(a==='w'){
    const w=words(l.t),k=+t.dataset.w,at=l.c.findIndex(c=>wordOf(w,c[0])===k);
    pick(at<0?'':l.c[at][1],v=>{if(at>=0){if(v)l.c[at][1]=v;else l.c.splice(at,1)}else if(v)l.c.push([w[k][0],v])});
  }
};
$('addSec').innerHTML=TYPES.map(n=>'<button>'+n+'</button>').join('');
$('addSec').onclick=e=>{const t=e.target.closest('button');if(!t)return;const n=t.textContent;blocks.push({n:n==='Verse'?'Verse '+(blocks.filter(b=>b.n.startsWith(n)).length+1):n,l:[]});commit()};
function shift(k){
  blocks.forEach(b=>b.l.forEach(l=>{
    if(l.s!==undefined)l.s=l.s.replace(/[^\s|]+/g,x=>L.isChord(x)?L.shape(x,-k):x);
    else l.c.forEach(c=>c[1]=L.shape(c[1],-k));
  }));commit();show(tab);
}
$('up').onclick=()=>shift(1);$('down').onclick=()=>shift(-1);
$('undo').onclick=()=>step(-1);$('redo').onclick=()=>step(1);
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
$('raw').onchange=()=>{blocks=toBlocks($('raw').value);commit()};
['title','artis','ori','capo','tr','spd','eFile'].forEach(k=>$(k).addEventListener('input',()=>dirty=true));
$('raw').addEventListener('input',()=>dirty=true);

/* ---- simpan */
async function write(f){
  const body=JSON.stringify(files[f],null,1);
  if(server){const r=await fetch('api/lagu/'+f,{method:'PUT',headers:{'X-Editor':'1'},body});if(!r.ok)throw new Error(await r.text())}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'application/json'}));a.download=f;a.click()}
}
function drop(f,n){const d=files[f];if(!d)return;d.lirik=d.lirik.filter(s=>s.n!==n);['capo','transpose','kecepatan'].forEach(k=>{if(d[k])delete d[k][n]})}
$('save').onclick=async()=>{
  const n=$('title').value.trim(),f=$('eFile').value,raw=toRaw(blocks);
  if(!n)return say('Isi judul dulu');
  if(!f)return say('Buat berkas dulu');
  if(raw.length>20000)return say('Lagu terlalu panjang');
  if(n!==S.old&&all().some(x=>x.s.n===n))return say('Judul itu sudah dipakai');
  const backup=JSON.stringify(files),s={...S.song,n,raw,a:$('artis').value.trim(),p:$('ori').checked?'Hanan':''};
  if(S.old)drop(S.f,S.old);
  const d=files[f];d.lirik.push(s);
  [['capo','capo',0],['transpose','tr',0],['kecepatan','spd',1]].forEach(([k,id,def])=>{const v=+$(id).value||def;(d[k]=d[k]||{})[n]=v;if(v===def)delete d[k][n]});
  try{await write(f);if(S.f&&S.f!==f&&files[S.f])await write(S.f)}catch(e){files=JSON.parse(backup);return say('Gagal menyimpan: '+e.message)}
  S={old:n,f,song:s};dirty=false;say('Tersimpan');
};
const back=()=>{dirty=false;$('vEdit').hidden=true;$('vList').hidden=false;drawList()};
$('back').onclick=()=>{if(!dirty)return back();sheet('<p>Perubahan belum disimpan.</p>'+btn('go','Buang perubahan','class="danger"'),()=>{$('sheet').close();back()})};
$('del').onclick=()=>sheet('<p>Hapus lagu ini dari berkas?</p>'+btn('go','Hapus','class="danger"'),async()=>{
  $('sheet').close();
  if(S.old&&files[S.f]){drop(S.f,S.old);try{await write(S.f)}catch(e){return say('Gagal menghapus')}}
  back();
});
$('newSong').onclick=()=>open();
$('songs').onclick=e=>{const t=e.target.closest('[data-i]');if(t)open(list[+t.dataset.i])};
$('q').oninput=$('fFile').onchange=drawList;
$('newFile').onclick=()=>sheet('<p>Nama berkas (huruf kecil, angka, - atau _)</p><input id="in" maxlength="40">'+btn('ok','Buat','class="gold"'),()=>{
  const n=$('in').value.trim().toLowerCase().replace(/\s+/g,'-');
  if(!/^[a-z0-9_-]{1,40}$/.test(n)||n==='daftar'||files[n+'.json'])return say('Nama tidak bisa dipakai');
  files[n+'.json']={app:'teman-jamming',v:1,lirik:[]};$('sheet').close();drawList();$('fFile').value=n+'.json';drawList();
});
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
if(typeof document.querySelector==='function')load();
window.__t={toBlocks,toRaw};
})();

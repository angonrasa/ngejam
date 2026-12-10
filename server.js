/* Teman Jamming · server lokal: menyajikan app dan menyimpan berkas lagu dari editor.html.
   Jalankan di folder app:  node server.js   lalu buka http://localhost:8080  (port lain: PORT=3000 node server.js) */
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=__dirname,DIR=path.join(ROOT,'lagu'),PORT=+process.env.PORT||8080;
const TIPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const NAMA=/^(?!daftar\.json$)[a-z0-9_-]{1,40}\.json$/;
/* tulis lewat berkas sementara supaya tidak rusak kalau terputus; versi sebelumnya disimpan sebagai .bak */
function tulis(f,isi){
  if(fs.existsSync(f))fs.copyFileSync(f,f+'.bak');
  fs.writeFileSync(f+'.tmp',isi);fs.renameSync(f+'.tmp',f);
}
function simpan(nama,data){
  fs.mkdirSync(DIR,{recursive:true});
  const df=path.join(DIR,'daftar.json');
  const L=fs.existsSync(df)?JSON.parse(fs.readFileSync(df,'utf8')):[]; /* daftar rusak = gagal, jangan ditimpa */
  if(!Array.isArray(L))throw new Error('daftar.json bukan daftar');
  tulis(path.join(DIR,nama),JSON.stringify(data,null,1)+'\n');
  if(!L.includes(nama))tulis(df,JSON.stringify(L.concat(nama),null,1)+'\n');
}
http.createServer((q,s)=>{
  const jawab=(k,t)=>{s.writeHead(k,{'Content-Type':'text/plain; charset=utf-8'});s.end(t)};
  /* hanya menerima alamat lokal, supaya situs lain tidak bisa menumpang */
  if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host||''))return jawab(403,'ditolak');
  let u;try{u=decodeURIComponent(q.url.split('?')[0])}catch(e){return jawab(400,'alamat salah')}
  if(q.method==='GET'&&u==='/api/cek')return jawab(200,'editor');
  if(q.method==='PUT'&&u.startsWith('/api/lagu/')){
    const nama=u.slice(10);
    if(q.headers['x-editor']!=='1'||!NAMA.test(nama))return jawab(403,'nama berkas tidak boleh');
    const b=[];let n=0;
    q.on('data',c=>{n+=c.length;if(n>5e6)q.destroy();else b.push(c)});
    q.on('end',()=>{
      try{
        const d=JSON.parse(Buffer.concat(b).toString('utf8'));
        if(!d||!Array.isArray(d.lirik))return jawab(400,'isi bukan berkas lagu');
        simpan(nama,d);jawab(200,'tersimpan');
      }catch(e){jawab(500,e.message)}
    });
    return;
  }
  if(q.method!=='GET'&&q.method!=='HEAD')return jawab(405,'tidak didukung');
  const f=path.join(ROOT,u.endsWith('/')?u+'index.html':u);
  if(!f.startsWith(ROOT+path.sep)||path.relative(ROOT,f).split(path.sep).some(x=>x.startsWith('.')))return jawab(404,'tidak ada');
  fs.readFile(f,(e,isi)=>{
    if(e)return jawab(404,'tidak ada');
    s.writeHead(200,{'Content-Type':TIPE[path.extname(f).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});s.end(isi);
  });
}).listen(PORT,'127.0.0.1',()=>console.log('Teman Jamming: http://localhost:'+PORT+'  (editor: /editor.html)'));

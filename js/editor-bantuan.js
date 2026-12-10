/* js/editor-bantuan.js · tombol (i) petunjuk di editor lagu. Berdiri sendiri: tidak mengubah editor.js.
   Mau ubah isi petunjuk? Cukup edit objek ISI di bawah. */
(function(){
const g=id=>document.getElementById(id);
const baris=a=>'<dl>'+a.map(([t,d])=>'<dt>'+t+'</dt><dd>'+d+'</dd>').join('')+'</dl>';
const contoh=t=>'<pre>'+t+'</pre>';
const ISI={
  koleksi:['Koleksi lagu',baris([['Lagu baru','Membuat lagu kosong.'],['Cari','Ketik judul, penyanyi, atau potongan lirik.'],['Berkas','Kelompok lagu. Pilih untuk menyaring, atau buat yang baru.']])],
  susun:['Cara pakai Susun','<p>Lagu disusun per bagian (Verse, Reff, dan seterusnya).</p>'+baris([
    ['Nama bagian ▾','Ketuk untuk mengganti jenis atau namanya.'],['↑ ↓','Memindah bagian ke atas atau bawah.'],['⧉','Menggandakan bagian.'],['✕','Menghapus bagian. Salah hapus? Ketuk ↶.'],['✎','Mengubah satu baris.'],['↶ ↷','Urungkan dan ulangi.'],['Simpan','Ketuk setelah selesai mengubah.']])],
  tombol:['Tombol di tiap bagian',baris([
    ['+ Lirik','Baris kata-kata, bisa diberi chord di atasnya.'],['+ Baris chord','Chord tanpa lirik: intro, interlude, atau riff.'],['+ Ulang bagian','Penanda supaya gulir melompat kembali dan memutar suatu bagian lagi.']])+
    '<p>Angka ulang dihitung di luar putaran pertama:</p>'+contoh('(Kembali ke Reff)      dimainkan 2x\n(Kembali ke Reff 2x)   dimainkan 3x')+
    '<p><b>Riff:</b> beri kata “riff” di nama bagian, lalu isi dengan baris chord tanpa lirik. Tiap baris lewat dalam 2 bar. Mau lain? Tulis di namanya:</p>'+contoh('[Verse - Riff 4 bar]')],
  teks:['Cara tulis di tab Teks','<p>Judul bagian pakai kurung siku:</p>'+contoh('[Verse 1]\n[Reff]\n[Bridge]')+
    '<p>Chord di atas lirik (geser dengan spasi supaya pas):</p>'+contoh('Em            B5\nAngin malam jadi saksi')+
    '<p>Atau chord di dalam lirik:</p>'+contoh('[Em]Angin malam [B5]jadi saksi')+
    '<p>Ulang bagian (satu baris sendiri):</p>'+contoh('(Kembali ke Reff)\n(Ulang Reff 2x)\n>> Reff')+
    '<p>Riff:</p>'+contoh('[Verse - Mulai Riff]\nEm B C B G C B')],
  lihat:['Pratinjau','<p>Melihat susunan chord dan lirik sebelum disimpan. Untuk mengubah, kembali ke Susun atau Teks.</p>'],
  info:['Info lagu',baris([
    ['Penyanyi atau pencipta','Ikut bisa dicari di koleksi.'],['Simpan di berkas','Kelompok tempat lagu ini disimpan.'],['Lagu ori','Menandai Karya Angonrasa.'],['Capo','Fret 0–7. Chord di layar tampil sebagai bentuk jari.'],['Kunci di app','Geser −6 sampai +6 untuk tampilan di app.'],['Kecepatan','1.0 berarti 3 detik per bar. Makin besar makin cepat.'],['Chord naik / turun ½','Menggeser chord lagu setengah nada.'],['Hapus lagu ini','Menghapus lagu dari koleksi.']])]
};

const d=document.createElement('dialog');d.id='bantu';document.body.appendChild(d);
d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.bt-x'))d.close()});
function buka(k){
  const [j,h]=ISI[k];
  d.innerHTML='<div class="bt-h"><h2>'+j+'</h2><button type="button" class="bt-x" aria-label="Tutup">✕</button></div>'+h;
  d.showModal();d.scrollTop=0;
}
function tombol(k,teks){
  const b=document.createElement('button');b.type='button';b.className='bt-i';
  b.setAttribute('aria-label','Petunjuk: '+ISI[k][0]);
  b.innerHTML='<span aria-hidden="true">i</span>'+(teks||'');
  b.onclick=e=>{e.preventDefault();e.stopPropagation();buka(k)};
  return b;
}

/* tempat tetap */
g('q').before(tombol('koleksi','Cara pakai'));
g('tSusun').prepend(tombol('susun','Cara pakai Susun'));
g('tTeks').prepend(tombol('teks','Cara menulis'));
g('tLihat').prepend(tombol('lihat','Tentang Pratinjau'));
g('infoSum').after(tombol('info','Arti tiap isian'));

/* tombol di tiap bagian dibuat ulang oleh editor.js, jadi (i)-nya dipasang lagi setiap kali berubah */
function pasang(){
  g('blocks').querySelectorAll('button').forEach(b=>{
    if(!/Ulang bagian/.test(b.textContent))return;
    const n=b.nextElementSibling;
    if(!n||!n.classList.contains('bt-i'))b.after(tombol('tombol'));
  });
}
new MutationObserver(pasang).observe(g('blocks'),{childList:true,subtree:true});
pasang();
})();

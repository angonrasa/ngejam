/* Teman Jamming · ekspor audio WAV / MP3. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
/* ---------- ekspor WAV + MP3 (dirender offline, tidak perlu diputar) ---------- */
function peakGain(ab){
  let pk=0;
  for(let c=0;c<ab.numberOfChannels;c++){const d=ab.getChannelData(c);for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a}}
  return pk>0?.9/pk:1;
}
function wavBlob(ab){
  const nc=ab.numberOfChannels,len=ab.length,sr=ab.sampleRate,ch=[];
  for(let i=0;i<nc;i++)ch.push(ab.getChannelData(i));
  const g=peakGain(ab),buf=new ArrayBuffer(44+len*nc*2),v=new DataView(buf);
  const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+len*nc*2,true);w(8,'WAVEfmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,nc,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*nc*2,true);v.setUint16(32,nc*2,true);v.setUint16(34,16,true);
  w(36,'data');v.setUint32(40,len*nc*2,true);
  let o=44;
  for(let i=0;i<len;i++)for(let c=0;c<nc;c++){
    const s=Math.max(-1,Math.min(1,ch[c][i]*g));
    v.setInt16(o,s<0?s*32768:s*32767,true);o+=2;
  }
  return new Blob([buf],{type:'audio/wav'});
}
async function mp3Blob(ab,onProg){
  if(typeof lamejs==='undefined'||!lamejs.Mp3Encoder)throw new Error('lamejs tidak termuat');
  const sr=ab.sampleRate,len=ab.length,g=peakGain(ab),enc=new lamejs.Mp3Encoder(2,sr,128);
  const c0=ab.getChannelData(0),c1=ab.numberOfChannels>1?ab.getChannelData(1):c0;
  const cv=(src,a,b)=>{const o=new Int16Array(b-a);for(let i=a;i<b;i++){const s=Math.max(-1,Math.min(1,src[i]*g));o[i-a]=s<0?s*32768:s*32767}return o};
  const parts=[],B=1152;
  for(let i=0,n=0;i<len;i+=B,n++){
    const e=Math.min(i+B,len),d=enc.encodeBuffer(cv(c0,i,e),cv(c1,i,e));
    if(d.length)parts.push(d);
    if(n%200===0){onProg(Math.round(i/len*100));await new Promise(r=>setTimeout(r,0))}
  }
  const f=enc.flush();if(f.length)parts.push(f);
  return new Blob(parts,{type:'audio/mpeg'});
}
let outFile=null,outUrl=null;
function outName(ext){
  return ('teman-jamming-'+NOTES[+keyEl.value]+'-'+genEl.value+'-'+bpm+'bpm').replace(/#/g,'s')+'.'+ext;
}
async function renderAudio(fmt){
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!OAC){$('xst').textContent='Perangkat ini belum mendukung render audio offline.';return}
  const b1=$('xgo'),b2=$('xmp');b1.disabled=b2.disabled=true;$('xst').textContent='Merender…';
  const saved={ctx,master,bus,noise,roomG};
  const restore=()=>{ctx=saved.ctx;master=saved.master;bus=saved.bus;noise=saved.noise;roomG=saved.roomG};
  try{
    if(gSnd==='nyl')await smpLoad(); /* sampel harus sudah termuat sebelum render offline */
    const loops=+$('xl').value,bars=Math.max(prog().length*barsPer*loops,1),sd=60/bpm/2,sr=44100;
    const tail=K().crash.d+.6,total=bars*BL*sd+tail+.1;
    const oc=new OAC(2,Math.ceil(total*sr),sr),g=build(oc);
    ctx=oc;master=g.m;bus=g.b;roomG=g.rg;noise=g.nb;
    for(let n=0;n<bars*BL;n++)play(n,.05+n*sd);
    restore(); /* kembalikan segera */
    const ab=await oc.startRendering();
    let blob;
    if(fmt==='mp3'){
      try{blob=await mp3Blob(ab,p=>{$('xst').textContent='Mengubah ke MP3… '+p+'%'})}
      catch(e){$('xst').textContent=(typeof lamejs==='undefined')?'lame.min.js tidak ditemukan. Taruh di folder yang sama dengan teman-jamming.html.':'Gagal membuat MP3. Coba WAV, atau kurangi jumlah putaran.';b1.disabled=b2.disabled=false;return}
    }else blob=wavBlob(ab);
    const ext=fmt==='mp3'?'mp3':'wav';
    outFile=new File([blob],outName(ext),{type:blob.type});
    if(outUrl)URL.revokeObjectURL(outUrl);
    outUrl=URL.createObjectURL(blob);
    $('xau').src=outUrl;$('xres').hidden=false;
    $('xst').textContent=outFile.name+' · '+(blob.size/1048576).toFixed(1)+' MB · '+Math.round(bars*BL*sd)+' detik';
  }catch(e){
    restore();
    $('xst').textContent='Gagal merender. Coba kurangi jumlah putaran.';
  }
  b1.disabled=b2.disabled=false;
}
async function saveOut(){
  if(!outFile)return;
  try{
    if(navigator.canShare&&navigator.canShare({files:[outFile]})){await navigator.share({files:[outFile],title:outFile.name});return}
  }catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=outUrl;a.download=outFile.name;
  document.body.appendChild(a);a.click();a.remove();
  toast('Jika file tidak muncul, tekan lama pemutar lalu pilih unduh');
}
$('xgo').onclick=()=>renderAudio('wav');
$('xmp').onclick=()=>renderAudio('mp3');
$('xsv').onclick=saveOut;

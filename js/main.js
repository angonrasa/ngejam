/* Teman Jamming · titik masuk: nilai awal dan paint pertama (dimuat paling akhir). Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
keyEl.value=7;progEl.value=0;genEl.value='pop';setBpm(100);renderBuilder();renderSongs();applyInst();renderDots();
buildTr();paintSed();paintPick();tPaint(null,'Mikrofon mati');
paintSnd();if(gSnd==='nyl')smpLoad();

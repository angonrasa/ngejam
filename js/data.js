/* Teman Jamming · data bawaan: nada, progresi, genre, drum fill. Skrip biasa (bukan module): dimuat berurutan dari teman-jamming.html, semua berbagi lingkup global yang sama. */
const NOTES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const SC=[0,2,4,5,7,9,11], Q=['','m','m','','','m','dim'];
const PROGS=[
 {n:'I – V – vi – IV (pop klasik)',d:[0,4,5,3]},
 {n:'I – vi – IV – V (era 50-an)',d:[0,5,3,4]},
 {n:'vi – IV – I – V (galau)',d:[5,3,0,4]},
 {n:'I – IV – V – IV (rock)',d:[0,3,4,3]},
 {n:'I – iii – IV – V',d:[0,2,3,4]},
 {n:'ii – V – I – I (jazzy)',d:[1,4,0,0]},
 {n:'Power chord: i – iv – ♭III – ♭VI (Teen Spirit)',d:[[0,'5'],[5,'5'],[3,'5'],[8,'5']]},
 {n:'Power chord: i – ♭VII – ♭VI – ♭VII (grunge)',d:[[0,'5'],[10,'5'],[8,'5'],[10,'5']]},
 {n:'Power chord: i – ♭III – iv – ♭VII',d:[[0,'5'],[3,'5'],[5,'5'],[10,'5']]},
 {n:'Power chord: I – IV – ♭VII – IV (punk)',d:[[0,'5'],[5,'5'],[10,'5'],[5,'5']]},
 {n:'Power chord: I – ♭III – IV – V',d:[[0,'5'],[3,'5'],[5,'5'],[7,'5']]},
 {n:'Power chord: i – ♭II – i – ♭VII (gelap)',d:[[0,'5'],[1,'5'],[0,'5'],[10,'5']]},
 {n:'I – ♭III – IV – I (grunge akustik)',d:[[0,''],[3,''],[5,''],[0,'']]},
 {n:'Metal: i – ♭VI – ♭III – ♭VII (simfonik)',d:[[0,'m'],[8,''],[3,''],[10,'']]},
 {n:'Metal: i – ♭VII – ♭VI – V (epik)',d:[[0,'m'],[10,''],[8,''],[7,'']]},
 {n:'Metal: i – iv – ♭VI – V (gothic)',d:[[0,'m'],[5,'m'],[8,''],[7,'']]},
 {n:'Metal: i – ♭III – ♭VII – ♭VI (power metal)',d:[[0,'m'],[3,''],[10,''],[8,'']]},
 {n:'Metal: i – ♭II – i – V (gelap)',d:[[0,'m'],[1,''],[0,'m'],[7,'']]},
 {n:'Power chord: i – ♭VI – ♭VII – i (metal)',d:[[0,'5'],[8,'5'],[10,'5'],[0,'5']]},
 {n:'Balada: i – ♭VI – iv – V',d:[[0,'m'],[8,''],[5,'m'],[7,'']]},
 {n:'Sholawat: i – iv – V – i (klasik)',d:[[0,'m'],[5,'m'],[7,''],[0,'m']]},
 {n:'Sholawat: i – iv – i – V (naik-turun)',d:[[0,'m'],[5,'m'],[0,'m'],[7,'']]}
];
const GEN={
 pop:{n:'Pop',bpm:100,kick:[0,4],snare:[2,6],hat:[0,1,2,3,4,5,6,7],bass:{0:0,4:0,6:7},len:.9,strum:['D','','D','U','','U','D','U']},
 rock:{n:'Rock',bpm:120,kick:[0,3,4],snare:[2,6],hat:[0,1,2,3,4,5,6,7],bass:{0:0,1:0,2:0,3:0,4:0,5:0,6:0,7:0},len:.6,strum:['D','','D','U','D','','D','U']},
 balada:{n:'Balada',bpm:72,kick:[0,5],snare:[4],hat:[0,2,4,6],bass:{0:0,4:7},len:1.4,strum:['D','','','U','D','U','','']},
 reggae:{n:'Reggae',bpm:80,kick:[4],snare:[4],hat:[1,3,5,7],bass:{2:0,3:0,6:7},len:.8,strum:['','U','','U','','U','','U']},
 dangdut:{n:'Dangdut',bpm:108,kick:[],snare:[],hat:[1,3,5,7],perc:{0:'dung',2:'tak',3:'tung',4:'dung',6:'tak',7:'tung'},bass:{0:0,2:7,3:0,4:0,6:7,7:12},len:.7,strum:['D','U','','U','D','U','','U']},
 bossa:{n:'Bossa nova',bpm:120,kick:[0,3,4,7],snare:[],hat:[0,1,2,3,4,5,6,7],rim:[[0,3,6],[2,4]],bass:{0:0,3:7,4:0,7:7},len:1,strum:['D','','','U','D','U','','U']},
 funk:{n:'Funk',bpm:98,kick:[0,3,5],snare:[2,6],hat:[0,1,2,3,4,5,6,7],open:[7],bass:{0:0,3:0,4:12,5:0,7:10},len:.35,strum:['D','','','U','','U','D','']},
 country:{n:'Country',bpm:118,kick:[0,4],snare:[2,6],hat:[0,2,4,6],bass:{0:0,2:7,4:0,6:7},len:.8,strum:['D','','D','U','','D','D','U']},
 ska:{n:'Ska',bpm:150,kick:[0,4],snare:[2,6],hat:[1,3,5,7],bass:{0:0,2:7,4:12,6:7},len:.6,strum:['','U','','U','','U','','U']},
 grunge:{grp:'Grunge / Nirvana',def:{prog:6,key:5},n:'Grunge (Nirvana)',bpm:117,kick:[0,3,4],snare:[2,6],hat:[0,1,2,3,4,5,6,7],bass:{0:0,1:0,2:0,3:0,4:0,5:0,6:0,7:0},len:.7,strum:['D','D','D','D','D','D','D','D']},
 punk:{grp:'Grunge / Nirvana',def:{prog:9,key:4},n:'Punk / grunge cepat',bpm:168,kick:[0,4],snare:[2,6],hat:[0,1,2,3,4,5,6,7],bass:{0:0,1:0,2:0,3:0,4:0,5:0,6:0,7:0},len:.55,strum:['D','D','D','D','D','D','D','D']},
 slowgrunge:{grp:'Grunge / Nirvana',def:{prog:11,key:2},n:'Grunge lambat (sludge)',bpm:76,kick:[0,3],snare:[4],hat:[0,2,4,6],open:[6],bass:{0:0,3:0,4:0,6:-2},len:1.2,strum:['D','','','D','D','','U','']},
 unplug:{grp:'Grunge / Nirvana',def:{prog:12,key:4},n:'Grunge akustik (Unplugged)',bpm:96,kick:[0,5],snare:[2,6],hat:[0,2,4,6],bass:{0:0,4:0},len:1.1,strum:['D','','D','U','','U','D','U']},
 altrock:{grp:'Grunge / Nirvana',def:{prog:10,key:7},n:'Alt rock (pelan–keras)',bpm:126,kick:[0,3,4],snare:[2,6],hat:[0,2,4,6],open:[7],bass:{0:0,1:0,2:0,3:0,4:0,5:0,6:7,7:0},len:.6,strum:['D','D','D','U','D','D','D','U']},
 symmetal:{grp:'Metal / Nightwish',def:{prog:13,key:9,pad:true},padv:1.7,n:'Metal simfonik',bpm:160,kick:[0,1,3,4,5,7],snare:[2,6],hat:[0,2,4,6],open:[6],bass:{0:0,1:0,2:0,3:0,4:0,5:0,6:0,7:0},len:.35,strum:['D','','D','D','','D','D','']},
 powermetal:{grp:'Metal / Nightwish',def:{prog:16,key:2,pad:true},padv:1.7,n:'Power metal (cepat)',bpm:180,kick:[0,1,2,3,4,5,6,7],snare:[2,6],hat:[0,2,4,6],bass:{0:0,1:0,2:0,3:0,4:0,5:0,6:0,7:0},len:.3,strum:['D','D','D','D','D','D','D','D']},
 symrock:{grp:'Metal / Nightwish',def:{prog:14,key:4,pad:true},padv:1.7,n:'Rock simfonik',bpm:120,kick:[0,3,4],snare:[2,6],hat:[0,1,2,3,4,5,6,7],bass:{0:0,1:0,2:0,3:0,4:0,5:0,6:0,7:0},len:.6,strum:['D','','D','U','D','','D','U']},
 symballad:{grp:'Metal / Nightwish',def:{prog:19,key:9,pad:true},padv:2,n:'Balada simfonik',bpm:68,kick:[0,5],snare:[4],hat:[0,2,4,6],bass:{0:0,4:0},len:1.6,strum:['D','','','','D','','','U']},
 gothic:{grp:'Metal / Nightwish',def:{prog:15,key:2,pad:true},padv:1.7,n:'Gothic / doom (lambat)',bpm:84,kick:[0,3],snare:[4],hat:[0,2,4,6],bass:{0:0,3:0,4:0},len:1.3,strum:['D','','','D','D','','D','']},
 sholawat:{grp:'Sholawat klasik',def:{prog:20,key:9},n:'Sholawat klasik (rebana)',bpm:92,kick:[],snare:[],hat:[],perc:{0:'dum',2:'tak',3:'tek',4:'dum',6:'tak',7:'jing'},bass:{0:0,4:0},len:1.1,strum:['D','','D','U','D','','D','U']},
 hadrah:{grp:'Sholawat klasik',def:{prog:15,key:2},n:'Hadrah / marawis (rancak)',bpm:120,kick:[],snare:[],hat:[],perc:{0:'dum',1:'tek',2:'tak',3:'tek',4:'dum',5:'tek',6:'tak',7:'jing'},bass:{0:0,2:7,4:0,6:7},len:.7,strum:['D','','D','U','D','U','D','U']},
 qasidah:{grp:'Sholawat klasik',def:{prog:19,key:4},n:'Qasidah / gambus (Melayu)',bpm:104,kick:[],snare:[],hat:[],perc:{0:'dung',2:'tak',3:'tak',4:'dung',5:'tung',6:'tak',7:'tek'},bass:{0:0,2:7,4:0,6:7},len:.9,strum:['D','','D','U','','U','D','U']},
 syahdu:{grp:'Sholawat klasik',def:{prog:21,key:2,pad:true},padv:1.4,n:'Sholawat syahdu (pelan)',bpm:66,kick:[],snare:[],hat:[],perc:{0:'dum',4:'dum',6:'tek'},bass:{0:0,4:0},len:1.5,strum:['D','','','U','D','U','','']}
};
const FILL={
 pop:{4:'sn',5:'t3',6:'t2',7:'t1'},
 rock:{4:'sn',5:'sn',6:'t2',7:'t1'},
 balada:{6:'sn',7:'t1'},
 reggae:{6:'sn',7:'sn'},
 grunge:{4:'sn',5:'sn',6:'sn',7:'sn'},
 dangdut:{4:'dung',5:'tak',6:'tak',7:'dung'},
 bossa:{5:'rim',6:'rim',7:'rim'},
 funk:{4:'sn',5:'sn',6:'t2',7:'t1'},
 country:{5:'sn',6:'sn',7:'sn'},
 ska:{4:'sn',5:'sn',6:'sn',7:'sn'},
 punk:{4:'sn',5:'sn',6:'sn',7:'sn'},
 slowgrunge:{4:'sn',6:'t2',7:'t1'},
 unplug:{6:'sn',7:'t1'},
 altrock:{4:'sn',5:'t3',6:'t2',7:'t1'},
 symmetal:{4:'t3',5:'t3',6:'t2',7:'t1'},
 powermetal:{4:'sn',5:'t3',6:'t2',7:'t1'},
 symrock:{4:'sn',5:'sn',6:'t2',7:'t1'},
 symballad:{6:'t2',7:'t1'},
 gothic:{6:'sn',7:'t1'},
 sholawat:{4:'dum',5:'tek',6:'tak',7:'tak'},
 hadrah:{4:'dum',5:'tak',6:'tek',7:'tak'},
 qasidah:{4:'dung',5:'tak',6:'tak',7:'dung'},
 syahdu:{6:'tek',7:'tak'}
};
/* birama selain 4/4: tiap bar = 7 langkah 8th (7/8, 2+2+3) atau 10 langkah 8th (5/4, 3+2). Pola drum + bass ini menggantikan pola genre; perkusi/rim genre dilewati */
const METERP={
 7:{kick:[0,4],snare:[2],hat:[0,1,2,3,4,5,6],bass:{0:0,2:0,4:0}},
 10:{kick:[0,6],snare:[4,8],hat:[0,1,2,3,4,5,6,7,8,9],bass:{0:0,2:0,4:0,6:0,8:0}}
};

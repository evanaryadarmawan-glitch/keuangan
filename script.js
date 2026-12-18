var BUNGA=0.025;
var PAGES=[['dashboard','Dashboard'],['pendapatan','Pendapatan'],['tabungan','Tabungan'],['kuliah','Uang Kuliah'],['urgent','Dana Urgent'],['pacaran','Dana Pacaran'],['kebutuhan','Kebutuhan'],['networking','Networking'],['riwayat','Riwayat'],['pengaturan','Pengaturan']];
var CATS={bensin_makan:'Bensin + Makan',jajan:'Jajan',kuota:'Kuota',lainnya:'Lain-lain'};
var FUNDS={tabungan:'Tabungan',kuliah:'Uang Kuliah',urgent:'Dana Urgent',pacaran:'Dana Pacaran'};
function ym(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function today(){var d=new Date();return ym(d)+'-'+String(d.getDate()).padStart(2,'0')}
function fresh(){return {income:[],funds:{tabungan:[],kuliah:[],urgent:[],pacaran:[]},targets:{},needs:[],budgets:{bensin_makan:0,jajan:0,kuota:0},notes:[],month:ym(new Date())}}
function load(){try{var r=localStorage.getItem('keuanganku');if(r){var o=JSON.parse(r);return Object.assign(fresh(),o)}}catch(e){}return fresh()}
var S=load(),tabCat='bensin_makan';
function save(){S.ts=Date.now();try{localStorage.setItem('keuanganku',JSON.stringify(S))}catch(e){}push()}
function rp(n){return 'Rp'+Math.round(n).toLocaleString('id-ID')}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function tot(a){return a.reduce(function(t,x){return t+x.amt+(x.f||0)},0)}
function sum(a){return a.reduce(function(t,x){return t+x.amt},0)}
function cyc(d){return d.slice(0,7)}
function inM(x,m){return (x.u||cyc(x.d))===m}
function im(x){return x.u||cyc(x.d)}
function nextM(m){var y=+m.slice(0,4),n=+m.slice(5)+1;if(n>12){n=1;y++}return y+'-'+String(n).padStart(2,'0')}
function guessU(d){return cyc(d)}
function syncU(){var d=$('fd').value;if(d)$('fu').value=guessU(d)}
function firstMonth(){var a=S.income.map(im).filter(Boolean).sort();return a[0]||''}
function carryIn(m){if(S.carry===false)return 0;var f=firstMonth();if(!f||m<=f)return 0;var c=0,x=f;while(x<m){c+=rawStats(x).sisa;x=nextM(x)}return c}
function stats(m){var r=rawStats(m),c=carryIn(m);r.carry=c;r.sisa=r.sisa+c;return r}
function rawStats(m){
 var inc=sum(S.income.filter(function(x){return im(x)===m}));
 var fm={},al=0,fee=0;
 Object.keys(FUNDS).forEach(function(k){fm[k]=tot(S.funds[k].filter(function(x){return x.t==='masuk'&&inM(x,m)}));al+=fm[k];S.funds[k].forEach(function(x){if(inM(x,m))fee+=x.f||0})});
 var cm={},nd=0;
 Object.keys(CATS).forEach(function(k){cm[k]=sum(S.needs.filter(function(x){return x.c===k&&inM(x,m)}));nd+=cm[k]});
 return {inc:inc,fm:fm,al:al,cm:cm,nd:nd,fee:fee,sisa:inc-al-nd};
}
function fundCalc(k){
 var now=new Date(),pokok=0,bunga=0;
 S.funds[k].forEach(function(x){
  var s=x.t==='masuk'?1:-1,a=x.t==='masuk'?x.amt:x.amt+(x.f||0);pokok+=s*a;
  var days=Math.max(0,(now-new Date(x.d+'T00:00:00'))/86400000);
  bunga+=s*a*BUNGA*days/365;
 });
 return {pokok:pokok,bunga:k==='tabungan'?bunga:0};
}
/** Hitung histori bunga harian tabungan (estimasi Seabank 2,5%/tahun) */
function bungaHistory(days){
 days=days||30;
 var txs=S.funds.tabungan.slice().sort(function(a,b){return a.d<b.d?-1:1});
 var now=new Date();now.setHours(0,0,0,0);
 var result=[],bal=0,i=0;
 // Mulai dari hari paling lama yang dibutuhkan
 var start=new Date(now);start.setDate(start.getDate()-(days-1));
 // Hitung saldo di awal periode (transaksi sebelum start)
 txs.forEach(function(x){
  var xd=new Date(x.d+'T00:00:00');
  if(xd<start){
   var s=x.t==='masuk'?1:-1,a=x.t==='masuk'?x.amt:x.amt+(x.f||0);
   bal+=s*a;
  }
 });
 for(var d=0;d<days;d++){
  var day=new Date(start);day.setDate(start.getDate()+d);
  var ds=ym(day)+'-'+String(day.getDate()).padStart(2,'0');
  // Terapkan transaksi yang terjadi hari ini
  while(i<txs.length){
   var x=txs[i];
   if(x.d>ds)break;
   if(x.d===ds){
    var s=x.t==='masuk'?1:-1,a=x.t==='masuk'?x.amt:x.amt+(x.f||0);
    bal+=s*a;
   }
   i++;
  }
  var daily=bal*BUNGA/365;
  result.push({d:ds,bal:bal,bunga:daily});
 }
 return result;
}
function monthsBack(n){var r=[],d=new Date(S.month+'-01T00:00:00');for(var i=n-1;i>=0;i--){var x=new Date(d.getFullYear(),d.getMonth()-i,1);r.push(ym(x))}return r}
var BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function lbl(m){return BLN[+m.slice(5)-1]+' '+m.slice(0,4)}

function periodHint(){if(S.carry===false)return '';return '<div class="mut" style="margin-bottom:8px">Sisa bulan ini otomatis terbawa ke '+lbl(nextM(S.month))+'</div>'}
function dashboard(){
 var s=stats(S.month),h=periodHint();
 h+='<div class="grid"><div class="card hero"><h3>Sisa uang bulan ini</h3><div class="big">'+rp(s.sisa)+'</div><div class="mut" style="color:#d8f3e5">'+(s.carry?'Sisa bulan lalu '+rp(s.carry)+' + ':'')+'Pendapatan − alokasi dana − kebutuhan</div></div>';
 if(s.carry)h+='<div class="card"><h3>Sisa bulan lalu (terbawa)</h3><div class="big '+(s.carry<0?'neg':'pos')+'">'+rp(s.carry)+'</div></div>';
 h+='<div class="card"><h3>Pendapatan (gajian)</h3><div class="big">'+rp(s.inc)+'</div></div>';
 h+='<div class="card"><h3>Dialokasikan ke dana</h3><div class="big">'+rp(s.al)+'</div></div>';
 h+='<div class="card"><h3>Kebutuhan terpakai</h3><div class="big">'+rp(s.nd)+'</div></div><div class="card"><h3>Biaya admin transfer</h3><div class="big">'+rp(s.fee)+'</div></div></div>';
 if(s.inc>0){var p=Math.round((s.sisa-s.carry)/s.inc*100);h+='<div class="tip">'+(s.sisa<0?'⚠️ Pengeluaran melebihi pendapatan bulan ini.':'Kamu menyisakan <b>'+p+'%</b> dari gaji bulan ini.'+(p<20?' Coba targetkan sisa minimal 20%.':' Mantap!'))+'</div>'}
 else h+='<div class="tip">Belum ada pendapatan bulan ini. Mulai dari halaman <a href="#pendapatan">Pendapatan</a>.</div>';
 h+='<h2>Saldo dana</h2><div class="grid">';
 Object.keys(FUNDS).forEach(function(k){var c=fundCalc(k),t=+S.targets[k]||0;
  h+='<a href="#'+k+'" style="text-decoration:none;color:inherit"><div class="card"><h3>'+FUNDS[k]+'</h3><div class="big">'+rp(c.pokok+c.bunga)+'</div>';
  if(k==='tabungan')h+='<div class="mut">termasuk bunga '+rp(c.bunga)+'</div>';
  if(t>0){var pc=Math.min(100,Math.max(0,(c.pokok+c.bunga)/t*100));h+='<div class="bar"><i style="width:'+pc+'%"></i></div><div class="mut">'+Math.round(pc)+'% dari target '+rp(t)+'</div>'}
  h+='</div></a>'});
 h+='</div><h2>Kebutuhan bulan ini</h2><div class="grid">';
 Object.keys(CATS).forEach(function(k){var b=+S.budgets[k]||0,u=s.cm[k];
  h+='<div class="card"><h3>'+CATS[k]+'</h3><div class="big">'+rp(u)+'</div>';
  if(b>0)h+='<div class="bar'+(u>b?' over':'')+'"><i style="width:'+Math.min(100,u/b*100)+'%"></i></div><div class="mut">Anggaran '+rp(b)+' · '+(u>b?'lebih '+rp(u-b):'sisa '+rp(b-u))+'</div>';
  h+='</div>'});
 h+='</div><h2>6 bulan terakhir</h2><div class="card chart">'+chart()+'</div>';
 h+=dailyHtml();
 return h;
}
function chart(){
 var ms=monthsBack(6),d=ms.map(function(m){var s=stats(m);return {m:m,a:s.inc,b:s.al+s.nd}});
 var mx=Math.max.apply(null,d.map(function(x){return Math.max(x.a,x.b)}).concat([1]));
 var W=520,H=170,g='';
 d.forEach(function(x,i){var bx=20+i*84,ha=x.a/mx*120,hb=x.b/mx*120;
  g+='<rect x="'+bx+'" y="'+(130-ha)+'" width="26" height="'+ha+'" rx="4" fill="var(--ac)"/>';
  g+='<rect x="'+(bx+30)+'" y="'+(130-hb)+'" width="26" height="'+hb+'" rx="4" fill="var(--warn)"/>';
  g+='<text x="'+(bx+28)+'" y="152" text-anchor="middle" font-size="12" fill="var(--mut)">'+lbl(x.m)+'</text>'});
 return '<svg viewBox="0 0 '+W+' '+H+'" style="min-width:420px;width:100%" role="img" aria-label="Grafik pendapatan dan pengeluaran">'+g+'</svg><div class="mut"><span class="pos">■</span> Pendapatan &nbsp; <span style="color:var(--warn)">■</span> Alokasi + kebutuhan</div>';
}
function pendapatan(){
 var rows=S.income.filter(function(x){return im(x)===S.month}).sort(function(a,b){return b.d<a.d?-1:1});
 var other=S.income.filter(function(x){return x.d.slice(0,7)===S.month&&im(x)!==S.month}).sort(function(a,b){return b.d<a.d?-1:1});
 var h='<div class="card"><h3>Pendapatan untuk dipakai di '+lbl(S.month)+'</h3><div class="big">'+rp(sum(rows))+'</div></div>';
 h+='<h2>Tambah pendapatan</h2><div class="row"><label class="mut">Tanggal diterima<input type="date" id="fd" value="'+defDate()+'" oninput="syncU()" style="width:100%"></label><label class="mut">Dipakai untuk bulan<input type="month" id="fu" value="'+guessU(defDate())+'" style="width:100%"></label></div><div class="row"><input type="number" id="fa" placeholder="Jumlah (Rp)" min="0"><input id="fn" placeholder="Keterangan (mis. Gaji)"></div><button onclick="addIncome()">Simpan</button><div class="mut" style="margin-top:6px">Semua dihitung di bulan sesuai tanggalnya. Ubah "Dipakai untuk bulan" hanya jika ingin memindahkan pendapatan ke bulan lain.</div>';
 var rowFn=function(x){return '<td>Diterima '+x.d+' · untuk '+lbl(im(x))+'<br><span class="mut">'+esc(x.n)+'</span></td><td class="pos">+'+rp(x.amt)+' <button class="x" onclick="del(\'income\','+x.id+')">✕</button></td>'};
 h+='<h2>Dipakai di '+lbl(S.month)+'</h2>'+table(rows,rowFn);
 if(other.length)h+='<h2>Diterima bulan ini, dipakai bulan lain</h2>'+table(other,rowFn);
 return h;
}
function defDate(){var t=today();return t.slice(0,7)===S.month?t:S.month+'-01'}
function table(rows,fn){if(!rows.length)return '<div class="mut">Belum ada data.</div>';return '<table class="list">'+rows.map(function(x){return '<tr>'+fn(x)+'</tr>'}).join('')+'</table>'}
function addIncome(){var a=+$('fa').value;if(!(a>0))return alert('Isi jumlah dulu.');var d=$('fd').value||defDate();S.income.push({id:Date.now(),d:d,u:$('fu').value||guessU(d),amt:a,n:$('fn').value});save();render()}
function $(id){return document.getElementById(id)}
function del(kind,id,k){if(!confirm('Hapus transaksi ini?'))return;snap('Sebelum hapus transaksi');
 if(kind==='income')S.income=S.income.filter(function(x){return x.id!==id});
 else if(kind==='needs')S.needs=S.needs.filter(function(x){return x.id!==id});
 else if(kind==='notes')S.notes=S.notes.filter(function(x){return x.id!==id});
 else S.funds[kind]=S.funds[kind].filter(function(x){return x.id!==id});
 save();render();
}
function fundPage(k){
 var c=fundCalc(k),t=+S.targets[k]||0,tot=c.pokok+c.bunga;
 var rows=S.funds[k].filter(function(x){return inM(x,S.month)}).sort(function(a,b){return b.d<a.d?-1:1});
 var h='<div class="grid"><div class="card hero"><h3>Saldo '+FUNDS[k]+'</h3><div class="big">'+rp(tot)+'</div></div>';
 h+='<div class="card"><h3>Dialokasikan bulan ini</h3><div class="big">'+rp(stats(S.month).fm[k])+'</div><div class="mut">Mengurangi sisa uang bulan ini</div></div>';
 if(k==='tabungan'){
  h+='<div class="card"><h3>Bunga berjalan (2,5%/tahun)</h3><div class="big pos">'+rp(c.bunga)+'</div><div class="mut">Pokok '+rp(c.pokok)+'</div></div>';
  h+='<div class="card"><h3>Proyeksi bunga 12 bulan</h3><div class="big">'+rp(c.pokok*BUNGA)+'</div><div class="mut">Jika saldo pokok tidak berubah</div></div>';
 }
 h+='</div>';
 h+='<h2>Target</h2><div class="row"><input type="number" id="tg" placeholder="Target (Rp)" value="'+(t||'')+'"><button onclick="setTarget(\''+k+'\')">Simpan target</button></div>';
 if(t>0){var p=Math.min(100,Math.max(0,tot/t*100));h+='<div class="bar"><i style="width:'+p+'%"></i></div><div class="mut">'+Math.round(p)+'% tercapai · kurang '+rp(Math.max(0,t-tot))+'</div>'}
 var lbMasuk=k==='tabungan'?'Setor (dari gaji)':'Alokasi (dari gaji)',lbKeluar=k==='tabungan'?'Tarik':(k==='kuliah'?'Bayar kuliah':'Pakai dana');
 h+='<h2>Catat transaksi</h2><div class="row"><input type="date" id="fd" value="'+defDate()+'"><select id="ft">'+(k==='tabungan'?'':'<option value="langsung">Langsung dipakai (dari gaji)</option>')+'<option value="masuk">'+lbMasuk+'</option><option value="keluar">'+lbKeluar+'</option></select><input type="number" id="fa" placeholder="Jumlah diterima/dikirim (Rp)" min="0"><input type="number" id="fb" placeholder="Biaya admin (mis. 2500)" min="0"><input id="fn" placeholder="Keterangan"></div><button onclick="addFund(\''+k+'\')">Simpan</button>';
 h+='<div class="mut" style="margin-top:6px">Setoran: jumlah masuk ke saldo (dan dihitung bunganya), sedangkan biaya admin dipotong dari gaji dan tidak ikut saldo. Penarikan: jumlah + biaya admin dipotong dari saldo dana. Pilih "Langsung dipakai" kalau uangnya langsung dipakai (mis. beli makan lalu transfer): otomatis tercatat setor + pakai sekaligus, saldo dana tetap. Isi tanggal sesuai saat uang masuk ke rekening.</div>';
 h+='<h2>Riwayat '+lbl(S.month)+'</h2>'+table(rows,function(x){var m=x.t==='masuk';return '<td>'+x.d+'<br><span class="mut">'+esc(x.n)+(x.f?' · admin '+rp(x.f):'')+'</span></td><td class="'+(m?'pos':'neg')+'">'+(m?'+':'−')+rp(x.amt)+' <button class="x" onclick="del(\''+k+'\','+x.id+')">✕</button></td>'});

 // Histori bunga harian khusus Tabungan (Seabank)
 if(k==='tabungan'){
  var hist=bungaHistory(30);
  var dailyNow=hist.length?hist[hist.length-1].bunga:0;
  var total30=hist.reduce(function(t,x){return t+x.bunga},0);
  h+='<h2>Histori bunga harian (Seabank 2,5%/tahun)</h2>';
  h+='<div class="grid"><div class="card"><h3>Bunga hari ini (estimasi)</h3><div class="big pos">'+rp(dailyNow)+'</div><div class="mut">≈ pokok × 2,5% ÷ 365</div></div>';
  h+='<div class="card"><h3>Total bunga 30 hari terakhir</h3><div class="big pos">'+rp(total30)+'</div><div class="mut">Akumulasi estimasi harian</div></div></div>';
  h+='<div class="tip">Bunga dihitung proporsional setiap hari berdasarkan saldo pokok. Angka di bawah adalah estimasi berdasarkan transaksi yang kamu catat (bukan data resmi Seabank).</div>';
  // Tabel 14 hari terakhir (dari terbaru)
  var recent=hist.slice(-14).reverse();
  h+='<h2>14 hari terakhir</h2>';
  if(!recent.length)h+='<div class="mut">Belum ada data transaksi tabungan.</div>';
  else{
   h+='<table class="list"><thead><tr><th style="text-align:left">Tanggal</th><th style="text-align:right">Saldo pokok</th><th style="text-align:right">Bunga hari itu</th></tr></thead><tbody>';
   recent.forEach(function(x){
    h+='<tr><td>'+x.d+'</td><td style="text-align:right">'+rp(x.bal)+'</td><td class="pos" style="text-align:right">+'+rp(x.bunga)+'</td></tr>';
   });
   h+='</tbody></table>';
  }
 }
 return h;
}
function setTarget(k){S.targets[k]=+$('tg').value||0;save();render()}
function addFund(k){var a=+$('fa').value;if(!(a>0))return alert('Isi jumlah dulu.');var d=$('fd').value||defDate(),t=$('ft').value,f=+$('fb').value||0,n=$('fn').value,id=Date.now();
 if(t==='langsung'){S.funds[k].push({id:id,d:d,t:'masuk',amt:a,f:f,n:n});S.funds[k].push({id:id+1,d:d,t:'keluar',amt:a,f:0,n:n})}
 else S.funds[k].push({id:id,d:d,t:t,amt:a,f:f,n:n});save();render()}
function kebutuhan(){
 var s=stats(S.month),h='<div class="card"><h3>Total kebutuhan '+lbl(S.month)+'</h3><div class="big">'+rp(s.nd)+'</div></div>';
 h+='<h2>Pilih kategori</h2><div class="tabs">'+Object.keys(CATS).map(function(k){return '<button class="'+(k===tabCat?'on':'')+'" onclick="tabCat=\''+k+'\';render()">'+CATS[k]+'</button>'}).join('')+'</div>';
 var b=+S.budgets[tabCat]||0,u=s.cm[tabCat];
 h+='<div class="card"><h3>'+CATS[tabCat]+' bulan ini</h3><div class="big">'+rp(u)+'</div>';
 if(b>0)h+='<div class="bar'+(u>b?' over':'')+'"><i style="width:'+Math.min(100,u/b*100)+'%"></i></div><div class="mut">Anggaran '+rp(b)+' · '+(u>b?'melebihi '+rp(u-b):'sisa '+rp(b-u))+'</div>';
 h+='<div class="row"><input type="number" id="bg" placeholder="Anggaran bulanan (Rp)" value="'+(b||'')+'"><button onclick="setBudget()">Simpan anggaran</button></div></div>';
 h+='<h2>Catat pengeluaran</h2><div class="row"><input type="date" id="fd" value="'+defDate()+'"><input type="number" id="fa" placeholder="Jumlah (Rp)" min="0"><input id="fn" placeholder="Keterangan"></div><button onclick="addNeed()">Simpan</button>';
 var rows=S.needs.filter(function(x){return x.c===tabCat&&inM(x,S.month)}).sort(function(a,b){return b.d<a.d?-1:1});
 h+='<h2>Riwayat</h2>'+table(rows,function(x){return '<td>'+x.d+'<br><span class="mut">'+esc(x.n)+'</span></td><td class="neg">−'+rp(x.amt)+' <button class="x" onclick="del(\'needs\','+x.id+')">✕</button></td>'});
 return h;
}
function setBudget(){S.budgets[tabCat]=+$('bg').value||0;save();render()}
function addNeed(){var a=+$('fa').value;if(!(a>0))return alert('Isi jumlah dulu.');S.needs.push({id:Date.now(),d:$('fd').value||defDate(),c:tabCat,amt:a,n:$('fn').value});save();render()}

/** Halaman catatan Networking / NOC */
var nFotos=[],nEdit=null;
var NCAT={incident:'Incident / Trouble',kontak:'Kontak / Vendor',config:'Config / Perubahan',belajar:'Belajar / Knowledge',lainnya:'Lainnya'};
var NTA='width:100%;padding:10px;border-radius:9px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;resize:vertical;margin:8px 0';
var _db=null;
function idb(){return new Promise(function(res,rej){if(_db)return res(_db);try{var r=indexedDB.open('keuanganku_foto',1);r.onupgradeneeded=function(){r.result.createObjectStore('f')};r.onsuccess=function(){_db=r.result;res(_db)};r.onerror=function(){rej(r.error)}}catch(e){rej(e)}})}
function fotoSet(id,data){return idb().then(function(db){return new Promise(function(res,rej){var t=db.transaction('f','readwrite');t.objectStore('f').put(data,id);t.oncomplete=res;t.onerror=rej})})}
function fotoLocal(id){return idb().then(function(db){return new Promise(function(res){var q=db.transaction('f').objectStore('f').get(id);q.onsuccess=function(){res(q.result||null)};q.onerror=function(){res(null)}})}).catch(function(){return null})}
function fotoCol(){return firebase.firestore().collection('keuanganku').doc(fbUser.uid).collection('foto')}
function fotoGet(id){return fotoLocal(id).then(function(d){if(d)return d;if(!fbUser)return null;return fotoCol().doc(id).get().then(function(s){if(s.exists){var v=s.data().d;fotoSet(id,v).catch(function(){});return v}return null}).catch(function(){return null})})}
function upList(){try{return JSON.parse(localStorage.getItem('keuanganku_fotoup')||'[]')}catch(e){return []}}
function fotoUp(id,data){if(!fbUser)return;fotoCol().doc(id).set({d:data}).then(function(){var a=upList();if(a.indexOf(id)<0){a.push(id);try{localStorage.setItem('keuanganku_fotoup',JSON.stringify(a))}catch(e){}}}).catch(function(){})}
function fotoSync(){if(!fbUser)return;var up=upList();(S.notes||[]).forEach(function(n){(n.fotos||[]).forEach(function(id){if(up.indexOf(id)<0)fotoLocal(id).then(function(d){if(d)fotoUp(id,d)})})})}
function kompres(file){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);var q=0.72,d=c.toDataURL('image/jpeg',q);while(d.length>700000&&q>0.35){q-=0.1;d=c.toDataURL('image/jpeg',q)}res(d)};im.onerror=rej;im.src=r.result};r.onerror=rej;r.readAsDataURL(file)})}
function hydrateFotos(){[].forEach.call(document.querySelectorAll('img[data-foto]'),function(im){if(im.getAttribute('src'))return;fotoGet(im.getAttribute('data-foto')).then(function(d){if(d)im.src=d})})}
function showFoto(id){fotoGet(id).then(function(d){if(!d)return;var o=document.createElement('div');o.className='lb';o.onclick=function(){o.remove()};var i=document.createElement('img');i.src=d;o.appendChild(i);document.body.appendChild(o)})}
function linkify(s){return esc(s).replace(/(https?:\/\/[^\s<]+)/g,function(u){var t=u.replace(/[.,;:!?)]+$/,'');return '<a href="'+t+'" target="_blank" rel="noopener noreferrer">'+t+'</a>'+u.slice(t.length)})}
function host(u){try{return new URL(u).hostname}catch(e){return u}}
function stageHtml(){return nFotos.map(function(id){return '<div style="position:relative"><img data-foto="'+id+'" alt="Foto"><button class="x" style="position:absolute;top:0;right:0;background:var(--card)" onclick="unstage(\''+id+'\')">✕</button></div>'}).join('')}
function refreshStage(){var pv=$('npv');if(pv){pv.innerHTML=stageHtml();hydrateFotos()}}
function pickFoto(el){var fs=[].slice.call(el.files);el.value='';fs.reduce(function(p,f){return p.then(function(){return kompres(f).then(function(d){var id='f'+Date.now()+Math.floor(Math.random()*10000);return fotoSet(id,d).then(function(){nFotos.push(id)})}).catch(function(){alert('Gagal memproses foto: '+f.name)})})},Promise.resolve()).then(refreshStage)}
function unstage(id){nFotos=nFotos.filter(function(x){return x!==id});refreshStage()}
function cariNote(q){q=q.toLowerCase();[].forEach.call(document.querySelectorAll('.note-card'),function(c){c.style.display=(c.getAttribute('data-q')||'').indexOf(q)>=0?'':'none'})}
function togglePin(id){S.notes.forEach(function(n){if(n.id===id)n.pin=!n.pin});save();render()}
function editNote(id){nEdit=id;S.notes.forEach(function(n){if(n.id===id)nFotos=(n.fotos||[]).slice()});render()}
function cancelNote(){nEdit=null;nFotos=[];render()}
function networking(){
 if(!S.notes)S.notes=[];
 var en=null;if(nEdit)S.notes.forEach(function(n){if(n.id===nEdit)en=n});
 if(!en)nEdit=null;
 var h='<div class="card hero"><h3>Catatan Networking (NOC)</h3><div class="big" style="font-size:18px">Catat kontak, incident, troubleshooting, tautan, dan foto</div></div>';
 h+='<h2>'+(en?'Edit catatan':'Tambah catatan')+'</h2>';
 h+='<div class="row"><input type="date" id="nd" value="'+(en?en.d:today())+'"><input id="nt" placeholder="Judul (mis. Incident link down, Kontak vendor)" style="flex:2" value="'+esc(en?en.t:'')+'"></div>';
 h+='<div class="row"><select id="nc">'+Object.keys(NCAT).map(function(k){return '<option value="'+k+'"'+(en&&en.c===k?' selected':'')+'>'+NCAT[k]+'</option>'}).join('')+'</select></div>';
 h+='<textarea id="nb" rows="4" placeholder="Isi catatan (IP, hostname, langkah troubleshooting, nomor tiket). Tautan https:// di sini otomatis bisa diklik." style="'+NTA+'">'+esc(en?en.b:'')+'</textarea>';
 h+='<textarea id="nl" rows="2" placeholder="Tautan terkait (satu per baris), mis. https://wiki.contoh.com/panduan" style="'+NTA+'">'+esc(en?(en.links||[]).join('\n'):'')+'</textarea>';
 h+='<label class="mut">Foto (boleh pilih beberapa, otomatis dikecilkan)<input type="file" id="nfile" accept="image/*" multiple onchange="pickFoto(this)" style="width:100%;margin-top:4px"></label>';
 h+='<div class="fg" id="npv">'+stageHtml()+'</div>';
 h+='<div class="row" style="margin-top:10px"><button onclick="saveNote()">'+(en?'Simpan perubahan':'Simpan catatan')+'</button>'+(en?'<button class="ghost" onclick="cancelNote()">Batal</button>':'')+'</div>';
 var cats={all:'Semua',incident:'Incident',kontak:'Kontak',config:'Config',belajar:'Belajar',lainnya:'Lainnya'};
 var cur=window._noteCat||'all';
 h+='<h2>Daftar catatan</h2><input id="nq" placeholder="Cari catatan…" oninput="cariNote(this.value)" style="width:100%;margin-bottom:8px">';
 h+='<div class="tabs" style="overflow-x:auto">'+Object.keys(cats).map(function(k){return '<button class="'+(k===cur?'on':'')+'" onclick="window._noteCat=\''+k+'\';render()">'+cats[k]+'</button>'}).join('')+'</div>';
 var list=S.notes.slice().sort(function(a,b){if(!!a.pin!==!!b.pin)return a.pin?-1:1;return b.d<a.d?-1:b.d>a.d?1:b.id-a.id});
 if(cur!=='all')list=list.filter(function(x){return x.c===cur});
 if(!list.length)h+='<div class="mut">Belum ada catatan di sini.</div>';
 list.forEach(function(x){
  var q=((x.t||'')+' '+(x.b||'')+' '+(x.links||[]).join(' ')).toLowerCase();
  h+='<div class="card note-card" style="margin-bottom:10px" data-q="'+esc(q)+'">';
  h+='<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px"><div><div style="font-weight:600">'+(x.pin?'📌 ':'')+esc(x.t||'(tanpa judul)')+'</div><div class="mut" style="margin:2px 0 6px">'+x.d+' · <span class="badge">'+(NCAT[x.c]||x.c)+'</span></div></div>';
  h+='<div style="white-space:nowrap"><button class="ghost" style="padding:2px 8px" title="Sematkan" onclick="togglePin('+x.id+')">📌</button> <button class="ghost" style="padding:2px 8px" title="Edit" onclick="editNote('+x.id+')">✎</button> <button class="x" onclick="del(\'notes\','+x.id+')">✕</button></div></div>';
  if(x.b)h+='<div style="white-space:pre-wrap;font-size:14px;line-height:1.5;word-break:break-word">'+linkify(x.b)+'</div>';
  if((x.links||[]).length)h+='<div style="margin-top:8px">'+x.links.map(function(u){return '<a class="chip" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">🔗 '+esc(host(u))+'</a>'}).join('')+'</div>';
  if((x.fotos||[]).length)h+='<div class="fg">'+x.fotos.map(function(id){return '<img data-foto="'+id+'" alt="Foto catatan" onclick="showFoto(\''+id+'\')">'}).join('')+'</div>';
  h+='</div>';
 });
 return h;
}
function saveNote(){
 var t=$('nt').value.trim(),b=$('nb').value.trim();
 if(!t&&!b&&!nFotos.length)return alert('Isi judul, catatan, atau foto dulu.');
 var ls=$('nl').value.split('\n').map(function(s){return s.trim()}).filter(Boolean);
 for(var i=0;i<ls.length;i++){if(!/^https?:\/\/[^\s]+$/i.test(ls[i]))return alert('Tautan harus diawali http:// atau https://\n'+ls[i])}
 var o={d:$('nd').value||today(),t:t,b:b,c:$('nc').value||'lainnya',links:ls,fotos:nFotos.slice()};
 S.notes=S.notes||[];
 if(nEdit){S.notes.forEach(function(n){if(n.id===nEdit)Object.assign(n,o)})}else{o.id=Date.now();S.notes.push(o)}
 nEdit=null;nFotos=[];save();fotoSync();render();
}

function pengaturan(){
 return acct()+bakCard()+'<div class="card"><h3>Sisa uang</h3><label><input type="checkbox" '+(S.carry!==false?'checked':'')+' onchange="S.carry=this.checked;save();render()"> Sisa uang bulan lalu terbawa ke bulan berikutnya</label></div><h2>Data</h2><div class="card"><h3>Cadangkan data</h3><p class="mut">Cadangan lengkap berisi semua data dan foto catatan. Simpan file-nya di Google Drive, Telegram, atau email ke diri sendiri.</p><div class="row"><button onclick="exp()">Unduh cadangan (JSON)</button><button onclick="expShare()">Bagikan ke Drive/Telegram</button><button class="ghost" onclick="$(\'imp\').click()">Pulihkan dari file</button><input type="file" id="imp" accept=".json" style="display:none" onchange="imp(this)"></div></div>'
 +'<h2>Tampilan</h2><div class="row"><button class="ghost" onclick="theme(\'light\')">Terang</button><button class="ghost" onclick="theme(\'dark\')">Gelap</button></div>'
 +'<h2>Zona bahaya</h2><button class="ghost" style="color:var(--bad)" onclick="if(confirm(\'Hapus semua data?\')){snap(\'Sebelum hapus semua data\');S=fresh();save();render()}">Hapus semua data</button>';
}
function theme(t){document.documentElement.setAttribute('data-theme',t)}
function buatBackup(){var ids=[];(S.notes||[]).forEach(function(n){(n.fotos||[]).forEach(function(i){ids.push(i)})});return Promise.all(ids.map(function(i){return fotoLocal(i).then(function(d){return [i,d]})})).then(function(r){var o=Object.assign({},S),f={};r.forEach(function(x){if(x[1])f[x[0]]=x[1]});if(ids.length)o.fotos=f;return new Blob([JSON.stringify(o)],{type:'application/json'})})}
function exp(){try{localStorage.setItem('keuanganku_dl',String(Date.now()))}catch(e){}buatBackup().then(function(b){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='keuanganku-backup-'+today()+'.json';a.click()})}
function expShare(){buatBackup().then(function(b){var f=new File([b],'keuanganku-backup-'+today()+'.json',{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){try{localStorage.setItem('keuanganku_dl',String(Date.now()))}catch(e){}navigator.share({files:[f],title:'Cadangan Keuanganku'}).catch(function(){})}else{exp()}})}
function imp(el){var f=el.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var nw=Object.assign(fresh(),JSON.parse(r.result));snap('Sebelum pulihkan dari file');var fo=nw.fotos;delete nw.fotos;S=nw;save();Promise.all(Object.keys(fo||{}).map(function(k){return fotoSet(k,fo[k])})).then(function(){fotoSync();render();alert('Data dipulihkan.')})}catch(e){alert('File tidak valid.')}};r.readAsText(f)}
function kasEvents(){
 var f=firstMonth();if(!f)return [];
 var e=[];
 S.income.forEach(function(x){e.push({d:x.d,id:x.id,v:x.amt})});
 Object.keys(FUNDS).forEach(function(k){S.funds[k].forEach(function(x){if(x.t==='masuk')e.push({d:x.d,id:x.id,v:-(x.amt+(x.f||0))})})});
 S.needs.forEach(function(x){e.push({d:x.d,id:x.id,v:-x.amt})});
 e=e.filter(function(x){return x.d.slice(0,7)>=f});
 e.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.id-b.id});
 var b=0;e.forEach(function(x){b+=x.v;x.bal=b});return e;
}
function dailyHtml(){
 var ev=kasEvents().filter(function(x){return x.d.slice(0,7)===S.month});
 if(!ev.length)return '';
 var days={},ord=[];
 ev.forEach(function(x){if(!days[x.d]){days[x.d]={m:0,k:0,b:0};ord.push(x.d)}var o=days[x.d];if(x.v>0)o.m+=x.v;else o.k-=x.v;o.b=x.bal});
 ord.sort().reverse();
 return '<h2>Rincian per hari</h2><div class="card" style="overflow-x:auto"><table class="list"><tr><td><b>Tanggal</b></td><td><b>Masuk</b></td><td><b>Keluar</b></td><td><b>Saldo kas</b></td></tr>'+ord.map(function(d){var o=days[d];return '<tr><td>'+d.slice(8)+' '+BLN[+d.slice(5,7)-1]+'</td><td class="pos">'+(o.m?'+'+rp(o.m):'-')+'</td><td class="neg">'+(o.k?'−'+rp(o.k):'-')+'</td><td>'+rp(o.b)+'</td></tr>'}).join('')+'</table><div class="mut" style="margin-top:6px">Saldo kas = pendapatan − alokasi dana − kebutuhan, kumulatif. Seharusnya sama dengan saldo rekening utama (mis. BRImo).</div></div>';
}
function nTrx(o){return (o.income||[]).length+(o.needs||[]).length+Object.keys(o.funds||{}).reduce(function(t,k){return t+(o.funds[k]||[]).length},0)}
function bakList(){try{return JSON.parse(localStorage.getItem('keuanganku_bak')||'[]')}catch(e){return []}}
function snap(why){try{if(!nTrx(S))return;var a=bakList(),s=JSON.stringify(S);if(a.length&&a[0].s===s)return;a.unshift({t:Date.now(),w:why,s:s});localStorage.setItem('keuanganku_bak',JSON.stringify(a.slice(0,15)))}catch(e){}}
function dailySnap(){try{if(nTrx(S)&&localStorage.getItem('keuanganku_bakday')!==today()){snap('Cadangan harian');localStorage.setItem('keuanganku_bakday',today())}}catch(e){}}
function bakRestore(i){var b=bakList()[i];if(!b||!confirm('Pulihkan salinan ini? Data saat ini disimpan dulu sebagai cadangan.'))return;try{var nw=JSON.parse(b.s);snap('Sebelum pulihkan salinan');S=Object.assign(fresh(),nw);save();render()}catch(e){alert('Salinan rusak.')}}
function bakCard(){
 var a=bakList(),dl='';try{dl=localStorage.getItem('keuanganku_dl')}catch(e){}
 var h='<div class="card"><h3>Cadangan otomatis</h3><p class="mut">Tersimpan di browser ini: sekali sehari saat dipakai, dan sebelum menghapus atau memulihkan data (maks. 15 salinan terakhir). Salinan ini ikut hilang kalau data browser dihapus, jadi tetap unduh file cadangan.</p><p class="mut">'+(dl?'Terakhir unduh file cadangan: '+new Date(+dl).toLocaleString('id-ID'):'Kamu belum pernah mengunduh file cadangan.')+'</p>';
 if(!a.length)h+='<div class="mut">Belum ada salinan.</div>';
 else h+='<table class="list">'+a.map(function(b,i){var o={};try{o=JSON.parse(b.s)}catch(e){}return '<tr><td>'+new Date(b.t).toLocaleString('id-ID')+'<br><span class="mut">'+esc(b.w)+' · '+nTrx(o)+' transaksi</span></td><td><button class="ghost" onclick="bakRestore('+i+')">Pulihkan</button></td></tr>'}).join('')+'</table>';
 return h+'</div><h2>Pengaturan lain</h2>';
}
var riwF='all';
function riwayat(){
 var it=[];
 S.income.forEach(function(x){it.push({d:x.d,id:x.id,j:'Pendapatan',n:x.n,v:x.amt,p:im(x),c:1})});
 Object.keys(FUNDS).forEach(function(k){S.funds[k].forEach(function(x){var m=x.t==='masuk';it.push({d:x.d,id:x.id,j:FUNDS[k]+(m?' · setor':' · keluar dari dana'),n:(x.n||'')+(x.f?' · admin '+rp(x.f):''),v:m?-(x.amt+(x.f||0)):-x.amt,p:x.u||cyc(x.d),c:m?1:0})})});
 S.needs.forEach(function(x){it.push({d:x.d,id:x.id,j:CATS[x.c]||x.c,n:x.n,v:-x.amt,p:x.u||cyc(x.d),c:1})});
 var ms=[];it.forEach(function(x){var m=x.d.slice(0,7);if(ms.indexOf(m)<0)ms.push(m)});ms.sort().reverse();
 var bm={};kasEvents().forEach(function(e){bm[e.id]=e.bal});
 var list=it.filter(function(x){return riwF==='all'||x.d.slice(0,7)===riwF}).sort(function(a,b){return a.d<b.d?1:a.d>b.d?-1:b.id-a.id});
 var masuk=0,keluar=0;list.forEach(function(x){if(!x.c)return;if(x.v>0)masuk+=x.v;else keluar-=x.v});
 var h='<div class="grid"><div class="card"><h3>Uang masuk</h3><div class="big pos">'+rp(masuk)+'</div></div><div class="card"><h3>Uang keluar dari gaji</h3><div class="big neg">'+rp(keluar)+'</div></div><div class="card"><h3>Selisih</h3><div class="big">'+rp(masuk-keluar)+'</div></div></div>';
 h+='<h2>Filter tanggal</h2><select onchange="riwF=this.value;render()" style="width:100%"><option value="all">Semua transaksi</option>'+ms.map(function(m){return '<option value="'+m+'"'+(m===riwF?' selected':'')+'>Tanggal '+lbl(m)+'</option>'}).join('')+'</select>';
 h+='<div class="mut" style="margin-top:6px">Urut menurut tanggal sebenarnya, tidak terpengaruh periode gajian. Penarikan/pemakaian dana tidak dihitung ke total.</div>';
 h+='<h2>Transaksi</h2>'+table(list,function(x){return '<td>'+x.d+'<br><span class="mut">'+esc(x.j)+(x.n?' · '+esc(x.n):'')+' · periode '+lbl(x.p)+'</span></td><td class="'+(!x.c?'mut':x.v>0?'pos':'neg')+'">'+(x.v>0?'+':'−')+rp(Math.abs(x.v))+(bm[x.id]!==undefined&&x.c?'<br><span class="mut">saldo '+rp(bm[x.id])+'</span>':'')+'</td>'});
 return h;
}
function render(){
 var p=(location.hash||'#dashboard').slice(1);
 if(!PAGES.some(function(x){return x[0]===p}))p='dashboard';
 $('nav').innerHTML=PAGES.map(function(x){return '<a href="#'+x[0]+'" class="'+(x[0]===p?'on':'')+'">'+x[1]+'</a>'}).join('');
 $('bln').value=S.month;
 var html;
 if(p==='dashboard')html=dashboard();
 else if(p==='pendapatan')html=pendapatan();
 else if(p==='kebutuhan')html=kebutuhan();
 else if(p==='networking')html=networking();
  else if(p==='riwayat')html=riwayat();
 else if(p==='pengaturan')html=pengaturan();
 else html=fundPage(p);
 $('app').innerHTML=html;
 window.scrollTo(0,0);hydrateFotos();
}
$('bln').addEventListener('change',function(){if(this.value){S.month=this.value;save();render()}});
window.addEventListener('hashchange',render);
var fbUser=null,docRef=null,pushT=null,unsub=null,fbOK=false;
function setSync(t){var e=$('sync');if(e)e.textContent=t}
function push(){if(!docRef)return;clearTimeout(pushT);pushT=setTimeout(function(){docRef.set({data:JSON.stringify(S),ts:S.ts}).then(function(){setSync('☁️ Tersinkron')}).catch(function(){setSync('⚠️ Gagal sinkron')})},600)}
function acct(){
 if(!fbOK)return '<div class="card"><h3>Sinkronisasi HP ↔ Laptop</h3><p class="mut">Belum aktif. Isi file firebase-config.js dengan konfigurasi Firebase kamu, lalu muat ulang halaman.</p></div><h2>Pengaturan</h2>';
 if(fbUser)return '<div class="card"><h3>Sinkronisasi aktif</h3><p class="mut">Masuk sebagai '+esc(fbUser.email)+'</p><button class="ghost" onclick="firebase.auth().signOut()">Keluar</button></div><h2>Pengaturan</h2>';
 return '<div class="card"><h3>Masuk untuk sinkronisasi</h3><div class="row"><input type="email" id="em" placeholder="Email"><input type="password" id="pw" placeholder="Kata sandi (min. 6 karakter)"></div><div class="row"><button onclick="authGo(false)">Masuk</button><button class="ghost" onclick="authGo(true)">Daftar akun baru</button></div></div><h2>Pengaturan</h2>';
}
function authGo(reg){var a=firebase.auth(),e=$('em').value,p=$('pw').value;(reg?a.createUserWithEmailAndPassword(e,p):a.signInWithEmailAndPassword(e,p)).catch(function(x){alert('Gagal: '+x.message)})}
function initFb(){
 try{
  if(!(window.firebase&&window.FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey))return;
  firebase.initializeApp(FIREBASE_CONFIG);fbOK=true;setSync('☁️ Belum masuk');
  firebase.auth().onAuthStateChanged(function(u){
   fbUser=u;if(unsub){unsub();unsub=null}docRef=null;
   if(!u){setSync('☁️ Belum masuk');render();return}
   docRef=firebase.firestore().collection('keuanganku').doc(u.uid);fotoSync();
   setSync('☁️ Menyambung…');
   unsub=docRef.onSnapshot(function(docSnap){
    if(docSnap.metadata.hasPendingWrites)return;
    if(!docSnap.exists){push();return}
    var r=docSnap.data();
    if(r.ts>(S.ts||0)){snap('Sebelum terima data dari cloud');try{S=Object.assign(fresh(),JSON.parse(r.data));S.ts=r.ts;localStorage.setItem('keuanganku',JSON.stringify(S))}catch(e){}setSync('☁️ Tersinkron');render()}
    else if(r.ts<(S.ts||0))push();
    else setSync('☁️ Tersinkron');
   },function(){setSync('⚠️ Gagal sinkron')});
   render();
  });
 }catch(e){setSync('⚠️ Firebase error')}
}
dailySnap();
render();
initFb();

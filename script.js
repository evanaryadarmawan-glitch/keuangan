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
function del(kind,id,k){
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
function networking(){
 if(!S.notes)S.notes=[];
 var h='<div class="card hero"><h3>Catatan Networking (NOC)</h3><div class="big" style="font-size:18px">Catat kontak, incident, troubleshooting, dan pengetahuan jaringan</div></div>';
 h+='<h2>Tambah catatan</h2>';
 h+='<div class="row"><input type="date" id="nd" value="'+today()+'"><input id="nt" placeholder="Judul (mis. Incident link down, Kontak vendor)" style="flex:2"></div>';
 h+='<div class="row"><select id="nc"><option value="incident">Incident / Trouble</option><option value="kontak">Kontak / Vendor</option><option value="config">Config / Perubahan</option><option value="belajar">Belajar / Knowledge</option><option value="lainnya">Lainnya</option></select></div>';
 h+='<textarea id="nb" rows="4" placeholder="Isi catatan... (bisa tulis IP, hostname, langkah troubleshooting, nomor tiket, dll.)" style="width:100%;padding:10px;border-radius:9px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;resize:vertical;margin:8px 0"></textarea>';
 h+='<button onclick="addNote()">Simpan catatan</button>';

 // Filter kategori
 var cats={all:'Semua',incident:'Incident',kontak:'Kontak',config:'Config',belajar:'Belajar',lainnya:'Lainnya'};
 var cur=window._noteCat||'all';
 h+='<h2>Daftar catatan</h2><div class="tabs">'+Object.keys(cats).map(function(k){return '<button class="'+(k===cur?'on':'')+'" onclick="window._noteCat=\''+k+'\';render()">'+cats[k]+'</button>'}).join('')+'</div>';

 var list=S.notes.slice().sort(function(a,b){return b.d<a.d?-1:b.d>a.d?1:b.id-a.id});
 if(cur!=='all')list=list.filter(function(x){return x.c===cur});
 if(!list.length)h+='<div class="mut">Belum ada catatan. Mulai catat incident atau kontak penting di sini.</div>';
 else{
  list.forEach(function(x){
   var label={incident:'Incident / Trouble',kontak:'Kontak / Vendor',config:'Config / Perubahan',belajar:'Belajar / Knowledge',lainnya:'Lainnya'}[x.c]||x.c;
   h+='<div class="card note-card" style="margin-bottom:10px">';
   h+='<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">';
   h+='<div><div style="font-weight:600">'+esc(x.t||'(tanpa judul)')+'</div>';
   h+='<div class="mut" style="margin:2px 0 6px">'+x.d+' · '+label+'</div></div>';
   h+='<button class="x" onclick="del(\'notes\','+x.id+')">✕</button></div>';
   h+='<div style="white-space:pre-wrap;font-size:14px;line-height:1.5">'+esc(x.b||'')+'</div>';
   h+='</div>';
  });
 }
 return h;
}
function addNote(){
 var t=$('nt').value.trim(),b=$('nb').value.trim();
 if(!t&&!b)return alert('Isi judul atau isi catatan dulu.');
 S.notes=S.notes||[];
 S.notes.push({id:Date.now(),d:$('nd').value||today(),t:t,b:b,c:$('nc').value||'lainnya'});
 save();render();
}

function pengaturan(){
 return acct()+'<div class="card"><h3>Sisa uang</h3><label><input type="checkbox" '+(S.carry!==false?'checked':'')+' onchange="S.carry=this.checked;save();render()"> Sisa uang bulan lalu terbawa ke bulan berikutnya</label></div><h2>Data</h2><div class="card"><h3>Cadangkan data</h3><p class="mut">Data tersimpan di browser ini saja. Unduh cadangan agar aman.</p><div class="row"><button onclick="exp()">Unduh cadangan (JSON)</button><button class="ghost" onclick="$(\'imp\').click()">Pulihkan dari file</button><input type="file" id="imp" accept=".json" style="display:none" onchange="imp(this)"></div></div>'
 +'<h2>Tampilan</h2><div class="row"><button class="ghost" onclick="theme(\'light\')">Terang</button><button class="ghost" onclick="theme(\'dark\')">Gelap</button></div>'
 +'<h2>Zona bahaya</h2><button class="ghost" style="color:var(--bad)" onclick="if(confirm(\'Hapus semua data?\')){S=fresh();save();render()}">Hapus semua data</button>';
}
function theme(t){document.documentElement.setAttribute('data-theme',t)}
function exp(){var b=new Blob([JSON.stringify(S)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='keuanganku-backup.json';a.click()}
function imp(el){var f=el.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{S=Object.assign(fresh(),JSON.parse(r.result));save();render();alert('Data dipulihkan.')}catch(e){alert('File tidak valid.')}};r.readAsText(f)}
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
 window.scrollTo(0,0);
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
   docRef=firebase.firestore().collection('keuanganku').doc(u.uid);
   setSync('☁️ Menyambung…');
   unsub=docRef.onSnapshot(function(snap){
    if(snap.metadata.hasPendingWrites)return;
    if(!snap.exists){push();return}
    var r=snap.data();
    if(r.ts>(S.ts||0)){try{S=Object.assign(fresh(),JSON.parse(r.data));S.ts=r.ts;localStorage.setItem('keuanganku',JSON.stringify(S))}catch(e){}setSync('☁️ Tersinkron');render()}
    else if(r.ts<(S.ts||0))push();
    else setSync('☁️ Tersinkron');
   },function(){setSync('⚠️ Gagal sinkron')});
   render();
  });
 }catch(e){setSync('⚠️ Firebase error')}
}
render();
initFb();

(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var nf=function(n,d){return Number(n).toLocaleString('id-ID',{maximumFractionDigits:d==null?1:d})};

/* [latin, arab, jumlah ayat] urut nomor surah 1..114 */
var SURAH=[
["Al-Fatihah","الفاتحة",7],["Al-Baqarah","البقرة",286],["Ali 'Imran","آل عمران",200],["An-Nisa'","النساء",176],["Al-Ma'idah","المائدة",120],
["Al-An'am","الأنعام",165],["Al-A'raf","الأعراف",206],["Al-Anfal","الأنفال",75],["At-Taubah","التوبة",129],["Yunus","يونس",109],
["Hud","هود",123],["Yusuf","يوسف",111],["Ar-Ra'd","الرعد",43],["Ibrahim","إبراهيم",52],["Al-Hijr","الحجر",99],
["An-Nahl","النحل",128],["Al-Isra'","الإسراء",111],["Al-Kahf","الكهف",110],["Maryam","مريم",98],["Thaha","طه",135],
["Al-Anbiya'","الأنبياء",112],["Al-Hajj","الحج",78],["Al-Mu'minun","المؤمنون",118],["An-Nur","النور",64],["Al-Furqan","الفرقان",77],
["Asy-Syu'ara'","الشعراء",227],["An-Naml","النمل",93],["Al-Qashash","القصص",88],["Al-'Ankabut","العنكبوت",69],["Ar-Rum","الروم",60],
["Luqman","لقمان",34],["As-Sajdah","السجدة",30],["Al-Ahzab","الأحزاب",73],["Saba'","سبأ",54],["Fathir","فاطر",45],
["Yasin","يس",83],["Ash-Shaffat","الصافات",182],["Shad","ص",88],["Az-Zumar","الزمر",75],["Ghafir","غافر",85],
["Fushshilat","فصلت",54],["Asy-Syura","الشورى",53],["Az-Zukhruf","الزخرف",89],["Ad-Dukhan","الدخان",59],["Al-Jatsiyah","الجاثية",37],
["Al-Ahqaf","الأحقاف",35],["Muhammad","محمد",38],["Al-Fath","الفتح",29],["Al-Hujurat","الحجرات",18],["Qaf","ق",45],
["Adz-Dzariyat","الذاريات",60],["Ath-Thur","الطور",49],["An-Najm","النجم",62],["Al-Qamar","القمر",55],["Ar-Rahman","الرحمن",78],
["Al-Waqi'ah","الواقعة",96],["Al-Hadid","الحديد",29],["Al-Mujadilah","المجادلة",22],["Al-Hasyr","الحشر",24],["Al-Mumtahanah","الممتحنة",13],
["Ash-Shaff","الصف",14],["Al-Jumu'ah","الجمعة",11],["Al-Munafiqun","المنافقون",11],["At-Taghabun","التغابن",18],["Ath-Thalaq","الطلاق",12],
["At-Tahrim","التحريم",12],["Al-Mulk","الملك",30],["Al-Qalam","القلم",52],["Al-Haqqah","الحاقة",52],["Al-Ma'arij","المعارج",44],
["Nuh","نوح",28],["Al-Jinn","الجن",28],["Al-Muzzammil","المزمل",20],["Al-Muddatstsir","المدثر",56],["Al-Qiyamah","القيامة",40],
["Al-Insan","الإنسان",31],["Al-Mursalat","المرسلات",50],["An-Naba'","النبأ",40],["An-Nazi'at","النازعات",46],["'Abasa","عبس",42],
["At-Takwir","التكوير",29],["Al-Infithar","الانفطار",19],["Al-Muthaffifin","المطففين",36],["Al-Insyiqaq","الانشقاق",25],["Al-Buruj","البروج",22],
["Ath-Thariq","الطارق",17],["Al-A'la","الأعلى",19],["Al-Ghasyiyah","الغاشية",26],["Al-Fajr","الفجر",30],["Al-Balad","البلد",20],
["Asy-Syams","الشمس",15],["Al-Lail","الليل",21],["Adh-Dhuha","الضحى",11],["Al-Insyirah","الشرح",8],["At-Tin","التين",8],
["Al-'Alaq","العلق",19],["Al-Qadr","القدر",5],["Al-Bayyinah","البينة",8],["Az-Zalzalah","الزلزلة",8],["Al-'Adiyat","العاديات",11],
["Al-Qari'ah","القارعة",11],["At-Takatsur","التكاثر",8],["Al-'Ashr","العصر",3],["Al-Humazah","الهمزة",9],["Al-Fil","الفيل",5],
["Quraisy","قريش",4],["Al-Ma'un","الماعون",7],["Al-Kautsar","الكوثر",3],["Al-Kafirun","الكافرون",6],["An-Nashr","النصر",3],
["Al-Masad","المسد",5],["Al-Ikhlash","الإخلاص",4],["Al-Falaq","الفلق",5],["An-Nas","الناس",6]
];

var S={santri:[],setoran:[],mode:'loading',ready:false,canWrite:false,user:null,sel:null,sort:'nama',sig:null,err:''};

/* ---------- tanggal ---------- */
function ymd(d){var m=d.getMonth()+1,k=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(k<10?'0':'')+k}
function parse(s){var p=String(s).split('-');return new Date(+p[0],+p[1]-1,+p[2])}
var NOW=new Date(),TODAY=ymd(NOW),BULAN=TODAY.slice(0,7);
function ago(s){return Math.round((parse(TODAY)-parse(s))/864e5)}
function rel(n){return n<=0?'Hari ini':n===1?'Kemarin':n+' hari lalu'}
function tglPanjang(s){return parse(s).toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
function newId(){return 'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}

/* ---------- data contoh ---------- */
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var JUZ_SURAH={30:[78,114],29:[67,77],28:[58,66],27:[51,57],26:[46,50]};
function makeSample(){
  var r=rng(20261031),santri=[],setoran=[];
  var base=[
    ['Muhammad Faris','Halaqah A',20,{30:20,29:20,28:20,27:14}],
    ['Abdullah Rizki','Halaqah A',20,{30:20,29:20,28:9}],
    ['Ahmad Zaki','Halaqah B',15,{30:20,29:11}],
    ['Umar Hakim','Halaqah B',20,{30:20,29:20,28:20,27:20,26:20,25:6}],
    ['Yusuf Alfarizi','Halaqah C',10,{30:13}],
    ['Bilal Ramadhan','Halaqah C',15,{30:20,29:3}]
  ];
  var activity=[0.95,0.8,0.6,0.9,0.35,0.15];
  base.forEach(function(b,i){
    var id='contoh-s'+(i+1);
    santri.push({id:id,nama:b[0],halaqah:b[1],target:b[2],dasar:b[3],contoh:true});
    var juzNow=Math.min.apply(null,Object.keys(b[3]).map(Number));
    var stopFrom=i===5?9:i===4?4:0;
    for(var d=stopFrom;d<14;d++){
      if(r()>activity[i])continue;
      var jenis=r()<0.65?'ziyadah':'murajaah';
      var j=jenis==='ziyadah'?juzNow:Math.min(30,juzNow+1+Math.floor(r()*3));
      var rg=JUZ_SURAH[j]||[2,45];
      var sn=rg[0]+Math.floor(r()*(rg[1]-rg[0]+1));
      var ay=SURAH[sn-1][2];
      var dari=1+Math.floor(r()*Math.max(1,ay-4));
      var smp=Math.min(ay,dari+1+Math.floor(r()*8));
      var nl=r();
      setoran.push({id:'contoh-t'+i+'-'+d,santriId:id,tanggal:ymd(new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate()-d)),
        jenis:jenis,juz:j,surah:sn,dari:dari,sampai:smp,
        halaman:jenis==='ziyadah'?[0.5,0.75,1,1.25][Math.floor(r()*4)]:[1,2,3][Math.floor(r()*3)],
        nilai:nl<0.65?'lancar':nl<0.9?'cukup':'ulang',
        catatan:'',contoh:true});
    }
  });
  return {santri:santri,setoran:setoran};
}

/* ---------- penyimpanan (server sendiri, tanpa Firebase) ---------- */
function api(method,url,body){
  var opt={method:method,credentials:'same-origin',headers:{}};
  if(body!==undefined){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(body)}
  return fetch(url,opt).then(function(r){
    return r.json().catch(function(){return {}}).then(function(j){
      if(!r.ok){
        var e=new Error(j.error||'Permintaan gagal. Coba lagi.');e.status=r.status;
        if(r.status===401&&S.user&&url!=='/api/login'){sesiHabis()}
        throw e;
      }
      return j;
    });
  },function(){var e=new Error('Server tidak bisa dihubungi. Periksa koneksi internet lalu coba lagi.');e.status=0;throw e});
}
function cleanRec(o){var c={};Object.keys(o).forEach(function(k){if(k!=='id')c[k]=o[k]});return c}
function upsertLocal(col,rec){var a=S[col],i=a.findIndex(function(x){return x.id===rec.id});if(i<0)a.push(rec);else a[i]=rec}
function putDoc(col,rec){
  return api('PUT','/api/'+col+'/'+encodeURIComponent(rec.id),cleanRec(rec)).then(function(r){upsertLocal(col,r.record||rec);renderAll()});
}
function delDoc(col,id){
  return api('DELETE','/api/'+col+'/'+encodeURIComponent(id)).then(function(){
    S[col]=S[col].filter(function(x){return x.id!==id});
    if(col==='santri')S.setoran=S.setoran.filter(function(t){return t.santriId!==id});
    renderAll();
  });
}
function loadData(){
  return api('GET','/api/data').then(function(d){
    var sig=JSON.stringify(d),sama=S.ready&&sig===S.sig;
    S.sig=sig;S.mode='server';
    if(sama){setStatus();return}
    S.santri=d.santri||[];S.setoran=d.setoran||[];S.ready=true;
    if(S.sel&&!S.santri.some(function(s){return s.id===S.sel}))S.sel=null;
    renderAll();
  });
}
var pollT=null;
function startPoll(){
  stopPoll();
  pollT=setInterval(function(){if(document.hidden||!S.ready)return;loadData().catch(function(){S.mode='offline';setStatus()})},20000);
}
function stopPoll(){if(pollT){clearInterval(pollT);pollT=null}}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&pollT&&S.ready)loadData().catch(function(){})});


/* ---------- hitungan ---------- */
function stat(s){
  var juz={};Object.keys(s.dasar||{}).forEach(function(k){juz[k]=Math.min(20,+s.dasar[k]||0)});
  var bulan=0,last=null,zi=0;
  S.setoran.forEach(function(t){
    if(t.santriId!==s.id)return;
    if(!last||t.tanggal>last)last=t.tanggal;
    if(t.jenis==='ziyadah'){
      juz[t.juz]=Math.min(20,(juz[t.juz]||0)+(+t.halaman||0));
      if(String(t.tanggal).slice(0,7)===BULAN)bulan+=(+t.halaman||0);
    }
  });
  var total=0;Object.keys(juz).forEach(function(k){total+=juz[k]});
  var since=last?ago(last):null;
  return {juz:juz,total:total,bulan:bulan,last:last,since:since};
}
function statusPill(since){
  if(since==null)return '<span class="pill warn">Belum setor</span>';
  if(since<=2)return '<span class="pill good">Aktif</span>';
  if(since<=6)return '<span class="pill warn">'+since+' hari tak setor</span>';
  return '<span class="pill bad">'+since+' hari tak setor</span>';
}
function nilaiPill(n){
  return n==='lancar'?'<span class="pill good">Lancar</span>':n==='cukup'?'<span class="pill warn">Cukup</span>':'<span class="pill bad">Perlu diulang</span>';
}
function nameOf(id){var s=S.santri.find(function(x){return x.id===id});return s?s.nama:'(santri dihapus)'}
function ayatText(t){
  var sr=SURAH[(+t.surah||1)-1]||SURAH[0];
  return '<span class="ar" dir="rtl">'+esc(sr[1])+'</span> '+esc(sr[0])+' ayat '+esc(t.dari)+(t.sampai!==t.dari?'–'+esc(t.sampai):'');
}
function sorted(){return S.setoran.slice().sort(function(a,b){return a.tanggal<b.tanggal?1:a.tanggal>b.tanggal?-1:(a.id<b.id?1:-1)})}

/* ---------- render ---------- */
function setStatus(){
  var el=$('#status'),t,m;
  if(S.mode==='offline'){m='loading';t='Terputus dari server, mencoba lagi…'}
  else if(S.mode==='error'){m='loading';t='Data gagal dimuat'}
  else if(!S.ready){m='loading';t='Memuat data…'}
  else if(S.user){m='cloud';t='Tersimpan di server, dibagikan ke semua pengguna'}
  else{m='local';t='Mode pengunjung: hanya bisa melihat'}
  el.dataset.m=m;el.lastChild.textContent=t;
  $('#akunNama').textContent=S.user?S.user.username:'Pengunjung';
  var bt=$('#akunBtn');bt.textContent=S.user?'Keluar':'Masuk';bt.className='btn'+(S.user?'':' pri');
}
function renderBanner(){
  var h='',hasContoh=S.santri.some(function(s){return s.contoh});
  if(S.mode==='error')h+='<div class="banner"><span>'+esc(S.err||'Data tidak bisa dimuat.')+'</span><button class="btn" id="coba">Coba lagi</button></div>';
  else if(!S.canWrite)h+='<div class="banner"><span>Anda membuka halaman ini sebagai <b>pengunjung</b>, jadi data hanya bisa dilihat. Masuk dengan akun pengelola untuk mengubah data.</span><button class="btn pri" id="bannerMasuk">Masuk</button></div>';
  if(S.ready&&hasContoh&&S.canWrite)h+='<div class="banner"><span><b>Data contoh.</b> Nama dan setoran di bawah hanya contoh agar Anda bisa mencoba tampilannya.</span><button class="btn" id="hapusContoh">Hapus data contoh</button></div>';
  $('#banner').innerHTML=h;
  var b=$('#hapusContoh');if(b)b.onclick=hapusContoh;
  b=$('#bannerMasuk');if(b)b.onclick=keLogin;
  b=$('#coba');if(b)b.onclick=muatAwal;
}
function emptyState(){
  var acts=S.canWrite?'<div class="acts"><a class="btn pri" href="#santri" style="text-decoration:none">Tambah santri</a><button class="btn" data-act="contoh">Muat data contoh</button></div>':'';
  return '<div class="empty"><b>Belum ada data santri</b>'+(S.canWrite?'Tambahkan santri dulu, lalu catat setoran hafalan mereka.':'Pengelola belum menambahkan data santri.')+acts+'</div>';
}
function bindEmpty(root){var b=root.querySelector('[data-act="contoh"]');if(b)b.onclick=muatContoh}

/* ---------- animasi ---------- */
var lastCU={};
function cu(v,d){return '<span class="cu" data-v="'+v+'" data-d="'+(d||0)+'">'+nf(v,d||0)+'</span>'}
function countUp(){
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('#tiles .cu').forEach(function(el,i){
    var v=+el.dataset.v,d=+el.dataset.d,from=lastCU[i]==null?0:lastCU[i];lastCU[i]=v;
    if(reduce||from===v)return;
    var t0=performance.now(),dur=900;
    (function step(t){var p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=nf(from+(v-from)*e,d);if(p<1)requestAnimationFrame(step)})(t0);
  });
}
function moveInk(){
  var a=document.querySelector('nav.tabs a[aria-current="page"]'),k=document.querySelector('nav.tabs .ink');
  if(a&&k){k.style.width=a.offsetWidth+'px';k.style.height=a.offsetHeight+'px';k.style.transform='translate('+a.offsetLeft+'px,'+a.offsetTop+'px)';k.classList.add('on')}
}
window.addEventListener('resize',moveInk);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(moveInk);
document.addEventListener('pointerdown',function(e){
  var b=e.target.closest&&e.target.closest('.btn');if(!b)return;
  var r=b.getBoundingClientRect();b.style.setProperty('--rx',(e.clientX-r.left)+'px');b.style.setProperty('--ry',(e.clientY-r.top)+'px');
  b.classList.remove('rip');void b.offsetWidth;b.classList.add('rip');
});

function renderBeranda(){
  if(!S.ready){$('#tiles').innerHTML='';$('#progres').innerHTML='<div class="empty">Memuat data…</div>';$('#terbaru').innerHTML='';$('#chart').innerHTML='';return}
  var st=S.santri.map(function(s){return {s:s,x:stat(s)}});
  var hariIni=st.filter(function(o){return o.x.since===0}).length;
  var ziBulan=0,capai=0;
  st.forEach(function(o){ziBulan+=o.x.bulan;if(o.s.target&&o.x.bulan>=o.s.target)capai++});
  $('#tiles').innerHTML=
    '<div class="tile"><span class="label">Santri</span><b class="num">'+cu(S.santri.length,0)+'</b></div>'+
    '<div class="tile"><span class="label">Sudah setor hari ini</span><b class="num">'+cu(hariIni,0)+' <small>dari '+S.santri.length+'</small></b></div>'+
    '<div class="tile"><span class="label">Ziyadah bulan ini</span><b class="num">'+cu(ziBulan,1)+' <small>halaman</small></b></div>'+
    '<div class="tile"><span class="label">Target bulan ini tercapai</span><b class="num">'+cu(capai,0)+' <small>dari '+S.santri.length+'</small></b></div>';
  countUp();
  var P=$('#progres');
  if(!S.santri.length){P.innerHTML=emptyState();bindEmpty(P)}
  else{
    var arr=st.slice();
    if(S.sort==='hafalan')arr.sort(function(a,b){return b.x.total-a.x.total});
    else if(S.sort==='lama')arr.sort(function(a,b){return (b.x.since==null?999:b.x.since)-(a.x.since==null?999:a.x.since)});
    else arr.sort(function(a,b){return a.s.nama.localeCompare(b.s.nama,'id')});
    P.innerHTML='<div class="rows"><div class="row head label"><span>Santri</span><span>Hafalan</span><span>Target bulan ini</span><span>Terakhir</span></div>'+
    arr.map(function(o){
      var pct=Math.min(100,o.x.total/604*100),tp=o.s.target?Math.min(100,o.x.bulan/o.s.target*100):0;
      return '<div class="row"><div class="nm"><button class="nm" data-id="'+esc(o.s.id)+'">'+esc(o.s.nama)+'</button><small>'+esc(o.s.halaqah||'')+'</small></div>'+
        '<div class="c2"><div class="small num" style="margin-bottom:4px"><b>'+nf(o.x.total/20)+' juz</b> <span class="muted">· '+nf(o.x.total)+' dari 604 halaman</span></div><div class="bar" role="img" aria-label="Hafalan '+nf(pct,0)+' persen"><i style="width:'+pct+'%"></i></div></div>'+
        '<div class="c3"><div class="small num" style="margin-bottom:4px">'+nf(o.x.bulan)+' / '+nf(o.s.target||0)+' halaman</div><div class="bar"><i style="width:'+tp+'%;background:'+(tp>=100?'var(--good)':'var(--mu)')+'"></i></div></div>'+
        '<div>'+statusPill(o.x.since)+'</div></div>';
    }).join('')+'</div>';
    P.querySelectorAll('button.nm').forEach(function(b){b.onclick=function(){S.sel=b.dataset.id;location.hash='#santri';renderSantri()}});
  }
  var rec=sorted().slice(0,7);
  $('#terbaru').innerHTML=rec.length?rec.map(function(t){return logItem(t,false)}).join(''):'<div class="empty">Belum ada setoran.</div>';
  renderChart();
}
function logItem(t,showDel){
  return '<div><div class="l"><b>'+esc(nameOf(t.santriId))+'</b><div class="small muted">'+ayatText(t)+' · '+nf(t.halaman,2)+' hlm · Juz '+esc(t.juz)+'</div>'+
    (t.catatan?'<div class="small" style="margin-top:2px">'+esc(t.catatan)+'</div>':'')+'</div>'+
    '<div class="r"><span class="tag '+(t.jenis==='ziyadah'?'zi':'mu')+'">'+(t.jenis==='ziyadah'?'Ziyadah':'Murajaah')+'</span>'+nilaiPill(t.nilai)+
    '<span class="small muted">'+rel(ago(t.tanggal))+'</span>'+
    (showDel&&S.canWrite?'<button class="btn danger small" data-del="'+esc(t.id)+'" style="padding:3px 8px">Hapus</button>':'')+'</div></div>';
}
function renderChart(){
  var days=[],i;
  for(i=13;i>=0;i--)days.push(ymd(new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate()-i)));
  var zi={},mu={};
  S.setoran.forEach(function(t){var m=t.jenis==='ziyadah'?zi:mu;m[t.tanggal]=(m[t.tanggal]||0)+(+t.halaman||0)});
  var mx=0;days.forEach(function(d){mx=Math.max(mx,(zi[d]||0)+(mu[d]||0))});
  var top=Math.max(5,Math.ceil(mx/5)*5);
  var W=640,H=200,L=34,B=26,T=10,pw=W-L-6,ph=H-B-T,bw=pw/14,svg='',g;
  [0,top/2,top].forEach(function(v){var y=T+ph-v/top*ph;svg+='<line class="ln" x1="'+L+'" x2="'+(W-6)+'" y1="'+y+'" y2="'+y+'"/><text x="'+(L-6)+'" y="'+(y+4)+'" text-anchor="end">'+nf(v)+'</text>'});
  days.forEach(function(d,k){
    var x=L+k*bw+bw*0.2,w=bw*0.6,hz=(zi[d]||0)/top*ph,hm=(mu[d]||0)/top*ph,y0=T+ph;
    if(hz>0)svg+='<rect x="'+x+'" y="'+(y0-hz)+'" width="'+w+'" height="'+hz+'" rx="2" fill="var(--zi)" style="animation-delay:'+(k*40)+'ms"><title>'+d+': ziyadah '+nf(zi[d],2)+' hlm</title></rect>';
    if(hm>0)svg+='<rect x="'+x+'" y="'+(y0-hz-hm)+'" width="'+w+'" height="'+hm+'" rx="2" fill="var(--mu)" style="animation-delay:'+(k*40+120)+'ms"><title>'+d+': murajaah '+nf(mu[d],2)+' hlm</title></rect>';
    svg+='<text x="'+(x+w/2)+'" y="'+(H-8)+'" text-anchor="middle"'+(d===TODAY?' style="font-weight:700;fill:var(--fg)"':'')+'>'+(+d.slice(8))+'</text>';
  });
  $('#chart').innerHTML='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Grafik halaman disetor per hari">'+svg+'</svg>';
}

function renderSantri(){
  var grid=$('#santriGrid');
  $('#addSantriPanel').hidden=!S.canWrite;
  var hl=[];S.santri.forEach(function(s){if(s.halaqah&&hl.indexOf(s.halaqah)<0)hl.push(s.halaqah)});
  $('#dlHalaqah').innerHTML=hl.map(function(h){return '<option value="'+esc(h)+'">'}).join('');
  if(!S.ready){grid.innerHTML='<div class="empty">Memuat data…</div>';$('#detail').innerHTML='';return}
  if(!S.santri.length){grid.className='';grid.innerHTML='<div class="panel">'+emptyState()+'</div>';bindEmpty(grid);$('#detail').innerHTML='';return}
  grid.className='cards';
  var arr=S.santri.slice().sort(function(a,b){return a.nama.localeCompare(b.nama,'id')});
  grid.innerHTML=arr.map(function(s){
    var x=stat(s),pct=Math.min(100,x.total/604*100);
    return '<button class="card" data-id="'+esc(s.id)+'" aria-pressed="'+(S.sel===s.id)+'"><div class="t"><b>'+esc(s.nama)+'</b><span class="small muted">'+esc(s.halaqah||'')+'</span></div>'+
      '<div><div class="num" style="font-family:var(--f-disp);font-size:1.5rem">'+nf(x.total/20)+' <span class="small muted" style="font-family:var(--f-body)">juz</span></div><div class="bar" style="margin-top:6px"><i style="width:'+pct+'%"></i></div></div>'+
      '<div>'+statusPill(x.since)+'</div></button>';
  }).join('');
  grid.querySelectorAll('.card').forEach(function(b){b.onclick=function(){S.sel=(S.sel===b.dataset.id?null:b.dataset.id);renderSantri();if(S.sel)$('#detail').scrollIntoView({behavior:'smooth',block:'nearest'})}});
  renderDetail();
}
function renderDetail(){
  var D=$('#detail'),s=S.santri.find(function(x){return x.id===S.sel});
  if(!s){D.innerHTML='';return}
  var x=stat(s),cells='',j;
  for(j=1;j<=30;j++){var v=Math.min(1,(x.juz[j]||0)/20);cells+='<div style="--p:'+v+';--i:'+j+'" data-full="'+(v>=1?1:0)+'" title="Juz '+j+': '+nf((x.juz[j]||0))+' dari 20 halaman">'+j+'</div>'}
  var rec=sorted().filter(function(t){return t.santriId===s.id}).slice(0,6);
  D.innerHTML='<div class="panel"><div class="ph"><div><h2>'+esc(s.nama)+'</h2><span class="muted small">'+esc(s.halaqah||'Tanpa halaqah')+' · target '+nf(s.target||0)+' halaman per bulan</span></div>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap">'+(S.canWrite?'<a class="btn pri" style="text-decoration:none" href="#setoran" id="catat">Catat setoran</a><button class="btn danger" id="hpsS">Hapus santri</button>':'')+'</div></div>'+
    '<div class="kv"><div><span class="label">Total hafalan</span><b class="num">'+nf(x.total/20)+' juz</b></div><div><span class="label">Halaman</span><b class="num">'+nf(x.total)+' / 604</b></div><div><span class="label">Ziyadah bulan ini</span><b class="num">'+nf(x.bulan)+' hlm</b></div><div><span class="label">Terakhir setor</span><b>'+(x.last?rel(x.since):'Belum ada')+'</b></div></div>'+
    '<div class="label" style="margin-bottom:8px">Peta 30 juz (warna = porsi juz yang sudah dihafal)</div><div class="juz">'+cells+'</div>'+
    '<div class="label" style="margin:18px 0 4px">Setoran terakhir</div><div class="log">'+(rec.length?rec.map(function(t){return logItem(t,false)}).join(''):'<div class="empty">Belum ada setoran.</div>')+'</div></div>';
  var ct=$('#catat');if(ct)ct.onclick=function(){S.pre=s.id};
  var h=$('#hpsS');
  if(h){h.onclick=function(){
    if(h.dataset.arm!=='1'){h.dataset.arm='1';h.textContent='Klik lagi untuk menghapus';return}
    h.disabled=true;
    delDoc('santri',s.id).then(function(){S.sel=null;renderAll()}).catch(function(e){h.disabled=false;h.dataset.arm='';h.textContent='Hapus santri';window.alert(e.message)});
  }}
}

function fillSantriSelect(sel,withAll){
  var cur=sel.value,arr=S.santri.slice().sort(function(a,b){return a.nama.localeCompare(b.nama,'id')});
  sel.innerHTML=(withAll?'<option value="">Semua santri</option>':'')+arr.map(function(s){return '<option value="'+esc(s.id)+'">'+esc(s.nama)+'</option>'}).join('');
  if(cur&&arr.some(function(s){return s.id===cur}))sel.value=cur;
}
function renderSetoran(){
  $('#formPanel').hidden=!S.canWrite;
  fillSantriSelect($('#tSantri'),false);fillSantriSelect($('#fS'),true);
  if(S.pre){var o=$('#tSantri');if(S.santri.some(function(s){return s.id===S.pre}))o.value=S.pre;S.pre=null}
  var list=sorted().filter(function(t){return (!$('#fS').value||t.santriId===$('#fS').value)&&(!$('#fJ').value||t.jenis===$('#fJ').value)});
  var box=$('#riwayat');
  if(!S.ready){box.innerHTML='<div class="empty">Memuat data…</div>';return}
  box.innerHTML=list.length?list.slice(0,60).map(function(t){return logItem(t,true)}).join(''):'<div class="empty">Belum ada setoran yang cocok.</div>';
  box.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){
    if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Yakin?';return}
    b.disabled=true;
    delDoc('setoran',b.dataset.del).catch(function(e){b.disabled=false;b.dataset.arm='';b.textContent='Hapus';window.alert(e.message)});
  }});
}

function renderAll(){setStatus();renderBanner();renderBeranda();renderSantri();renderSetoran()}

/* ---------- aksi ---------- */
function muatContoh(){
  if(!S.canWrite)return;
  var d=makeSample(),put=[];
  d.santri.forEach(function(x){put.push({col:'santri',id:x.id,rec:cleanRec(x)})});
  d.setoran.forEach(function(t){put.push({col:'setoran',id:t.id,rec:cleanRec(t)})});
  var b=$('[data-act="contoh"]');if(b){b.disabled=true;b.textContent='Memuat…'}
  api('POST','/api/bulk',{put:put,del:[]}).then(loadData).catch(function(e){if(b){b.disabled=false;b.textContent='Muat data contoh'}window.alert(e.message)});
}
function hapusContoh(){
  var b=$('#hapusContoh');
  if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Klik lagi untuk menghapus';return}
  b.disabled=true;
  var del=S.setoran.filter(function(t){return t.contoh}).map(function(t){return {col:'setoran',id:t.id}}).concat(S.santri.filter(function(x){return x.contoh}).map(function(x){return {col:'santri',id:x.id}}));
  if(S.sel&&S.santri.some(function(x){return x.id===S.sel&&x.contoh}))S.sel=null;
  api('POST','/api/bulk',{put:[],del:del}).then(loadData).catch(function(e){b.disabled=false;b.dataset.arm='';b.textContent='Hapus data contoh';window.alert(e.message)});
}
function msg(el,text,ok){el.textContent=text;el.className='msg full '+(ok?'ok':'err')}

function initForms(){
  var sp=$('#tSurah');
  sp.innerHTML=SURAH.map(function(s,i){return '<option value="'+(i+1)+'">'+(i+1)+'. '+esc(s[0])+' ('+esc(s[1])+') · '+s[2]+' ayat</option>'}).join('');
  var jz='',j;for(j=30;j>=1;j--)jz+='<option value="'+j+'">Juz '+j+'</option>';$('#tJuz').innerHTML=jz;
  $('#tTanggal').value=TODAY;$('#tTanggal').max=TODAY;
  var syncAyat=function(){var n=SURAH[+sp.value-1][2];$('#tDari').max=n;$('#tSampai').max=n;if(+$('#tSampai').value>n)$('#tSampai').value=n;if(+$('#tDari').value>n)$('#tDari').value=1};
  sp.onchange=syncAyat;
  $('#fS').onchange=renderSetoran;$('#fJ').onchange=renderSetoran;
  $('#sort').onchange=function(){S.sort=this.value;renderBeranda()};

  $('#fSetoran').onsubmit=function(e){
    e.preventDefault();var m=$('#mSetoran');
    if(!S.canWrite)return;
    var sid=$('#tSantri').value;if(!sid){msg(m,'Pilih santri terlebih dulu. Tambahkan santri di menu Santri jika daftarnya kosong.');return}
    var tgl=$('#tTanggal').value;if(!tgl||tgl>TODAY){msg(m,'Isi tanggal setoran, tidak boleh melewati hari ini.');return}
    var n=SURAH[+sp.value-1][2],dari=+$('#tDari').value,smp=+$('#tSampai').value,hal=+$('#tHal').value;
    if(!(dari>=1&&smp>=dari&&smp<=n)){msg(m,'Ayat tidak sesuai. Surah ini punya '+n+' ayat, dan ayat akhir harus sama atau setelah ayat awal.');return}
    if(!(hal>0&&hal<=20)){msg(m,'Jumlah halaman harus antara 0,25 dan 20.');return}
    var rec={id:newId(),santriId:sid,tanggal:tgl,jenis:$('input[name=jenis]:checked').value,juz:+$('#tJuz').value,surah:+sp.value,dari:dari,sampai:smp,halaman:hal,nilai:$('input[name=nilai]:checked').value,catatan:$('#tCatatan').value.trim()};
    msg(m,'Menyimpan…',true);
    putDoc('setoran',rec).then(function(){msg(m,'Setoran '+nameOf(sid)+' tersimpan.',true);$('#tCatatan').value=''}).catch(function(e){msg(m,e.message||'Setoran gagal disimpan. Periksa koneksi lalu coba lagi.')});
  };
  $('#fSantri').onsubmit=function(e){
    e.preventDefault();var m=$('#mSantri'),nama=$('#sNama').value.trim();
    if(!S.canWrite)return;
    if(!nama){msg(m,'Nama santri wajib diisi.');return}
    var tg=+$('#sTarget').value;if(!(tg>=1&&tg<=100)){msg(m,'Target per bulan harus antara 1 dan 100 halaman.');return}
    var rec={id:newId(),nama:nama,halaqah:$('#sHalaqah').value.trim(),target:tg,dasar:{}};
    putDoc('santri',rec).then(function(){msg(m,nama+' ditambahkan.',true);$('#sNama').value='';S.sel=rec.id;renderSantri()}).catch(function(e){msg(m,e.message||'Santri gagal disimpan. Coba lagi.')});
  };
  syncAyat();
}

/* ---------- rute ---------- */
function route(){
  var r=(location.hash||'#beranda').slice(1);if(['beranda','santri','setoran'].indexOf(r)<0)r='beranda';
  ['beranda','santri','setoran'].forEach(function(k){$('#v-'+k).hidden=k!==r});
  document.querySelectorAll('nav.tabs a').forEach(function(a){if(a.dataset.r===r)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  var jd=$('#judul');if(jd)jd.textContent={beranda:'Ringkasan',santri:'Daftar santri',setoran:'Setoran hafalan'}[r];
  if(r==='setoran')renderSetoran();
  moveInk();
}
window.addEventListener('hashchange',route);

/* ---------- mulai ---------- */
$('#tgl').textContent=tglPanjang(TODAY);
initForms();route();renderAll();

/* ---------- masuk & pengunjung ---------- */
var loginMsg='';
function setUser(u){S.user=u;S.canWrite=!!u}
function tamuAktif(v){try{if(v===undefined)return sessionStorage.getItem('pengunjung')==='1';if(v)sessionStorage.setItem('pengunjung','1');else sessionStorage.removeItem('pengunjung')}catch(e){}return false}
function showLogin(){
  stopPoll();tamuAktif(false);
  S.santri=[];S.setoran=[];S.ready=false;S.sig=null;S.sel=null;S.mode='loading';
  $('#app').hidden=true;$('#v-login').hidden=false;
  var m=$('#mLogin');m.textContent=loginMsg;m.className='msg'+(loginMsg?' err':'');loginMsg='';
}
function keLogin(){loginMsg='';showLogin()}
function sesiHabis(){setUser(null);loginMsg='Sesi Anda berakhir. Silakan masuk lagi.';showLogin()}
function muatAwal(){
  S.mode='loading';S.err='';renderAll();
  loadData().then(startPoll).catch(function(e){S.mode='error';S.err=e.message;renderAll()});
}
function enterApp(){
  $('#v-login').hidden=true;$('#app').hidden=false;
  window.scrollTo(0,0);route();muatAwal();
}
$('#lShow').onchange=function(){$('#lPass').type=this.checked?'text':'password'};
$('#btnTamu').onclick=function(){setUser(null);tamuAktif(true);enterApp()};
$('#akunBtn').onclick=function(){
  if(!S.user){keLogin();return}
  var b=this;b.disabled=true;
  api('POST','/api/logout',{}).catch(function(){}).then(function(){b.disabled=false;setUser(null);showLogin()});
};
$('#fLogin').onsubmit=function(e){
  e.preventDefault();
  var m=$('#mLogin'),u=$('#lUser').value.trim(),p=$('#lPass').value;
  if(!u||!p){m.textContent='Isi nama pengguna dan kata sandi.';m.className='msg err';return}
  var b=$('#btnMasuk');b.disabled=true;m.textContent='Memeriksa…';m.className='msg';
  api('POST','/api/login',{username:u,password:p}).then(function(r){
    $('#lPass').value='';m.textContent='';setUser(r.user);
    location.hash='#beranda';enterApp();
  }).catch(function(err){m.textContent=err.message;m.className='msg err'}).then(function(){b.disabled=false});
};
function mulai(){
  api('GET','/api/me').then(function(r){
    if(r.user){setUser(r.user);enterApp()}
    else if(tamuAktif()){setUser(null);enterApp()}
    else showLogin();
  }).catch(function(e){
    loginMsg=location.protocol==='file:'?'Website ini harus dibuka lewat server (jalankan: node server.js), bukan dengan klik dua kali pada file.':e.message;
    showLogin();
  });
}
mulai();
})();
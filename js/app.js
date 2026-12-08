const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const STYLE_UI={'Natural Makeup': ['uploads/natural makeup.jpeg', '#f7d9c4', '#e9b8a0'],'Korean Makeup':['uploads/korean makeup.jpeg','#ffd6e0','#f4a6b8'],'Soft Glam':['uploads/soft glam.jpeg','#f4c6d0','#c9967a'],'Bold Glam':['uploads/bold glam.jpeg','#e07a95','#8c3a52'],'Bridal Makeup':['uploads/bridal makeup.jpeg','#fbe3e8','#d9a5a0'],'Graduation Makeup':['uploads/graduation makeup.jpeg','#fde7c8','#e0a98a'],'Party Makeup':['uploads/party makeup.jpeg','#e8b4d4','#b76e79'],'Traditional Makeup':['uploads/traditional makeup.jpeg','#f2c9a0','#b5675a']};
const HOME_IMGS=Object.values(STYLE_UI).map(u=>decodeURIComponent(u[0])); // foto beranda, tidak ditampilkan di halaman MUA
const STATUS={pending:'Pending',negotiation:'Negotiation',confirmed:'Confirmed',waiting_payment:'Waiting Payment',completed:'Completed',cancelled:'Cancelled'};
let me=null,cur=null,style='',time='',allMuas=[],rv=0,mres=null;

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp=n=>'Rp'+Number(n).toLocaleString('id-ID');
const grad=s=>{const u=STYLE_UI[s]||STYLE_UI['Soft Glam'];return`linear-gradient(135deg,${u[1]},${u[2]})`};
const stars=r=>r?'★ '+r:'Belum ada rating';
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
const favs=()=>JSON.parse(localStorage.getItem('fav')||'[]');
const skel=n=>Array(n).fill('<div class="card skel"><div class="pic"></div><i></i><i></i></div>').join('');
function toast(m){const t=$('#toast');t.textContent=m;t.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',2800)}
function fail(m){$('#alert').hidden=false;$('#alert').textContent=m;return{error:m}}
async function api(a,d={}){
  let r,t;
  try{r=await fetch('api.php?action='+a,{method:'POST',headers:d instanceof FormData?{}:{'Content-Type':'application/json'},body:d instanceof FormData?d:JSON.stringify(d)});t=await r.text()}
  catch(e){return fail('Tidak bisa menghubungi server. Pastikan Apache Laragon menyala dan buka lewat http://localhost/glowup/ (bukan file://).')}
  try{const j=JSON.parse(t);if(r.status>=500)return fail(j.error||'Error server.');$('#alert').hidden=true;return j}
  catch(e){return fail(r.status===404?'api.php tidak ditemukan (404). Folder harus bernama glowup di C:\\laragon\\www\\ lalu buka http://localhost/glowup/.':'Respon server bukan JSON, kemungkinan PHP belum berjalan ('+location.protocol+'). Cuplikan: '+t.slice(0,120).replace(/</g,'‹'))}
}

/* ---------- Modal (HTML statis, hanya ditampilkan/disembunyikan) ---------- */
function openM(id){return new Promise(r=>{mres=r;$$('.overlay').forEach(o=>o.hidden=o.id!==id)})}
function closeM(v){$$('.overlay').forEach(o=>o.hidden=true);if(mres){const r=mres;mres=null;r(v)}}
function priceModal(min,max,last){
  const r=$('#pr');r.min=min;r.max=max;r.value=Math.min(max,Math.max(min,last||max));
  $('#pmeta').textContent='Batas MUA '+rp(min)+' – '+rp(max);$('#pmin').textContent=rp(min);$('#pmax').textContent=rp(max);
  const u=()=>{const d=Math.round((1-r.value/max)*100);$('#pv').innerHTML=`${rp(r.value)} <small>${d>0?'hemat '+d+'%':'harga penuh'}</small>`};r.oninput=u;u();
  return openM('m-price');
}
function reviewModal(){rv=0;paint(0);$('#rc').value='';return openM('m-review')}
function paint(n){$$('#sr button').forEach((b,i)=>b.classList.toggle('on',i<n))}

/* ---------- Navigasi & tampilan ---------- */
function show(id){$$('.view').forEach(v=>v.hidden=v.id!=='v-'+id);const a=$('#app');a.classList.remove('in');void a.offsetWidth;a.classList.add('in');window.scrollTo(0,0)}
function nav(){
  const role=me?me.role:'guest';
  $$('[data-for]').forEach(e=>e.hidden=!e.dataset.for.split(' ').includes(role));
  if(me)$('#who').textContent='Hai, '+me.name.split(' ')[0];
}
function muaCard(m){const f=favs().includes(m.id);return`<div class="card mua" data-href="#/mua/${m.id}" tabindex="0"><button class="fav${f?' on':''}" data-fav="${m.id}" aria-label="Favorit">♥</button>
<div class="pic" style="background:${m.cover?`center/cover url(${m.cover})`:grad(m.styles.split(',')[0])}">${m.cover?'':esc(m.name[0])}</div><h3>${esc(m.name)}</h3><small>${esc(m.city)} · ${stars(m.rating)}</small>
<div class="tags">${m.styles.split(',').slice(0,2).map(s=>`<span>${esc(s)}</span>`).join('')}</div><p class="price">Mulai ${rp(m.price)}</p></div>`}

async function home(){
  show('home');$('#popular').innerHTML=skel(3);
  const r=await api('muas',{sort:'rating'});allMuas=r.muas||[];
  $('#popular').innerHTML=allMuas.length?allMuas.slice(0,3).map(muaCard).join(''):'<p class="muted">Belum ada MUA untuk ditampilkan.</p>';
  setHero($('#hc .chip.on')?.dataset.s||'Korean Makeup');
  const g=await api('gallery');
  $('#gallery').innerHTML=(g.photos||[]).map(p=>`<figure><img src="${p.file}" alt="Hasil makeup ${esc(p.name)}" loading="lazy" data-img="${p.file}"><figcaption><a href="#/mua/${p.mua_id}">${esc(p.name)}</a> <small class="muted">${esc(p.city)}</small></figcaption></figure>`).join('')||'<p class="muted">Foto hasil makeup akan tampil di sini setelah MUA yang terverifikasi mengunggah portofolionya.</p>';
}
function setHero(s){
    const n = allMuas.filter(m => m.styles.split(',').includes(s)).length;
    const u = STYLE_UI[s];

    $$('#hc .chip').forEach(c =>
        c.classList.toggle('on', c.dataset.s === s)
    );

    $('#ha').style.background = 'none';
    $('#ha').innerHTML = `
        <img src="${u[0]}" alt="${s}">
        <b>${s}</b>
    `;

    $('#hn').textContent = allMuas.length
        ? `${n} MUA melayani ${s}` : '';

    $('#hb').href = '#/explore?style=' + encodeURIComponent(s);
}
async function explore(p){
  show('explore');$('#fq').value=p.get('q')||'';$('#fs').value=p.get('style')||'';load();
}
async function load(){
  $('#res').innerHTML=skel(6);
  const r=await api('muas',{q:$('#fq').value,style:$('#fs').value,city:$('#fc').value,max:$('#fm').value,sort:$('#fo').value});
  $('#res').innerHTML=r.error?'<p class="muted">Data belum bisa dimuat.</p>':(r.muas.length?r.muas.map(muaCard).join(''):'<p class="muted">Belum ada MUA yang cocok. Coba longgarkan filter.</p>');
}

async function muaPage(id){
  show('mua');const m=await api('mua',{id});
  if(m.error){$('#m-name').textContent='MUA tidak ditemukan';return}
  cur=m;const st=m.styles.split(',');style=st[0];time='';
  $('#m-name').textContent=m.name;$('#m-meta').textContent=`${m.city} · ${stars(m.rating)} (${m.reviews} ulasan)`;$('#m-bio').textContent=m.bio||'';
  $('#m-photos').innerHTML=(m.photos||[]).filter(p=>!HOME_IMGS.includes(decodeURIComponent(p.file))).map(p=>`<figure class="ph"><img src="${p.file}" alt="${esc(p.style||'Hasil makeup')}" loading="lazy" data-img="${p.file}" data-cap="${esc((p.style||'')+(p.style&&p.caption?' – ':'')+(p.caption||''))}"><figcaption>${esc(p.style||'Style belum diisi')}</figcaption></figure>`).join('')||'<p class="muted">MUA ini belum mengunggah foto portofolio.</p>';
  $('#m-price').textContent=`Harga ${rp(m.price)} · negosiasi mulai ${rp(m.min_price)}`;
  $('#m-reviews').innerHTML=m.review_list.map(r=>`<div class="card" style="margin:8px 0"><b>${esc(r.name)}</b> ${'★'.repeat(r.rating)}<p>${esc(r.comment)}</p></div>`).join('')||'<p class="muted">Belum ada ulasan.</p>';
  const isC=me&&me.role==='customer';
  $('#bk-form').hidden=!isC;$('#bk-login').hidden=!!me;
  $('#bk-msg').textContent=isC?'':(me?'Hanya pelanggan yang bisa memesan.':'Login sebagai pelanggan untuk memesan.');
  if(!isC)return;
  $('#bs').innerHTML=st.map((s,i)=>`<button type="button" class="chip${i?'':' on'}" data-s="${esc(s)}">${esc(s)}</button>`).join('');
  $('#bd').min=new Date().toISOString().slice(0,10);$('#bd').value='';$('#ba').value='';$('#bn').checked=false;
  const o=$('#bo');o.min=m.min_price;o.max=m.price;o.value=m.price;slots();
}
function sum(){
  if(!cur)return;const neg=$('#bn').checked,p=neg?+$('#bo').value:cur.price;$('#bw').hidden=!neg;
  $('#sm').innerHTML=`<div class="between"><span>${esc(style)} · ${time||'pilih jam'}</span><b class="price">${rp(p)}</b></div>${neg&&p<cur.price?`<small class="muted">Tawaranmu ${Math.round((1-p/cur.price)*100)}% di bawah harga awal. MUA bisa menyetujui atau tawar balik.</small>`:''}`;
}
function slots(){
  const d=$('#bd').value,dur=+$('#bu').value;
  if(!d){$('#sl').innerHTML='<p class="muted">Pilih tanggal dulu.</p>';time='';sum();return}
  const now=new Date(),today=d===now.toISOString().slice(0,10),nm=now.getHours()*60+now.getMinutes();let h='';
  for(let t=0;t<1440;t+=60){const lab=String(t/60).padStart(2,'0')+':00';
    const bad=(today&&t<nm)||cur.busy.some(b=>b.date===d&&mins(b.start)<t+dur+30&&mins(b.start)+b.duration+30>t);
    h+=`<label class="slot"><input type="radio" name="jam" value="${lab}" ${bad?'disabled':''} ${lab===time?'checked':''}><span>${lab}</span></label>`}
  $('#sl').innerHTML=h;if(!$('#sl input:checked'))time='';sum();
}

async function bookings(){
  const r=await api('bookings');
  if(r.error){if(!me)location.hash='#/login';return}
  show('bookings');const bs=r.bookings,mua=me.role==='mua';
  $('#mua-tools').hidden=!mua;$('#mua-pending').hidden=!(mua&&me.verified===0);if(mua)loadTools();
  $('#bk-title').textContent=mua?'Dashboard MUA':'Riwayat pesanan';$('#bk-stats').hidden=!mua;
  if(mua){$('#s-all').textContent=bs.length;$('#s-ready').textContent=bs.filter(b=>b.status==='confirmed').length;
    $('#s-earn').textContent=rp(bs.filter(b=>b.status==='completed').reduce((s,b)=>s+b.price,0))}
  $('#bk-list').innerHTML=bs.map(b=>{
    const l=b.last,open=['pending','negotiation'].includes(b.status),mine=l&&l.by_role===me.role;let act='';
    if(open){if(!mine&&(mua||l))act+=`<button class="btn sm" data-a="accept" data-id="${b.id}">Setujui${l?' '+rp(l.amount):''}</button>`;
      if(!mine)act+=`<button class="btn sm ghost" data-a="counter" data-id="${b.id}">Tawar balik</button>`;
      act+=`<button class="btn sm ghost" data-a="reject" data-id="${b.id}">${mua?'Tolak':'Batalkan'}</button>`;
      if(mine)act+='<small class="muted">Menunggu respon pihak lain</small>'}
    if(b.status==='waiting_payment'&&!mua)act=`<button class="btn sm" data-a="pay" data-id="${b.id}">Bayar ${rp(b.price)}</button>`;
    if(b.status==='confirmed'&&mua)act=`<button class="btn sm" data-a="complete" data-id="${b.id}">Tandai selesai</button>`;
    if(b.status==='completed'&&!mua&&!b.reviewed)act=`<button class="btn sm" data-a="review" data-id="${b.id}">Beri ulasan</button>`;
    return`<div class="card"><div class="between"><b>${esc(mua?b.customer_name:b.mua_name)}</b><span class="badge s-${b.status}">${STATUS[b.status]}</span></div>
    <p>${esc(b.style)}</p><p class="muted">${b.date} · ${b.start_time.slice(0,5)} · ${b.duration} mnt<br>${esc(b.address)}</p>
    <p class="price">${rp(b.price)}${l&&open?` <small class="muted">(tawaran ${l.by_role==='mua'?'MUA':'pelanggan'}: ${rp(l.amount)})</small>`:''}</p>
    ${b.negs.length?`<small class="muted">Riwayat: ${b.negs.map(n=>(n.by_role==='mua'?'MUA ':'Pelanggan ')+rp(n.amount)).join(' → ')}</small>`:''}<div class="row">${act}</div></div>`}).join('')||'<p class="muted">Belum ada pesanan. <a class="price" href="#/explore">Cari MUA</a></p>';
}
const STY=['Natural Makeup','Korean Makeup','Soft Glam','Bold Glam','Bridal Makeup','Graduation Makeup','Party Makeup','Traditional Makeup'];
const styleOpts=sel=>(sel?'':'<option value="">Pilih style makeup</option>')+STY.map(x=>`<option ${x===sel?'selected':''}>${x}</option>`).join('');
function capRows(inp,box){box.innerHTML='';[...inp.files].slice(0,8).forEach(f=>{const d=document.createElement('div');d.className='prow';
  d.innerHTML=`<img alt=""><div class="pf-f"><select name="pstyle[]" required>${styleOpts()}</select><input name="pcap[]" placeholder="Penjelasan singkat (opsional)"></div>`;
  d.querySelector('img').src=URL.createObjectURL(f);box.append(d)})}
async function loadTools(){
  const p=await api('my_profile');if(p.error)return;
  $('#mt-bank').value=p.bank_name||'';$('#mt-acc').value=p.bank_account||'';$('#mt-hold').value=p.bank_holder||'';
  $('#mt-qris').innerHTML=p.qris_file?`<img class="qrs" src="${p.qris_file}" alt="QRIS" data-img="${p.qris_file}">`:'<small class="muted">Belum ada QRIS.</small>';
  $('#mt-photos').innerHTML=p.photos.map(x=>`<div class="prow"><img src="${x.file}" alt="Hasil makeup" data-img="${x.file}" data-cap="${esc(x.style||'')}"><div class="pf-f"><select data-f="style">${styleOpts(x.style)}</select><input data-f="caption" value="${esc(x.caption||'')}" placeholder="Penjelasan singkat (opsional)"><div class="row"><button type="button" class="btn sm" data-save="${x.id}">Simpan</button><button type="button" class="btn sm ghost" data-del="${x.id}">Hapus</button></div></div></div>`).join('');
}
async function payFlow(id){
  const i=await api('pay_info',{id});if(i.error){toast(i.error);return null}
  if(!i.bank_account&&!i.qris_file){toast('MUA belum mengisi data pembayaran. Hubungi MUA.');return null}
  let m=i.bank_account?'Transfer Bank':'QRIS';$('#pay-amt').textContent=rp(i.price);$('#pay-proof').value='';
  const view=()=>{$$('#pay-m .chip').forEach(c=>c.classList.toggle('on',c.dataset.m===m));$('#pay-bank').hidden=m!=='Transfer Bank';$('#pay-qris').hidden=m!=='QRIS';
    $('#pay-bank').innerHTML=i.bank_account?`<b>${esc(i.bank_name)}</b><div class="big" style="font-size:1.4rem">${esc(i.bank_account)}</div><small>a.n. ${esc(i.bank_holder)}</small><div><button type="button" class="btn sm ghost" data-copy="${esc(i.bank_account)}">Salin nomor</button></div>`:'<small class="muted">MUA belum mengisi rekening. Gunakan QRIS.</small>';
    $('#pay-qris').innerHTML=i.qris_file?`<img src="${i.qris_file}" alt="QRIS MUA"><small class="muted">Scan lalu bayar ${rp(i.price)}</small>`:'<small class="muted">MUA belum mengunggah QRIS. Gunakan transfer bank.</small>'};
  payFlow.set=x=>{m=x;view()};view();
  if(!await openM('m-pay'))return null;
  const fd=new FormData();fd.append('id',id);fd.append('method',m);const f=$('#pay-proof').files[0];if(f)fd.append('proof',f);
  return api('pay',fd);
}
async function admin(){
  const r=await api('admin');if(r.error){location.hash='#/login';return}
  show('admin');const s=r.stats;
  $('#a-cus').textContent=s.customers;$('#a-mua').textContent=s.muas;$('#a-bk').textContent=s.bookings;$('#a-rev').textContent=rp(s.revenue);
  $('#a-list').innerHTML=r.muas.map(m=>`<div class="card between" style="margin:8px 0;align-items:center"><span>${m.cover?`<img class="thv" src="${m.cover}" alt="" data-img="${m.cover}">`:''}<b>${esc(m.name)}</b> · ${esc(m.city)} · ${rp(m.price)}</span>
  <button class="btn sm ${m.verified==1?'ghost':''}" data-v="${m.id}" data-ok="${m.verified==1?0:1}">${m.verified==1?'Cabut verifikasi':'Verifikasi'}</button></div>`).join('');
}

async function route(){
  const [path,qs]=(location.hash.slice(1)||'/').split('?'),p=new URLSearchParams(qs||''),seg=path.split('/');nav();
  if(seg[1]==='explore')return explore(p);
  if(seg[1]==='mua')return muaPage(seg[2]);
  if(seg[1]==='login')return show('login');
  if(seg[1]==='register')return show('register');
  if(seg[1]==='bookings'||seg[1]==='dashboard')return bookings();
  if(seg[1]==='admin')return admin();
  home();
}

/* ---------- Event (dipasang sekali) ---------- */
document.addEventListener('click',async e=>{
  const t=e.target;
  const f=t.closest('[data-fav]');if(f){e.stopPropagation();const id=+f.dataset.fav;let a=favs();a=a.includes(id)?a.filter(x=>x!==id):[...a,id];localStorage.setItem('fav',JSON.stringify(a));f.classList.toggle('on');toast(a.includes(id)?'Disimpan ke favorit':'Dihapus dari favorit');return}
  const c=t.closest('[data-href]');if(c){location.hash=c.dataset.href;return}
  if(t.closest('#hc .chip'))return setHero(t.closest('.chip').dataset.s);
  if(t.matches('.overlay,[data-close]'))return closeM(null);
  const tile=t.closest('.tile');if(tile){$('#tl').style.background=grad(tile.dataset.ts);$('#tl').innerHTML=tile.innerHTML;return openM('m-tile')}
  const im=t.closest('[data-img]');if(im){$('#tl').style.background='none';$('#tl').innerHTML=`<img src="${im.dataset.img}" alt="Foto makeup">`+(im.dataset.cap?`<p class="lcap">${im.dataset.cap}</p>`:'');return openM('m-tile')}
  const pm=t.closest('#pay-m .chip');if(pm)return payFlow.set(pm.dataset.m);
  const cp=t.closest('[data-copy]');if(cp){navigator.clipboard?.writeText(cp.dataset.copy);return toast('Nomor rekening disalin')}
  const sv=t.closest('[data-save]');if(sv){const row=sv.closest('.prow'),r=await api('edit_photo',{id:sv.dataset.save,style:row.querySelector('[data-f=style]').value,caption:row.querySelector('[data-f=caption]').value});toast(r.error||'Tersimpan');if(!r.error)loadTools();return}
  const dl=t.closest('[data-del]');if(dl){const r=await api('del_photo',{id:dl.dataset.del});if(r.error)toast(r.error);else loadTools();return}
  const bs=t.closest('#bs .chip');if(bs){style=bs.dataset.s;$$('#bs .chip').forEach(x=>x.classList.toggle('on',x===bs));return sum()}
  const st=t.closest('#sr button');if(st){rv=+st.dataset.s;return paint(rv)}
  if(t.id==='out'){e.preventDefault();await api('logout');me=null;nav();location.hash='#/';return}
  const v=t.closest('[data-v]');if(v){await api('admin',{verify:v.dataset.v,ok:v.dataset.ok});return admin()}
  const b=t.closest('[data-a]');if(b)return bookingAction(b);
});
document.addEventListener('mouseover',e=>{const s=e.target.closest('#sr button');if(s)paint(+s.dataset.s)});
$('#sr').onmouseleave=()=>paint(rv);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeM(null);if(e.key==='Enter'&&e.target.dataset?.href)location.hash=e.target.dataset.href});
$('#pk').onclick=()=>closeM(+$('#pr').value);
$('#rk').onclick=()=>rv?closeM({rating:rv,comment:$('#rc').value}):toast('Pilih rating bintang dulu.');
['fq','fs','fc','fm','fo'].forEach(i=>$('#'+i).oninput=load);
$('#sl').onchange=e=>{time=e.target.value;sum()};
$('#bd').onchange=$('#bu').onchange=slots;
$('#pay-ok').onclick=()=>closeM(true);
$('#rph').onchange=e=>capRows(e.target,$('#rth'));$('#mph').onchange=e=>capRows(e.target,$('#mt-new'));
$('#f-mtools').onsubmit=async e=>{e.preventDefault();const r=await api('mua_update',new FormData(e.target));if(r.error)return toast(r.error);toast('Perubahan tersimpan');e.target.reset();$('#mt-new').innerHTML='';loadTools()};$('#bn').onchange=$('#bo').oninput=sum;
$('#rl').onchange=e=>$('#mf').style.display=e.target.value==='mua'?'grid':'none';

$('#bk').onclick=async()=>{
  if(!$('#bd').value||!time)return toast('Pilih tanggal dan jam dulu.');
  const r=await api('book',{mua_id:cur.id,style,date:$('#bd').value,start:time,duration:$('#bu').value,address:$('#ba').value,offer:$('#bn').checked?$('#bo').value:0});
  if(r.error)return toast(r.error);toast('Booking terkirim!');location.hash='#/bookings';
};
async function bookingAction(btn){
  const id=btn.dataset.id,a=btn.dataset.a;let r;
  if(a==='counter'){const x=(await api('bookings')).bookings.find(y=>y.id==id);const v=await priceModal(x.min_price,x.price,x.last&&x.last.amount);if(!v)return;r=await api('respond',{id,act:'counter',amount:v})}
  else if(a==='pay'){r=await payFlow(id);if(!r)return}
  else if(a==='complete')r=await api('complete',{id});
  else if(a==='review'){const v=await reviewModal();if(!v)return;r=await api('review',{id,...v})}
  else r=await api('respond',{id,act:a});
  if(r.error)toast(r.error);else{toast('Berhasil diperbarui');bookings()}
}
$('#f-login').onsubmit=async e=>{e.preventDefault();const r=await api('login',Object.fromEntries(new FormData(e.target)));
  if(r.error)return toast(r.error);await init();location.hash=me.role==='admin'?'#/admin':me.role==='mua'?'#/dashboard':'#/explore'};
$('#f-register').onsubmit=async e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
  if(f.role.value==='mua'&&!$('#rph').files.length)return toast('Unggah minimal 1 foto hasil makeup.');
  const r=await api('register',new FormData(f));
  if(r.error)return toast(r.error);if(r.msg){toast(r.msg);location.hash='#/login';return}await init();location.hash='#/explore'};

async function init(){const r=await api('me');me=r.user||null;nav()}
window.onhashchange=route;
nav();route();init().then(()=>{if(me)nav()});

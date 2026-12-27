const $=id=>document.getElementById(id);let selected=null,debounce=null;
const money=(v,c='USD')=>v==null||!Number.isFinite(Number(v))?'—':new Intl.NumberFormat('en-US',{style:'currency',currency:c,maximumFractionDigits:2}).format(v);
async function api(path){const r=await fetch(path);if(!r.ok)throw Error((await r.json().catch(()=>({error:r.statusText}))).error||r.statusText);return r.json()}
function renderSuggestions(items){$('suggestions').innerHTML='';items.forEach(x=>{const d=document.createElement('div');d.className='suggestion';d.textContent=`${x.symbol} · ${x.shortname||x.longname||''} (${x.exchange||''})`;d.onclick=()=>loadTicker(x.symbol);$('suggestions').append(d)})}
$('tickerSearch').addEventListener('input',e=>{clearTimeout(debounce);const q=e.target.value.trim();if(q.length<2){$('suggestions').innerHTML='';return}debounce=setTimeout(async()=>{try{const d=await api('/api/search?q='+encodeURIComponent(q));renderSuggestions(d.results||[])}catch(err){$('searchStatus').textContent='ค้นหาไม่สำเร็จ: '+err.message}},300)});
$('searchBtn').onclick=()=>loadTicker($('tickerSearch').value.trim().toUpperCase());
async function loadTicker(t){if(!t)return;$('searchStatus').textContent='กำลังโหลดข้อมูล...';$('suggestions').innerHTML='';try{const [q,f]=await Promise.all([api('/api/quote?symbol='+encodeURIComponent(t)),api('/api/fundamentals?symbol='+encodeURIComponent(t))]);selected={...q,...f};render();$('searchStatus').textContent='โหลดข้อมูลสำเร็จ · ตรวจสอบวันที่และแหล่งข้อมูลก่อนใช้';}catch(e){$('searchStatus').textContent='โหลดข้อมูลไม่สำเร็จ: '+e.message}}
function set(id,v){$(id).textContent=v??'—'}
function render(){const d=selected,c=d.currency||'USD';set('companyName',d.name||d.symbol);set('companyMeta',`${d.symbol} · ${d.exchange||''}`);set('marketPrice',money(d.price,c));set('priceMeta',d.marketState||'ราคาล่าสุดที่แหล่งข้อมูลส่งกลับ');set('marketCap',d.marketCap?money(d.marketCap,c):'—');set('currency',c);set('asOf',d.asOf||'ไม่ระบุ');set('dataStatus',d.source||'Provider data');set('revenue',money(d.revenue,c));set('fcf',money(d.freeCashFlow,c));set('netIncome',money(d.netIncome,c));set('debt',money(d.totalDebt,c));set('cash',money(d.totalCash,c));set('shares',d.shares?Number(d.shares).toLocaleString():'—');set('pe',d.pe?Number(d.pe).toFixed(2)+'x':'—');set('ps',d.ps?Number(d.ps).toFixed(2)+'x':'—');set('pb',d.pb?Number(d.pb).toFixed(2)+'x':'—');set('evEbitda',d.evEbitda?Number(d.evEbitda).toFixed(2)+'x':'—');calculate()}
function dcf(fcfShare,g,r,t,n){if(!(fcfShare>0)||!(r>t)||t<0)return null;let pv=0;for(let y=1;y<=n;y++)pv+=fcfShare*Math.pow(1+g,y)/Math.pow(1+r,y);const terminal=fcfShare*Math.pow(1+g,n)* (1+t)/(r-t);return pv+terminal/Math.pow(1+r,n)}

function calculate() {
  if (!selected) return;

  const fcfps = Number(selected.fcfPerShare);

  if (!Number.isFinite(fcfps) || fcfps <= 0) {
    set('fairValue', 'N/A');
    set('dcfBear', '—');
    set('dcfBase', '—');
    set('dcfBull', '—');
    set('mosValue', '—');
    set('impliedGrowth', 'N/A');
    $('calcWarning').textContent =
      'ไม่มี FCF/share เป็นบวกจากแหล่งข้อมูล จึงไม่สามารถคำนวณ DCF ได้';
    return;
  }

  const g = Number($('growth').value) / 100;
  const r = Number($('discount').value) / 100;
  const t = Number($('terminal').value) / 100;
  const n = Math.max(3, Math.min(10, Number($('years').value) || 5));
  const mos = Number($('mos').value) / 100;
  const sp = Number($('spread').value) / 100;
  const c = selected.currency || 'USD';

  if (![g, r, t, mos, sp].every(Number.isFinite) ||
      r <= t || t < 0 || r <= 0 || n < 1) {
    $('calcWarning').textContent =
      'ตรวจสอบสมมติฐาน: WACC ต้องมากกว่า Terminal Growth และค่าต้องเป็นตัวเลขที่ถูกต้อง';
    return;
  }

  // ลดความรุนแรงของการเปลี่ยน WACC ใน Bull Case
  const bullDiscount = Math.max(t + 0.02, r - sp / 6);
  const bearDiscount = r + sp / 2;

  const base = dcf(fcfps, g, r, t, n);
  const bear = dcf(fcfps, g - sp, bearDiscount, t, n);
  const bull = dcf(fcfps, g + sp, bullDiscount, t, n);

  if (![base, bear, bull].every(
    x => Number.isFinite(x) && x > 0
  )) {
    $('calcWarning').textContent =
      'คำนวณไม่ได้ กรุณาตรวจสอบ FCF/share และสมมติฐานอีกครั้ง';
    return;
  }

  set('fairValue', money(base, c));
  set('dcfBear', money(bear, c));
  set('dcfBase', money(base, c));
  set('dcfBull', money(bull, c));
  set('mosValue', money(base * (1 - mos), c));

  set('bearValue', 'Bear ' + money(bear, c));
  set('bullValue', 'Bull ' + money(bull, c));

  set(
    'upside',
    selected.price
      ? `${((base / selected.price - 1) * 100).toFixed(1)}% เทียบราคาตลาด`
      : ''
  );

  $('valuationBar').style.width =
    Math.max(0, Math.min(100, selected.price / base * 100)) + '%';

  set('impliedGrowth', 'ยังไม่รองรับการแก้สมการแบบ robust');

  $('reverseNote').textContent =
    'Reverse DCF ยังอยู่ระหว่างพัฒนา ไม่ควรตีความเป็นค่าประมาณการ';

  $('calcWarning').textContent =
    'ผลลัพธ์เป็นแบบจำลองจาก FCF/share และสมมติฐานที่กำหนด โปรดตรวจสอบข้อมูลต้นทางและทดสอบ Sensitivity';
}

const g=Number($('growth').value)/100,r=Number($('discount').value)/100,t=Number($('terminal').value)/100,n=Math.max(3,Math.min(10,Number($('years').value)||5)),mos=Number($('mos').value)/100,sp=Number($('spread').value)/100,c=selected.currency||'USD';
const base=dcf(fcfps,g,r,t,n),bear=dcf(fcfps,g-sp,r+sp/2,t,n),bull=dcf(fcfps,g+sp,r-sp/3,t,n);
if([base,bear,bull].some(x=>x===null||!Number.isFinite(x))){$('calcWarning').textContent='สมมติฐานไม่ผ่านเงื่อนไข: discount rate ต้องมากกว่า terminal growth';return}
set('fairValue',money(base,c));set('dcfBear',money(bear,c));set('dcfBase',money(base,c));set('dcfBull',money(bull,c));set('mosValue',money(base*(1-mos),c));set('bearValue','Bear '+money(bear,c));set('bullValue','Bull '+money(bull,c));set('upside',selected.price?`${((base/selected.price-1)*100).toFixed(1)}% เทียบราคาตลาด · ไม่รวมความไม่แน่นอนของสมมติฐาน`:'');$('valuationBar').style.width=Math.max(0,Math.min(100,selected.price/base*100))+'%';set('impliedGrowth','ยังไม่รองรับการแก้สมการแบบ robust');$('reverseNote').textContent='Reverse DCF รุ่นนี้แสดงเป็น placeholder จนกว่าจะเพิ่ม solver และทดสอบความเสถียร';$('calcWarning').textContent='ผลลัพธ์ขึ้นกับ FCF/share และสมมติฐานที่ผู้ใช้กำหนด โปรดทดสอบ sensitivity';}
$('calculateBtn').onclick=calculate;['growth','discount','terminal','years','mos','spread'].forEach(id=>$(id).addEventListener('change',calculate));
$('themeBtn').onclick=()=>document.body.classList.toggle('light');
$('saveNotes').onclick=()=>{localStorage.setItem('vs3-notes',$('notes').value);$('notesStatus').textContent='บันทึกในอุปกรณ์นี้แล้ว'};$('notes').value=localStorage.getItem('vs3-notes')||'';
async function refreshWatch(){try{const d=await api('/api/watchlist');$('watchlist').innerHTML='';(d.items||[]).forEach(x=>{const row=document.createElement('div');row.className='watchitem';const s=document.createElement('b');s.textContent=x.symbol;const b=document.createElement('button');b.className='ghost';b.textContent='ลบ';b.onclick=async()=>{await fetch('/api/watchlist?symbol='+encodeURIComponent(x.symbol),{method:'DELETE'});refreshWatch()};row.append(s,b);$('watchlist').append(row)})}catch(e){$('watchlist').textContent='ยังไม่ได้เชื่อม Cloudflare Access / D1'}}
$('addWatch').onclick=async()=>{const symbol=$('watchTicker').value.trim().toUpperCase();if(!symbol)return;try{await fetch('/api/watchlist',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({symbol})});$('watchTicker').value='';refreshWatch()}catch(e){alert('เพิ่ม Watchlist ไม่สำเร็จ')}}
refreshWatch();

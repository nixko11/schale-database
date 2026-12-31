/* =====================================================================
   fx.js — muat SETELAH app.js. Tidak mengubah app.js sama sekali.
   1) Counter angka berputar + bar stat dengan kilatan di ujung
   2) Angka skill (.pv-val) ikut berputar saat level skill diubah
   3) MomoTalk: titik mengetik 0,4 dtk -> gelembung membesar dari kiri bawah
   ===================================================================== */
(()=>{
  const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.contains('lite');

  /* ---------- Pemutar angka ---------- */
  function roll(el,from,to,fmt,dur=650){
    const t0=performance.now();
    const step=t=>{
      if(!el.isConnected)return;
      const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);
      el.textContent=fmt(from+(to-from)*e);
      if(p<1)requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const intOf=s=>{const n=parseInt(String(s).replace(/\D/g,''),10);return isNaN(n)?0:n};
  const fmtInt=n=>Math.round(n).toLocaleString('id-ID');

  /* ---------- Statistik & level calculator ---------- */
  let stuId=null;
  const _renderStats=renderStats;
  renderStats=function(){
    const old={};
    document.querySelectorAll('#stGrid .strow').forEach(r=>{
      const k=r.querySelector('.sttop span').textContent;
      old[k]={v:intOf(r.querySelector('b').textContent),w:parseFloat(r.querySelector('.stbar i').style.width)||0};
    });
    const same=cur&&stuId===cur.Id;stuId=cur&&cur.Id;
    _renderStats();
    if(reduced())return;
    const prev=same?old:{};
    document.querySelectorAll('#stGrid .strow').forEach(r=>{
      const k=r.querySelector('.sttop span').textContent,b=r.querySelector('b'),bar=r.querySelector('.stbar i');
      const to=intOf(b.textContent),w=parseFloat(bar.style.width)||0,o=prev[k]||{v:0,w:0};
      if(to===o.v&&w===o.w)return;
      bar.style.width=o.w+'%';void bar.offsetWidth;bar.style.width=w+'%';
      bar.classList.remove('fx');void bar.offsetWidth;bar.classList.add('fx');
      if(to)roll(b,o.v,to,fmtInt);
    });
  };

  /* ---------- Angka skill ---------- */
  let skId=null;
  const NUM=/^(-?\d+(?:\.\d+)?)(%?)$/;
  const _renderSkills=renderSkills;
  renderSkills=function(){
    const old={};
    document.querySelectorAll('#skills .sk').forEach((row,ri)=>row.querySelectorAll('.pv-val').forEach((el,pi)=>{
      const m=NUM.exec(el.textContent.trim());if(m)old[ri+'-'+pi]=+m[1];
    }));
    const same=cur&&skId===cur.Id;skId=cur&&cur.Id;
    _renderSkills();
    if(reduced()||!same)return;
    document.querySelectorAll('#skills .sk').forEach((row,ri)=>row.querySelectorAll('.pv-val').forEach((el,pi)=>{
      const m=NUM.exec(el.textContent.trim()),from=old[ri+'-'+pi];
      if(!m||from===undefined||from===+m[1])return;
      const dec=(m[1].split('.')[1]||'').length,suf=m[2];
      roll(el,from,+m[1],n=>n.toFixed(dec)+suf,550);
    }));
  };

  /* ---------- MomoTalk ---------- */
  const typ=s=>`<div class="m" id="typ"><img class="av" alt="" referrerpolicy="no-referrer" src="${esc(img(s.Id,'icon'))}" data-fb="${esc(fb(s.Id,'icon'))}" data-mono="${esc(monoTxt(s.Name))}" onerror="imgFb(this)"><div class="bb dots"><span></span><span></span><span></span></div></div>`;
  sendMomo=function(q,customReply){
    const c=$('chat'),s=cur;beep(920);
    c.insertAdjacentHTML('beforeend',`<div class="m me new"><div><div class="bb">${esc(q)}</div><div class="mread">Read</div></div></div>`);
    c.insertAdjacentHTML('beforeend',typ(s));c.scrollTop=c.scrollHeight;
    setTimeout(()=>{
      const t=$('typ');if(t)t.remove();if(cur!==s)return;
      beep(1120);
      const f=(s.PersonalName||s.Name.split(' ').pop());
      const ans=customReply||(
        /makan|lapar|kopi|kue/i.test(q)?`Wah, kebetulan sekali! Ayo ke kantin Schale bersama, Sensei~`:
        /patroli|misi|tugas|kerja/i.test(q)?`Siap, Sensei! ${f} akan langsung bersiap untuk tugas berikutnya!`:
        /halo|hai|pagi|siang|sore|malam/i.test(q)?`Halo juga, Sensei! Senang bisa mengobrol denganmu hari ini.`:
        /suka|sayang|hebat|keren/i.test(q)?`E-Eh?! Sensei selalu mengatakan hal yang bikin salah tingkah saja...`:
        `Mengerti, Sensei! Terima kasih sudah mengabari ${f} ya~`
      );
      c.insertAdjacentHTML('beforeend',bub(s,esc(ans)).replace('class="m"','class="m new"'));
      c.scrollTop=c.scrollHeight;
    },400);
  };
})();

/* =====================================================================
   BOOT SCREEN — "SCHALE OS // AUTHENTICATED" (hex decode + progres patah-patah)
   Penutupnya (split-wipe diagonal) diatur CSS lewat kelas .done yang sudah
   dipasang app.js lewat hideIntro().
   ===================================================================== */
(()=>{
  const it=document.getElementById('intro');
  if(!it||it.classList.contains('done'))return;
  const label=it.querySelector('b'),bar=it.querySelector('i');
  if(!label||!bar)return;
  const FINAL='SCHALE OS // AUTHENTICATED',HEX='0123456789ABCDEF';
  const lite=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.contains('lite');
  const st=document.createElement('small');st.className='ix-st';st.textContent='MENGHUBUNGKAN…';
  bar.after(st);
  const setP=v=>it.style.setProperty('--ip',v+'%');

  if(lite()){label.textContent=FINAL;setP(100)}
  else{
    const scan=document.createElement('div');scan.className='ix-scan';it.append(scan);
    const t0=performance.now();
    (function f(){
      if(it.classList.contains('done'))return;
      const e=performance.now()-t0;let out='',fin=true;
      for(let i=0;i<FINAL.length;i++){
        const c=FINAL[i];
        if(c===' '||c==='/'||e>260+i*34)out+=c;else{out+=HEX[Math.random()*16|0];fin=false}
      }
      label.textContent=out;
      if(!fin)setTimeout(f,34);
    })();
    let p=0;
    (function tick(){
      if(it.classList.contains('done'))return;
      p=Math.min(92,p+4+Math.floor(Math.random()*14));setP(p);
      setTimeout(tick,90+Math.random()*190);
    })();
  }
  new MutationObserver((_,o)=>{
    if(!it.classList.contains('done'))return;
    setP(100);label.textContent=FINAL;st.textContent='TERHUBUNG';o.disconnect();
  }).observe(it,{attributes:true,attributeFilter:['class']});
})();

/* =====================================================================
   Label "JP" di baris club: persingkat teks panjang, versi lengkap jadi tooltip
   ===================================================================== */
(()=>{
  const c=document.getElementById('club');
  if(!c)return;
  const fix=()=>c.querySelectorAll('.jptag:not(.nwt)').forEach(t=>{
    if(t.dataset.short)return;
    t.dataset.short='1';
    t.title=t.textContent.trim();   // "Baru di JP · belum rilis di Global"
    t.textContent='Hanya JP';
  });
  new MutationObserver(fix).observe(c,{childList:true});
  fix();
})();

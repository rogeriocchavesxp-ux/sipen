function _ns(s){return(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();}
/* ═══════════════════════════════════════════════════════
   SIPEN — Congregações: UI e Lógica
   congregacoes.js · v2.0
   Sidebar dinâmica + 9 abas por congregação
═══════════════════════════════════════════════════════ */

(function(){

CONG.seed();
if(typeof MC!=="undefined") MC["cong"]="var(--gr)";
if(typeof MN!=="undefined") MN["cong"]="Congregações";
if(typeof CRUMB!=="undefined"){
  CRUMB["cong-dash"]=["cong","Congregações","Dashboard Geral"];
  CRUMB["cong-ver"] =["cong","Congregações",""];
}

// ── Estado ────────────────────────────────────────────
let _activeCongId=null;
let _activeTab=0;          // mantido para compat com irParaSecaoCong
let _congTabAtual='visao-geral'; // ID da aba ativa

// Definição de abas com ícones SVG (mesmo padrão dos Ministérios)
const _S=(p)=>`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="margin-right:5px;vertical-align:-1px">${p}</svg>`;
const _CONG_TABS=[
  {id:'visao-geral', label:'Visão Geral',     icon:_S('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),          always:true},
  {id:'membresia',   label:'Membresia',        icon:_S('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'), always:true},
  {id:'lideranca',   label:'Liderança',        icon:_S('<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/><path d="m16 11 1.5 1.5L20 10"/>'),              always:true},
  {id:'cultos',      label:'Cultos e Oração',  icon:_S('<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>'), key:'cultos'},
  {id:'pgs',         label:'Pequenos Grupos',  icon:_S('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),        key:'pgs'},
  {id:'ministerios', label:'Ministérios',      icon:_S('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'), key:'ministerios'},
  {id:'financeiro',  label:'Financeiro',       icon:_S('<line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/>'),key:'financeiro'},
  {id:'desafios',    label:'Desafios',         icon:_S('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>'), key:'desafios'},
  {id:'planejamento',label:'Planejamento',     icon:_S('<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>'), key:'planejamento'},
  {id:'departamentos',label:'Departamentos',   icon:_S('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'), key:'departamentos'},
  {id:'adm',         label:'Administração',    icon:_S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'), adm:true},
  {id:'reunioes',    label:'Reuniões',         icon:_S('<path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z"/>'), key:'reunioes'},
];

// Mapeamento índice antigo → ID de aba (para compat com irParaSecaoCong)
const _IDX_TO_TAB=['visao-geral','membresia','cultos','pgs','ministerios','lideranca','financeiro','desafios','planejamento','departamentos','departamentos'];
const _CONG_TAB_NOMES=_CONG_TABS.map(t=>t.label);

// ── Utilitários ───────────────────────────────────────
function fmtData(iso){
  if(!iso) return "—";
  const [y,m,d]=iso.split("-");
  const mn=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${d} ${mn[+m-1]} ${y}`;
}
function fmtMes(iso){
  if(!iso) return "—";
  const [y,m]=iso.split("-");
  const mn=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${mn[+m-1]}/${y}`;
}
function iniciais(nome){
  return (nome||"?").split(" ").slice(0,2).map(p=>p[0]).join("").toUpperCase();
}
function badge(txt,color){
  return `<span style="display:inline-block;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:600;background:${color}22;color:${color}">${txt}</span>`;
}
function statusBadge(s){
  const map={ativa:"#3AAA5C",inativa:"#888",ativo:"#3AAA5C","em andamento":"#4A9CF5",identificado:"#E67E22",planejado:"#9B59B6","em análise":"#E67E22"};
  const c=map[(s||"").toLowerCase()]||"#888";
  return badge(s,c);
}
function prioBadge(p){
  return badge(p,{Alta:"#E74C3C",Média:"#E67E22",Baixa:"#3AAA5C"}[p]||"#888");
}

// ── Permissões ────────────────────────────────────────
function _podeEditar(congId){
  if(typeof USUARIO_ATUAL==="undefined"||!USUARIO_ATUAL) return false;
  const p=USUARIO_ATUAL?.perfil||"";
  if(["ADMINISTRADOR_GERAL","GESTOR"].includes(p)) return true;
  if(p==="LIDER_CONGREGACAO") return String(USUARIO_ATUAL.congregacao_id)===String(congId);
  return false;
}
function _isLiderCong(){ return typeof USUARIO_ATUAL!=="undefined"&&USUARIO_ATUAL?.perfil==="LIDER_CONGREGACAO"; }

// ── Sidebar dinâmica ──────────────────────────────────
function buildCongMenu(){
  const msub=document.getElementById("ms-cong");
  if(!msub) return;
  msub.querySelectorAll(".si-cong-item,.sdiv-cong,.si-cong-sub").forEach(el=>el.remove());

  const dashLink=document.getElementById("sb-cong-dash-link");
  if(dashLink){
    const perfilDefinido=typeof USUARIO_ATUAL!=="undefined"&&USUARIO_ATUAL?.perfil;
    if(perfilDefinido){
      dashLink.style.display="block";
      dashLink.textContent=_isLiderCong()?"Dashboard da Congregação":"Todas as Congregações";
    } else {
      dashLink.style.display="none";
    }
  }

  // Para LIDER: header não é retrátil e mostra o nome da congregação
  const mhdr=document.querySelector("#mw-cong .mhdr");
  if(mhdr){
    const mname=mhdr.querySelector(".mname");
    if(_isLiderCong()){
      mhdr.onclick=null;
      mhdr.style.pointerEvents="none";
      mhdr.style.cursor="default";
      const marr=mhdr.querySelector(".marr");
      if(marr) marr.style.display="none";
      const congNome=CONG.listCongs().find(c=>String(c.id)===String(USUARIO_ATUAL?.congregacao_id))?.identificacao?.nome;
      if(mname && congNome) mname.textContent=congNome;
    } else {
      mhdr.onclick=()=>tog("cong");
      mhdr.style.pointerEvents="";
      mhdr.style.cursor="";
      const marr=mhdr.querySelector(".marr");
      if(marr) marr.style.display="";
      if(mname) mname.textContent="Congregações";
    }
  }

  const allCongs=CONG.listCongs();
  const congs=_isLiderCong()
    ?allCongs.filter(c=>String(c.id)===String(USUARIO_ATUAL?.congregacao_id))
    :allCongs;
  if(congs.length===0) return;

  const divider=document.createElement("div");
  divider.className="sdiv sdiv-cong";
  msub.appendChild(divider);

  congs.forEach(c=>{
    if(_isLiderCong()){
      // Nome da congregação como rótulo estático (não clicável)
      const label=document.createElement("div");
      label.className="si-cong-item";
      label.style.cssText="padding:8px 12px 4px;font-size:10.5px;font-weight:700;color:var(--tx3);letter-spacing:.04em;text-transform:uppercase;cursor:default";
      label.textContent=c.identificacao.nome;
      msub.appendChild(label);

      // Itens de cada aba como entradas planas no menu
      _CONG_TAB_NOMES.forEach((nome,idx)=>{
        const sub=document.createElement("div");
        sub.className="si si-cong-sub";
        sub.setAttribute("data-cong-tab",idx);
        if(idx===_activeTab) sub.classList.add("ativo");
        sub.textContent=nome;
        sub.onclick=()=>irParaSecaoCong(idx);
        msub.appendChild(sub);
      });
    } else {
      const el=document.createElement("div");
      el.className="si si-cong-item";
      el.innerHTML=`<span style="margin-right:6px;font-size:11px">${escapeHtml(c.identificacao.icon||"⛪")}</span>${escapeHtml(c.identificacao.nome)}`;
      if(_activeCongId===c.id) el.classList.add("ativo");
      el.onclick=()=>abrirCongView(c.id);
      msub.appendChild(el);
    }
  });
}
window.buildCongMenu=buildCongMenu;

// ── Navega entre seções no menu lateral (LIDER_CONGREGACAO) ──
function irParaSecaoCong(i){
  const tabId=_IDX_TO_TAB[i]||'visao-geral';
  _activeTab=i;
  _congTabAtual=tabId;
  document.querySelectorAll("#ms-cong .si-cong-sub").forEach((sub,idx)=>{
    sub.classList.toggle("ativo",idx===i);
  });
  const onDash=document.getElementById("v-cong-dash")?.classList.contains("on");
  if(onDash && _activeCongId && window._congOrigGo){
    window._congOrigGo("cong-ver").then(()=>{
      const cong=CONG.getCong(_activeCongId);
      if(cong) renderCongView(cong);
    });
    return;
  }
  document.querySelectorAll("#cong-tabs-bar .min-tab").forEach(b=>{
    b.classList.toggle("active",b.dataset.ctab===tabId);
  });
  const cong=CONG.getCong(_activeCongId);
  if(cong) _renderCongTabContent(tabId,cong);
}
window.irParaSecaoCong=irParaSecaoCong;

let _dashExclSede=false;
const _isSede=c=>/ippenha/i.test(c.identificacao?.nome||"");
window._dashToggleSede=function(v){
  _dashExclSede=v!==undefined?v:!_dashExclSede;
  renderDashboardGeral();
};

let _congHidden=new Set(JSON.parse(localStorage.getItem('sipen_cong_hidden')||'[]'));
window._congToggleCard=function(id,e){
  e.stopPropagation();
  if(_congHidden.has(id)) _congHidden.delete(id); else _congHidden.add(id);
  localStorage.setItem('sipen_cong_hidden',JSON.stringify([..._congHidden]));
  renderDashboardGeral();
};
window._congMostrarTodos=function(){
  _congHidden.clear();
  localStorage.removeItem('sipen_cong_hidden');
  renderDashboardGeral();
};

let _dashCultos=[];

// ── Tooltip singleton ──────────────────────────────────────────
(function(){
  if(document.getElementById('_cg-tip')) return;
  const el=document.createElement('div');
  el.id='_cg-tip';
  el.style.cssText='position:fixed;z-index:9999;pointer-events:none;display:none;'
    +'background:var(--card,#fff);border:1px solid var(--bd,#ddd);border-radius:9px;'
    +'box-shadow:0 6px 20px rgba(0,0,0,.15);padding:9px 12px;min-width:130px;max-width:220px;'
    +'font-family:system-ui,sans-serif;font-size:11px;line-height:1.55;color:var(--tx1,#1a1d21)';
  document.body.appendChild(el);
})();

window._cgTip=function(e,el){
  const tip=document.getElementById('_cg-tip');
  if(!tip) return;
  const data=JSON.parse(el.dataset.tip||'{}');
  if(!data.total && !Object.keys(data.tipos||{}).length){ tip.style.display='none'; return; }
  const cor=el.dataset.cor||'#3aaa5c';
  const fmtD=s=>{if(!s)return'';const p=s.split('-');return`${p[2]}/${p[1]}`};
  let html=`<div style="font-size:10px;font-weight:700;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:5px">${data.lbl} ${data.wStart?'· '+fmtD(data.wStart):''}</div>`;
  const tipos=data.tipos||{};
  const keys=Object.keys(tipos);
  if(keys.length===0){
    html+=`<div style="color:var(--tx3);font-style:italic">Sem cultos registrados</div>`;
  } else if(keys.length===1){
    const t=tipos[keys[0]];
    html+=`<div style="display:flex;justify-content:space-between;gap:10px"><span style="font-weight:600;color:${cor}">${t.total}</span><span style="color:var(--tx3)">participantes</span></div>`;
    if(t.adultos||t.criancas) html+=`<div style="color:var(--tx3);font-size:10px;margin-top:2px">Adultos: <b style="color:var(--tx2)">${t.adultos}</b> · Crianças: <b style="color:var(--tx2)">${t.criancas}</b></div>`;
  } else {
    keys.forEach(k=>{
      const t=tipos[k];
      html+=`<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px solid var(--bd,#eee)">
        <span style="color:var(--tx2);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${k}</span>
        <span style="font-weight:700;color:${cor};flex-shrink:0">${t.total}</span>
      </div>`;
    });
    html+=`<div style="display:flex;justify-content:space-between;gap:8px;padding-top:4px;margin-top:1px">
      <span style="font-weight:700;color:var(--tx1)">Total</span>
      <span style="font-weight:800;color:${cor}">${data.total}</span>
    </div>`;
  }
  tip.innerHTML=html;
  tip.style.display='block';
  window._cgTipMove(e);
};
window._cgTipMove=function(e){
  const tip=document.getElementById('_cg-tip');
  if(!tip||tip.style.display==='none') return;
  const vw=window.innerWidth,vh=window.innerHeight;
  const tw=tip.offsetWidth||180,th=tip.offsetHeight||80;
  let x=e.clientX+14,y=e.clientY-th-10;
  if(x+tw>vw-8) x=e.clientX-tw-14;
  if(y<8) y=e.clientY+14;
  tip.style.left=x+'px'; tip.style.top=y+'px';
};
window._cgTipHide=function(){
  const tip=document.getElementById('_cg-tip');
  if(tip) tip.style.display='none';
};

function _miniLineChart(hist, cor){
  const _tc=c=>c.participantes||(c.adultos||0)+(c.criancas||0);
  const today=new Date();
  const semanas=[];
  for(let i=7;i>=0;i--){
    const d=new Date(today);
    d.setDate(d.getDate()-d.getDay()-i*7);
    semanas.push(d.toISOString().slice(0,10));
  }
  const pdata=semanas.map((wStart,idx)=>{
    const wEnd=new Date(wStart+'T00:00:00');
    wEnd.setDate(wEnd.getDate()+6);
    const wEndStr=wEnd.toISOString().slice(0,10);
    const wc=hist.filter(c=>c.data&&c.data>=wStart&&c.data<=wEndStr);
    const d=new Date(wStart+'T00:00:00');
    const lbl=idx===semanas.length-1?'Sem.':`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`;
    const total=wc.reduce((s,c)=>s+_tc(c),0);
    const tipos={};
    wc.forEach(c=>{
      const t=(c.tipo||'Culto').replace(/domingo\s*[—-]\s*/i,'').replace(/^(\w)/,s=>s.toUpperCase());
      if(!tipos[t]) tipos[t]={adultos:0,criancas:0,total:0};
      tipos[t].adultos+=c.adultos||0;
      tipos[t].criancas+=c.criancas||0;
      tipos[t].total+=_tc(c);
    });
    return{lbl,total,cur:idx===semanas.length-1,wStart,tipos};
  });
  const maxV=Math.max(...pdata.map(p=>p.total),1);
  const W=280,H=64,PT=14,PB=16,PL=4,PR=4;
  const cw=W-PL-PR,ch=H-PT-PB,n=pdata.length;
  const pts=pdata.map((p,i)=>({...p,x:PL+(n<=1?cw/2:i/(n-1)*cw),y:PT+ch-(p.total/maxV)*ch}));
  const pL=pts.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const pA=`${pL} L${pts[pts.length-1].x.toFixed(1)},${(H-PB).toFixed(1)} L${pts[0].x.toFixed(1)},${(H-PB).toFixed(1)} Z`;
  const dots=pts.map(p=>{
    const tipJson=JSON.stringify({lbl:p.lbl,wStart:p.wStart,total:p.total,tipos:p.tipos}).replace(/"/g,'&quot;');
    return`
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.cur?6:4}" fill="transparent" stroke="none"
      data-tip="${tipJson}" data-cor="${cor}"
      onmouseenter="window._cgTip(event,this)" onmousemove="window._cgTipMove(event)" onmouseleave="window._cgTipHide()"
      style="cursor:pointer"/>
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.cur?4:2.5}" fill="${cor}" stroke="var(--card,#fff)" stroke-width="${p.cur?2:1}" pointer-events="none"/>
    ${p.total>0?`<text x="${p.x.toFixed(1)}" y="${(p.y-7).toFixed(1)}" text-anchor="middle" fill="${p.cur?cor:"var(--tx3)"}" font-size="${p.cur?10:8}" font-weight="${p.cur?700:400}" pointer-events="none">${p.total}</text>`:''}
    <text x="${p.x.toFixed(1)}" y="${(H-PB+11).toFixed(1)}" text-anchor="middle" fill="${p.cur?"var(--tx2)":"var(--tx3)"}" font-size="7.5" font-weight="${p.cur?700:400}" pointer-events="none">${p.lbl}</text>
  `});
  const gid='cg'+Math.random().toString(36).slice(2,8);
  return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;overflow:visible" preserveAspectRatio="none">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${cor}" stop-opacity=".15"/>
      <stop offset="100%" stop-color="${cor}" stop-opacity=".01"/>
    </linearGradient></defs>
    <path d="${pA}" fill="url(#${gid})" pointer-events="none"/>
    <path d="${pL}" fill="none" stroke="${cor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>
    ${dots.join('')}
  </svg>`;
}
let _dashFreqMode='semanal';
window._dashToggleFreq=function(mode){ _dashFreqMode=mode; _renderEvolucaoChart(); };

function _renderEvolucaoChart(){
  const evolEl=document.getElementById("cong-dash-evolucao");
  if(!evolEl) return;
  const todosCultos=_dashCultos;
  if(!todosCultos.length){ evolEl.innerHTML=''; return; }
  const _tc=c=>c.participantes||(c.adultos||0)+(c.criancas||0);
  const mode=_dashFreqMode;

  let pdata, titulo;
  if(mode==='semanal'){
    const today=new Date();
    const semanas=[];
    for(let i=11;i>=0;i--){
      const d=new Date(today);
      d.setDate(d.getDate()-d.getDay()-i*7);
      semanas.push(d.toISOString().slice(0,10));
    }
    pdata=semanas.map((wStart,idx)=>{
      const wEnd=new Date(wStart+'T00:00:00');
      wEnd.setDate(wEnd.getDate()+6);
      const wEndStr=wEnd.toISOString().slice(0,10);
      const wc=todosCultos.filter(c=>c.data&&c.data>=wStart&&c.data<=wEndStr);
      const d=new Date(wStart+'T00:00:00');
      const lbl=idx===semanas.length-1?'Esta sem.':`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`;
      return{lbl,total:wc.reduce((s,c)=>s+_tc(c),0),count:wc.length,cur:idx===semanas.length-1};
    });
    titulo='Evolução de Frequência — últimas 12 semanas';
  } else {
    const MN=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
    const months=[];
    for(let i=8;i>=0;i--){
      const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-i);
      months.push(d.toISOString().slice(0,7));
    }
    const mesAtual=new Date().toISOString().slice(0,7);
    pdata=months.map(m=>{
      const mc=todosCultos.filter(c=>c.data?.startsWith(m));
      return{lbl:MN[+m.slice(5,7)-1],total:mc.reduce((s,c)=>s+_tc(c),0),count:mc.length,cur:m===mesAtual};
    });
    titulo='Evolução de Frequência — últimos 9 meses';
  }

  const maxV=Math.max(...pdata.map(m=>m.total),1);
  const W=700,H=130,PT=22,PB=22,PL=38,PR=8;
  const cw=W-PL-PR, ch=H-PT-PB, n=pdata.length;
  const pts=pdata.map((m,i)=>({...m,x:PL+(n<=1?cw/2:i/(n-1)*cw),y:PT+ch-(m.total/maxV)*ch}));
  const pL=pts.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const pA=`${pL} L${pts[pts.length-1].x.toFixed(1)},${(H-PB).toFixed(1)} L${pts[0].x.toFixed(1)},${(H-PB).toFixed(1)} Z`;
  const grid=[.25,.5,.75,1].map(f=>{
    const y=(PT+ch-f*ch).toFixed(1);
    return`<line x1="${PL}" y1="${y}" x2="${W-PR}" y2="${y}" stroke="var(--bd1)" stroke-width="1"/>
           <text x="${PL-5}" y="${(+y+3.5).toFixed(1)}" text-anchor="end" fill="var(--tx3)" font-size="9">${Math.round(f*maxV)}</text>`;
  });
  const dots=pts.map(p=>{
    return`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.cur?5:3.5}" fill="#3AAA5C" stroke="var(--surface,#fff)" stroke-width="${p.cur?2.5:1.5}"/>
           ${p.total>0?`<text x="${p.x.toFixed(1)}" y="${(p.y-9).toFixed(1)}" text-anchor="middle" fill="${p.cur?"#3AAA5C":"var(--tx2)"}" font-size="${p.cur?11:9.5}" font-weight="${p.cur?700:500}">${p.total}</text>`:''}
           <text x="${p.x.toFixed(1)}" y="${(H-PB+14).toFixed(1)}" text-anchor="middle" fill="${p.cur?"var(--tx1)":"var(--tx3)"}" font-size="${p.cur?10:9}" font-weight="${p.cur?700:400}">${p.lbl}</text>`;
  });
  const btnTab=(m,lbl)=>{
    const on=mode===m;
    return`<button onclick="window._dashToggleFreq('${m}')" style="cursor:pointer;padding:3px 10px;border-radius:20px;font-size:10.5px;font-weight:600;border:1px solid ${on?"var(--gr)":"var(--bd1)"};background:${on?"var(--gr)":"transparent"};color:${on?"#fff":"var(--tx3)"};transition:all .15s">${lbl}</button>`;
  };
  const mesAtualCalc=new Date().toISOString().slice(0,7);
  const cultosMesCalc=todosCultos.filter(c=>c.data?.startsWith(mesAtualCalc));
  const visM=cultosMesCalc.reduce((s,c)=>s+(c.visitantes||0),0);
  const decM=cultosMesCalc.reduce((s,c)=>s+(c.decisoes||0),0);
  evolEl.innerHTML=`
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0">
          <div class="ctit" style="margin:0">${titulo}</div>
          <div style="display:flex;gap:4px">${btnTab('mensal','Mensal')}${btnTab('semanal','Semanal')}</div>
        </div>
        <div style="display:flex;gap:16px;flex-wrap:wrap">
          ${visM>0?`<div style="font-size:11px;color:var(--tx3)">Visitantes este mês: <b style="color:var(--amber)">${visM}</b></div>`:''}
          ${decM>0?`<div style="font-size:11px;color:var(--tx3)">Decisões este mês: <b style="color:#3AAA5C">${decM}</b></div>`:''}
          <div style="font-size:11px;color:var(--tx3)">${todosCultos.length} cultos registrados</div>
        </div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;overflow:visible;font-family:var(--sans)" preserveAspectRatio="none">
        <defs>
          <linearGradient id="cg-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3AAA5C" stop-opacity=".18"/>
            <stop offset="100%" stop-color="#3AAA5C" stop-opacity=".01"/>
          </linearGradient>
        </defs>
        ${grid.join('')}
        <path d="${pA}" fill="url(#cg-area)"/>
        <path d="${pL}" fill="none" stroke="#3AAA5C" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        ${dots.join('')}
      </svg>
    </div>`;
}

// ── Dashboard Geral ───────────────────────────────────
function renderDashboardGeral(){
  if(_isLiderCong()){
    const congId=USUARIO_ATUAL?.congregacao_id;
    const cong=CONG.listCongs().find(c=>String(c.id)===String(congId));
    if(cong) renderDashboardCongregacao(cong);
    return;
  }
  const congsAll=CONG.listCongs();
  const temSede=congsAll.some(_isSede);
  const congs=_dashExclSede?congsAll.filter(c=>!_isSede(c)):congsAll;
  const ativas=congs.filter(c=>c.identificacao.status==="ativa").length;
  const totalMembros=congs.reduce((s,c)=>s+(c.panorama_membresia?.membros_ativos||0),0);

  // ── Toggle Sede ──────────────────────────────────────
  const filtrosEl=document.getElementById("cong-dash-filtros");
  if(filtrosEl&&temSede){
    const btnStyle=(on)=>`cursor:pointer;padding:4px 12px;border-radius:20px;font-size:10.5px;font-weight:600;border:1px solid ${on?"var(--gr)":"var(--bd1)"};background:${on?"var(--gr)":"transparent"};color:${on?"#fff":"var(--tx3)"};transition:all .15s`;
    filtrosEl.innerHTML=`<div style="display:flex;align-items:center;gap:6px">
      <span style="font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Visualizar:</span>
      <button style="${btnStyle(!_dashExclSede)}" onclick="window._dashToggleSede(false)">Todas</button>
      <button style="${btnStyle(_dashExclSede)}" onclick="window._dashToggleSede(true)">Sem IPPenha</button>
    </div>`;
  } else if(filtrosEl){
    filtrosEl.innerHTML='';
  }

  const _tc=c=>c.participantes||(c.adultos||0)+(c.criancas||0);
  const todosCultos=congs.flatMap(c=>(c.atividades_igreja?.historico_cultos||[]).map(cu=>({...cu,_congId:c.id,_congNome:c.identificacao.nome,_cor:c.identificacao.cor||"#3AAA5C"})));
  todosCultos.sort((a,b)=>(b.data||"").localeCompare(a.data||""));

  const mesAtual=new Date().toISOString().slice(0,7);
  const mesPrev=new Date(new Date().getFullYear(),new Date().getMonth()-1,1).toISOString().slice(0,7);
  const cultosMes=todosCultos.filter(c=>c.data?.startsWith(mesAtual));
  const cultosPrev=todosCultos.filter(c=>c.data?.startsWith(mesPrev));
  const totalPartMes=cultosMes.reduce((s,c)=>s+_tc(c),0);
  const totalPartPrev=cultosPrev.reduce((s,c)=>s+_tc(c),0);
  const mediaGeralMes=cultosMes.length?Math.round(totalPartMes/cultosMes.length):0;
  const tendGeralPct=totalPartPrev>0?Math.round(((totalPartMes-totalPartPrev)/totalPartPrev)*100):null;
  const tendGeralUp=tendGeralPct!==null&&tendGeralPct>=0;
  const totalDecisoesMes=cultosMes.reduce((s,c)=>s+(c.decisoes||0),0);
  const totalVisitantesMes=cultosMes.reduce((s,c)=>s+(c.visitantes||0),0);

  // ── KPIs (6) ──────────────────────────────────────────
  const kpisEl=document.getElementById("cong-dash-kpis");
  if(kpisEl){
    kpisEl.className="kpis c6";
    kpisEl.style.gridTemplateColumns="";
    const tnd=(pct,up)=>pct!==null?`<span style="font-size:10px;font-weight:700;margin-left:4px;color:${up?"var(--gr)":"var(--rose)"}">${up?"↑":"↓"}${Math.abs(pct)}%</span>`:"";
    kpisEl.innerHTML=`
      <div class="kpi"><div class="kpi-body"><div class="kpi-lbl">Congregações${_dashExclSede?' <span style="color:var(--amber);font-weight:700">·sem IPPenha</span>':''}</div><div class="kpi-val">${ativas}<span style="font-size:13px;color:var(--tx3);font-weight:400"> / ${congs.length}</span></div><div class="kpi-d" style="color:var(--tx3)">${congs.length-ativas} inativa${congs.length-ativas!==1?"s":""}</div></div></div>
      <div class="kpi"><div class="kpi-body"><div class="kpi-lbl">Membros Ativos</div><div class="kpi-val">${totalMembros}</div><div class="kpi-d" style="color:var(--tx3)">total somado</div></div></div>
      <div class="kpi"><div class="kpi-body"><div class="kpi-lbl">Cultos (mês)</div><div class="kpi-val" style="color:var(--sky)">${cultosMes.length}</div><div class="kpi-d" style="color:var(--tx3)">${todosCultos.length} no total</div></div></div>
      <div class="kpi"><div class="kpi-body"><div class="kpi-lbl">Participantes (mês)</div><div class="kpi-val" style="color:var(--gr)">${totalPartMes}${tnd(tendGeralPct,tendGeralUp)}</div><div class="kpi-d" style="color:var(--tx3)">mês anterior: ${totalPartPrev}</div></div></div>
      <div class="kpi"><div class="kpi-body"><div class="kpi-lbl">Média por culto</div><div class="kpi-val">${mediaGeralMes}</div><div class="kpi-d" style="color:var(--tx3)">${cultosMes.length} culto${cultosMes.length!==1?"s":""} este mês</div></div></div>
      <div class="kpi"><div class="kpi-body"><div class="kpi-lbl">Decisões de Fé</div><div class="kpi-val" style="color:var(--amber)">${totalDecisoesMes}</div><div class="kpi-d" style="color:var(--tx3)">${totalVisitantesMes} visitante${totalVisitantesMes!==1?"s":""}</div></div></div>
    `;
  }

  // ── Gráfico de evolução (SVG inline) ─────────────────
  _dashCultos=todosCultos;
  _renderEvolucaoChart();

  // ── Cards de congregações ──────────────────────────────
  const listaEl=document.getElementById("cong-dash-lista");
  if(listaEl){
    if(congs.length===0){
      listaEl.innerHTML=`<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px 0;gap:8px">
        <span style="font-size:24px;opacity:.2">⛪</span>
        <span style="font-size:12px;color:var(--tx3)">Nenhuma congregação cadastrada</span>
      </div>`;
    } else {
      const visibleCongs=congs.filter(c=>!_congHidden.has(c.id));
      const hiddenCount=_congHidden.size;
      const cols=Math.min(4,Math.max(visibleCongs.length,1));
      listaEl.innerHTML=`
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <span class="ctit" style="margin:0">Congregações</span>
          <div style="display:flex;align-items:center;gap:10px">
            ${hiddenCount>0?`<button onclick="window._congMostrarTodos()" style="font-size:11px;color:var(--acc);background:none;border:none;cursor:pointer;padding:0;font-weight:600">${hiddenCount} oculta${hiddenCount!==1?"s":""} · Mostrar todas</button>`:''}
            <span style="font-size:11px;color:var(--tx3);font-weight:500">${visibleCongs.length} de ${congs.length}</span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:10px;width:100%;box-sizing:border-box">
          ${visibleCongs.map(c=>{
            const cor=c.identificacao.cor||"#3AAA5C";
            const hist=c.atividades_igreja?.historico_cultos||[];
            // Agrupar serviços por data (manhã + noite = total do dia)
            const byDate={};
            hist.forEach(cu=>{
              const d=cu.data||'';
              if(!d) return;
              if(!byDate[d]) byDate[d]={total:0,adultos:0,criancas:0,visitantes:0,data:d};
              byDate[d].total+=_tc(cu);
              byDate[d].adultos+=cu.adultos||0;
              byDate[d].criancas+=cu.criancas||0;
              byDate[d].visitantes+=cu.visitantes||0;
            });
            const dias=Object.keys(byDate).sort().reverse();
            const dias4=dias.slice(0,4), dias4p=dias.slice(4,8);
            const avg4=dias4.length?Math.round(dias4.reduce((s,d)=>s+byDate[d].total,0)/dias4.length):0;
            const avgPrev=dias4p.length?Math.round(dias4p.reduce((s,d)=>s+byDate[d].total,0)/dias4p.length):0;
            const tPct=avgPrev>0?Math.round(((avg4-avgPrev)/avgPrev)*100):null;
            const tUp=tPct!==null&&tPct>=0;
            const ultimaData=dias[0]||null;
            const ultimoDia=ultimaData?byDate[ultimaData]:null;
            const servicosDoDia=ultimaData?hist.filter(cu=>cu.data===ultimaData).sort((a,b)=>(a.tipo||'').localeCompare(b.tipo||'')):[];
            const _7diasAtras=new Date(Date.now()-7*24*60*60*1000).toISOString().slice(0,10);
            const diasSem=dias.filter(d=>d>=_7diasAtras);
            const cultosSem=hist.filter(cu=>(cu.data||'')>=_7diasAtras);
            const spark=_miniLineChart(hist,cor);
            const membros=c.panorama_membresia?.membros_ativos||0;
            return`<div class="card _cong-card" style="cursor:pointer;padding:12px;border-top:3px solid ${cor};display:flex;flex-direction:column;gap:0;min-width:0;overflow:hidden;position:relative" onclick="abrirCongView('${c.id}')">
              <button class="_cong-hide-btn" title="Ocultar card" onclick="window._congToggleCard('${c.id}',event)" style="position:absolute;top:6px;right:6px;width:20px;height:20px;border-radius:50%;border:none;background:var(--bg3,rgba(0,0,0,.06));color:var(--tx3);font-size:11px;line-height:1;cursor:pointer;display:none;align-items:center;justify-content:center;z-index:2;padding:0">✕</button>
              <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:9px">
                <div style="width:34px;height:34px;border-radius:8px;background:${cor}18;border:1px solid ${cor}33;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0">${c.identificacao.icon||"⛪"}</div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:12px;font-weight:700;color:var(--tx1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c.identificacao.nome)}</div>
                  <div style="font-size:9.5px;color:var(--tx3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c.identificacao.localizacao||"")}</div>
                </div>
                ${c.identificacao.status==="ativa"?'<span class="pill pv" style="font-size:9px;padding:1px 6px;flex-shrink:0">Ativa</span>':'<span class="pill pa" style="font-size:9px;padding:1px 6px;flex-shrink:0">Inativa</span>'}
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px">
                <div style="background:var(--bg3,rgba(0,0,0,.04));border-radius:6px;padding:6px 8px">
                  <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--tx3);margin-bottom:1px">Membros</div>
                  <div style="font-size:18px;font-weight:800;color:var(--tx1);line-height:1.1">${membros}</div>
                </div>
                <div style="background:var(--bg3,rgba(0,0,0,.04));border-radius:6px;padding:6px 8px">
                  <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--tx3);margin-bottom:1px">Média freq.</div>
                  <div style="font-size:18px;font-weight:800;color:${cor};line-height:1.1">${avg4}${tPct!==null?`<span style="font-size:9.5px;margin-left:3px;color:${tUp?"var(--gr)":"var(--rose)"}">${tUp?"↑":"↓"}${Math.abs(tPct)}%</span>`:''}</div>
                </div>
              </div>
              ${ultimoDia?`<div style="padding:6px 8px;border-radius:6px;border:1px solid var(--bd1);margin-bottom:6px">
                <div style="font-size:9.5px;color:var(--tx3);display:flex;justify-content:space-between;align-items:center;margin-bottom:${servicosDoDia.length>1?'5px':'2px'}">
                  <span>${fmtData(ultimaData)}</span>
                  <b style="font-size:13px;color:${cor}">${ultimoDia.total}</b>
                </div>
                ${servicosDoDia.length>1
                  ?servicosDoDia.map(cu=>`<div style="font-size:9px;display:flex;justify-content:space-between;align-items:center;padding:3px 0;border-top:1px solid var(--bd1)">
                    <span style="color:var(--tx2);font-weight:500">${(cu.tipo||'Culto').replace(/domingo\s*[—-]\s*/i,'').replace(/^(\w)/,s=>s.toUpperCase())}</span>
                    <span style="color:var(--tx3)">Adultos:<b style="color:var(--tx2)">${cu.adultos||0}</b> Crianças:<b style="color:var(--sky)">${cu.criancas||0}</b> → <b style="color:${cor}">${_tc(cu)}</b></span>
                  </div>`).join('')
                  :`<div style="font-size:9.5px;color:var(--tx3)">Adultos: <b style="color:var(--tx2)">${ultimoDia.adultos}</b> · Crianças: <b style="color:var(--sky)">${ultimoDia.criancas}</b>${ultimoDia.visitantes>0?` · Visitantes: <b style="color:var(--amber)">${ultimoDia.visitantes}</b>`:''}</div>`
                }
              </div>`:''}
              <div style="padding:4px 0">${spark}</div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px;padding-top:7px;border-top:1px solid var(--bd1)">
                <span style="font-size:9.5px;color:var(--tx3)">${diasSem.length} dia${diasSem.length!==1?"s":""} · ${cultosSem.length} culto${cultosSem.length!==1?"s":""} <span style="opacity:.6">(7 dias)</span></span>
                <span style="font-size:11px;color:var(--gr);font-weight:600">Abrir →</span>
              </div>
            </div>`;
          }).join('')}
        </div>`;
      // Show hide button on card hover
      listaEl.querySelectorAll('._cong-card').forEach(card=>{
        card.addEventListener('mouseenter',()=>{const b=card.querySelector('._cong-hide-btn');if(b)b.style.display='flex';});
        card.addEventListener('mouseleave',()=>{const b=card.querySelector('._cong-hide-btn');if(b)b.style.display='none';});
      });
    }
  }

  // ── Cultos recentes ────────────────────────────────────
  const cultosEl=document.getElementById("cong-dash-cultos");
  if(cultosEl) cultosEl.innerHTML=todosCultos.slice(0,10).map(cu=>{
    const tot=_tc(cu);
    const pctMedia=mediaGeralMes>0?Math.round((tot/mediaGeralMes)*100):null;
    return`<div style="display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px solid var(--bd1)">
      <div style="width:3px;height:36px;background:${cu._cor};border-radius:2px;flex-shrink:0"></div>
      <div style="flex:1;min-width:0">
        <div style="font-size:11.5px;font-weight:600;color:var(--tx1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(cu._congNome)}</div>
        <div style="font-size:9.5px;color:var(--tx3)">${cu.tipo||"Culto"} · ${fmtData(cu.data)}</div>
        <div style="font-size:9.5px;color:var(--tx3)">Adultos: ${cu.adultos||0} · Crianças: ${cu.criancas||0}${cu.visitantes>0?` · <span style="color:var(--amber)">${cu.visitantes} visitantes</span>`:''}</div>
      </div>
      <div style="text-align:right;flex-shrink:0">
        <div style="font-size:16px;font-weight:800;color:var(--gr);line-height:1">${tot}</div>
        ${pctMedia!==null?`<div style="font-size:9px;color:var(--tx3)">${pctMedia}% da média</div>`:''}
      </div>
    </div>`;
  }).join('')||`<div style="color:var(--tx3);font-size:11px;padding:12px 0;text-align:center">Nenhum culto registrado</div>`;

  // ── Rankings duplos ────────────────────────────────────
  const freqEl=document.getElementById("cong-dash-comparativo");
  if(!freqEl) return;

  const rankData=congs.map(c=>{
    const hist=c.atividades_igreja?.historico_cultos||[];
    const bdR={};
    hist.forEach(cu=>{const d=cu.data||'';if(!d)return;if(!bdR[d])bdR[d]=0;bdR[d]+=_tc(cu);});
    const diasR=Object.keys(bdR).sort().reverse().slice(0,8);
    const media=diasR.length?Math.round(diasR.reduce((s,d)=>s+bdR[d],0)/diasR.length):0;
    const membros=c.panorama_membresia?.membros_ativos||0;
    return{id:c.id,nome:c.identificacao.nome,cor:c.identificacao.cor||"#3AAA5C",icon:c.identificacao.icon||"⛪",media,membros,totalCultos:diasR.length};
  });
  const byFreq=rankData.filter(c=>c.media>0).sort((a,b)=>b.media-a.media);
  const byMbr=rankData.filter(c=>c.membros>0).sort((a,b)=>b.membros-a.membros);
  const maxFreq=byFreq[0]?.media||1;
  const maxMbr=byMbr[0]?.membros||1;

  if(byFreq.length===0&&byMbr.length===0){ freqEl.innerHTML=''; return; }

  freqEl.innerHTML=`
    <div class="g2" style="margin-bottom:0;gap:14px;min-width:0;overflow:hidden">
      <div class="card">
        <div class="ctit" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          Frequência Média
          <span style="font-size:11px;color:var(--tx3);font-weight:400">últimos 8 dias</span>
        </div>
        ${byFreq.length===0?`<div style="color:var(--tx3);font-size:11px;text-align:center;padding:20px 0">Sem dados de frequência</div>`:`
        <div style="display:flex;flex-direction:column;gap:10px">
          ${byFreq.map((c,i)=>{
            const w=Math.max(4,Math.round((c.media/maxFreq)*100));
            return`<div style="display:flex;align-items:center;gap:9px">
              <div style="font-size:10px;color:var(--tx3);width:14px;text-align:center;font-weight:700;flex-shrink:0">${i+1}</div>
              <div style="font-size:14px;width:18px;text-align:center;flex-shrink:0">${c.icon}</div>
              <div style="font-size:11.5px;color:var(--tx1);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c.nome)}</div>
              <div style="flex:1;min-width:36px;max-width:90px;height:7px;background:var(--bd1);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${w}%;background:${c.cor};border-radius:4px"></div>
              </div>
              <div style="font-size:14px;font-weight:800;color:var(--tx1);min-width:24px;text-align:right;font-variant-numeric:tabular-nums;flex-shrink:0">${c.media}</div>
            </div>`;
          }).join('')}
        </div>`}
      </div>
      <div class="card">
        <div class="ctit" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          Membros por Congregação
          <span style="font-size:11px;color:var(--tx3);font-weight:400">total: ${totalMembros}</span>
        </div>
        ${byMbr.length===0?`<div style="color:var(--tx3);font-size:11px;text-align:center;padding:20px 0">Nenhum membro cadastrado</div>`:`
        <div style="display:flex;flex-direction:column;gap:10px">
          ${byMbr.map((c,i)=>{
            const w=Math.max(4,Math.round((c.membros/maxMbr)*100));
            const pct=totalMembros>0?Math.round((c.membros/totalMembros)*100):0;
            return`<div style="display:flex;align-items:center;gap:9px">
              <div style="font-size:14px;width:18px;text-align:center;flex-shrink:0">${c.icon}</div>
              <div style="font-size:11.5px;color:var(--tx1);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c.nome)}</div>
              <div style="flex:1;min-width:36px;max-width:90px;height:7px;background:var(--bd1);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${w}%;background:${c.cor};opacity:.8;border-radius:4px"></div>
              </div>
              <div style="font-size:14px;font-weight:800;color:var(--tx1);min-width:24px;text-align:right;font-variant-numeric:tabular-nums;flex-shrink:0">${c.membros}</div>
              <div style="font-size:9.5px;color:var(--tx3);min-width:22px;text-align:right;flex-shrink:0">${pct}%</div>
            </div>`;
          }).join('')}
        </div>`}
      </div>
    </div>`;
}
window.renderDashboardGeral=renderDashboardGeral;

// ── Dashboard da Congregação (LIDER_CONGREGACAO) ──────
async function renderDashboardCongregacao(cong){
  const el=document.getElementById("v-cong-dash");
  if(!el) return;
  const m=cong.panorama_membresia, a=cong.atividades_igreja, f=cong.financeiro;
  const cultos=a.historico_cultos||[];
  const pgsAtivos=(cong.pequenos_grupos?.lista||[]).filter(g=>g.status==="ativo");
  const minsAtivos=(cong.ministerios?.lista||[]).filter(mn=>mn.status==="ativo");
  const depsAtivos=(cong.departamentos?.lista||[]).filter(d=>d.status==="ativo");
  const _totCulto=c=>c.participantes||(c.adultos||0)+(c.criancas||0);
  const n=Math.min(cultos.length,8)||1;
  const freqMedia   =cultos.length>0?Math.round(cultos.slice(0,8).reduce((s,c)=>s+_totCulto(c),0)/n):a.frequencia_media||0;
  const freqAdultos =cultos.length>0?Math.round(cultos.slice(0,8).reduce((s,c)=>s+(c.adultos||0),0)/n):0;
  const freqCriancas=cultos.length>0?Math.round(cultos.slice(0,8).reduce((s,c)=>s+(c.criancas||0),0)/n):0;
  const totalCriancas  =cultos.slice(0,4).reduce((s,c)=>s+(c.criancas||0),0);
  const totalVisitantes=cultos.slice(0,4).reduce((s,c)=>s+(c.visitantes||0),0);
  const totalDecisoes  =cultos.slice(0,4).reduce((s,c)=>s+(c.decisoes||0),0);
  // Tendência: compara média dos últimos 4 com os 4 anteriores
  const curr4=cultos.slice(0,4), prev4=cultos.slice(4,8);
  const mediaC4=curr4.length?Math.round(curr4.reduce((s,c)=>s+_totCulto(c),0)/curr4.length):0;
  const mediaP4=prev4.length?Math.round(prev4.reduce((s,c)=>s+_totCulto(c),0)/prev4.length):0;
  const tendPct=mediaP4>0?Math.round(((mediaC4-mediaP4)/mediaP4)*100):null;
  const tendUp=tendPct!==null&&tendPct>=0;
  // Chart: últimos 12 cultos em ordem cronológica
  const chart12=cultos.slice(0,12).reverse();
  const chartMax=chart12.length?Math.max(...chart12.map(c=>_totCulto(c)))||1:1;

  el.innerHTML=`
    <div class="hero">
      <div class="hero-ic" style="background:${cong.identificacao.cor}22;border-color:${cong.identificacao.cor}55">${cong.identificacao.icon||"⛪"}</div>
      <div>
        <div class="hero-lbl">Dashboard da Congregação</div>
        <div class="hero-ttl">${escapeHtml(cong.identificacao.nome)}</div>
        <div class="hero-dsc">${escapeHtml(cong.identificacao.localizacao||"")}${cong.identificacao.localizacao?" — ":""}${statusBadge(cong.identificacao.status)}</div>
      </div>
      <div class="hero-act">
        <button class="tbt pri" onclick="irParaSecaoCong(2)">+ Registrar Culto</button>
      </div>
    </div>
    <div class="ct">
      <div class="kpis c4" style="margin-bottom:16px">
        <div class="kpi"><div class="kn">Membros Ativos</div><div class="kv">${m.membros_ativos}</div></div>
        <div class="kpi"><div class="kn">Média (8 cultos)</div><div class="kv" style="color:var(--gr)">${freqMedia}${tendPct!==null?`<span style="font-size:11px;font-weight:500;margin-left:6px;color:${tendUp?"var(--gr)":"var(--rose)"}">${tendUp?"↑":"↓"}${Math.abs(tendPct)}%</span>`:""}</div></div>
        <div class="kpi"><div class="kn">Média Adultos</div><div class="kv">${freqAdultos}</div></div>
        <div class="kpi"><div class="kn">Média Crianças</div><div class="kv" style="color:var(--sky)">${freqCriancas}</div></div>
      </div>
      ${chart12.length>1?`
      <div class="card" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <div class="ctit" style="margin:0">Evolução da Frequência</div>
          ${tendPct!==null?`<div style="font-size:12px;font-weight:600;padding:3px 10px;border-radius:20px;background:${tendUp?"rgba(48,209,88,.12)":"rgba(255,69,58,.1)"};color:${tendUp?"var(--gr)":"var(--rose)"}">
            ${tendUp?"▲":"▼"} ${Math.abs(tendPct)}% vs. período anterior
          </div>`:""}
        </div>
        <div style="display:flex;align-items:flex-end;gap:5px;height:80px">
          ${chart12.map(cu=>{
            const tot=_totCulto(cu);
            const h=Math.max(6,Math.round((tot/chartMax)*72));
            const isLast=cu===chart12[chart12.length-1];
            return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0">
              <div style="font-size:9px;color:var(--tx2);font-variant-numeric:tabular-nums">${tot}</div>
              <div title="${fmtData(cu.data)}: ${tot}" style="width:100%;height:${h}px;background:${isLast?"var(--gr)":"rgba(48,209,88,.45)"};border-radius:3px 3px 0 0"></div>
              <div style="font-size:8px;color:var(--tx3);text-align:center;overflow:hidden;white-space:nowrap;max-width:100%">${cu.data?cu.data.slice(5).replace("-","/"):""}</div>
            </div>`;
          }).join("")}
        </div>
        <div style="display:flex;gap:20px;margin-top:14px;padding-top:12px;border-top:1px solid var(--bd1)">
          <div style="text-align:center;flex:1"><div style="font-size:15px;font-weight:700;color:var(--sky)">${totalCriancas}</div><div style="font-size:10px;color:var(--tx3)">Crianças (4 cultos)</div></div>
          <div style="text-align:center;flex:1"><div style="font-size:15px;font-weight:700;color:var(--amber)">${totalVisitantes}</div><div style="font-size:10px;color:var(--tx3)">Visitantes</div></div>
          <div style="text-align:center;flex:1"><div style="font-size:15px;font-weight:700;color:var(--gr)">${totalDecisoes}</div><div style="font-size:10px;color:var(--tx3)">Decisões de Fé</div></div>
        </div>
      </div>`:""}
      <div class="g2" style="margin-bottom:16px">
        <div class="card">
          <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
            Cultos Recentes
            <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="irParaSecaoCong(2)">Ver todos</button>
          </div>
          ${cultos.length===0
            ?`<div style="color:var(--tx3);font-size:11px;padding:8px 0">Nenhum culto registrado</div>`
            :cultos.slice(0,5).map(cu=>{
              const tot=cu.participantes||(cu.adultos||0)+(cu.criancas||0);
              return `
              <div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--bd1)">
                <div style="font-size:10px;color:var(--tx3);width:68px;flex-shrink:0">${fmtData(cu.data)}</div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:11.5px;font-weight:600;color:var(--tx1)">${escapeHtml(cu.tipo||"Culto")}</div>
                  <div style="font-size:10px;color:var(--tx3)">${cu.pregador?escapeHtml(cu.pregador):""}${cu.visitantes>0?` · <span style="color:var(--amber)">${cu.visitantes} vis.</span>`:""}</div>
                  <div style="font-size:10px;color:var(--tx3)">Adultos: <b>${cu.adultos||0}</b> &nbsp; Crianças: <b style="color:var(--sky)">${cu.criancas||0}</b></div>
                </div>
                <div style="text-align:right;flex-shrink:0">
                  <div style="font-size:13px;font-weight:700;color:var(--gr)">${tot}</div>
                  <div style="font-size:9px;color:var(--tx3)">total</div>
                </div>
              </div>`;
            }).join("")
          }
        </div>
        <div class="card">
          <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
            Agenda Local
            <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="irParaSecaoCong(9)">Ver agenda</button>
          </div>
          <div id="cong-dash-agenda-lider"><div style="color:var(--tx3);font-size:11px;padding:8px 0">Carregando...</div></div>
        </div>
      </div>
      <div class="g2" style="margin-bottom:16px">
        <div class="card">
          <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
            Pequenos Grupos
            <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="irParaSecaoCong(3)">Gerenciar</button>
          </div>
          ${pgsAtivos.length===0
            ?`<div style="color:var(--tx3);font-size:11px;padding:8px 0">Nenhum grupo ativo</div>`
            :pgsAtivos.slice(0,5).map(pg=>`
              <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--bd1)">
                <div style="flex:1;min-width:0">
                  <div style="font-size:11.5px;font-weight:600;color:var(--tx1)">${escapeHtml(pg.nome)}</div>
                  <div style="font-size:10px;color:var(--tx3)">${pg.lider?escapeHtml(pg.lider):""}${pg.dia?" · "+escapeHtml(pg.dia):""}</div>
                </div>
                <div style="font-size:12px;font-weight:700;color:var(--gr)">${pg.membros||0}</div>
              </div>`).join("")
          }
          ${pgsAtivos.length>5?`<div style="font-size:10px;color:var(--tx3);padding:6px 0">+${pgsAtivos.length-5} grupos</div>`:""}
        </div>
        <div class="card">
          <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
            Ministérios
            <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="irParaSecaoCong(4)">Gerenciar</button>
          </div>
          ${minsAtivos.length===0
            ?`<div style="color:var(--tx3);font-size:11px;padding:8px 0">Nenhum ministério ativo</div>`
            :minsAtivos.slice(0,5).map(mn=>`
              <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--bd1)">
                <div style="flex:1;min-width:0">
                  <div style="font-size:11.5px;font-weight:600;color:var(--tx1)">${escapeHtml(mn.nome)}</div>
                  <div style="font-size:10px;color:var(--tx3)">${mn.lider?escapeHtml(mn.lider):""}</div>
                </div>
                <div style="font-size:12px;font-weight:700;color:var(--sky)">${mn.membros||0}</div>
              </div>`).join("")
          }
          ${minsAtivos.length>5?`<div style="font-size:10px;color:var(--tx3);padding:6px 0">+${minsAtivos.length-5} ministérios</div>`:""}
        </div>
      </div>
      <div class="g2" style="margin-bottom:16px">
        <div class="card">
          <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
            Financeiro
            <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="irParaSecaoCong(6)">Ver lançamentos</button>
          </div>
          <div class="kpis c2" style="margin:0">
            <div class="kpi" style="padding:10px"><div class="kn">Receita Média/Mês</div><div class="kv">R$ ${f.receita_media_mensal.toLocaleString("pt-BR")}</div></div>
            <div class="kpi" style="padding:10px"><div class="kn">Saldo Atual</div><div class="kv" style="color:${f.saldo_atual>=0?"var(--gr)":"var(--rose)"}">R$ ${f.saldo_atual.toLocaleString("pt-BR")}</div></div>
          </div>
        </div>
        <div class="card">
          <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
            Departamentos
            <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="irParaSecaoCong(10)">Gerenciar</button>
          </div>
          ${depsAtivos.length===0
            ?`<div style="color:var(--tx3);font-size:11px;padding:8px 0">Nenhum departamento ativo</div>`
            :depsAtivos.slice(0,5).map(d=>`
              <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--bd1)">
                <div style="flex:1;min-width:0">
                  <div style="font-size:11.5px;font-weight:600;color:var(--tx1)">${escapeHtml(d.nome)}</div>
                  <div style="font-size:10px;color:var(--tx3)">${d.lider?escapeHtml(d.lider):""}</div>
                </div>
              </div>`).join("")
          }
        </div>
      </div>
    </div>
  `;

  _agendaLoad(cong.id).then(items=>{
    const agEl=document.getElementById("cong-dash-agenda-lider");
    if(!agEl) return;
    const hoje=new Date().toISOString().slice(0,10);
    const proximos=items.filter(i=>i.data>=hoje).slice(0,5);
    if(proximos.length===0){
      agEl.innerHTML=`<div style="color:var(--tx3);font-size:11px;padding:8px 0">Nenhum evento próximo</div>`;
      return;
    }
    agEl.innerHTML=proximos.map(item=>`
      <div style="display:flex;align-items:flex-start;gap:10px;padding:7px 0;border-bottom:1px solid var(--bd1)">
        <div style="width:44px;text-align:center;flex-shrink:0">
          <div style="font-size:12px;font-weight:700;color:var(--gr)">${fmtData(item.data).split(" ").slice(0,2).join(" ")}</div>
          ${item.hora?`<div style="font-size:10.5px;color:var(--tx3)">${item.hora.slice(0,5)}</div>`:""}
        </div>
        <div style="flex:1;min-width:0">
          <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${escapeHtml(item.titulo)}</div>
          <div style="font-size:11px;color:var(--tx3)">${escapeHtml(item.tipo||"")}</div>
        </div>
      </div>`).join("");
  }).catch(()=>{
    const agEl=document.getElementById("cong-dash-agenda-lider");
    if(agEl) agEl.innerHTML=`<div style="color:var(--tx3);font-size:11px;padding:8px 0">—</div>`;
  });
}

// ── Abrir congregação individual ──────────────────────
async function abrirCongView(id){
  _activeCongId=id;
  _activeTab=0;
  buildCongMenu();

  let cong=CONG.getCong(id);

  // Cache miss: tenta resync (caso seja chamado independente do fluxo de login)
  if(!cong){
    try{ await CONG.syncFromSupabase(); }catch(e){}
    cong=CONG.getCong(id);
    buildCongMenu();
  }

  // Último recurso: busca direta por UUID, converte para formato JS e salva no cache
  if(!cong){
    try{
      const r=await fetch(`${apiBaseUrl()}/rest/v1/congregacoes?id=eq.${encodeURIComponent(_ns(id))}&deleted_at=is.null&select=*`,{headers:apiHeaders()});
      if(r.ok){
        const rows=await r.json();
        if(Array.isArray(rows)&&rows.length>0){
          const converted=CONG.rowToCong(rows[0],[]);
          CONG.saveCong(converted);
          cong=CONG.getCong(id);
        }
      }
    }catch(e){}
  }

  // Navega para a view (necessário quando chamado a partir da sidebar)
  if(typeof go==="function") await go("cong-ver");

  if(!cong){
    const el=document.getElementById("v-cong-ver");
    if(el) el.innerHTML=`<div class="ct" style="text-align:center;padding:60px;color:var(--tx3)">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px;color:var(--tx1)">Não foi possível carregar a congregação</div>
      <div style="font-size:11px;margin-bottom:16px">Verifique sua conexão ou contate o administrador.</div>
      <button class="tbt pri" onclick="abrirCongView('${id}')">Tentar novamente</button>
    </div>`;
    return;
  }

  if(typeof CRUMB!=="undefined") CRUMB["cong-ver"]=["cong","Congregações",cong.identificacao.nome];
  renderCongView(cong);
}
window.abrirCongView=abrirCongView;

function renderCongView(cong){
  const el=document.getElementById("v-cong-ver");
  if(!el) return;
  const id=cong.id;
  const le=cong.lideranca_estruturada||{};
  const podeEd=_podeEditar(id);
  const rec=cong.recursos||{};
  const _svgPerson=`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gr)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
  const _roleCard=(label,nome,spanId)=>`
    <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(58,170,92,.07);border:1px solid rgba(58,170,92,.15);border-radius:8px;flex:1;min-width:140px">
      <div style="width:30px;height:30px;border-radius:50%;background:rgba(58,170,92,.14);display:flex;align-items:center;justify-content:center;flex-shrink:0">${_svgPerson}</div>
      <div style="min-width:0;flex:1">
        <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--tx3);margin-bottom:2px">${label}</div>
        <div id="${spanId||''}" style="font-size:12px;font-weight:600;color:${nome?"var(--tx1)":"var(--tx3)"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${nome?escapeHtml(nome):"—"}</div>
      </div>
    </div>`;

  const _tabVis=(t)=>t.always||(t.adm&&podeEd)||(!t.always&&!t.adm&&rec[t.key]!==false);
  const tabsHtml=_CONG_TABS.map(t=>{
    if(!_tabVis(t)) return `<button class="min-tab" data-ctab="${t.id}" id="cong-tab-btn-${t.id}" onclick="switchCongTabNamed('${t.id}')" style="display:none">${t.icon}${t.label}</button>`;
    return `<button class="min-tab${_congTabAtual===t.id?" active":""}" data-ctab="${t.id}" id="cong-tab-btn-${t.id}" onclick="switchCongTabNamed('${t.id}')">${t.icon}${t.label}</button>`;
  }).join("");

  const cr=document.getElementById("crumb");
  if(cr) cr.innerHTML=`<span class="c-mod">Departamentos</span><span class="c-sep">/</span><span class="c-pg">Congregações</span><span class="c-sub">/ ${escapeHtml(cong.identificacao.nome)}</span>`;

  el.innerHTML=`<div class="ct" style="padding-top:20px">
    <div style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
      ${!_isLiderCong()?`<button class="tbt" onclick="go('cong-dash')">← Todas as Congregações</button>`:`<div></div>`}
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${podeEd&&!_isLiderCong()?`<button class="tbt" onclick="abrirModalNovaCong()">+ Nova Congregação</button>`:""}
        ${podeEd?`<button class="tbt pri" onclick="abrirModalEditarCong('${id}')">Editar</button>`:""}
        ${podeEd&&!_isLiderCong()?`<button class="tbt" style="color:var(--rose)" onclick="excluirCong('${id}')">Excluir</button>`:""}
      </div>
    </div>
    <div class="card" id="cong-ver-header" style="margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:200px">
          <div style="width:44px;height:44px;border-radius:10px;background:rgba(58,170,92,.12);border:1px solid rgba(58,170,92,.2);display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">${cong.identificacao.icon||"⛪"}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:16px;font-weight:700;color:var(--tx1);letter-spacing:-.01em">${escapeHtml(cong.identificacao.nome)}</span>
              ${cong.identificacao.status==="ativa"?'<span class="pill pv">Ativa</span>':'<span class="pill pa">Inativa</span>'}
            </div>
            ${cong.identificacao.localizacao?`<div style="font-size:11.5px;color:var(--tx3);margin-top:2px">${escapeHtml(cong.identificacao.localizacao)}</div>`:""}
          </div>
        </div>
        <div>
          <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:6px">Mesa Administrativa</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${_roleCard("Supervisor",le.supervisao||null,"cong-hdr-supervisor")}
            ${_roleCard("Coordenador",cong.lideranca.pastor_responsavel||null,"cong-hdr-pastor")}
            ${_roleCard("Tesoureiro",le.tesoureiro||null,"cong-hdr-tesoureiro")}
          </div>
        </div>
      </div>
    </div>
    <div style="display:flex;border-bottom:2px solid var(--bd1);margin-bottom:20px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;gap:2px" id="cong-tabs-bar">
      ${tabsHtml}
    </div>
    <div id="cong-tab-content"></div>
  </div>`;
  _renderCongTabContent(_congTabAtual, cong);

  // Preencher cabeçalho automaticamente com nomeados da congregação
  (async () => {
    try {
      const anoAtivo = new Date().getFullYear();
      const nomeCong = encodeURIComponent(_ns(cong.identificacao.nome));
      const url = `${apiBaseUrl()}/rest/v1/nomeados?orgao_tipo=eq.congregacao&orgao=ilike.${nomeCong}&deleted_at=is.null&ano=eq.${anoAtivo}&select=nome,funcao_lider,cargo`;
      const r = await fetch(url, { headers: apiHeaders() });
      if (!r.ok) return;
      const rows = await r.json();

      const upd = (elId, nome) => {
        const el = document.getElementById(elId);
        if (!el) return;
        el.textContent = nome || '—';
        el.style.color = nome ? 'var(--tx1)' : 'var(--tx3)';
      };

      const coordenador = rows.find(n => n.funcao_lider === 'coordenador' || /coordenador/i.test(n.cargo));
      const supervisor  = rows.find(n => n.funcao_lider === 'supervisor'  || /supervisor/i.test(n.cargo));
      const tesoureiro  = rows.find(n => n.funcao_lider === 'tesoureiro' || /tesourei/i.test(n.cargo));

      if (coordenador && !cong.lideranca.pastor_responsavel) upd('cong-hdr-pastor',     coordenador.nome);
      if (supervisor  && !le.supervisao)                     upd('cong-hdr-supervisor', supervisor.nome);
      if (tesoureiro  && !le.tesoureiro)                     upd('cong-hdr-tesoureiro', tesoureiro.nome);
    } catch {}
  })();
}

function switchCongTabNamed(tabId){
  _congTabAtual=tabId;
  _activeTab=_IDX_TO_TAB.indexOf(tabId);
  document.querySelectorAll("#cong-tabs-bar .min-tab").forEach(b=>b.classList.toggle("active",b.dataset.ctab===tabId));
  const cong=CONG.getCong(_activeCongId);
  if(cong) _renderCongTabContent(tabId,cong);
}
window.switchCongTabNamed=switchCongTabNamed;

function _renderCongTabContent(tabId, cong){
  const el=document.getElementById("cong-tab-content");
  if(!el) return;
  el.innerHTML="";
  const map={
    'visao-geral': renderTab_visaoGeral,
    'membresia':   renderTab_membresia,
    'lideranca':   renderTab_lideranca,
    'cultos':      renderTab_cultos,
    'pgs':         renderTab_pgs,
    'ministerios': renderTab_ministerios,
    'financeiro':  renderTab_financeiro,
    'desafios':    renderTab_desafios,
    'planejamento':renderTab_planejamento,
    'departamentos':renderTab_departamentos,
    'reunioes':     renderTab_reunioes,
    'adm':         renderTab_adm_cong,
  };
  const r=map[tabId];
  if(r){ const p=r(cong,el); if(p instanceof Promise) p.catch(e=>console.warn("cong-tab",tabId,e)); }
}

async function excluirCong(id){
  const cong=CONG.getCong(id);
  if(!cong) return;
  if(!confirm(`Excluir "${cong.identificacao.nome}"?\nEsta ação não pode ser desfeita.`)) return;
  try{
    const tok=(typeof sipenToken==="function"&&sipenToken())?sipenToken():SUPABASE_ANON_KEY;
    const r=await fetch(
      `${SUPABASE_URL.trim().replace(/\/$/,"")}/rest/v1/congregacoes?id=eq.${encodeURIComponent(_ns(id))}`,
      {method:"DELETE",headers:{apikey:SUPABASE_ANON_KEY,Authorization:`Bearer ${tok}`,"Prefer":"return=minimal","Content-Type":"application/json"}}
    );
    if(!r.ok){ const t=await r.text(); console.error("excluirCong:",t); if(typeof T==="function") T("Erro ao excluir",t.slice(0,80)); return; }
  }catch(e){ console.error("excluirCong:",e); if(typeof T==="function") T("Erro","Sem conexão"); return; }
  CONG.saveCongs(CONG.listCongs().filter(c=>String(c.id)!==String(id)));
  buildCongMenu();
  if(typeof T==="function") T("Congregação excluída","");
  go("cong-dash");
}
window.excluirCong=excluirCong;

function switchCongTab(i){
  const tabId=_IDX_TO_TAB[i]||'visao-geral';
  switchCongTabNamed(tabId);
}
window.switchCongTab=switchCongTab;

function renderCongTab(i, cong){
  const tabId=_IDX_TO_TAB[i]||'visao-geral';
  _renderCongTabContent(tabId,cong);
}

// ── Tab 0: Visão Geral ────────────────────────────────
function renderTab_visaoGeral(cong, el){
  const m=cong.panorama_membresia, a=cong.atividades_igreja, f=cong.financeiro;
  const pg=cong.pequenos_grupos, des=cong.desafios;
  const le=cong.lideranca_estruturada||{};

  // SVGs — mesmo tamanho/estilo dos Ministérios
  const _SV=(p)=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const IC={
    users: _SV('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    church:_SV('<path d="M6 22V12H2l10-10 10 10h-4v10"/><path d="M6 12h12"/><path d="M9 22v-4h6v4"/>'),
    home:  _SV('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),
    warn:  _SV('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>'),
    money: _SV('<line x1="12" x2="12" y1="1" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'),
  };

  // Ícone circular — padrão Ministérios
  const _ic=(key,bg,color)=>
    `<div style="width:40px;height:40px;border-radius:50%;background:${bg};display:flex;align-items:center;justify-content:center;flex-shrink:0">
      <span style="color:${color}">${IC[key]}</span>
    </div>`;

  // KPI: padding:18px 16px, número 30px, flex:1 no sub para alinhar link
  const _kpi=(key,bg,color,val,label,sub,tabId,link)=>`
    <div class="card" style="padding:18px 16px;cursor:pointer;display:flex;flex-direction:column;gap:0" onclick="switchCongTabNamed('${tabId}')">
      <div style="margin-bottom:12px">${_ic(key,bg,color)}</div>
      <div style="font-size:30px;font-weight:800;color:var(--tx1);line-height:1">${val}</div>
      <div style="font-size:13px;font-weight:600;color:var(--tx1);margin-top:5px">${label}</div>
      <div style="font-size:11.5px;color:var(--tx3);margin-top:2px;flex:1">${sub}</div>
      <div style="border-top:1px solid var(--bd1);margin-top:14px;padding-top:10px">
        <span style="font-size:12px;color:var(--gr);font-weight:500">${link} →</span>
      </div>
    </div>`;

  // Saldo compacto: evita texto longo no número grande
  const saldo=f.saldo_atual||0;
  const saldoVal=Math.abs(saldo)>=1000000
    ?`${(saldo/1000000).toFixed(1)}M`
    :Math.abs(saldo)>=1000
    ?`${(saldo/1000).toFixed(0)}k`
    :String(Math.round(saldo));
  const saldoSub=`Saldo: ${saldo.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}`;

  const desAtivos=des.lista.filter(d=>d.status!=="concluído"&&d.status!=="concluido").length;

  // Estado vazio elegante e compacto
  const _empty=(txt)=>`
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 0;gap:6px">
      <span style="font-size:18px;opacity:.25">—</span>
      <span style="font-size:11.5px;color:var(--tx3)">${txt}</span>
    </div>`;

  el.innerHTML=`
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px">
      ${_kpi('users', 'rgba(58,170,92,.12)',  'var(--gr)',   m.membros_ativos,    'Membros',        'Membros ativos',  'membresia',  'Ver membros')}
      ${_kpi('church','rgba(90,200,250,.12)', 'var(--sky)',  a.cultos_por_semana, 'Cultos',         'Por semana',      'cultos',     'Ver cultos')}
      ${_kpi('home',  'rgba(82,196,110,.12)', 'var(--gmd)',  pg.total_grupos,     'Pequenos Grupos','Grupos ativos',   'pgs',        'Ver grupos')}
      ${_kpi('warn',  'rgba(255,69,58,.12)',  'var(--rose)', desAtivos,           'Desafios',       'Em andamento',    'desafios',   'Ver desafios')}
      ${_kpi('money', 'rgba(58,170,92,.12)',  'var(--gr)',   saldoVal,            'Financeiro',     saldoSub,          'financeiro', 'Ver financeiro')}
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">
      <div class="card">
        <div class="ctit">Liderança <span class="cact" onclick="switchCongTabNamed('lideranca')">Ver toda</span></div>
        <div id="cong-vg-lideranca"></div>
      </div>
      <div class="card">
        <div class="ctit">Desafios Ativos <span class="cact" onclick="switchCongTabNamed('desafios')">Ver todos</span></div>
        <div id="cong-vg-desafios"></div>
      </div>
      <div class="card">
        <div class="ctit">Cultos Recentes <span class="cact" onclick="switchCongTabNamed('cultos')">Ver todos</span></div>
        <div id="cong-vg-cultos"></div>
      </div>
    </div>
  `;

  // Rows dos painéis inferiores
  const _row=(label,valor)=>`
    <div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--bd1)">
      <span style="font-size:10.5px;color:var(--tx3);min-width:74px;flex-shrink:0">${label}</span>
      <span style="font-size:12px;color:var(--tx1);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${valor}</span>
    </div>`;

  const ldItems=[];
  if(cong.lideranca.pastor_responsavel) ldItems.push(["Pastor",cong.lideranca.pastor_responsavel]);
  if(le.supervisao)  ldItems.push(["Supervisor",le.supervisao]);
  if(le.conselheiro) ldItems.push(["Conselheiro",le.conselheiro]);
  if(le.coordenacao) ldItems.push(["Coordenação",le.coordenacao]);
  if(le.tesoureiro)  ldItems.push(["Tesoureiro",le.tesoureiro]);
  const ldEl=document.getElementById("cong-vg-lideranca");
  if(ldEl) ldEl.innerHTML=ldItems.length
    ?ldItems.map(([l,n])=>_row(l,escapeHtml(n))).join("")
    :_empty("Nenhuma liderança cadastrada");

  const desEl=document.getElementById("cong-vg-desafios");
  if(desEl){
    const ativos=des.lista.filter(d=>d.status!=="concluído"&&d.status!=="concluido").slice(0,4);
    desEl.innerHTML=ativos.length
      ?ativos.map(d=>`
        <div style="display:flex;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid var(--bd1)">
          <div style="flex:1;min-width:0;font-size:12px;font-weight:500;color:var(--tx1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(d.titulo)}</div>
          ${prioBadge(d.prioridade)}
        </div>`).join("")
      :_empty("Nenhum desafio ativo");
  }

  const cultosEl=document.getElementById("cong-vg-cultos");
  if(cultosEl){
    const hist=(a.historico_cultos||[]).slice(0,4);
    cultosEl.innerHTML=hist.length
      ?hist.map(c=>{
          const total=(c.adultos||0)+(c.criancas||0)||(c.participantes||0);
          return `<div style="padding:7px 0;border-bottom:1px solid var(--bd1)">
            <div style="font-size:12px;font-weight:500;color:var(--tx1)">${escapeHtml(c.tipo||"Culto")}</div>
            <div style="font-size:10.5px;color:var(--tx3);margin-top:2px">${fmtData(c.data)} · ${total} presentes</div>
          </div>`;
        }).join("")
      :_empty("Nenhum culto registrado");
  }
}

// ── Tab 1: Membresia ──────────────────────────────────
function _funcaoLabel(f) {
  const map = {
    'lider_congregacao': 'Líder de Congregação',
    'lider_ministerio':  'Líder de Ministério',
    'coordenador':       'Coordenador',
    'tesoureiro':        'Tesoureiro',
    'supervisor':        'Supervisor',
    'cooperador':        'Cooperador',
    'diacono':           'Diácono',
    'presbitero':        'Presbítero',
    'membro':            'Membro',
  };
  return map[f] || f.replace(/_/g,' ').replace(/\b\w/g, ch=>ch.toUpperCase());
}
async function _membrosLoad(congId){
  if(!congId) return [];
  try{
    const r=await fetch(`${apiBaseUrl()}/rest/v1/rpc/listar_membros_congregacao`,{
      method:"POST",
      headers:apiHeaders(),
      body:JSON.stringify({p_congregacao_id:congId})
    });
    if(!r.ok){ console.warn("listar_membros_congregacao erro",r.status,await r.text()); return []; }
    return await r.json();
  }catch(e){ console.error("_membrosLoad:",e); return []; }
}

async function renderTab_membresia(cong, el){
  const m=cong.panorama_membresia;
  const total=m.membros_ativos+(m.membros_cooperadores||0)||1;
  const podeEd=_podeEditar(cong.id);

  el.innerHTML=`
    <div class="kpis c4" style="margin-top:14px">
      <div class="kpi"><div class="kn">Membros Ativos</div><div class="kv" id="kpi-mbr-ativos">${m.membros_ativos}</div></div>
      <div class="kpi"><div class="kn">Cooperadores</div><div class="kv" id="kpi-mbr-coop">${m.membros_cooperadores||0}</div></div>
      <div class="kpi"><div class="kn">Batizados/Ano</div><div class="kv" style="color:var(--gr)">${m.batizados_ano}</div></div>
      <div class="kpi"><div class="kn">Meta ${new Date().getFullYear()}</div><div class="kv">${m.meta_membros||"—"}</div></div>
    </div>
    <div class="card" style="margin-top:12px">
      <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
        Membros Vinculados
        <div style="display:flex;gap:8px">
          <span id="cong-mbr-count" style="font-size:11px;color:var(--tx3);font-weight:400"></span>
          ${podeEd?`<button class="tbt" style="font-size:10px;padding:4px 9px" onclick="abrirModalVincularMembro('${cong.id}')">+ Vincular Membro</button>`:""}
        </div>
      </div>
      <div id="cong-mbr-lista" style="min-height:40px"><div style="color:var(--tx3);font-size:11px;padding:8px 0">Carregando...</div></div>
    </div>
    <div class="g2" style="margin-top:12px">
      <div class="card">
        <div class="ctit">Composição por Faixa Etária</div>
        ${[["Crianças",m.criancas,"#3AAA5C"],["Jovens",m.jovens,"#4A9CF5"],["Adultos",m.adultos,"#E67E22"],["Idosos",m.idosos,"#9B59B6"]].map(([lbl,val,cor])=>{
          const pct=Math.round((val/total)*100);
          return `<div style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px">
              <span style="color:var(--tx2)">${lbl}</span>
              <span style="color:var(--tx1);font-weight:600">${val} <span style="font-weight:400;color:var(--tx3)">(${pct}%)</span></span>
            </div>
            <div style="height:5px;border-radius:3px;background:var(--bd1)"><div style="height:5px;border-radius:3px;background:${cor};width:${pct}%"></div></div>
          </div>`;
        }).join("")}
      </div>
      <div class="card">
        <div class="ctit">Movimentação Anual</div>
        <table style="width:100%;font-size:11.5px;border-collapse:collapse">
          <tr><td style="color:var(--tx3);padding:6px 0">Novos membros</td><td style="color:var(--gr);font-weight:700">+ ${m.novos_membros_ano}</td></tr>
          <tr style="border-top:1px solid var(--bd1)"><td style="color:var(--tx3);padding:6px 0">Batizados</td><td style="color:var(--gr);font-weight:700">+ ${m.batizados_ano}</td></tr>
          <tr style="border-top:1px solid var(--bd1)"><td style="color:var(--tx3);padding:6px 0">Desligados</td><td style="color:var(--rose);font-weight:700">− ${m.desligados_ano||0}</td></tr>
          <tr style="border-top:2px solid var(--bd1)">
            <td style="color:var(--tx2);padding:8px 0;font-weight:700">Crescimento líquido</td>
            <td style="font-weight:700;color:${(m.novos_membros_ano-(m.desligados_ano||0))>=0?"var(--gr)":"var(--rose)"}">${(m.novos_membros_ano-(m.desligados_ano||0))>=0?"+":""}${m.novos_membros_ano-(m.desligados_ano||0)}</td>
          </tr>
        </table>
        ${m.meta_membros?`<div style="margin-top:14px">
          <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px"><span style="color:var(--tx3)">Progresso para meta</span><span style="color:var(--tx1);font-weight:600">${m.membros_ativos}/${m.meta_membros}</span></div>
          <div style="height:7px;border-radius:4px;background:var(--bd1)"><div style="height:7px;border-radius:4px;background:var(--gr);width:${Math.min(100,Math.round(m.membros_ativos/m.meta_membros*100))}%"></div></div>
          <div style="font-size:10px;color:var(--tx3);margin-top:3px;text-align:right">${Math.min(100,Math.round(m.membros_ativos/m.meta_membros*100))}%</div>
        </div>`:""}
      </div>
    </div>
  `;

  const membros=await _membrosLoad(cong.id);
  const listaEl=document.getElementById("cong-mbr-lista");
  const countEl=document.getElementById("cong-mbr-count");
  if(!listaEl) return;
  if(countEl) countEl.textContent=`${membros.length} cadastrado(s)`;
  // Update KPI cards with real member counts
  const ativosEl = document.getElementById('kpi-mbr-ativos');
  const coopEl   = document.getElementById('kpi-mbr-coop');
  if (ativosEl || coopEl) {
    const ativos = membros.filter(mb => (mb.status||'ativo') === 'ativo' && mb.funcao !== 'cooperador').length;
    const coops  = membros.filter(mb => mb.funcao === 'cooperador').length;
    if (ativosEl) ativosEl.textContent = ativos;
    if (coopEl)   coopEl.textContent   = coops;
  }
  listaEl.innerHTML=membros.length===0
    ?`<div style="color:var(--tx3);font-size:11px;padding:8px 0">Nenhum membro vinculado a esta congregação ainda.</div>`
    :membros.map(mb=>{
      const nome=mb.nome||`Membro #${mb.pessoa_id?.slice(0,6)}`;
      const sub=[mb.email,mb.telefone].filter(v=>v&&v!=="null"&&v!=="undefined").join(" · ");
      return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--bd1)">
        <div style="width:32px;height:32px;border-radius:50%;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:700;color:var(--gr);flex-shrink:0">${iniciais(nome)}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:12.5px;font-weight:600;color:var(--tx1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(nome)}</div>
          ${sub?`<div style="font-size:11px;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(sub)}</div>`:""}
          ${mb.funcao?`<div style="font-size:11px;color:var(--tx3)">${escapeHtml(_funcaoLabel(mb.funcao))}</div>`:""}
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          ${statusBadge(mb.status||"ativo")}
          ${podeEd?`<button class="tbt" style="font-size:10px;padding:2px 6px;color:var(--rose)" onclick="desvincularMembroCong('${mb.id}','${cong.id}')">Remover</button>`:""}
        </div>
      </div>`;
    }).join("");
}

// ── Tab 2: Cultos e Oração ────────────────────────────
function _calcFreqMedia(hist){
  if(!hist||!hist.length) return 0;
  return Math.round(hist.reduce((s,c)=>s+(c.participantes||0),0)/hist.length);
}
function _calcFreqMediaAdultos(hist){
  if(!hist||!hist.length) return 0;
  return Math.round(hist.reduce((s,c)=>s+(c.adultos||0),0)/hist.length);
}
function _calcFreqMediaCriancas(hist){
  if(!hist||!hist.length) return 0;
  return Math.round(hist.reduce((s,c)=>s+(c.criancas||0),0)/hist.length);
}

function renderTab_cultos(cong, el){
  const a=cong.atividades_igreja;
  const hist=a.historico_cultos||[];
  const podeEd=_podeEditar(cong.id);

  const freqTotal   = _calcFreqMedia(hist);
  const freqAdultos = _calcFreqMediaAdultos(hist);
  const freqCriancas= _calcFreqMediaCriancas(hist);

  const mesAtual = new Date().toISOString().slice(0,7);
  const histMes  = hist.filter(c=>c.data && c.data.slice(0,7)===mesAtual);
  const totalMes = histMes.reduce((s,c)=>s+(c.participantes||0),0);

  const atividades=[
    ["Escola Dominical",a.escola_dominical],["Culto de Jovens",a.culto_jovens],
    ["Culto de Mulheres",a.culto_mulheres],["Culto de Homens",a.culto_homens],
    ["Culto de Crianças",a.culto_criancas]
  ];

  const linhasCultos = hist.length===0
    ? `<div style="color:var(--tx3);font-size:11px">Nenhum culto registrado</div>`
    : hist.map((cu,idx)=>{
        const total=cu.participantes||(cu.adultos||0)+(cu.criancas||0);
        return `
        <div style="padding:9px 0;border-bottom:1px solid var(--bd1)">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${fmtData(cu.data)} — ${escapeHtml(cu.tipo)}</div>
              <div style="font-size:11px;color:var(--tx3);margin-top:2px">Pregador: <b style="color:var(--tx2)">${escapeHtml(cu.pregador||"—")}</b></div>
              <div style="font-size:11px;color:var(--tx3);margin-top:2px">
                Adultos: <b style="color:var(--tx1)">${cu.adultos||0}</b>&nbsp;
                Crianças: <b style="color:var(--sky)">${cu.criancas||0}</b>&nbsp;
                Total: <b style="color:var(--gr)">${total}</b>
                ${cu.visitantes>0?`&nbsp; Visitantes: <b style="color:var(--amber)">${cu.visitantes}</b>`:""}
                ${cu.decisoes>0?`&nbsp; Decisões: <b style="color:var(--gr)">${cu.decisoes}</b>`:""}
              </div>
              ${cu.obs?`<div style="font-size:11px;color:var(--tx3);font-style:italic;margin-top:2px">${escapeHtml(cu.obs)}</div>`:""}
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0">
              <div style="text-align:right">
                <div style="font-size:13px;font-weight:700;color:var(--gr)">${total}</div>
                <div style="font-size:10.5px;color:var(--tx3)">presentes</div>
              </div>
              ${podeEd?`<div style="position:relative">
                <button class="tbt" style="font-size:14px;padding:1px 6px;line-height:1" onclick="event.stopPropagation();const m=this.nextElementSibling;m.style.display=m.style.display==='block'?'none':'block'">⋯</button>
                <div style="display:none;position:absolute;right:0;top:100%;background:var(--bg-card);border:1px solid var(--bd1);border-radius:8px;padding:4px;z-index:100;min-width:100px;box-shadow:0 4px 12px rgba(0,0,0,.12)" onclick="event.stopPropagation()">
                  <div class="tbt" style="display:block;padding:6px 10px;font-size:11.5px;cursor:pointer;border-radius:5px" onclick="this.closest('div[style*=position]').querySelector('div').style.display='none';abrirModalEditarCulto('${cong.id}',${idx})">Editar</div>
                  <div class="tbt" style="display:block;padding:6px 10px;font-size:11.5px;cursor:pointer;border-radius:5px;color:var(--rose)" onclick="this.closest('div[style*=position]').querySelector('div').style.display='none';excluirCulto('${cong.id}',${idx})">Excluir</div>
                </div>
              </div>`:""}
            </div>
          </div>
        </div>`;
      }).join("");

  el.innerHTML=`
    <div class="kpis c4" style="margin-top:14px">
      <div class="kpi"><div class="kn">Média Adultos</div><div class="kv">${freqAdultos}</div></div>
      <div class="kpi"><div class="kn">Média Crianças</div><div class="kv" style="color:var(--sky)">${freqCriancas}</div></div>
      <div class="kpi"><div class="kn">Média Total</div><div class="kv" style="color:var(--gr)">${freqTotal}</div></div>
      <div class="kpi"><div class="kn">Presentes no Mês</div><div class="kv">${totalMes}</div></div>
    </div>
    <div class="g2" style="margin-top:12px">
      <div class="card">
        <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
          Programação
          ${podeEd?`<button class="tbt" style="font-size:10px;padding:4px 9px" onclick="abrirModalNovoCulto('${cong.id}')">+ Registrar Culto</button>`:""}
        </div>
        <div style="font-size:11px;color:var(--tx3);margin-bottom:8px">${a.cultos_por_semana} culto(s)/semana</div>
        ${(a.horarios||[]).map(h=>`<div style="padding:5px 0;border-bottom:1px solid var(--bd1);font-size:11.5px;color:var(--tx1)">🕐 ${h}</div>`).join("")||`<div style="color:var(--tx3);font-size:11px">Sem horários cadastrados</div>`}
        <div style="margin-top:14px">
          <div class="ctit" style="margin-bottom:6px">Atividades</div>
          ${atividades.map(([nome,ativo])=>`<div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:11.5px"><span style="color:${ativo?"var(--gr)":"var(--tx3)"}">${ativo?"✓":"○"}</span><span style="color:${ativo?"var(--tx1)":"var(--tx3)"}">${nome}</span></div>`).join("")}
        </div>
      </div>
      <div class="card">
        <div class="ctit">Histórico de Cultos <span style="font-weight:400;color:var(--tx3);font-size:11px">${hist.length} registro${hist.length!==1?"s":""}</span></div>
        ${linhasCultos}
      </div>
    </div>
  `;
}

// ── Tab 3: Pequenos Grupos ────────────────────────────
function renderTab_pgs(cong, el){
  const pg=cong.pequenos_grupos;
  const totalPart=(pg.grupos||[]).reduce((s,g)=>s+(g.membros||0),0);
  el.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;margin-bottom:12px">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--tx1)">${pg.total_grupos} Pequenos Grupos</div>
        <div style="font-size:11px;color:var(--tx3)">${totalPart} participantes no total</div>
      </div>
      ${_podeEditar(cong.id)?`<button class="tbt pri" onclick="abrirModalNovoPG('${cong.id}')">+ Novo Grupo</button>`:""}
    </div>
    <div class="card">
      ${(pg.grupos||[]).length===0?`<div style="color:var(--tx3);font-size:11px">Nenhum grupo cadastrado</div>`:
        (pg.grupos||[]).map(g=>`
          <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--bd1)">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:700;color:var(--gr);flex-shrink:0">${iniciais(g.lider)}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${g.nome}</div>
              <div style="font-size:11px;color:var(--tx3)">Líder: ${g.lider} &nbsp;|&nbsp; ${g.dia} ${g.horario}</div>
              <div style="font-size:11px;color:var(--tx3)">📍 ${g.local}</div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-size:13px;font-weight:700;color:var(--gr)">${g.membros}</div>
              <div style="font-size:10.5px;color:var(--tx3);margin-bottom:4px">membros</div>
              ${statusBadge(g.status)}
            </div>
          </div>`).join("")}
    </div>
  `;
}

// ── Tab 4: Ministérios ────────────────────────────────
function renderTab_ministerios(cong, el){
  const lista=cong.ministerios.lista||[];
  el.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;margin-bottom:12px">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--tx1)">${lista.length} Ministérios</div>
        <div style="font-size:11px;color:var(--tx3)">${lista.filter(m=>m.status==="ativo").length} ativos</div>
      </div>
      ${_podeEditar(cong.id)?`<button class="tbt pri" onclick="abrirModalNovoMinisterio('${cong.id}')">+ Novo Ministério</button>`:""}
    </div>
    <div class="card">
      ${lista.length===0?`<div style="color:var(--tx3);font-size:11px">Nenhum ministério cadastrado</div>`:
        lista.map(m=>`
          <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--bd1)">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:700;color:var(--acc);flex-shrink:0">${iniciais(m.lider)}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${escapeHtml(m.nome)}</div>
              <div style="font-size:11px;color:var(--tx3)">Líder: ${escapeHtml(m.lider)}</div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-size:13px;font-weight:700;color:var(--acc)">${m.membros}</div>
              <div style="font-size:10.5px;color:var(--tx3);margin-bottom:4px">membros</div>
              ${statusBadge(m.status)}
            </div>
          </div>`).join("")}
    </div>
  `;
}

// ── Tab 5: Liderança ──────────────────────────────────
function _leRow(label, valor){
  if(!valor) return "";
  return `<div style="display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--bd1)">
    <div style="font-size:11.5px;color:var(--tx3);width:110px;flex-shrink:0">${label}</div>
    <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${escapeHtml(valor)}</div>
  </div>`;
}
function _leList(label, arr){
  if(!arr||arr.length===0) return "";
  return `<div style="padding:8px 0;border-bottom:1px solid var(--bd1)">
    <div style="font-size:11.5px;color:var(--tx3);margin-bottom:5px">${label}</div>
    ${arr.map(n=>`<div style="font-size:12px;color:var(--tx1);padding:2px 0">• ${escapeHtml(n)}</div>`).join("")}
  </div>`;
}
function _leMinisterio(min){
  const membros=(min.membros||[]).map(m=>`<span style="font-size:11px;color:var(--tx2)">${escapeHtml(m.cargo)}: <b style="color:var(--tx1)">${escapeHtml(m.nome)}</b></span>`).join(" &nbsp;|&nbsp; ");
  return `<div style="padding:8px 0;border-bottom:1px solid var(--bd1)">
    <div style="font-size:12.5px;font-weight:600;color:var(--tx1);margin-bottom:4px">${escapeHtml(min.nome)}</div>
    <div>${membros||"<span style='font-size:11px;color:var(--tx3)'>Sem membros cadastrados</span>"}</div>
  </div>`;
}
function renderTab_lideranca(cong, el){
  const le=cong.lideranca_estruturada||{};
  const temEstrutura=le.supervisao||le.conselheiro||le.coordenacao||le.tesoureiro
    ||(le.equipe||[]).length||(le.mesa_administrativa||[]).length
    ||(le.professores_ebd||[]).length||(le.ministerios_auxiliares||[]).length;

  el.innerHTML=`
    <div style="margin-top:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <div style="font-size:12px;font-weight:700;color:var(--tx2)">Liderança da Congregação</div>
        ${typeof nomNovoRegistro==='function'
          ? `<button class="tbt pri" onclick="nomNovoRegistro({categoria:'congregacao',orgaoId:'${cong.id}'})">+ Novo Nomeado</button>`
          : ''}
      </div>
      <div class="card">
        <div class="ctit">Estrutura de Liderança</div>
        ${temEstrutura ? [
          _leRow("Supervisão",  le.supervisao),
          _leRow("Conselheiro", le.conselheiro),
          _leRow("Coordenação", le.coordenacao),
          _leRow("Tesoureiro",  le.tesoureiro),
          _leList("Equipe", le.equipe),
          _leList("Mesa Administrativa", le.mesa_administrativa),
          _leList("Professores EBD", le.professores_ebd),
          (le.ministerios_auxiliares||[]).length?`
            <div style="padding:8px 0">
              <div style="font-size:11px;color:var(--tx3);margin-bottom:6px">Ministérios Auxiliares</div>
              ${(le.ministerios_auxiliares||[]).map(_leMinisterio).join("")}
            </div>`:"",
        ].join("") : `<div style="color:var(--tx3);font-size:11px">Estrutura de liderança não cadastrada</div>`}
      </div>
    </div>
  `;
}

// ── Tab 6: Financeiro ─────────────────────────────────

// ── Tab 7: Desafios ───────────────────────────────────
function renderTab_desafios(cong, el){
  const lista=cong.desafios.lista||[];
  el.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;margin-bottom:12px">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--tx1)">${lista.length} Desafio(s) Mapeado(s)</div>
        <div style="font-size:11px;color:var(--tx3)">${lista.filter(d=>d.prioridade==="Alta").length} de alta prioridade</div>
      </div>
      ${_podeEditar(cong.id)?`<button class="tbt pri" onclick="abrirModalNovoDesafio('${cong.id}')">+ Novo Desafio</button>`:""}
    </div>
    <div class="card">
      ${lista.length===0?`<div style="color:var(--tx3);font-size:11px">Nenhum desafio mapeado</div>`:
        lista.map(d=>`
          <div style="padding:10px 0;border-bottom:1px solid var(--bd1)">
            <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:4px">
              <div style="flex:1"><div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${escapeHtml(d.titulo)}</div></div>
              <div style="display:flex;gap:5px;flex-shrink:0">${prioBadge(d.prioridade)}${statusBadge(d.status)}</div>
            </div>
            <div style="font-size:11px;color:var(--tx3)">${escapeHtml(d.descricao)}</div>
          </div>`).join("")}
    </div>
  `;
}

// ── Tab 8: Planejamento ───────────────────────────────
function renderTab_planejamento(cong, el){
  const p=cong.planejamento;
  const eventos=(p.eventos||[]).slice().sort((a,b)=>a.data.localeCompare(b.data));
  const acoes=p.acoes||[];
  el.innerHTML=`
    ${p.metas_ano?`<div class="card" style="margin-top:14px;margin-bottom:12px">
      <div class="ctit">Meta do Ano</div>
      <div style="font-size:12px;color:var(--tx1);font-style:italic">"${p.metas_ano}"</div>
    </div>`:"<div style='margin-top:14px'></div>"}
    <div class="g2">
      <div class="card">
        <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
          Eventos Planejados
          ${_podeEditar(cong.id)?`<button class="tbt" style="font-size:10px;padding:4px 9px" onclick="abrirModalNovoEvento('${cong.id}')">+ Evento</button>`:""}
        </div>
        ${eventos.length===0?`<div style="color:var(--tx3);font-size:11px">Nenhum evento planejado</div>`:
          eventos.map(e=>`
            <div style="padding:8px 0;border-bottom:1px solid var(--bd1)">
              <div style="display:flex;align-items:flex-start;gap:10px">
                <div style="width:46px;text-align:center;flex-shrink:0">
                  <div style="font-size:11.5px;font-weight:700;color:var(--gr)">${fmtData(e.data).split(" ").slice(0,2).join(" ")}</div>
                  <div style="font-size:10.5px;color:var(--tx3)">${fmtData(e.data).split(" ")[2]||""}</div>
                </div>
                <div>
                  <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${e.titulo}</div>
                  <div style="font-size:11px;color:var(--tx3)">${e.tipo}${e.descricao?" — "+e.descricao:""}</div>
                </div>
              </div>
            </div>`).join("")}
      </div>
      <div class="card">
        <div class="ctit">Ações Previstas</div>
        ${acoes.length===0?`<div style="color:var(--tx3);font-size:11px">Nenhuma ação registrada</div>`:
          acoes.map(a=>`<div style="display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px solid var(--bd1);font-size:12px;color:var(--tx1)"><span style="color:var(--gr);flex-shrink:0">→</span>${a}</div>`).join("")}
      </div>
    </div>
  `;
}

// ── Modais ────────────────────────────────────────────
function abrirModalNovaCong(){
  const m=document.getElementById("modal-nova-cong");
  if(!m) return;
  m.querySelector(".md-t").textContent="Nova Congregação";
  const btn=m.querySelector(".btn-p");
  if(btn){ btn.textContent="Cadastrar Congregação"; btn.onclick=salvarNovaCong; }
  ["nc-nome","nc-local","nc-lider","nc-inicio","nc-endereco","nc-obs"].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=""; });
  const st=document.getElementById("nc-status"); if(st) st.value="ativa";
  m.style.display="flex";
}
window.abrirModalNovaCong=abrirModalNovaCong;

function fecharModalNovaCong(){ const m=document.getElementById("modal-nova-cong"); if(m) m.style.display="none"; }
window.fecharModalNovaCong=fecharModalNovaCong;

function salvarNovaCong(){
  const nome=document.getElementById("nc-nome")?.value?.trim();
  if(!nome){ alert("Informe o nome da congregação"); return; }
  const id=crypto.randomUUID();
  const cong=CONG.emptyCong(id);
  cong.identificacao.nome=nome;
  cong.identificacao.localizacao=document.getElementById("nc-local")?.value||"";
  cong.identificacao.status=document.getElementById("nc-status")?.value||"ativa";
  cong.lideranca.pastor_responsavel=document.getElementById("nc-lider")?.value||"";
  cong.identificacao.data_inicio=document.getElementById("nc-inicio")?.value||"";
  cong.identificacao.endereco=document.getElementById("nc-endereco")?.value||"";
  cong.identificacao.obs=document.getElementById("nc-obs")?.value||"";
  CONG.saveCong(cong);
  _sbSaveCong(cong);
  fecharModalNovaCong();
  buildCongMenu();
  abrirCongView(id);
}
window.salvarNovaCong=salvarNovaCong;

function abrirModalEditarCong(id){
  const cong=CONG.getCong(id);
  if(!cong) return;
  const m=document.getElementById("modal-nova-cong");
  if(!m) return;
  m.querySelector(".md-t").textContent="Editar Congregação";
  document.getElementById("nc-nome").value=cong.identificacao.nome;
  document.getElementById("nc-local").value=cong.identificacao.localizacao;
  document.getElementById("nc-status").value=cong.identificacao.status;
  document.getElementById("nc-lider").value=cong.lideranca.pastor_responsavel;
  document.getElementById("nc-inicio").value=cong.identificacao.data_inicio;
  document.getElementById("nc-endereco").value=cong.identificacao.endereco;
  document.getElementById("nc-obs").value=cong.identificacao.obs||"";
  const btn=m.querySelector(".btn-p");
  if(btn){ btn.textContent="Salvar Alterações"; btn.onclick=()=>salvarEdicaoCong(id); }
  m.style.display="flex";
}
window.abrirModalEditarCong=abrirModalEditarCong;

function salvarEdicaoCong(id){
  const cong=CONG.getCong(id);
  if(!cong) return;
  cong.identificacao.nome=document.getElementById("nc-nome")?.value?.trim()||cong.identificacao.nome;
  cong.identificacao.localizacao=document.getElementById("nc-local")?.value||"";
  cong.identificacao.status=document.getElementById("nc-status")?.value||"ativa";
  cong.lideranca.pastor_responsavel=document.getElementById("nc-lider")?.value||"";
  cong.identificacao.data_inicio=document.getElementById("nc-inicio")?.value||"";
  cong.identificacao.endereco=document.getElementById("nc-endereco")?.value||"";
  cong.identificacao.obs=document.getElementById("nc-obs")?.value||"";
  CONG.saveCong(cong);
  _sbSaveCong(cong);
  fecharModalNovaCong();
  buildCongMenu();
  abrirCongView(id);
}
window.salvarEdicaoCong=salvarEdicaoCong;

// _cultoEditIdx >= 0 → modo edição; -1 → novo
let _cultoEditIdx = -1;
let _cultoEditSbId = null;

function _cultoCalcTotal(){
  const a=parseInt(document.getElementById("culto-adultos")?.value)||0;
  const c=parseInt(document.getElementById("culto-criancas")?.value)||0;
  const el=document.getElementById("culto-total-display");
  if(el) el.textContent=a+c;
}
window._cultoCalcTotal=_cultoCalcTotal;

function _abrirModalCulto(congId, culto){
  const sel=document.getElementById("culto-cong-select");
  if(sel){
    const lista=_isLiderCong()
      ? CONG.listCongs().filter(c=>String(c.id)===String(USUARIO_ATUAL?.congregacao_id))
      : CONG.listCongs();
    sel.innerHTML=lista.map(c=>`<option value="${c.id}"${c.id===congId?" selected":""}>${escapeHtml(c.identificacao.nome)}</option>`).join("");
  }
  const g=v=>document.getElementById(v);
  if(culto){
    if(g("culto-data"))    g("culto-data").value=culto.data||"";
    if(g("culto-tipo"))    g("culto-tipo").value=culto.tipo||"Domingo — manhã";
    const adultos = culto.adultos != null ? culto.adultos : Math.max(0,(culto.participantes||0)-(culto.criancas||0));
    if(g("culto-adultos")) g("culto-adultos").value=adultos;
    if(g("culto-visitantes"))g("culto-visitantes").value=culto.visitantes||0;
    if(g("culto-criancas")) g("culto-criancas").value=culto.criancas||0;
    if(g("culto-decisoes")) g("culto-decisoes").value=culto.decisoes||0;
    if(g("culto-pregador")) g("culto-pregador").value=culto.pregador||"";
    if(g("culto-obs"))      g("culto-obs").value=culto.obs||"";
  } else {
    if(g("culto-data")) g("culto-data").value=new Date().toISOString().slice(0,10);
    ["culto-pregador","culto-obs"].forEach(id=>{if(g(id)) g(id).value="";});
    ["culto-adultos","culto-visitantes","culto-criancas","culto-decisoes"].forEach(id=>{if(g(id)) g(id).value="0";});
  }
  _cultoCalcTotal();
  const titulo=document.getElementById("culto-modal-titulo");
  if(titulo) titulo.textContent=culto?"Editar Culto":"Registrar Culto";
  const m=document.getElementById("modal-novo-culto"); if(m) m.style.display="flex";
}

function abrirModalNovoCulto(congId){
  _cultoEditIdx=-1; _cultoEditSbId=null;
  _abrirModalCulto(congId, null);
}
window.abrirModalNovoCulto=abrirModalNovoCulto;

function abrirModalEditarCulto(congId, idx){
  const cong=CONG.getCong(congId); if(!cong) return;
  const culto=(cong.atividades_igreja.historico_cultos||[])[idx];
  if(!culto) return;
  _cultoEditIdx=idx; _cultoEditSbId=culto._sbId||null;
  _abrirModalCulto(congId, culto);
}
window.abrirModalEditarCulto=abrirModalEditarCulto;

function fecharModalNovoCulto(){
  const m=document.getElementById("modal-novo-culto"); if(m) m.style.display="none";
  _cultoEditIdx=-1; _cultoEditSbId=null;
}
window.fecharModalNovoCulto=fecharModalNovoCulto;

function salvarNovoCulto(){
  const congId=document.getElementById("culto-cong-select")?.value;
  const data=document.getElementById("culto-data")?.value;
  if(!congId||!data){ if(typeof T==="function") T("Campos obrigatórios","Informe data e congregação"); return; }
  const cong=CONG.getCong(congId); if(!cong) return;
  const adultos  = parseInt(document.getElementById("culto-adultos")?.value)||0;
  const criancas = parseInt(document.getElementById("culto-criancas")?.value)||0;
  const culto={
    data,
    tipo:          document.getElementById("culto-tipo")?.value||"",
    adultos,
    criancas,
    participantes: adultos + criancas,
    visitantes:    parseInt(document.getElementById("culto-visitantes")?.value)||0,
    decisoes:      parseInt(document.getElementById("culto-decisoes")?.value)||0,
    pregador:      document.getElementById("culto-pregador")?.value||"",
    obs:           document.getElementById("culto-obs")?.value||""
  };

  if(!cong.atividades_igreja.historico_cultos) cong.atividades_igreja.historico_cultos=[];
  const hist=cong.atividades_igreja.historico_cultos;

  if(_cultoEditIdx>=0 && _cultoEditIdx<hist.length){
    // modo edição — preserva _sbId
    culto._sbId=hist[_cultoEditIdx]._sbId||_cultoEditSbId||null;
    hist[_cultoEditIdx]=culto;
    if(culto._sbId){
      CONG.updateCultoSupabase(culto._sbId, culto)
        .catch(e=>console.warn("updateCultoSupabase:", e.message));
    }
  } else {
    // novo culto
    hist.unshift(culto);
    CONG.addCultoSupabase(congId, culto)
      .then(sbId => {
        if(!sbId) return;
        // Guarda o UUID gerado pelo Supabase no culto em localStorage
        const updCong = CONG.getCong(congId);
        if(updCong && updCong.atividades_igreja.historico_cultos.length > 0){
          updCong.atividades_igreja.historico_cultos[0]._sbId = sbId;
          CONG.saveCong(updCong);
        }
      })
      .catch(e => {
        console.error("addCultoSupabase:", e.message);
        if(typeof T==="function") T("Erro ao salvar culto no servidor", e.message||"Verifique as permissões RLS");
      });
  }

  // Atualiza frequência média calculada
  cong.atividades_igreja.frequencia_media=_calcFreqMedia(hist);
  CONG.saveCong(cong);

  fecharModalNovoCulto();
  if(typeof T==="function") T(_cultoEditIdx>=0?"Culto atualizado":"Culto registrado","");
  if(_activeCongId===congId){
    irParaSecaoCong(2);
  } else if(document.getElementById("v-cong-dash")?.classList.contains("on")){
    renderDashboardGeral();
  }
}
window.salvarNovoCulto=salvarNovoCulto;

function excluirCulto(congId, idx){
  if(!confirm("Remover este culto do histórico?")) return;
  const cong=CONG.getCong(congId); if(!cong) return;
  const hist=cong.atividades_igreja.historico_cultos||[];
  const sbId=hist[idx]?._sbId||null;
  hist.splice(idx,1);
  cong.atividades_igreja.frequencia_media=_calcFreqMedia(hist);
  CONG.saveCong(cong);
  if(sbId) CONG.deleteCultoSupabase(sbId).catch(e=>console.warn("deleteCultoSupabase:", e.message));
  if(typeof T==="function") T("Culto removido","");
  _activeCongId=congId; irParaSecaoCong(2);
}
window.excluirCulto=excluirCulto;

function abrirModalNovoEvento(congId){
  const sel=document.getElementById("evento-cong-select");
  if(sel){
    const lista=_isLiderCong()
      ? CONG.listCongs().filter(c=>String(c.id)===String(USUARIO_ATUAL?.congregacao_id))
      : CONG.listCongs();
    sel.innerHTML=lista.map(c=>`<option value="${c.id}"${c.id===congId?" selected":""}>${escapeHtml(c.identificacao.nome)}</option>`).join("");
  }
  ["evento-titulo","evento-data","evento-desc"].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=""; });
  const m=document.getElementById("modal-novo-evento"); if(m) m.style.display="flex";
}
window.abrirModalNovoEvento=abrirModalNovoEvento;

function fecharModalNovoEvento(){ const m=document.getElementById("modal-novo-evento"); if(m) m.style.display="none"; }
window.fecharModalNovoEvento=fecharModalNovoEvento;

function salvarNovoEvento(){
  const congId=document.getElementById("evento-cong-select")?.value;
  const titulo=document.getElementById("evento-titulo")?.value?.trim();
  const data=document.getElementById("evento-data")?.value;
  if(!congId||!titulo||!data){ alert("Preencha os campos obrigatórios"); return; }
  const cong=CONG.getCong(congId);
  if(!cong) return;
  cong.planejamento.eventos.push({titulo,data,tipo:document.getElementById("evento-tipo")?.value||"",descricao:document.getElementById("evento-desc")?.value||""});
  CONG.saveCong(cong);
  _sbSaveCong(cong);
  fecharModalNovoEvento();
  if(_activeCongId===congId) irParaSecaoCong(8);
}
window.salvarNovoEvento=salvarNovoEvento;

function abrirModalNovaDemandaCong(){
  const sel=document.getElementById("dem-cong-select");
  if(sel){
    const lista=_isLiderCong()
      ? CONG.listCongs().filter(c=>String(c.id)===String(USUARIO_ATUAL?.congregacao_id))
      : CONG.listCongs();
    sel.innerHTML=lista.map(c=>`<option value="${c.id}">${escapeHtml(c.identificacao.nome)}</option>`).join("");
  }
  const m=document.getElementById("modal-nova-demanda-cong"); if(m) m.style.display="flex";
}
window.abrirModalNovaDemandaCong=abrirModalNovaDemandaCong;

function fecharModalNovaDemandaCong(){ const m=document.getElementById("modal-nova-demanda-cong"); if(m) m.style.display="none"; }
window.fecharModalNovaDemandaCong=fecharModalNovaDemandaCong;

function salvarNovaDemandaCong(){
  const titulo  = document.getElementById("dem-titulo")?.value?.trim();
  const congId  = document.getElementById("dem-cong-select")?.value;
  const congNome= document.getElementById("dem-cong-select")?.selectedOptions?.[0]?.text || "";
  const prio    = document.getElementById("dem-prioridade")?.value || "Média";
  const resp    = document.getElementById("dem-resp")?.value?.trim();
  const venc    = document.getElementById("dem-venc")?.value || null;
  const obs     = document.getElementById("dem-obs")?.value?.trim();

  if (!titulo) {
    if (typeof T === "function") T("Campo obrigatório", "Informe o título da demanda");
    return;
  }

  const _payload = {
    titulo,
    area:          "Congregações",
    subcategoria:  "Demanda de Congregação",
    descricao:     obs || "",
    prioridade:    prio,
    status:        "ABERTA",
    solicitante:   congNome || (congId ? `Congregação #${congId}` : ""),
    responsavel:   resp || "Secretaria / Administração",
    data_abertura: new Date().toISOString().split("T")[0],
    data_conclusao: venc,
  };
  apiWrite("create", "DEMANDAS", _payload).then(() => {
    if (typeof T === "function") T("✅ Demanda criada!", `Roteada para: ${resp || "Secretaria / Administração"}`);
    fecharModalNovaDemandaCong();
    if (typeof window.demRecarregarDash === "function") window.demRecarregarDash();
  }).catch(e => {
    if (typeof T === "function") T("Erro ao criar demanda", e.message || "Tente novamente");
    console.error("salvarNovaDemandaCong:", e);
  });
}
window.salvarNovaDemandaCong=salvarNovaDemandaCong;

// ── Pequenos Grupos ────────────────────────────────────────────
function abrirModalNovoPG(congId){
  _pgCongId=congId||_activeCongId;
  ["pg-nome","pg-lider","pg-dia","pg-horario","pg-local"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
  const m=document.getElementById("pg-membros");if(m)m.value="0";
  const s=document.getElementById("pg-status");if(s)s.value="ativo";
  const modal=document.getElementById("modal-novo-pg");if(modal)modal.style.display="flex";
}
window.abrirModalNovoPG=abrirModalNovoPG;
function fecharModalNovoPG(){ const m=document.getElementById("modal-novo-pg");if(m)m.style.display="none"; }
window.fecharModalNovoPG=fecharModalNovoPG;
function salvarNovoPG(){
  const nome=document.getElementById("pg-nome")?.value?.trim();
  const lider=document.getElementById("pg-lider")?.value?.trim();
  if(!nome||!lider){ if(typeof T==="function") T("Campos obrigatórios","Informe nome e líder do grupo"); return; }
  const cong=CONG.getCong(_pgCongId);
  if(!cong) return;
  cong.pequenos_grupos.grupos.push({
    nome, lider,
    dia:    document.getElementById("pg-dia")?.value||"",
    horario:document.getElementById("pg-horario")?.value||"",
    local:  document.getElementById("pg-local")?.value||"",
    membros:parseInt(document.getElementById("pg-membros")?.value)||0,
    status: document.getElementById("pg-status")?.value||"ativo"
  });
  cong.pequenos_grupos.total_grupos=cong.pequenos_grupos.grupos.length;
  CONG.saveCong(cong); _sbSaveCong(cong);
  fecharModalNovoPG();
  if(typeof T==="function") T("Grupo criado",nome);
  _activeCongId=_pgCongId; irParaSecaoCong(3);
}
window.salvarNovoPG=salvarNovoPG;

// ── Ministérios ───────────────────────────────────────────────
function abrirModalNovoMinisterio(congId){
  _minCongId=congId||_activeCongId;
  ["min-cong-nome","min-cong-lider"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
  const m=document.getElementById("min-cong-membros");if(m)m.value="0";
  const s=document.getElementById("min-cong-status");if(s)s.value="ativo";
  const modal=document.getElementById("modal-novo-ministerio-cong");if(modal)modal.style.display="flex";
}
window.abrirModalNovoMinisterio=abrirModalNovoMinisterio;
function fecharModalNovoMinistrioCong(){ const m=document.getElementById("modal-novo-ministerio-cong");if(m)m.style.display="none"; }
window.fecharModalNovoMinistrioCong=fecharModalNovoMinistrioCong;
function salvarNovoMinistrioCong(){
  const nome=document.getElementById("min-cong-nome")?.value?.trim();
  if(!nome){ if(typeof T==="function") T("Campo obrigatório","Informe o nome do ministério"); return; }
  const cong=CONG.getCong(_minCongId);
  if(!cong) return;
  cong.ministerios.lista.push({
    nome,
    lider:  document.getElementById("min-cong-lider")?.value?.trim()||"",
    membros:parseInt(document.getElementById("min-cong-membros")?.value)||0,
    status: document.getElementById("min-cong-status")?.value||"ativo"
  });
  CONG.saveCong(cong); _sbSaveCong(cong);
  fecharModalNovoMinistrioCong();
  if(typeof T==="function") T("Ministério criado",nome);
  _activeCongId=_minCongId; irParaSecaoCong(4);
}
window.salvarNovoMinistrioCong=salvarNovoMinistrioCong;

// ── Liderança ─────────────────────────────────────────────────
function abrirModalNovoLider(){ if(typeof T==="function") T("Em desenvolvimento","Edição de liderança em breve"); }
window.abrirModalNovoLider=abrirModalNovoLider;

// ── Desafios ──────────────────────────────────────────────────
function abrirModalNovoDesafio(congId){
  _desCongId=congId||_activeCongId;
  ["des-titulo","des-descricao"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
  const p=document.getElementById("des-prioridade");if(p)p.value="Média";
  const s=document.getElementById("des-status");if(s)s.value="identificado";
  const modal=document.getElementById("modal-novo-desafio");if(modal)modal.style.display="flex";
}
window.abrirModalNovoDesafio=abrirModalNovoDesafio;
function fecharModalNovoDesafio(){ const m=document.getElementById("modal-novo-desafio");if(m)m.style.display="none"; }
window.fecharModalNovoDesafio=fecharModalNovoDesafio;
function salvarNovoDesafio(){
  const titulo=document.getElementById("des-titulo")?.value?.trim();
  if(!titulo){ if(typeof T==="function") T("Campo obrigatório","Informe o título do desafio"); return; }
  const cong=CONG.getCong(_desCongId);
  if(!cong) return;
  cong.desafios.lista.push({
    titulo,
    descricao: document.getElementById("des-descricao")?.value?.trim()||"",
    prioridade:document.getElementById("des-prioridade")?.value||"Média",
    status:    document.getElementById("des-status")?.value||"identificado"
  });
  CONG.saveCong(cong); _sbSaveCong(cong);
  fecharModalNovoDesafio();
  if(typeof T==="function") T("Desafio registrado",titulo);
  _activeCongId=_desCongId; irParaSecaoCong(7);
}
window.salvarNovoDesafio=salvarNovoDesafio;

// ── Financeiro: lançamentos por congregação ────────────────────
let _lancTipo = "receita";
let _lancCongId = null;
let _finMes = new Date().getMonth();
let _finAno = new Date().getFullYear();
let _finAllLancs = null;
let _finCongId = null;

const _MESES_PT = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho",
                   "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

async function _lancamentosLoad(congId) {
  if (!SUPABASE_URL || !congId) return [];
  try {
    const url = `${apiBaseUrl()}/rest/v1/congregacao_lancamentos?congregacao_id=eq.${encodeURIComponent(_ns(congId))}&deleted_at=is.null&order=data.desc&limit=500`;
    const r = await fetch(url, { headers: apiHeaders() });
    if (!r.ok) return [];
    return await r.json();
  } catch(e) { return []; }
}

async function renderTab_financeiro(cong, el) {
  if (_finCongId !== cong.id) {
    _finCongId = cong.id;
    _finAllLancs = null;
    _finMes = new Date().getMonth();
    _finAno = new Date().getFullYear();
  }
  el.innerHTML = `<div style="padding:24px;text-align:center;color:var(--tx3);font-size:12px">Carregando lançamentos...</div>`;
  if (!_finAllLancs) {
    _finAllLancs = await _lancamentosLoad(cong.id);
  }
  _renderFinanceiroPorMes(cong, el);
}

function _renderFinanceiroPorMes(cong, el) {
  const podeEditar = typeof USUARIO_ATUAL !== "undefined" &&
    (USUARIO_ATUAL?.perfil === "ADMINISTRADOR_GERAL" || USUARIO_ATUAL?.perfil === "LIDER_CONGREGACAO");

  const lancs = _finAllLancs || [];
  const fmt = v => `R$ ${Number(v).toLocaleString("pt-BR",{minimumFractionDigits:2})}`;

  const lancsDoMes = lancs.filter(l => {
    if (!l.data) return false;
    const d = new Date(l.data + "T00:00:00");
    return d.getMonth() === _finMes && d.getFullYear() === _finAno;
  });

  const totalR = lancsDoMes.filter(l => l.tipo === "receita").reduce((s,l) => s + Number(l.valor), 0);
  const totalD = lancsDoMes.filter(l => l.tipo === "despesa").reduce((s,l) => s + Number(l.valor), 0);
  const saldoMes = totalR - totalD;

  const saldoAcum = lancs.filter(l => {
    if (!l.data) return false;
    const d = new Date(l.data + "T00:00:00");
    const y = d.getFullYear(), m = d.getMonth();
    return y < _finAno || (y === _finAno && m <= _finMes);
  }).reduce((s,l) => s + (l.tipo === "receita" ? Number(l.valor) : -Number(l.valor)), 0);

  const btnNovos = podeEditar ? `
    <div style="display:flex;gap:8px;flex-shrink:0">
      <button class="tbt" style="background:rgba(58,170,92,0.1);border-color:rgba(58,170,92,0.3);color:var(--gr)"
        onclick="abrirModalNovoLancamento('${cong.id}','receita')">+ Entrada</button>
      <button class="tbt" style="background:rgba(208,104,104,0.1);border-color:rgba(208,104,104,0.3);color:var(--rose)"
        onclick="abrirModalNovoLancamento('${cong.id}','despesa')">+ Despesa</button>
    </div>` : "";

  const linhas = lancsDoMes.length === 0
    ? `<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--tx3)">Nenhum lançamento neste mês</td></tr>`
    : lancsDoMes.map(l => {
        const isR = l.tipo === "receita";
        const dataFmt = l.data ? new Date(l.data + "T00:00:00").toLocaleDateString("pt-BR") : "—";
        return `<tr style="border-bottom:1px solid var(--bd1)">
          <td style="padding:7px 8px 7px 0;color:var(--tx3);font-size:11px;white-space:nowrap">${dataFmt}</td>
          <td style="padding:7px 0">
            <span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:10px;
              background:${isR?"rgba(58,170,92,0.12)":"rgba(208,104,104,0.12)"};
              color:${isR?"var(--gr)":"var(--rose)"}">
              ${isR ? "Entrada" : "Despesa"}
            </span>
          </td>
          <td style="padding:7px 8px;font-size:11.5px;color:var(--tx2);max-width:160px">${escapeHtml(l.descricao||"—")}</td>
          <td style="padding:7px 8px;font-size:11px;color:var(--tx3)">${escapeHtml(l.categoria||"—")}</td>
          <td style="padding:7px 8px;font-size:11px;color:var(--tx3)">${nomePropio(l.responsavel) || "—"}</td>
          <td style="padding:7px 0;text-align:right;font-weight:700;white-space:nowrap;color:${isR?"var(--gr)":"var(--rose)"}">
            ${isR?"+":"-"} ${fmt(l.valor)}
          </td>
          <td style="padding:7px 0 7px 8px;font-size:10px;color:var(--tx3);max-width:120px">${escapeHtml(l.obs||"—")}</td>
        </tr>`;
      }).join("");

  el.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;margin-bottom:14px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:8px">
        <button class="tbt" onclick="navegarFinMes(-1)" style="padding:5px 12px;font-size:15px;line-height:1">&#8592;</button>
        <span style="font-weight:700;font-size:14px;min-width:148px;text-align:center">${_MESES_PT[_finMes]} ${_finAno}</span>
        <button class="tbt" onclick="navegarFinMes(1)" style="padding:5px 12px;font-size:15px;line-height:1">&#8594;</button>
      </div>
      ${btnNovos}
    </div>
    <div class="kpis c4" style="margin-bottom:16px">
      <div class="kpi"><div class="kn">Entradas do Mês</div>
        <div class="kv" style="color:var(--gr)">${fmt(totalR)}</div></div>
      <div class="kpi"><div class="kn">Despesas do Mês</div>
        <div class="kv" style="color:var(--rose)">${fmt(totalD)}</div></div>
      <div class="kpi"><div class="kn">Saldo do Mês</div>
        <div class="kv" style="color:${saldoMes>=0?"var(--gr)":"var(--rose)"}">${fmt(saldoMes)}</div></div>
      <div class="kpi"><div class="kn">Saldo Acumulado</div>
        <div class="kv" style="color:${saldoAcum>=0?"var(--gr)":"var(--rose)"}">${fmt(saldoAcum)}</div></div>
    </div>
    <div class="card">
      <div class="ctit">${_MESES_PT[_finMes]} ${_finAno}
        <span style="font-weight:400;color:var(--tx3);font-size:11px">${lancsDoMes.length} lançamento${lancsDoMes.length!==1?"s":""}</span>
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;font-size:11.5px;border-collapse:collapse">
          <thead><tr style="border-bottom:1px solid var(--bd1)">
            <th style="text-align:left;padding:6px 8px 6px 0;color:var(--tx3);font-weight:600;white-space:nowrap">Data</th>
            <th style="text-align:left;padding:6px 0;color:var(--tx3);font-weight:600">Tipo</th>
            <th style="text-align:left;padding:6px 8px;color:var(--tx3);font-weight:600">Descrição</th>
            <th style="text-align:left;padding:6px 8px;color:var(--tx3);font-weight:600">Categoria</th>
            <th style="text-align:left;padding:6px 8px;color:var(--tx3);font-weight:600">Responsável</th>
            <th style="text-align:right;padding:6px 0;color:var(--tx3);font-weight:600">Valor</th>
            <th style="text-align:left;padding:6px 0 6px 8px;color:var(--tx3);font-weight:600">Obs</th>
          </tr></thead>
          <tbody>${linhas}</tbody>
        </table>
      </div>
    </div>
  `;
}

function navegarFinMes(delta) {
  _finMes += delta;
  if (_finMes < 0)  { _finMes = 11; _finAno--; }
  if (_finMes > 11) { _finMes = 0;  _finAno++; }
  const el  = document.getElementById("cong-tab-content");
  const cong = CONG.getCong(_finCongId);
  if (el && cong) _renderFinanceiroPorMes(cong, el);
}
window.navegarFinMes = navegarFinMes;

function abrirModalNovoLancamento(congId, tipo) {
  _lancCongId = congId;
  _lancTipo   = tipo || "receita";
  const tituloEl = document.getElementById("lanc-tipo-titulo");
  if (tituloEl) tituloEl.textContent = tipo === "receita" ? "Nova Entrada" : "Nova Despesa";
  const tipoEl = document.getElementById("lanc-tipo-hidden");
  if (tipoEl) tipoEl.value = _lancTipo;
  ["lanc-data","lanc-valor","lanc-categoria","lanc-descricao","lanc-responsavel","lanc-obs"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = id === "lanc-data" ? new Date().toISOString().slice(0,10) : "";
  });
  const m = document.getElementById("modal-novo-lancamento");
  if (m) m.style.display = "flex";
}
window.abrirModalNovoLancamento = abrirModalNovoLancamento;

function fecharModalNovoLancamento() {
  const m = document.getElementById("modal-novo-lancamento");
  if (m) m.style.display = "none";
}
window.fecharModalNovoLancamento = fecharModalNovoLancamento;

async function salvarNovoLancamento() {
  const data        = document.getElementById("lanc-data")?.value;
  const valor       = parseFloat(document.getElementById("lanc-valor")?.value);
  const categoria   = document.getElementById("lanc-categoria")?.value?.trim() || "";
  const descricao   = document.getElementById("lanc-descricao")?.value?.trim() || "";
  const responsavel = document.getElementById("lanc-responsavel")?.value?.trim() || "";
  const obs         = document.getElementById("lanc-obs")?.value?.trim() || "";

  if (!data || !valor || valor <= 0) {
    if (typeof T === "function") T("Campos obrigatórios", "Informe data e valor");
    return;
  }
  if (!_lancCongId) return;

  const payload = { congregacao_id: _lancCongId, data, tipo: _lancTipo, categoria, descricao, responsavel, valor, obs };
  try {
    const url = `${apiBaseUrl()}/rest/v1/congregacao_lancamentos`;
    const r = await fetch(url, {
      method: "POST",
      headers: apiHeaders({ "Prefer": "return=minimal" }),
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error(await r.text());
    fecharModalNovoLancamento();
    if (typeof T === "function") T("Lançamento salvo", `${_lancTipo === "receita" ? "Entrada" : "Despesa"} registrada`);
    // Sync selected month to match saved lancamento's date
    const savedDate = new Date(data + "T00:00:00");
    _finMes = savedDate.getMonth();
    _finAno = savedDate.getFullYear();
    _finAllLancs = null; // force reload from DB
    const cong = CONG.getCong(_lancCongId);
    if (cong) renderTab_financeiro(cong, document.getElementById("cong-tab-content"));
  } catch(e) {
    if (typeof T === "function") T("Erro ao salvar", e.message || "Tente novamente");
  }
}
window.salvarNovoLancamento = salvarNovoLancamento;

// ── Estado dos novos contextos ────────────────────────
let _pgCongId=null, _minCongId=null, _desCongId=null;

// ── Vincular Membro ────────────────────────────────────────────
let _vmCongId=null, _vmTimer=null;

function abrirModalVincularMembro(congId){
  _vmCongId=congId||_activeCongId;
  const input=document.getElementById("vm-busca");
  if(input) input.value="";
  const res=document.getElementById("vm-resultados");
  if(res) res.innerHTML=`<div style="color:var(--tx3);font-size:11px;padding:20px 0;text-align:center">Digite para buscar</div>`;
  const m=document.getElementById("modal-vincular-membro");
  if(m) m.style.display="flex";
  setTimeout(()=>input?.focus(),80);
}
window.abrirModalVincularMembro=abrirModalVincularMembro;

function fecharModalVincularMembro(){
  const m=document.getElementById("modal-vincular-membro");
  if(m) m.style.display="none";
}
window.fecharModalVincularMembro=fecharModalVincularMembro;

function _vmBuscaDebounce(){
  clearTimeout(_vmTimer);
  _vmTimer=setTimeout(_vmBuscar,350);
}
window._vmBuscaDebounce=_vmBuscaDebounce;

async function _vmBuscar(){
  const q=(document.getElementById("vm-busca")?.value||"").trim();
  const res=document.getElementById("vm-resultados");
  if(!res) return;
  if(q.length<2){
    res.innerHTML=`<div style="color:var(--tx3);font-size:11px;padding:20px 0;text-align:center">Digite ao menos 2 caracteres</div>`;
    return;
  }
  res.innerHTML=`<div style="color:var(--tx3);font-size:11px;padding:20px 0;text-align:center">Buscando...</div>`;
  try{
    const pUrl=`${apiBaseUrl()}/rest/v1/pessoas?nome_norm=ilike.*${encodeURIComponent(q)}*&select=id,nome,email,telefone,data_nascimento&order=nome.asc&limit=30`;
    const pRes=await fetch(pUrl,{headers:apiHeaders()});
    if(!pRes.ok){ res.innerHTML=`<div style="color:var(--rose);font-size:11px;padding:20px 0;text-align:center">Erro ao buscar membros</div>`; return; }
    const pessoas=await pRes.json();
    if(pessoas.length===0){
      res.innerHTML=`<div style="color:var(--tx3);font-size:11px;padding:20px 0;text-align:center">Nenhum cadastro encontrado para "${escapeHtml(q)}"</div>`;
      return;
    }
    // Busca vínculos existentes para essas pessoas
    const ids=pessoas.map(p=>p.id).join(",");
    const mUrl=`${apiBaseUrl()}/rest/v1/membros?pessoa_id=in.(${ids})&deleted_at=is.null&select=id,pessoa_id,congregacao_id,status`;
    const mRes=await fetch(mUrl,{headers:apiHeaders()});
    const membros=mRes.ok?await mRes.json():[];
    const mbrMap={};
    membros.forEach(mb=>{ mbrMap[mb.pessoa_id]=mb; });
    // Monta nomes das congregações para membros já vinculados a outra
    const congs=CONG.listCongs();
    const _congNome=id=>{ const c=congs.find(c=>String(c.id)===String(id)); return c?c.identificacao.nome:`Congregação #${String(id).slice(0,6)}`; };
    res.innerHTML=pessoas.map(p=>{
      const mb=mbrMap[p.id];
      const jaVinculado=mb&&String(mb.congregacao_id)===String(_vmCongId);
      const outraCong=mb&&mb.congregacao_id&&String(mb.congregacao_id)!==String(_vmCongId);
      const nomeCong=outraCong?_congNome(mb.congregacao_id):"";
      const idade=p.data_nascimento?`${Math.floor((Date.now()-new Date(p.data_nascimento))/(365.25*864e5))} anos`:"";
      const sub=[p.email,idade].filter(Boolean).join(" · ");
      const mbIdSafe=mb?mb.id:"";
      return `<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--bd1)">
        <div style="width:32px;height:32px;border-radius:50%;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--gr);flex-shrink:0">${iniciais(p.nome)}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:11.5px;font-weight:600;color:var(--tx1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(p.nome)}</div>
          <div style="font-size:10px;color:var(--tx3)">
            ${sub?escapeHtml(sub):""}
            ${outraCong?`<span style="color:var(--rose)"> · ${escapeHtml(nomeCong)}</span>`:""}
            ${jaVinculado?`<span style="color:var(--gr)"> · Já vinculado</span>`:""}
          </div>
        </div>
        <div style="flex-shrink:0">
          ${jaVinculado
            ?`<span style="font-size:10px;color:var(--gr);font-weight:600">Vinculado</span>`
            :outraCong
              ?`<button class="tbt" style="font-size:10px;padding:3px 8px;color:var(--rose)" onclick="_vmTransferir('${p.id}','${escapeHtml(p.nome).replace(/'/g,"\\'")}','${mbIdSafe}','${escapeHtml(nomeCong).replace(/'/g,"\\'")}')">Transferir</button>`
              :`<button class="tbt pri" style="font-size:10px;padding:3px 8px" onclick="_vmVincular('${p.id}','${escapeHtml(p.nome).replace(/'/g,"\\'")}','${mbIdSafe}')">Vincular</button>`
          }
        </div>
      </div>`;
    }).join("");
  }catch(e){
    res.innerHTML=`<div style="color:var(--rose);font-size:11px;padding:20px 0;text-align:center">Erro: ${escapeHtml(e.message)}</div>`;
  }
}
window._vmBuscar=_vmBuscar;

async function _vmVincular(pessoaId, nome, membroId){
  try{
    const r=await fetch(`${apiBaseUrl()}/rest/v1/rpc/vincular_membro_congregacao`,{
      method:"POST",
      headers:apiHeaders(),
      body:JSON.stringify({
        p_membro_id:     membroId||null,
        p_congregacao_id:_vmCongId,
        p_pessoa_id:     pessoaId
      })
    });
    const result=r.ok?await r.json():null;
    if(result?.ok){
      if(typeof T==="function") T("Membro vinculado",nome);
      fecharModalVincularMembro();
      _activeCongId=_vmCongId; irParaSecaoCong(1);
    }else{
      const msg=result?.erro||(r.ok?"Erro desconhecido":await r.text().catch(()=>""));
      console.error("vincular_membro_congregacao:",msg);
      if(typeof T==="function") T("Erro ao vincular",msg||"Verifique as permissões");
    }
  }catch(e){
    console.error("_vmVincular:",e);
    if(typeof T==="function") T("Erro",e.message);
  }
}
window._vmVincular=_vmVincular;

async function _vmTransferir(pessoaId, nome, membroId, congAtual){
  if(!confirm(`"${nome}" está vinculado à "${congAtual}".\nDeseja transferir para esta congregação?`)) return;
  await _vmVincular(pessoaId,nome,membroId);
}
window._vmTransferir=_vmTransferir;

async function desvincularMembroCong(membroId, congId){
  if(!confirm("Remover vínculo deste membro com a congregação?")) return;
  try{
    const r=await fetch(`${apiBaseUrl()}/rest/v1/rpc/desvincular_membro_congregacao`,{
      method:"POST",
      headers:apiHeaders(),
      body:JSON.stringify({p_membro_id:membroId, p_congregacao_id:congId})
    });
    const result=r.ok?await r.json():null;
    if(result?.ok){
      if(typeof T==="function") T("Vínculo removido","");
      _activeCongId=congId; irParaSecaoCong(1);
    }else{
      const msg=result?.erro||(r.ok?"Erro desconhecido":await r.text().catch(()=>""));
      console.error("desvincular_membro_congregacao:",msg);
      if(typeof T==="function") T("Erro ao remover",msg||"Verifique as permissões");
    }
  }catch(e){
    console.error("desvincularMembroCong:",e);
    if(typeof T==="function") T("Erro",e.message);
  }
}
window.desvincularMembroCong=desvincularMembroCong;

// ── Tab 9: Agenda ─────────────────────────────────────
async function _agendaLoad(congId){
  if(!congId) return [];
  try{
    const url=`${apiBaseUrl()}/rest/v1/congregacao_agenda?congregacao_id=eq.${encodeURIComponent(_ns(congId))}&deleted_at=is.null&order=data.asc&limit=200`;
    const r=await fetch(url,{headers:apiHeaders()});
    if(!r.ok) return [];
    return await r.json();
  }catch(e){ return []; }
}

async function renderTab_agenda(cong, el){
  const podeEd=_podeEditar(cong.id);
  el.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;margin-bottom:12px">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--tx1)">Agenda da Congregação</div>
        <div style="font-size:11px;color:var(--tx3)">Próximos eventos e programações</div>
      </div>
      ${podeEd?`<button class="tbt pri" onclick="abrirModalNovoAgendaCong('${cong.id}')">+ Novo Evento</button>`:""}
    </div>
    <div class="card" id="cong-agenda-lista"><div style="color:var(--tx3);font-size:11px;padding:8px 0">Carregando...</div></div>
  `;
  const items=await _agendaLoad(cong.id);
  const listaEl=document.getElementById("cong-agenda-lista");
  if(!listaEl) return;
  const hoje=new Date().toISOString().slice(0,10);
  const proximos=items.filter(i=>i.data>=hoje).slice(0,30);
  const passados =items.filter(i=>i.data<hoje).slice(0,10);
  const renderItem=(item,passado)=>`
    <div style="display:flex;align-items:flex-start;gap:12px;padding:9px 0;border-bottom:1px solid var(--bd1);${passado?"opacity:.55":""}">
      <div style="width:48px;text-align:center;flex-shrink:0">
        <div style="font-size:12px;font-weight:700;color:var(--gr)">${fmtData(item.data).split(" ").slice(0,2).join(" ")}</div>
        <div style="font-size:10.5px;color:var(--tx3)">${fmtData(item.data).split(" ")[2]||""}</div>
        ${item.hora?`<div style="font-size:11px;color:var(--tx3)">${item.hora.slice(0,5)}</div>`:""}
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${escapeHtml(item.titulo)}</div>
        <div style="font-size:11px;color:var(--tx3)">${escapeHtml(item.tipo||"")}${item.descricao?" — "+escapeHtml(item.descricao.slice(0,80)):""}</div>
      </div>
      ${podeEd&&!passado?`<button class="tbt" style="font-size:10px;padding:3px 7px;color:var(--rose)" onclick="excluirAgendaCong('${item.id}','${cong.id}')">Remover</button>`:""}
    </div>`;
  listaEl.innerHTML=(proximos.length===0&&passados.length===0)
    ?`<div style="color:var(--tx3);font-size:11px;padding:8px 0">Nenhum evento na agenda</div>`
    :[
      proximos.length?proximos.map(i=>renderItem(i,false)).join(""):"",
      passados.length?`<div style="font-size:10px;font-weight:700;color:var(--tx3);padding:10px 0 4px">Passados</div>`+passados.map(i=>renderItem(i,true)).join(""):""
    ].join("");
}

let _agCongId=null;
function abrirModalNovoAgendaCong(congId){
  _agCongId=congId||_activeCongId;
  ["ag-titulo","ag-descricao"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
  const d=document.getElementById("ag-data");if(d)d.value=new Date().toISOString().slice(0,10);
  const h=document.getElementById("ag-hora");if(h)h.value="";
  const t=document.getElementById("ag-tipo");if(t)t.value="Culto";
  const m=document.getElementById("modal-novo-agenda-cong");if(m)m.style.display="flex";
}
window.abrirModalNovoAgendaCong=abrirModalNovoAgendaCong;
function fecharModalNovoAgendaCong(){ const m=document.getElementById("modal-novo-agenda-cong");if(m)m.style.display="none"; }
window.fecharModalNovoAgendaCong=fecharModalNovoAgendaCong;
async function salvarNovoAgendaCong(){
  const titulo=document.getElementById("ag-titulo")?.value?.trim();
  const data=document.getElementById("ag-data")?.value;
  if(!titulo||!data){ if(typeof T==="function") T("Campos obrigatórios","Informe título e data"); return; }
  const payload={
    congregacao_id: _agCongId,
    titulo, data,
    hora:     document.getElementById("ag-hora")?.value||null,
    tipo:     document.getElementById("ag-tipo")?.value||"Evento",
    descricao:document.getElementById("ag-descricao")?.value?.trim()||""
  };
  try{
    const r=await fetch(`${apiBaseUrl()}/rest/v1/congregacao_agenda`,{
      method:"POST", headers:apiHeaders({"Prefer":"return=minimal"}), body:JSON.stringify(payload)
    });
    if(!r.ok) throw new Error(await r.text());
    fecharModalNovoAgendaCong();
    if(typeof T==="function") T("Evento adicionado",titulo);
    const cong=CONG.getCong(_agCongId);
    if(cong) renderTab_agenda(cong,document.getElementById("cong-tab-content"));
  }catch(e){ if(typeof T==="function") T("Erro ao salvar",e.message); }
}
window.salvarNovoAgendaCong=salvarNovoAgendaCong;
async function excluirAgendaCong(itemId, congId){
  if(!confirm("Remover este evento da agenda?")) return;
  try{
    const r=await fetch(`${apiBaseUrl()}/rest/v1/congregacao_agenda?id=eq.${itemId}`,{
      method:"PATCH", headers:apiHeaders({"Prefer":"return=minimal"}),
      body:JSON.stringify({deleted_at:new Date().toISOString()})
    });
    if(!r.ok) throw new Error(await r.text());
    if(typeof T==="function") T("Removido","Evento excluído da agenda");
    const cong=CONG.getCong(congId);
    if(cong) renderTab_agenda(cong,document.getElementById("cong-tab-content"));
  }catch(e){ if(typeof T==="function") T("Erro",e.message); }
}
window.excluirAgendaCong=excluirAgendaCong;

// ── Tab 10: Departamentos ─────────────────────────────
function renderTab_departamentos(cong, el){
  const lista=cong.departamentos?.lista||[];
  const podeEd=_podeEditar(cong.id);
  el.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;margin-bottom:12px">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--tx1)">${lista.length} Departamento(s)</div>
        <div style="font-size:11px;color:var(--tx3)">${lista.filter(d=>d.status==="ativo").length} ativo(s)</div>
      </div>
      ${podeEd?`<button class="tbt pri" onclick="abrirModalNovoDeptCong('${cong.id}')">+ Novo Departamento</button>`:""}
    </div>
    <div class="card">
      ${lista.length===0?`<div style="color:var(--tx3);font-size:11px">Nenhum departamento cadastrado</div>`:
        lista.map((d,i)=>`
          <div style="display:flex;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--bd1)">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:700;color:var(--acc);flex-shrink:0">${iniciais(d.lider||d.nome)}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:600;color:var(--tx1)">${escapeHtml(d.nome)}</div>
              ${d.lider?`<div style="font-size:11px;color:var(--tx3)">Responsável: ${escapeHtml(d.lider)}</div>`:""}
              ${d.desc?`<div style="font-size:11px;color:var(--tx3);margin-top:2px">${escapeHtml(d.desc.slice(0,100))}</div>`:""}
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0">
              ${statusBadge(d.status||"ativo")}
              ${podeEd?`<button class="tbt" style="font-size:10px;padding:3px 7px;color:var(--rose)" onclick="excluirDeptCong(${i},'${cong.id}')">Remover</button>`:""}
            </div>
          </div>`).join("")}
    </div>
  `;
}

// ── Tab Administração ─────────────────────────────────
function renderTab_adm_cong(cong, el){
  const rec=cong.recursos||{};
  const podeEd=_podeEditar(cong.id);
  const _inpStyle="padding:8px 10px;border-radius:6px;border:1px solid var(--bd2);background:var(--bg2);color:var(--tx1);font-size:12.5px;width:100%";
  const _lbStyle="font-size:11.5px;font-weight:600;color:var(--tx3);margin-bottom:5px;display:block";

  const MODULOS=[
    {key:'cultos',       label:'Cultos e Oração',   desc:'Registro de cultos e frequência'},
    {key:'pgs',          label:'Pequenos Grupos',    desc:'Grupos e reuniões domiciliares'},
    {key:'ministerios',  label:'Ministérios',        desc:'Ministérios internos da congregação'},
    {key:'financeiro',   label:'Financeiro',         desc:'Receitas, despesas e saldo'},
    {key:'desafios',     label:'Desafios',           desc:'Desafios e pontos de atenção'},
    {key:'planejamento', label:'Planejamento',        desc:'Metas, eventos e ações previstas'},
    {key:'departamentos',label:'Departamentos',      desc:'Departamentos e grupos de serviço'},
    {key:'reunioes',     label:'Reuniões',           desc:'Atas e registros de reuniões'},
  ];

  const _tog=(key,on)=>`
    <button id="cong-adm-tog-${key}" onclick="toggleCongRecurso('${cong.id}','${key}',${!on})"
      style="padding:5px 14px;border-radius:20px;border:1px solid ${on?"transparent":"var(--bd2)"};font-size:11.5px;font-weight:600;cursor:pointer;
        background:${on?"rgba(58,170,92,.14)":"transparent"};color:${on?"var(--gr)":"var(--tx3)"};transition:all .15s">
      ${on?"Ativado":"Desativado"}
    </button>`;

  el.innerHTML=`
    <div class="card" style="margin-bottom:16px">
      <div class="ctit">Informações da Congregação</div>
      <div style="display:flex;flex-direction:column;gap:14px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div><label style="${_lbStyle}">Nome</label><input id="cong-adm-nome" value="${escapeHtml(cong.identificacao.nome)}" style="${_inpStyle}" ${podeEd?"":" disabled"}></div>
          <div><label style="${_lbStyle}">Localização</label><input id="cong-adm-local" value="${escapeHtml(cong.identificacao.localizacao||"")}" style="${_inpStyle}" ${podeEd?"":" disabled"}></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
          <div><label style="${_lbStyle}">Coordenador</label><input id="cong-adm-pastor" value="${escapeHtml(cong.lideranca.pastor_responsavel||"")}" style="${_inpStyle}" ${podeEd?"":" disabled"}></div>
          <div><label style="${_lbStyle}">Supervisor</label><input id="cong-adm-super" value="${escapeHtml((cong.lideranca_estruturada||{}).supervisao||"")}" style="${_inpStyle}" ${podeEd?"":" disabled"}></div>
          <div><label style="${_lbStyle}">Tesoureiro</label><input id="cong-adm-tes" value="${escapeHtml((cong.lideranca_estruturada||{}).tesoureiro||"")}" style="${_inpStyle}" ${podeEd?"":" disabled"}></div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <input type="checkbox" id="cong-adm-ativa" ${cong.identificacao.status==="ativa"?"checked":""} style="width:16px;height:16px;cursor:pointer" ${podeEd?"":" disabled"}>
          <label for="cong-adm-ativa" style="font-size:13px;color:var(--tx2);cursor:pointer">Congregação ativa</label>
        </div>
        ${podeEd?`<div style="display:flex;justify-content:flex-end"><button onclick="_salvarAdmCong('${cong.id}')" style="padding:9px 24px;border-radius:8px;border:none;background:var(--gr);color:#fff;font-size:13px;font-weight:600;cursor:pointer">Salvar</button></div>`:""}
      </div>
    </div>
    <div class="card">
      <div class="ctit">Módulos Opcionais</div>
      <div style="font-size:12px;color:var(--tx3);margin-bottom:14px">Ative ou desative as abas visíveis nesta congregação.</div>
      ${MODULOS.map(m=>{
        const on=rec[m.key]!==false;
        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:11px 0;border-bottom:1px solid var(--bd1)">
          <div>
            <div style="font-size:13px;font-weight:600;color:var(--tx1)">${m.label}</div>
            <div style="font-size:11.5px;color:var(--tx3);margin-top:1px">${m.desc}</div>
          </div>
          ${podeEd?_tog(m.key,on):`<span style="font-size:11px;color:${on?"var(--gr)":"var(--tx4)"}">${on?"Ativado":"Desativado"}</span>`}
        </div>`;
      }).join("")}
    </div>
  `;
}

function _salvarAdmCong(id){
  const cong=CONG.getCong(id);
  if(!cong) return;
  cong.identificacao.nome=(document.getElementById("cong-adm-nome")?.value||"").trim()||cong.identificacao.nome;
  cong.identificacao.localizacao=document.getElementById("cong-adm-local")?.value||"";
  cong.identificacao.status=document.getElementById("cong-adm-ativa")?.checked?"ativa":"inativa";
  cong.lideranca.pastor_responsavel=document.getElementById("cong-adm-pastor")?.value||"";
  if(!cong.lideranca_estruturada) cong.lideranca_estruturada={};
  cong.lideranca_estruturada.supervisao=document.getElementById("cong-adm-super")?.value||"";
  cong.lideranca_estruturada.tesoureiro=document.getElementById("cong-adm-tes")?.value||"";
  CONG.saveCong(cong);
  _sbSaveCong(cong);
  buildCongMenu();
  renderCongView(cong);
  switchCongTabNamed("adm");
  if(typeof T==="function") T("Salvo","");
}
window._salvarAdmCong=_salvarAdmCong;

function toggleCongRecurso(congId, key, value){
  const cong=CONG.getCong(congId);
  if(!cong) return;
  if(!cong.recursos) cong.recursos={};
  cong.recursos[key]=value;
  CONG.saveCong(cong);
  renderCongView(cong);
  switchCongTabNamed("adm");
}
window.toggleCongRecurso=toggleCongRecurso;

let _deptCongId=null;
function abrirModalNovoDeptCong(congId){
  _deptCongId=congId||_activeCongId;
  ["dept-nome","dept-lider","dept-desc"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
  const s=document.getElementById("dept-status");if(s)s.value="ativo";
  const m=document.getElementById("modal-novo-dept-cong");if(m)m.style.display="flex";
}
window.abrirModalNovoDeptCong=abrirModalNovoDeptCong;
function fecharModalNovoDeptCong(){ const m=document.getElementById("modal-novo-dept-cong");if(m)m.style.display="none"; }
window.fecharModalNovoDeptCong=fecharModalNovoDeptCong;
function salvarNovoDeptCong(){
  const nome=document.getElementById("dept-nome")?.value?.trim();
  if(!nome){ if(typeof T==="function") T("Campo obrigatório","Informe o nome do departamento"); return; }
  const cong=CONG.getCong(_deptCongId);
  if(!cong) return;
  if(!cong.departamentos) cong.departamentos={lista:[]};
  cong.departamentos.lista.push({
    nome,
    lider: document.getElementById("dept-lider")?.value?.trim()||"",
    desc:  document.getElementById("dept-desc")?.value?.trim()||"",
    status:document.getElementById("dept-status")?.value||"ativo"
  });
  CONG.saveCong(cong); _sbSaveCong(cong);
  fecharModalNovoDeptCong();
  if(typeof T==="function") T("Departamento criado",nome);
  _activeCongId=_deptCongId; irParaSecaoCong(10);
}
window.salvarNovoDeptCong=salvarNovoDeptCong;
function excluirDeptCong(idx, congId){
  if(!confirm("Remover este departamento?")) return;
  const cong=CONG.getCong(congId);
  if(!cong) return;
  cong.departamentos.lista.splice(idx,1);
  CONG.saveCong(cong); _sbSaveCong(cong);
  _activeCongId=congId; irParaSecaoCong(10);
}
window.excluirDeptCong=excluirDeptCong;

// ── Hook no go() ──────────────────────────────────────
(function(){
  const _orig=window.go;
  window._congOrigGo=_orig;
  window.go=async function(id){
    const perfil=typeof USUARIO_ATUAL!=="undefined"?USUARIO_ATUAL?.perfil:null;
    const isCongUser=perfil==="LIDER_CONGREGACAO"||perfil==="MEMBRO_CONGREGACAO";
    if(isCongUser){
      if(id==="cong-dash"){
        const congId=USUARIO_ATUAL?.congregacao_id;
        await _orig("cong-dash");
        if(congId){
          _activeCongId=congId;
          let cong=CONG.getCong(congId)||CONG.listCongs().find(c=>String(c.id)===String(congId));
          if(!cong){ await CONG.syncFromSupabase().catch(()=>{}); cong=CONG.listCongs().find(c=>String(c.id)===String(congId)); }
          if(cong) renderDashboardCongregacao(cong);
        }
        return;
      }
      if(!id.startsWith("cong")){
        if(typeof T==="function") T("Acesso restrito","Sem permissão para este módulo");
        return;
      }
    }
    await _orig(id);
    if(id==="cong-dash"&&!isCongUser) setTimeout(renderDashboardGeral,0);
  };
})();

// ── Supabase sync helper ──────────────────────────────
function _sbSaveCong(cong){
  CONG.saveToSupabase(cong)
    .catch(e=>{
      console.error("CONG saveToSupabase:", e.message);
      if(typeof T==="function") T("Erro ao sincronizar", e.message||"Verifique as permissões");
    });
}

// ── Init local (sem chamada à API — evita 401 para usuários sem permissão) ─
buildCongMenu();
try{
  // Dashboard geral: apenas para perfis administrativos
  if(!_isLiderCong() && document.getElementById("v-cong-dash")?.classList.contains("on")) renderDashboardGeral();
}catch(e){}

// Sync remoto: chamado sob demanda ao navegar para a tela (ver go() em auth.js)
window._congSyncOnNav = function(){
  CONG.syncFromSupabase()
    .then(ok=>{
      if(!ok) return;
      buildCongMenu();
      const onDash=document.getElementById("v-cong-dash")?.classList.contains("on");
      if(onDash){
        if(_isLiderCong()){
          const congId=USUARIO_ATUAL?.congregacao_id;
          const cong=CONG.listCongs().find(c=>String(c.id)===String(congId));
          if(cong){ _activeCongId=congId; renderDashboardCongregacao(cong); }
        } else {
          renderDashboardGeral();
        }
      } else if(_activeCongId){
        const c=CONG.getCong(_activeCongId);
        if(c) renderCongView(c);
      }
    })
    .catch(()=>{});
};

// ── REUNIÕES ──────────────────────────────────────────
let _reuCongId = null;
let _reuData   = null;
let _reuEditId = null;

async function _reunioesLoad(congId) {
  if (!SUPABASE_URL || !congId) return [];
  try {
    const url = `${apiBaseUrl()}/rest/v1/cong_reunioes?congregacao_id=eq.${encodeURIComponent(_ns(congId))}&order=data.desc`;
    const r = await fetch(url, { headers: apiHeaders() });
    if (!r.ok) return [];
    return await r.json();
  } catch(e) { return []; }
}

async function renderTab_reunioes(cong, el) {
  if (_reuCongId !== cong.id) { _reuCongId = cong.id; _reuData = null; }
  el.innerHTML = '<div style="padding:24px;text-align:center;color:var(--tx3);font-size:12px">Carregando reuniões...</div>';
  if (!_reuData) _reuData = await _reunioesLoad(cong.id);
  _renderReunioesList(cong, el);
}

function _renderReunioesList(cong, el) {
  const podeEd = _podeEditar(cong.id);
  const lista  = _reuData || [];
  const tcor = t => t === 'Mesa Administrativa'
    ? 'background:rgba(74,156,245,.12);color:var(--blue)'
    : 'background:rgba(139,111,212,.12);color:var(--violet)';

  const linhas = lista.length === 0
    ? '<div style="color:var(--tx3);font-size:11.5px;padding:20px 0;text-align:center">Nenhuma reunião registrada</div>'
    : lista.map(r => {
        const df  = r.data ? new Date(r.data + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
        const enc = Array.isArray(r.encaminhamentos) ? r.encaminhamentos : [];
        return `
        <div style="padding:12px 0;border-bottom:1px solid var(--bd1)">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
                <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:10px;${tcor(r.tipo)}">${escapeHtml(r.tipo)}</span>
                <span style="font-size:12.5px;font-weight:600;color:var(--tx1)">${df}</span>
                ${r.participantes ? `<span style="font-size:11px;color:var(--tx3)">· ${escapeHtml(r.participantes)}</span>` : ''}
              </div>
              ${r.pauta ? `<div style="font-size:11.5px;color:var(--tx2);margin-bottom:2px"><b>Pauta:</b> ${escapeHtml(r.pauta.slice(0,120))}${r.pauta.length>120?'…':''}</div>` : ''}
              ${r.ata   ? `<div style="font-size:11px;color:var(--tx3);font-style:italic">${escapeHtml(r.ata.slice(0,100))}${r.ata.length>100?'…':''}</div>` : ''}
              ${enc.length ? `<div style="font-size:11px;color:var(--tx3);margin-top:2px">${enc.length} encaminhamento${enc.length!==1?'s':''}</div>` : ''}
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0;align-items:flex-end">
              <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="_reuVerDetalhe('${r.id}')">Ver</button>
              ${podeEd ? `
                <button class="tbt" style="font-size:10px;padding:3px 8px" onclick="abrirModalNovaReuniao('${cong.id}','${r.id}')">Editar</button>
                <button class="tbt" style="font-size:10px;padding:3px 8px;color:var(--rose)" onclick="excluirReuniao('${r.id}','${cong.id}')">Excluir</button>` : ''}
            </div>
          </div>
        </div>`;
      }).join('');

  el.innerHTML = `
    <div style="margin-top:14px">
      <div class="card">
        <div class="ctit" style="display:flex;justify-content:space-between;align-items:center">
          Reuniões
          <div style="display:flex;gap:6px;align-items:center">
            <span style="font-weight:400;color:var(--tx3);font-size:11px">${lista.length} registro${lista.length!==1?'s':''}</span>
            ${podeEd?`<button class="tbt" style="font-size:10px;padding:4px 9px" onclick="abrirModalNovaReuniao('${cong.id}')">+ Nova Reunião</button>`:''}
          </div>
        </div>
        ${linhas}
      </div>
    </div>`;
}

window._reuVerDetalhe = function(reuId) {
  const r = (_reuData||[]).find(x=>x.id===reuId);
  if (!r) return;
  const df  = r.data ? new Date(r.data+'T00:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}) : '—';
  const enc = Array.isArray(r.encaminhamentos) ? r.encaminhamentos : [];
  const ol  = document.getElementById('reu-detalhe-overlay');
  if (ol) ol.remove();
  const o = document.createElement('div');
  o.id = 'reu-detalhe-overlay';
  o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9800;display:flex;align-items:center;justify-content:center;padding:16px';
  o.onclick = e => { if(e.target===o) o.remove(); };
  const tc = r.tipo==='Mesa Administrativa'?'rgba(74,156,245,.12)':'rgba(139,111,212,.12)';
  const tv = r.tipo==='Mesa Administrativa'?'var(--blue)':'var(--violet)';
  o.innerHTML = `
    <div style="background:var(--bg-card);border:1px solid var(--bd1);border-radius:16px;padding:24px;max-width:580px;width:100%;max-height:90vh;overflow-y:auto;position:relative">
      <button onclick="document.getElementById('reu-detalhe-overlay').remove()" style="position:absolute;top:14px;right:14px;background:none;border:none;font-size:20px;color:var(--tx3);cursor:pointer;line-height:1">✕</button>
      <div style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:10px;display:inline-block;margin-bottom:10px;background:${tc};color:${tv}">${escapeHtml(r.tipo)}</div>
      <div style="font-size:16px;font-weight:700;color:var(--tx1);margin-bottom:4px">${df}</div>
      ${r.participantes?`<div style="font-size:11.5px;color:var(--tx3);margin-bottom:14px">Participantes: ${escapeHtml(r.participantes)}</div>`:''}
      ${r.pauta?`<div style="margin-bottom:14px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--tx3);margin-bottom:6px">Pauta</div><div style="font-size:13px;color:var(--tx1);white-space:pre-wrap;line-height:1.6">${escapeHtml(r.pauta)}</div></div>`:''}
      ${enc.length?`<div style="margin-bottom:14px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--tx3);margin-bottom:6px">Encaminhamentos</div>${enc.map((e,i)=>`<div style="padding:7px 10px;border-radius:7px;background:var(--bg1);margin-bottom:5px;font-size:12.5px;color:var(--tx1)">${i+1}. ${escapeHtml(e)}</div>`).join('')}</div>`:''}
      ${r.ata?`<div><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--tx3);margin-bottom:6px">Ata</div><div style="font-size:13px;color:var(--tx1);white-space:pre-wrap;line-height:1.6">${escapeHtml(r.ata)}</div></div>`:''}
    </div>`;
  document.body.appendChild(o);
};

window.abrirModalNovaReuniao = function(congId, reuId) {
  _reuEditId = reuId || null;
  const r = reuId ? (_reuData||[]).find(x=>x.id===reuId) : null;
  const m = document.getElementById('modal-nova-reuniao');
  if (!m) return;
  document.getElementById('reu-modal-titulo').textContent = reuId ? 'Editar Reunião' : 'Nova Reunião';
  document.getElementById('reu-cong-id').value         = congId;
  document.getElementById('reu-tipo').value            = r?.tipo   || 'Mesa Administrativa';
  document.getElementById('reu-data').value            = r?.data   || new Date().toISOString().slice(0,10);
  document.getElementById('reu-pauta').value           = r?.pauta  || '';
  document.getElementById('reu-participantes').value   = r?.participantes || '';
  document.getElementById('reu-encaminhamentos').value = (Array.isArray(r?.encaminhamentos)?r.encaminhamentos:[]).join('\n');
  document.getElementById('reu-ata').value             = r?.ata    || '';
  m.style.display = 'flex';
};

window.fecharModalNovaReuniao = function() {
  const m = document.getElementById('modal-nova-reuniao');
  if (m) m.style.display = 'none';
};

window.salvarReuniao = async function() {
  const congId = document.getElementById('reu-cong-id')?.value;
  const tipo   = document.getElementById('reu-tipo')?.value;
  const data   = document.getElementById('reu-data')?.value;
  if (!congId || !tipo || !data) {
    if (typeof T==='function') T('Campos obrigatórios','Informe tipo e data da reunião');
    return;
  }
  const encArr = (document.getElementById('reu-encaminhamentos')?.value||'')
    .split('\n').map(s=>s.trim()).filter(Boolean);
  const payload = {
    congregacao_id: congId, tipo, data,
    pauta:          document.getElementById('reu-pauta')?.value         || null,
    participantes:  document.getElementById('reu-participantes')?.value || null,
    encaminhamentos: encArr,
    ata:            document.getElementById('reu-ata')?.value           || null,
    updated_at:     new Date().toISOString(),
  };
  const h = {...apiHeaders(), 'Content-Type':'application/json', Prefer:'return=representation'};
  try {
    const url = _reuEditId
      ? `${apiBaseUrl()}/rest/v1/cong_reunioes?id=eq.${_reuEditId}`
      : `${apiBaseUrl()}/rest/v1/cong_reunioes`;
    const res = await fetch(url, {method:_reuEditId?'PATCH':'POST', headers:h, body:JSON.stringify(payload)});
    if (!res.ok) throw new Error(await res.text());
    fecharModalNovaReuniao();
    _reuData = null;
    switchCongTabNamed('reunioes');
    if (typeof T==='function') T('Reunião salva', _reuEditId?'Alterações salvas.':'Reunião registrada.');
  } catch(e) {
    if (typeof T==='function') T('Erro','Não foi possível salvar.');
    console.error('salvarReuniao:', e);
  }
};

window.excluirReuniao = async function(reuId, congId) {
  if (!confirm('Excluir esta reunião? Esta ação não pode ser desfeita.')) return;
  try {
    const res = await fetch(`${apiBaseUrl()}/rest/v1/cong_reunioes?id=eq.${reuId}`, {
      method:'DELETE', headers:apiHeaders(),
    });
    if (!res.ok) throw new Error();
    _reuData = null;
    switchCongTabNamed('reunioes');
    if (typeof T==='function') T('Reunião excluída','');
  } catch(e) {
    if (typeof T==='function') T('Erro','Não foi possível excluir.');
  }
};


})();

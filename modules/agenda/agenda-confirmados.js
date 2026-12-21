/* ── CONFIRMADOS: lista, termo e kebab menu ──────────────────── */
let _agConfRows = [];
let _agConfMesSalvo  = "";
let _agConfTipoSalvo = "";
let _agConfSortCol   = "data";
let _agConfSortDir   = "asc";
let _agConfAnoSalvo  = "";

async function agCarregarConfirmados() {
  const el = document.getElementById("ag-conf-list");
  if (!el) return;
  // Estado é mantido em variáveis puras (_agConfMesSalvo, _agConfAnoSalvo, _agConfTipoSalvo, sort)
  el.innerHTML = `<div style="color:var(--tx3);font-size:11px">${typeof spinner==="function"?spinner():"⏳"} Carregando...</div>`;
  try {
    const url = `${apiBaseUrl()}/rest/v1/agenda?status=eq.confirmado&deleted_at=is.null&or=(recorrencia.neq.Data%20Especial,recorrencia.is.null)&order=data.desc&select=*`;
    const res = await fetch(url, { headers: apiHeaders() });
    if (!res.ok) throw new Error(await res.text());
    _agConfRows = await res.json();
    _agRenderConfirmados();
  } catch(e) {
    const el2 = document.getElementById("ag-conf-list");
    if (el2) el2.innerHTML = `<div style="color:var(--rose);font-size:11.5px">Erro: ${escapeHtml(e.message)}</div>`;
  }
}
window.agCarregarConfirmados = agCarregarConfirmados;

const _REC_INDEF = ["Semanal","Quinzenal","Mensal","Anual"];

// Retorna todas as datas (YYYY-MM-DD) de ocorrências do evento no mês
function _ocorrenciasNoMes(r, mes) {
  if (!r.data) return [];
  const [y, m] = mes.split("-").map(Number);
  const p1  = `${mes}-01`;
  const pu  = `${mes}-${String(new Date(y, m, 0).getDate()).padStart(2,"0")}`;
  if (r.data > pu) return [];
  const fim = r.data_encerramento || "9999-12-31";
  if (fim < p1) return [];
  const base = new Date(r.data + "T12:00:00");
  const ini  = new Date(p1  + "T12:00:00");
  const end  = new Date(Math.min(new Date(pu + "T12:00:00"), new Date(fim + "T12:00:00")));
  const rec  = r.recorrencia;
  const datas = [];
  let cursor = new Date(base);
  if (rec === "Semanal" || rec === "Quinzenal") {
    const step = rec === "Semanal" ? 7 : 14;
    const diff = Math.round((ini - base) / 86400000);
    if (diff > 0) cursor = new Date(base.getTime() + Math.ceil(diff / step) * step * 86400000);
    while (cursor <= end) {
      datas.push(cursor.toISOString().split("T")[0]);
      cursor = new Date(cursor.getTime() + step * 86400000);
    }
  } else if (rec === "Mensal") {
    while (cursor < ini) { cursor = new Date(cursor); cursor.setMonth(cursor.getMonth() + 1); }
    while (cursor <= end) {
      datas.push(cursor.toISOString().split("T")[0]);
      cursor = new Date(cursor); cursor.setMonth(cursor.getMonth() + 1);
    }
  } else if (rec === "Anual") {
    while (cursor < ini) { cursor = new Date(cursor); cursor.setFullYear(cursor.getFullYear() + 1); }
    if (cursor <= end) datas.push(cursor.toISOString().split("T")[0]);
  }
  return datas;
}

function _agRenderConfirmados() {
  const el = document.getElementById("ag-conf-list");
  if (!el) return;
  const _hoje = new Date();
  const _mesCorrente = `${_hoje.getFullYear()}-${String(_hoje.getMonth()+1).padStart(2,"0")}`;

  // Meses com eventos + próximos 12 meses se há recorrentes
  const temRecorrente = _agConfRows.some(r => _REC_INDEF.includes(r.recorrencia));
  const mesesSet = new Set(_agConfRows.map(r => r.data ? r.data.slice(0,7) : "").filter(Boolean));
  if (temRecorrente) {
    for (let i = 0; i <= 11; i++) {
      const d = new Date(_hoje.getFullYear(), _hoje.getMonth() + i, 1);
      mesesSet.add(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`);
    }
  }
  const meses = [...mesesSet].sort().reverse();
  const nomeMesAbrev = m => ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"][parseInt(m.split("-")[1])-1];

  // Anos disponíveis
  const anos = [...new Set(meses.map(m => m.slice(0,4)))].sort();
  if (!_agConfAnoSalvo || !anos.includes(_agConfAnoSalvo)) {
    _agConfAnoSalvo = _agConfMesSalvo ? _agConfMesSalvo.slice(0,4) : _mesCorrente.slice(0,4);
    if (!anos.includes(_agConfAnoSalvo)) _agConfAnoSalvo = anos[anos.length - 1] || _mesCorrente.slice(0,4);
  }
  const anoSel    = _agConfAnoSalvo;
  const idxAno    = anos.indexOf(anoSel);
  const isPrimeiro = idxAno <= 0;
  const isUltimo   = idxAno >= anos.length - 1;

  // Meses do ano selecionado
  const mesesDoAno = meses.filter(m => m.startsWith(anoSel)).sort();

  // Mês selecionado (só válido se pertence ao ano)
  const mesSel  = (_agConfMesSalvo && _agConfMesSalvo.startsWith(anoSel)) ? _agConfMesSalvo : "";
  const tipoSel = _agConfTipoSalvo;

  // Filtragem por ano ou mês específico
  const rowsMes = _agConfRows.flatMap(r => {
    if (!r.data) return [];
    const dataMes = r.data.slice(0,7);
    if (mesSel) {
      if (dataMes === mesSel) return [r];
      if (!_REC_INDEF.includes(r.recorrencia)) return [];
      return _ocorrenciasNoMes(r, mesSel).map(d => ({ ...r, data: d, _expanded: true }));
    } else {
      if (dataMes.startsWith(anoSel)) return [r];
      if (!_REC_INDEF.includes(r.recorrencia)) return [];
      return mesesDoAno.flatMap(m => _ocorrenciasNoMes(r, m).map(d => ({ ...r, data: d, _expanded: true })));
    }
  });

  // Deduplicar: se mesmo (titulo+data+hora_inicio), preferir entrada direta sobre expansão
  const _dedupMap = new Map();
  for (const r of rowsMes) {
    const k = `${r.titulo}||${r.data}||${r.hora_inicio||""}`;
    const ex = _dedupMap.get(k);
    if (!ex || (ex._expanded && !r._expanded)) _dedupMap.set(k, r);
  }
  const rowsDedup = [..._dedupMap.values()];

  const rowsFiltrados = tipoSel ? rowsDedup.filter(r => r.tipo === tipoSel) : rowsDedup;

  // Sort
  const _cmpVal = (r, col) => {
    if (col === "data")            return r.data || "";
    if (col === "titulo")          return (r.titulo || "").toLowerCase();
    if (col === "hora_inicio")     return r.hora_inicio || "";
    if (col === "espaco")          return (r.espaco || "").toLowerCase();
    if (col === "solicitante_txt") return (r.solicitante_txt || "").toLowerCase();
    return "";
  };
  const rows = [...rowsFiltrados].sort((a, b) => {
    const va = _cmpVal(a, _agConfSortCol), vb = _cmpVal(b, _agConfSortCol);
    return _agConfSortDir === "asc" ? va.localeCompare(vb, "pt") : vb.localeCompare(va, "pt");
  });

  const tiposNoMes = typeof AG_TIPOS_COR !== "undefined" ? Object.keys(AG_TIPOS_COR) : [];

  if (!_agConfRows.length) {
    el.innerHTML = `<div style="text-align:center;padding:32px 0;color:var(--tx3)"><div style="font-size:28px;margin-bottom:8px">📭</div><div style="font-size:12px">Nenhum agendamento confirmado</div></div>`;
    return;
  }

  const _btnAno = (dir, disabled) => `<button onclick="_agConfSetAno('${dir}')" ${disabled?"disabled":""} style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:6px;border:1px solid var(--bd2);background:transparent;color:var(--tx2);font-size:16px;cursor:${disabled?"not-allowed":"pointer"};opacity:${disabled?".3":"1"};transition:all .15s;line-height:1" onmouseover="if(!this.disabled)this.style.background='var(--bg-hover)'" onmouseout="this.style.background='transparent'">${dir==="prev"?"←":"→"}</button>`;

  const termoBadge = st => {
    if (st === "aceito")     return `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:12px;font-size:9.5px;font-weight:700;background:rgba(42,158,82,.12);color:var(--gr);border:1px solid rgba(42,158,82,.3)">✅ Termo aceito</span>`;
    if (st === "aguardando") return `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:12px;font-size:9.5px;font-weight:700;background:rgba(176,125,16,.10);color:#b07d10;border:1px solid rgba(176,125,16,.25)">⏳ Aguardando termo</span>`;
    return `<span style="padding:2px 8px;border-radius:12px;font-size:9.5px;background:var(--bg-surface);color:var(--tx3);border:1px solid var(--bd1)">—</span>`;
  };
  const fmtD = d => { if(!d)return"—"; const[y,m,dia]=String(d).slice(0,10).split("-"); return`${dia}/${m}/${y}`; };
  const fmtH = h => h ? String(h).slice(0,5) : "";

  const _chip = (label, onclick, ativo, cor) => {
    const bd  = ativo ? (cor||"var(--teal)") : "var(--bd2)";
    const bg  = ativo ? (cor ? cor+"20" : "rgba(42,181,192,.12)") : "var(--bg-card)";
    const tx  = ativo ? (cor||"var(--teal)") : "var(--tx2)";
    return `<button onclick="${onclick}" style="padding:3px 11px;border-radius:5px;font-size:11px;font-weight:600;cursor:pointer;border:1.5px solid ${bd};background:${bg};color:${tx};transition:all .12s">${label}</button>`;
  };

  el.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:10px">
        ${_btnAno("prev", isPrimeiro)}
        <span style="font-size:22px;font-weight:700;color:var(--tx1);letter-spacing:-.5px;font-variant-numeric:tabular-nums">${anoSel}</span>
        ${_btnAno("next", isUltimo)}
      </div>
      <span style="font-size:10px;color:var(--tx3)">${rows.length} confirmado${rows.length!==1?"s":""} neste período</span>
    </div>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
      <span style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);white-space:nowrap;margin-right:2px">Mês</span>
      ${_chip("Todos","_agConfSetMes('')",!mesSel,null)}
      ${mesesDoAno.map(m => _chip(nomeMesAbrev(m),`_agConfSetMes('${m}')`,mesSel===m,null)).join("")}
    </div>
    <div style="height:1px;background:var(--bd1);margin-bottom:8px"></div>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      <span style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);white-space:nowrap;margin-right:2px">Tipo</span>
      ${_chip("Todos","_agConfSetTipo('')",!tipoSel,null)}
      ${tiposNoMes.map(t => {
        const cor = (typeof AG_TIPOS_COR !== "undefined" && AG_TIPOS_COR[t]) || "#6b7280";
        return _chip(escapeHtml(t),`_agConfSetTipo('${escapeHtmlAttr(t)}')`,tipoSel===t,cor);
      }).join("")}
    </div>
    ${rows.length ? `
    <div style="overflow-x:auto">
      <table style="width:100%;border-collapse:collapse;font-size:11.5px">
        <thead>
          <tr style="background:var(--bg-surface);border-bottom:2px solid var(--teal)">
            ${[["titulo","Título"],["data","Data"],["hora_inicio","Horário"],["espaco","Espaço"],["solicitante_txt","Responsável"]].map(([col,lbl]) => {
              const ativo = _agConfSortCol === col;
              const seta  = ativo ? (_agConfSortDir === "asc" ? " ↑" : " ↓") : "";
              return `<th onclick="_agConfSetSort('${col}')" style="position:sticky;top:0;z-index:2;background:var(--bg-surface);text-align:left;padding:9px 10px;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:${ativo?"var(--teal)":"var(--tx1)"};font-weight:700;cursor:pointer;user-select:none;white-space:nowrap;box-shadow:0 1px 0 var(--teal)">${lbl}${seta}</th>`;
            }).join("")}
            <th style="position:sticky;top:0;z-index:2;background:var(--bg-surface);text-align:left;padding:9px 10px;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--tx1);font-weight:700;box-shadow:0 1px 0 var(--teal)">Visibilidade</th>
            <th style="position:sticky;top:0;z-index:2;background:var(--bg-surface);text-align:left;padding:9px 10px;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--tx1);font-weight:700;box-shadow:0 1px 0 var(--teal)">Termo</th>
            <th style="position:sticky;top:0;z-index:2;background:var(--bg-surface);padding:9px 10px;width:40px;box-shadow:0 1px 0 var(--teal)"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(r => `
            <tr style="border-bottom:1px solid var(--bd1);transition:background .1s${r.destaque?';background:rgba(217,119,6,.04)':''}" onmouseover="this.style.background='${r.destaque?'rgba(217,119,6,.08)':'var(--bg-hover)'}'" onmouseout="this.style.background='${r.destaque?'rgba(217,119,6,.04)':''}'">
              <td style="padding:8px 10px 8px ${r.destaque?'8px':'10px'};color:var(--tx1);font-weight:600;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-left:3px solid ${r.destaque?'#d97706':'transparent'}">${r.destaque?'<span style="color:#d97706;margin-right:4px;font-size:11px">★</span>':''}${escapeHtml(r.titulo||"—")}</td>
              <td style="padding:8px 10px;color:var(--tx2);white-space:nowrap">${fmtD(r.data)}${r.data_encerramento && r.data_encerramento !== r.data ? `<span style="color:var(--tx3)"> → </span>${fmtD(r.data_encerramento)}` : ""}</td>
              <td style="padding:8px 10px;color:var(--tx2);white-space:nowrap">${fmtH(r.hora_inicio)}${r.hora_fim?" → "+fmtH(r.hora_fim):""}</td>
              <td style="padding:8px 10px;color:var(--tx2);max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(r.espaco||"—")}</td>
              <td style="padding:8px 10px;color:var(--tx2);max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(r.solicitante_txt||"—")}</td>
              <td style="padding:8px 10px">
                <span onclick="agToggleVisibilidade('${r.id}',this)" data-vis="${r.visibilidade||'publica'}"
                  style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:12px;font-size:9.5px;font-weight:700;cursor:pointer;transition:all .15s;${(r.visibilidade||'publica')==='interna'?"background:rgba(74,156,245,.12);color:var(--sky);border:1px solid rgba(74,156,245,.3)":"background:rgba(58,170,92,.1);color:var(--gr);border:1px solid rgba(58,170,92,.3)"}">
                  ${(r.visibilidade||'publica')==='interna'?"🔒 Interna":"🌐 Pública"}
                </span>
              </td>
              <td style="padding:8px 10px">${termoBadge(r.status_termo)}</td>
              <td style="padding:8px 6px;position:relative">
                <button onclick="agConfKebab(this,'${r.id}')" style="padding:3px 7px;border-radius:4px;border:1px solid var(--bd1);background:var(--bg-card);color:var(--tx2);font-size:13px;cursor:pointer;line-height:1">⋯</button>
              </td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>` : `<div style="text-align:center;padding:24px 0;color:var(--tx3);font-size:12px">Nenhum evento neste período.</div>`}`;
}
window._agRenderConfirmados = _agRenderConfirmados;

function _agConfSetAno(dir) {
  const temRecorrente = _agConfRows.some(r => _REC_INDEF.includes(r.recorrencia));
  const _hoje = new Date();
  const mesesSet = new Set(_agConfRows.map(r => r.data ? r.data.slice(0,7) : "").filter(Boolean));
  if (temRecorrente) {
    for (let i = 0; i <= 11; i++) {
      const d = new Date(_hoje.getFullYear(), _hoje.getMonth() + i, 1);
      mesesSet.add(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`);
    }
  }
  const anos = [...new Set([...mesesSet].map(m => m.slice(0,4)))].sort();
  const idx = anos.indexOf(_agConfAnoSalvo);
  const newIdx = dir === "prev" ? idx - 1 : idx + 1;
  if (newIdx < 0 || newIdx >= anos.length) return;
  _agConfAnoSalvo = anos[newIdx];
  _agConfMesSalvo = "";
  _agRenderConfirmados();
}
window._agConfSetAno = _agConfSetAno;

function _agConfSetMes(mes) {
  _agConfMesSalvo = mes;
  _agRenderConfirmados();
}
window._agConfSetMes = _agConfSetMes;

function _agConfSetTipo(tipo) {
  _agConfTipoSalvo = tipo;
  _agRenderConfirmados();
}
window._agConfSetTipo = _agConfSetTipo;

function _agConfSetSort(col) {
  if (_agConfSortCol === col) {
    _agConfSortDir = _agConfSortDir === "asc" ? "desc" : "asc";
  } else {
    _agConfSortCol = col;
    _agConfSortDir = col === "data" ? "asc" : "asc";
  }
  _agRenderConfirmados();
}
window._agConfSetSort = _agConfSetSort;

async function agToggleVisibilidade(id, el) {
  const atual = el.dataset.vis || "publica";
  const nova  = atual === "interna" ? "publica" : "interna";
  try {
    const res = await fetch(`${apiBaseUrl()}/rest/v1/agenda?id=eq.${id}`, {
      method: "PATCH",
      headers: { ...apiHeaders(), "Content-Type": "application/json", "Prefer": "return=minimal" },
      body: JSON.stringify({ visibilidade: nova }),
    });
    if (!res.ok) throw new Error(await res.text());
    el.dataset.vis = nova;
    el.textContent = nova === "interna" ? "🔒 Interna" : "🌐 Pública";
    el.style.background    = nova === "interna" ? "rgba(74,156,245,.12)" : "rgba(58,170,92,.1)";
    el.style.color         = nova === "interna" ? "var(--sky)"           : "var(--gr)";
    el.style.borderColor   = nova === "interna" ? "rgba(74,156,245,.3)"  : "rgba(58,170,92,.3)";
    const row = _agConfRows.find(r => r.id === id);
    if (row) row.visibilidade = nova;
  } catch(e) { T("Erro", e.message); }
}
window.agToggleVisibilidade = agToggleVisibilidade;

function agConfKebab(btn, id) {
  document.querySelectorAll(".ag-kebab-menu").forEach(m => m.remove());
  const r = _agConfRows.find(x => x.id === id);
  const rect = btn.getBoundingClientRect();
  const menu = document.createElement("div");
  menu.className = "ag-kebab-menu";
  menu.style.cssText = `position:fixed;top:${rect.bottom + 4}px;right:${window.innerWidth - rect.right}px;z-index:9999;background:var(--bg-card);border:1px solid var(--bd2);border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.15);min-width:190px;overflow:hidden`;
  const rJson = JSON.stringify(r||{}).replace(/'/g,"&#39;");
  menu.innerHTML = `
    <button onclick='agAbrirForm(JSON.parse(this.dataset.r))' data-r='${rJson}' style="display:flex;align-items:center;gap:8px;width:100%;padding:9px 14px;border:none;background:transparent;color:var(--tx1);font-size:12px;cursor:pointer;text-align:left" onmouseover="this.style.background='var(--bg2)'" onmouseout="this.style.background='transparent'">
      ✏️ Editar
    </button>
    <button onclick='agReenviarTermoConf("${id}")' style="display:flex;align-items:center;gap:8px;width:100%;padding:9px 14px;border:none;background:transparent;color:var(--tx1);font-size:12px;cursor:pointer;text-align:left" onmouseover="this.style.background='var(--bg2)'" onmouseout="this.style.background='transparent'">
      📲 Reenviar Termo
    </button>
    <div style="height:1px;background:var(--bd1);margin:0 10px"></div>
    <button onclick='agExcluirSolicitacao("${id}")' style="display:flex;align-items:center;gap:8px;width:100%;padding:9px 14px;border:none;background:transparent;color:var(--rose);font-size:12px;cursor:pointer;text-align:left" onmouseover="this.style.background='rgba(224,85,85,.08)'" onmouseout="this.style.background='transparent'">
      🗑 Excluir
    </button>`;
  document.body.appendChild(menu);
  const close = e => { if (!menu.contains(e.target) && e.target !== btn) { menu.remove(); document.removeEventListener("click", close); } };
  setTimeout(() => document.addEventListener("click", close), 0);
}
window.agConfKebab = agConfKebab;

async function agReenviarTermoConf(id) {
  document.querySelectorAll(".ag-kebab-menu").forEach(m => m.remove());
  let r = _agConfRows.find(x => x.id === id);
  if (!r) return;

  let token = r.token_termo;
  try {
    // RPC SECURITY DEFINER: garante INSERT em agenda_termo_aceites (RLS bloqueia insert direto)
    const rpcRes = await fetch(`${apiBaseUrl()}/rest/v1/rpc/reenviar_termo`, {
      method: "POST",
      headers: { ...apiHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ p_agenda_id: id }),
    });
    const rpcData = await rpcRes.json();
    if (!rpcData.ok) throw new Error(rpcData.erro || "Erro ao gerar link do termo.");
    token = rpcData.token;
    const idx = _agConfRows.findIndex(x => x.id === id);
    if (idx !== -1) _agConfRows[idx] = { ..._agConfRows[idx], token_termo: token };
    r = { ...r, token_termo: token };
  } catch(e) {
    T("Erro ao gerar termo", e.message);
    return;
  }

  const _tel = r?.solicitante_tel || r?.telefone;
  const nome  = (r.solicitante_txt || "").split(" ")[0] || "";
  const fmtD  = s => { if (!s) return ""; const [y,m,d] = String(s).slice(0,10).split("-"); return `${d}/${m}/${y}`; };
  const msg = `Olá${nome ? `, ${nome}` : ""}! Segue novamente o link do *Termo de Compromisso e Responsabilidade* referente ao seu agendamento:\n\n`
    + `📋 *${r.titulo || "Agendamento"}*\n`
    + (r.data ? `📅 ${fmtD(r.data)}\n` : "")
    + (r.espaco ? `📍 ${r.espaco}\n` : "")
    + (r.protocolo ? `🔖 Protocolo: ${r.protocolo}\n` : "")
    + `\n📄 *Termo de Compromisso:*\nhttps://sipen.com.br/termo?t=${token}\n\n⚠️ *Atenção:* o agendamento só é concluído após a leitura e assinatura do Termo de Compromisso e Responsabilidade.\n\n_Por favor, acesse o link acima e assine para confirmar o uso do espaço._`;
  if (typeof WA !== "undefined" && _tel) {
    WA.send({ para: _tel, nome: r.solicitante_txt || "Solicitante", mensagem: msg, modulo: "AGENDA", origem_id: id });
    T("Termo reenviado", `Link enviado para ${_tel}.`);
  } else {
    const link = `https://sipen.com.br/termo?t=${r.token_termo}`;
    navigator.clipboard?.writeText(link).catch(()=>{});
    T("Link copiado", "Link do termo copiado para a área de transferência.");
  }
}
window.agReenviarTermoConf = agReenviarTermoConf;

function agSolKebab(btn, id) {
  document.querySelectorAll(".ag-kebab-menu").forEach(m => m.remove());
  const r = _agSolRows.find(x => x.id === id);
  const temTermo = r?.token_termo && (r?.solicitante_tel || r?.telefone);
  const rect = btn.getBoundingClientRect();
  const menu = document.createElement("div");
  menu.className = "ag-kebab-menu";
  menu.style.cssText = `position:fixed;top:${rect.bottom + 4}px;right:${window.innerWidth - rect.right}px;z-index:9999;background:var(--bg-card);border:1px solid var(--bd2);border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.15);min-width:180px;overflow:hidden`;
  const rJson = JSON.stringify(r||{}).replace(/'/g,"&#39;");
  menu.innerHTML = `
    <button onclick='agAbrirForm(JSON.parse(this.dataset.r))' data-r='${rJson}' style="display:flex;align-items:center;gap:8px;width:100%;padding:9px 14px;border:none;background:transparent;color:var(--tx1);font-size:12px;cursor:pointer;text-align:left" onmouseover="this.style.background='var(--bg2)'" onmouseout="this.style.background='transparent'">
      ✏️ Editar
    </button>
    ${temTermo ? `
    <button onclick='agReenviarTermo("${id}")' style="display:flex;align-items:center;gap:8px;width:100%;padding:9px 14px;border:none;background:transparent;color:var(--tx1);font-size:12px;cursor:pointer;text-align:left" onmouseover="this.style.background='var(--bg2)'" onmouseout="this.style.background='transparent'">
      📲 Reenviar Termo
    </button>` : ""}
    <div style="height:1px;background:var(--bd1);margin:0 10px"></div>
    <button onclick='agExcluirSolicitacao("${id}")' style="display:flex;align-items:center;gap:8px;width:100%;padding:9px 14px;border:none;background:transparent;color:var(--rose);font-size:12px;cursor:pointer;text-align:left" onmouseover="this.style.background='rgba(224,85,85,.08)'" onmouseout="this.style.background='transparent'">
      🗑 Excluir
    </button>`;
  document.body.appendChild(menu);
  const close = e => { if (!menu.contains(e.target) && e.target !== btn) { menu.remove(); document.removeEventListener("click", close); } };
  setTimeout(() => document.addEventListener("click", close), 0);
}
window.agSolKebab = agSolKebab;

function agReenviarTermo(id) {
  document.querySelectorAll(".ag-kebab-menu").forEach(m => m.remove());
  const r = _agSolRows.find(x => x.id === id);
  const _tel = r?.solicitante_tel || r?.telefone;
  if (!r?.token_termo || !_tel) return T("Sem dados", "Telefone ou link do termo não disponível.");
  const nome  = (r.solicitante_txt || "").split(" ")[0] || "";
  const fmtD  = s => { if (!s) return ""; const [y,m,d] = String(s).slice(0,10).split("-"); return `${d}/${m}/${y}`; };
  const msg = `Olá${nome ? `, ${nome}` : ""}! Segue novamente o link do *Termo de Compromisso e Responsabilidade* referente ao seu agendamento:\n\n`
    + `📋 *${r.titulo || "Agendamento"}*\n`
    + (r.data ? `📅 ${fmtD(r.data)}\n` : "")
    + (r.espaco ? `📍 ${r.espaco}\n` : "")
    + (r.protocolo ? `🔖 Protocolo: ${r.protocolo}\n` : "")
    + `\n📄 *Termo de Compromisso:*\nhttps://sipen.com.br/termo?t=${r.token_termo}\n\n⚠️ *Atenção:* o agendamento só é concluído após a leitura e assinatura do Termo de Compromisso e Responsabilidade. O evento somente aparecerá na agenda pública da igreja após a aceitação do termo.\n\n_Por favor, acesse o link acima e assine para confirmar o uso do espaço._`;
  if (typeof WA !== "undefined") {
    WA.send({ para: _tel, nome: r.solicitante_txt || "Solicitante", mensagem: msg, modulo: "AGENDA", origem_id: id });
  } else {
    const tel = _tel.replace(/\D/g, "");
    window.open(`https://wa.me/55${tel}?text=${encodeURIComponent(msg)}`, "_blank");
  }
  T("Termo reenviado", `Link enviado para ${_tel}.`);
}
window.agReenviarTermo = agReenviarTermo;

async function agExcluirSolicitacao(id) {
  document.querySelectorAll(".ag-kebab-menu").forEach(m => m.remove());
  const r = _agSolRows.find(x => x.id === id);
  const label = r?.titulo ? `"${r.titulo}"` : "esta solicitação";
  if (!confirm(`Excluir ${label}? Esta ação não pode ser desfeita.`)) return;
  try {
    const res = await fetch(`${apiBaseUrl()}/rest/v1/agenda?id=eq.${id}`, {
      method: "PATCH",
      headers: { ...apiHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    });
    if (!res.ok) throw new Error(await res.text());
    _agSolRows = _agSolRows.filter(x => x.id !== id);
    _agKpiSol(_agSolRows);
    _agRenderSolTabela();
    T("Excluído", `${label} foi removida.`);
  } catch(e) { T("Erro ao excluir", e.message); }
}
window.agExcluirSolicitacao = agExcluirSolicitacao;

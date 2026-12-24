/* ═══════════════════════════════════════════════════════════════
   SIPEN — Relatórios Anuais de Ministérios (gestão interna)
   Secretaria: gerar links, revisar, aprovar, exportar
═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── Helpers ────────────────────────────────────────────────── */
  function _api() { return typeof apiBaseUrl === 'function' ? apiBaseUrl() : ''; }
  function _hdr(x) { return typeof apiHeaders === 'function' ? apiHeaders(x || {}) : {}; }
  function _root() { return document.getElementById('rel-min-root'); }
  function _esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function _fmt(d) {
    if (!d) return '—';
    const [y,m,dia] = String(d).slice(0,10).split('-');
    return `${dia}/${m}/${y}`;
  }
  function _podeGestao() {
    const p = USUARIO_ATUAL?.perfil || '';
    return ['ADMINISTRADOR_GERAL','SUPERVISOR','SECRETARIA'].includes(p);
  }

  const STATUS_CFG = {
    rascunho:   { label:'Rascunho',           cor:'var(--amber)',  bg:'rgba(212,168,67,.12)' },
    enviado:    { label:'Aguardando revisão',  cor:'var(--acc)',    bg:'rgba(74,156,245,.12)' },
    em_revisao: { label:'Em revisão',          cor:'var(--rose)',   bg:'rgba(224,85,85,.12)'  },
    aprovado:   { label:'Aprovado',            cor:'var(--gr)',     bg:'rgba(58,170,92,.12)'  },
  };

  const ANO_ATUAL = new Date().getFullYear();

  /* ── Estado ─────────────────────────────────────────────────── */
  let _relatorios   = [];
  let _ministerios  = [];
  let _anoFiltro    = ANO_ATUAL;
  let _statusFiltro = '';
  let _detalheId    = null;

  /* ── Carrega dados ──────────────────────────────────────────── */
  async function _carregar() {
    const root = _root();
    if (!root) return;
    root.innerHTML = `<div style="padding:32px;text-align:center;color:var(--tx3)">Carregando...</div>`;

    const [resRel, resMin] = await Promise.all([
      fetch(
        `${_api()}/rest/v1/relatorio_ministerio?ano=eq.${_anoFiltro}${_statusFiltro ? '&status=eq.'+_statusFiltro : ''}&select=*,ministerios(id,nome,tipo_relatorio)&order=created_at.desc`,
        { headers: _hdr() }
      ),
      fetch(
        `${_api()}/rest/v1/ministerios?ativo=eq.true&select=id,nome,tipo_relatorio&order=nome.asc`,
        { headers: _hdr() }
      ),
    ]);

    _relatorios  = resRel.ok  ? await resRel.json()  : [];
    _ministerios = resMin.ok ? await resMin.json() : [];

    _renderLista();
  }

  /* ── Lista ──────────────────────────────────────────────────── */
  function _renderLista() {
    const root = _root();
    if (!root) return;

    const anos = [ANO_ATUAL, ANO_ATUAL-1, ANO_ATUAL-2];

    const rows = _relatorios.map(r => {
      const st  = STATUS_CFG[r.status] || STATUS_CFG.rascunho;
      const min = r.ministerios;
      return `
        <tr>
          <td>${_esc(min?.nome || '—')}</td>
          <td>${r.ano}</td>
          <td><span style="background:${st.bg};color:${st.cor};padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600">${st.label}</span></td>
          <td style="color:var(--tx3);font-size:12px">${_fmt(r.updated_at)}</td>
          <td style="color:var(--tx3);font-size:12px">${r.lider_nome ? _esc(r.lider_nome) : '—'}</td>
          <td>
            <button class="tbt" onclick="_relMinAbrir('${r.id}')">Ver</button>
            ${r.status === 'rascunho' ? `<button class="tbt" onclick="_relMinCopiarLink('${r.token_acesso}')">Copiar link</button>` : ''}
            ${r.status === 'enviado'  ? `<button class="tbt" style="background:rgba(58,170,92,.15);color:var(--gr)" onclick="_relMinAbrir('${r.id}')">Revisar</button>` : ''}
          </td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--tx3);padding:24px">Nenhum relatório encontrado para ${_anoFiltro}.</td></tr>`;

    root.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:20px">
        <select class="flt" onchange="_relMinFiltroAno(this.value)" style="padding:7px 10px;border:1px solid var(--bd);border-radius:7px;background:var(--inp);color:var(--tx1)">
          ${anos.map(a=>`<option value="${a}" ${a===_anoFiltro?'selected':''}>${a}</option>`).join('')}
        </select>
        <select class="flt" onchange="_relMinFiltroStatus(this.value)" style="padding:7px 10px;border:1px solid var(--bd);border-radius:7px;background:var(--inp);color:var(--tx1)">
          <option value="">Todos os status</option>
          ${Object.entries(STATUS_CFG).map(([k,v])=>`<option value="${k}" ${k===_statusFiltro?'selected':''}>${v.label}</option>`).join('')}
        </select>
        <span style="flex:1"></span>
        ${_podeGestao() ? `<button class="tbt" onclick="_relMinGerarModal()" style="background:var(--acc);color:#fff">+ Gerar relatório</button>` : ''}
      </div>
      <div class="card" style="overflow:auto">
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="border-bottom:1px solid var(--bd)">
              <th style="text-align:left;padding:8px 10px;font-size:11px;color:var(--tx3)">Ministério</th>
              <th style="text-align:left;padding:8px 10px;font-size:11px;color:var(--tx3)">Ano</th>
              <th style="text-align:left;padding:8px 10px;font-size:11px;color:var(--tx3)">Status</th>
              <th style="text-align:left;padding:8px 10px;font-size:11px;color:var(--tx3)">Atualizado</th>
              <th style="text-align:left;padding:8px 10px;font-size:11px;color:var(--tx3)">Líder</th>
              <th style="padding:8px 10px"></th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  /* ── Modal: gerar novo relatório ────────────────────────────── */
  window._relMinGerarModal = function() {
    const opts = _ministerios.map(m => `<option value="${m.id}">${_esc(m.nome)}</option>`).join('');
    const anos = [ANO_ATUAL, ANO_ATUAL+1].map(a=>`<option value="${a}" ${a===ANO_ATUAL?'selected':''}>${a}</option>`).join('');

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'rel-min-modal';
    modal.innerHTML = `
      <div class="modal" style="max-width:420px">
        <div class="modal-hdr"><span>Gerar Relatório</span><button class="modal-close" onclick="document.getElementById('rel-min-modal').remove()">×</button></div>
        <div class="modal-body">
          <div class="campo"><label>Ministério</label>
            <select id="rm-ministerio" style="width:100%;padding:9px 12px;border:1px solid var(--inpbd);border-radius:8px;background:var(--inp);color:var(--tx1)">
              <option value="">Selecione...</option>${opts}
            </select>
          </div>
          <div class="campo"><label>Ano de referência</label>
            <select id="rm-ano" style="width:100%;padding:9px 12px;border:1px solid var(--inpbd);border-radius:8px;background:var(--inp);color:var(--tx1)">
              ${anos}
            </select>
          </div>
        </div>
        <div class="modal-ftr">
          <button class="btn btn-prim" onclick="_relMinGerar()">Gerar e copiar link</button>
          <button class="btn btn-sec" onclick="document.getElementById('rel-min-modal').remove()">Cancelar</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  };

  window._relMinGerar = async function() {
    const minId = document.getElementById('rm-ministerio').value;
    const ano   = parseInt(document.getElementById('rm-ano').value);
    if (!minId) { T('Atenção', 'Selecione um ministério.'); return; }

    try {
      const res = await fetch(
        `${_api()}/rest/v1/relatorio_ministerio`,
        { method:'POST', headers:_hdr({ 'Content-Type':'application/json', Prefer:'return=representation' }),
          body: JSON.stringify({ ministerio_id:minId, ano, status:'rascunho', criado_por: USUARIO_ATUAL?.pessoa_id||null })
        }
      );
      if (!res.ok) {
        const err = await res.text();
        if (err.includes('unique') || err.includes('duplicate')) {
          T('Já existe', `Já há um relatório para este ministério em ${ano}.`); return;
        }
        throw new Error(err);
      }
      const [novo] = await res.json();
      document.getElementById('rel-min-modal')?.remove();
      _copiarLink(novo.token_acesso);
      await _carregar();
    } catch(e) { T('Erro', e.message); }
  };

  function _copiarLink(token) {
    const url = `${location.origin}/relatorio-ministerio.html?token=${token}`;
    navigator.clipboard?.writeText(url).then(() => T('Link copiado', url))
      .catch(() => prompt('Copie o link:', url));
  }

  window._relMinCopiarLink = function(token) { _copiarLink(token); };

  /* ── Detalhe / revisão ──────────────────────────────────────── */
  window._relMinAbrir = function(id) {
    const r = _relatorios.find(x => x.id === id);
    if (!r) return;
    _detalheId = id;
    _renderDetalhe(r);
  };

  function _renderDetalhe(r) {
    const root = _root();
    if (!root) return;
    const st  = STATUS_CFG[r.status] || STATUS_CFG.rascunho;
    const c   = r.conteudo || {};

    // Resumo do conteúdo
    const secoes = Object.entries(c).map(([k,v]) => {
      if (typeof v !== 'object') return '';
      const campos = Object.entries(v)
        .filter(([fk]) => !Array.isArray(v[fk]))
        .map(([fk,fv]) => fv ? `<div style="margin-bottom:6px"><span style="font-size:11px;color:var(--tx3);text-transform:uppercase">${_esc(fk)}</span><div style="font-size:13px">${_esc(fv)}</div></div>` : '')
        .join('');
      return campos ? `<div style="margin-bottom:14px"><div style="font-weight:600;font-size:12px;text-transform:uppercase;color:var(--tx3);margin-bottom:6px">${_esc(k)}</div>${campos}</div>` : '';
    }).join('');

    root.innerHTML = `
      <div style="margin-bottom:16px">
        <button class="tbt" onclick="_carregar()">← Voltar</button>
      </div>
      <div class="card" style="margin-bottom:16px">
        <div class="ctit">${_esc(r.ministerios?.nome || '—')} — ${r.ano}
          <span style="background:${st.bg};color:${st.cor};padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;margin-left:8px">${st.label}</span>
        </div>
        <div style="font-size:12px;color:var(--tx3);margin-top:4px">
          Líder: ${_esc(r.lider_nome||'—')} · Enviado: ${_fmt(r.enviado_em)} · Atualizado: ${_fmt(r.updated_at)}
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <a href="/relatorio-ministerio.html?token=${r.token_acesso}" target="_blank" class="tbt">Abrir formulário</a>
          <button class="tbt" onclick="_relMinCopiarLink('${r.token_acesso}')">Copiar link</button>
          ${r.status === 'enviado' ? `
            <button class="tbt" style="background:rgba(58,170,92,.15);color:var(--gr)" onclick="_relMinAprovar('${r.id}')">Aprovar</button>
            <button class="tbt" style="background:rgba(224,85,85,.12);color:var(--rose)" onclick="_relMinDevolver('${r.id}')">Devolver para ajuste</button>
          ` : ''}
        </div>
      </div>
      <div class="card">
        <div class="ctit">Conteúdo preenchido</div>
        <div style="margin-top:12px">${secoes || '<div style="color:var(--tx3);font-size:13px">Nenhum conteúdo preenchido ainda.</div>'}</div>
      </div>
    `;
  }

  window._relMinAprovar = async function(id) {
    if (!confirm('Aprovar este relatório?')) return;
    try {
      await fetch(
        `${_api()}/rest/v1/relatorio_ministerio?id=eq.${id}`,
        { method:'PATCH', headers:_hdr({'Content-Type':'application/json',Prefer:'return=minimal'}),
          body: JSON.stringify({ status:'aprovado', aprovado_em:new Date().toISOString(), aprovado_por:USUARIO_ATUAL?.pessoa_id||null })
        }
      );
      T('Aprovado', 'Relatório aprovado com sucesso.');
      await _carregar();
    } catch(e) { T('Erro', e.message); }
  };

  window._relMinDevolver = async function(id) {
    const nota = prompt('Nota para o líder (motivo da devolução):');
    if (nota === null) return;
    try {
      await fetch(
        `${_api()}/rest/v1/relatorio_ministerio?id=eq.${id}`,
        { method:'PATCH', headers:_hdr({'Content-Type':'application/json',Prefer:'return=minimal'}),
          body: JSON.stringify({ status:'em_revisao', revisao_nota: nota })
        }
      );
      T('Devolvido', 'Relatório devolvido para ajuste.');
      await _carregar();
    } catch(e) { T('Erro', e.message); }
  };

  /* ── Filtros ────────────────────────────────────────────────── */
  window._relMinFiltroAno    = function(v) { _anoFiltro    = parseInt(v); _carregar(); };
  window._relMinFiltroStatus = function(v) { _statusFiltro = v;           _carregar(); };

  /* ── Ponto de entrada ───────────────────────────────────────── */
  window.relMinInit = function() { _carregar(); };

})();

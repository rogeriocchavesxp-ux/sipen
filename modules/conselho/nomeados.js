function _ns(s){return(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();}
/* ═══════════════════════════════════════════════════════════════
   SIPEN — Módulo Nomeações Anuais
   nomeados.js · v2.6
   Conselho e Governança — Central de Nomeações da IPPenha
═══════════════════════════════════════════════════════════════ */

(function () {

  /* ── Estado ───────────────────────────────────────────────── */

  let _rows      = [];
  let _anuais    = [];
  // Em dezembro, o exercício ativo padrão é o próximo ano (planejamento antecipado)
  let _anoAtivo  = (() => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); })();
  let _tabAtiva  = 'nomeacoes';
  let _minTipos  = null;
  let _filtro    = '';

  /* ── Estado da nova UI (Gestão de Nomeações) ─────────────── */
  let _tab2         = 'ministerios';
  let _nom2Pag      = 1;
  let _nom2Busca    = '';
  let _nom2FiltTipo = '';
  let _nom2FiltFn   = '';
  const _NOM2_POR_PAG = 10;

  /* ── Helpers ──────────────────────────────────────────────── */

  function _sp() {
    return `<span style="display:inline-block;width:11px;height:11px;border:2px solid var(--sky);border-top-color:transparent;border-radius:50%;animation:spin .8s linear infinite;vertical-align:middle;margin-right:6px"></span>`;
  }

  function _el(id) { return document.getElementById(id); }
  function _sv(id, v) { const e = _el(id); if (e) e.textContent = v; }

  function _nomalizarCargo(c) {
    return (c || '').toLowerCase()
      .normalize('NFD').replace(/\p{Diacritic}/gu, '');
  }

  /* ── Classificação dos registros ──────────────────────────── */

  function _classificar(r) {
    const clone = Object.assign({}, r);
    if (!clone.area) clone.area = r.orgao;

    // nivel é a fonte autoritativa — deriva tipo_nomeacao/funcao_lider dele
    if (r.nivel) {
      const GOV = ['presidente','vice_presidente','secretario','tesoureiro'];
      if (GOV.includes(r.nivel)) {
        clone.tipo_nomeacao = 'governo';
      } else if (['supervisor','coordenador','lider_area'].includes(r.nivel)) {
        clone.tipo_nomeacao = 'lider';
        clone.funcao_lider  = r.nivel;
      } else {
        clone.tipo_nomeacao = 'membro';
        clone.tipo_membro   = r.orgao_tipo || 'ministerio';
      }
      return clone;
    }

    // Legado: tipo_nomeacao já preenchido no banco
    if (r.tipo_nomeacao) return clone;

    const cargo   = _nomalizarCargo(r.cargo);
    const orgTipo = r.orgao_tipo || '';

    // Governo/Sociedade sem nivel → modelo de diretoria
    if (['governo','sociedade'].includes(orgTipo)) {
      clone.tipo_nomeacao = 'governo';
      if (/vice.?presidente/.test(cargo))   clone.nivel = 'vice_presidente';
      else if (/presidente/.test(cargo))    clone.nivel = 'presidente';
      else if (/tesourei/.test(cargo))      clone.nivel = 'tesoureiro';
      else if (/secretar/.test(cargo))      clone.nivel = 'secretario';
      else                                  clone.nivel = 'presidente';
      return clone;
    }

    // Ministério/Comissão/Grupo → modelo de liderança ministerial
    if (/supervisor|supervisao|pastor supervisor/.test(cargo) || cargo === 'pastor') {
      clone.tipo_nomeacao = 'lider';
      clone.funcao_lider  = 'supervisor';
    } else if (/^coordena|^responsavel|^gestao/.test(cargo)) {
      clone.tipo_nomeacao = 'lider';
      clone.funcao_lider  = 'coordenador';
    } else if (/^lider|^lideranca|^regente/.test(cargo)) {
      clone.tipo_nomeacao = 'lider';
      clone.funcao_lider  = 'lider_area';
    } else if (orgTipo === 'ministerio') {
      clone.tipo_nomeacao = 'membro';
      clone.tipo_membro   = 'ministerio';
    } else {
      clone.tipo_nomeacao = 'outro';
      clone.tipo_membro   = orgTipo;
    }

    return clone;
  }

  async function _carregarMinTipos() {
    if (_minTipos) return _minTipos;
    try {
      const r = await fetch(`${apiBaseUrl()}/rest/v1/ministerios?select=nome,tipo`, { headers: apiHeaders() });
      const lista = r.ok ? await r.json() : [];
      _minTipos = {};
      lista.forEach(m => { if (m.nome) _minTipos[m.nome.toUpperCase()] = m.tipo || 'OUTRO'; });
    } catch { _minTipos = {}; }
    return _minTipos;
  }

  /* ── Carregamento de dados ────────────────────────────────── */

  function _emDetView() {
    const det = _el('nom2-min-det');
    return det && det.style.display !== 'none' && det.innerHTML.trim() !== '';
  }

  async function carregarNomeados() {
    const container = _el('nom-main-container');
    if (!container) return;
    if (!_emDetView()) {
      container.innerHTML = `<div style="padding:32px;text-align:center;color:var(--tx3)">${_sp()}Carregando nomeações…</div>`;
    }

    try {
      // Tenta buscar com filtro de ano; fallback sem filtro
      let url = `${apiBaseUrl()}/rest/v1/nomeados?deleted_at=is.null&order=orgao.asc,nome.asc&limit=2000`;
      try {
        const r = await fetch(url + `&ano=eq.${_anoAtivo}`, { headers: apiHeaders() });
        if (r.ok) {
          const data = await r.json();
          if (data.length > 0) {
            _rows = data.map(_classificar);
          } else {
            // Nenhum dado para esse ano — tenta sem filtro de ano
            const r2 = await fetch(url, { headers: apiHeaders() });
            _rows = r2.ok ? (await r2.json()).map(_classificar) : [];
          }
        } else {
          // Coluna ano pode não existir ainda
          const r2 = await fetch(url, { headers: apiHeaders() });
          _rows = r2.ok ? (await r2.json()).map(_classificar) : [];
        }
      } catch {
        const r2 = await fetch(url, { headers: apiHeaders() });
        _rows = r2.ok ? (await r2.json()).map(_classificar) : [];
      }

      // Carrega nomeações anuais (tabela pode não existir ainda)
      try {
        const rA = await fetch(`${apiBaseUrl()}/rest/v1/nomeacoes_anuais?order=ano.desc&limit=20`, { headers: apiHeaders() });
        _anuais = rA.ok ? await rA.json() : [];
      } catch { _anuais = []; }

      if (!_emDetView()) {
        _popularFiltroAnos();
        _atualizarKpis();
        _atualizarKpis2();
        _renderTabAtiva2();
        _pubCarregar();
      }

    } catch (e) {
      container.innerHTML = `<div style="padding:24px;color:var(--rose);font-size:12px">Erro ao carregar: ${e.message}</div>`;
    }
  }

  function _popularFiltroAnos() {
    const sel = _el('nom-ano-sel');
    if (!sel) return;
    const anoAtual   = new Date().getFullYear();
    const anosAnuais = _anuais.map(a => a.ano);
    const anosRows   = [...new Set(_rows.map(r => r.ano).filter(Boolean))];
    const todos = [...new Set([anoAtual, anoAtual + 1, ...anosAnuais, ...anosRows])].sort((a,b) => b - a);
    sel.innerHTML = todos.map(a => `<option value="${a}">${a}</option>`).join('');
    sel.value = String(_anoAtivo);
    // #3: banner de alerta quando o exercício ativo não é o ano corrente
    _nom2AnoCheck();
  }

  function _atualizarKpis() {
    const rows    = _rows;
    const governo = rows.filter(r => r.tipo_nomeacao === 'governo');
    const lideres = rows.filter(r => r.tipo_nomeacao === 'lider');
    const membros = rows.filter(r => r.tipo_nomeacao === 'membro');
    const socs    = membros.filter(r => r.tipo_membro === 'sociedade');
    const mins    = membros.filter(r => r.tipo_membro === 'ministerio');

    _sv('nom-kpi-total',   rows.length);

    const realRows   = rows.filter(r => r.nome && r.nome !== '_confirmado_');
    const comId      = new Set(realRows.filter(r => r.pessoa_id).map(r => r.pessoa_id));
    const semId      = new Set(realRows.filter(r => !r.pessoa_id).map(r => (r.nome || '').trim().toLowerCase()));
    const totalPess  = comId.size + semId.size;
    const subEl = _el('nom-kpi-sub-total');
    if (subEl) subEl.textContent = totalPess ? `em ${totalPess} pessoas` : '';

    _sv('nom-kpi-lideres', governo.length + lideres.length);
    _sv('nom-kpi-membros', membros.length);
    _sv('nom-kpi-socs',    [...new Set(socs.map(r => r.orgao))].length);

    _sv('nom-kpi-sub-lideres',
      `${governo.length} diretores · ${lideres.filter(r=>r.funcao_lider==='supervisor').length} sup · ${lideres.filter(r=>r.funcao_lider==='coordenador').length} coord`
    );
    _sv('nom-kpi-sub-membros', `${mins.length} em ministérios · ${socs.length} em sociedades`);
  }

  /* ── Helpers visuais ─────────────────────────────────────── */

  function _initials(nome) {
    if (!nome) return '?';
    const parts = nome.trim().split(/\s+/);
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  const _CARGO_CHIPS = {
    'Presidente':     ['var(--sky)',    'var(--skybg)'],
    'Vice-Presidente':['var(--teal)',   'var(--tealbg)'],
    'Secretário':     ['var(--violet)', 'rgba(139,111,212,.12)'],
    'Tesoureiro':     ['var(--gold)',   'var(--goldbg)'],
    'Supervisor':     ['var(--rose)',   'rgba(208,104,104,.12)'],
    'Coordenador':    ['var(--sky)',    'var(--skybg)'],
    'Conselheiro':    ['var(--violet)', 'rgba(139,111,212,.12)'],
    'Líder de Área':  ['var(--teal)',   'var(--tealbg)'],
  };

  function _cargoChip(cargo) {
    if (!cargo) return '';
    const [color, bg] = _CARGO_CHIPS[cargo] || ['var(--tx3)', 'var(--bg-hover)'];
    return `<span class="nom-cargo-chip" style="color:${color};background:${bg}">${cargo}</span>`;
  }

  /* ── Bloco colapsável (card por órgão) ───────────────────── */

  function _bloco(uid, titulo, cor, _bg, pessoas, renderLinha, expanded = false) {
    const qtd  = pessoas.length;
    const rows = !qtd
      ? `<div class="nom-vazio">Nenhum registro.</div>`
      : pessoas.map(renderLinha).join('');
    return `
      <div class="nom-org-card">
        <div class="nom-org-hdr" onclick="nomToggle('${uid}')">
          <span class="nom-org-dot" style="background:${cor}"></span>
          <span class="nom-org-nome">${titulo}</span>
          <span class="nom-org-cnt">${qtd}</span>
          <span class="nom-org-chev" id="${uid}-chev" style="transform:${expanded ? 'rotate(90deg)' : ''}">›</span>
        </div>
        <div id="${uid}-body" class="nom-org-body" ${expanded ? '' : 'hidden'}>${rows}</div>
      </div>`;
  }

  function nomToggle(uid) {
    const body = _el(uid + '-body');
    const chev = _el(uid + '-chev');
    if (!body) return;
    const isHidden = body.hidden || body.style.display === 'none';
    body.hidden = !isHidden;
    body.style.display = '';
    if (chev) chev.style.transform = isHidden ? 'rotate(90deg)' : '';
  }

  /* ── Linhas de pessoa ─────────────────────────────────────── */

  function _linhaGov(r) {
    const NIVEL_LABEL = { presidente:'Presidente', vice_presidente:'Vice-Presidente', secretario:'Secretário', tesoureiro:'Tesoureiro' };
    const nivel = NIVEL_LABEL[r.nivel] || r.cargo || '';
    return `<div class="nom-pessoa-row" onclick="nomEditarRegistro('${r.id}')">
      <div class="nom-pessoa-av">${_initials(r.nome)}</div>
      <div class="nom-pessoa-info">
        <span class="nom-pessoa-nome">${nomePropio(r.nome) || '—'}</span>
        <span class="nom-pessoa-org">${nivel}</span>
      </div>
      ${_cargoChip(r.cargo)}
    </div>`;
  }

  function _linhaLider(r) {
    const area = r.area || r.orgao || '';
    const sub  = r.suborgao ? ` · ${r.suborgao}` : '';
    return `<div class="nom-pessoa-row" onclick="nomEditarRegistro('${r.id}')">
      <div class="nom-pessoa-av">${_initials(r.nome)}</div>
      <div class="nom-pessoa-info">
        <span class="nom-pessoa-nome">${nomePropio(r.nome) || '—'}</span>
        <span class="nom-pessoa-org">${area}${sub}</span>
      </div>
      ${_cargoChip(r.cargo)}
    </div>`;
  }

  function _linhaMembro(r) {
    const sub = r.suborgao ? ` · ${r.suborgao}` : '';
    return `<div class="nom-pessoa-row" onclick="nomEditarRegistro('${r.id}')">
      <div class="nom-pessoa-av">${_initials(r.nome)}</div>
      <div class="nom-pessoa-info">
        <span class="nom-pessoa-nome">${nomePropio(r.nome) || '—'}${sub ? `<span style="color:var(--tx3);font-size:10.5px"> ${sub}</span>` : ''}</span>
      </div>
      ${r.cargo ? `<span class="nom-cargo-chip" style="color:var(--tx3);background:var(--bg-hover)">${r.cargo}</span>` : ''}
    </div>`;
  }

  /* ── Cabeçalho de seção ──────────────────────────────────── */

  const _SEC_BG = {
    'var(--sky)':   'rgba(74,156,245,.1)',
    'var(--rose)':  'rgba(208,104,104,.1)',
    'var(--teal)':  'rgba(42,181,192,.1)',
    'var(--amber)': 'rgba(212,152,52,.1)',
    'var(--violet)':'rgba(139,111,212,.1)',
    'var(--gold)':  'rgba(212,168,67,.1)',
  };

  function _secHdr(ic, label, cor) {
    const bg = _SEC_BG[cor] || 'var(--bg-hover)';
    return `<div class="nom-sec-hdr">
      <span class="nom-sec-ic" style="background:${bg};color:${cor}">${ic}</span>
      <span class="nom-sec-ttl">${label}</span>
      <span style="flex:1;height:1px;background:var(--bd1)"></span>
    </div>`;
  }

  function _subHeader(label, cor) {
    return `<div class="nom-sub-hdr" style="color:${cor}">${label}</div>`;
  }

  /* ── Seção: GOVERNO / DIRETORIAS ─────────────────────────── */

  function _renderSecaoGoverno(rows) {
    const gov = rows.filter(r => r.tipo_nomeacao === 'governo');
    if (!gov.length) return '';

    const NIVEL_ORDER = ['presidente','vice_presidente','secretario','tesoureiro'];
    const byOrgao = {};
    gov.forEach(r => { (byOrgao[r.orgao || '—'] ||= []).push(r); });

    const cards = Object.keys(byOrgao).sort().map((orgao, idx) => {
      const sorted = [...byOrgao[orgao]].sort((a, b) => {
        const ia = NIVEL_ORDER.indexOf(a.nivel || 'presidente');
        const ib = NIVEL_ORDER.indexOf(b.nivel || 'presidente');
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
      return _bloco(`nom-gov-${idx}`, orgao, 'var(--sky)', '', sorted, _linhaGov, true);
    }).join('');

    return `<div class="nom-org-grid">${cards}</div>`;
  }

  /* ── Seção: LÍDERES (ministérios/comissões) ───────────────── */

  function _renderSecaoLideres(rows) {
    const lideres = rows.filter(r => r.tipo_nomeacao === 'lider');
    if (!lideres.length) return `<p class="nom-vazio">Nenhum líder cadastrado para este ano.</p>`;

    return `<div class="nom-org-grid">
      ${_bloco('nom-sup',   'Supervisores',    'var(--rose)',   '', lideres.filter(r => r.funcao_lider === 'supervisor'),  _linhaLider)}
      ${_bloco('nom-coord', 'Coordenadores',   'var(--sky)',    '', lideres.filter(r => r.funcao_lider === 'coordenador'), _linhaLider)}
      ${_bloco('nom-lider', 'Líderes de Área', 'var(--violet)', '', lideres.filter(r => r.funcao_lider === 'lider_area'),  _linhaLider)}
    </div>`;
  }

  /* ── Seção: MEMBROS ───────────────────────────────────────── */

  async function _renderSecaoMembros(rows) {
    const membros = rows.filter(r => r.tipo_nomeacao === 'membro');
    const socs    = membros.filter(r => r.tipo_membro === 'sociedade');
    const mins    = membros.filter(r => r.tipo_membro === 'ministerio');

    // Sociedades — agrupadas por sigla/órgão
    const bySoc = {};
    socs.forEach(r => { const k = r.orgao || r.area || '—'; (bySoc[k] = bySoc[k] || []).push(r); });
    const htmlSocs = Object.keys(bySoc).sort()
      .map((o, i) => _bloco(`nom-soc-${i}`, o, 'var(--gold)', '', bySoc[o], _linhaMembro)).join('');

    // Ministérios — agrupados por tipo/categoria
    const tipoMap = await _carregarMinTipos();
    const TIPO_LABEL = {
      MUSICA:      'Música',
      JOVENS:      'Jovens',
      INFANTIL:    'Infantil',
      INTERCESSAO: 'Intercessão',
      EVANGELISMO: 'Evangelismo',
      DIACONIA:    'Diaconia',
      COMUNICACAO: 'Comunicação',
      ACOLHIMENTO: 'Acolhimento & Integração',
      OUTRO:       'Outros',
    };
    const TIPO_ORDER = ['MUSICA','JOVENS','INFANTIL','INTERCESSAO','EVANGELISMO','DIACONIA','COMUNICACAO','ACOLHIMENTO','OUTRO'];

    const byTipo = {};
    mins.forEach(r => {
      const tipo = tipoMap[(r.orgao || '').toUpperCase()] || 'OUTRO';
      const orgao = r.orgao || '—';
      if (!byTipo[tipo]) byTipo[tipo] = {};
      (byTipo[tipo][orgao] = byTipo[tipo][orgao] || []).push(r);
    });

    let htmlMins = '';
    TIPO_ORDER.forEach(tipo => {
      if (!byTipo[tipo]) return;
      const label  = TIPO_LABEL[tipo] || tipo;
      const orgaos = Object.keys(byTipo[tipo]).sort();
      htmlMins += `<div class="nom-sub-tipo">${label}</div>`;
      htmlMins += `<div class="nom-org-grid" style="margin-bottom:10px">`;
      orgaos.forEach((o, i) => {
        htmlMins += _bloco(`nom-min-${tipo}-${i}`, o, 'var(--teal)', '', byTipo[tipo][o], _linhaMembro);
      });
      htmlMins += `</div>`;
    });

    return `
      <div class="nom-sub-hdr" style="color:var(--gold)">Sociedades Internas</div>
      <div class="nom-org-grid" style="margin-bottom:14px">
        ${htmlSocs || '<p class="nom-vazio">Nenhum registro.</p>'}
      </div>
      <div class="nom-sub-hdr" style="color:var(--teal)">Ministérios</div>
      ${htmlMins || '<p class="nom-vazio">Nenhum registro.</p>'}`;
  }

  /* ── Seção: OUTROS ───────────────────────────────────────── */

  function _renderSecaoOutros(rows) {
    const outros = rows.filter(r => r.tipo_nomeacao === 'outro');
    if (!outros.length) return '';

    const byTipo = {};
    outros.forEach(r => {
      const t = r.orgao_tipo || 'outros';
      (byTipo[t] = byTipo[t] || {})[r.orgao || '—'] ||= [];
      byTipo[t][r.orgao || '—'].push(r);
    });

    const LABELS = { governo:'Governo', comissao:'Comissões', grupo:'Grupos', congregacao:'Congregações', outros:'Outros' };
    const CORES  = { governo:'var(--sky)', comissao:'var(--violet)', grupo:'var(--amber)', congregacao:'var(--gr)', outros:'var(--tx3)' };

    return Object.keys(byTipo).sort().map(tipo => {
      const cor   = CORES[tipo] || 'var(--tx3)';
      const blocos = Object.keys(byTipo[tipo]).sort().map((o, i) =>
        _bloco(`nom-out-${tipo}-${i}`, o, cor, '', byTipo[tipo][o], _linhaMembro)
      ).join('');
      return `${_subHeader(LABELS[tipo] || tipo, cor)}${blocos}`;
    }).join('');
  }

  /* ── Render principal: Nomeações ──────────────────────────── */

  async function _renderNomeacoes() {
    const container = _el('nom-main-container');
    if (!container) return;

    const q    = _filtro.toLowerCase().trim();
    const rows = q
      ? _rows.filter(r =>
          (r.nome   || '').toLowerCase().includes(q) ||
          (r.cargo  || '').toLowerCase().includes(q) ||
          (r.orgao  || '').toLowerCase().includes(q) ||
          (r.suborgao || '').toLowerCase().includes(q)
        )
      : _rows;

    const anual  = _anuais.find(a => a.ano === _anoAtivo);
    const outros = rows.filter(r => r.tipo_nomeacao === 'outro');

    if (!_rows.length) {
      container.innerHTML = `<div class="card"><p style="color:var(--tx3);font-size:11.5px;margin:0">Nenhum registro para ${_anoAtivo}. Use <strong>+ Novo</strong> para cadastrar ou <strong>Duplicar ano</strong> para copiar do ano anterior.</p></div>`;
      return;
    }

    if (q && !rows.length) {
      container.innerHTML = `<div class="card"><p style="color:var(--tx3);font-size:11.5px;margin:0">Nenhum resultado para "<strong>${q}</strong>".</p></div>`;
      return;
    }

    const _badge = (status) => {
      const MAP = { publicada:'badge-presente', aprovada:'badge-online', em_preparacao:'badge-online', rascunho:'badge-justif', encerrada:'badge-justif', arquivada:'badge-justif' };
      return `<span class="${MAP[status] || 'badge-justif'}">${_labelStatus(status)}</span>`;
    };

    const govHtml  = _renderSecaoGoverno(rows);
    const lidHtml  = _renderSecaoLideres(rows);
    const outHtml  = outros.length ? _renderSecaoOutros(rows) : '';

    const statusLine = anual ? `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--bd1)">
        <span style="font-size:12px;font-weight:600;color:var(--tx1)">Nomeações ${anual.ano}</span>
        ${anual.status ? _badge(anual.status) : ''}
        ${anual.ata_origem ? `<span class="csub">${anual.ata_origem}</span>` : ''}
        ${anual.periodo_inicio ? `<span class="csub">${_fmtPeriodo(anual.periodo_inicio, anual.periodo_fim)}</span>` : ''}
      </div>` : '';

    container.innerHTML = `
      ${statusLine}
      ${govHtml ? `
        <div class="nom-secao">
          ${_secHdr('◎', 'Governo e Diretorias', 'var(--sky)')}
          ${govHtml}
        </div>` : ''}
      <div class="nom-secao">
        ${_secHdr('◉', 'Líderes Ministeriais', 'var(--rose)')}
        ${lidHtml}
      </div>
      <div class="nom-secao">
        ${_secHdr('◆', 'Membros', 'var(--teal)')}
        <div id="nom-membros-body"><div style="color:var(--tx3);font-size:12px;padding:8px 0">${_sp()}Carregando…</div></div>
      </div>
      ${outHtml ? `
        <div class="nom-secao">
          ${_secHdr('⊞', 'Demais Órgãos', 'var(--amber)')}
          ${outHtml}
        </div>` : ''}`;

    const membrosEl = _el('nom-membros-body');
    if (membrosEl) membrosEl.innerHTML = await _renderSecaoMembros(rows);
  }

  function nomBuscarLista(q) {
    _filtro = q || '';
    _renderNomeacoes();
  }

  /* ── Render: Histórico ────────────────────────────────────── */

  function _renderHistorico() {
    const container = _el('nom-main-container');
    if (!container) return;

    if (!_anuais.length) {
      container.innerHTML = `<div class="card"><p style="color:var(--tx3);font-size:11.5px;margin:0">Nenhum histórico disponível.</p></div>`;
      return;
    }

    const STATUS_CLASS = {
      publicada:     'badge-presente',
      aprovada:      'badge-online',
      em_preparacao: 'badge-online',
      rascunho:      'badge-justif',
      encerrada:     'badge-justif',
      arquivada:     'badge-justif',
    };

    const rows = _anuais.map(a => `
      <tr onclick="nomFiltrarAno(${a.ano}); nomTab('nomeacoes', _el('nom-tab-nomeacoes'))" style="cursor:pointer">
        <td class="tx1b">${a.ano}</td>
        <td class="tx1">${a.titulo}</td>
        <td><span class="${STATUS_CLASS[a.status] || 'badge-justif'}">${_labelStatus(a.status)}</span></td>
        <td>${_fmtPeriodo(a.periodo_inicio, a.periodo_fim)}</td>
        <td>${a.ata_origem || '—'}</td>
        <td class="r"><button class="tbt" onclick="event.stopPropagation(); nomFiltrarAno(${a.ano}); nomTab('nomeacoes', _el('nom-tab-nomeacoes'))">Ver</button></td>
      </tr>`).join('');

    container.innerHTML = `
      <div class="card">
        <div class="ctit">Histórico de Nomeações Anuais</div>
        <div class="tbl-wrap">
          <table class="tbl">
            <thead><tr>
              <th>Ano</th><th>Título</th><th>Status</th><th>Período</th><th>Ata</th><th class="r">Ações</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  /* ── Helpers de formato ───────────────────────────────────── */

  function _labelStatus(s) {
    return { rascunho:'Rascunho', em_preparacao:'Em Preparação', aprovada:'Aprovada', publicada:'Publicada', encerrada:'Encerrada', arquivada:'Arquivada' }[s] || s;
  }

  function _fmtData(d) {
    if (!d) return '';
    const [y, m, dd] = d.slice(0,10).split('-');
    return `${dd}/${m}/${y}`;
  }

  function _fmtPeriodo(inicio, fim) {
    if (!inicio && !fim) return '—';
    if (!fim) return `A partir de ${_fmtData(inicio)}`;
    return `${_fmtData(inicio)} → ${_fmtData(fim)}`;
  }

  /* ── Troca de aba ─────────────────────────────────────────── */

  function nomTab(aba, btn) {
    _tabAtiva = aba;
    document.querySelectorAll('.nom-tab-btn').forEach(b => b.classList.remove('on'));
    if (btn) btn.classList.add('on');
    if (aba === 'historico') {
      ['nom-kpi-total','nom-kpi-lideres','nom-kpi-membros','nom-kpi-socs','nom-kpi-sub-lideres','nom-kpi-sub-membros'].forEach(id => _sv(id, '—'));
      const subTot = _el('nom-kpi-sub-total'); if (subTot) subTot.textContent = '';
      _renderHistorico();
    } else {
      _atualizarKpis();
      _renderNomeacoes();
    }
  }

  /* ── Filtro de ano ────────────────────────────────────────── */

  function nomFiltrarAno(ano) {
    _anoAtivo = parseInt(ano);
    try { sessionStorage.setItem('sipen_nom_ano', String(_anoAtivo)); } catch(_) {}
    const sel = _el('nom-ano-sel');
    if (sel) sel.value = _anoAtivo;
    _nom2AnoCheck();
    _pubData = null; _pubBadge();
    carregarNomeados();
  }

  /* ── Impressão ────────────────────────────────────────────── */

  function nomImprimir() {
    const rows   = _rows;
    const anual  = _anuais.find(a => a.ano === _anoAtivo) || { titulo: `Nomeações ${_anoAtivo}` };

    const _secaoLideres = (r) => {
      const lideres = r.filter(x => x.tipo_nomeacao === 'lider');
      if (!lideres.length) return '';
      const lidsoc = lideres.filter(x => x.orgao_tipo === 'sociedade');
      const lidgov = lideres.filter(x => x.orgao_tipo !== 'sociedade');
      const grupos = [
        { key:'supervisor',  label:'Supervisores' },
        { key:'coordenador', label:'Coordenadores' },
        { key:'lider_area',  label:'Líderes de Área' },
      ];
      const _tbl = ps => `<table style="width:100%;border-collapse:collapse;font-size:11px">
        ${ps.map(p => `<tr style="border-bottom:1px solid #eee"><td style="padding:3px 0">${nomePropio(p.nome)}</td><td style="color:#777">${p.orgao||''}${p.suborgao?' › '+p.suborgao:''}</td><td style="text-align:right;color:#555">${p.cargo||''}</td></tr>`).join('')}
      </table>`;
      let html = `<h2 style="font-size:14px;margin:24px 0 8px;border-bottom:1px solid #ccc;padding-bottom:4px">LÍDERES</h2>`;
      html += grupos.map(g => {
        const ps = lidgov.filter(x => x.funcao_lider === g.key);
        if (!ps.length) return '';
        return `<h3 style="font-size:12px;margin:14px 0 4px;color:#555">${g.label}</h3>${_tbl(ps)}`;
      }).join('');
      if (lidsoc.length) {
        html += `<h3 style="font-size:12px;margin:14px 0 4px;color:#555">Liderança de Sociedades Internas</h3>`;
        const bySoc = {};
        lidsoc.forEach(x => { const k = x.orgao||'—'; (bySoc[k]=bySoc[k]||[]).push(x); });
        Object.keys(bySoc).sort().forEach(k => {
          html += `<div style="margin-bottom:6px"><strong style="font-size:11px">${k}</strong>${_tbl(bySoc[k])}</div>`;
        });
      }
      return html;
    };

    const _secaoMembros = (r) => {
      const membros = r.filter(x => x.tipo_nomeacao === 'membro');
      if (!membros.length) return '';
      const socs = membros.filter(x => x.tipo_membro === 'sociedade');
      const mins = membros.filter(x => x.tipo_membro === 'ministerio');
      let html = `<h2 style="font-size:14px;margin:24px 0 8px;border-bottom:1px solid #ccc;padding-bottom:4px">MEMBROS</h2>`;

      if (socs.length) {
        html += `<h3 style="font-size:12px;margin:14px 0 4px;color:#555">Sociedades Internas</h3>`;
        const bySoc = {};
        socs.forEach(x => { const k = x.orgao||'—'; (bySoc[k]=bySoc[k]||[]).push(x); });
        Object.keys(bySoc).sort().forEach(k => {
          html += `<div style="margin-bottom:8px"><strong style="font-size:11px">${k}</strong>
            <table style="width:100%;border-collapse:collapse;font-size:11px">
              ${bySoc[k].map(p => `<tr style="border-bottom:1px solid #f5f5f5"><td style="padding:2px 0 2px 8px">${nomePropio(p.nome)}</td><td style="text-align:right;color:#555">${p.cargo||''}</td></tr>`).join('')}
            </table></div>`;
        });
      }

      if (mins.length) {
        html += `<h3 style="font-size:12px;margin:14px 0 4px;color:#555">Ministérios</h3>`;
        const byMin = {};
        mins.forEach(x => { const k = x.orgao||'—'; (byMin[k]=byMin[k]||[]).push(x); });
        Object.keys(byMin).sort().forEach(k => {
          html += `<div style="margin-bottom:8px"><strong style="font-size:11px">${k}</strong>
            <table style="width:100%;border-collapse:collapse;font-size:11px">
              ${byMin[k].map(p => `<tr style="border-bottom:1px solid #f5f5f5"><td style="padding:2px 0 2px 8px">${nomePropio(p.nome)}${p.suborgao?` (${p.suborgao})`:''}</td><td style="text-align:right;color:#555">${p.cargo||''}</td></tr>`).join('')}
            </table></div>`;
        });
      }
      return html;
    };

    const win = window.open('', '_blank', 'width=800,height:900');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
      <title>${anual.titulo}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 32px; color: #222; }
        @media print { @page { margin: 20mm; } }
      </style>
    </head><body>
      <div style="text-align:center;margin-bottom:24px">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:#777">Igreja Presbiteriana da Penha</div>
        <h1 style="font-size:18px;margin:6px 0">${anual.titulo.toUpperCase()}</h1>
        ${anual.ata_origem ? `<div style="font-size:10px;color:#777">${anual.ata_origem}</div>` : ''}
        ${anual.periodo_inicio ? `<div style="font-size:10px;color:#777">${_fmtPeriodo(anual.periodo_inicio, anual.periodo_fim)}</div>` : ''}
      </div>
      ${_secaoLideres(rows)}
      ${_secaoMembros(rows)}
    </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 600);
  }

  /* ── Novo Registro ────────────────────────────────────────── */

  function nomNovoRegistro(opts) {
    let modal = _el('nom-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'nom-modal';
      modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.62);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:320';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div style="width:min(640px,92vw);max-height:88vh;overflow:hidden;background:var(--bg-card);border:1px solid var(--bd2);border-radius:10px;display:flex;flex-direction:column">
        <div style="padding:14px 16px;border-bottom:1px solid var(--bd1);display:flex;align-items:center;justify-content:space-between">
          <div style="font-size:14px;font-weight:700;color:var(--tx1)">Novo Registro de Nomeação</div>
          <button onclick="_el('nom-modal').remove()" style="background:none;border:none;color:var(--tx3);font-size:16px;cursor:pointer">✕</button>
        </div>
        <div style="padding:16px;overflow:auto">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">

            <div style="grid-column:1/-1">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Ano da Nomeação <span style="color:var(--rose)">*</span></label>
              <select id="nom-f-ano" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px">
                ${[2026,2027,2028].map(a => `<option value="${a}" ${a===_anoAtivo?'selected':''}>${a}</option>`).join('')}
              </select>
            </div>

            <div style="grid-column:1/-1">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Nome da Pessoa <span style="color:var(--rose)">*</span></label>
              ${_htmlAutocomplete('nom-f-nome', 'Digite para buscar na membresia…')}
            </div>

            <div>
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Tipo de Nomeação <span style="color:var(--rose)">*</span></label>
              <select id="nom-f-tipo" onchange="nomMostrarCampos()" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
                <option value="">Selecione…</option>
                <option value="lider">Líder</option>
                <option value="membro">Membro</option>
              </select>
            </div>

            <div id="nom-f-funcao-div" style="display:none">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Nível / Cargo no Órgão</label>
              <select id="nom-f-funcao" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
                <option value="supervisor">Supervisor</option>
                <option value="coordenador">Coordenador</option>
                <option value="lider_area">Líder de Área</option>
              </select>
            </div>

            <div>
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Categoria Institucional <span style="color:var(--rose)">*</span></label>
              <select id="nom-f-categoria" onchange="nomCarregarOrgaos(); nomAtualizarNivelOpts()" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
                <option value="">— Selecione o tipo de estrutura —</option>
                <option value="governo">Conselho / Junta Diaconal</option>
                <option value="ministerio">Ministério</option>
                <option value="sociedade">Sociedade Interna</option>
                <option value="departamento">Departamento / Comissão</option>
                <option value="congregacao">Congregação</option>
              </select>
            </div>

            <div>
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Cargo / Função</label>
              <input id="nom-f-cargo" type="text" placeholder="Ex: Coordenador, Professor, Equipe…" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
            </div>

            <div style="grid-column:1/-1">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Conselheiro Responsável</label>
              ${_htmlAutocomplete('nom-f-conselheiro', 'Digite para buscar o presbítero…')}
            </div>

            <div style="grid-column:1/-1">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Área / Ministério / Sociedade / Congregação <span style="color:var(--rose)">*</span></label>
              <select id="nom-f-orgao-sel" onchange="nomCarregarSetores()" disabled style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;cursor:pointer">
                <option value="">— Selecione uma Categoria Institucional primeiro —</option>
              </select>
              <input type="hidden" id="nom-f-orgao-nome">
            </div>

            <div id="nom-f-suborgao-wrap" style="grid-column:1/-1;display:none">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Subárea / Grupo</label>
              <select id="nom-f-suborgao-sel" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;cursor:pointer">
                <option value="">— Nenhuma subárea —</option>
              </select>
            </div>

            <div>
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Data de Início</label>
              <input id="nom-f-inicio" type="date" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
            </div>

            <div>
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Data de Encerramento</label>
              <input id="nom-f-fim" type="date" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
            </div>

            <div style="grid-column:1/-1">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Ata de Origem</label>
              <input id="nom-f-ata" type="text" placeholder="Ex: Ata nº 1298, de 12/12/2026" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
            </div>

            <div style="grid-column:1/-1">
              <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Observações</label>
              <textarea id="nom-f-obs" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;min-height:60px;resize:vertical"></textarea>
            </div>

          </div>
        </div>
        <div style="padding:14px 16px;border-top:1px solid var(--bd1);display:flex;justify-content:flex-end;gap:8px">
          <button onclick="_el('nom-modal').remove()" style="background:var(--bg-surface);border:1px solid var(--bd1);border-radius:6px;padding:8px 12px;color:var(--tx2);cursor:pointer">Cancelar</button>
          <button onclick="nomSalvarRegistro()" style="background:var(--gr);border:none;border-radius:6px;padding:8px 16px;color:#fff;font-weight:600;cursor:pointer">💾 Salvar</button>
        </div>
      </div>`;

    // Pré-preenchimento via opts = { categoria, orgaoId }
    if (opts?.categoria) {
      const catSel = _el('nom-f-categoria');
      if (catSel) {
        catSel.value = opts.categoria;
        nomCarregarOrgaos().then(() => {
          if (opts.orgaoId) {
            const orgSel = _el('nom-f-orgao-sel');
            if (orgSel) {
              orgSel.value = String(opts.orgaoId);
              const opt = orgSel.options[orgSel.selectedIndex];
              const nomHid = _el('nom-f-orgao-nome');
              if (nomHid) nomHid.value = opt?.getAttribute('data-nome') || opt?.textContent || '';
            }
          }
        });
      }
    }
  }

  async function nomEditarRegistro(id) {
    const r = _rows.find(x => String(x.id) === String(id));
    if (!r) return;

    nomNovoRegistro(); // abre o modal vazio

    // Ajusta título e adiciona id oculto
    const modal = _el('nom-modal');
    const titleEl = modal?.querySelector('div[style*="font-weight:700"]');
    if (titleEl) titleEl.textContent = 'Editar Registro de Nomeação';

    const hid = document.createElement('input');
    hid.type = 'hidden'; hid.id = 'nom-f-edit-id'; hid.value = id;
    modal?.appendChild(hid);

    // Preenche campos simples
    const sv = (eid, val) => { const e = _el(eid); if (e && val != null) e.value = val; };
    sv('nom-f-ano',    r.ano || _anoAtivo);
    sv('nom-f-nome',   r.nome || '');
    sv('nom-f-cargo',  r.cargo || '');
    sv('nom-f-inicio', r.data_inicio || '');
    sv('nom-f-fim',    r.data_fim || '');
    sv('nom-f-ata',    r.ata_origem || '');
    sv('nom-f-obs',    r.obs || '');
    if (_el('nom-f-nome-pid')) _el('nom-f-nome-pid').value = r.pessoa_id || '';
    if (r.conselheiro_id) {
      sv('nom-f-conselheiro', r.pessoas_conselheiro?.nome || r.conselheiro_nome || '');
      if (_el('nom-f-conselheiro-pid')) _el('nom-f-conselheiro-pid').value = r.conselheiro_id;
    }

    // Tipo de nomeação + campos condicionais
    const tipoParaForm = r.tipo_nomeacao === 'governo' ? 'lider' : (r.tipo_nomeacao || '');
    sv('nom-f-tipo', tipoParaForm);
    nomMostrarCampos();
    // Nivel: usa campo nivel do banco, depois funcao_lider como fallback legado
    if (r.nivel)        sv('nom-f-funcao', r.nivel);
    else if (r.funcao_lider) sv('nom-f-funcao', r.funcao_lider);

    // Categoria + Orgão (assíncrono)
    const CAT_MAP = { ministerio:'ministerio', sociedade:'sociedade', comissao:'departamento', congregacao:'congregacao', governo:'governo' };
    const cat = CAT_MAP[r.orgao_tipo] || '';
    if (cat) {
      sv('nom-f-categoria', cat);
      nomAtualizarNivelOpts();
      await nomCarregarOrgaos();
      // Restaura nivel após nomCarregarOrgaos (que pode resetar o select)
      if (r.nivel)             sv('nom-f-funcao', r.nivel);
      else if (r.funcao_lider) sv('nom-f-funcao', r.funcao_lider);
      const orgSel = _el('nom-f-orgao-sel');
      const orgNome = (r.orgao || r.area || '').toLowerCase();
      if (orgSel && orgNome) {
        for (const opt of orgSel.options) {
          const n = (opt.getAttribute('data-nome') || opt.textContent).toLowerCase();
          if (n === orgNome) { orgSel.value = opt.value; break; }
        }
        await nomCarregarSetores();
        if (r.suborgao) {
          const subSel = _el('nom-f-suborgao-sel');
          const subNome = r.suborgao.toLowerCase();
          if (subSel) {
            for (const opt of subSel.options) {
              const n = (opt.getAttribute('data-nome') || opt.textContent).toLowerCase();
              if (n === subNome) { subSel.value = opt.value; break; }
            }
          }
        }
      }
    }
  }

  function nomMostrarCampos() {
    const tipo = (_el('nom-f-tipo') || {}).value;
    const fDiv = _el('nom-f-funcao-div');
    if (fDiv) fDiv.style.display = tipo === 'lider' ? '' : 'none';
    const catSel = _el('nom-f-categoria');
    if (catSel) { catSel.value = ''; nomCarregarOrgaos(); }
    nomAtualizarNivelOpts();
  }

  function nomAtualizarNivelOpts() {
    const cat = (_el('nom-f-categoria') || {}).value;
    const sel = _el('nom-f-funcao');
    if (!sel) return;

    const GOV = [
      { value:'presidente',      label:'Presidente' },
      { value:'vice_presidente', label:'Vice-Presidente' },
      { value:'secretario',      label:'Secretário' },
      { value:'tesoureiro',      label:'Tesoureiro' },
    ];
    const MIN = [
      { value:'supervisor',  label:'Supervisor' },
      { value:'coordenador', label:'Coordenador' },
      { value:'lider_area',  label:'Líder de Área' },
    ];

    const opts = ['governo','sociedade'].includes(cat) ? GOV : MIN;
    sel.innerHTML = opts.map(o => `<option value="${o.value}">${o.label}</option>`).join('');
  }

  /* ── Campos institucionais: carregamento dinâmico ─────────── */

  const _selSt = 'width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;cursor:pointer';

  async function nomCarregarOrgaos() {
    const cat    = (_el('nom-f-categoria') || {}).value;
    const sel    = _el('nom-f-orgao-sel');
    const wSub   = _el('nom-f-suborgao-wrap');
    const selSub = _el('nom-f-suborgao-sel');

    if (!sel) return;

    // Limpa dependentes
    if (selSub) selSub.innerHTML = '<option value="">— Nenhuma subárea —</option>';
    if (wSub) wSub.style.display = 'none';

    if (!cat) {
      sel.innerHTML = '<option value="">— Selecione uma Categoria Institucional primeiro —</option>';
      sel.disabled = true;
      return;
    }

    sel.disabled = true;
    sel.innerHTML = '<option value="">Carregando…</option>';

    try {
      let items = [];
      if (cat === 'governo') {
        // Órgãos de governo são fixos — busca distintos do banco para refletir o cadastro real
        const r = await fetch(
          `${apiBaseUrl()}/rest/v1/nomeados?orgao_tipo=eq.governo&deleted_at=is.null&select=orgao&order=orgao.asc`,
          { headers: apiHeaders() }
        );
        if (r.ok) {
          const raw = await r.json();
          const uniq = [...new Map(raw.map(x => [x.orgao, x])).values()];
          items = uniq.map((x, i) => ({ id: `gov-${i}`, nome: x.orgao }));
        }
        // Fallback se tabela não tiver entradas ainda
        if (!items.length) {
          items = [
            { id: 'gov-0', nome: 'Conselho da Igreja' },
            { id: 'gov-1', nome: 'Junta Diaconal' },
          ];
        }
      } else if (cat === 'ministerio') {
        const r = await fetch(`${apiBaseUrl()}/rest/v1/ministerios?ativo=eq.true&select=id,nome&order=nome.asc`, { headers: apiHeaders() });
        if (r.ok) items = await r.json();
      } else if (cat === 'sociedade') {
        const r = await fetch(`${apiBaseUrl()}/rest/v1/sociedades?ativo=eq.true&select=id,orgao&order=sigla.asc`, { headers: apiHeaders() });
        if (r.ok) { const socs = await r.json(); items = socs.map(s => ({ id: s.id, nome: s.orgao })); }
      } else if (cat === 'departamento') {
        const r = await fetch(`${apiBaseUrl()}/rest/v1/dept_administrativos?select=id,nome&order=nome.asc`, { headers: apiHeaders() });
        if (r.ok) items = await r.json();
      } else if (cat === 'congregacao') {
        const r = await fetch(`${apiBaseUrl()}/rest/v1/congregacoes?deleted_at=is.null&select=id,nome&order=nome.asc`, { headers: apiHeaders() });
        if (r.ok) items = await r.json();
      }

      if (!items.length) {
        sel.innerHTML = '<option value="" disabled>Nenhum registro ativo — cadastre no módulo Departamentos</option>';
        sel.disabled = true;
        return;
      }

      sel.innerHTML = '<option value="">— Selecione —</option>' +
        items.map(i => `<option value="${i.id}" data-nome="${escapeHtml(i.nome)}">${escapeHtml(i.nome)}</option>`).join('');
      sel.disabled = false;

    } catch {
      sel.innerHTML = '<option value="">Erro ao carregar — tente novamente</option>';
      sel.disabled = true;
    }
  }

  async function nomCarregarSetores() {
    const sel    = _el('nom-f-orgao-sel');
    const wSub   = _el('nom-f-suborgao-wrap');
    const selSub = _el('nom-f-suborgao-sel');
    const cat    = (_el('nom-f-categoria') || {}).value;

    if (!sel || !wSub || !selSub) return;

    // Armazena nome do orgão selecionado
    const opt = sel.options[sel.selectedIndex];
    const nomHid = _el('nom-f-orgao-nome');
    if (nomHid) nomHid.value = opt?.getAttribute('data-nome') || opt?.textContent || '';

    const orgaoId = sel.value;

    if (!orgaoId || cat !== 'ministerio') {
      wSub.style.display = 'none';
      selSub.innerHTML = '<option value="">— Nenhuma subárea —</option>';
      return;
    }

    selSub.innerHTML = '<option value="">Carregando subáreas…</option>';

    try {
      const r = await fetch(
        `${apiBaseUrl()}/rest/v1/ministerio_setores?ministerio_id=eq.${orgaoId}&select=id,nome&order=nome.asc`,
        { headers: apiHeaders() }
      );
      const setores = r.ok ? await r.json() : [];

      if (!setores.length) {
        wSub.style.display = 'none';
        selSub.innerHTML = '<option value="">— Nenhuma subárea —</option>';
        return;
      }

      wSub.style.display = '';
      selSub.innerHTML = '<option value="">— Nenhuma / todas —</option>' +
        setores.map(s => `<option value="${s.id}" data-nome="${escapeHtml(s.nome)}">${escapeHtml(s.nome)}</option>`).join('');

    } catch {
      wSub.style.display = 'none';
    }
  }

  /* ── Salvar registro ─────────────────────────────────────── */

  async function nomSalvarRegistro() {
    const v    = id => (_el(id) || {}).value || null;
    const nome = v('nom-f-nome');
    const tipo = v('nom-f-tipo');
    const cat  = v('nom-f-categoria');

    const orgaoSel  = _el('nom-f-orgao-sel');
    const subSel    = _el('nom-f-suborgao-sel');
    const orgaoId   = orgaoSel?.value || null;
    const orgaoNome = (_el('nom-f-orgao-nome') || {}).value || orgaoSel?.options[orgaoSel.selectedIndex]?.getAttribute('data-nome') || null;
    const subNome   = subSel?.value ? (subSel.options[subSel.selectedIndex]?.getAttribute('data-nome') || null) : null;

    if (!nome)    { T('Campo obrigatório', 'Informe o nome da pessoa.');              return; }
    if (!tipo)    { T('Campo obrigatório', 'Selecione o tipo de nomeação.');           return; }
    if (!cat)     { T('Campo obrigatório', 'Selecione a categoria institucional.');    return; }
    if (!orgaoId) { T('Campo obrigatório', 'Selecione a área, ministério ou sociedade.'); return; }

    const TIPO_MEMBRO_MAP = { ministerio:'ministerio', sociedade:'sociedade', departamento:'outro', congregacao:'congregacao', governo:'outro' };
    const ORGAO_TIPO_MAP  = { ministerio:'ministerio', sociedade:'sociedade', departamento:'comissao', congregacao:'congregacao', governo:'governo' };

    const nivelSelecionado = tipo === 'lider' ? v('nom-f-funcao') : 'membro';
    const tipoNomeacao     = ['governo','sociedade'].includes(cat) && tipo === 'lider' ? 'governo' : tipo;

    const payload = {
      nome,
      pessoa_id:     (_el('nom-f-nome-pid') || {}).value || null,
      ano:           parseInt(v('nom-f-ano')) || _anoAtivo,
      nivel:         nivelSelecionado,
      tipo_nomeacao: tipoNomeacao,
      funcao_lider:  tipo === 'lider' && !['governo','sociedade'].includes(cat) ? nivelSelecionado : null,
      tipo_membro:   tipo === 'membro' ? (TIPO_MEMBRO_MAP[cat] || 'ministerio') : null,
      orgao_tipo:    ORGAO_TIPO_MAP[cat] || 'ministerio',
      orgao:         orgaoNome,
      suborgao:      subNome,
      area:          orgaoNome,
      cargo:           v('nom-f-cargo'),
      conselheiro_id:  (_el('nom-f-conselheiro-pid') || {}).value || null,
      data_inicio:     v('nom-f-inicio'),
      data_fim:        v('nom-f-fim'),
      ata_origem:      v('nom-f-ata'),
      obs:             v('nom-f-obs'),
    };
    Object.keys(payload).forEach(k => { if (payload[k] === null || payload[k] === '') delete payload[k]; });

    const editId = (_el('nom-f-edit-id') || {}).value || null;
    try {
      const res = editId
        ? await fetch(`${apiBaseUrl()}/rest/v1/nomeados?id=eq.${editId}`, {
            method:  'PATCH',
            headers: { ...apiHeaders(), 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
            body:    JSON.stringify(payload),
          })
        : await fetch(`${apiBaseUrl()}/rest/v1/nomeados`, {
            method:  'POST',
            headers: { ...apiHeaders(), 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
            body:    JSON.stringify(payload),
          });
      if (!res.ok) throw new Error(await res.text());
      _el('nom-modal')?.remove();
      T(editId ? 'Nomeação atualizada' : 'Nomeação salva', `${nome} foi ${editId ? 'atualizado(a)' : 'adicionado(a)'} com sucesso.`);
      carregarNomeados();
    } catch (e) {
      T('Erro ao salvar', e.message);
    }
  }

  /* ── Exportação CSV ──────────────────────────────────────── */

  function nomExportarCSV() {
    const anual = _anuais.find(a => a.ano === _anoAtivo) || {};
    const _esc  = v => {
      if (v == null) return '';
      const s = String(v);
      return (s.includes(',') || s.includes('"') || s.includes('\n'))
        ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const _tipoLabel = r => r.tipo_nomeacao === 'lider' ? 'Líder' : r.tipo_nomeacao === 'membro' ? 'Membro' : 'Outro';
    const _funcLabel = r => ({ supervisor:'Supervisor', presidente:'Presidente', coordenador:'Coordenador', lider_area:'Líder de Área', conselheiro:'Conselheiro', tesoureiro:'Tesoureiro' }[r.funcao_lider] || '');
    const _membLabel = r => ({ sociedade:'Sociedade Interna', ministerio:'Ministério', comissao:'Comissão', grupo:'Grupo', congregacao:'Congregação' }[r.tipo_membro] || r.orgao_tipo || '');

    const cab = ['Ano','Tipo','Função / Vínculo','Área / Ministério / Sociedade','Sub-área','Nome','Cargo','Ata de Origem'];
    const linhas = [
      cab.map(_esc).join(','),
      ..._rows.map(r => [
        r.ano || _anoAtivo,
        _tipoLabel(r),
        r.tipo_nomeacao === 'lider' ? _funcLabel(r) : _membLabel(r),
        r.orgao || r.area || '',
        r.suborgao || '',
        r.nome || '',
        r.cargo || '',
        r.ata_origem || anual.ata_origem || '',
      ].map(_esc).join(',')),
    ];

    const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `nomeacoes-${_anoAtivo}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  /* ── Exportação Excel (HTML table → .xls) ────────────────── */

  function nomExportarExcel() {
    const anual = _anuais.find(a => a.ano === _anoAtivo) || { titulo: `Nomeações ${_anoAtivo}` };
    const rows  = _rows;

    const _cel = (v, cls = '') => `<td class="${cls}">${v == null ? '' : String(v).replace(/</g,'&lt;')}</td>`;
    const _row = (...tds) => `<tr>${tds.join('')}</tr>`;
    const _cab = (label, cols, bg, fg = '#fff') =>
      `<tr><td colspan="${cols}" style="background:${bg};color:${fg};font-weight:bold;font-size:11pt">${label}</td></tr>`;

    const _headerRow = cols => `<tr>${cols.map(c => `<td style="background:#f0f0f0;font-weight:bold;border:1px solid #ccc;padding:4px 8px">${c}</td>`).join('')}</tr>`;
    const _dataRow   = cols => `<tr>${cols.map(c => `<td style="border:1px solid #ddd;padding:4px 8px;font-size:10pt">${c == null ? '' : String(c).replace(/</g,'&lt;')}</td>`).join('')}</tr>`;

    const lideres = rows.filter(r => r.tipo_nomeacao === 'lider');
    const membros = rows.filter(r => r.tipo_nomeacao === 'membro');
    const outros  = rows.filter(r => r.tipo_nomeacao === 'outro');

    let body = `
      <tr><td colspan="5" style="font-size:16pt;font-weight:bold">${anual.titulo.toUpperCase()}</td></tr>
      <tr><td colspan="5" style="font-size:10pt;color:#555">Igreja Presbiteriana da Penha</td></tr>
      ${anual.ata_origem ? `<tr><td colspan="5" style="font-size:10pt;color:#555">${anual.ata_origem}</td></tr>` : ''}
      ${anual.periodo_inicio ? `<tr><td colspan="5" style="font-size:10pt;color:#555">${_fmtPeriodo(anual.periodo_inicio, anual.periodo_fim)}</td></tr>` : ''}
      <tr></tr>`;

    if (lideres.length) {
      body += _cab('LÍDERES', 5, '#1a3a5c');
      body += _headerRow(['Tipo', 'Nome', 'Área / Ministério', 'Sub-área', 'Cargo']);
      [
        { key: 'supervisor',  label: 'Supervisores'   },
        { key: 'coordenador', label: 'Coordenadores'  },
        { key: 'lider_area',  label: 'Líderes de Área' },
      ].forEach(g => {
        const ps = lideres.filter(r => r.funcao_lider === g.key);
        if (!ps.length) return;
        body += _cab(g.label, 5, '#2d6a9f');
        ps.forEach(p => body += _dataRow([g.label, p.nome, p.orgao || p.area || '', p.suborgao || '', p.cargo || '']));
      });
      body += `<tr></tr>`;
    }

    if (membros.length) {
      body += _cab('MEMBROS', 5, '#1a4a2e');
      body += _headerRow(['Tipo', 'Nome', 'Área / Ministério', 'Sub-área', 'Cargo']);

      const socs = membros.filter(r => r.tipo_membro === 'sociedade');
      if (socs.length) {
        body += _cab('Sociedades Internas', 5, '#2d7a4e');
        const bySoc = {};
        socs.forEach(r => { const k = r.orgao || '—'; (bySoc[k] = bySoc[k] || []).push(r); });
        Object.keys(bySoc).sort().forEach(k => {
          body += `<tr><td colspan="5" style="background:#d9f0e8;font-weight:bold;padding:3px 8px">${k}</td></tr>`;
          bySoc[k].forEach(p => body += _dataRow(['Sociedade', p.nome, k, p.suborgao || '', p.cargo || '']));
        });
      }

      const mins = membros.filter(r => r.tipo_membro === 'ministerio');
      if (mins.length) {
        body += _cab('Ministérios', 5, '#2d6a9f');
        const byMin = {};
        mins.forEach(r => { const k = r.orgao || '—'; (byMin[k] = byMin[k] || []).push(r); });
        Object.keys(byMin).sort().forEach(k => {
          body += `<tr><td colspan="5" style="background:#d9e8f5;font-weight:bold;padding:3px 8px">${k}</td></tr>`;
          byMin[k].forEach(p => body += _dataRow(['Ministério', p.nome, k, p.suborgao || '', p.cargo || '']));
        });
      }
      body += `<tr></tr>`;
    }

    if (outros.length) {
      body += _cab('DEMAIS ÓRGÃOS', 5, '#4a3a1a');
      body += _headerRow(['Tipo', 'Nome', 'Órgão', 'Sub-órgão', 'Cargo']);
      outros.forEach(p => body += _dataRow([p.orgao_tipo || '', p.nome || '', p.orgao || '', p.suborgao || '', p.cargo || '']));
    }

    const xls = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8"></head>
      <body><table style="font-family:Arial;font-size:10pt;border-collapse:collapse">${body}</table></body></html>`;

    const blob = new Blob(['﻿' + xls], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `nomeacoes-${_anoAtivo}.xls`; a.click();
    URL.revokeObjectURL(url);
  }

  /* ── Menu dropdown de exportação ─────────────────────────── */

  function nomMenuExportar(btn) {
    const existing = document.getElementById('nom-export-menu');
    if (existing) { existing.remove(); return; }

    const menu = document.createElement('div');
    menu.id = 'nom-export-menu';
    const rect = btn.getBoundingClientRect();
    menu.style.cssText = `position:fixed;top:${rect.bottom + 4}px;left:${rect.left}px;z-index:500;background:var(--bg-card);border:1px solid var(--bd2);border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.2);min-width:170px;overflow:hidden`;

    const _item = (icon, label, fn) =>
      `<div onclick="${fn};document.getElementById('nom-export-menu')?.remove()"
        style="padding:10px 14px;cursor:pointer;font-size:12px;color:var(--tx1);display:flex;align-items:center;gap:8px"
        onmouseover="this.style.background='var(--bg-surface2)'" onmouseout="this.style.background=''">
        <span>${icon}</span><span>${label}</span></div>`;

    menu.innerHTML =
      _item('📄', 'Exportar CSV',   'nomExportarCSV()') +
      `<div style="height:1px;background:var(--bd1)"></div>` +
      _item('📊', 'Exportar Excel', 'nomExportarExcel()') +
      `<div style="height:1px;background:var(--bd1)"></div>` +
      _item('🖨',  'Imprimir / PDF',  'nomImprimir()');

    document.body.appendChild(menu);
    const close = e => { if (!menu.contains(e.target) && e.target !== btn) { menu.remove(); document.removeEventListener('click', close); } };
    setTimeout(() => document.addEventListener('click', close), 0);
  }

  /* ── Autocomplete de Membresia ────────────────────────────── */

  function _htmlAutocomplete(inpId, placeholder) {
    return `
      <div style="position:relative">
        <input id="${inpId}" type="text" placeholder="${placeholder}" autocomplete="off"
          oninput="nomBuscarPessoa(this)"
          onblur="setTimeout(()=>{ const l=document.getElementById('${inpId}-list'); if(l)l.style.display='none'; },180)"
          style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;box-sizing:border-box">
        <input type="hidden" id="${inpId}-pid">
        <div id="${inpId}-list" style="display:none;position:absolute;left:0;right:0;top:100%;z-index:500;background:var(--bg-card);border:1px solid var(--bd2);border-radius:0 0 6px 6px;box-shadow:0 6px 20px rgba(0,0,0,.2);max-height:200px;overflow:auto"></div>
      </div>`;
  }

  async function nomBuscarPessoa(inp) {
    const termo = (inp.value || '').trim();
    const list  = document.getElementById(inp.id + '-list');
    const pid   = document.getElementById(inp.id + '-pid');
    if (pid) pid.value = '';
    if (!list) return;
    if (termo.length < 2) { list.style.display = 'none'; return; }

    list.innerHTML = `<div style="padding:8px 12px;color:var(--tx3);font-size:11px">Buscando…</div>`;
    list.style.display = 'block';

    try {
      const t   = encodeURIComponent(`*${_ns(termo)}*`);
      const res = await fetch(
        `${apiBaseUrl()}/rest/v1/v_membros?nome=ilike.${t}&status=eq.ativo&select=pessoa_id,nome&order=nome.asc&limit=15`,
        { headers: apiHeaders() }
      );
      const pessoas = res.ok ? await res.json() : [];

      if (!pessoas.length) {
        list.innerHTML = `<div style="padding:8px 12px;color:var(--tx3);font-size:11px">Nenhum membro ativo encontrado para "<b>${escapeHtml(termo)}</b>". O nome será salvo como digitado.</div>`;
        return;
      }

      list.innerHTML = pessoas.map(p => `
        <div data-pid="${p.pessoa_id}" data-nome="${escapeHtml(p.nome)}"
          onclick="nomSelecionarPessoa('${inp.id}',this)"
          style="padding:9px 12px;cursor:pointer;font-size:12px;color:var(--tx1);border-bottom:1px solid var(--bd1)"
          onmouseover="this.style.background='var(--bg-surface2)'"
          onmouseout="this.style.background=''">
          ${nomePropio(p.nome)}
        </div>`).join('');
    } catch {
      list.innerHTML = `<div style="padding:8px 12px;color:var(--tx3);font-size:11px">Erro na busca.</div>`;
    }
  }

  function nomSelecionarPessoa(inpId, div) {
    const inp  = document.getElementById(inpId);
    const pidEl = document.getElementById(inpId + '-pid');
    const list  = document.getElementById(inpId + '-list');
    if (inp)   inp.value   = div.dataset.nome;
    if (pidEl) pidEl.value = div.dataset.pid;
    if (list)  list.style.display = 'none';
  }

  /* ── Duplicar ano anterior ────────────────────────────────── */

  async function nomDuplicarAno() {
    const anoAnterior = _anoAtivo - 1;
    const anoNovo     = _anoAtivo;

    let modal = document.getElementById('nom-dup-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'nom-dup-modal';
      modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.62);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:320';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div style="width:min(700px,92vw);max-height:88vh;overflow:hidden;background:var(--bg-card);border:1px solid var(--bd2);border-radius:10px;display:flex;flex-direction:column">
        <div style="padding:14px 16px;border-bottom:1px solid var(--bd1);display:flex;align-items:center;justify-content:space-between">
          <div style="font-size:14px;font-weight:700;color:var(--tx1)">Duplicar ${anoAnterior} → ${anoNovo}</div>
          <button onclick="document.getElementById('nom-dup-modal').remove()" style="background:none;border:none;color:var(--tx3);font-size:16px;cursor:pointer">✕</button>
        </div>
        <div style="padding:20px;text-align:center;color:var(--tx3);font-size:12px">
          <span style="display:inline-block;width:14px;height:14px;border:2px solid var(--sky);border-top-color:transparent;border-radius:50%;animation:spin .8s linear infinite;vertical-align:middle;margin-right:8px"></span>
          Carregando registros de ${anoAnterior}…
        </div>
      </div>`;

    try {
      const res = await fetch(
        `${apiBaseUrl()}/rest/v1/nomeados?ano=eq.${anoAnterior}&deleted_at=is.null&order=orgao_tipo.asc,orgao.asc,nome.asc&limit=2000`,
        { headers: apiHeaders() }
      );

      let rows = res.ok ? await res.json() : [];

      // Fallback: se não há resultados com filtro de ano (coluna pode não existir), usa todos
      if (!rows.length) {
        const r2 = await fetch(
          `${apiBaseUrl()}/rest/v1/nomeados?deleted_at=is.null&status=eq.ativo&order=orgao_tipo.asc,orgao.asc,nome.asc&limit=2000`,
          { headers: apiHeaders() }
        );
        rows = r2.ok ? await r2.json() : [];
      }

      if (!rows.length) {
        modal.querySelector('div > div:last-child').innerHTML =
          `<div style="padding:20px;color:var(--tx3);font-size:12px">Nenhum registro encontrado em ${anoAnterior}.</div>`;
        return;
      }

      // Monta lista com checkboxes para remoção
      const byOrgao = {};
      rows.forEach(r => {
        const k = (r.orgao_tipo || 'outro') + '||' + (r.orgao || '—');
        (byOrgao[k] = byOrgao[k] || []).push(r);
      });

      let listaHtml = '';
      Object.keys(byOrgao).sort().forEach(k => {
        const [tipo, orgao] = k.split('||');
        const pessoas = byOrgao[k];
        listaHtml += `
          <div style="margin-bottom:12px">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--tx3);margin-bottom:4px;padding:0 2px">${orgao}</div>
            ${pessoas.map(p => `
              <label style="display:flex;align-items:center;gap:8px;padding:6px 6px;border-radius:4px;cursor:pointer" onmouseover="this.style.background='var(--bg-surface2)'" onmouseout="this.style.background=''">
                <input type="checkbox" data-id="${p.id}" checked style="width:14px;height:14px;accent-color:var(--gr);flex-shrink:0">
                <span style="flex:1;font-size:12px;color:var(--tx1)">${nomePropio(p.nome)}</span>
                <span style="font-size:10px;color:var(--tx3)">${p.cargo || ''}</span>
              </label>`).join('')}
          </div>`;
      });

      modal.innerHTML = `
        <div style="width:min(700px,92vw);max-height:88vh;overflow:hidden;background:var(--bg-card);border:1px solid var(--bd2);border-radius:10px;display:flex;flex-direction:column">
          <div style="padding:14px 16px;border-bottom:1px solid var(--bd1);display:flex;align-items:center;justify-content:space-between">
            <div>
              <div style="font-size:14px;font-weight:700;color:var(--tx1)">Duplicar ${anoAnterior} → ${anoNovo}</div>
              <div style="font-size:11px;color:var(--tx3);margin-top:2px">${rows.length} registros encontrados · Desmarque os que não devem ser copiados</div>
            </div>
            <button onclick="document.getElementById('nom-dup-modal').remove()" style="background:none;border:none;color:var(--tx3);font-size:16px;cursor:pointer">✕</button>
          </div>
          <div style="padding:14px 16px;border-bottom:1px solid var(--bd1);display:flex;gap:8px">
            <button onclick="nomDupMarcarTodos(true)"  style="background:none;border:1px solid var(--bd1);border-radius:4px;padding:4px 10px;color:var(--tx2);cursor:pointer;font-size:11px">Marcar todos</button>
            <button onclick="nomDupMarcarTodos(false)" style="background:none;border:1px solid var(--bd1);border-radius:4px;padding:4px 10px;color:var(--tx2);cursor:pointer;font-size:11px">Desmarcar todos</button>
          </div>
          <div style="padding:16px;overflow:auto;flex:1" id="nom-dup-lista">
            ${listaHtml}
          </div>
          <div style="padding:14px 16px;border-top:1px solid var(--bd1);display:flex;justify-content:flex-end;gap:8px">
            <button onclick="document.getElementById('nom-dup-modal').remove()" style="background:var(--bg-surface);border:1px solid var(--bd1);border-radius:6px;padding:8px 12px;color:var(--tx2);cursor:pointer">Cancelar</button>
            <button onclick="nomConfirmarDuplicacao(${anoAnterior},${anoNovo})" style="background:var(--sky);border:none;border-radius:6px;padding:8px 16px;color:#fff;font-weight:600;cursor:pointer">Duplicar selecionados →</button>
          </div>
        </div>`;

    } catch (e) {
      modal.innerHTML = `<div style="padding:24px;color:var(--rose)">Erro: ${e.message}</div>`;
    }
  }

  function nomDupMarcarTodos(checked) {
    document.querySelectorAll('#nom-dup-lista input[type="checkbox"]').forEach(cb => { cb.checked = checked; });
  }

  async function nomConfirmarDuplicacao(anoAnterior, anoNovo) {
    const selecionados = [...document.querySelectorAll('#nom-dup-lista input[type="checkbox"]:checked')]
      .map(cb => cb.dataset.id);

    if (!selecionados.length) { T('Nenhum selecionado', 'Marque ao menos um registro.'); return; }

    // Busca registros originais
    const ids = selecionados.join(',');
    const res = await fetch(
      `${apiBaseUrl()}/rest/v1/nomeados?id=in.(${ids})&deleted_at=is.null&limit=2000`,
      { headers: apiHeaders() }
    );
    if (!res.ok) { T('Erro', 'Não foi possível buscar os registros.'); return; }
    const originais = await res.json();

    const copies = originais.map(r => {
      const c = Object.assign({}, r);
      delete c.id;
      delete c.criado_em;
      delete c.atualizado_em;
      c.ano = anoNovo;
      return c;
    });

    // Insere em lotes
    const BATCH = 50;
    let inseridos = 0;
    for (let i = 0; i < copies.length; i += BATCH) {
      const lote = copies.slice(i, i + BATCH);
      const r = await fetch(`${apiBaseUrl()}/rest/v1/nomeados`, {
        method:  'POST',
        headers: { ...apiHeaders(), 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body:    JSON.stringify(lote),
      });
      if (r.ok || r.status === 201) inseridos += lote.length;
    }

    document.getElementById('nom-dup-modal')?.remove();
    T('Duplicação concluída', `${inseridos} registros copiados para ${anoNovo}.`);
    _anoAtivo = anoNovo;
    const sel = document.getElementById('nom-ano-sel');
    if (sel) sel.value = anoNovo;
    // #5: marca orgaos duplicados para revisão (badge "↻ Revisar" na tabela)
    const orgaosDuplicados = [...new Set(originais.map(r => r.orgao).filter(Boolean))];
    sessionStorage.setItem('nom2_revisao', JSON.stringify(orgaosDuplicados));
    carregarNomeados();
  }

  /* ── Duplicar orgão específico entre anos ─────────────────── */

  async function nomDuplicarOrgao(orgaoNome, anoOrigem, anoDestino) {
    if (!orgaoNome || !anoOrigem || !anoDestino) {
      T('Parâmetros inválidos', 'Informe: orgaoNome, anoOrigem, anoDestino.'); return;
    }
    T('Aguarde', `Buscando "${orgaoNome}" em ${anoOrigem}…`);

    const encoded = encodeURIComponent(`*${_ns(orgaoNome)}*`);
    const url = `${apiBaseUrl()}/rest/v1/nomeados?orgao=ilike.${encoded}&ano=eq.${anoOrigem}&deleted_at=is.null&limit=2000`;

    const res = await fetch(url, { headers: apiHeaders() });
    if (!res.ok) { T('Erro', `HTTP ${res.status}`); return; }
    const originais = await res.json();

    if (!originais.length) { T('Nenhum registro', `Nenhum nomeado de "${orgaoNome}" em ${anoOrigem}.`); return; }

    const copies = originais.map(r => {
      const c = Object.assign({}, r);
      delete c.id;
      delete c.criado_em;
      delete c.atualizado_em;
      c.ano = anoDestino;
      return c;
    });

    const BATCH = 50;
    let inseridos = 0;
    for (let i = 0; i < copies.length; i += BATCH) {
      const lote = copies.slice(i, i + BATCH);
      const r = await fetch(`${apiBaseUrl()}/rest/v1/nomeados`, {
        method:  'POST',
        headers: { ...apiHeaders(), 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body:    JSON.stringify(lote),
      });
      if (r.ok || r.status === 201) inseridos += lote.length;
    }

    T('Concluído', `${inseridos} registros de "${orgaoNome}" copiados para ${anoDestino}.`);
    _anoAtivo = anoDestino;
    const sel = document.getElementById('nom-ano-sel');
    if (sel) sel.value = anoDestino;
    carregarNomeados();
  }

  /* ── Dashboard do Conselho — KPIs reais ──────────────────── */

  async function conselhoKpiLoad() {
    try {
      const hoje = new Date();
      const em90 = new Date(hoje.getTime() + 90*24*60*60*1000).toISOString().split('T')[0];
      const ano  = hoje.getFullYear();
      const api  = apiBaseUrl(), hdrs = apiHeaders();
      const [rNom, rOrd, rMand] = await Promise.all([
        fetch(`${api}/rest/v1/nomeados?ano=eq.${ano}&status=eq.ativo&deleted_at=is.null&select=id`,                                              {headers:hdrs}),
        fetch(`${api}/rest/v1/v_oficiais?status=in.(ativo,especial)&select=id`,                                                                  {headers:hdrs}),
        fetch(`${api}/rest/v1/oficiais?status=in.(ativo,especial)&deleted_at=is.null&fim_mandato=not.is.null&fim_mandato=lte.${em90}&select=id`, {headers:hdrs}),
      ]);
      const nom  = rNom.ok  ? (await rNom.json()).length  : 0;
      const ord  = rOrd.ok  ? (await rOrd.json()).length  : 0;
      const mand = rMand.ok ? (await rMand.json()).length : 0;
      const set = (id, v, d) => {
        const el = document.getElementById(id); if (el) el.textContent = v;
        const de = document.getElementById(id+'-d'); if (de && d !== undefined) de.textContent = d;
      };
      set('cdash-kpi-nom',  nom,  `nomeados ativos — ${ano}`);
      set('cdash-kpi-ord',  ord,  'pastores, presbíteros e diáconos');
      set('cdash-kpi-mand', mand, mand ? '⚠ próximos 90 dias' : 'nenhum a vencer em breve');
    } catch(e) { console.warn('[conselho-kpi]', e.message); }
  }

  /* ══════════════════════════════════════════════════════════
     OFICIAIS ORDENADOS — Cadastro / Edição
  ══════════════════════════════════════════════════════════ */

  let _oficialId = null;

  function oficialNovoRegistro(id) {
    _oficialId = id || null;
    let modal = document.getElementById('oficial-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'oficial-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    modal.innerHTML = `
      <div style="background:var(--bg-card);border-radius:10px;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;box-shadow:0 8px 32px rgba(0,0,0,.4)">
        <div style="padding:16px;border-bottom:1px solid var(--bd1);display:flex;align-items:center;justify-content:space-between">
          <div style="font-size:14px;font-weight:700;color:var(--tx1)" id="oficial-modal-titulo">${id ? 'Editar Oficial' : 'Novo Oficial Ordenado'}</div>
          <button onclick="document.getElementById('oficial-modal').remove()" style="background:none;border:none;font-size:18px;color:var(--tx3);cursor:pointer">✕</button>
        </div>
        <div style="padding:16px;display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div style="grid-column:1/-1;position:relative">
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Nome <span style="color:var(--rose)">*</span></label>
            <input id="ofc-f-nome" type="text" placeholder="Buscar por nome…" autocomplete="off"
              oninput="oficialBuscarPessoa(this.value,'ofc-f-nome')"
              style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;box-sizing:border-box">
            <input type="hidden" id="ofc-f-nome-pid">
            <div id="ofc-f-nome-list" style="display:none;position:absolute;top:100%;left:0;right:0;background:var(--bg-card);border:1px solid var(--bd2);border-radius:6px;z-index:10;max-height:180px;overflow-y:auto;box-shadow:0 4px 12px rgba(0,0,0,.2)"></div>
          </div>
          <div>
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Ofício <span style="color:var(--rose)">*</span></label>
            <select id="ofc-f-cargo" onchange="oficialToggleCampos()" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
              <option value="">— Selecione —</option>
              <option value="pastor">Pastor</option>
              <option value="presbitero">Presbítero</option>
              <option value="diacono">Diácono</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Status</label>
            <select id="ofc-f-status" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
              <option value="ativo">Ativo</option>
              <option value="especial">Especial</option>
              <option value="licenciado">Licenciado</option>
              <option value="afastado">Afastado</option>
              <option value="transferido">Transferido</option>
              <option value="falecido">Falecido</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Data de Posse</label>
            <input id="ofc-f-posse" type="date" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
          </div>
          <div id="ofc-wrap-fim">
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Fim do Mandato</label>
            <input id="ofc-f-fim" type="date" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
          </div>
          <div>
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Ata de Ordenação</label>
            <input id="ofc-f-ata" type="text" placeholder="Ex: Ata nº 1298, de 12/12/2024" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
          </div>
          <div id="ofc-wrap-mand">
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Nº do Mandato</label>
            <input id="ofc-f-mandato" type="number" min="1" placeholder="1" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none">
          </div>
          <div style="grid-column:1/-1">
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Observações</label>
            <textarea id="ofc-f-obs" style="width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;min-height:60px;resize:vertical;box-sizing:border-box"></textarea>
          </div>
        </div>
        <div style="padding:14px 16px;border-top:1px solid var(--bd1);display:flex;justify-content:flex-end;gap:8px">
          <button onclick="document.getElementById('oficial-modal').remove()" style="background:var(--bg-surface);border:1px solid var(--bd1);border-radius:6px;padding:8px 12px;color:var(--tx2);cursor:pointer">Cancelar</button>
          <button onclick="oficialSalvarRegistro()" style="background:var(--sky);border:none;border-radius:6px;padding:8px 16px;color:#fff;font-weight:600;cursor:pointer">💾 Salvar</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    if (id) _oficialCarregarParaEditar(id);
  }

  function oficialToggleCampos() {
    const isPastor = (_el('ofc-f-cargo') || {}).value === 'pastor';
    ['ofc-wrap-fim', 'ofc-wrap-mand'].forEach(wid => {
      const el = _el(wid);
      if (el) el.style.opacity = isPastor ? '.4' : '1';
    });
  }

  async function oficialBuscarPessoa(termo, inpId) {
    const list = _el(inpId + '-list');
    const pid  = _el(inpId + '-pid');
    if (pid) pid.value = '';
    if (!list) return;
    if (termo.length < 2) { list.style.display = 'none'; return; }
    list.innerHTML = `<div style="padding:8px 12px;color:var(--tx3);font-size:11px">Buscando…</div>`;
    list.style.display = 'block';
    try {
      const t   = encodeURIComponent(`*${_ns(termo)}*`);
      const res = await fetch(
        `${apiBaseUrl()}/rest/v1/pessoas?nome_norm=ilike.${t}&select=id,nome&order=nome.asc&limit=15`,
        { headers: apiHeaders() }
      );
      const pessoas = res.ok ? await res.json() : [];
      if (!pessoas.length) {
        list.innerHTML = `<div style="padding:8px 12px;color:var(--tx3);font-size:11px">Nenhuma pessoa encontrada.</div>`;
        return;
      }
      list.innerHTML = pessoas.map(p => `
        <div data-pid="${p.id}" data-nome="${escapeHtml(p.nome)}"
          onclick="oficialSelecionarPessoa('${inpId}',this)"
          style="padding:9px 12px;cursor:pointer;font-size:12px;color:var(--tx1);border-bottom:1px solid var(--bd1)"
          onmouseover="this.style.background='var(--bg-surface2)'" onmouseout="this.style.background=''">
          ${nomePropio(p.nome)}
        </div>`).join('');
    } catch {
      list.innerHTML = `<div style="padding:8px 12px;color:var(--tx3);font-size:11px">Erro na busca.</div>`;
    }
  }

  function oficialSelecionarPessoa(inpId, div) {
    const inp   = _el(inpId);
    const pidEl = _el(inpId + '-pid');
    const list  = _el(inpId + '-list');
    if (inp)   inp.value   = div.dataset.nome;
    if (pidEl) pidEl.value = div.dataset.pid;
    if (list)  list.style.display = 'none';
  }

  async function _oficialCarregarParaEditar(id) {
    try {
      const [resO, resV] = await Promise.all([
        fetch(`${apiBaseUrl()}/rest/v1/oficiais?id=eq.${id}&select=*&limit=1`, { headers: apiHeaders() }),
        fetch(`${apiBaseUrl()}/rest/v1/v_oficiais?id=eq.${id}&select=id,nome&limit=1`, { headers: apiHeaders() }),
      ]);
      const [r] = resO.ok ? await resO.json() : [{}];
      const [v] = resV.ok ? await resV.json() : [{}];
      if (!r) return;
      const sv = (elId, val) => { const el = _el(elId); if (el) el.value = val || ''; };
      sv('ofc-f-nome',     v?.nome || '');
      sv('ofc-f-nome-pid', r.pessoa_id || '');
      sv('ofc-f-cargo',    r.cargo    || '');
      sv('ofc-f-status',   r.status   || 'ativo');
      sv('ofc-f-posse',    r.posse    || '');
      sv('ofc-f-fim',      r.fim_mandato || '');
      sv('ofc-f-ata',      r.ata      || '');
      sv('ofc-f-mandato',  r.mandato_numero || '');
      sv('ofc-f-obs',      r.obs      || '');
      oficialToggleCampos();
    } catch(e) { console.warn('[oficial-editar]', e.message); }
  }

  async function oficialSalvarRegistro() {
    const g    = elId => (_el(elId) || {}).value || null;
    const nome = (_el('ofc-f-nome') || {}).value?.trim();
    const cargo = g('ofc-f-cargo');
    if (!nome)  { T('Campo obrigatório', 'Informe o nome do oficial'); return; }
    if (!cargo) { T('Campo obrigatório', 'Selecione o ofício'); return; }

    const pessoaId = g('ofc-f-nome-pid');
    if (!pessoaId) { T('Campo obrigatório', 'Selecione o oficial clicando na sugestão da lista.'); return; }

    const payload = {
      pessoa_id:      pessoaId,
      cargo,
      status:         g('ofc-f-status') || 'ativo',
      posse:          g('ofc-f-posse')  || null,
      fim_mandato:    g('ofc-f-fim')    || null,
      ata:            g('ofc-f-ata')    || null,
      mandato_numero: g('ofc-f-mandato') ? parseInt(g('ofc-f-mandato'), 10) : null,
      obs:            g('ofc-f-obs')    || null,
    };

    try {
      const api  = apiBaseUrl();
      const hdrs = { ...apiHeaders(), 'Content-Type': 'application/json', Prefer: 'return=minimal' };
      const res  = _oficialId
        ? await fetch(`${api}/rest/v1/oficiais?id=eq.${_oficialId}`, { method: 'PATCH', headers: hdrs, body: JSON.stringify(payload) })
        : await fetch(`${api}/rest/v1/oficiais`, { method: 'POST', headers: hdrs, body: JSON.stringify(payload) });

      if (!res.ok) {
        const det = await res.text();
        const msg = det?.includes('idx_oficiais_ativo') || det?.includes('unique')
          ? 'Este oficial já possui este cargo ativo. Verifique o cadastro existente.'
          : (det || `HTTP ${res.status}`);
        T('Erro ao salvar', msg); return;
      }
      (_el('oficial-modal') || { remove() {} }).remove();
      T('Salvo ✓', `${nomePropio(nome)} — ${cargo}`);
      if (typeof renderOficiaisOrdenados === 'function') renderOficiaisOrdenados();
    } catch(e) { T('Erro', e.message); }
  }

  /* ── Registro no router ───────────────────────────────────── */

  function _anoDefault() {
    try {
      const saved = sessionStorage.getItem('sipen_nom_ano');
      if (saved && !isNaN(+saved)) return parseInt(saved);
    } catch(_) {}
    const d = new Date();
    return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
  }

  function _initView() {
    _anoAtivo = _anoDefault();
    _tabAtiva = 'nomeacoes';
    _tab2     = 'ministerios';
    _nom2Pag  = 1;
    _nom2Busca = ''; _nom2FiltTipo = ''; _nom2FiltFn = '';
    carregarNomeados();
  }

  VIEW_AUTOLOAD['conselho-nomeados'] = { fn: _initView };
  VIEW_AUTOLOAD['conselho-dash']     = { fn: conselhoKpiLoad };

  /* ── Exposição global ─────────────────────────────────────── */

  window.nomTab              = nomTab;
  window.nomFiltrarAno       = nomFiltrarAno;
  window.nomToggle           = nomToggle;
  window.nomImprimir         = nomImprimir;
  window.nomExportarCSV      = nomExportarCSV;
  window.nomExportarExcel    = nomExportarExcel;
  window.nomMenuExportar     = nomMenuExportar;
  window.nomNovoRegistro     = nomNovoRegistro;
  window.nomEditarRegistro   = nomEditarRegistro;
  window.nomMostrarCampos       = nomMostrarCampos;
  window.nomAtualizarNivelOpts  = nomAtualizarNivelOpts;
  window.nomCarregarOrgaos      = nomCarregarOrgaos;
  window.nomCarregarSetores  = nomCarregarSetores;
  window.nomSalvarRegistro   = nomSalvarRegistro;
  window.nomBuscarPessoa     = nomBuscarPessoa;
  /* ── Relatório: ministérios sem nomeações ─────────────────── */

  async function nomRelatorioVazios(anoBase, anoAlvo) {
    anoBase = anoBase || (_anoAtivo > new Date().getFullYear() ? _anoAtivo - 1 : new Date().getFullYear() - 1);
    anoAlvo = anoAlvo || anoBase + 1;

    T('Aguarde', `Comparando ${anoBase} → ${anoAlvo}…`);

    const hdrs = apiHeaders();
    const api  = apiBaseUrl();

    const [r26, r27] = await Promise.all([
      fetch(`${api}/rest/v1/nomeados?ano=eq.${anoBase}&deleted_at=is.null&limit=2000`, { headers: hdrs }),
      fetch(`${api}/rest/v1/nomeados?ano=eq.${anoAlvo}&deleted_at=is.null&limit=2000`, { headers: hdrs }),
    ]);

    const nom26 = r26.ok ? await r26.json() : [];
    const nom27 = r27.ok ? await r27.json() : [];

    if (!nom26.length) { T('Sem dados', `Nenhum nomeado encontrado em ${anoBase}.`); return; }

    const _norm = s => (s || '').trim().toLowerCase()
      .normalize('NFD').replace(/\p{Diacritic}/gu, '');

    // Agrupa 2026 por orgao → lista de pessoas
    const orgaos26 = {};
    nom26.forEach(r => {
      const k = (r.orgao || '').trim();
      if (!k) return;
      const kn = _norm(k);
      if (!orgaos26[kn]) orgaos26[kn] = { label: k, pessoas: [] };
      orgaos26[kn].pessoas.push(r);
    });

    // Orgaos que JÁ têm alguém em 2027 (normalizado)
    const comNomeados27 = new Set(nom27.map(r => _norm(r.orgao)).filter(Boolean));

    // Faltantes: estavam em 2026, nenhum em 2027
    const vazios = Object.keys(orgaos26)
      .filter(kn => !comNomeados27.has(kn))
      .sort((a, b) => orgaos26[a].label.localeCompare(orgaos26[b].label, 'pt-BR'));

    if (!vazios.length) {
      T('Tudo preenchido!', `Todos os ministérios de ${anoBase} já têm nomeados em ${anoAlvo}.`);
      return;
    }

    const hoje = new Date().toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' });

    const linhas = vazios.map(kn => {
      const { label, pessoas: pessoas26 } = orgaos26[kn];
      const nomes = pessoas26
        .slice().sort((a, b) => _nivelOrdem(a) - _nivelOrdem(b))
        .map(p => `<tr>
          <td style="padding:4px 8px;color:#333;font-size:11px">${nomePropio(p.nome) || '—'}</td>
          <td style="padding:4px 8px;color:#777;font-size:11px">${p.cargo || '—'}</td>
        </tr>`).join('');
      return `
        <tr style="background:#fafafa;border-top:2px solid #e9e9e9">
          <td colspan="2" style="padding:10px 8px 4px;font-size:12px;font-weight:700;color:#1a1a1a">${label}</td>
        </tr>
        <tr>
          <td colspan="2" style="padding:0 8px 2px">
            <span style="font-size:10px;color:#888;font-style:italic">${anoBase}: ${pessoas26.length} pessoa${pessoas26.length !== 1 ? 's' : ''} — sem nenhuma nomeação para ${anoAlvo} ainda</span>
          </td>
        </tr>
        ${nomes}`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Ministérios sem nomeações ${anoAlvo}</title>
<style>
  * { box-sizing:border-box; margin:0; padding:0 }
  body { font-family:'Helvetica Neue',Arial,sans-serif; color:#1a1a1a; background:#fff; padding:32px 40px; max-width:720px; margin:0 auto }
  h1 { font-size:20px; font-weight:800; color:#1a1a1a; margin-bottom:4px }
  .sub { font-size:12px; color:#666; margin-bottom:24px }
  .aviso { background:#fff8e1; border-left:3px solid #f59e0b; padding:12px 16px; border-radius:0 6px 6px 0; margin-bottom:24px; font-size:12px; color:#78350f }
  table { width:100%; border-collapse:collapse; margin-bottom:8px }
  th { font-size:9.5px; text-transform:uppercase; letter-spacing:.06em; color:#999; padding:4px 8px; border-bottom:1px solid #e0e0e0; text-align:left }
  .rodape { margin-top:32px; padding-top:16px; border-top:1px solid #e0e0e0; font-size:11px; color:#999 }
  .total { background:#f3f4f6; border-radius:6px; padding:10px 14px; margin-bottom:24px; font-size:12px }
  .total strong { color:#d97706 }
  @media print { body { padding:20px 24px } }
</style>
</head>
<body>
  <h1>Ministérios sem nomeações — ${anoAlvo}</h1>
  <p class="sub">Gerado em ${hoje} · Base de referência: nomeações de ${anoBase}</p>

  <div class="aviso">
    <strong>Prezados líderes,</strong><br>
    Os ministérios listados abaixo <strong>ainda não possuem nenhum nomeado registrado para ${anoAlvo}</strong>.
    Por favor, encaminhe os nomes dos responsáveis à secretaria da igreja para que as nomeações possam ser oficializadas.
  </div>

  <div class="total">
    <strong>${vazios.length}</strong> ministério${vazios.length !== 1 ? 's' : ''} pendente${vazios.length !== 1 ? 's' : ''} de ${anoBase === anoAlvo - 1 ? anoBase : ''} (de um total de ${Object.keys(orgaos26).length} com nomeações em ${anoBase})
  </div>

  <table>
    <thead>
      <tr>
        <th>Ministério / Órgão</th>
        <th>Cargo (referência ${anoBase})</th>
      </tr>
    </thead>
    <tbody>${linhas}</tbody>
  </table>

  <div class="rodape">
    Relatório gerado pelo SIPEN — Sistema de Gestão da IPPenha · ${hoje}
  </div>
</body>
</html>`;

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  }

  function _nivelOrdem(r) {
    const ORD = ['supervisor','presidente','vice_presidente','coordenador','secretario','tesoureiro','lider_area'];
    const n = r.nivel || r.funcao_lider || '';
    const i = ORD.indexOf(n);
    return i === -1 ? 99 : i;
  }

  window.nomSelecionarPessoa = nomSelecionarPessoa;
  window.nomDuplicarAno      = nomDuplicarAno;
  window.nomDupMarcarTodos   = nomDupMarcarTodos;
  window.nomConfirmarDuplicacao = nomConfirmarDuplicacao;
  window.nomDuplicarOrgao    = nomDuplicarOrgao;
  window.nomBuscarLista      = nomBuscarLista;
  window.nomRelatorioVazios  = nomRelatorioVazios;
  window._el                 = window._el || ((id) => document.getElementById(id));

  window.oficialNovoRegistro     = oficialNovoRegistro;
  window.oficialToggleCampos     = oficialToggleCampos;
  window.oficialBuscarPessoa     = oficialBuscarPessoa;
  window.oficialSelecionarPessoa = oficialSelecionarPessoa;
  window.oficialSalvarRegistro   = oficialSalvarRegistro;

  // Fecha o menu ⋯ de Nomeados ao clicar fora
  document.addEventListener('click', e => {
    const wrap = document.getElementById('nom-more-wrap');
    if (wrap && !wrap.contains(e.target)) wrap.classList.remove('open');
  });

  /* ══════════════════════════════════════════════════════════════
     NOVA UI — Gestão de Nomeações (tabs + tabela)
  ══════════════════════════════════════════════════════════════ */

  function _atualizarKpis2() {
    const governo = _rows.filter(r => r.tipo_nomeacao === 'governo');
    const lideres = _rows.filter(r => r.tipo_nomeacao === 'lider');
    const orgaos  = [...new Set(_rows.map(r => r.orgao).filter(Boolean))];
    _sv('nom2-kpi-gov',  governo.length + lideres.length);
    _sv('nom2-kpi-mins', orgaos.length);
    // nom-kpi-total já é preenchido por _atualizarKpis()
  }

  function _nom2SetFiltros(visible) {
    const f = _el('nom2-filters');
    const g = _el('nom2-busca-geral-wrap');
    if (f) f.style.display = visible ? '' : 'none';
    if (g) g.style.display = !visible ? '' : 'none';
  }

  function nomTab2(tab, btn) {
    _tab2    = tab;
    _nom2Pag = 1;
    // #4: limpa filtros ao trocar de aba para evitar mistura de dados entre listas
    _nom2Busca = ''; _nom2FiltTipo = ''; _nom2FiltFn = '';
    const b = _el('nom2-busca');     if (b) b.value = '';
    const t = _el('nom2-fil-tipo');  if (t) t.value = '';
    const f = _el('nom2-fil-funcao');if (f) f.value = '';

    document.querySelectorAll('.nom2-tab').forEach(t => t.classList.remove('on'));
    if (btn) btn.classList.add('on');

    const hasTable = ['ministerios','sociedades','congregacoes'].includes(tab);
    _nom2SetFiltros(hasTable);

    // #2: adapta botão primário ao contexto da aba
    _nom2AtualizarBotoes(tab);

    _renderTabAtiva2();
  }

  function _nom2AtualizarBotoes(tab) {
    const btn = document.querySelector('#v-conselho-nomeados .nom2-actions-row .nom2-btn-pri');
    if (!btn) return;
    const svgPlus = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
    if (tab === 'oficiais') {
      btn.innerHTML = `${svgPlus} Novo Oficial`;
      btn.onclick = () => oficialNovoRegistro();
    } else {
      btn.innerHTML = `${svgPlus} Nova nomeação`;
      btn.onclick = () => nomNovoRegistro();
    }
  }

  function _nom2AnoCheck() {
    const anoAtual = new Date().getFullYear();

    // Atualiza badge no header (sempre visível)
    const badge = _el('nom2-ano-badge');
    if (badge) {
      const isFuturo = _anoAtivo > anoAtual;
      const isPassado = _anoAtivo < anoAtual;
      const cor = isFuturo ? 'var(--sky)' : isPassado ? 'var(--amber)' : 'var(--gr)';
      const bg  = isFuturo ? 'rgba(56,189,248,0.12)' : isPassado ? 'rgba(224,138,42,0.12)' : 'rgba(48,209,88,0.12)';
      const brd = isFuturo ? 'rgba(56,189,248,0.3)' : isPassado ? 'rgba(224,138,42,0.3)' : 'rgba(48,209,88,0.3)';
      badge.style.cssText = `font-size:12px;font-weight:700;padding:4px 12px;border-radius:20px;background:${bg};color:${cor};border:1px solid ${brd};white-space:nowrap`;
      badge.textContent = `Exercício ${_anoAtivo}`;
    }

    // Banner abaixo dos KPIs (só quando não é o ano atual)
    const banId = 'nom2-ano-banner';
    let ban = _el(banId);
    if (_anoAtivo !== anoAtual) {
      if (!ban) {
        ban = document.createElement('div');
        ban.id = banId;
        ban.style.cssText = 'margin:0;padding:8px 16px;background:rgba(224,138,42,0.12);border-left:3px solid var(--amber);color:var(--amber);font-size:11.5px;font-weight:600';
        const kpiRow = document.querySelector('#v-conselho-nomeados .nom2-kpi-row');
        if (kpiRow) kpiRow.after(ban);
      }
      const label = _anoAtivo > anoAtual ? 'planejamento antecipado' : 'exercício encerrado';
      ban.textContent = `Exercício ${_anoAtivo} ativo — ${label}. Tudo que você cadastrar vai para ${_anoAtivo}.`;
    } else if (ban) {
      ban.remove();
    }
  }

  function _renderTabOficiais() {
    const ct = _el('nom-main-container');
    if (!ct) return;
    ct.innerHTML = `
      <div class="kpis c4" style="margin-bottom:14px">
        <div class="kpi"><div class="kpi-ico" style="background:rgba(74,156,245,0.15);color:var(--sky)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div><div class="kpi-body"><div class="kpi-lbl">Ordenados ativos</div><div class="kpi-val" id="ord-kpi-total">—</div><div class="kpi-d nu" id="ord-kpi-detalhe">carregando…</div></div></div>
        <div class="kpi"><div class="kpi-ico" style="background:rgba(139,111,212,0.15);color:var(--violet)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="8" x2="22" y2="8"/></svg></div><div class="kpi-body"><div class="kpi-lbl">Pastores</div><div class="kpi-val" id="ord-kpi-pastores">—</div></div></div>
        <div class="kpi"><div class="kpi-ico" style="background:rgba(74,156,245,0.15);color:var(--sky)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div><div class="kpi-body"><div class="kpi-lbl">Presbíteros</div><div class="kpi-val" id="ord-kpi-presbs">—</div></div></div>
        <div class="kpi"><div class="kpi-ico" style="background:rgba(224,138,42,0.15);color:var(--amber)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></div><div class="kpi-body"><div class="kpi-lbl">Diáconos</div><div class="kpi-val" id="ord-kpi-diac">—</div></div></div>
      </div>
      <div class="card" style="margin-bottom:14px">
        <div class="ctit">Pastores <span class="csub">— ofício permanente · supervisão e governo</span><span class="cact" onclick="renderOficiaisOrdenados()">↻ Atualizar</span></div>
        <div id="ord-pastores-list"><div style="color:var(--tx3);font-size:11px">Carregando…</div></div>
      </div>
      <div class="card" style="margin-bottom:14px">
        <div class="ctit">Presbíteros <span class="csub">— Quadro oficial · AGE 28/04/2024</span></div>
        <div id="ord-presbs-list"><div style="color:var(--tx3);font-size:11px">Carregando…</div></div>
      </div>
      <div class="card">
        <div class="ctit">Diáconos <span class="csub">— Quadro oficial · AGE 28/04/2024</span></div>
        <div id="ord-diac-list"><div style="color:var(--tx3);font-size:11px">Carregando…</div></div>
      </div>`;
    if (typeof renderOficiaisOrdenados === 'function') renderOficiaisOrdenados();
  }

  function _renderTabAtiva2() {
    switch (_tab2) {
      case 'oficiais':     _renderTabOficiais(); break;
      case 'ministerios':  _renderTabMinisterios(); break;
      case 'sociedades':   _renderTabOrgaos('sociedade', 'sociedades'); break;
      case 'congregacoes': _renderTabOrgaos('congregacao', 'congregações'); break;
      case 'historico':
        _tabAtiva = 'historico';
        _nom2SetFiltros(false);
        _renderHistorico();
        break;
      default: // 'geral'
        _tabAtiva = 'nomeacoes';
        _nom2SetFiltros(false);
        const gw = _el('nom2-busca-geral-wrap');
        if (gw) gw.style.display = '';
        _renderNomeacoes();
    }
  }

  function _nom2Inicial(nome) {
    return (nome || '?').trim()[0].toUpperCase();
  }

  function _nom2FiltrarGrupos(grupos) {
    if (_nom2Busca) {
      const q = _ns(_nom2Busca);
      grupos = grupos.filter(g =>
        _ns(g.nome).includes(q) ||
        g.pessoas.some(p => _ns(p.nome || '').includes(q) || _ns(p.cargo || '').includes(q))
      );
    }
    if (_nom2FiltTipo) {
      grupos = grupos.filter(g => (g.tipo || 'ministerio') === _nom2FiltTipo);
    }
    if (_nom2FiltFn) {
      grupos = grupos.filter(g =>
        g.pessoas.some(p => p.funcao_lider === _nom2FiltFn || p.nivel === _nom2FiltFn)
      );
    }
    return grupos;
  }

  function _nom2RenderTabela(grupos, label) {
    const container = _el('nom-main-container');
    if (!container) return;

    grupos = _nom2FiltrarGrupos(grupos);
    grupos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    const total = grupos.length;
    const totalPags = Math.max(1, Math.ceil(total / _NOM2_POR_PAG));
    if (_nom2Pag > totalPags) _nom2Pag = 1;
    const start = (_nom2Pag - 1) * _NOM2_POR_PAG;
    const page  = grupos.slice(start, start + _NOM2_POR_PAG);

    // #5: orgaos recentemente duplicados (marcados para revisão)
    let _revisaoSet = new Set();
    try { _revisaoSet = new Set(JSON.parse(sessionStorage.getItem('nom2_revisao') || '[]')); } catch(_) {}

    const trs = page.map(g => {
      const sup   = g.pessoas.find(p => p.funcao_lider === 'supervisor'  || p.nivel === 'supervisor');
      const coord = g.pessoas.find(p => p.funcao_lider === 'coordenador' || p.nivel === 'coordenador');
      // #7: "Pendente" em vez de "—" quando supervisor/coordenador está vazio
      const supCell   = sup   ? escapeHtml(nomePropio(sup.nome)   || '—')
                              : '<span style="font-size:10px;color:var(--amber);font-weight:600">Pendente</span>';
      const coordCell = coord ? escapeHtml(nomePropio(coord.nome) || '—')
                              : '<span style="font-size:10px;color:var(--amber);font-weight:600">Pendente</span>';
      const cnt = g.pessoas.length;
      const orgEsc = escapeHtml(g.nome);
      const orgQ = orgEsc.replace(/'/g,"\\'");
      // #5: badge de revisão para ministérios recém-duplicados
      const revisaoBadge = _revisaoSet.has(g.nome)
        ? ' <span title="Copiado do exercício anterior — revise os integrantes" style="font-size:9px;background:rgba(224,138,42,0.15);color:var(--amber);border:1px solid rgba(224,138,42,0.3);border-radius:3px;padding:1px 5px;vertical-align:middle">↻ Revisar</span>'
        : '';
      return `<tr class="nom2-tr" onclick="nom2EditarOrgao('${orgQ}')">
        <td class="nom2-td nom2-td-min">
          <span class="nom2-org-ic">${_nom2Inicial(g.nome)}</span>
          <span class="nom2-org-nome">${orgEsc}${revisaoBadge}</span>
        </td>
        <td class="nom2-td nom2-td-pessoa">${supCell}</td>
        <td class="nom2-td nom2-td-pessoa">${coordCell}</td>
        <td class="nom2-td">
          <span class="nom2-count">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            ${cnt}
          </span>
        </td>
        <td class="nom2-td"><span class="nom2-badge-ativo">Ativo</span></td>
        <td class="nom2-td nom2-td-ac">
          <button class="nom2-ac-btn" title="Editar membros" onclick="event.stopPropagation();nom2EditarOrgao('${orgQ}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="nom2-ac-btn" title="Novo integrante" onclick="event.stopPropagation();nom2EditarOrgao('${orgQ}',true)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </td>
      </tr>`;
    }).join('');

    // Paginação
    let pagBtns = '';
    if (totalPags > 1) {
      const nums = [];
      for (let p = 1; p <= totalPags; p++) {
        if (p === 1 || p === totalPags || Math.abs(p - _nom2Pag) <= 1) nums.push(p);
      }
      pagBtns = nums.map((p, i, arr) => {
        const sep = i > 0 && p - arr[i - 1] > 1 ? `<span class="nom2-pag-sep">…</span>` : '';
        return `${sep}<button class="nom2-pag-btn${p === _nom2Pag ? ' on' : ''}" onclick="nom2Pag(${p})">${p}</button>`;
      }).join('');
    }

    container.innerHTML = `
      <div class="nom2-tbl-wrap">
        <table class="nom2-tbl">
          <thead><tr>
            <th class="nom2-th">${label.charAt(0).toUpperCase() + label.slice(1)}</th>
            <th class="nom2-th">Supervisão</th>
            <th class="nom2-th">Coordenação</th>
            <th class="nom2-th">Integrantes</th>
            <th class="nom2-th">Situação</th>
            <th class="nom2-th"></th>
          </tr></thead>
          <tbody>${trs || `<tr><td colspan="6" class="nom2-vazio-td">Nenhum registro encontrado.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="nom2-pag-wrap">
        <span class="nom2-pag-info">
          ${total > _NOM2_POR_PAG
            ? `Exibindo ${start + 1}–${Math.min(start + _NOM2_POR_PAG, total)} de ${total} ${label}`
            : `${total} ${label}`}
        </span>
        ${pagBtns ? `<div class="nom2-pag-btns">
          <button class="nom2-pag-btn" onclick="nom2Pag(${_nom2Pag - 1})" ${_nom2Pag <= 1 ? 'disabled' : ''}>‹</button>
          ${pagBtns}
          <button class="nom2-pag-btn" onclick="nom2Pag(${_nom2Pag + 1})" ${_nom2Pag >= totalPags ? 'disabled' : ''}>›</button>
        </div>` : ''}
      </div>`;
  }

  function _buildGrupos(tipoFiltro) {
    const grupos = {};
    _rows.forEach(r => {
      const orgao = (r.orgao || '').trim();
      if (!orgao) return;
      const tipo = r.orgao_tipo || r.tipo_membro || 'ministerio';
      if (tipoFiltro && tipo !== tipoFiltro) return;
      if (!grupos[orgao]) grupos[orgao] = { nome: orgao, tipo, pessoas: [] };
      grupos[orgao].pessoas.push(r);
    });
    return Object.values(grupos);
  }

  function _renderTabMinisterios() {
    // Exclui governança/sociedade/congregação — mostra só ministérios
    const EXCLUIR = new Set(['governo','sociedade','congregacao']);
    const grupos = _buildGrupos(null).filter(g => !EXCLUIR.has(g.tipo));
    _nom2RenderTabela(grupos, 'ministérios');
  }

  function _renderTabOrgaos(tipo, labelPlural) {
    _nom2RenderTabela(_buildGrupos(tipo), labelPlural);
  }

  function nom2AbrirOrgao(orgao) {
    const nomBuscaEl = _el('nom-busca');
    if (nomBuscaEl) { nomBuscaEl.value = orgao; nomBuscarLista(orgao); }
    const btn = _el('nom2-tab-geral');
    _tab2 = 'geral';
    document.querySelectorAll('.nom2-tab').forEach(t => t.classList.remove('on'));
    if (btn) btn.classList.add('on');
    _nom2SetFiltros(false);
    const gw = _el('nom2-busca-geral-wrap');
    if (gw) gw.style.display = '';
    _renderNomeacoes();
  }

  /* ── Página de detalhe do ministério ───────────────────────── */

  let _minDetNome = null;
  let _minDetId   = null;
  let _minDetTab  = 'geral';

  async function nom2EditarOrgao(orgaoNome) {
    _minDetNome = orgaoNome;
    _minDetTab  = 'geral';
    // #5: remove orgao da lista de revisão quando o usuário o abre
    try {
      const revisao = JSON.parse(sessionStorage.getItem('nom2_revisao') || '[]');
      const idx = revisao.indexOf(orgaoNome);
      if (idx !== -1) { revisao.splice(idx, 1); sessionStorage.setItem('nom2_revisao', JSON.stringify(revisao)); }
    } catch(_) {}

    // Oculta a view de tabela, mostra a área de detalhe
    const layout  = document.querySelector('#v-conselho-nomeados .nom2-layout');
    const filters = document.querySelector('#v-conselho-nomeados .nom2-filters');
    const tabs    = document.querySelector('#v-conselho-nomeados .nom2-tabs-wrap');
    const hdr     = document.querySelector('#v-conselho-nomeados .nom2-hdr');
    const acts    = document.querySelector('#v-conselho-nomeados .nom2-actions-row');
    const kpis    = document.querySelector('#v-conselho-nomeados .nom2-kpi-row');
    const anoBan = _el('nom2-ano-banner');
    [layout, filters, tabs, hdr, acts, kpis, anoBan].forEach(el => { if (el) el.style.display = 'none'; });

    let det = _el('nom2-min-det');
    if (!det) {
      det = document.createElement('div');
      det.id = 'nom2-min-det';
      document.getElementById('v-conselho-nomeados').appendChild(det);
    }
    det.style.display = '';
    det.innerHTML = `<div style="padding:48px 0;text-align:center;color:var(--tx3);font-size:13px">Carregando…</div>`;

    // Busca dados do ministério e nomeados em paralelo
    const enc = encodeURIComponent(orgaoNome);
    const [rMin, rNom] = await Promise.all([
      fetch(`${apiBaseUrl()}/rest/v1/ministerios?nome=ilike.${enc}&select=id,nome,descricao,tipo,ativo&limit=1`, { headers: apiHeaders() }),
      fetch(`${apiBaseUrl()}/rest/v1/nomeados?orgao=ilike.${enc}&ano=eq.${_anoAtivo}&deleted_at=is.null&order=nivel.asc,nome.asc&select=id,nome,nivel,funcao_lider,cargo,status,suborgao`, { headers: apiHeaders() }),
    ]);
    const mins = rMin.ok ? await rMin.json() : [];
    const noms = rNom.ok ? await rNom.json() : [];
    const min = mins[0] || { nome: orgaoNome, descricao: '', ativo: true };
    _minDetId = min.id || null;

    _nom2RenderMinDet(min, noms);
  }

  function _nom2RenderMinDet(min, noms) {
    const det = _el('nom2-min-det');
    if (!det) return;

    const INP = `width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:12px;padding:8px 10px;outline:none;box-sizing:border-box`;
    const LBL = `display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:5px;font-weight:600`;
    const FUNC_LABEL = { supervisor:'Supervisor', coordenador:'Coordenador', conselheiro:'Conselheiro', lider_area:'Líder de Área', membro:'Membro' };

    const topLevel = noms.filter(p => !p.suborgao);
    const sup   = topLevel.find(p => p.nivel === 'supervisor'  || p.funcao_lider === 'supervisor');
    const coord = topLevel.find(p => p.nivel === 'coordenador' || p.funcao_lider === 'coordenador');

    // ── Tabs ──
    const tabBtn = (id, label, count) => {
      const active = _minDetTab === id;
      return `<button onclick="nom2MinDetTab('${id}')"
        style="padding:10px 16px;background:none;border:none;border-bottom:2px solid ${active ? 'var(--gr)' : 'transparent'};
        color:${active ? 'var(--gr)' : 'var(--tx2)'};font-size:13px;font-weight:${active ? '700':'500'};cursor:pointer;white-space:nowrap">
        ${label}${count != null ? ` <span style="font-size:11px;background:var(--bd2);padding:1px 6px;border-radius:10px;margin-left:4px">${count}</span>` : ''}
      </button>`;
    };

    // ── Busca com autocomplete (helper) ──
    const autocompleteField = (id, label, currentNome, currentId) => `
      <div>
        <label style="${LBL}">${label}</label>
        <div style="position:relative">
          <input id="${id}" type="text" value="${escapeHtml(currentNome)}" placeholder="Buscar por nome…" autocomplete="off"
            oninput="nomBuscarPessoa(this)"
            style="${INP}">
          <input type="hidden" id="${id}-pid" value="${currentId || ''}">
          <div id="${id}-list" style="display:none;position:absolute;top:100%;left:0;right:0;background:var(--bg-card);border:1px solid var(--bd2);border-radius:6px;z-index:20;max-height:160px;overflow-y:auto;box-shadow:0 4px 12px rgba(0,0,0,.2)"></div>
        </div>
      </div>`;

    // ── Funções únicas derivadas dos nomeados ──
    const funcMap = {};
    noms.forEach(p => {
      const fn = p.cargo || FUNC_LABEL[p.nivel] || FUNC_LABEL[p.funcao_lider] || p.nivel || '—';
      if (!funcMap[fn]) funcMap[fn] = 0;
      funcMap[fn]++;
    });
    const funcRows = Object.entries(funcMap).map(([fn, cnt]) =>
      `<tr style="border-bottom:1px solid var(--bd1)">
        <td style="padding:9px 12px;font-size:12px;font-weight:600;color:var(--tx1)">${escapeHtml(fn)}</td>
        <td style="padding:9px 12px;font-size:11.5px;color:var(--tx3)">${cnt} pessoa${cnt !== 1 ? 's' : ''}</td>
        <td style="padding:9px 12px;text-align:right">
          <button onclick="nom2MinDetAddMembro()" title="Adicionar membro com esta função"
            style="background:none;border:none;cursor:pointer;color:var(--tx3);padding:2px 5px;font-size:13px">+</button>
        </td>
      </tr>`
    ).join('') || `<tr><td colspan="3" style="padding:20px;text-align:center;color:var(--tx3);font-size:12px">Nenhuma função cadastrada</td></tr>`;

    // ── Integrantes rows ──
    const intRows = noms.map(p => {
      const fn  = p.cargo || FUNC_LABEL[p.nivel] || FUNC_LABEL[p.funcao_lider] || '—';
      const org = escapeHtml((_minDetNome || '').replace(/'/g, "\\'"));
      return `<tr style="border-bottom:1px solid var(--bd1)">
        <td style="padding:9px 12px;font-size:12px;color:var(--tx1)">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--skybg);color:var(--sky);font-size:10px;font-weight:700;margin-right:8px;flex-shrink:0">${_nom2Inicial(p.nome)}</span>
          ${escapeHtml(nomePropio(p.nome) || p.nome)}
        </td>
        <td style="padding:9px 12px">
          <span style="font-size:11px;background:var(--bd1);color:var(--tx2);padding:2px 8px;border-radius:10px">${escapeHtml(fn)}</span>
        </td>
        <td style="padding:9px 12px">
          <span style="font-size:11px;color:var(--gr);font-weight:600">● Ativo</span>
        </td>
        <td style="padding:9px 12px;text-align:right;white-space:nowrap">
          <button onclick="nomEditarRegistro('${p.id}')" title="Editar"
            style="background:none;border:none;cursor:pointer;color:var(--tx3);padding:3px 6px;border-radius:4px;font-size:13px">✎</button>
          <button onclick="nom2RemoverNomeado('${p.id}',this,'${org}')" title="Remover"
            style="background:none;border:none;cursor:pointer;color:var(--rose);padding:3px 6px;border-radius:4px;font-size:13px">🗑</button>
        </td>
      </tr>`;
    }).join('');

    const tblIntegrantes = `
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:var(--bg-surface2)">
            <th style="padding:8px 12px;text-align:left;font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Nome</th>
            <th style="padding:8px 12px;text-align:left;font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Função(ões)</th>
            <th style="padding:8px 12px;text-align:left;font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Situação</th>
            <th style="padding:8px 12px;text-align:right;font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Ações</th>
          </tr>
        </thead>
        <tbody>${intRows || `<tr><td colspan="4" style="padding:24px;text-align:center;color:var(--tx3);font-size:12px">Nenhum integrante neste exercício</td></tr>`}</tbody>
      </table>`;

    // ── Conteúdo por tab ──
    const geralContent = `
      <!-- Informações do Ministério -->
      <div style="background:var(--bg-card);border:1px solid var(--bd1);border-radius:8px;padding:20px;margin-bottom:16px">
        <div style="font-size:13px;font-weight:700;color:var(--tx1);margin-bottom:16px;display:flex;align-items:center;gap:8px">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
          Informações do Ministério
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
          <div style="display:flex;flex-direction:column;gap:12px">
            <div>
              <label style="${LBL}">Nome do ministério <span style="color:var(--rose)">*</span></label>
              <input id="nm2-nome" value="${escapeHtml(min.nome || '')}" style="${INP}">
            </div>
            <div>
              <label style="${LBL}">Descrição</label>
              <textarea id="nm2-desc" style="${INP};min-height:88px;resize:vertical">${escapeHtml(min.descricao || '')}</textarea>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div>
              <label style="${LBL}">Situação</label>
              <select id="nm2-ativo" style="${INP}">
                <option value="true"  ${min.ativo !== false ? 'selected' : ''}>● Ativo</option>
                <option value="false" ${min.ativo === false ? 'selected' : ''}>Inativo</option>
              </select>
            </div>
            ${autocompleteField('nm2-sup', 'Supervisor', nomePropio(sup?.nome) || sup?.nome || '', sup?.pessoa_id || '')}
            ${autocompleteField('nm2-coord', 'Coordenador', nomePropio(coord?.nome) || coord?.nome || '', coord?.pessoa_id || '')}
          </div>
        </div>
      </div>

      <!-- Dois cards lado a lado -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <!-- Integrantes -->
        <div style="background:var(--bg-card);border:1px solid var(--bd1);border-radius:8px;padding:20px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
            <div style="font-size:13px;font-weight:700;color:var(--tx1);display:flex;align-items:center;gap:8px">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              Integrantes do Ministério
            </div>
            <button onclick="nom2MinDetAddMembro()"
              style="background:var(--gr);color:#fff;border:none;border-radius:6px;padding:5px 11px;font-size:11.5px;font-weight:600;cursor:pointer">
              + Adicionar integrante
            </button>
          </div>
          <div style="border:1px solid var(--bd1);border-radius:6px;overflow:hidden">${tblIntegrantes}</div>
        </div>

        <!-- Funções -->
        <div style="background:var(--bg-card);border:1px solid var(--bd1);border-radius:8px;padding:20px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
            <div style="font-size:13px;font-weight:700;color:var(--tx1);display:flex;align-items:center;gap:8px">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              Funções do Ministério
            </div>
            <button onclick="nom2MinDetAddMembro()"
              style="background:var(--gr);color:#fff;border:none;border-radius:6px;padding:5px 11px;font-size:11.5px;font-weight:600;cursor:pointer">
              + Nova função
            </button>
          </div>
          <div style="border:1px solid var(--bd1);border-radius:6px;overflow:hidden">
            <table style="width:100%;border-collapse:collapse">
              <thead>
                <tr style="background:var(--bg-surface2)">
                  <th style="padding:8px 12px;text-align:left;font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Função</th>
                  <th style="padding:8px 12px;text-align:left;font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Pessoas</th>
                  <th style="padding:8px 12px;text-align:right;font-size:10px;color:var(--tx3);font-weight:600;text-transform:uppercase;letter-spacing:.06em">Ações</th>
                </tr>
              </thead>
              <tbody>${funcRows}</tbody>
            </table>
          </div>
        </div>
      </div>`;

    const intContent = `
      <div style="background:var(--bg-card);border:1px solid var(--bd1);border-radius:8px;padding:20px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
          <div style="font-size:13px;font-weight:700;color:var(--tx1)">Integrantes do Ministério</div>
          <button onclick="nom2MinDetAddMembro()"
            style="background:var(--gr);color:#fff;border:none;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer">
            + Adicionar integrante
          </button>
        </div>
        <div style="border:1px solid var(--bd1);border-radius:6px;overflow:hidden">${tblIntegrantes}</div>
      </div>`;

    det.innerHTML = `
      <div style="margin-bottom:16px">
        <button onclick="nom2MinDetVoltar()"
          style="background:none;border:1px solid var(--bd2);border-radius:6px;padding:6px 12px;font-size:12px;color:var(--tx2);cursor:pointer">
          ← Voltar
        </button>
      </div>

      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:20px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:14px">
          <div style="width:52px;height:52px;border-radius:10px;background:rgba(48,209,88,0.12);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;color:var(--gr);flex-shrink:0">
            ${_nom2Inicial(min.nome)}
          </div>
          <div>
            <div style="font-size:9px;text-transform:uppercase;letter-spacing:.12em;color:var(--tx3);font-weight:600;margin-bottom:2px">Ministério</div>
            <div style="font-size:20px;font-weight:800;color:var(--tx1)">${escapeHtml(min.nome)}</div>
            <div style="font-size:11.5px;color:var(--tx3);margin-top:2px">Gerencie as informações, funções e integrantes do ministério.</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span style="background:rgba(48,209,88,0.12);color:var(--gr);border:1px solid rgba(48,209,88,0.3);border-radius:20px;padding:5px 12px;font-size:12px;font-weight:600">
            ● ${min.ativo !== false ? 'Ativo' : 'Inativo'}
          </span>
          <select onchange="nom2MinDetMudarAno(this.value)"
            style="font-size:12px;color:var(--tx2);background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;padding:5px 10px;outline:none;cursor:pointer">
            ${[_anoAtivo - 1, _anoAtivo, _anoAtivo + 1].map(a => `<option value="${a}" ${a === _anoAtivo ? 'selected' : ''}>Exercício: ${a}</option>`).join('')}
          </select>
          <button onclick="nom2MinDetExcluir()"
            style="background:none;border:1px solid var(--red,#ef4444);color:var(--red,#ef4444);border-radius:6px;padding:7px 14px;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            Excluir
          </button>
          <button id="nm2-btn-salvar" onclick="nom2MinDetSalvar()"
            style="background:var(--gr);color:#fff;border:none;border-radius:6px;padding:7px 16px;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            Salvar alterações
          </button>
        </div>
      </div>

      <div style="display:flex;border-bottom:1px solid var(--bd1);margin-bottom:20px;overflow-x:auto">
        ${tabBtn('geral','Geral',null)}
        ${tabBtn('integrantes','Integrantes',noms.length)}
      </div>

      <div id="nm2-det-content">${_minDetTab === 'geral' ? geralContent : intContent}</div>`;

    det._noms = noms;
    det._min  = min;
  }

  function nom2MinDetMudarAno(ano) {
    _anoAtivo = parseInt(ano);
    try { sessionStorage.setItem('sipen_nom_ano', String(_anoAtivo)); } catch(_) {}
    const sel = _el('nom-ano-sel');
    if (sel) sel.value = String(_anoAtivo);
    if (_minDetNome) nom2EditarOrgao(_minDetNome);
  }

  function nom2MinDetTab(tab) {
    _minDetTab = tab;
    const det = _el('nom2-min-det');
    if (!det || !det._min) return;
    _nom2RenderMinDet(det._min, det._noms);
  }

  function nom2MinDetVoltar() {
    const det = _el('nom2-min-det');
    if (det) det.style.display = 'none';
    const view = document.getElementById('v-conselho-nomeados');
    if (view) {
      view.querySelectorAll('.nom2-layout,.nom2-filters,.nom2-tabs-wrap,.nom2-hdr,.nom2-actions-row,.nom2-kpi-row')
          .forEach(el => { el.style.display = ''; });
      const anoBan = _el('nom2-ano-banner');
      if (anoBan) anoBan.style.display = '';
    }
    _minDetNome = null;
    _minDetId   = null;
  }

  async function nom2MinDetSalvar() {
    const nome  = (_el('nm2-nome')  || {}).value?.trim();
    const desc  = (_el('nm2-desc')  || {}).value?.trim() || null;
    const ativo = (_el('nm2-ativo') || {}).value !== 'false';

    if (!nome) { T('Campo obrigatório', 'Informe o nome do ministério.'); return; }

    const btn = _el('nm2-btn-salvar');
    if (btn) { btn.disabled = true; btn.textContent = 'Salvando…'; }

    const api  = apiBaseUrl();
    const hdrs = { ...apiHeaders(), 'Content-Type': 'application/json', 'Prefer': 'return=minimal' };

    const nomeAntigo = _minDetNome;
    const nomeou     = nome !== nomeAntigo;

    try {
      // Salva dados do ministério
      if (_minDetId) {
        const r = await fetch(`${api}/rest/v1/ministerios?id=eq.${_minDetId}`, {
          method: 'PATCH', headers: hdrs, body: JSON.stringify({ nome, descricao: desc, ativo }),
        });
        if (!r.ok) throw new Error(await r.text());
      }

      // Se o nome mudou, propaga para todos os registros de nomeados deste orgão
      if (nomeou && nomeAntigo) {
        await fetch(
          `${api}/rest/v1/nomeados?orgao=eq.${encodeURIComponent(nomeAntigo)}&ano=eq.${_anoAtivo}`,
          { method: 'PATCH', headers: hdrs, body: JSON.stringify({ orgao: nome, area: nome }) }
        );
      }

      // Atualiza supervisor se alterado
      const supNome = (_el('nm2-sup')  || {}).value?.trim() || null;
      const supPid  = (_el('nm2-sup-pid')  || {}).value  || null;
      if (supNome) {
        const det  = _el('nom2-min-det');
        const noms = (det?._noms || []).filter(p => !p.suborgao);
        const existing = noms.find(p => p.nivel === 'supervisor' || p.funcao_lider === 'supervisor');
        if (existing) {
          await fetch(`${api}/rest/v1/nomeados?id=eq.${existing.id}`, {
            method: 'PATCH', headers: hdrs,
            body: JSON.stringify({ nome: supNome, pessoa_id: supPid || undefined }),
          });
        } else {
          await fetch(`${api}/rest/v1/nomeados`, {
            method: 'POST', headers: hdrs,
            body: JSON.stringify({ nome: supNome, pessoa_id: supPid || undefined, ano: _anoAtivo, nivel: 'supervisor', funcao_lider: 'supervisor', tipo_nomeacao: 'lider', orgao_tipo: 'ministerio', orgao: _minDetNome, area: _minDetNome, status: 'ativo' }),
          });
        }
      }

      // Atualiza coordenador se alterado
      const coordNome = (_el('nm2-coord') || {}).value?.trim() || null;
      const coordPid  = (_el('nm2-coord-pid') || {}).value || null;
      if (coordNome) {
        const det  = _el('nom2-min-det');
        const noms = (det?._noms || []).filter(p => !p.suborgao);
        const existing = noms.find(p => p.nivel === 'coordenador' || p.funcao_lider === 'coordenador');
        if (existing) {
          await fetch(`${api}/rest/v1/nomeados?id=eq.${existing.id}`, {
            method: 'PATCH', headers: hdrs,
            body: JSON.stringify({ nome: coordNome, pessoa_id: coordPid || undefined }),
          });
        } else {
          await fetch(`${api}/rest/v1/nomeados`, {
            method: 'POST', headers: hdrs,
            body: JSON.stringify({ nome: coordNome, pessoa_id: coordPid || undefined, ano: _anoAtivo, nivel: 'coordenador', funcao_lider: 'coordenador', tipo_nomeacao: 'lider', orgao_tipo: 'ministerio', orgao: _minDetNome, area: _minDetNome, status: 'ativo' }),
          });
        }
      }

      if (nomeou) _minDetNome = nome;
      T('Salvo', `${nome} atualizado com sucesso.`);
      carregarNomeados(); // atualiza _rows em background
      await nom2EditarOrgao(_minDetNome); // recarrega a view de detalhe
    } catch (e) {
      T('Erro ao salvar', e.message);
      if (btn) { btn.disabled = false; btn.textContent = 'Salvar alterações'; }
    }
  }

  async function nom2MinDetExcluir() {
    const orgaoNome = _minDetNome;
    if (!orgaoNome) return;

    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:9999;display:flex;align-items:center;justify-content:center';
    wrap.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--bd1);border-radius:12px;padding:28px 28px 24px;max-width:400px;width:90%;box-shadow:0 20px 60px rgba(0,0,0,0.4)">
        <div style="font-size:17px;font-weight:700;color:var(--tx1);margin-bottom:8px">Excluir do exercício ${_anoAtivo}?</div>
        <div style="font-size:13px;color:var(--tx2);margin-bottom:20px;line-height:1.5">
          Todos os integrantes de <strong>${escapeHtml(orgaoNome)}</strong> serão removidos do exercício <strong>${_anoAtivo}</strong>.<br>
          O ministério continuará existindo em outros anos.
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end">
          <button id="nm2-excluir-cancel"
            style="background:none;border:1px solid var(--bd2);border-radius:6px;padding:8px 16px;font-size:12px;color:var(--tx2);cursor:pointer">
            Cancelar
          </button>
          <button id="nm2-excluir-confirm"
            style="background:var(--red,#ef4444);color:#fff;border:none;border-radius:6px;padding:8px 18px;font-size:12px;font-weight:600;cursor:pointer">
            Excluir
          </button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    _el('nm2-excluir-cancel').onclick = () => wrap.remove();
    wrap.addEventListener('click', e => { if (e.target === wrap) wrap.remove(); });

    _el('nm2-excluir-confirm').onclick = async () => {
      const btn = _el('nm2-excluir-confirm');
      btn.disabled = true; btn.textContent = 'Excluindo…';
      try {
        const api = apiBaseUrl();
        const hdrs = { ...apiHeaders(), 'Prefer': 'return=minimal' };
        const url = `${api}/rest/v1/nomeados?orgao=eq.${encodeURIComponent(orgaoNome)}&ano=eq.${_anoAtivo}`;
        const r = await fetch(url, { method: 'DELETE', headers: hdrs });
        if (!r.ok) {
          const txt = await r.text();
          throw new Error(txt || `HTTP ${r.status}`);
        }
        wrap.remove();
        T('Excluído', `${orgaoNome} removido do exercício ${_anoAtivo}.`);
        nom2MinDetVoltar();
      } catch (e) {
        btn.disabled = false; btn.textContent = 'Excluir';
        T('Erro', e.message);
      }
    };
  }

  function nom2MinDetAddMembro() {
    const orgaoNome = _minDetNome;
    if (!orgaoNome) return;
    const fld = `width:100%;background:var(--bg-input);border:1px solid var(--bd2);border-radius:6px;color:var(--tx1);font-size:11.5px;padding:8px 10px;outline:none;box-sizing:border-box`;

    let modal = document.getElementById('nom2-orgao-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'nom2-orgao-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px';
    modal.onclick = e => { if (e.target === modal) modal.remove(); };

    modal.innerHTML = `
      <div style="background:var(--bg-card);border-radius:10px;width:100%;max-width:400px;box-shadow:0 8px 32px rgba(0,0,0,.35)">
        <div style="padding:14px 16px;border-bottom:1px solid var(--bd1);display:flex;align-items:center;justify-content:space-between">
          <div style="font-size:13px;font-weight:700;color:var(--tx1)">Adicionar integrante</div>
          <button onclick="document.getElementById('nom2-orgao-modal').remove()" style="background:none;border:none;font-size:18px;color:var(--tx3);cursor:pointer">✕</button>
        </div>
        <div style="padding:16px;display:flex;flex-direction:column;gap:14px">
          <div style="position:relative">
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Nome da pessoa <span style="color:var(--rose)">*</span></label>
            <input id="nm2-f-nome" type="text" placeholder="Buscar por nome…" autocomplete="off"
              oninput="nomBuscarPessoa(this)"
              style="${fld}">
            <input type="hidden" id="nm2-f-nome-pid">
            <div id="nm2-f-nome-list" style="display:none;position:absolute;top:100%;left:0;right:0;background:var(--bg-card);border:1px solid var(--bd2);border-radius:6px;z-index:10;max-height:180px;overflow-y:auto;box-shadow:0 4px 12px rgba(0,0,0,.2)"></div>
          </div>
          <div>
            <label style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--tx3);margin-bottom:4px">Função <span style="color:var(--rose)">*</span></label>
            <select id="nm2-f-funcao" style="${fld}">
              <option value="">— Selecione —</option>
              <option value="supervisor">Supervisor</option>
              <option value="coordenador">Coordenador</option>
              <option value="conselheiro">Conselheiro</option>
              <option value="lider_area">Líder de Área</option>
              <option value="membro">Membro</option>
            </select>
          </div>
        </div>
        <div style="padding:12px 16px;border-top:1px solid var(--bd1);display:flex;justify-content:flex-end;gap:8px">
          <button onclick="document.getElementById('nom2-orgao-modal').remove()"
            style="background:none;border:1px solid var(--bd2);border-radius:6px;padding:7px 14px;font-size:12px;color:var(--tx2);cursor:pointer">
            Cancelar
          </button>
          <button id="nm2-btn-add" onclick="nom2SalvarMembro('${escapeHtml(orgaoNome).replace(/'/g,"\\'")}')"
            style="background:var(--gr);color:#fff;border:none;border-radius:6px;padding:7px 16px;font-size:12px;font-weight:600;cursor:pointer">
            Adicionar
          </button>
        </div>
      </div>`;

    document.body.appendChild(modal);
    setTimeout(() => _el('nm2-f-nome')?.focus(), 50);
  }

  async function nom2SalvarMembro(orgaoNome) {
    const nome   = (_el('nm2-f-nome')     || {}).value?.trim();
    const funcao = (_el('nm2-f-funcao')   || {}).value;
    const pid    = (_el('nm2-f-nome-pid') || {}).value || null;

    if (!nome)   { T('Campo obrigatório', 'Informe o nome da pessoa.');  return; }
    if (!funcao) { T('Campo obrigatório', 'Selecione a função.');        return; }

    const isMembro = funcao === 'membro';
    const payload = {
      nome,
      ano:           _anoAtivo,
      nivel:         funcao,
      tipo_nomeacao: isMembro ? 'membro' : 'lider',
      funcao_lider:  isMembro ? undefined : funcao,
      tipo_membro:   isMembro ? 'ministerio' : undefined,
      orgao_tipo:    'ministerio',
      orgao:         orgaoNome,
      area:          orgaoNome,
      status:        'ativo',
    };
    if (pid) payload.pessoa_id = pid;
    Object.keys(payload).forEach(k => { if (payload[k] === undefined) delete payload[k]; });

    const btn = _el('nm2-btn-add');
    if (btn) { btn.disabled = true; btn.textContent = 'Salvando…'; }

    try {
      const r = await fetch(`${apiBaseUrl()}/rest/v1/nomeados`, {
        method:  'POST',
        headers: { ...apiHeaders(), 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body:    JSON.stringify(payload),
      });
      if (!r.ok) throw new Error(await r.text());
      document.getElementById('nom2-orgao-modal')?.remove();
      T('Membro adicionado', `${nome} adicionado a ${orgaoNome}.`);
      carregarNomeados();
      await nom2EditarOrgao(orgaoNome);
    } catch (e) {
      T('Erro ao salvar', e.message);
      if (btn) { btn.disabled = false; btn.textContent = 'Adicionar'; }
    }
  }

  function nom2Buscar(v) {
    _nom2Busca = (v || '').trim();
    _nom2Pag   = 1;
    _renderTabAtiva2();
  }

  function nom2Filtrar() {
    _nom2FiltTipo = (_el('nom2-fil-tipo')   || {}).value || '';
    _nom2FiltFn   = (_el('nom2-fil-funcao') || {}).value || '';
    _nom2Pag      = 1;
    _renderTabAtiva2();
  }

  function nom2LimparFiltros() {
    _nom2Busca = ''; _nom2FiltTipo = ''; _nom2FiltFn = ''; _nom2Pag = 1;
    const b = _el('nom2-busca');     if (b) b.value = '';
    const t = _el('nom2-fil-tipo');  if (t) t.value = '';
    const f = _el('nom2-fil-funcao');if (f) f.value = '';
    _renderTabAtiva2();
  }

  function nom2Pag(p) {
    _nom2Pag = p;
    _renderTabAtiva2();
    const tbl = document.querySelector('.nom2-tbl-wrap');
    if (tbl) tbl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function nom2RemoverNomeado(id, btn, orgaoNome) {
    if (!confirm('Remover este membro do ministério?')) return;
    btn.disabled = true; btn.textContent = '…';
    const r = await fetch(`${apiBaseUrl()}/rest/v1/nomeados?id=eq.${id}`, {
      method: 'PATCH',
      headers: { ...apiHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    });
    if (r.ok) {
      _rows = _rows.filter(x => String(x.id) !== String(id));
      btn.closest('div[style]').remove();
      carregarNomeados();
    } else {
      btn.disabled = false; btn.textContent = 'Remover';
      T('Erro', 'Não foi possível remover o registro.');
    }
  }

  window.nomTab2            = nomTab2;
  window.nom2Buscar         = nom2Buscar;
  window.nom2Filtrar        = nom2Filtrar;
  window.nom2LimparFiltros  = nom2LimparFiltros;
  window.nom2Pag            = nom2Pag;
  window.nom2AbrirOrgao     = nom2AbrirOrgao;
  window.nom2EditarOrgao    = nom2EditarOrgao;
  window.nom2MinDetTab      = nom2MinDetTab;
  window.nom2MinDetMudarAno = nom2MinDetMudarAno;
  window.nom2MinDetVoltar   = nom2MinDetVoltar;
  window.nom2MinDetSalvar   = nom2MinDetSalvar;
  window.nom2MinDetExcluir  = nom2MinDetExcluir;
  window.nom2MinDetAddMembro= nom2MinDetAddMembro;
  window.nom2SalvarMembro   = nom2SalvarMembro;
  window.nom2RemoverNomeado = nom2RemoverNomeado;

  /* ── Publicação de nomeações ──────────────────────────────── */

  let _pubData = null;

  async function _pubCarregar() {
    try {
      const url = `${apiBaseUrl()}/rest/v1/publicacoes?tipo=eq.nomeacoes&ano=eq.${_anoAtivo}&limit=1`;
      const r = await fetch(url, { headers: apiHeaders() });
      const data = r.ok ? await r.json() : [];
      _pubData = data[0] || null;
    } catch { _pubData = null; }
    _pubBadge();
  }

  function _pubBadge() {
    const el = _el('nom2-pub-badge');
    if (!el) return;
    if (_pubData && _pubData.status === 'publicado') {
      el.innerHTML = `<span class="nom2-pub-chip pub-on" onclick="nomVerPublicacao()">● Publicado</span>`;
    } else {
      el.innerHTML = `<span class="nom2-pub-chip">◎ Rascunho</span>`;
    }
  }

  async function nomPublicar() {
    const ano = _anoAtivo;
    const pubUrl = `${location.origin}${location.pathname.replace(/\/[^/]*$/, '')}/pub/`;

    if (_pubData && _pubData.status === 'publicado') {
      _pubMostrarModal(ano, _pubData.token, pubUrl, true);
      return;
    }

    const wrap = document.createElement('div');
    wrap.id = 'nom-pub-modal-bg';
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center';
    wrap.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--bd2);border-radius:12px;padding:28px 28px 20px;width:100%;max-width:400px">
        <div style="font-size:14px;font-weight:700;color:var(--tx1);margin-bottom:6px">Publicar Nomeações ${ano}</div>
        <div style="font-size:12px;color:var(--tx2);line-height:1.6;margin-bottom:18px">
          Será gerado um link compartilhável com a lista de nomeações de ${ano}.<br>
          Qualquer pessoa com o link poderá visualizar a lista, sem precisar de login.
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button onclick="document.getElementById('nom-pub-modal-bg').remove()"
            style="padding:7px 14px;border-radius:7px;border:1px solid var(--bd2);background:transparent;color:var(--tx2);font-size:12px;cursor:pointer">
            Cancelar
          </button>
          <button onclick="nomConfirmarPublicacao(${ano})"
            style="padding:7px 14px;border-radius:7px;border:none;background:var(--sky);color:#000;font-size:12px;font-weight:600;cursor:pointer">
            Publicar
          </button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    wrap.addEventListener('click', e => { if (e.target === wrap) wrap.remove(); });
  }

  async function nomConfirmarPublicacao(ano) {
    document.getElementById('nom-pub-modal-bg')?.remove();
    const btn = _el('nom2-pub-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Publicando…'; }

    try {
      const api  = apiBaseUrl();
      const hdrs = { ...apiHeaders(), 'Content-Type': 'application/json', 'Prefer': 'return=representation' };
      const token = crypto.randomUUID().replace(/-/g, '');

      let pub;
      if (_pubData) {
        // re-publicar: atualiza token e data
        const r = await fetch(`${api}/rest/v1/publicacoes?id=eq.${_pubData.id}`, {
          method: 'PATCH', headers: hdrs,
          body: JSON.stringify({ status: 'publicado', token, publicado_em: new Date().toISOString() }),
        });
        pub = r.ok ? (await r.json())[0] : null;
      } else {
        const r = await fetch(`${api}/rest/v1/publicacoes`, {
          method: 'POST', headers: hdrs,
          body: JSON.stringify({ tipo: 'nomeacoes', ano, token, status: 'publicado', publicado_em: new Date().toISOString() }),
        });
        pub = r.ok ? (await r.json())[0] : null;
      }

      if (!pub) throw new Error('Erro ao salvar publicação.');
      _pubData = pub;
      _pubBadge();

      const pubUrl = `${location.origin}${location.pathname.replace(/\/[^/]*$/, '')}/pub/`;
      _pubMostrarModal(ano, pub.token, pubUrl, false);
    } catch (e) {
      T('Erro ao publicar', e.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Publicar'; }
    }
  }

  function nomVerPublicacao() {
    if (!_pubData) return;
    const pubUrl = `${location.origin}${location.pathname.replace(/\/[^/]*$/, '')}/pub/`;
    _pubMostrarModal(_anoAtivo, _pubData.token, pubUrl, true);
  }

  function _pubMostrarModal(ano, token, pubUrl, jaPublicado) {
    const link = `${pubUrl}?t=${token}`;
    document.getElementById('nom-pub-modal-bg')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'nom-pub-modal-bg';
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center';
    wrap.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--bd2);border-radius:12px;padding:24px 24px 18px;width:100%;max-width:460px">
        <div style="font-size:14px;font-weight:700;color:var(--tx1);margin-bottom:4px">
          ${jaPublicado ? 'Link da publicação' : '✓ Publicado com sucesso'}
        </div>
        <div style="font-size:11.5px;color:var(--tx2);margin-bottom:14px">
          Nomeações ${ano} · compartilhe este link com quem precisar
        </div>
        <div style="display:flex;gap:6px;align-items:center;background:var(--bg);border:1px solid var(--bd2);border-radius:8px;padding:8px 10px;margin-bottom:16px">
          <div style="font-size:11px;color:var(--tx2);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" id="nom-pub-link-txt">${link}</div>
          <button onclick="nomCopiarLink('${link}')" id="nom-pub-copy-btn"
            style="padding:5px 10px;border-radius:6px;border:1px solid var(--bd2);background:transparent;color:var(--sky);font-size:11px;cursor:pointer;white-space:nowrap;flex-shrink:0">
            Copiar
          </button>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button onclick="document.getElementById('nom-pub-modal-bg').remove()"
            style="padding:7px 14px;border-radius:7px;border:1px solid var(--bd2);background:transparent;color:var(--tx2);font-size:12px;cursor:pointer">
            Fechar
          </button>
          <button onclick="window.open('${link}','_blank')"
            style="padding:7px 14px;border-radius:7px;border:none;background:var(--sky);color:#000;font-size:12px;font-weight:600;cursor:pointer">
            Abrir lista ↗
          </button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    wrap.addEventListener('click', e => { if (e.target === wrap) wrap.remove(); });
  }

  function nomCopiarLink(link) {
    navigator.clipboard.writeText(link).then(() => {
      const btn = _el('nom-pub-copy-btn');
      if (btn) { btn.textContent = 'Copiado!'; btn.style.color = 'var(--gr)'; setTimeout(() => { btn.textContent = 'Copiar'; btn.style.color = 'var(--sky)'; }, 2000); }
    }).catch(() => T('Erro', 'Não foi possível copiar o link.'));
  }

  window.nomPublicar           = nomPublicar;
  window.nomConfirmarPublicacao= nomConfirmarPublicacao;
  window.nomVerPublicacao      = nomVerPublicacao;
  window.nomCopiarLink         = nomCopiarLink;

})();

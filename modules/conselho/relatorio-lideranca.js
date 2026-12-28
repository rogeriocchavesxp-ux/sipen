function _ns(s){return(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();}
/* ═══════════════════════════════════════════════════════════════
   SIPEN — Relatório de Liderança
   relatorio-lideranca.js · v1.0
   Conselho e Governança — Relatório consolidado por ano
═══════════════════════════════════════════════════════════════ */

(function () {

  /* ── Estado ───────────────────────────────────────────────── */

  let _oficiais    = [];
  let _nomeados    = [];
  let _ministerios = [];
  let _anoAtivo   = new Date().getFullYear();
  let _filtroTipo   = 'todos';   // todos | ordenados | nomeados
  let _filtroOrg    = '';
  let _busca        = '';
  let _cardExpanded = {};
  let _editState    = {};
  let _sugTimer     = null;
  let _secColState  = {};
  try { _secColState = JSON.parse(localStorage.getItem('sipen-rl-sec') || '{}'); } catch {}

  const TIPO_IC = {
    governo:     `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    ministerio:  `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    comissao:    `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    sociedade:   `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    congregacao: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M8 10h.01M16 10h.01"/></svg>`,
    grupo:       `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    departamento:`<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  };

  const TIPO_LABEL = {
    ministerio:  'Ministérios',
    governo:     'Órgãos de Governo',
    comissao:    'Comissões',
    sociedade:   'Sociedades',
    grupo:       'Grupos de Apoio',
    congregacao: 'Congregações',
    departamento:'Departamentos',
  };

  const TIPO_ORDER = ['governo','ministerio','comissao','sociedade','congregacao','grupo','departamento'];

  const CARGO_LABEL = {
    supervisor:    'Supervisão',
    coordenador:   'Coordenação',
    conselheiro:   'Conselheiro',
    lider_area:    'Líder de Área',
    presidente:    'Presidente',
    vice_presidente:'Vice-Presidente',
    secretario:    'Secretário(a)',
    tesoureiro:    'Tesoureiro(a)',
    membro:        'Equipe',
  };

  const NIVEL_PRIORITY = ['supervisor','presidente','vice_presidente','coordenador','conselheiro','tesoureiro','secretario','lider_area'];
  function _nivelPrio(r) {
    const n = r.nivel || r.funcao_lider || _inferirNivel(r);
    const i = NIVEL_PRIORITY.indexOf(n);
    return i === -1 ? 99 : i;
  }

  /* ── Helpers ──────────────────────────────────────────────── */

  function _el(id)       { return document.getElementById(id); }
  function _api()        { return apiBaseUrl(); }
  function _hdrs()       { return apiHeaders(); }

  function _toTitleCase(str) {
    if (!str || str === '—') return str;
    const minor = new Set(['de','da','do','das','dos','e','a','o','em','para','com','na','no','nas','nos']);
    return str.toLowerCase().split(' ').map((w, i) => {
      if (i > 0 && minor.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  const _STATUS_SKIP = new Set(['confirmado','confirmada','pendente','ativo','ativa','inativo','inativa','indicado','indicada','cancelado','cancelada','aprovado','aprovada','_confirmado_','_confirmada_','_pendente_','_ativo_','_ativa_','_inativo_','_inativa_']);
  const _PREFIX_RE  = /^\s*(Pb\.?|Pr\.?|Rev\.?|Sem\.?|Dr\.?|Ev\.?)\s+/i;

  function _nomePessoa(r) {
    const raw = (r.pessoas?.nome || r.nome || '—').trim();
    if (raw === '—' || _STATUS_SKIP.has(raw.toLowerCase())) return '—';
    return _toTitleCase(raw.replace(_PREFIX_RE, ''));
  }

  function _capitalize(s) {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  }

  function _dedupeKey(r) {
    return _nomePessoa(r)
      .normalize('NFD').replace(/\p{Diacritic}/gu, '')
      .replace(/[.\-,'"]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function _ea(s) { return String(s||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'"); }
  function _cardSlug(n) { return 'rlc-' + n.replace(/[^a-z0-9]/gi,'_'); }

  function _loadExpanded() {
    try { _cardExpanded = JSON.parse(localStorage.getItem('sipen-rl-exp') || '{}'); }
    catch(e) { _cardExpanded = {}; }
  }
  function _saveExpanded() {
    try { localStorage.setItem('sipen-rl-exp', JSON.stringify(_cardExpanded)); }
    catch(e) {}
  }

  function _matchBusca(str) {
    if (!_busca) return true;
    return (str || '').toLowerCase().normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .includes(
        _busca.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
      );
  }

  /* ── Carregamento ─────────────────────────────────────────── */

  async function carregarRelatorioLideranca() {
    const ct = _el('rel-lid-ct');
    if (!ct) return;
    ct.innerHTML = '<div style="padding:32px;text-align:center;color:var(--tx3)">Carregando…</div>';

    try {
      const api  = _api();
      const hdrs = _hdrs();

      const [resOfc, resNom, resMin] = await Promise.all([
        fetch(`${api}/rest/v1/oficiais?deleted_at=is.null&status=in.(ativo,especial)&select=id,cargo,status,posse,fim_mandato,area,obs,pessoa_id,pessoas!pessoa_id(nome)&order=cargo.asc`, { headers: hdrs }),
        fetch(`${api}/rest/v1/nomeados?deleted_at=is.null&status=in.(ativo,indicado)&ano=eq.${_anoAtivo}&select=id,orgao_tipo,orgao,suborgao,cargo,nivel,nome,pessoa_id,tipo_nomeacao,funcao_lider,ano,pessoas!pessoa_id(id,nome)&order=orgao_tipo.asc,orgao.asc,suborgao.asc,cargo.asc`, { headers: hdrs }),
        fetch(`${api}/rest/v1/ministerios?ativo=eq.true&select=id,nome,tipo&order=nome.asc`, { headers: hdrs }),
      ]);

      if (!resOfc.ok) throw new Error(`Oficiais: HTTP ${resOfc.status}`);
      if (!resNom.ok) throw new Error(`Nomeados: HTTP ${resNom.status}`);

      _oficiais    = await resOfc.json();
      _nomeados    = await resNom.json();
      _ministerios = resMin.ok ? await resMin.json() : [];

      _popularFiltroAnos();
      _popularFiltroOrgs();
      _loadExpanded();
      _renderRelatorio();

    } catch (e) {
      if (ct) ct.innerHTML = `<div style="padding:32px;color:var(--rose)">${e.message}</div>`;
    }
  }

  /* ── Filtro de anos ───────────────────────────────────────── */

  function _popularFiltroAnos() {
    const sel = _el('rel-lid-ano');
    if (!sel) return;
    const anos = [...new Set(_nomeados.map(r => r.ano).filter(Boolean))];
    const ano  = new Date().getFullYear();
    const todos = [...new Set([ano, ano + 1, ...anos])].sort((a, b) => b - a);
    const cur = _anoAtivo;
    sel.innerHTML = todos.map(a =>
      `<option value="${a}" ${a === cur ? 'selected' : ''}>${a}</option>`
    ).join('');
    sel.value = String(cur);
  }

  /* ── Filtro de órgãos ─────────────────────────────────────── */

  function _popularFiltroOrgs() {
    const sel = _el('rel-lid-org');
    if (!sel) return;
    const orgs = [...new Set(_nomeados.map(r => r.orgao).filter(Boolean))].sort();
    sel.innerHTML = `<option value="">Todos os órgãos</option>` +
      orgs.map(o => `<option value="${o}" ${o === _filtroOrg ? 'selected' : ''}>${o}</option>`).join('');
  }

  /* ── Render principal ─────────────────────────────────────── */

  function _renderRelatorio() {
    const ct = _el('rel-lid-ct');
    if (!ct) return;

    const partes = [];

    if (_filtroTipo !== 'nomeados') {
      const html = _renderOrdenados();
      if (html) partes.push(html);
    }

    if (_filtroTipo !== 'ordenados') {
      const html = _renderNomeados();
      if (html) partes.push(html);
    }

    if (!partes.length) {
      ct.innerHTML = '<div style="padding:40px;text-align:center;color:var(--tx3)">Nenhum resultado encontrado.</div>';
      return;
    }

    ct.innerHTML = partes.join('');
  }

  /* ── Seção: Ordenados ─────────────────────────────────────── */

  function _renderOrdenados() {
    let lista = _oficiais;
    if (_busca) lista = lista.filter(r => _matchBusca(_nomePessoa(r)));

    if (!lista.length) return '';

    // Deduplica por pessoa_id dentro de cada cargo
    const grupos = { pastor: [], presbitero: [], diacono: [] };
    const visto  = { pastor: new Set(), presbitero: new Set(), diacono: new Set() };

    for (const r of lista) {
      const cargo = r.cargo;
      if (!grupos[cargo]) continue;
      const pid = r.pessoa_id;
      const key = _dedupeKey(r);
      if (pid && visto[cargo].has(`id:${pid}`)) continue;
      if (visto[cargo].has(`nome:${key}`)) continue;
      if (pid) visto[cargo].add(`id:${pid}`);
      visto[cargo].add(`nome:${key}`);
      grupos[cargo].push(r);
    }

    // Ordena por nome dentro de cada grupo
    for (const g of Object.values(grupos)) {
      g.sort((a, b) => _nomePessoa(a).localeCompare(_nomePessoa(b), 'pt-BR'));
    }

    const totalUnicos = grupos.pastor.length + grupos.presbitero.length + grupos.diacono.length;
    if (!totalUnicos) return '';

    const _cardCargo = (cargo, label) => {
      const ps  = grupos[cargo];
      const bid = `rel-ofc-${cargo}`;
      const items = ps.map(r =>
        `<div class="rel-pessoa" id="relp-${r.id}">
          <span class="rel-pessoa-dot"></span>
          <span class="rel-pessoa-nome">${_nomePessoa(r)}</span>
        </div>`
      ).join('');
      return `<div class="rel-cargo-blk" data-cargo="${cargo}" id="${bid}">
        <div class="rel-cargo-hdr">
          <span class="rel-cargo-label">${label}</span>
          <span class="rel-cargo-num">${ps.length}</span>
          <button class="rel-cargo-edit-btn" onclick="relLidEditCargo('${cargo}')" title="Editar">Editar</button>
        </div>
        <div class="rel-cargo-list" id="${bid}-list">${items || '<div class="rel-pessoa rel-pessoa-vazio">Nenhum cadastrado</div>'}</div>
        <div class="rel-cargo-edit-panel" id="${bid}-panel" hidden></div>
      </div>`;
    };

    const _ordOpen = _secColState['rel-sec-ordenados'] !== false;
    return `
      <div class="rel-secao" id="rel-sec-ordenados">
        <div class="rel-secao-hdr rel-secao-toggle" onclick="relLidToggleSec('rel-sec-ordenados')">
          <span class="rel-secao-ic" style="background:rgba(88,152,212,0.12);color:var(--sky)"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="8" x2="22" y2="8"/></svg></span>
          <span class="rel-secao-ttl">Ordenados</span>
          <span class="rel-secao-cnt">${totalUnicos} oficial${totalUnicos !== 1 ? 'is' : ''}</span>
          <span class="rel-secao-chev" style="${_ordOpen ? 'transform:rotate(90deg)' : ''}">›</span>
        </div>
        <div class="rel-sec-body"${_ordOpen ? '' : ' hidden'}>
          <div class="rel-dot-legend">
            <span class="rel-dot-legend-item"><i class="rel-dot-legend-dot" style="background:var(--violet)"></i>Pastores</span>
            <span class="rel-dot-legend-item"><i class="rel-dot-legend-dot" style="background:var(--sky)"></i>Presbíteros</span>
            <span class="rel-dot-legend-item"><i class="rel-dot-legend-dot" style="background:var(--amber)"></i>Diáconos</span>
          </div>
          <div class="rel-ordenados-grid">
            ${_cardCargo('pastor',     'Pastores')}
            ${_cardCargo('presbitero', 'Presbíteros')}
            ${_cardCargo('diacono',    'Diáconos')}
          </div>
        </div>
      </div>`;
  }

  /* ── Seção: Nomeados ──────────────────────────────────────── */

  function _renderNomeados() {
    let lista = _nomeados;
    if (_filtroOrg) lista = lista.filter(r => r.orgao === _filtroOrg);
    if (_busca)     lista = lista.filter(r => _matchBusca(_nomePessoa(r)) || _matchBusca(r.orgao) || _matchBusca(r.suborgao));
    // Agrupa por orgao_tipo → orgao → suborgao
    const byTipo = {};

    // Pré-popula com todos os ministérios ativos (mesmo sem nomeações)
    // ministerios.tipo é o tipo de conteúdo (MUSICA, JOVENS…); todos vão para a seção 'ministerio'
    for (const m of _ministerios) {
      const org = m.nome || '—';
      if (!byTipo['ministerio']) byTipo['ministerio'] = {};
      if (!byTipo['ministerio'][org]) byTipo['ministerio'][org] = { '': [] };
    }

    // Sobrepõe com dados reais de nomeados
    for (const r of lista) {
      const tipo = r.orgao_tipo || 'ministerio';
      const org  = r.orgao || '—';
      const sub  = r.suborgao || '';
      if (!byTipo[tipo]) byTipo[tipo] = {};
      if (!byTipo[tipo][org]) byTipo[tipo][org] = {};
      if (!byTipo[tipo][org][sub]) byTipo[tipo][org][sub] = [];
      byTipo[tipo][org][sub].push(r);
    }

    if (!Object.keys(byTipo).length) return '';

    const secoes = [];
    for (const tipo of TIPO_ORDER) {
      if (!byTipo[tipo]) continue;
      const ministerios = byTipo[tipo];
      const blocos = [];
      let totalSecaoDedup = 0;

      for (const orgNome of Object.keys(ministerios).sort()) {
        const subsMap = ministerios[orgNome];
        const subHtmls = [];
        let totalDedup = 0;

        for (const subNome of Object.keys(subsMap).sort()) {
          // Deduplica dentro do bloco por ID ou nome normalizado
          const vistoBloco = new Set();
          const rows = subsMap[subNome].filter(r => {
            const pid = r.pessoa_id;
            const key = _dedupeKey(r);
            if (pid && vistoBloco.has(`id:${pid}`)) return false;
            if (vistoBloco.has(`nome:${key}`)) return false;
            if (pid) vistoBloco.add(`id:${pid}`);
            vistoBloco.add(`nome:${key}`);
            return true;
          });
          totalDedup += rows.length;
          const isRoot = subNome === '';

          // Separa líderes de equipe, ordena do maior para o menor nível
          const lideres = rows.filter(r => ['supervisor','coordenador','conselheiro','presidente','vice_presidente','secretario','tesoureiro'].includes(r.nivel || r.funcao_lider || _inferirNivel(r)))
            .sort((a, b) => _nivelPrio(a) - _nivelPrio(b));
          const membros = rows.filter(r => !lideres.includes(r));

          const liderRows = lideres.map(r => {
            const nivel   = r.nivel || r.funcao_lider || _inferirNivel(r);
            const label   = CARGO_LABEL[nivel] || (r.cargo ? _capitalize(r.cargo) : 'Cargo');
            return `<div class="rel-lider-row">
              <span class="rel-lider-cargo">${label}</span>
              <span class="rel-lider-nome">${_nomePessoa(r)}</span>
            </div>`;
          }).join('');

          const membroItems = membros.map(r =>
            `<span class="rel-membro-chip">${_nomePessoa(r)}</span>`
          ).join('');

          if (isRoot) {
            subHtmls.push(`
              <div class="rel-lideranca-blk">
                ${liderRows}
                ${membroItems ? `<div class="rel-membros-wrap"><span class="rel-membros-label">Equipe</span>${membroItems}</div>` : ''}
              </div>`);
          } else {
            subHtmls.push(`
              <div class="rel-sub-blk">
                <div class="rel-sub-nome">${subNome}</div>
                ${liderRows}
                ${membroItems ? `<div class="rel-membros-wrap"><span class="rel-membros-label">Equipe</span>${membroItems}</div>` : ''}
              </div>`);
          }
        }

        const _cid  = _cardSlug(orgNome);
        // During search: skip cards with no matching results
        if (_busca && !totalDedup) continue;
        const _open = _busca ? totalDedup > 0 : (_cardExpanded[_cid] !== false);
        const bodyContent = subHtmls.join('') ||
          `<div class="rel-vazio">Sem nomeações</div>`;
        const _countLabel = totalDedup ? `${totalDedup} nomeado${totalDedup !== 1 ? 's' : ''}` : '';
        blocos.push(`
          <div class="rel-min-card${_open ? ' rel-min-open' : ''}" id="${_cid}" data-orgao="${orgNome.replace(/"/g,'&quot;')}" data-tipo="${tipo}">
            <div class="rel-min-hdr" onclick="relLidToggleCard('${_ea(_cid)}')">
              <span class="rel-min-nome">${orgNome}</span>
              <span class="rel-min-count">${_countLabel}</span>
              <button class="rel-min-edit-btn" onclick="event.stopPropagation();relLidEditCard('${_ea(_cid)}')" title="Editar">Editar</button>
              <span class="rel-min-chevron">›</span>
            </div>
            <div class="rel-min-body"${_open ? '' : ' hidden'}>${bodyContent}</div>
            <div class="rel-min-edit-panel" hidden></div>
          </div>`);
        totalSecaoDedup += totalDedup;
      }

      // Skip empty sections (e.g. all cards filtered out during search)
      if (!blocos.length) continue;

      const _sid  = `rel-sec-${tipo}`;
      const _sOpen = _secColState[_sid] !== false;
      secoes.push(`
        <div class="rel-secao" id="${_sid}">
          <div class="rel-secao-hdr rel-secao-toggle" onclick="relLidToggleSec('${_sid}')">
            <span class="rel-secao-ic" style="background:var(--skybg);color:var(--sky)">${TIPO_IC[tipo] || TIPO_IC.ministerio}</span>
            <span class="rel-secao-ttl">${TIPO_LABEL[tipo] || tipo}</span>
            <span class="rel-secao-cnt">${Object.keys(ministerios).length} · ${totalSecaoDedup} nomeados</span>
            <span class="rel-secao-chev" style="${_sOpen ? 'transform:rotate(90deg)' : ''}">›</span>
          </div>
          <div class="rel-sec-body"${_sOpen ? '' : ' hidden'}>
            <div class="rel-min-grid">${blocos.join('')}</div>
          </div>
        </div>`);
    }

    return secoes.join('');
  }

  /* ── Inferir nível a partir do cargo (legado) ─────────────── */

  function _inferirNivel(r) {
    if (r.nivel) return r.nivel;
    if (r.funcao_lider) return r.funcao_lider;
    if (r.tipo_nomeacao === 'membro') return 'membro';
    const c = (r.cargo || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    if (c.includes('supervis')) return 'supervisor';
    if (c.includes('coordena') || c === 'presidente' || c === 'diretor') return 'coordenador';
    if (c.includes('conselheiro')) return 'conselheiro';
    if (c.includes('lider') || c.includes('liderança')) return 'lider_area';
    if (c === 'secretario' || c === 'secretaria') return 'secretario';
    if (c === 'tesoureiro' || c === 'tesoureira') return 'tesoureiro';
    return 'membro';
  }

  /* ── Colapso de cards ────────────────────────────────────── */

  function relLidToggleCard(cid) {
    const card = _el(cid);
    if (!card || card.classList.contains('rel-min-editing')) return;
    const body    = card.querySelector('.rel-min-body');
    const chevron = card.querySelector('.rel-min-chevron');
    const isOpen  = !body.hidden;
    body.hidden   = isOpen;
    card.classList.toggle('rel-min-open', !isOpen);
    if (chevron) chevron.classList.toggle('rel-min-chevron-open', !isOpen);
    _cardExpanded[cid] = !isOpen;
    _saveExpanded();
  }

  /* ── Edição inline de cards ───────────────────────────────── */

  function relLidEditCard(cid) {
    const card = _el(cid);
    if (!card) return;

    const orgNome = card.dataset.orgao;
    const tipo    = card.dataset.tipo;
    const body    = card.querySelector('.rel-min-body');
    const panel   = card.querySelector('.rel-min-edit-panel');
    if (!panel) return;

    _editState[cid] = { deleted: new Set(), added: [], orgNome, tipo };

    const noms = _nomeados.filter(r => r.orgao === orgNome && r.ano === _anoAtivo);
    const byNivel = {};
    for (const r of noms) {
      const nivel = r.nivel || r.funcao_lider || _inferirNivel(r);
      if (!byNivel[nivel]) byNivel[nivel] = [];
      byNivel[nivel].push(r);
    }

    const nivelOrder = ['supervisor','coordenador','conselheiro','presidente','vice_presidente','secretario','tesoureiro','lider_area','membro'];
    const niveis     = nivelOrder.filter(n => byNivel[n]);

    const sectionsHtml = niveis.map(nivel => {
      const label   = CARGO_LABEL[nivel] || nivel;
      const entries = (byNivel[nivel] || []).map(r =>
        `<div class="rel-edit-entry" id="rle-${r.id}" data-nid="${r.id}">
          <span class="rel-edit-nome">${_nomePessoa(r)}</span>
          <button class="rel-edit-del" onclick="relLidRemoverEdit('${_ea(cid)}','${r.id}')" title="Remover">×</button>
        </div>`
      ).join('');

      return `<div class="rel-edit-section" data-nivel="${nivel}">
        <div class="rel-edit-lbl">${label}</div>
        <div class="rel-edit-entries" id="rlee-${_ea(cid)}-${nivel}">${entries}</div>
        <div class="rel-edit-add-wrap">
          <input class="rel-edit-add-inp" type="text" placeholder="Adicionar pessoa…" autocomplete="off"
            id="rlei-${_ea(cid)}-${nivel}"
            oninput="relLidSugerir(this,'${_ea(cid)}','${nivel}')"
            onkeydown="if(event.key==='Enter'){event.preventDefault();relLidAddManual('${_ea(cid)}','${nivel}',this)}">
          <div class="rel-edit-sugestoes" id="rles-${_ea(cid)}-${nivel}" hidden></div>
        </div>
      </div>`;
    }).join('');

    const nivelOptions = ['supervisor','coordenador','conselheiro','presidente','vice_presidente','secretario','tesoureiro','lider_area','membro']
      .map(n => `<option value="${n}">${CARGO_LABEL[n] || n}</option>`).join('');

    panel.innerHTML = `<div class="rel-edit-inner">
      <div class="rel-edit-err" hidden></div>
      ${sectionsHtml || '<p class="rel-edit-vazio">Sem nomeados. Use o campo abaixo para adicionar.</p>'}
      <div class="rel-edit-new-role">
        <div class="rel-edit-lbl">Adicionar em cargo não listado</div>
        <div class="rel-edit-new-role-row">
          <select class="rel-edit-nivel-sel" id="rleni-${_ea(cid)}">
            ${nivelOptions}
          </select>
          <div class="rel-edit-add-wrap" style="flex:1">
            <input class="rel-edit-add-inp" type="text" placeholder="Nome da pessoa…" autocomplete="off"
              id="rlenp-${_ea(cid)}"
              oninput="relLidSugerirNivel(this,'${_ea(cid)}')"
              onkeydown="if(event.key==='Enter'){event.preventDefault();relLidAddManualNivel('${_ea(cid)}',this)}">
            <div class="rel-edit-sugestoes" id="rlens-${_ea(cid)}" hidden></div>
          </div>
        </div>
      </div>
      <div class="rel-edit-actions">
        <button class="rel-edit-save" onclick="relLidSalvarCard('${_ea(cid)}')">Salvar</button>
        <button class="rel-edit-cancel" onclick="relLidCancelarCard('${_ea(cid)}')">Cancelar</button>
      </div>
    </div>`;

    if (body) body.hidden = true;
    panel.hidden = false;
    card.classList.add('rel-min-open', 'rel-min-editing');
  }

  function relLidCancelarCard(cid) {
    delete _editState[cid];
    const card = _el(cid);
    if (!card) return;
    const body  = card.querySelector('.rel-min-body');
    const panel = card.querySelector('.rel-min-edit-panel');
    if (panel) { panel.hidden = true; panel.innerHTML = ''; }
    if (body)  body.hidden = false;
    card.classList.remove('rel-min-editing');
  }

  function relLidRemoverEdit(cid, nid) {
    const st = _editState[cid];
    if (!st) return;
    st.deleted.add(nid);
    const el = _el(`rle-${nid}`);
    if (el) el.classList.add('rel-edit-riscado');
  }

  async function relLidSalvarCard(cid) {
    const st = _editState[cid];
    if (!st) return;
    const card    = _el(cid);
    const saveBtn = card?.querySelector('.rel-edit-save');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Salvando…'; }

    const api  = _api();
    const hdrs = _hdrs();
    const now  = new Date().toISOString();

    try {
      const ops = [];

      // Desativar removidos (sem alterar deleted_at para não bloquear RLS)
      for (const id of st.deleted) {
        ops.push(fetch(`${api}/rest/v1/nomeados?id=eq.${id}`, {
          method:  'PATCH',
          headers: { ...hdrs, Prefer: 'return=minimal' },
          body:    JSON.stringify({ status: 'inativo' }),
        }));
      }

      // Inserir novos
      for (const { nivel, nome, pessoaId } of st.added) {
        const payload = {
          nome,
          pessoa_id:    pessoaId || null,
          ano:          _anoAtivo,
          nivel,
          tipo_nomeacao: nivel === 'membro' ? 'membro' : 'lider',
          funcao_lider:  nivel,
          orgao_tipo:    st.tipo || 'ministerio',
          orgao:         st.orgNome,
          area:          st.orgNome,
          status:        'ativo',
        };
        ops.push(fetch(`${api}/rest/v1/nomeados`, {
          method:  'POST',
          headers: { ...hdrs, Prefer: 'return=minimal' },
          body:    JSON.stringify(payload),
        }));
      }

      const results = await Promise.all(ops);
      const failed  = results.find(r => !r.ok);
      if (failed) {
        const errText = await failed.text().catch(() => '');
        throw new Error(errText || `HTTP ${failed.status}`);
      }
      delete _editState[cid];

      // Manter o card expandido após recarregar
      _cardExpanded[cid] = true;
      _saveExpanded();

      await carregarRelatorioLideranca();
    } catch(e) {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Salvar'; }
      _relErr(cid, e.message || 'Tente novamente.');
    }
  }

  /* ── Autocomplete de pessoas ──────────────────────────────── */

  async function relLidSugerir(input, cid, nivel) {
    const val   = input.value.trim();
    const sugEl = _el(`rles-${cid}-${nivel}`);
    if (!sugEl) return;
    clearTimeout(_sugTimer);
    if (val.length < 2) { sugEl.hidden = true; return; }

    _sugTimer = setTimeout(async () => {
      try {
        const t   = encodeURIComponent(`*${_ns(val)}*`);
        const res = await fetch(
          `${_api()}/rest/v1/pessoas?nome_norm=ilike.${t}&select=id,nome&order=nome.asc&limit=8`,
          { headers: _hdrs() }
        );
        const list = res.ok ? await res.json() : [];
        if (!list.length) { sugEl.hidden = true; return; }
        sugEl.innerHTML = list.map(p =>
          `<div class="rel-edit-sug-item"
            data-pid="${p.id}" data-nome="${p.nome.replace(/"/g,'&quot;')}"
            data-cid="${_ea(cid)}" data-nivel="${nivel}"
            onclick="relLidSelecionarSug(this)">
            ${_toTitleCase(p.nome)}
          </div>`
        ).join('');
        sugEl.hidden = false;
      } catch(e) { sugEl.hidden = true; }
    }, 280);
  }

  function relLidSelecionarSug(el) {
    const cid   = el.dataset.cid;
    const nivel = el.dataset.nivel;
    const pid   = parseInt(el.dataset.pid, 10);
    const nome  = el.dataset.nome;
    _relAddEntrada(cid, nivel, nome, pid);
  }

  function relLidAddManual(cid, nivel, input) {
    const nome = input.value.trim();
    if (!nome) return;
    _relAddEntrada(cid, nivel, nome, null);
    input.value = '';
    const sug = _el(`rles-${cid}-${nivel}`);
    if (sug) sug.hidden = true;
  }

  function _relAddEntrada(cid, nivel, nome, pessoaId) {
    const st = _editState[cid];
    if (!st) return;
    st.added.push({ nivel, nome, pessoaId });

    const entriesEl = _el(`rlee-${cid}-${nivel}`);
    if (entriesEl) {
      const div = document.createElement('div');
      div.className = 'rel-edit-entry rel-edit-entry-new';
      const idx = Date.now();
      div.innerHTML = `<span class="rel-edit-nome">${_toTitleCase(nome)}</span>
        <button class="rel-edit-del" title="Remover"
          onclick="this.closest('.rel-edit-entry').remove();_editState['${_ea(cid)}'].added=_editState['${_ea(cid)}'].added.filter((_,i)=>i!=${st.added.length-1})">×</button>`;
      entriesEl.appendChild(div);
    }

    const inp = _el(`rlei-${cid}-${nivel}`);
    const sug = _el(`rles-${cid}-${nivel}`);
    if (inp) inp.value = '';
    if (sug) sug.hidden = true;
  }

  // Fecha sugestões ao clicar fora
  document.addEventListener('click', e => {
    if (!e.target.closest('.rel-edit-add-wrap')) {
      document.querySelectorAll('.rel-edit-sugestoes').forEach(el => el.hidden = true);
    }
  });

  /* ── Edição de Ordenados ──────────────────────────────────── */

  let _ofcEditState = {};

  function relLidEditCargo(cargo) {
    const bid   = `rel-ofc-${cargo}`;
    const blk   = _el(bid);
    const list  = _el(`${bid}-list`);
    const panel = _el(`${bid}-panel`);
    if (!blk || !panel) return;

    const ps = _oficiais.filter(r => {
      if (r.cargo !== cargo) return false;
      if (!['ativo','especial'].includes(r.status)) return false;
      return true;
    });

    // dedup visual (mesma lógica do render)
    const visto = new Set();
    const deduped = ps.filter(r => {
      const pid = r.pessoa_id;
      const key = _dedupeKey(r);
      if (pid && visto.has(`id:${pid}`)) return false;
      if (visto.has(`nome:${key}`)) return false;
      if (pid) visto.add(`id:${pid}`);
      visto.add(`nome:${key}`);
      return true;
    });

    _ofcEditState[cargo] = { cargo, deleted: new Set(), added: [] };

    const entries = ps.map(r =>
      `<div class="rel-edit-entry" data-id="${r.id}">
        <span class="rel-edit-nome">${_nomePessoa(r)}</span>
        <button class="rel-edit-del" onclick="relLidRemoverOfc(this)" title="Remover">×</button>
      </div>`
    ).join('');

    panel.innerHTML = `<div class="rel-edit-inner">
      <div class="rel-edit-err" hidden></div>
      <div class="rel-edit-section">
        <div class="rel-edit-lbl">Nomes</div>
        <div class="rel-edit-entries" id="rlofee-${cargo}">${entries || '<p class="rel-edit-vazio">Nenhum cadastrado.</p>'}</div>
        <div class="rel-edit-add-wrap">
          <input class="rel-edit-add-inp" type="text" placeholder="Buscar e selecionar pessoa…" autocomplete="off"
            id="rlofei-${cargo}"
            oninput="relLidSugerirOfc(this,'${cargo}')"
            onkeydown="if(event.key==='Escape'){this.value='';_el('rlofes-${cargo}').hidden=true}">
          <div class="rel-edit-sugestoes" id="rlofes-${cargo}" hidden></div>
        </div>
      </div>
      <div class="rel-edit-actions">
        <button class="rel-edit-save" onclick="relLidSalvarCargo('${cargo}')">Salvar</button>
        <button class="rel-edit-cancel" onclick="relLidCancelarCargo('${cargo}')">Cancelar</button>
      </div>
    </div>`;

    if (list)  list.hidden  = true;
    panel.hidden = false;
    blk.classList.add('rel-cargo-editing');
  }

  function relLidCancelarCargo(cargo) {
    delete _ofcEditState[cargo];
    const bid   = `rel-ofc-${cargo}`;
    const list  = _el(`${bid}-list`);
    const panel = _el(`${bid}-panel`);
    const blk   = _el(bid);
    if (panel) { panel.hidden = true; panel.innerHTML = ''; }
    if (list)  list.hidden = false;
    if (blk)   blk.classList.remove('rel-cargo-editing');
  }

  function relLidRemoverOfc(btn) {
    const entry = btn.closest('.rel-edit-entry');
    if (entry) entry.classList.add('rel-edit-riscado');
  }

  async function relLidSalvarCargo(cargo) {
    const bid     = `rel-ofc-${cargo}`;
    const panel   = _el(`${bid}-panel`);
    const saveBtn = _el(bid)?.querySelector('.rel-edit-save');
    if (!panel) return;
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Salvando…'; }

    const deletedIds = [...panel.querySelectorAll('.rel-edit-entry.rel-edit-riscado[data-id]')]
      .map(el => el.dataset.id).filter(Boolean);

    const api  = _api();
    const hdrs = _hdrs();
    const now  = new Date().toISOString();

    try {
      const ops = [];
      const allAdded = (_ofcEditState[cargo] || {}).added || [];
      const added = allAdded.filter((_, idx) => {
        const el = panel.querySelector(`.rel-edit-entry-new[data-new-idx="${idx}"]`);
        return el && !el.classList.contains('rel-edit-riscado');
      });

      for (const id of deletedIds) {
        ops.push(fetch(`${api}/rest/v1/oficiais?id=eq.${id}`, {
          method:  'PATCH',
          headers: { ...hdrs, Prefer: 'return=minimal' },
          body:    JSON.stringify({ deleted_at: now }),
        }));
      }

      for (const { pessoaId } of added) {
        if (!pessoaId) continue; // requer pessoa vinculada
        const payload = { cargo, status: 'ativo', pessoa_id: pessoaId };
        ops.push(fetch(`${api}/rest/v1/oficiais`, {
          method:  'POST',
          headers: { ...hdrs, Prefer: 'return=minimal' },
          body:    JSON.stringify(payload),
        }));
      }

      const resps = await Promise.all(ops);
      const erros = [];
      for (const res of resps) {
        if (!res.ok) {
          const txt = await res.text().catch(() => `HTTP ${res.status}`);
          erros.push(txt || `HTTP ${res.status}`);
        }
      }
      if (erros.length) throw new Error(erros.join('\n'));

      delete _ofcEditState[cargo];
      await carregarRelatorioLideranca();
    } catch(e) {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Salvar'; }
      _relErrCargo(cargo, e.message || 'Tente novamente.');
    }
  }

  async function relLidSugerirOfc(input, cargo) {
    const val   = input.value.trim();
    const sugEl = _el(`rlofes-${cargo}`);
    if (!sugEl) return;
    clearTimeout(_sugTimer);
    if (val.length < 2) { sugEl.hidden = true; return; }

    _sugTimer = setTimeout(async () => {
      try {
        const t   = encodeURIComponent(`*${_ns(val)}*`);
        const res = await fetch(
          `${_api()}/rest/v1/pessoas?nome_norm=ilike.${t}&select=id,nome&order=nome.asc&limit=8`,
          { headers: _hdrs() }
        );
        const list = res.ok ? await res.json() : [];
        if (!list.length) { sugEl.hidden = true; return; }
        sugEl.innerHTML = list.map(p =>
          `<div class="rel-edit-sug-item"
            data-pid="${p.id}" data-nome="${p.nome.replace(/"/g,'&quot;')}"
            data-cargo="${cargo}"
            onclick="relLidSelecionarSugOfc(this)">
            ${_toTitleCase(p.nome)}
          </div>`
        ).join('');
        sugEl.hidden = false;
      } catch(e) { sugEl.hidden = true; }
    }, 280);
  }

  function relLidSelecionarSugOfc(el) {
    const cargo = el.dataset.cargo;
    const pid   = parseInt(el.dataset.pid, 10);
    const nome  = el.dataset.nome;
    _relAddOfc(cargo, nome, pid);
  }

  function relLidAddManualOfc(cargo, input) {
    const nome = input.value.trim();
    if (!nome) return;
    _relAddOfc(cargo, nome, null);
    input.value = '';
    const sug = _el(`rlofes-${cargo}`);
    if (sug) sug.hidden = true;
  }

  function _relAddOfc(cargo, nome, pessoaId) {
    const st = _ofcEditState[cargo];
    if (!st) return;
    const idx = st.added.length;
    st.added.push({ nome, pessoaId, _removed: false });

    const entriesEl = _el(`rlofee-${cargo}`);
    if (entriesEl) {
      const div = document.createElement('div');
      div.className = 'rel-edit-entry rel-edit-entry-new';
      div.dataset.newIdx = idx;
      div.innerHTML = `<span class="rel-edit-nome">${_toTitleCase(nome)}</span>
        <button class="rel-edit-del" title="Remover" onclick="relLidRemoverOfc(this)">×</button>`;
      entriesEl.appendChild(div);
    }

    const inp = _el(`rlofei-${cargo}`);
    const sug = _el(`rlofes-${cargo}`);
    if (inp) inp.value = '';
    if (sug) sug.hidden = true;
  }

  /* ── Helpers de erro inline ───────────────────────────────── */

  function _relErr(cid, msg) {
    const card = _el(cid);
    if (!card) return;
    const el = card.querySelector('.rel-edit-err');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }

  function _relErrCargo(cargo, msg) {
    const panel = _el(`rel-ofc-${cargo}-panel`);
    if (!panel) return;
    const el = panel.querySelector('.rel-edit-err');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }

  /* ── Autocomplete para "cargo não listado" ────────────────── */

  async function relLidSugerirNivel(input, cid) {
    const val   = input.value.trim();
    const sugEl = _el(`rlens-${cid}`);
    if (!sugEl) return;
    clearTimeout(_sugTimer);
    if (val.length < 2) { sugEl.hidden = true; return; }

    _sugTimer = setTimeout(async () => {
      try {
        const t   = encodeURIComponent(`*${_ns(val)}*`);
        const res = await fetch(
          `${_api()}/rest/v1/pessoas?nome_norm=ilike.${t}&select=id,nome&order=nome.asc&limit=8`,
          { headers: _hdrs() }
        );
        const list = res.ok ? await res.json() : [];
        if (!list.length) { sugEl.hidden = true; return; }
        sugEl.innerHTML = list.map(p =>
          `<div class="rel-edit-sug-item"
            data-pid="${p.id}" data-nome="${p.nome.replace(/"/g,'&quot;')}"
            data-cid="${_ea(cid)}"
            onclick="relLidSelecionarSugNivel(this)">
            ${_toTitleCase(p.nome)}
          </div>`
        ).join('');
        sugEl.hidden = false;
      } catch(e) { sugEl.hidden = true; }
    }, 280);
  }

  function relLidSelecionarSugNivel(el) {
    const cid  = el.dataset.cid;
    const pid  = parseInt(el.dataset.pid, 10);
    const nome = el.dataset.nome;
    const sel  = _el(`rleni-${cid}`);
    const inp  = _el(`rlenp-${cid}`);
    const sug  = _el(`rlens-${cid}`);
    const nivel = sel ? sel.value : 'membro';
    if (inp) inp.value = '';
    if (sug) sug.hidden = true;
    _relAddEntradaNivel(cid, nivel, nome, pid);
  }

  function relLidAddManualNivel(cid, input) {
    const nome  = input.value.trim();
    const sel   = _el(`rleni-${cid}`);
    const nivel = sel ? sel.value : 'membro';
    if (!nome) return;
    _relAddEntradaNivel(cid, nivel, nome, null);
    input.value = '';
    const sug = _el(`rlens-${cid}`);
    if (sug) sug.hidden = true;
  }

  function _relAddEntradaNivel(cid, nivel, nome, pessoaId) {
    const st = _editState[cid];
    if (!st) return;
    st.added.push({ nivel, nome, pessoaId });

    // Verifica se já existe seção para este nível no painel
    const card    = _el(cid);
    const panel   = card?.querySelector('.rel-min-edit-panel');
    if (!panel) return;

    let entriesEl = _el(`rlee-${cid}-${nivel}`);
    if (!entriesEl) {
      // Cria seção nova
      const inner  = panel.querySelector('.rel-edit-inner');
      const actDiv = inner?.querySelector('.rel-edit-actions');
      const sec = document.createElement('div');
      sec.className = 'rel-edit-section';
      sec.dataset.nivel = nivel;
      sec.innerHTML = `<div class="rel-edit-lbl">${CARGO_LABEL[nivel] || nivel}</div>
        <div class="rel-edit-entries" id="rlee-${_ea(cid)}-${nivel}"></div>`;
      if (actDiv) inner.insertBefore(sec, actDiv.previousElementSibling);
      entriesEl = _el(`rlee-${cid}-${nivel}`);
    }

    if (entriesEl) {
      const div = document.createElement('div');
      div.className = 'rel-edit-entry rel-edit-entry-new';
      const idx = st.added.length - 1;
      div.innerHTML = `<span class="rel-edit-nome">${_toTitleCase(nome)}</span>
        <button class="rel-edit-del" title="Remover"
          onclick="this.closest('.rel-edit-entry').remove();_editState['${_ea(cid)}'].added=_editState['${_ea(cid)}'].added.filter((_,i)=>i!==${idx})">×</button>`;
      entriesEl.appendChild(div);
    }
  }

  /* ── Impressão ────────────────────────────────────────────── */

  function relLidImprimir() {
    const ct = _el('rel-lid-ct');
    if (!ct) return;

    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head>
      <meta charset="UTF-8">
      <title>Nomeações ${_anoAtivo} — IPPenha</title>
      <style>
        @page {
          size: A4;
          margin: 16mm 18mm 20mm 18mm;
          @bottom-right {
            content: "Pág. " counter(page) " de " counter(pages);
            font-family: Arial, sans-serif;
            font-size: 7pt;
            color: #999;
          }
        }
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          font-family: 'Georgia', 'Times New Roman', serif;
          font-size: 10pt;
          color: #1a1a1a;
          background: #fff;
          line-height: 1.5;
        }

        /* ══ Cabeçalho ════════════════════════════════════════ */
        .cabecalho {
          border-top: 4px solid #0d1f3c;
          border-bottom: 1px solid #0d1f3c;
          padding: 12px 0 10px;
          margin-bottom: 22px;
          display: grid;
          grid-template-columns: 1fr auto;
          align-items: center;
          gap: 12px;
        }
        .cab-esq { text-align: left; }
        .cab-dir {
          text-align: right;
          font-family: Arial, sans-serif;
          font-size: 7.5pt;
          color: #666;
          line-height: 1.6;
        }
        .cab-ident {
          font-family: Arial, sans-serif;
          font-size: 7pt;
          letter-spacing: .2em;
          text-transform: uppercase;
          color: #0d1f3c;
          margin-bottom: 3px;
        }
        .cab-titulo {
          font-size: 15pt;
          font-weight: 700;
          color: #0d1f3c;
          letter-spacing: -.02em;
          line-height: 1.1;
          margin-bottom: 2px;
        }
        .cab-sub {
          font-size: 9pt;
          color: #555;
          font-style: italic;
        }

        /* ══ Divisor de seção ════════════════════════════════ */
        .secao { margin-bottom: 24px; }

        .secao-hdr {
          background: #0d1f3c;
          color: #fff;
          padding: 5px 10px;
          margin-bottom: 12px;
          display: flex;
          align-items: baseline;
          gap: 10px;
          break-after: avoid;
          break-inside: avoid;
        }
        .secao-ttl {
          font-family: Arial, sans-serif;
          font-size: 11pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .10em;
        }
        .secao-cnt {
          font-family: Arial, sans-serif;
          font-size: 7pt;
          color: #a8bbd4;
          margin-left: auto;
          font-style: italic;
        }

        /* ══ Ordenados ════════════════════════════════════════ */
        .grid2 {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 0 2px;
          border: 1px solid #c8d4e0;
        }
        .cargo-blk {
          break-inside: avoid;
          padding: 0;
        }
        .cargo-blk + .cargo-blk {
          border-left: 1px solid #c8d4e0;
        }
        .cargo-blk-full {
          break-inside: avoid;
          border: 1px solid #c8d4e0;
          border-top: none;
        }
        .cargo-ttl {
          font-family: Arial, sans-serif;
          font-size: 7.5pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .1em;
          background: #e8eef5;
          color: #0d1f3c;
          padding: 5px 10px;
          border-bottom: 1px solid #c8d4e0;
        }
        .cargo-items { padding: 4px 0; }
        .cargo-items-2col {
          padding: 4px 0;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
        }
        .cargo-item {
          font-size: 11pt;
          padding: 3px 10px;
          border-bottom: 1px solid #eef1f5;
          color: #1a1a1a;
          line-height: 1.4;
        }
        .cargo-item:last-child { border-bottom: none; }

        /* ══ Grid de ministérios ═════════════════════════════ */
        .min-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px 10px;
        }
        .min-blk {
          break-inside: avoid;
          border: 1px solid #c8d4e0;
          border-radius: 2px;
          overflow: hidden;
        }
        .min-nome {
          font-family: Arial, sans-serif;
          font-size: 8pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .06em;
          color: #fff;
          background: #1e3a5f;
          padding: 4px 9px;
        }
        .min-corpo { padding: 6px 9px 7px; }
        .lider-row {
          display: grid;
          grid-template-columns: 95px 1fr;
          gap: 4px;
          padding: 3px 0;
          border-bottom: 1px solid #eef1f5;
        }
        .lider-row:last-of-type { border-bottom: none; }
        .lider-cargo {
          font-family: Arial, sans-serif;
          font-size: 7pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .04em;
          color: #5a7a9a;
          padding-top: 2px;
        }
        .lider-nome {
          font-size: 11pt;
          font-weight: 600;
          color: #0d1f3c;
        }
        .sub-blk {
          margin-top: 5px;
          padding-top: 4px;
          border-top: 1px dashed #c0cdd8;
        }
        .sub-nome {
          font-family: Arial, sans-serif;
          font-size: 6.5pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .08em;
          color: #8a9fb5;
          margin-bottom: 2px;
        }
        .membros-label {
          font-family: Arial, sans-serif;
          font-size: 6.5pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .06em;
          color: #8a9fb5;
          margin-top: 5px;
          margin-bottom: 2px;
        }
        .membros {
          font-size: 11pt;
          color: #333;
          line-height: 1.55;
        }
        .m-sep { color: #c0cdd8; margin: 0 3px; }

        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .min-blk { background: #fff; }
          a { text-decoration: none; color: inherit; }
        }
      </style>
    </head><body>
      <div class="cabecalho">
        <div class="cab-esq">
          <div class="cab-ident">Igreja Presbiteriana da Penha</div>
          <div class="cab-titulo">Nomeações ${_anoAtivo}</div>
          <div class="cab-sub">Nomeações aprovadas em sessão do Conselho</div>
        </div>
        <div class="cab-dir">
          IPPenha<br>
          Emitido em ${new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'})}
        </div>
      </div>
      ${_gerarHtmlImpressao()}
    </body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  }

  async function relLidAbrirRelatorio(ano) {
    const api  = _api();
    const hdrs = _hdrs();
    const anoAlvo = ano || _anoAtivo || new Date().getFullYear();

    const [resOfc, resNom] = await Promise.all([
      fetch(`${api}/rest/v1/oficiais?deleted_at=is.null&status=in.(ativo,especial)&select=id,cargo,status,posse,fim_mandato,area,obs,pessoa_id,pessoas!pessoa_id(nome)&order=cargo.asc`, { headers: hdrs }),
      fetch(`${api}/rest/v1/nomeados?deleted_at=is.null&status=in.(ativo,indicado)&ano=eq.${anoAlvo}&select=id,orgao_tipo,orgao,suborgao,cargo,nivel,nome,pessoa_id,tipo_nomeacao,funcao_lider,ano,pessoas!pessoa_id(id,nome)&order=orgao_tipo.asc,orgao.asc,suborgao.asc,cargo.asc`, { headers: hdrs }),
    ]);

    if (resOfc.ok) _oficiais = await resOfc.json();
    if (resNom.ok) _nomeados = await resNom.json();
    _anoAtivo = anoAlvo;

    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head>
      <meta charset="UTF-8">
      <title>Nomeações ${anoAlvo} — IPPenha</title>
      <style>
        @page { size: A4; margin: 16mm 18mm 20mm 18mm; }
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #1a1a2e; background: #fff; }
        .cab { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 10px; border-bottom: 2px solid #1a2f5a; margin-bottom: 18px; }
        .cab-titulo { font-size: 15pt; font-weight: 700; color: #1a2f5a; }
        .cab-sub { font-size: 8pt; color: #666; margin-top: 2px; }
        .cab-dir { font-size: 8pt; color: #888; text-align: right; }
        .secao { margin-bottom: 24px; }
        .secao-hdr { display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; border-bottom: 1px solid #d0d8e8; padding-bottom: 4px; break-after: avoid; break-inside: avoid; }
        .secao-ttl { font-size: 11pt; font-weight: 700; color: #1a2f5a; }
        .secao-cnt { font-size: 8pt; color: #888; }
        .min-blk { break-inside: avoid; margin-bottom: 10px; border: 1px solid #c8d4e0; border-radius: 4px; padding: 8px 10px; }
        .min-nome { font-size: 9pt; font-weight: 700; color: #1a2f5a; margin-bottom: 6px; }
        .lider-row { display: grid; grid-template-columns: 100px 1fr; gap: 4px; padding: 3px 0; border-bottom: 1px dotted #e8ecf2; font-size: 8.5pt; }
        .lider-row:last-child { border-bottom: none; }
        .lider-cargo { color: #5588bb; font-size: 7.5pt; font-weight: 600; }
        .cargo-ttl { font-size: 9pt; font-weight: 700; color: #1a2f5a; padding: 4px 0 6px; }
        .cargo-item { font-size: 8.5pt; padding: 3px 0; }
        .grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 2px; border: 1px solid #c8d4e0; }
        .cargo-blk { break-inside: avoid; padding: 8px 10px; }
        .cargo-blk-full { break-inside: avoid; border: 1px solid #c8d4e0; border-top: none; padding: 8px 10px; }
        .cargo-items-2col { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0 10px; }
        @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      </style>
    </head><body>
      <div class="cab">
        <div>
          <div class="cab-titulo">Nomeações ${anoAlvo}</div>
          <div class="cab-sub">Igreja Presbiteriana de Penha</div>
        </div>
        <div class="cab-dir">IPPenha<br>Emitido em ${new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'})}</div>
      </div>
      ${_gerarHtmlImpressao()}
    </body></html>`);
    w.document.close();
    w.focus();
  }

  function _gerarHtmlImpressao() {
    const partes = [];

    // Ordenados
    const ofc = _oficiais.filter(r => !_busca || _matchBusca(_nomePessoa(r)));
    if (ofc.length && _filtroTipo !== 'nomeados') {
      const grupos = { pastor: [], presbitero: [], diacono: [] };
      const vistoOfc = { pastor: new Set(), presbitero: new Set(), diacono: new Set() };
      for (const r of ofc) {
        const c = r.cargo;
        if (!grupos[c]) continue;
        const pid = r.pessoa_id;
        const key = _dedupeKey(r);
        if (pid && vistoOfc[c].has(`id:${pid}`)) continue;
        if (vistoOfc[c].has(`nome:${key}`)) continue;
        if (pid) vistoOfc[c].add(`id:${pid}`);
        vistoOfc[c].add(`nome:${key}`);
        grupos[c].push(r);
      }
      const totalOfc = grupos.pastor.length + grupos.presbitero.length + grupos.diacono.length;
      partes.push(`<div class="secao">
        <div class="secao-hdr">
          <span class="secao-ttl">Ordenados</span>
          <span class="secao-cnt">${totalOfc} oficial${totalOfc !== 1 ? 'is' : ''}</span>
        </div>
        <div class="grid2">
          ${['pastor','presbitero'].map(c => {
            const ps = grupos[c];
            if (!ps.length) return '';
            const lab = c === 'pastor' ? 'Pastores' : 'Presbíteros';
            return `<div class="cargo-blk"><div class="cargo-ttl">${lab} — ${ps.length}</div>
              <div class="cargo-items">${ps.map(r => `<div class="cargo-item">${_nomePessoa(r)}</div>`).join('')}</div></div>`;
          }).join('')}
        </div>
        ${grupos.diacono.length ? `<div class="cargo-blk-full">
          <div class="cargo-ttl">Diáconos — ${grupos.diacono.length}</div>
          <div class="cargo-items-2col">${grupos.diacono.map(r => `<div class="cargo-item">${_nomePessoa(r)}</div>`).join('')}</div>
        </div>` : ''}
      </div>`);
    }

    // Nomeados
    if (_filtroTipo !== 'ordenados') {
      let lista = _nomeados;
      if (_filtroOrg) lista = lista.filter(r => r.orgao === _filtroOrg);
      if (_busca)     lista = lista.filter(r => _matchBusca(_nomePessoa(r)) || _matchBusca(r.orgao));

      const byTipo = {};
      lista.forEach(r => {
        const t = r.orgao_tipo || 'ministerio';
        const o = r.orgao || '—';
        const s = r.suborgao || '';
        if (!byTipo[t]) byTipo[t] = {};
        if (!byTipo[t][o]) byTipo[t][o] = {};
        if (!byTipo[t][o][s]) byTipo[t][o][s] = [];
        byTipo[t][o][s].push(r);
      });

      for (const tipo of TIPO_ORDER) {
        if (!byTipo[tipo]) continue;
        const blocos = Object.keys(byTipo[tipo]).sort().map(orgNome => {
          const subsMap = byTipo[tipo][orgNome];
          const subHtmls = Object.keys(subsMap).sort().map(sub => {
            const vistoSub = new Set();
            const rows = subsMap[sub].filter(r => {
              const pid = r.pessoa_id;
              const key = _dedupeKey(r);
              if (pid && vistoSub.has(`id:${pid}`)) return false;
              if (vistoSub.has(`nome:${key}`)) return false;
              if (pid) vistoSub.add(`id:${pid}`);
              vistoSub.add(`nome:${key}`);
              return true;
            });
            const lideres = rows.filter(r => _inferirNivel(r) !== 'membro')
              .sort((a, b) => _nivelPrio(a) - _nivelPrio(b));
            const membros = rows.filter(r => _inferirNivel(r) === 'membro');
            const lRows = lideres.map(r => `<div class="lider-row">
              <span class="lider-cargo">${CARGO_LABEL[_inferirNivel(r)] || (r.cargo || '')}</span>
              <span class="lider-nome">${_nomePessoa(r)}</span>
            </div>`).join('');
            const mTxt = membros.length
              ? `<div class="membros-label">Equipe</div><div class="membros">${membros.map(r => _nomePessoa(r)).join('<span class="m-sep">·</span>')}</div>`
              : '';
            return (sub ? `<div class="sub-blk"><div class="sub-nome">${sub}</div>${lRows}${mTxt}</div>` : lRows + mTxt);
          }).join('');
          return `<div class="min-blk"><div class="min-nome">${orgNome}</div><div class="min-corpo">${subHtmls}</div></div>`;
        }).join('');

        const totalBloco = Object.values(byTipo[tipo]).reduce((acc, subsMap) =>
          acc + Object.values(subsMap).reduce((a, arr) => a + arr.length, 0), 0);
        partes.push(`<div class="secao">
          <div class="secao-hdr">
            <span class="secao-ttl">${TIPO_LABEL[tipo] || tipo}</span>
            <span class="secao-cnt">${totalBloco} nomeação${totalBloco !== 1 ? 'ões' : ''}</span>
          </div>
          <div class="min-grid">${blocos}</div>
        </div>`);
      }
    }

    return partes.join('');
  }

  /* ── Handlers de filtro ───────────────────────────────────── */

  function relLidFiltrarAno(ano) {
    _anoAtivo = parseInt(ano);
    carregarRelatorioLideranca();
  }

  function relLidFiltrarTipo(tipo) {
    _filtroTipo = tipo;
    document.querySelectorAll('.rel-tipo-btn').forEach(b => b.classList.remove('on'));
    const btn = _el('rel-tipo-' + tipo);
    if (btn) btn.classList.add('on');
    _renderRelatorio();
  }

  function relLidFiltrarOrg(org) {
    _filtroOrg = org;
    _renderRelatorio();
  }

  function relLidBuscar(val) {
    _busca = val;
    _renderRelatorio();
  }

  /* ── Registro no router ───────────────────────────────────── */

  VIEW_AUTOLOAD['conselho-relatorio'] = { fn: carregarRelatorioLideranca };

  /* ── Exposição global ─────────────────────────────────────── */

  window.carregarRelatorioLideranca = carregarRelatorioLideranca;
  window.relLidImprimir             = relLidImprimir;
  window.relLidAbrirRelatorio       = relLidAbrirRelatorio;
  window.relLidFiltrarAno           = relLidFiltrarAno;
  window.relLidFiltrarTipo          = relLidFiltrarTipo;
  window.relLidFiltrarOrg           = relLidFiltrarOrg;
  window.relLidBuscar               = relLidBuscar;
  window.relLidToggleCard           = relLidToggleCard;
  window.relLidEditCard             = relLidEditCard;
  window.relLidCancelarCard         = relLidCancelarCard;
  window.relLidSalvarCard           = relLidSalvarCard;
  window.relLidRemoverEdit          = relLidRemoverEdit;
  window.relLidSugerir              = relLidSugerir;
  window.relLidSelecionarSug        = relLidSelecionarSug;
  window.relLidAddManual            = relLidAddManual;
  window.relLidEditCargo            = relLidEditCargo;
  window.relLidCancelarCargo        = relLidCancelarCargo;
  window.relLidRemoverOfc           = relLidRemoverOfc;
  window.relLidSalvarCargo          = relLidSalvarCargo;
  window.relLidSugerirOfc           = relLidSugerirOfc;
  window.relLidSelecionarSugOfc     = relLidSelecionarSugOfc;
  window.relLidAddManualOfc         = relLidAddManualOfc;
  window.relLidSugerirNivel         = relLidSugerirNivel;
  window.relLidSelecionarSugNivel   = relLidSelecionarSugNivel;
  window.relLidAddManualNivel       = relLidAddManualNivel;
  window.relLidToggleSec            = relLidToggleSec;
  window.relLidExpandirTodos        = relLidExpandirTodos;

  function relLidExpandirTodos(abrir) {
    document.querySelectorAll('#rel-lid-ct .rel-secao').forEach(sec => {
      const body = sec.querySelector('.rel-sec-body');
      const chev = sec.querySelector('.rel-secao-chev');
      if (!body) return;
      body.hidden = !abrir;
      if (chev) chev.style.transform = abrir ? 'rotate(90deg)' : '';
      if (sec.id) _secColState[sec.id] = abrir;
    });
    try { localStorage.setItem('sipen-rl-sec', JSON.stringify(_secColState)); } catch {}
  }

  function relLidToggleSec(id) {
    const sec  = document.getElementById(id);
    if (!sec) return;
    const body = sec.querySelector('.rel-sec-body');
    const chev = sec.querySelector('.rel-secao-chev');
    const wasOpen = !body.hidden;
    body.hidden = wasOpen;
    if (chev) chev.style.transform = wasOpen ? '' : 'rotate(90deg)';
    _secColState[id] = !wasOpen;
    try { localStorage.setItem('sipen-rl-sec', JSON.stringify(_secColState)); } catch {}
  }

})();

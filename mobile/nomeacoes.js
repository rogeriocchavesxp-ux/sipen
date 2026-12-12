function _ns(s){return(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();}
/* ════════════════════════════════════════════════════
   SIPEN Mobile — Nomeações
   mobile/nomeacoes.js · v1.1.0
════════════════════════════════════════════════════ */

(function () {
  'use strict';

  mobRegisterPage('nomeacoes-mob', renderLista);
  mobRegisterPage('nom-orgao-mob', renderOrgao);

  /* ── Estado ───────────────────────────────────────── */
  let _ano   = new Date().getFullYear();
  let _cache = null;
  const _orgaoLookup   = {}; // key → objeto orgão
  const _contatoLookup = {}; // pessoaId → { nome, cargo }

  /* ── Helpers ──────────────────────────────────────── */
  function _norm(s) {
    return (s||'').trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  }
  function _titulo(s) {
    if (!s) return '';
    const prep = new Set(['de','da','do','das','dos','e','em','com','para','a','o','as','os']);
    return s.toLowerCase().split(' ').map((w, i) => {
      if (!w) return w;
      if (i > 0 && prep.has(w)) return w;
      return w.replace(/^(\p{L})/u, c => c.toUpperCase());
    }).join(' ');
  }
  function _esc(s) {
    return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function _initials(nome) {
    const parts = (nome||'').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  function _isGoverno(tipo, orgao) {
    if (tipo === 'sociedade') return true;
    if (_norm(orgao||'').includes('junta diaconal')) return true;
    return false;
  }
  function _nivelLabel(r) {
    const nivel = _norm(r.nivel || '');
    const MAP = {
      supervisor: 'Supervisor', coordenador: 'Coordenador', conselheiro: 'Conselheiro',
      presidente: 'Presidente', vice_presidente: 'Vice-Presidente',
      tesoureiro: 'Tesoureiro', lider_area: 'Líder de Área', membro: 'Membro',
    };
    if (nivel === 'secretario') return _titulo(r.cargo || 'Secretário');
    return MAP[nivel] || _titulo(r.cargo || r.nivel || '');
  }

  const _SVG_TAG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`;

  const CFG_TIPO = {
    ministerio: {
      label: 'Ministérios', cor: 'var(--violet)', bg: 'var(--violetbg)',
      svg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    },
    sociedade: {
      label: 'Sociedades Internas', cor: 'var(--teal)', bg: 'var(--tealbg)',
      svg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    },
    congregacao: {
      label: 'Congregações', cor: 'var(--gr)', bg: 'rgba(48,209,88,.12)',
      svg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    },
  };

  /* ── Classificação de completude ──────────────────── */
  function _status(o, idx) {
    const kn   = _norm(o._orgao);
    const data = idx[kn];
    if (!data || data.total === 0) return 'vazio';
    if (data.confirmado) return 'completo';
    const gov = _isGoverno(o._tipo, o._orgao);
    const ok  = gov
      ? data.hasLider && data.hasSecundario
      : data.hasLider && data.hasSecundario && data.hasMembros;
    return ok ? 'completo' : 'parcial';
  }

  function _badge(status) {
    if (status === 'completo') return `<span style="font-size:10px;padding:2px 8px;border-radius:12px;background:rgba(48,209,88,.12);color:#1a7a3a;font-weight:700">Completo ✓</span>`;
    if (status === 'parcial')  return `<span style="font-size:10px;padding:2px 8px;border-radius:12px;background:var(--amberbg);color:#a05000;font-weight:700">Em andamento</span>`;
    return                             `<span style="font-size:10px;padding:2px 8px;border-radius:12px;background:var(--rosebg);color:var(--rose);font-weight:700">Sem nomeações</span>`;
  }

  /* ══════════════════════════════════════════════════
     PÁGINA 1 — LISTA
  ══════════════════════════════════════════════════ */
  async function renderLista(el) {
    _cache = null;
    el.innerHTML = `
      <div style="padding-bottom:24px">
        <!-- Seletor de ano -->
        <div style="display:flex;justify-content:center;align-items:center;gap:0;padding:20px 16px 6px">
          <button onclick="window._nomAno(-1)"
            style="background:var(--bg-card);border:1px solid var(--bd2);border-right:none;border-radius:10px 0 0 10px;width:40px;height:40px;font-size:18px;color:var(--tx2);cursor:pointer;line-height:1;display:flex;align-items:center;justify-content:center">‹</button>
          <div id="nom-ano-label"
            style="background:var(--bg-card);border-top:1px solid var(--bd2);border-bottom:1px solid var(--bd2);height:40px;padding:0 20px;font-size:16px;font-weight:700;color:var(--tx1);display:flex;align-items:center;min-width:70px;justify-content:center">${_ano}</div>
          <button onclick="window._nomAno(+1)"
            style="background:var(--bg-card);border:1px solid var(--bd2);border-left:none;border-radius:0 10px 10px 0;width:40px;height:40px;font-size:18px;color:var(--tx2);cursor:pointer;line-height:1;display:flex;align-items:center;justify-content:center">›</button>
        </div>
        <div id="nom-ano-stats" style="text-align:center;font-size:11px;color:var(--tx3);padding-bottom:12px"> </div>
        <!-- Busca -->
        <div class="mob-search-wrap" style="padding-top:0">
          <input class="mob-search" type="search" placeholder="Buscar órgão…"
                 oninput="window._nomBusca(this.value)"
                 onsearch="window._nomBusca(this.value)">
        </div>
        <div id="nom-lista"><div class="mob-loading-state">Carregando…</div></div>
      </div>`;
    await _carregar();
  }

  async function _carregar() {
    const el = document.getElementById('nom-lista');
    if (!el) return;
    try {
      const h = apiHeaders();
      const [rMin, rSoc, rCon, rNom] = await Promise.all([
        fetch(`${apiBaseUrl()}/rest/v1/ministerios?ativo=eq.true&select=id,nome&order=nome.asc`, { headers: h }),
        fetch(`${apiBaseUrl()}/rest/v1/sociedades?ativo=eq.true&select=id,nome,sigla,orgao&order=nome.asc`, { headers: h }),
        fetch(`${apiBaseUrl()}/rest/v1/congregacoes?deleted_at=is.null&select=id,nome&order=nome.asc`, { headers: h }),
        fetch(`${apiBaseUrl()}/rest/v1/nomeados?ano=eq.${_ano}&deleted_at=is.null&status=eq.ativo&select=orgao,nivel,tipo_nomeacao,nome,suborgao&limit=2000`, { headers: h }),
      ]);

      const mins = rMin.ok ? await rMin.json() : [];
      const socs = rSoc.ok ? await rSoc.json() : [];
      const cons = rCon.ok ? await rCon.json() : [];
      const noms = rNom.ok ? await rNom.json() : [];

      const orgaos = [
        ...mins.map(m => ({ id: m.id, nome: m.nome,  _tipo: 'ministerio',  _orgao: m.nome })),
        ...socs.map(s => ({ id: s.id, nome: s.sigla ? `${s.sigla} — ${s.nome}` : s.nome, _tipo: 'sociedade', _orgao: s.orgao || s.nome })),
        ...cons.map(c => ({ id: c.id, nome: c.nome,  _tipo: 'congregacao', _orgao: c.nome })),
      ];

      const idx = {};
      noms.forEach(r => {
        if (r.suborgao === '_confirmado_' || r.nome === '_confirmado_') {
          const kn = _norm(r.orgao || '');
          if (!idx[kn]) idx[kn] = { total:0, lider:null, hasLider:false, hasSecundario:false, hasMembros:false, confirmado:false };
          idx[kn].confirmado = true;
          return;
        }
        const kn = _norm(r.orgao || '');
        if (!idx[kn]) idx[kn] = { total:0, lider:null, hasLider:false, hasSecundario:false, hasMembros:false, confirmado:false };
        idx[kn].total++;
        const nivel = _norm(r.nivel || '');
        if (!idx[kn].lider && ['supervisor','coordenador','presidente'].includes(nivel)) {
          idx[kn].lider = r.nome;
        }
        if (['supervisor','coordenador','presidente'].includes(nivel))                     idx[kn].hasLider      = true;
        if (['conselheiro','vice_presidente','secretario','tesoureiro'].includes(nivel))   idx[kn].hasSecundario = true;
        if (nivel === 'membro' || _norm(r.tipo_nomeacao || '') === 'membro')               idx[kn].hasMembros    = true;
      });

      _cache = { orgaos, idx };
      _renderLista(el, '');
      _renderStats(orgaos, idx);
    } catch (e) {
      el.innerHTML = `<div class="mob-empty"><div class="mob-empty-icon">⚠️</div><div class="mob-empty-text">Erro ao carregar.</div></div>`;
    }
  }

  function _renderStats(orgaos, idx) {
    const el = document.getElementById('nom-ano-stats');
    if (!el) return;
    let completos = 0, parciais = 0, vazios = 0;
    orgaos.forEach(o => {
      const s = _status(o, idx);
      if (s === 'completo') completos++;
      else if (s === 'parcial') parciais++;
      else vazios++;
    });
    const parts = [];
    if (completos) parts.push(`<span style="color:#1a7a3a;font-weight:600">${completos} completo${completos!==1?'s':''}</span>`);
    if (parciais)  parts.push(`<span style="color:#a05000;font-weight:600">${parciais} em andamento</span>`);
    if (vazios)    parts.push(`<span style="color:var(--rose);font-weight:600">${vazios} pendente${vazios!==1?'s':''}</span>`);
    el.innerHTML = parts.join(' · ') || `<span>${orgaos.length} órgãos</span>`;
  }

  function _renderLista(el, busca) {
    if (!_cache) return;
    const q = _norm(busca || '');
    const { orgaos, idx } = _cache;

    const filtrados = orgaos.filter(o =>
      !q || _norm(o.nome).includes(q) || _norm(o._orgao).includes(q)
    );

    if (!filtrados.length) {
      el.innerHTML = `<div class="mob-empty"><div class="mob-empty-icon">🔍</div><div class="mob-empty-text">Nenhum resultado.</div></div>`;
      return;
    }

    const grupos = { ministerio: [], sociedade: [], congregacao: [] };
    filtrados.forEach(o => {
      const key = `${o._tipo}_${o.id}`;
      _orgaoLookup[key] = o;
      grupos[o._tipo]?.push({ ...o, _status: _status(o, idx), _lider: idx[_norm(o._orgao)]?.lider || null, _key: key });
    });

    // Dentro de cada grupo: completos por último
    const ORDER = { vazio: 0, parcial: 1, completo: 2 };
    Object.values(grupos).forEach(g => g.sort((a, b) => ORDER[a._status] - ORDER[b._status]));

    let html = '';
    for (const [tipo, lista] of Object.entries(grupos)) {
      if (!lista.length) continue;
      const cfg = CFG_TIPO[tipo];
      html += `
        <div class="mob-section">
          <div class="mob-section-title" style="display:flex;align-items:center;gap:6px">
            <span style="color:${cfg.cor};display:flex;align-items:center">${cfg.svg}</span>
            ${cfg.label}
          </div>
          <div class="mob-card-list">
            ${lista.map(o => _rowOrgao(o, cfg)).join('')}
          </div>
        </div>`;
    }

    el.innerHTML = html || `<div class="mob-empty"><div class="mob-empty-icon">📋</div><div class="mob-empty-text">Sem nomeações para ${_ano}.</div></div>`;
  }

  function _rowOrgao(o, cfg) {
    const lider = o._lider ? _titulo(o._lider).split(' ').slice(0, 2).join(' ') : null;
    return `
      <div class="mob-list-item" onclick="window._nomAbrirOrgao('${_esc(o._key)}')">
        <div class="mob-list-ico" style="background:${cfg.bg};color:${cfg.cor}">${_SVG_TAG}</div>
        <div class="mob-list-body">
          <div class="mob-list-title">${_titulo(o.nome)}</div>
          ${lider ? `<div class="mob-list-sub">${_esc(lider)}</div>` : ''}
          <div style="margin-top:5px">${_badge(o._status)}</div>
        </div>
        <div class="mob-list-chev">›</div>
      </div>`;
  }

  window._nomAno = function (delta) {
    _ano += delta;
    const lbl = document.getElementById('nom-ano-label');
    if (lbl) lbl.textContent = _ano;
    const stats = document.getElementById('nom-ano-stats');
    if (stats) stats.innerHTML = ' ';
    _cache = null;
    const lista = document.getElementById('nom-lista');
    if (lista) lista.innerHTML = `<div class="mob-loading-state">Carregando…</div>`;
    _carregar();
  };

  window._nomBusca = function (v) {
    if (!_cache) return;
    _renderLista(document.getElementById('nom-lista'), v);
  };

  window._nomAbrirOrgao = function (key) {
    const o = _orgaoLookup[key];
    if (!o) return;
    mobGo('nom-orgao-mob', { title: _titulo(o.nome), orgao: o._orgao, tipo: o._tipo });
  };

  /* ══════════════════════════════════════════════════
     PÁGINA 2 — DETALHE DO ÓRGÃO
  ══════════════════════════════════════════════════ */
  async function renderOrgao(el, state) {
    const orgao = state?.orgao || '';
    const tipo  = state?.tipo  || 'ministerio';
    const cfg   = CFG_TIPO[tipo] || CFG_TIPO.ministerio;

    // Header imediato enquanto carrega
    el.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:14px;padding:20px 16px 16px;background:var(--bg-surface);border-bottom:1px solid var(--bd1)">
          <div style="width:52px;height:52px;border-radius:14px;background:${cfg.bg};color:${cfg.cor};display:flex;align-items:center;justify-content:center;flex-shrink:0">${cfg.svg.replace('width="18" height="18"','width="24" height="24"')}</div>
          <div>
            <div style="font-size:17px;font-weight:700;color:var(--tx1);line-height:1.2">${_titulo(orgao)}</div>
            <div style="font-size:12px;color:var(--tx3);margin-top:3px">${_ano}</div>
          </div>
        </div>
        <div id="nom-orgao-body"><div class="mob-loading-state">Carregando…</div></div>
      </div>`;

    try {
      const h = apiHeaders();
      const r = await fetch(
        `${apiBaseUrl()}/rest/v1/nomeados?ano=eq.${_ano}&orgao=eq.${encodeURIComponent(orgao)}&deleted_at=is.null&status=eq.ativo&select=id,nivel,tipo_nomeacao,nome,cargo,suborgao,pessoa_id&limit=200`,
        { headers: h }
      );
      const rows  = r.ok ? await r.json() : [];
      const valid = rows.filter(r => r.suborgao !== '_confirmado_' && r.nome !== '_confirmado_');
      _renderOrgao(document.getElementById('nom-orgao-body'), valid, tipo, orgao, cfg);
    } catch (e) {
      const body = document.getElementById('nom-orgao-body');
      if (body) body.innerHTML = `<div class="mob-empty"><div class="mob-empty-icon">⚠️</div><div class="mob-empty-text">Erro ao carregar.</div></div>`;
    }
  }

  function _renderOrgao(el, rows, tipo, orgao, cfg) {
    if (!el) return;
    if (!rows.length) {
      el.innerHTML = `<div class="mob-empty" style="padding-top:40px"><div class="mob-empty-icon">📋</div><div class="mob-empty-text">Sem nomeações para ${_ano}.</div></div>`;
      return;
    }

    const gov = _isGoverno(tipo, orgao);
    const lideranca = [], liderArea = [], membros = [];

    rows.forEach(r => {
      const nivel = _norm(r.nivel || '');
      if (gov) {
        if (['presidente','vice_presidente','secretario','tesoureiro'].includes(nivel)) lideranca.push(r);
        else if (nivel === 'lider_area') liderArea.push(r);
        else membros.push(r);
      } else {
        if (['supervisor','coordenador','conselheiro'].includes(nivel)) lideranca.push(r);
        else if (nivel === 'lider_area') liderArea.push(r);
        else membros.push(r);
      }
    });

    function _personRow(r) {
      const cargo = _nivelLabel(r);
      const area  = r.suborgao && r.suborgao !== '_confirmado_'
        ? `<span style="font-size:11px;color:var(--tx3);font-weight:400"> — ${_esc(r.suborgao)}</span>` : '';
      const tappable = !!r.pessoa_id;
      if (tappable) _contatoLookup[r.pessoa_id] = { nome: r.nome, cargo };

      return `
        <div class="mob-list-item" ${tappable ? `onclick="window._nomContato('${_esc(r.pessoa_id)}')"` : 'style="cursor:default"'}>
          <div style="width:36px;height:36px;border-radius:50%;background:${cfg.bg};color:${cfg.cor};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;flex-shrink:0">
            ${_initials(r.nome)}
          </div>
          <div class="mob-list-body">
            <div class="mob-list-title">${_titulo(r.nome)}${area}</div>
            <div class="mob-list-sub">${_esc(cargo)}</div>
          </div>
          ${tappable ? '<div class="mob-list-chev" style="font-size:13px;color:var(--tx3)">✆</div>' : ''}
        </div>`;
    }

    function _secao(title, items) {
      if (!items.length) return '';
      return `
        <div class="mob-section">
          <div class="mob-section-title" style="display:flex;align-items:center;justify-content:space-between">
            <span>${title}</span>
            <span style="font-size:10px;padding:1px 8px;border-radius:12px;background:var(--bg-hover);color:var(--tx2);font-weight:700;text-transform:none;letter-spacing:0">${items.length}</span>
          </div>
          <div class="mob-card-list">${items.map(_personRow).join('')}</div>
        </div>`;
    }

    el.innerHTML = `
      <div style="padding-bottom:24px">
        ${_secao('Liderança', lideranca)}
        ${_secao('Líderes de Área', liderArea)}
        ${_secao('Membros', membros)}
      </div>`;
  }

  /* ══════════════════════════════════════════════════
     BOTTOM SHEET DE CONTATO
  ══════════════════════════════════════════════════ */
  window._nomContato = async function (pessoaId) {
    const meta  = _contatoLookup[pessoaId] || {};
    const nome  = meta.nome  || '';
    const cargo = meta.cargo || '';

    const SHEET_ID = 'nom-contato-sheet';
    document.getElementById(SHEET_ID)?.remove();

    const sheet = document.createElement('div');
    sheet.id = SHEET_ID;
    sheet.innerHTML = `
      <div class="mob-sheet-overlay" onclick="document.getElementById('${SHEET_ID}')?.remove()"></div>
      <div class="mob-sheet-panel">
        <div class="mob-sheet-drag-handle"></div>
        <div style="padding:16px 16px 0">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
            <div style="width:46px;height:46px;border-radius:50%;background:var(--violetbg);color:var(--violet);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;flex-shrink:0">
              ${_initials(nome)}
            </div>
            <div>
              <div style="font-size:15px;font-weight:700;color:var(--tx1)">${_esc(_titulo(nome))}</div>
              <div style="font-size:12px;color:var(--tx3);margin-top:1px">${_esc(cargo)}</div>
            </div>
          </div>
          <div id="nom-contato-body">
            <div class="mob-loading-state" style="padding:12px 0">Buscando contato…</div>
          </div>
        </div>
        <div style="height:28px"></div>
      </div>`;

    document.body.appendChild(sheet);
    requestAnimationFrame(() => sheet.querySelector('.mob-sheet-panel').classList.add('open'));

    try {
      const h = apiHeaders();
      const r = await fetch(
        `${apiBaseUrl()}/rest/v1/pessoas?id=eq.${encodeURIComponent(pessoaId)}&select=telefone,celular,email&limit=1`,
        { headers: h }
      );
      const rows = r.ok ? await r.json() : [];
      const p    = rows[0];
      const body = document.getElementById('nom-contato-body');
      if (!body) return;

      if (!p) {
        body.innerHTML = `<div style="font-size:13px;color:var(--tx3);text-align:center;padding:16px 0">Dados não encontrados.</div>`;
        return;
      }

      const fone  = p.celular || p.telefone;
      const email = p.email;

      if (!fone && !email) {
        body.innerHTML = `<div style="font-size:13px;color:var(--tx3);text-align:center;padding:16px 0">Sem dados de contato cadastrados.</div>`;
        return;
      }

      let html = '';
      if (fone) {
        const num   = fone.replace(/\D/g, '');
        const waNum = num.startsWith('55') && num.length >= 12 ? num : '55' + num;
        const tel   = '+' + (num.startsWith('55') ? num : '55' + num);
        html += `
          <a href="tel:${_esc(tel)}"
             style="display:flex;align-items:center;gap:12px;padding:13px 14px;background:var(--bg-card);border:1px solid var(--bd2);border-radius:12px;text-decoration:none;color:var(--blue);font-size:14px;font-weight:600;margin-bottom:8px">
            <span style="font-size:20px;flex-shrink:0">📞</span>
            <div><div>Ligar</div><div style="font-size:11px;font-weight:400;color:var(--tx3)">${_esc(fone)}</div></div>
          </a>
          <a href="https://wa.me/${_esc(waNum)}" target="_blank" rel="noopener"
             style="display:flex;align-items:center;gap:12px;padding:13px 14px;background:rgba(37,211,102,.1);border:1px solid rgba(37,211,102,.3);border-radius:12px;text-decoration:none;color:#0a7c3a;font-size:14px;font-weight:600;margin-bottom:8px">
            <span style="font-size:20px;flex-shrink:0">💬</span>
            <div><div>WhatsApp</div><div style="font-size:11px;font-weight:400;color:var(--tx3)">${_esc(fone)}</div></div>
          </a>`;
      }
      if (email) {
        html += `
          <a href="mailto:${_esc(email)}"
             style="display:flex;align-items:center;gap:12px;padding:13px 14px;background:var(--bg-card);border:1px solid var(--bd2);border-radius:12px;text-decoration:none;color:var(--tx1);font-size:14px;font-weight:600;margin-bottom:8px">
            <span style="font-size:20px;flex-shrink:0">✉️</span>
            <div><div>E-mail</div><div style="font-size:11px;font-weight:400;color:var(--tx3)">${_esc(email)}</div></div>
          </a>`;
      }
      body.innerHTML = html;
    } catch (e) {
      const body = document.getElementById('nom-contato-body');
      if (body) body.innerHTML = `<div style="font-size:13px;color:var(--rose);padding:12px 0">Erro ao carregar contato.</div>`;
    }
  };

})();

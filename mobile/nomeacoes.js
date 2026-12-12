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


  /* ══════════════════════════════════════════════════
     PÁGINA 1 — LISTA
  ══════════════════════════════════════════════════ */
  async function renderLista(el) {
    _cache = null;
    el.innerHTML = `
      <div style="padding-bottom:24px">
        <!-- Seletor de ano -->
        <div style="display:flex;justify-content:center;align-items:center;gap:20px;padding:24px 16px 8px">
          <button onclick="window._nomAno(-1)"
            style="background:none;border:none;font-size:22px;color:var(--tx3);cursor:pointer;padding:8px;line-height:1;border-radius:8px;transition:color .15s"
            onmouseenter="this.style.color='var(--tx1)'" onmouseleave="this.style.color='var(--tx3)'">‹</button>
          <span id="nom-ano-label"
            style="font-size:28px;font-weight:700;color:var(--tx1);min-width:72px;text-align:center;letter-spacing:-.5px">${_ano}</span>
          <button onclick="window._nomAno(+1)"
            style="background:none;border:none;font-size:22px;color:var(--tx3);cursor:pointer;padding:8px;line-height:1;border-radius:8px;transition:color .15s"
            onmouseenter="this.style.color='var(--tx1)'" onmouseleave="this.style.color='var(--tx3)'">›</button>
        </div>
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
        if (r.suborgao === '_confirmado_' || r.nome === '_confirmado_') return;
        const kn = _norm(r.orgao || '');
        if (!idx[kn]) idx[kn] = { lider: null };
        const nivel = _norm(r.nivel || '');
        if (!idx[kn].lider && ['supervisor','coordenador','presidente'].includes(nivel)) {
          idx[kn].lider = r.nome;
        }
      });

      _cache = { orgaos, idx };
      _renderLista(el, '');
    } catch (e) {
      el.innerHTML = `<div class="mob-empty"><div class="mob-empty-icon">⚠️</div><div class="mob-empty-text">Erro ao carregar.</div></div>`;
    }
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
      grupos[o._tipo]?.push({ ...o, _lider: idx[_norm(o._orgao)]?.lider || null, _key: key });
    });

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
          <div class="mob-card-list" style="border-left:3px solid ${cfg.cor}">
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
        <div style="padding:20px 16px 18px;background:${cfg.bg};border-bottom:1px solid var(--bd1)">
          <div style="display:flex;align-items:center;gap:14px">
            <div style="width:52px;height:52px;border-radius:14px;background:var(--bg-surface);color:${cfg.cor};display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 1px 4px rgba(0,0,0,.08)">${cfg.svg.replace('width="18" height="18"','width="24" height="24"')}</div>
            <div>
              <div style="font-size:17px;font-weight:700;color:var(--tx1);line-height:1.2">${_titulo(orgao)}</div>
              <div style="font-size:12px;color:var(--tx2);margin-top:3px;opacity:.7">${_ano}</div>
            </div>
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

    function _personRow(r, destaque) {
      const cargo    = _nivelLabel(r);
      const area     = r.suborgao && r.suborgao !== '_confirmado_'
        ? `<span style="font-size:11px;color:var(--tx3);font-weight:400"> — ${_esc(r.suborgao)}</span>` : '';
      const tappable = !!r.pessoa_id;
      if (tappable) _contatoLookup[r.pessoa_id] = { nome: r.nome, cargo };

      const avatar = destaque
        ? `<div style="width:40px;height:40px;border-radius:50%;background:${cfg.bg};color:${cfg.cor};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;flex-shrink:0;outline:2px solid ${cfg.cor};outline-offset:2px">${_initials(r.nome)}</div>`
        : `<div style="width:32px;height:32px;border-radius:50%;background:var(--bg-hover);color:var(--tx2);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;flex-shrink:0">${_initials(r.nome)}</div>`;

      return `
        <div class="mob-list-item" ${tappable ? `onclick="window._nomContato('${_esc(r.pessoa_id)}')"` : 'style="cursor:default"'}>
          ${avatar}
          <div class="mob-list-body">
            <div class="mob-list-title" style="${destaque ? 'font-weight:600' : ''}">${_titulo(r.nome)}${area}</div>
            <div class="mob-list-sub">${_esc(cargo)}</div>
          </div>
          ${tappable ? '<div class="mob-list-chev" style="font-size:13px;color:var(--tx3)">✆</div>' : ''}
        </div>`;
    }

    function _secao(title, items, destaque) {
      if (!items.length) return '';
      return `
        <div class="mob-section">
          <div class="mob-section-title" style="display:flex;align-items:center;justify-content:space-between">
            <span>${title}</span>
            <span style="font-size:10px;padding:1px 8px;border-radius:12px;background:var(--bg-hover);color:var(--tx2);font-weight:700;text-transform:none;letter-spacing:0">${items.length}</span>
          </div>
          <div class="mob-card-list">${items.map(r => _personRow(r, destaque)).join('')}</div>
        </div>`;
    }

    el.innerHTML = `
      <div style="padding-bottom:24px">
        ${_secao('Liderança', lideranca, true)}
        ${_secao('Líderes de Área', liderArea, false)}
        ${_secao('Membros', membros, false)}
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

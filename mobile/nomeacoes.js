function _ns(s){return(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();}
/* ════════════════════════════════════════════════════
   SIPEN Mobile — Nomeações
   mobile/nomeacoes.js · v1.0.0
════════════════════════════════════════════════════ */

(function () {
  'use strict';

  mobRegisterPage('nomeacoes-mob',  renderLista);
  mobRegisterPage('nom-orgao-mob',  renderOrgao);

  /* ── Estado ───────────────────────────────────────── */
  let _ano   = new Date().getFullYear();
  let _cache = null;    // { orgaos, idx }
  const _orgaoLookup   = {}; // índice → objeto orgão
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

  /* ══════════════════════════════════════════════════
     PÁGINA 1 — LISTA DE ÓRGÃOS
  ══════════════════════════════════════════════════ */
  async function renderLista(el) {
    _cache = null;
    el.innerHTML = `
      <div style="padding-bottom:24px">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px 8px">
          <span style="font-size:12px;font-weight:600;color:var(--tx2)">Nomeações por ano</span>
          <div style="display:flex;align-items:center">
            <button onclick="window._nomAno(-1)"
              style="background:var(--bg-card);border:1px solid var(--bd2);border-radius:8px 0 0 8px;padding:6px 12px;font-size:16px;color:var(--tx1);cursor:pointer;line-height:1">‹</button>
            <div id="nom-ano-label"
              style="background:var(--bg-card);border-top:1px solid var(--bd2);border-bottom:1px solid var(--bd2);padding:6px 16px;font-size:14px;font-weight:700;color:var(--tx1);min-width:54px;text-align:center">${_ano}</div>
            <button onclick="window._nomAno(+1)"
              style="background:var(--bg-card);border:1px solid var(--bd2);border-radius:0 8px 8px 0;padding:6px 12px;font-size:16px;color:var(--tx1);cursor:pointer;line-height:1">›</button>
          </div>
        </div>
        <div class="mob-search-wrap">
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

      // Indexa por orgao normalizado
      const idx = {};
      noms.forEach(r => {
        if (r.suborgao === '_confirmado_' || r.nome === '_confirmado_') return;
        const kn = _norm(r.orgao || '');
        if (!idx[kn]) idx[kn] = { lider: null, membros: 0, total: 0 };
        idx[kn].total++;
        const nivel = _norm(r.nivel || '');
        if (!idx[kn].lider && ['supervisor','coordenador','presidente'].includes(nivel)) {
          idx[kn].lider = r.nome;
        }
        if (nivel === 'membro' || _norm(r.tipo_nomeacao || '') === 'membro') idx[kn].membros++;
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

    const CFG = {
      ministerio:  { label: 'Ministérios',  ic: '🏛', cor: 'var(--violet)', bg: 'var(--violetbg)' },
      sociedade:   { label: 'Sociedades',   ic: '🤝', cor: 'var(--teal)',   bg: 'var(--tealbg)'   },
      congregacao: { label: 'Congregações', ic: '⛪', cor: 'var(--gr)',     bg: 'rgba(48,209,88,.12)' },
    };

    const grupos = { ministerio: [], sociedade: [], congregacao: [] };
    filtrados.forEach((o, i) => {
      const kn   = _norm(o._orgao);
      const data = idx[kn] || { lider: null, membros: 0, total: 0 };
      const key  = String(i);
      _orgaoLookup[key] = o;
      grupos[o._tipo]?.push({ ...o, _data: data, _key: key });
    });

    let html = '';
    for (const [tipo, lista] of Object.entries(grupos)) {
      if (!lista.length) continue;
      const cfg = CFG[tipo];
      html += `
        <div class="mob-section">
          <div class="mob-section-title">${cfg.label}</div>
          <div class="mob-card-list">
            ${lista.map(o => _rowOrgao(o, cfg)).join('')}
          </div>
        </div>`;
    }

    el.innerHTML = html || `<div class="mob-empty"><div class="mob-empty-icon">📋</div><div class="mob-empty-text">Sem nomeações para ${_ano}.</div></div>`;
  }

  function _rowOrgao(o, cfg) {
    const { lider, membros, total } = o._data;
    const sub = [
      lider   ? _titulo(lider).split(' ').slice(0, 2).join(' ') : null,
      membros ? `${membros} membro${membros !== 1 ? 's' : ''}` : null,
    ].filter(Boolean).join(' · ');

    const badge = total === 0
      ? `<span style="font-size:10px;padding:2px 7px;border-radius:12px;background:var(--rosebg);color:var(--rose);font-weight:600">Sem nomeações</span>`
      : `<span style="font-size:10px;padding:2px 7px;border-radius:12px;background:var(--skybg);color:var(--blue);font-weight:600">${total} registros</span>`;

    return `
      <div class="mob-list-item" onclick="window._nomAbrirOrgao('${_esc(o._key)}')">
        <div class="mob-list-ico" style="background:${cfg.bg};color:${cfg.cor}">${cfg.ic}</div>
        <div class="mob-list-body">
          <div class="mob-list-title">${_titulo(o.nome)}</div>
          ${sub ? `<div class="mob-list-sub">${_esc(sub)}</div>` : ''}
          <div style="margin-top:4px">${badge}</div>
        </div>
        <div class="mob-list-chev">›</div>
      </div>`;
  }

  window._nomAno = function (delta) {
    _ano += delta;
    const el = document.getElementById('nom-ano-label');
    if (el) el.textContent = _ano;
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

    el.innerHTML = `<div class="mob-loading-state">Carregando…</div>`;

    try {
      const h = apiHeaders();
      const r = await fetch(
        `${apiBaseUrl()}/rest/v1/nomeados?ano=eq.${_ano}&orgao=eq.${encodeURIComponent(orgao)}&deleted_at=is.null&status=eq.ativo&select=id,nivel,tipo_nomeacao,nome,cargo,suborgao,pessoa_id&limit=200`,
        { headers: h }
      );
      const rows = r.ok ? await r.json() : [];
      const valid = rows.filter(r => r.suborgao !== '_confirmado_' && r.nome !== '_confirmado_');
      _renderOrgao(el, valid, tipo, orgao);
    } catch (e) {
      el.innerHTML = `<div class="mob-empty"><div class="mob-empty-icon">⚠️</div><div class="mob-empty-text">Erro ao carregar.</div></div>`;
    }
  }

  function _renderOrgao(el, rows, tipo, orgao) {
    if (!rows.length) {
      el.innerHTML = `<div class="mob-empty"><div class="mob-empty-icon">📋</div><div class="mob-empty-text">Sem nomeações para ${_ano}.</div></div>`;
      return;
    }

    const gov = _isGoverno(tipo, orgao);
    const lideranca = [], liderArea = [], membros = [];

    rows.forEach(r => {
      const nivel = _norm(r.nivel || '');
      const tn    = _norm(r.tipo_nomeacao || '');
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

      if (tappable) {
        _contatoLookup[r.pessoa_id] = { nome: r.nome, cargo };
      }

      return `
        <div class="mob-list-item" ${tappable ? `onclick="window._nomContato('${_esc(r.pessoa_id)}')"` : 'style="cursor:default"'}>
          <div style="width:36px;height:36px;border-radius:50%;background:var(--violetbg);color:var(--violet);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;flex-shrink:0">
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
          <div class="mob-section-title">${title}</div>
          <div class="mob-card-list">${items.map(_personRow).join('')}</div>
        </div>`;
    }

    el.innerHTML = `
      <div style="padding-bottom:24px">
        <div style="padding:12px 16px 4px;font-size:12px;color:var(--tx3)">${rows.length} registro${rows.length !== 1 ? 's' : ''} · ${_ano}</div>
        ${_secao('Liderança', lideranca)}
        ${_secao('Líderes de Área', liderArea)}
        ${_secao('Membros', membros)}
      </div>`;
  }

  /* ══════════════════════════════════════════════════
     BOTTOM SHEET DE CONTATO
  ══════════════════════════════════════════════════ */
  window._nomContato = async function (pessoaId) {
    const meta = _contatoLookup[pessoaId] || {};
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
            <div style="width:44px;height:44px;border-radius:50%;background:var(--violetbg);color:var(--violet);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;flex-shrink:0">
              ${_initials(nome)}
            </div>
            <div>
              <div style="font-size:15px;font-weight:700;color:var(--tx1)">${_esc(_titulo(nome))}</div>
              <div style="font-size:12px;color:var(--tx3)">${_esc(cargo)}</div>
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
        body.innerHTML = `<div style="font-size:13px;color:var(--tx3);text-align:center;padding:12px 0">Dados de contato não encontrados.</div>`;
        return;
      }

      const fone  = p.celular || p.telefone;
      const email = p.email;

      if (!fone && !email) {
        body.innerHTML = `<div style="font-size:13px;color:var(--tx3);text-align:center;padding:12px 0">Sem dados de contato cadastrados.</div>`;
        return;
      }

      let html = '';
      if (fone) {
        const num   = fone.replace(/\D/g, '');
        const waNum = num.startsWith('55') && num.length >= 12 ? num : '55' + num;
        const telHref = '+' + (num.startsWith('55') ? num : '55' + num);
        html += `
          <a href="tel:${_esc(telHref)}"
             style="display:flex;align-items:center;gap:10px;padding:13px 14px;background:var(--bg-card);border:1px solid var(--bd2);border-radius:10px;text-decoration:none;color:var(--blue);font-size:14px;font-weight:600;margin-bottom:8px">
            <span style="font-size:18px">📞</span>
            <div>
              <div>Ligar</div>
              <div style="font-size:12px;font-weight:400;color:var(--tx3)">${_esc(fone)}</div>
            </div>
          </a>
          <a href="https://wa.me/${_esc(waNum)}" target="_blank" rel="noopener"
             style="display:flex;align-items:center;gap:10px;padding:13px 14px;background:rgba(37,211,102,.1);border:1px solid rgba(37,211,102,.3);border-radius:10px;text-decoration:none;color:#0a7c3a;font-size:14px;font-weight:600;margin-bottom:8px">
            <span style="font-size:18px">💬</span>
            <div>
              <div>WhatsApp</div>
              <div style="font-size:12px;font-weight:400;color:var(--tx3)">${_esc(fone)}</div>
            </div>
          </a>`;
      }
      if (email) {
        html += `
          <a href="mailto:${_esc(email)}"
             style="display:flex;align-items:center;gap:10px;padding:13px 14px;background:var(--bg-card);border:1px solid var(--bd2);border-radius:10px;text-decoration:none;color:var(--tx1);font-size:14px;font-weight:600;margin-bottom:8px">
            <span style="font-size:18px">✉️</span>
            <div>
              <div>E-mail</div>
              <div style="font-size:12px;font-weight:400;color:var(--tx3)">${_esc(email)}</div>
            </div>
          </a>`;
      }

      body.innerHTML = html;
    } catch (e) {
      const body = document.getElementById('nom-contato-body');
      if (body) body.innerHTML = `<div style="font-size:13px;color:var(--rose);padding:12px 0">Erro ao carregar contato.</div>`;
    }
  };

})();

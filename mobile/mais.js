/* ════════════════════════════════════════════════════
   SIPEN Mobile — Mais / Menu Completo
   mobile/mais.js · v1.1.3
════════════════════════════════════════════════════ */

(function () {
  'use strict';

  mobRegisterPage('mais', renderMais);

  const SECOES = [
    {
      titulo: 'Gestão',
      itens: [
        { ico:'💰', cor:'var(--gr)',    bg:'rgba(48,209,88,.12)',   label:'Financeiro',    page:'financeiro-mob' },
        { ico:'📝', cor:'var(--blue)',  bg:'var(--bluebg)',          label:'Contratos',     page:'contratos-mob'  },
        { ico:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>', cor:'var(--blue)',  bg:'var(--bluebg)',          label:'Reuniões',      page:'reunioes-hub'   },
        { ico:'📊', cor:'var(--teal)', bg:'var(--tealbg)',          label:'Projetos',      page:'projetos-mob'   },
      ],
    },
    {
      titulo: 'Conselho',
      itens: [
        { ico:'📋', cor:'var(--violet)', bg:'var(--violetbg)', label:'Pautas',      page:'pautas-mob'    },
        { ico:'🗳', cor:'var(--blue)',   bg:'var(--bluebg)',   label:'Eleições',    page:'eleicoes-mob'  },
        { ico:'📜', cor:'var(--gold)',   bg:'var(--goldbg)',   label:'Resoluções',  page:'resolucoes-mob'},
        { ico:'🏷', cor:'var(--teal)',   bg:'var(--tealbg)',   label:'Nomeações',   page:'nomeacoes-mob' },
      ],
    },
    {
      titulo: 'Pastoral',
      itens: [
        { ico:'⛪', cor:'var(--violet)', bg:'var(--violetbg)',  label:'Congregações',    page:'congregacoes-mob' },
        { ico:'🙏', cor:'var(--violet)', bg:'var(--violetbg)',  label:'Frequência Cultos',page:'cultos-mob'      },
        { ico:'🤝', cor:'var(--amber)',  bg:'var(--amberbg)',   label:'Pequenos Grupos', page:'pgs-mob'          },
        { ico:'❤️', cor:'var(--rose)',   bg:'var(--rosebg)',    label:'Rede de Cuidado', page:'rede-mob'         },
        { ico:'📅', cor:'var(--blue)',   bg:'var(--bluebg)',    label:'Escala Pastoral',  page:'escala-mob'      },
        { ico:'🎓', cor:'var(--gold)',   bg:'var(--goldbg)',    label:'Ensino',           page:'ensino-mob'      },
      ],
    },
    {
      titulo: 'Departamentos',
      itens: [
        { ico:'📢', cor:'var(--violet)', bg:'var(--violetbg)',  label:'Comunicação',   page:'comunicacao-mob'  },
        { ico:'🤲', cor:'var(--teal)',   bg:'var(--tealbg)',    label:'Ação Social',   page:'social-mob'        },
        { ico:'🏛', cor:'var(--violet)', bg:'var(--violetbg)',  label:'Departamentos', page:'ministerios-mob'   },
        { ico:'🛠', cor:'var(--orange)', bg:'var(--orangebg)',  label:'Infraestrutura',page:'infra-mob'         },
      ],
    },
    {
      titulo: 'Sistema',
      itens: [
        { ico:'⚙️', cor:'var(--tx2)', bg:'var(--bg-hover)', label:'Configurações', page:'config-mob'   },
        { ico:'💻', cor:'var(--blue)', bg:'var(--bluebg)', label:'Versão Desktop', href: '/' },
      ],
    },
  ];

  function _isImplementado(item) {
    return !!(item.href || _ROTAS[item.page]);
  }

  function renderMais(el) {
    el.innerHTML = `
      <div style="padding-bottom:24px">
        ${SECOES.map(s => `
          <div class="mob-section">
            <div class="mob-section-title">${s.titulo}</div>
            <div class="mob-card-list">
              ${s.itens.map(item => {
                const impl = _isImplementado(item);
                return `
                <div class="mob-list-item"
                     style="${impl ? '' : 'opacity:.5;pointer-events:none'}"
                     onclick="${item.href ? `window.location.href='${item.href}'` : `_maisGo('${item.page}')`}">
                  <div class="mob-list-ico" style="background:${item.bg};color:${item.cor}">
                    ${item.ico}
                  </div>
                  <div class="mob-list-body">
                    <div class="mob-list-title">${item.label}</div>
                    ${impl ? '' : `<div class="mob-list-sub" style="font-size:10px;color:var(--tx3)">Em breve</div>`}
                  </div>
                  <div class="mob-list-chev">${item.href ? '↗' : impl ? '›' : ''}</div>
                </div>`;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  const _ROTAS = {
    'financeiro-mob':      'financeiro',
    'fin-lancamentos-mob': 'fin-lancamentos',
    'fin-fluxo-mob':       'fin-fluxo',
    'ministerios-mob':     'departamentos',
    'congregacoes-mob':    'congregacoes-mob',
    'cultos-mob':          'cultos-mob',
    'atas-mob':            'atas',
    'reunioes-hub':        'reunioes-hub',
    'rede-mob':            'rede-mob',
    'escala-mob':          'escala-mob',
    'nomeacoes-mob':       'nomeacoes-mob',
  };

  window._maisGo = function (page) {
    const rota = _ROTAS[page];
    if (rota) {
      mobGo(rota, { title: _rotaTitulo(page) });
    } else {
      mobToast('Em desenvolvimento', 'info');
    }
  };

  function _rotaTitulo(page) {
    const item = SECOES.flatMap(s => s.itens).find(i => i.page === page);
    return item?.label || page;
  }

})();

const MC={tutorial:"var(--teal)",geral:"var(--gmd)",admin:"var(--gold)",fin:"var(--gr)",jur:"var(--blue)",conselho:"var(--sky)",gov:"var(--sky)",proj:"var(--sky)",pastoral:"var(--teal)",min:"var(--violet)",dep:"var(--violet)",proculto:"var(--teal)",agenda:"var(--teal)",pgs:"var(--gbr)",infra:"var(--amber)",dem:"var(--rose)",rel:"var(--gmd)",memb:"var(--gbr)",cong:"var(--gr)",diac:"var(--copper)",area:"var(--gr)",config:"var(--violet)",com:"var(--violet)",eve:"var(--sky)",acesso:"var(--sky)",chat:"var(--violet)",recursos:"var(--amber)",compras:"var(--blue)",forn:"var(--amber)"};
const CRUMB={
  "tutorial":["","Tutorial","/ guia de uso do SIPEN"],
  "dep-adm-dash":["Administrativos","Dashboard","/ visão geral dos departamentos administrativos"],
  "recursos-dash": ["Recursos","Dashboard","/ estoque, requisições e movimentações"],
  "recursos-lista":["Recursos","Itens e Estoque","/ todos os itens cadastrados"],
  "recursos-req":  ["Recursos","Requisições","/ solicitações de saída de estoque"],
  "recursos-mov":  ["Recursos","Movimentações","/ histórico de entradas e saídas"],
  "recursos-cat":  ["Recursos","Categorias","/ categorias de itens"],
  "recursos-hist": ["Recursos","Histórico do Produto","/ entradas e saídas"],
  "compras-dash":    ["Compras","Dashboard","/ pedidos, cotações e aprovações"],
  "compras-lista":   ["Compras","Todos os Pedidos","/ lista completa"],
  "compras-detalhe": ["Compras","Detalhe do Pedido","/ itens e histórico de status"],
  "proculto-dash":["Pró-Culto","Central Operacional dos Cultos","/ liturgia, avisos e preparação"],
  geral:["","Painel","/ IPPenha · visão executiva consolidada"],
  "cultos-dash":["Cultos","Dashboard","/ visão geral dos cultos"],
  "hub-igreja": ["","Vida da Igreja","/ cultos, pastoral e pequenos grupos"],
  "hub-gov":    ["","Governança","/ conselho, liderança e secretaria"],
  "hub-dep":    ["","Departamentos","/ ministérios, sociedades e projetos"],
  "hub-op":     ["","Operação","/ demandas, agenda e comunicação"],
  "hub-adm":    ["","Administração","/ financeiro, infraestrutura e acesso"],
  "hub-portal":    ["","Portal do Membro","/ acesso rápido ao painel pessoal"],
  "escalas-dash":  ["","Escalas","/ pregação, música e diaconal"],
  "lideranca-dash":["","Liderança","/ nomeados, ordenados e seminaristas"],
  "admin-dash":["Administrativo","Dashboard","/ visão do módulo"],
  "admin-sec":["Administrativo","Secretaria e Cadastro",""],
  "fin-dash":["Financeiro","Dashboard","/ visão consolidada"],
  "fin-lancamentos":["Financeiro","Lançamentos","/ receitas e despesas"],
  "fin-fluxo":["Financeiro","Fluxo de Caixa","/ entradas e saídas por período"],
  "fin-pagar":["Financeiro","Contas a Pagar","/ obrigações financeiras"],
  "fin-receber":["Financeiro","Contas a Receber","/ receitas pendentes"],
  "fin-categorias":["Financeiro","Categorias Financeiras","/ classificação de lançamentos"],
  "fin-relatorios":["Financeiro","Relatórios Financeiros","/ consolidados por período"],
  "fin-auditoria":["Financeiro","Auditoria Financeira","/ histórico de ações"],
  "cnab-remessas":["Financeiro","CNAB 240","/ remessas e retornos bancários"],
  "cnab-detalhe":["Financeiro","CNAB 240","/ detalhe da remessa"],
  "fin-demandas":["Financeiro","Demandas Financeiras","/ solicitações do módulo"],
  "fin-dizimos-ofertas":["Financeiro","Dízimos e Ofertas","/ registro e campanhas de arrecadação"],
  "fin-dizimos":["Dízimos e Ofertas","Dízimos","/ registro e histórico de dizimistas"],
  "fin-ofertas":["Dízimos e Ofertas","Ofertas","/ ofertas regulares e campanhas especiais"],
  "fin-ofertas-especiais":["Ofertas","Ofertas Especiais","/ campanhas com meta, período e link público"],
  "fin-oe-campanhas":["Ofertas Especiais","Campanhas","/ todas as campanhas"],
  "fin-oe-contribuicoes":["Ofertas Especiais","Contribuições","/ registros e conciliação"],
  "fin-oe-conciliacao":["Ofertas Especiais","Conciliação","/ confirmar e vincular ao financeiro"],
  "fin-oe-relatorios":["Ofertas Especiais","Relatórios","/ por campanha e período"],
  "admin-con":["Administrativo","Contratos",""],
  "admin-rh":["Administrativo","RH",""],
  "jur-dash":["Jurídico","Dashboard","/ contratos, pareceres e riscos"],
  "jur-demandas":["Jurídico","Processos e Demandas Jurídicas",""],
  "jur-contratos":["Jurídico","Contratos e Instrumentos",""],
  "jur-pareceres":["Jurídico","Pareceres",""],
  "jur-documentos":["Jurídico","Documentos Jurídicos",""],
  "jur-riscos":["Jurídico","Riscos e Pendências",""],
  "jur-historico":["Jurídico","Histórico e Auditoria Jurídica",""],
  "admin-aud":["Administrativo","Auditoria",""],
  "admin-doc":["Administrativo","Documentos",""],
  "admin-est":["Administrativo","Controle de Estoque","/ operacional e auditável"],
  "admin-parking-controls":["Administrativo","Controles do Estacionamento","/ controle de acesso"],
  "admin-facial":           ["Administrativo","Acesso Facial","/ controle administrativo de acesso"],
  "pext-lista":             ["Administrativo","Participantes Externos","/ pessoas sem membresia"],
  "admin-pessoas":          ["Administrativo","Cadastro de Pessoas","/ registro geral"],
  "admin-espacos":          ["Administrativo","Espaços","/ cadastro centralizado de ambientes"],
  "conselho-dash":["Conselho e Governança","Dashboard",""],
  "conselho-nomeados":["Liderança","Nomeados","/ funções temporárias"],
  "conselho-ordenados":["Liderança","Ordenados","/ ofícios permanentes"],
  "conselho-hist":["Conselho e Governança","Histórico de Atas e Deliberações",""],
  "conselho-seminaristas":["Liderança","Seminaristas","/ formação teológica e estágio"],
  "conselho-relatorio":["Liderança","Por Ministério","/ ordenados e nomeados agrupados por órgão"],
  "conselho-resolucoes":["Conselho e Governança","Resoluções do Conselho","/ deliberações normativas"],
  "proj-lista":["Projetos","Projetos & Acompanhamento","/ portfólio institucional"],
  "proj-detalhe":["Projetos","Detalhe do Projeto","/ etapas e progresso"],
  "proj-form":["Projetos","Cadastro de Projeto","/ criação e edição"],
  "diac-dash":["Junta Diaconal","Dashboard Diaconal","/ visão geral do serviço"],
  "diac-diaconos":["Junta Diaconal","Diáconos","/ cadastro e atuação"],
  "diac-escalas":["Junta Diaconal","Escalas de Serviço","/ cultos e atividades"],
  "diac-familias":["Junta Diaconal","Famílias Assistidas","/ acompanhamento diaconal"],
  "diac-social":["Junta Diaconal","Ação Social e Beneficência","/ doações e auxílios"],
  "diac-visitacao":["Junta Diaconal","Visitação Diaconal","/ visitas domiciliares"],
  "diac-patrimonio":["Junta Diaconal","Patrimônio e Apoio Operacional",""],
  "diac-solicitacoes":["Junta Diaconal","Solicitações Diaconais","/ triagem e atendimento"],
  "diac-relatorios":["Junta Diaconal","Relatórios Diaconais","/ indicadores e exportações"],
  "diac-historico":["Junta Diaconal","Histórico e Atas","/ reuniões e deliberações"],
  "pgs-dash":["Pequenos Grupos","Dashboard","/ discipulado e acompanhamento"],
  "pgs-lista":["Pequenos Grupos","Lista de PGs",""],
  "pgs-encontros":["Pequenos Grupos","Encontros",""],
  "pgs-participantes":["Pequenos Grupos","Participantes",""],
  "pgs-visitantes":["Pequenos Grupos","Visitantes",""],
  "pgs-estudos":["Pequenos Grupos","Estudos",""],
  "pgs-relatorios":["Pequenos Grupos","Relatórios",""],
  "pgs-oracao":["Pequenos Grupos","Pedidos de Oração",""],
  "pgs-historico":["Pequenos Grupos","Histórico",""],
  "pastoral-dash":["Pastoral","Dashboard","/ escala e disponibilidade"],
  "pastoral-preg":["Pastoral","Escala de Pregação","/ programação mensal"],
  "pastoral-disp":["Pastoral","Disponibilidade Pregação","/ gestão de disponibilidades"],
  "pastoral-pastores":["Pastoral","Cadastro de Pastores","/ corpo pastoral ativo"],
  "pastoral-historico":["Pastoral","Histórico de Pregações","/ registro histórico"],
  "pastoral-relatorios":["Pastoral","Relatórios Pastorais","/ distribuição e análise"],
  "pastoral-ate":["Pastoral","Atendimentos",""],
  "pastoral-ora":["Pastoral","Pedidos de Oração",""],
  "pastoral-aco":["Pastoral","Acompanhamentos",""],
  "pastoral-reg":["Pastoral","Registros Pastorais",""],
  "pastoral-pri":["Pastoral","Casos Prioritários",""],
  "pastoral-mob":["Pastoral","Acesso Pastoral","/ aconselhamento, prioritários e frequência"],
  "pastoral-mob-aco":["Pastoral","Aconselhamento","/ pedidos pendentes"],
  "min-dash":["Departamentos","Dashboard","/ visão geral dos departamentos"],
  "min-min":["Departamentos","Ministérios","/ grupos ministeriais"],
  "min-soc":["Departamentos","Sociedades Internas","/ UPH, SAF, UMP, UPA, UCP"],
  "min-adm":["Departamentos","Administração","/ departamentos administrativos"],
  "min-esc":["Departamentos","Escalas",""],
  "min-prog":["Departamentos","Programações",""],
  "min-vol":["Departamentos","Voluntários",""],
  "min-lit":["Departamentos","Liturgia dos Cultos",""],
  "agenda-dash":["Agenda","Dashboard","/ solicitações, aceite e estatísticas"],
  "agenda-calendario":["Agenda","Calendário Geral",""],
  "agenda-solicitacoes":["Agenda","Solicitações de Agendamento",""],
  "agenda-aprovacoes":["Agenda","Aprovações Pendentes",""],
  "agenda-confirmados":["Agenda","Eventos Confirmados",""],
  "agenda-recusados":["Agenda","Eventos Recusados",""],
  "agenda-reagendamentos":["Agenda","Reagendamentos e Ajustes",""],
  "agenda-ambientes":["Agenda","Ambientes e Recursos",""],
  "agenda-conflitos":["Agenda","Conflitos de Agenda",""],
  "agenda-historico":["Agenda","Histórico de Agendamentos",""],
  "agenda-config":["Agenda","Configurações da Agenda",""],
  "infra-dash":["Infraestrutura e Conservação","Dashboard",""],
  "infra-man":["Infraestrutura e Conservação","Manutenção",""],
  "infra-lim":["Infraestrutura e Conservação","Limpeza",""],
  "dem-dash":["Demandas","Dashboard","/ visão geral e métricas"],
  "dem-todas":["Demandas","Todas as Solicitações","/ lista completa"],
  "admin-demandas":         ["Administrativo","Demandas Administrativas","/ painel"],
  "pautas-reunioes":        ["Conselho e Governança","Reuniões do Conselho","/ reuniões"],
  "pautas-pautas":          ["Conselho e Governança","Reuniões do Conselho","/ pautas"],
  "pautas-lista":           ["Conselho e Governança","Reuniões do Conselho","/ itens da reunião"],
  "pautas-imprimir":        ["Conselho e Governança","Reuniões do Conselho","/ pauta oficial"],
  "atas-dash":              ["Conselho e Governança","Reuniões do Conselho","/ atas — dashboard"],
  "atas-todas":             ["Conselho e Governança","Reuniões do Conselho","/ todas as atas"],
  "atas-nova":              ["Conselho e Governança","Reuniões do Conselho","/ nova ata"],
  "atas-delib":             ["Conselho e Governança","Reuniões do Conselho","/ deliberações"],
  "conselho-demandas":      ["Conselho e Governança","Demandas do Conselho","/ todas"],
  "conselho-demandas-cons": ["Conselho e Governança","Demandas do Conselho","/ filtradas"],
  "eleicoes-dash":          ["Conselho e Governança","Eleições","/ dashboard"],
  "conselho-eleicoes":      ["Conselho e Governança","Eleições — Indicações","/ processo eleitoral"],
  "infra-demandas":         ["Infraestrutura e Conservação","Demandas de Infraestrutura","/ todas"],
  "infra-demandas-infra":   ["Infraestrutura e Conservação","Demandas de Infraestrutura","/ filtradas"],
  "jur-demandas-tab":       ["Jurídico","Demandas Jurídicas","/ todas"],
  "jur-demandas-jur":       ["Jurídico","Demandas Jurídicas","/ filtradas"],
  "pastoral-demandas":      ["Pastoral","Demandas Pastorais","/ todas"],
  "pastoral-demandas-pas":  ["Pastoral","Demandas Pastorais","/ filtradas"],
  "pastoral-proculto":      ["Pastoral","Pró-Culto","/ central operacional dos cultos"],
  "pastoral-rede":          ["Pastoral","Rede de Cuidado","/ acompanhamento e cuidado"],
  "pastoral-whatsapp":      ["Pastoral","WhatsApp — Pastoral","/ mensagens automáticas"],
  "dem-analise":["Demandas","Em Análise","/ triagem e classificação"],
  "dem-and":["Demandas","Em Andamento","/ execução"],
  "dem-conc":["Demandas","Concluídas","/ finalizadas"],
  "dem-pri":["Demandas","Alta Prioridade","/ urgentes e críticas"],
  "dem-hist":["Demandas","Histórico","/ todos os registros"],
  "dem-detalhe":["Demandas","Detalhe da Solicitação",""],
  "rel-dash":["Relatórios","Dashboard Gerencial",""],
  "memb-dash":["Secretaria","Dashboard",""],
  "memb-cad":["Secretaria","Cadastro de Membros",""],
  "memb-bat":["Secretaria","Batismos",""],
  "memb-vis":["Secretaria","Visitantes",""],
  "area-dash": ["Área do Membro","Painel Pessoal","/ bem-vindo"],
  "area-agenda":["Área do Membro","Agenda","/ próximos compromissos"],
  "area-min":  ["Área do Membro","Meus Ministérios","/ serviço e escala"],
  "area-pgs":  ["Área do Membro","Meu PG","/ pequeno grupo"],
  "area-dem":  ["Área do Membro","Minhas Solicitações","/ pedidos e demandas"],
  "config-whatsapp": ["Configurações","WhatsApp — BotConversa","/ status, histórico e templates"],
  "wa-listas":       ["Sistema","Listas de Comunicação","/ WhatsApp"],
  "com-dash":          ["Comunicação","Dashboard","/ solicitações e KPIs"],
  "com-mensagens":     ["Comunicação","Mensagens","/ campanhas e envios segmentados"],
  "com-modelos":       ["Comunicação","Modelos","/ templates reutilizáveis"],
  "com-historico":     ["Comunicação","Histórico","/ todos os envios"],
  "com-agendamentos":  ["Comunicação","Agendamentos","/ mensagens programadas"],
  "com-solicitacoes":  ["Comunicação","Solicitações de Arte","/ artes, campanhas e transmissões"],
  "com-detalhe":       ["Comunicação","Detalhe da Solicitação","/ visualização e edição"],
  "eve-dash":          ["Eventos","Dashboard","/ visão geral dos eventos"],
  "eve-todos":         ["Eventos","Todos os Eventos","/ lista completa"],
  "eve-detalhe":       ["Eventos","Detalhe do Evento","/ inscrições e pagamentos"],
  "eve-inscricoes":    ["Eventos","Inscrições","/ todas as inscrições"],
  "eve-pagamentos":    ["Eventos","Pagamentos","/ controle financeiro dos eventos"],
  "eve-credenciamento":["Eventos","Credenciamento","/ check-in dos participantes"],
  "eve-presenca":      ["Eventos","Lista de Presença","/ controle e impressão"],
  "eve-relatorios":    ["Eventos","Relatórios","/ indicadores por evento"],
  "eve-config":        ["Eventos","Configurações","/ integrações e preferências"],
  "eve-sorteio":       ["Programações","Família de Oração","/ sorteio semanal de oração"],
  "acesso-relatorio":  ["Controle de Acesso","Relatório de Acessos","/ análise estatística — mai/2026"],
  "chat-inbox":        ["Comunicação","Chat Interno","/ mensagens entre usuários"],
  "acao-social-dash":       ["Ação Social","Dashboard","/ visão geral"],
  "acao-social-assistidos": ["Ação Social","Assistidos","/ famílias e pessoas em acompanhamento"],
  "acao-social-beneficios": ["Ação Social","Benefícios","/ concessões e doações"],
  "acao-social-parcerias":  ["Ação Social","Parcerias","/ entidades e ONGs parceiras"],
  "acao-social-relatorios": ["Ação Social","Relatórios","/ indicadores e histórico"],
  "acao-social-config":     ["Ação Social","Configurações","/ parâmetros do módulo"],
  "ensino-dash":        ["Ensino","Dashboard","/ visão geral"],
  "ensino-ebd":         ["Ensino","EBD","/ Escola Bíblica Dominical"],
  "ensino-cursos":      ["Ensino","Cursos","/ bíblicos, teológicos e de formação"],
  "ensino-professores": ["Ensino","Professores","/ corpo docente"],
  "ensino-materiais":   ["Ensino","Materiais","/ apostilas e recursos didáticos"],
  "ensino-relatorios":  ["Ensino","Relatórios","/ frequência e indicadores"],
  "ensino-config":      ["Ensino","Configurações","/ parâmetros do módulo"],
  "evangelismo-dash":      ["Evangelização e Missões","Dashboard","/ visão geral"],
  "evangelismo-projetos":  ["Evangelização e Missões","Projetos","/ campanhas e projetos evangelísticos"],
  "evangelismo-obreiros":  ["Evangelização e Missões","Obreiros","/ missionários e evangelistas"],
  "evangelismo-campos":    ["Evangelização e Missões","Campos","/ campos missionários"],
  "evangelismo-relatorios":["Evangelização e Missões","Relatórios","/ decisões e indicadores"],
  "evangelismo-config":    ["Evangelização e Missões","Configurações","/ parâmetros do módulo"],
  "rel-ministerios":       ["Relatórios","Relatórios Anuais de Ministérios","/ formulários e aprovações"],
};
const SL={dash:"Dashboard",diaconos:"Diáconos",escalas:"Escalas de Serviço",familias:"Famílias Assistidas",social:"Ação Social e Beneficência",visitacao:"Visitação Diaconal",patrimonio:"Patrimônio e Apoio Operacional",solicitacoes:"Solicitações Diaconais",relatorios:"Relatórios Diaconais",historico:"Histórico e Atas",sec:"Secretaria e Cadastro",rh:"RH / Gestão de Pessoas",doc:"Documentos",aud:"Auditoria",fin:"Financeiro",con:"Contratos",est:"Controle de Estoque",demandas:"Processos e Demandas Jurídicas",contratos:"Contratos e Instrumentos",pareceres:"Pareceres",documentos:"Documentos Jurídicos",riscos:"Riscos e Pendências",historico:"Histórico",rel:"Relatórios Estratégicos",ind:"Indicadores",cong:"Congregações",nomeados:"Nomeados",ordenados:"Ordenados",ate:"Atendimentos",ora:"Pedidos de Oração",aco:"Acompanhamentos",reg:"Registros Pastorais",pri:"Casos Prioritários",min:"Ministérios",soc:"Sociedades Internas",adm:"Administração",com:"Comissões",lid:"Liderança Ministerial",esc:"Escalas",prog:"Programações",lit:"Liturgia dos Cultos",vol:"Voluntários",calendario:"Calendário Geral",solicitacoes:"Solicitações de Agendamento",aprovacoes:"Aprovações Pendentes",confirmados:"Eventos Confirmados",recusados:"Eventos Recusados",reagendamentos:"Reagendamentos e Ajustes",ambientes:"Ambientes e Recursos",conflitos:"Conflitos de Agenda",config:"Configurações da Agenda",lista:"Lista de PGs",encontros:"Encontros",participantes:"Participantes",visitantes:"Visitantes",estudos:"Estudos",relatorios:"Relatórios",oracao:"Pedidos de Oração",man:"Manutenção",lim:"Limpeza e Conservação",sol:"Solicitações Operacionais",pat:"Patrimônio",pre:"Prestadores",todas:"Todas as Solicitações",pend:"Pendentes",and:"Em Andamento",conc:"Concluídas",hist:"Histórico",mod:"Por Módulo",exp:"Exportações",uni:"Por Congregação",res:"Por Responsável",cad:"Cadastro de Membros",bat:"Batismos",prof:"Profissões de Fé",trans:"Transferências",vis:"Visitantes"};
const MN={hub:"Hub",admin:"Administrativo",fin:"Financeiro",jur:"Jurídico",conselho:"Conselho",gov:"Governança",proj:"Projetos",pastoral:"Pastoral",min:"Departamentos",agenda:"Agenda",pgs:"Pequenos Grupos",infra:"Infraestrutura e Conservação",dem:"Demandas",rel:"Relatórios",memb:"Secretaria",cong:"Congregações",forn:"Fornecedores",diac:"Junta Diaconal",area:"Área do Membro",com:"Comunicação",eve:"Eventos",acesso:"Controle de Acesso",recursos:"Recursos",compras:"Compras"};

const _viewCache = {};
const _VIEW_MAP = {
  "geral":       "modules/dashboard/view.html",
  "admin":       "modules/admin/view.html?v=6.45.14",
  "pext":        "modules/admin/view.html?v=6.45.14",
  "fin":         "modules/financeiro/view.html?v=6.68.1",
  "cnab":        "modules/financeiro/view.html?v=6.68.1",
  "jur":         "modules/juridico/view.html?v=6.45.13",
  "conselho":    "modules/conselho/view.html?v=6.86.0",
  "atas":        "modules/conselho/view.html?v=6.86.0",
  "pautas":      "modules/conselho/view.html?v=6.85.9",
  "gov":         "modules/conselho/view.html?v=6.85.9",
  "pastoral":    "modules/pastoral/view.html?v=6.46.2",
  "min":         "modules/departamentos/view.html?v=6.49.99",
  "agenda":      "modules/agenda/view.html?v=6.66.8",
  "pgs":         "modules/pgs/view.html?v=6.50.7",
  "infra":       "modules/infraestrutura/view.html?v=6.45.13",
  "dem":         "modules/demandas/view.html?v=6.76.1",
  "rel":         "modules/relatorios/view.html?v=6.45.13",
  "memb":        "modules/membresia/view.html?v=6.49.90",
  "proj":        "modules/projetos/view.html",
  "diac":        "modules/diaconal/view.html?v=6.45.13",
  "cong":        "modules/congregacoes/view.html",
  "forn":        "modules/fornecedores/view.html",
  "com":         "modules/comunicacao/view.html?v=6.45.17",
  "eve":         "modules/eventos/view.html?v=6.45.14",
  "area":        "modules/area-membro/view.html?v=6.45.14",
  "config":      "modules/config/view.html",
  "wa":          "modules/whatsapp/view.html",
  "tutorial":    "modules/tutorial/view.html",
  "dep":         "modules/dep-adm/view.html",
  "recursos":    "modules/recursos/view.html",
  "compras":     "modules/compras/view.html",
  "proculto":    "modules/pastoral/view.html?v=6.46.2",
  "generic":     "modules/shared/view.html",
  "acesso":      "modules/acesso/view.html?v=6.45.13",
  "cultos":      "modules/cultos/view.html",
  "freq":        "modules/frequencia/view.html",
  "hub":         "modules/shared/hub.html",
  "escalas":     "modules/shared/hub.html",
  "lideranca":   "modules/shared/hub.html",
  "chat":        "modules/chat/view.html?v=6.49.16",
  "acao-social": "modules/acao-social/view.html?v=6.52.0",
  "ensino":      "modules/ensino/view.html?v=6.52.0",
  "evangelismo": "modules/evangelismo/view.html?v=6.52.0",
};

function _getViewFileForRoute(id) {
  const prefix = String(id || "").split("-")[0];
  return _VIEW_MAP[prefix] || null;
}

window.isKnownViewRoute = function(id) {
  return !!_getViewFileForRoute(id);
};

async function _ensureViewLoaded(id) {
  const viewFile = _getViewFileForRoute(id) || _VIEW_MAP["geral"];
  if (_viewCache[viewFile]) return _viewCache[viewFile];
  _viewCache[viewFile] = fetch(viewFile).then(r => {
    if (!r.ok) throw new Error(`Falha ao carregar view: ${viewFile}`);
    return r.text();
  }).then(html => {
    document.getElementById("page").insertAdjacentHTML("afterbegin", html);
  }).catch(err => {
    delete _viewCache[viewFile];
    throw err;
  });
  return _viewCache[viewFile];
}

async function go(id){
  await _ensureViewLoaded(id);
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("on"));
  const el=document.getElementById("v-"+id);
  if(el){el.classList.remove("on");void el.offsetWidth;el.classList.add("on");}
  else{
    await _ensureViewLoaded("generic");
    const p=id.split("-"),m=p[0],s=p.slice(1).join("-");
    document.getElementById("g-title").textContent=SL[s]||id;
    document.getElementById("g-sub").textContent=(MN[m]||m)+" — seção em implementação";
    const gv=document.getElementById("v-generic");
    gv.classList.remove("on");void gv.offsetWidth;gv.classList.add("on");
  }
  const c=CRUMB[id];
  const cr=document.getElementById("crumb");
  if(c){
    if(c[0])cr.innerHTML=`<span class="c-mod">${c[0]}</span><span class="c-sep">/</span><span class="c-pg">${c[1]}</span><span class="c-sub">${c[2]}</span>`;
    else cr.innerHTML=`<span class="c-pg">${c[1]}</span><span class="c-sub">${c[2]}</span>`;
  }else{
    const p=id.split("-"),m=p[0];
    cr.innerHTML=`<span class="c-mod">${MN[m]||m}</span><span class="c-sep">/</span><span class="c-pg">${SL[p.slice(1).join("-")]||id}</span>`;
  }
  const mod=id.split("-")[0];
  document.getElementById("band").style.setProperty("--mc",MC[mod]||"var(--gmd)");
  document.querySelectorAll(".l1").forEach(e=>e.classList.remove("on"));
  document.querySelectorAll("#sb-nav .mhdr.on").forEach(e=>e.classList.remove("on"));
  if(id==="geral")document.getElementById("l1-geral").classList.add("on");
  // min-* está em Departamentos — abre ms-min
  if(mod==="min"){
    const minSub=document.getElementById("ms-min");
    const minHdr=document.querySelector("#mw-min .mhdr");
    if(minSub&&!minSub.classList.contains("open")){minSub.classList.add("open");if(minHdr)minHdr.classList.add("open");}
  }
  // conselho-nomeados/ordenados/seminaristas/relatorio → abre ms-oficiais (Liderança)
  if(mod==="conselho"&&["nomeados","ordenados","seminaristas","relatorio"].includes(id.split("-").slice(1).join("-"))){
    const ofSub=document.getElementById("ms-oficiais");
    const ofHdr=document.querySelector("#mw-oficiais .mhdr");
    if(ofSub&&!ofSub.classList.contains("open")){ofSub.classList.add("open");if(ofHdr)ofHdr.classList.add("open");}
    if(ofHdr)ofHdr.classList.add("on");
  }
  // jur-* permanece em Conselho e Governança (referência legada)
  if(mod==="jur"){
    const consSub=document.getElementById("ms-sec-conselho");
    const consHdr=document.querySelector("#mw-sec-conselho .mhdr");
    if(consSub&&!consSub.classList.contains("open")){consSub.classList.add("open");if(consHdr)consHdr.classList.add("open");}
  }
  // com-* abre ms-com
  if(mod==="com"){
    const comSub=document.getElementById("ms-com");
    const comHdr=document.querySelector("#mw-com .mhdr");
    if(comSub&&!comSub.classList.contains("open")){comSub.classList.add("open");if(comHdr)comHdr.classList.add("open");}
  }
  // chat-* está em Comunicação — abre ms-com
  if(mod==="chat"){
    const chatSub=document.getElementById("ms-com");
    const chatHdr=document.querySelector("#mw-com .mhdr");
    if(chatSub&&!chatSub.classList.contains("open")){chatSub.classList.add("open");if(chatHdr)chatHdr.classList.add("open");}
  }
  // pastoral-* abre ms-pastoral
  if(mod==="pastoral"){
    const pasSub=document.getElementById("ms-pastoral");
    const pasHdr=document.querySelector("#mw-pastoral .mhdr");
    if(pasSub&&!pasSub.classList.contains("open")){pasSub.classList.add("open");if(pasHdr)pasHdr.classList.add("open");}
  }
  // config-* e wa-* estão dentro de Sistema — garante que ms-sys está aberto
  if(mod==="config"||mod==="wa"){
    const sysSub=document.getElementById("ms-sys");
    const sysHdr=document.querySelector("#mw-sys .mhdr");
    if(sysSub&&!sysSub.classList.contains("open")){sysSub.classList.add("open");if(sysHdr)sysHdr.classList.add("open");}
  }
  document.querySelectorAll(".si").forEach(e=>{
    e.classList.remove("on");
    const fn=e.getAttribute("onclick");
    if(fn&&fn.includes(`'${id}'`))e.classList.add("on");
  });
  document.querySelectorAll(".bni").forEach(e=>{
    e.classList.remove("on");
    const fn=e.getAttribute("onclick");
    if(fn&&fn.includes(`'${id}'`))e.classList.add("on");
  });
  document.getElementById("page").scrollTo({top:0,behavior:"smooth"});

  // Auto-load Supabase data for connected views
  if (SUPABASE_URL && VIEW_AUTOLOAD[id]) {
    const cfg = VIEW_AUTOLOAD[id];
    if (cfg && cfg.fn) cfg.fn();
    else if (cfg) listarModulo(cfg.tab, cfg.id, cfg.filtro || {});
  }

  // Persistir rota atual para restauração após F5 (sessionStorage = isolado por aba)
  try { sessionStorage.setItem("sipen_route", id); } catch(_) {}
  try { history.replaceState(null, "", location.pathname + location.search + "#" + id); } catch(_) {}
  document.dispatchEvent(new CustomEvent("sipen:navigate", { detail: { id } }));
}

function tog(mod,defaultRoute){
  const sub=document.getElementById("ms-"+mod);
  const hdr=document.querySelector("#mw-"+mod+" .mhdr");
  if(!sub)return;
  const isOpen=sub.classList.contains("open");
  sub.classList.toggle("open");
  if(hdr)hdr.classList.toggle("open");
  if(!isOpen)go(defaultRoute||mod+"-dash");
}

function sbsToggle(id){
  const sec=document.getElementById("sbs-"+id);
  if(!sec)return;
  sec.classList.toggle("collapsed");
  try{sessionStorage.setItem("sbs-"+id,sec.classList.contains("collapsed")?"1":"0");}catch(_){}
}

function sbsInit(){
  ["dem","igreja","gov","dep","op","adm","portal"].forEach(id=>{
    const sec=document.getElementById("sbs-"+id);
    if(!sec)return;
    try{if(sessionStorage.getItem("sbs-"+id)!=="0")sec.classList.add("collapsed");}catch(_){}
  });
}

  // Warning file:// protocol already handled in entrarNoSistema flow

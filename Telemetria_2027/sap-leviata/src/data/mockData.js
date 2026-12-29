// Estrutura oficial de setores e subsetores da Equipe Leviatã (UEA - EST),
// alinhada a Telemetria_2027/site-equipe/src/data/leviataData.js.

export const SETORES_OFICIAIS = [
  {
    id: 'mecanica-naval',
    nome: 'Mecânica Naval',
    subsetores: ['Estruturas', 'Propulsão', 'Ergonomia']
  },
  {
    id: 'eletrica',
    nome: 'Elétrica Embarcada',
    subsetores: ['Telemetria', 'Acionamentos', 'Potência']
  },
  {
    id: 'gestao',
    nome: 'Gestão Estratégica',
    subsetores: ['Financeiro', 'Gestão de Projetos', 'Gestão de Pessoas']
  },
  {
    id: 'marketing',
    nome: 'Marketing',
    subsetores: ['Design e Identidade Visual', 'Produção Audiovisual']
  }
];

export function getSetorById(setorId) {
  return SETORES_OFICIAIS.find((s) => s.id === setorId) || null;
}

export const DEMO_TODAY = '2027-01-15';

export const LIMITE_COMPRA_RAPIDA = 150;

export const PERFIS_DEMO = [
  {
    id: 'usr-mkt-av',
    nome: 'Rafael Costa',
    email: 'rafael.costa@leviata.uea.edu.br',
    iniciais: 'RC',
    setorId: 'marketing',
    setor: 'Marketing',
    subsetor: 'Produção Audiovisual',
    cargo: 'Membro',
    ativo: true,
    permissoes: {
      criarAtividade: true,
      publicarAta: false,
      aprovarCompra: false,
      registrarRecebimento: true
    }
  },
  {
    id: 'usr-mkt-design',
    nome: 'Beatriz Alves',
    email: 'beatriz.alves@leviata.uea.edu.br',
    iniciais: 'BA',
    setorId: 'marketing',
    setor: 'Marketing',
    subsetor: 'Design e Identidade Visual',
    cargo: 'Membro',
    ativo: true,
    permissoes: {
      criarAtividade: true,
      publicarAta: false,
      aprovarCompra: false,
      registrarRecebimento: true
    }
  },
  {
    id: 'usr-el-potencia',
    nome: 'Lucas Mendes',
    email: 'lucas.mendes@leviata.uea.edu.br',
    iniciais: 'LM',
    setorId: 'eletrica',
    setor: 'Elétrica Embarcada',
    subsetor: 'Potência',
    cargo: 'Membro',
    ativo: true,
    permissoes: {
      criarAtividade: true,
      publicarAta: false,
      aprovarCompra: false,
      registrarRecebimento: true
    }
  },
  {
    id: 'usr-el-telemetria',
    nome: 'Camila Ferreira',
    email: 'camila.ferreira@leviata.uea.edu.br',
    iniciais: 'CF',
    setorId: 'eletrica',
    setor: 'Elétrica Embarcada',
    subsetor: 'Telemetria',
    cargo: 'Líder',
    ativo: true,
    permissoes: {
      criarAtividade: true,
      publicarAta: true,
      aprovarCompra: true,
      registrarRecebimento: true
    }
  },
  {
    id: 'usr-nav-gerente',
    nome: 'Mariana Lima',
    email: 'mariana.lima@leviata.uea.edu.br',
    iniciais: 'ML',
    setorId: 'mecanica-naval',
    setor: 'Mecânica Naval',
    subsetor: 'Estruturas',
    cargo: 'Gerente',
    ativo: true,
    permissoes: {
      criarAtividade: true,
      publicarAta: true,
      aprovarCompra: false,
      registrarRecebimento: true
    }
  },
  {
    id: 'usr-gestao-fin',
    nome: 'Ana Souza',
    email: 'ana.souza@leviata.uea.edu.br',
    iniciais: 'AS',
    setorId: 'gestao',
    setor: 'Gestão Estratégica',
    subsetor: 'Financeiro',
    cargo: 'Líder',
    ativo: true,
    permissoes: {
      criarAtividade: true,
      publicarAta: true,
      aprovarCompra: true,
      registrarRecebimento: true
    }
  },
  {
    id: 'usr-capitao',
    nome: 'João Pedro',
    email: 'joao.pedro@leviata.uea.edu.br',
    iniciais: 'JP',
    setorId: 'equipe',
    setor: 'Equipe Leviatã',
    subsetor: 'Coordenação Geral',
    cargo: 'Capitão',
    ativo: true,
    permissoes: {
      criarAtividade: true,
      publicarAta: true,
      aprovarCompra: false,
      registrarRecebimento: false
    }
  }
];

export const DIAS_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
export const TURNOS_SEMANA = [
  { id: 'manha', label: 'Manhã (08–12h)' },
  { id: 'tarde', label: 'Tarde (14–18h)' },
  { id: 'noite', label: 'Noite (18–21h)' }
];

export const INITIAL_STATE = {
  membros: PERFIS_DEMO,
  excecoesDisponibilidade: [
    {
      id: 'exc-1',
      usuarioId: 'usr-el-potencia',
      data: '2027-01-20',
      status: 'ocupado'
    }
  ],
  disponibilidade: {
    'usr-el-potencia': {
      'Seg|manha': 'ocupado',
      'Seg|tarde': 'livre',
      'Seg|noite': 'livre',
      'Ter|manha': 'ocupado',
      'Ter|tarde': 'livre',
      'Qua|tarde': 'ocupado',
      'Qui|tarde': 'livre',
      'Sex|tarde': 'livre'
    },
    'usr-el-telemetria': {
      'Seg|manha': 'ocupado',
      'Seg|tarde': 'livre',
      'Ter|manha': 'ocupado',
      'Ter|tarde': 'ocupado',
      'Qua|tarde': 'livre',
      'Qui|tarde': 'livre',
      'Sex|tarde': 'nao_informado'
    },
    'usr-mkt-av': {
      'Seg|tarde': 'livre',
      'Ter|tarde': 'ocupado',
      'Qua|tarde': 'livre',
      'Qui|noite': 'livre',
      'Sex|tarde': 'livre'
    },
    'usr-mkt-design': {
      'Seg|tarde': 'livre',
      'Ter|tarde': 'livre',
      'Qua|tarde': 'nao_informado',
      'Qui|tarde': 'livre'
    },
    'usr-nav-gerente': {
      'Seg|tarde': 'livre',
      'Ter|tarde': 'livre',
      'Qua|tarde': 'ocupado',
      'Qui|tarde': 'livre',
      'Sex|tarde': 'livre'
    },
    'usr-gestao-fin': {
      'Seg|tarde': 'livre',
      'Ter|tarde': 'livre',
      'Qua|tarde': 'livre',
      'Qui|tarde': 'ocupado',
      'Sex|tarde': 'livre'
    }
  },
  marcos: [
    {
      id: 'marco-1',
      titulo: 'Teste do Poraquê na água',
      data: '2027-01-20',
      responsavel: 'Camila Ferreira',
      descricao: 'Validação de estanqueidade da caixa elétrica, chicotes e leitura de telemetria em carga.',
      entregaVinculadaId: 'ent-caixa-eletrica'
    },
    {
      id: 'marco-2',
      titulo: 'Entrega do relatório de patrocínio',
      data: '2027-01-28',
      responsavel: 'Beatriz Alves',
      descricao: 'Slides e vídeo de apresentação prontos para prospecção do ciclo 2027.',
      entregaVinculadaId: null
    }
  ],
  entregasCompartilhadas: [
    {
      id: 'ent-caixa-eletrica',
      codigo: 'EC-2027-01',
      titulo: 'Caixa elétrica do Poraquê',
      setoresEnvolvidos: ['mecanica-naval', 'eletrica'],
      marcoId: 'marco-1',
      resumo:
        'Desenvolvimento conjunto entre Mecânica Naval e Elétrica Embarcada. O acesso compartilhado restringe-se a esta entrega e às suas etapas.',
      requisitos: [
        'Respeitar vão interno entre os cascos e pontos de fixação originais',
        'Garantir vedação contra respingos e espaço para passagem dos cabos',
        'Permitir abertura rápida para inspeção durante a prova'
      ],
      etapas: [
        {
          id: 'etp-1',
          ordem: 1,
          titulo: 'Informar os limites da embarcação',
          setorResponsavel: 'mecanica-naval',
          setorLabel: 'Mecânica Naval',
          subsetor: 'Estruturas',
          responsavel: 'Mariana Lima',
          inicio: '2027-01-05',
          fim: '2027-01-07',
          status: 'concluida',
          dependeDe: null,
          resultado: 'Espaço disponível e pontos de fixação compartilhados.'
        },
        {
          id: 'etp-2',
          ordem: 2,
          titulo: 'Informar os requisitos dos componentes',
          setorResponsavel: 'eletrica',
          setorLabel: 'Elétrica Embarcada',
          subsetor: 'Potência',
          responsavel: 'Lucas Mendes',
          inicio: '2027-01-06',
          fim: '2027-01-08',
          status: 'concluida',
          dependeDe: null,
          resultado: 'Dimensões dos módulos e raio de curva dos cabos enviados.'
        },
        {
          id: 'etp-3',
          ordem: 3,
          titulo: 'Dimensionar a caixa',
          setorResponsavel: 'ambos',
          setorLabel: 'Mecânica Naval e Elétrica Embarcada',
          subsetor: 'Estruturas / Potência',
          responsavel: 'Mariana Lima',
          inicio: '2027-01-09',
          fim: '2027-01-12',
          status: 'concluida',
          dependeDe: 'etp-2',
          resultado: 'Desenho conferido e liberado para fabricação.'
        },
        {
          id: 'etp-4',
          ordem: 4,
          titulo: 'Fabricar a caixa',
          setorResponsavel: 'mecanica-naval',
          setorLabel: 'Mecânica Naval',
          subsetor: 'Estruturas',
          responsavel: 'Mariana Lima',
          inicio: '2027-01-13',
          fim: '2027-01-16',
          status: 'em_andamento',
          dependeDe: 'etp-3',
          resultado: 'Fabricar conforme o desenho validado e liberar para montagem.'
        },
        {
          id: 'etp-5',
          ordem: 5,
          titulo: 'Montar os componentes',
          setorResponsavel: 'eletrica',
          setorLabel: 'Elétrica Embarcada',
          subsetor: 'Potência',
          responsavel: 'Lucas Mendes',
          inicio: '2027-01-17',
          fim: '2027-01-19',
          status: 'bloqueada',
          dependeDe: 'etp-4',
          resultado: 'Montar itens após recebimento da caixa e registrar vedação.'
        }
      ]
    }
  ],
  diretoria: {
    pautas: [
      {
        id: 'dir-1',
        codigo: 'DIR-2027-02',
        titulo: 'Alinhamento de cronograma e marcos de janeiro',
        data: '2027-01-10',
        autor: 'Ana Souza (Gestão Estratégica)',
        resumo: 'Confirmar se a fabricação da caixa elétrica atende ao teste na água e revisar conflito com a Semana de Provas (P1).',
        decisoes: 'Reagendar o teste caso a fabricação passe do dia 17/01. Priorizar compras de conectores IP68.',
        encaminhamentos: [
          {
            id: 'denc-1',
            texto: 'Confirmar nova janela do teste fora da semana de provas (P1)',
            responsavel: 'Camila Ferreira (Elétrica Embarcada)',
            prazo: '2027-01-14',
            status: 'em_andamento'
          },
          {
            id: 'denc-2',
            texto: 'Reportar previsão final de fabricação da caixa elétrica',
            responsavel: 'Mariana Lima (Mecânica Naval)',
            prazo: '2027-01-13',
            status: 'pendente'
          }
        ]
      },
      {
        id: 'dir-2',
        codigo: 'DIR-2027-01',
        titulo: 'Regras de compras rápidas no piloto',
        data: '2027-01-04',
        autor: 'Ana Souza (Gestão Estratégica)',
        resumo: 'Definir limite inicial para compras sem cotação prévia durante o piloto.',
        decisoes: 'Aprovado o limite de R$ 150 para registro rápido dentro das regras da verba utilizada.',
        encaminhamentos: [
          {
            id: 'denc-3',
            texto: 'Atualizar comunicado interno de compras',
            responsavel: 'Ana Souza (Gestão Estratégica)',
            prazo: '2027-01-09',
            status: 'concluida'
          }
        ]
      }
    ]
  },
  eventos: [
    {
      id: 'ev-1',
      titulo: 'Semana de Provas (P1) — UEA',
      tipo: 'academico',
      inicio: '2027-01-18',
      fim: '2027-01-22',
      setorId: null,
      subsetor: null,
      visibilidade: 'equipe',
      descricao: 'Período de avaliações parciais na EST/UEA. Evitar agendamento de testes em campo.'
    },
    {
      id: 'ev-2',
      titulo: 'Teste do Poraquê na água',
      tipo: 'teste',
      inicio: '2027-01-20',
      fim: '2027-01-20',
      setorId: 'eletrica',
      subsetor: 'Potência',
      visibilidade: 'setor',
      descricao: 'Validação de estanqueidade das conexões do chicote e leitura de telemetria em carga.'
    },
    {
      id: 'ev-3',
      titulo: 'Gravação de bastidores na oficina',
      tipo: 'reuniao',
      inicio: '2027-01-14',
      fim: '2027-01-14',
      setorId: 'marketing',
      subsetor: 'Produção Audiovisual',
      visibilidade: 'subsetor',
      descricao: 'Captação exclusiva de vídeo e áudio para o reel do ciclo 2027.'
    },
    {
      id: 'ev-4',
      titulo: 'Reunião mensal de Marketing',
      tipo: 'reuniao',
      inicio: '2027-01-12',
      fim: '2027-01-12',
      setorId: 'marketing',
      subsetor: null,
      visibilidade: 'setor',
      descricao: 'Alinhamento conjunto entre Design e Identidade Visual e Produção Audiovisual.'
    },
    {
      id: 'ev-5',
      titulo: 'Entrega prevista: 4 conectores IP68',
      tipo: 'entrega',
      inicio: '2027-01-15',
      fim: '2027-01-15',
      setorId: 'eletrica',
      subsetor: 'Potência',
      visibilidade: 'setor',
      descricao: 'Saldo pendente da ordem OC-2027-001.'
    },
    {
      id: 'ev-6',
      titulo: 'Fechamento de caixa de janeiro',
      tipo: 'reuniao',
      inicio: '2027-01-28',
      fim: '2027-01-28',
      setorId: 'gestao',
      subsetor: 'Financeiro',
      visibilidade: 'setor',
      descricao: 'Conferência de notas fiscais e reembolsos do mês.'
    },
    {
      id: 'ev-7',
      titulo: 'Recesso acadêmico de Carnaval',
      tipo: 'academico',
      inicio: '2027-02-08',
      fim: '2027-02-10',
      setorId: null,
      subsetor: null,
      visibilidade: 'equipe',
      descricao: 'Sem atividades presenciais nos laboratórios.'
    }
  ],
  atividades: [
    {
      id: 'at-mkt-1',
      codigo: 'AT-2027-021',
      titulo: 'Calendário editorial do mês',
      setorId: 'marketing',
      subsetor: 'Produção Audiovisual',
      visibilidade: 'setor',
      responsavel: 'Rafael Costa',
      inicio: '2027-01-06',
      prazo: '2027-01-15',
      status: 'em_andamento',
      ataId: 'ata-mkt-1',
      descricao: 'Cronograma compartilhado entre Design e Produção Audiovisual para postagens de janeiro.',
      checklist: [
        { id: 'ck-1', texto: 'Definir datas dos testes do Poraquê', concluida: true, concluidaPor: 'Rafael Costa', concluidaEm: '2027-01-07' },
        { id: 'ck-2', texto: 'Confirmar artes de capa com Design', concluida: false, concluidaPor: null, concluidaEm: null },
        { id: 'ck-3', texto: 'Publicar calendário revisado para o setor', concluida: false, concluidaPor: null, concluidaEm: null }
      ],
      comentarios: [
        { id: 'cm-1', autor: 'Beatriz Alves', data: '2027-01-08', texto: 'Os templates novos ficam prontos até sexta para aplicar nas capas.' }
      ]
    },
    {
      id: 'at-mkt-2',
      codigo: 'AT-2027-022',
      titulo: 'Roteiro do vídeo de apresentação 2027',
      setorId: 'marketing',
      subsetor: 'Produção Audiovisual',
      visibilidade: 'subsetor',
      responsavel: 'Rafael Costa',
      inicio: '2027-01-09',
      prazo: '2027-01-16',
      status: 'aguardando_material',
      ataId: 'ata-mkt-2',
      descricao: 'Registro exclusivo da Produção Audiovisual. Aguarda chegada de microfone de lapela.',
      checklist: [
        { id: 'ck-4', texto: 'Levantar cenas da oficina', concluida: true, concluidaPor: 'Rafael Costa', concluidaEm: '2027-01-09' },
        { id: 'ck-5', texto: 'Gravar entrevistas com a elétrica', concluida: false, concluidaPor: null, concluidaEm: null }
      ],
      comentarios: []
    },
    {
      id: 'at-mkt-3',
      codigo: 'AT-2027-023',
      titulo: 'Atualizar kit de templates para patrocínio',
      setorId: 'marketing',
      subsetor: 'Design e Identidade Visual',
      visibilidade: 'subsetor',
      responsavel: 'Beatriz Alves',
      inicio: '2027-01-12',
      prazo: '2027-01-24',
      status: 'a_fazer',
      ataId: null,
      descricao: 'Registro exclusivo de Design e Identidade Visual. Aplicar nova paleta oficial nos slides.',
      checklist: [],
      comentarios: []
    },
    {
      id: 'at-el-1',
      codigo: 'AT-2027-014',
      titulo: 'Revisão das conexões do chicote',
      setorId: 'eletrica',
      subsetor: 'Potência',
      visibilidade: 'setor',
      responsavel: 'Lucas Mendes',
      inicio: '2027-01-08',
      prazo: '2027-01-19',
      status: 'aguardando_material',
      ataId: 'ata-el-1',
      descricao: 'Substituir conectores oxidados antes do teste do Poraquê. Depende dos 4 conectores da OC-2027-001.',
      checklist: [
        { id: 'ck-6', texto: 'Mapear conectores com oxidação', concluida: true, concluidaPor: 'Lucas Mendes', concluidaEm: '2027-01-09' },
        { id: 'ck-7', texto: 'Trocar os 6 conectores já recebidos', concluida: true, concluidaPor: 'Lucas Mendes', concluidaEm: '2027-01-11' },
        { id: 'ck-8', texto: 'Instalar os 4 conectores restantes', concluida: false, concluidaPor: null, concluidaEm: null },
        { id: 'ck-9', texto: 'Testar continuidade e vedação', concluida: false, concluidaPor: null, concluidaEm: null }
      ],
      comentarios: [
        { id: 'cm-2', autor: 'Camila Ferreira', data: '2027-01-10', texto: 'Assim que os 4 últimos chegarem, priorize o ramal da telemetria para validar a leitura.' }
      ]
    },
    {
      id: 'at-el-2',
      codigo: 'AT-2027-015',
      titulo: 'Atualizar log de corrente na telemetria',
      setorId: 'eletrica',
      subsetor: 'Telemetria',
      visibilidade: 'subsetor',
      responsavel: 'Camila Ferreira',
      inicio: '2027-01-10',
      prazo: '2027-01-24',
      status: 'em_andamento',
      ataId: 'ata-el-1',
      descricao: 'Amostragem de 10 Hz e exportação CSV para ensaio de bancada.',
      checklist: [],
      comentarios: []
    },
    {
      id: 'at-gs-1',
      codigo: 'AT-2027-018',
      titulo: 'Conciliação de notas fiscais de janeiro',
      setorId: 'gestao',
      subsetor: 'Financeiro',
      visibilidade: 'setor',
      responsavel: 'Ana Souza',
      inicio: '2027-01-14',
      prazo: '2027-01-29',
      status: 'a_fazer',
      ataId: null,
      descricao: 'Conferir comprovantes de compras rápidas e ordens formais do ciclo.',
      checklist: [],
      comentarios: []
    },
    {
      id: 'at-nv-1',
      codigo: 'AT-2027-016',
      titulo: 'Reforço do suporte do painel frontal',
      setorId: 'mecanica-naval',
      subsetor: 'Estruturas',
      visibilidade: 'setor',
      responsavel: 'Mariana Lima',
      inicio: '2027-01-11',
      prazo: '2027-01-27',
      status: 'a_fazer',
      ataId: null,
      descricao: 'Conferir folgas de fixação após montagem do novo volante.',
      checklist: [],
      comentarios: []
    }
  ],
  estoque: [
    // Mecânica Naval
    {
      id: 'est-nv-1',
      nome: 'Parafusos inox M6 (caixa)',
      tipo: 'consumivel',
      categoria: 'Fixadores',
      setorId: 'mecanica-naval',
      subsetor: 'Estruturas',
      localizacao: 'Armário A2 — Oficina',
      unidade: 'un',
      saldo: 18,
      minimo: 30,
      emprestadoPara: null,
      devolucaoPrevista: null
    },
    {
      id: 'est-nv-2',
      nome: 'Chapa de fibra de vidro 3mm',
      tipo: 'consumivel',
      categoria: 'Chapas',
      setorId: 'mecanica-naval',
      subsetor: 'Estruturas',
      localizacao: 'Bancada lateral',
      unidade: 'chapa',
      saldo: 4,
      minimo: 2,
      emprestadoPara: null,
      devolucaoPrevista: null
    },
    {
      id: 'est-nv-3',
      nome: 'Furadeira de bancada',
      tipo: 'reutilizavel',
      categoria: 'Ferramentas',
      setorId: 'mecanica-naval',
      subsetor: 'Propulsão',
      localizacao: 'Oficina EST',
      unidade: 'un',
      saldo: 1,
      minimo: 0,
      emprestadoPara: null,
      devolucaoPrevista: null
    },
    // Elétrica Embarcada
    {
      id: 'est-el-1',
      nome: 'Conectores estanque IP68',
      tipo: 'consumivel',
      categoria: 'Conectores',
      setorId: 'eletrica',
      subsetor: 'Potência',
      localizacao: 'Gaveta E3 — Bancada',
      unidade: 'un',
      saldo: 6,
      minimo: 10,
      emprestadoPara: null,
      devolucaoPrevista: null
    },
    {
      id: 'est-el-2',
      nome: 'Cabo silicone 10 AWG',
      tipo: 'consumivel',
      categoria: 'Cabos',
      setorId: 'eletrica',
      subsetor: 'Potência',
      localizacao: 'Bobina B1',
      unidade: 'm',
      saldo: 12,
      minimo: 8,
      emprestadoPara: null,
      devolucaoPrevista: null
    },
    {
      id: 'est-el-3',
      nome: 'Multímetro digital True RMS',
      tipo: 'reutilizavel',
      categoria: 'Instrumentos',
      setorId: 'eletrica',
      subsetor: 'Telemetria',
      localizacao: 'Maleta de campo',
      unidade: 'un',
      saldo: 1,
      minimo: 0,
      emprestadoPara: 'Lucas Mendes',
      devolucaoPrevista: '2027-01-12'
    },
    // Marketing
    {
      id: 'est-mkt-1',
      nome: 'Microfone de lapela P2',
      tipo: 'reutilizavel',
      categoria: 'Áudio',
      setorId: 'marketing',
      subsetor: 'Produção Audiovisual',
      localizacao: 'Mochila AV',
      unidade: 'un',
      saldo: 1,
      minimo: 0,
      emprestadoPara: 'Rafael Costa',
      devolucaoPrevista: '2027-01-18'
    },
    {
      id: 'est-mkt-2',
      nome: 'Banners institucionais Poraquê',
      tipo: 'reutilizavel',
      categoria: 'Divulgação',
      setorId: 'marketing',
      subsetor: 'Design e Identidade Visual',
      localizacao: 'Sala da equipe',
      unidade: 'un',
      saldo: 3,
      minimo: 0,
      emprestadoPara: null,
      devolucaoPrevista: null
    },
    // Gestão Estratégica
    {
      id: 'est-gs-1',
      nome: 'Pastas para prestação de contas',
      tipo: 'consumivel',
      categoria: 'Escritório',
      setorId: 'gestao',
      subsetor: 'Financeiro',
      localizacao: 'Armário Gestão',
      unidade: 'un',
      saldo: 24,
      minimo: 10,
      emprestadoPara: null,
      devolucaoPrevista: null
    }
  ],
  movimentacoesEstoque: [
    {
      id: 'mov-1',
      itemId: 'est-el-1',
      itemNome: 'Conectores estanque IP68',
      tipo: 'entrada',
      quantidade: 6,
      setorId: 'eletrica',
      destinoSetorId: null,
      responsavel: 'Lucas Mendes',
      data: '2027-01-10',
      motivo: 'Recebimento parcial da OC-2027-001'
    }
  ],
  avisos: [
    {
      id: 'av-1',
      titulo: 'Prazo atualizado: Revisão das conexões do chicote',
      detalhe: 'Camila Ferreira definiu o prazo para 19/01 (aguardando conectores IP68).',
      data: '2027-01-10',
      setorId: 'eletrica',
      targetView: 'atividades',
      targetId: 'at-el-1',
      lido: false
    }
  ],
  atas: [
    {
      id: 'ata-mkt-1',
      codigo: 'ATA-MKT-01',
      titulo: 'Alinhamento mensal de Marketing',
      data: '2027-01-05',
      setorId: 'marketing',
      subsetor: 'Produção Audiovisual',
      visibilidade: 'setor',
      relator: 'Rafael Costa',
      presentes: ['Rafael Costa', 'Beatriz Alves'],
      pauta: 'Planejamento conjunto de entregas visuais e vídeos para o início do ciclo 2027.',
      decisoes: 'Publicações técnicas do Poraquê serão compartilhadas entre Design e Produção Audiovisual.',
      encaminhamentos: [
        {
          id: 'enc-mkt-1',
          texto: 'Fechar calendário editorial do mês',
          responsavel: 'Rafael Costa',
          prazo: '2027-01-15',
          subsetor: 'Produção Audiovisual',
          atividadeId: 'at-mkt-1'
        },
        {
          id: 'enc-mkt-2',
          texto: 'Revisar capa institucional dos relatórios de patrocínio',
          responsavel: 'Beatriz Alves',
          prazo: '2027-01-22',
          subsetor: 'Design e Identidade Visual',
          atividadeId: null
        }
      ]
    },
    {
      id: 'ata-mkt-2',
      codigo: 'ATA-MKT-02',
      titulo: 'Pauta interna — Produção Audiovisual',
      data: '2027-01-09',
      setorId: 'marketing',
      subsetor: 'Produção Audiovisual',
      visibilidade: 'subsetor',
      relator: 'Rafael Costa',
      presentes: ['Rafael Costa'],
      pauta: 'Equipamentos de áudio e roteiro do vídeo de apresentação.',
      decisoes: 'Priorizar compra de microfone de lapela dentro do limite de compra rápida.',
      encaminhamentos: [
        {
          id: 'enc-mkt-3',
          texto: 'Consolidar lista de tomadas da oficina',
          responsavel: 'Rafael Costa',
          prazo: '2027-01-17',
          subsetor: 'Produção Audiovisual',
          atividadeId: null
        }
      ]
    },
    {
      id: 'ata-el-1',
      codigo: 'ATA-EL-04',
      titulo: 'Planejamento do teste do Poraquê — Elétrica',
      data: '2027-01-06',
      setorId: 'eletrica',
      subsetor: 'Potência',
      visibilidade: 'setor',
      relator: 'Camila Ferreira',
      presentes: ['Lucas Mendes', 'Camila Ferreira'],
      pauta: 'Checar conectores pendentes, log de telemetria e conflitos com a semana de provas.',
      decisoes: 'Manter limite de R$ 150 para compra rápida; demais itens seguem fluxo formal.',
      encaminhamentos: [
        {
          id: 'enc-el-1',
          texto: 'Revisar conexões do chicote principal',
          responsavel: 'Lucas Mendes',
          prazo: '2027-01-19',
          subsetor: 'Potência',
          atividadeId: 'at-el-1'
        },
        {
          id: 'enc-el-2',
          texto: 'Reagendar teste do Poraquê para fora da P1',
          responsavel: 'Camila Ferreira',
          prazo: '2027-01-14',
          subsetor: 'Telemetria',
          atividadeId: null
        }
      ]
    }
  ],
  compras: [
    {
      id: 'cmp-mkt-1',
      ordem: null,
      modalidade: 'rapida',
      item: 'Microfone de lapela P2 (2 unidades)',
      quantidadeTotal: 2,
      quantidadeRecebida: 1,
      valorTotal: 118.0,
      responsavel: 'Rafael Costa',
      setorId: 'marketing',
      subsetor: 'Produção Audiovisual',
      visibilidade: 'subsetor',
      atividadeId: 'at-mkt-2',
      status: 'parcial',
      dataRegistro: '2027-01-09',
      cotacoes: [],
      aprovadoPor: null,
      entregas: [{ data: '2027-01-10', quantidade: 1, recebidoPor: 'Rafael Costa', observacao: '1 unidade retirada; 1 pendente na loja.' }]
    },
    {
      id: 'cmp-mkt-2',
      ordem: null,
      modalidade: 'formal',
      item: 'Impressão de banners e adesivos do Poraquê',
      quantidadeTotal: 4,
      quantidadeRecebida: 0,
      valorTotal: 340.0,
      responsavel: 'Beatriz Alves',
      setorId: 'marketing',
      subsetor: 'Design e Identidade Visual',
      visibilidade: 'setor',
      atividadeId: null,
      status: 'aguardando_aprovacao',
      dataRegistro: '2027-01-11',
      cotacoes: [
        { fornecedor: 'Gráfica Amazonas', valor: 340.0, selecionada: true },
        { fornecedor: 'Print Manaus', valor: 390.0, selecionada: false }
      ],
      aprovadoPor: null,
      entregas: []
    },
    {
      id: 'cmp-el-1',
      ordem: 'OC-2027-001',
      modalidade: 'formal',
      item: 'Conectores estanque IP68 (kit)',
      quantidadeTotal: 10,
      quantidadeRecebida: 6,
      valorTotal: 380.0,
      responsavel: 'Lucas Mendes',
      setorId: 'eletrica',
      subsetor: 'Potência',
      visibilidade: 'setor',
      atividadeId: 'at-el-1',
      status: 'parcial',
      dataRegistro: '2027-01-06',
      cotacoes: [
        { fornecedor: 'EletroNorte AM', valor: 380.0, selecionada: true },
        { fornecedor: 'Manaus Cabos', valor: 415.0, selecionada: false }
      ],
      aprovadoPor: 'Camila Ferreira (Líder)',
      entregas: [
        { data: '2027-01-10', quantidade: 6, recebidoPor: 'Lucas Mendes', observacao: 'Primeira remessa conferida; faltam 4.' }
      ]
    },
    {
      id: 'cmp-el-2',
      ordem: null,
      modalidade: 'formal',
      item: 'Cabo silicone 10 AWG (15 m)',
      quantidadeTotal: 15,
      quantidadeRecebida: 0,
      valorTotal: 290.0,
      responsavel: 'Lucas Mendes',
      setorId: 'eletrica',
      subsetor: 'Potência',
      visibilidade: 'setor',
      atividadeId: 'at-el-1',
      status: 'aguardando_aprovacao',
      dataRegistro: '2027-01-11',
      cotacoes: [
        { fornecedor: 'SolarTech BR', valor: 290.0, selecionada: true },
        { fornecedor: 'EletroNorte AM', valor: 325.0, selecionada: false }
      ],
      aprovadoPor: null,
      entregas: []
    },
    {
      id: 'cmp-el-3',
      ordem: null,
      modalidade: 'rapida',
      item: 'Fita isolante autofusão (2 rolos)',
      quantidadeTotal: 2,
      quantidadeRecebida: 2,
      valorTotal: 46.5,
      responsavel: 'Lucas Mendes',
      setorId: 'eletrica',
      subsetor: 'Potência',
      visibilidade: 'setor',
      atividadeId: 'at-el-1',
      status: 'entregue',
      dataRegistro: '2027-01-08',
      cotacoes: [],
      aprovadoPor: null,
      entregas: [{ data: '2027-01-08', quantidade: 2, recebidoPor: 'Lucas Mendes', observacao: 'Comprado em loja local.' }]
    },
    {
      id: 'cmp-gs-1',
      ordem: 'OC-2027-002',
      modalidade: 'formal',
      item: 'Pastas e envelopes para prestação de contas',
      quantidadeTotal: 20,
      quantidadeRecebida: 20,
      valorTotal: 165.0,
      responsavel: 'Ana Souza',
      setorId: 'gestao',
      subsetor: 'Financeiro',
      visibilidade: 'setor',
      atividadeId: 'at-gs-1',
      status: 'entregue',
      dataRegistro: '2027-01-07',
      cotacoes: [{ fornecedor: 'Papelaria Norte', valor: 165.0, selecionada: true }],
      aprovadoPor: 'Ana Souza (Líder)',
      entregas: [{ data: '2027-01-09', quantidade: 20, recebidoPor: 'Ana Souza', observacao: 'Recebido completo.' }]
    }
  ],
  nextOrdemNum: 3,
  nextTransferNum: 1
};

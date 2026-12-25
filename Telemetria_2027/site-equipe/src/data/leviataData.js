// Dados factuais da Equipe Leviatã (UEA - EST)
// Sem especificações confidenciais de motor, controladora, bateria ou rádio.

export const TEAM_INFO = {
  brand: 'leviatã',
  institutionShort: 'UEA · EST',
  institutionFull: 'Escola Superior de Tecnologia da Universidade do Estado do Amazonas',
  city: 'Manaus, AM',
  period: '2015–2027',
  boatName: 'Poraquê',
  competition: 'Desafio Solar Brasil',
  instagramHandle: '@leviatauea',
  instagramUrl: 'https://instagram.com/leviatauea',
  githubLabel: 'eliasdopontiac/telemetria-leviata',
  githubUrl: 'https://github.com/eliasdopontiac/telemetria-leviata/',
  intro:
    'Equipe universitária fundada em março de 2015 por estudantes de Engenharia Naval da UEA. Projetamos, construímos e levamos às competições nacionais o catamarã solar Poraquê.',
  projectSummary:
    'O Desafio Solar Brasil é um rali de embarcações movidas exclusivamente a energia solar. O trabalho envolve projeto do casco, integração elétrica, fabricação, testes na água e logística completa de prova fora do estado.'
};

export const PORAQUE_PHOTOS = [
  {
    src: '/images/poraque-desafio-solar.jpg',
    alt: 'Catamarã solar Poraquê navegando ao lado de uma boia do Desafio Solar Brasil',
    caption: 'Poraquê no Desafio Solar Brasil',
    position: 'center 80%'
  },
  {
    src: '/images/equipe-ajustes-poraque.jpg',
    alt: 'Integrantes da Equipe Leviatã trabalhando juntos na fiação do catamarã',
    caption: 'Equipe Leviatã ajustando o Poraquê'
  },
  {
    src: '/images/poraque-equipe-na-agua.jpg',
    alt: 'Integrantes ao redor do catamarã na água, com os painéis solares visíveis',
    caption: 'Equipe e Poraquê na água',
    position: 'center 66%'
  },
  {
    src: '/images/poraque-vista-embarcacao-apoio.jpg',
    alt: 'Poraquê na água, visto de uma embarcação de apoio',
    caption: 'Poraquê visto da embarcação de apoio',
    position: 'center 55%'
  }
];

export const ADVISORS = [
  {
    code: 'OR. 01',
    name: 'Prof. Dr. Eduardo Rafael Barreda del Campo',
    institution: 'Orientador · Coordenador de Engenharia Naval da EST/UEA'
  },
  {
    code: 'OR. 02',
    name: 'Prof. Dr. Rubens de Andrade Fernandes',
    institution: 'Orientador · Docente da EST/UEA'
  }
];

export const MARQUEE_ITEMS = [
  'BARCO PORAQUÊ',
  'DESAFIO SOLAR BRASIL',
  'CLASSE CATAMARÃ',
  'UEA · EST · MANAUS',
  'DESDE 2015'
];

export const SECTORS = [
  {
    id: 'mecanica-naval',
    index: '01',
    titleSans: 'Mecânica',
    titleSerif: 'Naval',
    accent: '#3fb0fe',
    image: '/images/poraque-profile.png',
    imageFit: 'contain',
    imageAlt: 'Perfil lateral do catamarã solar Poraquê',
    detailPhoto: {
      src: '/images/bastidores-mecanica-naval.jpg',
      alt: 'Integrante da Leviatã usando uma ferramenta junto a um dos cascos do Poraquê',
      caption: 'Manutenção no casco do Poraquê'
    },
    workshopPhotos: [
      {
        src: '/images/oficina-preparo-fibra.jpg',
        alt: 'Integrante de luvas e respirador manuseando uma manta de fibra de vidro',
        caption: 'Preparação da manta de fibra de vidro',
        position: 'center 72%'
      },
      {
        src: '/images/oficina-laminacao-casco.jpg',
        alt: 'Integrantes usando pincéis para aplicar resina sobre a fibra de vidro',
        caption: 'Laminação em fibra de vidro',
        position: 'center 47%'
      }
    ],
    summary:
      'Integração entre engenharia mecânica e arquitetura naval: casco, sistemas mecânicos, estabilidade, segurança e fabricação do Poraquê e do carrinho de transporte.',
    extendedIntro:
      'O setor de Mecânica Naval transforma requisitos de desempenho hidrodinâmico e segurança em peças reais na água. Atua desde a concepção e modelagem estrutural até a fabricação artesanal do casco, montagem de sistemas de governo e suporte mecânico nas etapas do Desafio Solar Brasil.',
    focusAreas: [
      'Projeto hidrodinâmico e estabilidade do catamarã',
      'Modelagem CAD e análise estrutural de componentes',
      'Fabricação em compósitos, usinagem e montagem naval',
      'Ergonomia do cockpit e sistemas de segurança do piloto'
    ],
    projects: [
      {
        code: '01.A',
        title: 'Casco do Catamarã Poraquê',
        category: 'Estruturas',
        status: 'Em evolução contínua',
        description:
          'Desenvolvimento e manutenção da geometria do casco bipartido, reforços internos e suportes do convés fotovoltaico com foco em rigidez e baixo peso.',
        photo: {
          src: '/images/oficina-laminacao-casco.jpg',
          alt: 'Integrantes aplicando resina com pincéis sobre a manta de fibra de vidro',
          caption: 'Laminação do casco em fibra de vidro',
          position: 'center 47%'
        }
      },
      {
        code: '01.B',
        title: 'Conjunto de Governo e Cockpit',
        category: 'Ergonomia',
        status: 'Iteração 2025–2027',
        description:
          'Projeto da posição de pilotagem, comando de leme e distribuição de controles pensando em conforto, visibilidade e resposta rápida durante a prova.',
        photo: {
          src: '/images/poraque-equipe-na-agua.jpg',
          alt: 'Integrante de colete ao lado do posto de pilotagem aberto do Poraquê',
          caption: 'Posto de pilotagem do Poraquê',
          position: 'center 57%'
        }
      },
      {
        code: '01.C',
        title: 'Rabeta, Hélice e Transmissão',
        category: 'Propulsão',
        status: 'Testes em água',
        description:
          'Integração mecânica da rabeta com o casco, avaliação de geometrias de hélice e alinhamento da transmissão para reduzir perdas em navegação.',
        photo: {
          src: '/images/projeto-propulsao-poraque.jpg',
          alt: 'Vista de popa do Poraquê em movimento, com o conjunto de propulsão entre os cascos',
          caption: 'Conjunto de propulsão visto pela popa',
          position: 'center 66%'
        }
      },
      {
        code: '01.D',
        title: 'Carrinho de Transporte e Apoio',
        category: 'Estruturas',
        status: 'Operacional',
        description:
          'Estrutura metálica dedicada ao transporte seguro da embarcação entre o laboratório na EST/UEA, os testes em Manaus e as rampas de competição.',
        photo: {
          src: '/images/projeto-estudo-carro-transporte.jpg',
          alt: 'Divulgação do estudo de caso sobre a montagem do carro de transporte do catamarã solar',
          caption: 'Apresentação acadêmica sobre a montagem do carro de transporte',
          fit: 'contain'
        }
      }
    ],
    subsectors: [
      {
        code: '01.1',
        name: 'Estruturas',
        detail:
          'Análise estrutural, fixação de componentes e redução de massa global sem comprometer a integridade do casco.',
        deliverables: [
          'Cálculos de esforços e fixação de equipamentos no casco',
          'Dimensionamento de suportes e travessas estruturais',
          'Acompanhamento de laminação, reparos e reforços'
        ]
      },
      {
        code: '01.2',
        name: 'Propulsão',
        detail:
          'Modelagem de hélices, rabeta e sistemas de transmissão para converter potência em deslocamento eficiente na água.',
        deliverables: [
          'Estudos e modelagem de hélices em diferentes regimes de operação',
          'Desenvolvimento e manutenção da rabeta e do leme',
          'Apoio mecânico aos testes comparativos de navegação'
        ]
      },
      {
        code: '01.3',
        name: 'Ergonomia',
        detail:
          'Desenho do cockpit e do sistema de governo voltado ao conforto, segurança e precisão do piloto durante a prova.',
        deliverables: [
          'Arranjo espacial do cockpit e acessibilidade aos comandos',
          'Projeto da interface de direção e apoio corporal do piloto',
          'Avaliação de segurança e evacuação em ambiente aquático'
        ]
      }
    ]
  },
  {
    id: 'eletrica',
    index: '02',
    titleSans: 'Elétrica',
    titleSerif: 'Embarcada',
    accent: '#f8fafc',
    image: '/images/team-solar.jpeg',
    imageFit: 'cover',
    imageAlt: 'Integrantes da Equipe Leviatã trabalhando nos painéis solares do Poraquê',
    detailPhoto: {
      src: '/images/bastidores-eletrica-embarcada.jpg',
      alt: 'Integrantes da Leviatã trabalhando na fiação dentro do catamarã',
      caption: 'Ajustes no sistema elétrico do Poraquê'
    },
    summary:
      'Projeto, dimensionamento e proteção dos sistemas que captam energia solar, gerenciam o armazenamento e comandam a embarcação sob calor, vibração e umidade.',
    extendedIntro:
      'O setor de Elétrica Embarcada garante que toda a energia captada pelos módulos solares seja convertida, monitorada e entregue com segurança ao longo de cada bateria da prova. O trabalho combina eletrônica embarcada, proteção elétrica e análise de dados em tempo real.',
    focusAreas: [
      'Captação solar, armazenamento e distribuição elétrica embarcada',
      'Acionamento, controle e intertravamentos de segurança',
      'Sistemas de telemetria e monitoramento em tempo real',
      'Proteção contra umidade, vibração e temperatura na água'
    ],
    projects: [
      {
        code: '02.A',
        title: 'Estação de Telemetria em Tempo Real',
        category: 'Telemetria',
        status: 'Em operação',
        description:
          'Plataforma de coleta, transmissão e visualização de dados de navegação para apoiar a tomada de decisão da equipe em terra durante testes e provas.',
        photo: {
          src: '/images/projeto-dashboard-telemetria.png',
          animation: '/images/projeto-dashboard-telemetria.gif',
          alt: 'Estação Base Web da Leviatã com mapa GPS, indicadores de velocidade, energia, temperatura e cronômetro',
          caption: 'Demonstração da Estação Base Web',
          fit: 'contain'
        }
      },
      {
        code: '02.B',
        title: 'Painel e Comandos de Pilotagem',
        category: 'Acionamentos',
        status: 'Iteração 2025–2027',
        description:
          'Integração dos comandos do acelerador, seletor de sentido e botões de segurança com feedback visual direto ao piloto na embarcação.',
        photo: {
          src: '/images/projeto-painel-pilotagem.jpg',
          alt: 'Painel laranja com botões de comando, visor e um celular ao lado',
          caption: 'Painel de comandos e visualização móvel',
          position: 'center 25%'
        }
      },
      {
        code: '02.C',
        title: 'Arquitetura Solar e Distribuição',
        category: 'Potência',
        status: 'Contínuo',
        description:
          'Integração entre o convés fotovoltaico, os módulos de proteção e o chicote elétrico embarcado, priorizando organização e facilidade de manutenção.',
        photo: {
          src: '/images/team-solar.jpeg',
          alt: 'Integrantes trabalhando no convés do Poraquê entre os módulos fotovoltaicos',
          caption: 'Módulos fotovoltaicos montados no convés'
        }
      },
      {
        code: '02.D',
        title: 'Vedação e Confiabilidade de Chicotes',
        category: 'Potência',
        status: 'Testes de campo',
        description:
          'Padronização de conectores, rotas de cabeamento e invólucros para suportar o ambiente severo de sol intenso e respingos durante o rali.',
        photo: {
          src: '/images/projeto-involucro-eletronica.jpg',
          alt: 'Modelo tridimensional de uma caixa azul com tampa laranja e abertura lateral',
          caption: 'Modelo 3D do invólucro de proteção da eletrônica'
        }
      }
    ],
    subsectors: [
      {
        code: '02.1',
        name: 'Telemetria',
        detail:
          'Coleta e envio em tempo real dos dados de navegação e operação para análise e decisão da equipe em terra.',
        deliverables: [
          'Aquisição de dados embarcados e registro de sessões de teste',
          'Painel de acompanhamento para equipe de apoio em margem',
          'Análise pós-teste para apoiar ajustes de estratégia de prova'
        ]
      },
      {
        code: '02.2',
        name: 'Acionamentos',
        detail:
          'Comandos do conjunto motriz, controle de direção de rotação, resposta do acelerador e intertravamentos de segurança.',
        deliverables: [
          'Integração dos comandos de condução no posto do piloto',
          'Lógicas de segurança e parada de emergência',
          'Calibração de resposta e testes de bancada antes da água'
        ]
      },
      {
        code: '02.3',
        name: 'Potência',
        detail:
          'Integração entre captação solar, armazenamento e distribuição elétrica com foco em confiabilidade operacional.',
        deliverables: [
          'Diagramas elétricos unifilares e dimensionamento de proteções',
          'Montagem de chicotes e organização dos quadros embarcados',
          'Verificações de isolamento, continuidade e segurança elétrica'
        ]
      }
    ]
  },
  {
    id: 'gestao',
    index: '03',
    titleSans: 'Gestão',
    titleSerif: 'Estratégica',
    accent: '#ff6705',
    image: '/images/team-celebration.jpeg',
    imageFit: 'cover',
    imageAlt: 'Equipe Leviatã celebrando conquista no Desafio Solar Brasil',
    summary:
      'Organiza o orçamento, as compras, os cronogramas, as viagens e o desenvolvimento dos membros da equipe.',
    extendedIntro:
      'O setor de Gestão Estratégica viabiliza cada ciclo competitivo da Equipe Leviatã. Controla o orçamento e as compras, organiza o trabalho entre setores, acompanha os membros e planeja o transporte da equipe e do barco.',
    focusAreas: [
      'Planejamento financeiro, compras e prestação de contas',
      'Planejamento de projetos e melhoria contínua',
      'Desenvolvimento e acompanhamento dos membros'
    ],
    projects: [
      {
        code: '03.A',
        title: 'Logística de Competição Nacional',
        category: 'Financeiro',
        status: 'Anual',
        description:
          'Planejamento de orçamento, transporte da embarcação, passagens, hospedagem e suprimentos necessários para participação no Desafio Solar Brasil.',
        photo: {
          src: '/images/gestao-transporte-caminhao.jpg',
          alt: 'Integrantes junto a um caminhão com caixas de madeira no compartimento de carga',
          caption: 'Logística de transporte da equipe',
          position: 'center 57%'
        }
      },
      {
        code: '03.B',
        title: 'Processo Seletivo & Integração',
        category: 'Gestão de Pessoas',
        status: 'Recorrente',
        description:
          'Integração de novos membros após o processo seletivo e acompanhamento das atividades iniciais junto aos setores.',
        photo: {
          src: '/images/team-celebration.jpeg',
          alt: 'Equipe Leviatã reunida com medalhas, troféus e a bandeira da equipe',
          caption: 'Equipe Leviatã no Desafio Solar Brasil',
          position: 'center 41%'
        }
      }
    ],
    subsectors: [
      {
        code: '03.1',
        name: 'Financeiro',
        detail:
          'Controle orçamentário, prestação de contas, compras de materiais e planejamento logístico de testes e viagens.',
        deliverables: [
          'Fluxo de caixa e acompanhamento de metas financeiras do ciclo',
          'Cotações, aquisição de insumos e controle de notas fiscais',
          'Orçamento detalhado de viagens e etapas externas'
        ]
      },
      {
        code: '03.2',
        name: 'Gestão de Projetos',
        detail:
          'Organização, planejamento e integração das atividades dos setores, com aplicação de ferramentas de gestão e melhoria contínua, como 5S, Matriz GUT e Análise SWOT.',
        deliverables: [
          'Elaboração de relatórios técnicos',
          'Otimização de processos e identificação de oportunidades de melhoria',
          'Redução de desperdícios de tempo'
        ]
      },
      {
        code: '03.3',
        name: 'Gestão de Pessoas',
        detail:
          'Desenvolvimento e acompanhamento dos membros da equipe, com foco no desempenho e no uso do tempo.',
        deliverables: [
          'Monitoramento de indicadores de desempenho',
          'Gestão e otimização do tempo',
          'Acompanhamento de atividades e presença'
        ]
      }
    ]
  },
  {
    id: 'marketing',
    index: '04',
    titleSans: 'Marketing',
    accent: '#c4a3ff',
    cardAccent: '#7045b0',
    image: '/images/projeto-registro-audiovisual.jpg',
    imageFit: 'cover',
    imageAlt: 'Integrante da Leviatã sendo fotografado ao lado do catamarã Poraquê',
    summary:
      'Cria a identidade visual da Leviatã e produz vídeos sobre o trabalho da equipe e do Poraquê.',
    extendedIntro:
      'O setor de Marketing divulga o trabalho da Leviatã em duas frentes. Design desenvolve a identidade visual e os materiais da equipe. Produção Audiovisual propõe ideias de vídeo, prepara roteiros, grava e edita registros da oficina, dos testes e das competições.',
    focusAreas: [
      'Identidade visual e criação de peças gráficas',
      'Materiais para redes sociais, eventos e apresentações',
      'Ideias e roteiros para vídeos',
      'Gravação e edição de conteúdo audiovisual'
    ],
    projects: [
      {
        code: '04.A',
        title: 'Comunicação e Registro Audiovisual',
        category: 'Produção Audiovisual',
        status: 'Contínuo',
        description:
          'Criação de ideias, roteiros, gravação e edição de vídeos para o canal oficial (@leviatauea), incluindo a cobertura de testes na água e os vídeos técnicos da competição.',
        photo: {
          src: '/images/projeto-registro-audiovisual.jpg',
          alt: 'Pessoa com uma câmera registrando um integrante da Leviatã ao lado do catamarã Poraquê',
          caption: 'Bastidores do registro audiovisual da Leviatã'
        }
      },
      {
        code: '04.B',
        title: 'Captação e Relatórios de Patrocínio',
        category: 'Design e Identidade Visual',
        status: 'Ciclo 2027',
        description:
          'Criação de apresentações e materiais de divulgação para apoiar a prospecção de parceiros e os relatórios de exposição e contrapartidas.',
        photo: {
          src: '/images/projeto-apresentacao-estande.jpg',
          alt: 'Integrante da Leviatã apresentando o projeto em um estande com equipamentos e materiais da equipe',
          caption: 'Apresentação do projeto no estande da Leviatã',
          position: 'center 32%'
        }
      }
    ],
    subsectors: [
      {
        code: '04.1',
        name: 'Design e Identidade Visual',
        detail: 'Desenvolve a identidade visual da equipe e aplica a marca da Leviatã nos materiais de comunicação.',
        deliverables: [
          'Criação de artes para redes sociais e campanhas',
          'Aplicação da identidade visual em apresentações, uniformes e materiais de eventos',
          'Design de materiais institucionais e de patrocínio'
        ]
      },
      {
        code: '04.2',
        name: 'Produção Audiovisual',
        detail: 'Propõe ideias, desenvolve roteiros, grava e edita os vídeos da Leviatã.',
        deliverables: [
          'Ideias de vídeo, roteiros e planejamento de gravações',
          'Captação de imagens e áudio na oficina, nos testes e nas competições',
          'Edição de vídeos para divulgação e apresentações técnicas'
        ]
      }
    ]
  }
];

export const RESULTS_LEDGER = [
  {
    year: '2015',
    rank: '9º lugar',
    division: 'Catamarã',
    highlight: false,
    awards: [
      'Melhor Banner Acadêmico',
      'Melhor Vídeo de Apresentação de Projeto',
      'Equipe Mais Guerreira'
    ]
  },
  {
    year: '2016',
    rank: '6º lugar',
    division: 'Catamarã',
    highlight: false,
    awards: [
      'Prêmio Darwin (maior evolução em um ano)',
      'Melhor Banner Acadêmico',
      'Melhor Vídeo – Vídeo Aula'
    ],
    trophies: [
      { icon: 'video', name: 'Melhor Vídeo', detail: 'Desafio Solar Brasil · Búzios' },
      { icon: 'poster', name: 'Melhor Pôster Acadêmico', detail: 'Desafio Solar Brasil · Búzios' },
      { icon: 'buzios', name: 'Troféu da etapa de Búzios', detail: 'Desafio Solar Brasil' }
    ]
  },
  {
    year: '2018',
    rank: '3º lugar',
    division: 'Catamarã · Pódio',
    highlight: true,
    awards: ['Pódio Geral Nacional', 'Melhor Vídeo de Inovação Tecnológica'],
    trophies: [
      { icon: 'podium-2018', name: 'Troféu de 3º lugar', detail: 'Desafio Solar Brasil · Búzios' },
      { icon: 'cubero', name: 'Prêmio José Cubero · Melhor Vídeo', detail: 'Desafio Solar Brasil · Búzios' },
      { icon: 'uninova', name: 'Melhor Tecnologia Apresentada', detail: 'Pitch Day UEA' }
    ],
    milestone: {
      title: 'Pioneirismo no armazenamento de energia',
      description:
        'A Leviatã foi a primeira equipe do Desafio Solar Brasil a usar baterias de fosfato de ferro-lítio (LiFePO₄) como reserva de energia do barco.'
    }
  },
  {
    year: '2020',
    rank: '4º lugar',
    division: 'Catamarã',
    highlight: false,
    awards: ['Top 5 nacional'],
    trophies: [
      { icon: 'cup', name: 'Taça do Desafio Solar', detail: 'São Francisco do Sul' }
    ]
  },
  {
    year: '2021',
    rank: '9º lugar',
    division: 'Catamarã',
    highlight: false,
    awards: ['Top 10 nacional']
  },
  {
    year: '2022',
    rank: '11º lugar',
    division: 'Catamarã',
    highlight: false,
    awards: ['Participação oficial']
  },
  {
    year: '2023',
    rank: '10º lugar',
    division: 'Catamarã',
    highlight: false,
    awards: [],
    trophies: [
      { icon: 'sun', name: 'Troféu em forma de sol', detail: 'Desafio Solar Brasil' }
    ]
  },
  {
    year: '2026',
    rank: '9º lugar',
    division: 'Catamarã',
    highlight: false,
    awards: [],
    trophies: [
      { icon: 'macae', name: 'Troféu da etapa de Macaé', detail: 'Desafio Solar Brasil' },
      { icon: 'orgulho', name: 'Troféu Orgulho EST', detail: 'Homenagem da EST/UEA' }
    ]
  }
];

export const PUBLICATIONS = [
  {
    anchorId: 'pesquisa-telemetria-2023',
    code: 'ART. 01',
    year: '2023',
    venue: 'Desafio Solar Brasil · Niterói/RJ',
    title: 'Estudo de Telemetria aplicado à embarcação movida à energia solar Poraquê',
    authors:
      'José Gutemberg Cavalcante Melo, Kennedy Dantas de Abreu, Leandro Henrique de Souza Carrascosa, Thiago Soares Lacerda, Ricardo Lucca Silva Correa e Wicttory Leônidas Pontes da Silva',
    summary:
      'Apresenta o sistema de telemetria desenvolvido pelo setor elétrico para o catamarã Poraquê, com palavras-chave Telemetria, ESP, Protocolo CAN, Sistema MQTT e Power BI, destacando roteamento em nuvem com baixo índice de interferência nos testes.',
    links: [
      {
        label: 'Ler artigo (PDF)',
        url: 'https://desafiosolar.com.br/wp-content/uploads/2023/09/Leviata-Artigo-Cientifico-2023.pdf'
      },
      {
        label: 'Ver nos anais (2023)',
        url: 'https://desafiosolar.com.br/artigos-cientificos-das-equipes-niteroi-2023/'
      }
    ]
  },
  {
    anchorId: 'pesquisa-abcm-2019',
    code: 'ART. 02',
    year: '2019',
    venue: 'ABCM · CRE2019/0049',
    title: 'Artigo sobre o barco solar da UEA no Desafio Solar Brasil',
    authors:
      'Diego Bandeira de Melo Akel Thomaz (apresentador), Tássia Pinto e Eduardo Rafael Barreda del Campo',
    summary:
      'Registro oficial publicado nos anais da Associação Brasileira de Engenharia e Ciências Mecânicas (título completo não exibido no índice público).',
    links: [
      {
        label: 'Ver nos anais (ABCM)',
        url: 'https://abcm.org.br/proceedings/view/CRE2019/0049'
      }
    ]
  },
  {
    anchorId: 'pesquisa-propulsores-2018',
    code: 'ART. 03',
    year: '2018',
    venue: '27º Congresso SOBENA · Rio de Janeiro (ISSN 1679-3962)',
    title:
      'Aplicação de proposta de abordagem prática para seleção preliminar de propulsores da série B-Troost para um catamarã solar',
    authors: 'Renato Allan de Souza Oliveira, Paulo Carvalho, Renata Onety e Arlindo Lopes',
    summary:
      'Abordagem prática de seleção preliminar de propulsores navais da série B-Troost voltada a uma embarcação do tipo catamarã solar.',
    links: [
      {
        label: 'Ver nos anais (Galoá)',
        url: 'https://proceedings.science/proceedings/100040/papers/list?lang=pt-br'
      },
      {
        label: 'Ver referência (perfil)',
        url: 'https://proceedings.science/sobena-hidroviario/sobena-hidroviario-2017/autores/renata-onety?lang=es'
      }
    ]
  },
  {
    anchorId: 'pesquisa-cobenge-2016',
    code: 'ART. 04',
    year: '2016',
    venue: 'XLIV COBENGE 2016 · Natal/RN (trab. 160886)',
    title: 'Construção de uma embarcação solar para competição universitária',
    authors:
      'Amanda Lima, Dayane Aguiar, Rafael de Souza, Carla Araújo e Fábio Wesen (no Lattes também vinculado a Jhordan Oliveira de Vasconcelos Dias e Renato Allan de Souza Oliveira)',
    summary:
      'Artigo publicado nos anais do Congresso Brasileiro de Educação em Engenharia e registrado também no Desafio Solar Brasil 2016 (Búzios/RJ).',
    links: [
      {
        label: 'Ver nos anais (COBENGE)',
        url: 'https://admin.abenge.org.br/cobenge/legado/arquivos/3/anais/anais.html'
      },
      {
        label: 'Ver referência (Lattes)',
        url: 'https://www.escavador.com/sobre/378356668/fabio-abidon-wesen'
      }
    ]
  },
  {
    anchorId: 'pesquisa-construcao-poraque-2016',
    code: 'ART. 05',
    year: '2016',
    venue: '1º Congresso Desafio Solar Brasil · SNT/UEA',
    title: 'Construção do barco solar "Poraquê" da Equipe Leviatã - UEA',
    authors:
      'Jhordan Oliveira de Vasconcelos Dias, Fábio Abidon Wesen, Israel Félix de Moura Torres, Carlos Venícius Albuquerque Rodrigues Chirano e Renato Allan de Souza Oliveira',
    summary:
      'Descreve o projeto de construção de uma embarcação solar de pequeno porte com foco em energias renováveis e eficiência energética (arquivo rehospedado em 2023).',
    links: [
      {
        label: 'Ler artigo (PDF)',
        url: 'https://desafiosolar.com.br/wp-content/uploads/2023/12/DSB008.pdf'
      },
      {
        label: 'Ver referência (lista)',
        url: 'https://desafiosolar.wordpress.com/artigos-aprovados/'
      }
    ]
  }
];

export const THESES = [
  {
    anchorId: 'pesquisa-carrinho-de-transporte',
    code: 'TCC. 01',
    year: '2026',
    course: 'Engenharia de Produção · EST/UEA',
    title:
      'Padronização e melhoria do processo de montagem de um carro de transporte de uma embarcação movida a energia solar: estudo de caso',
    author: 'Miriã Oliveira da Cunha',
    advisors: 'Orientador: Prof. Me. Carly Pinheiro Trindade',
    detail: 'Registro confirmado em card de apresentação da equipe.',
    statusText: 'Texto completo ainda não localizado',
    links: []
  },
  {
    anchorId: 'pesquisa-tcc-propulsores-2018',
    code: 'TCC. 02',
    year: '2018',
    course: 'Engenharia Naval · UEA',
    title:
      'Modelagem computacional para seleção preliminar de propulsores aplicada a um catamarã solar',
    author: 'Renato Allan de Souza Oliveira',
    advisors: 'Orientador: Prof. Arlindo Pires Lopes · Coorientadora: Profª. Renata da Encarnação Onety',
    detail:
      'Registro confirmado no Currículo Lattes (sem PDF público localizado no ri.uea.edu.br ou oasisbr.ibict.br).',
    statusText: 'Texto completo ainda não localizado',
    links: [
      {
        label: 'Ver referência (Lattes)',
        url: 'https://www.escavador.com/sobre/12214350/renato-allan-de-souza-oliveira'
      },
      {
        label: 'Ver referência (coorient.)',
        url: 'https://www.escavador.com/sobre/550259/renata-da-encarnacao-onety'
      }
    ]
  },
  {
    anchorId: 'pesquisa-tcc-otimizacao-2018',
    code: 'TCC. 03',
    year: '2018',
    course: 'Engenharia Industrial Elétrica · UEA',
    title:
      'Desenvolvimento de um algoritmo de previsão e otimização de desempenho de uma embarcação solar do tipo catamarã visando eficiência energética',
    author: 'Fábio Abidon Wesen',
    advisors: 'Orientador: Prof. Daniel Guzmán del Río',
    detail:
      'Trabalho de conclusão de curso registrado na base OasisBR/IBICT e no Currículo Lattes.',
    links: [
      {
        label: 'Ver no OasisBR / IBICT',
        url: 'https://www.oasisbr.ibict.br/vufind/Author/Home?author=Wesen%2C+F%C3%A1bio+Abidon'
      },
      {
        label: 'Ver referência (Lattes)',
        url: 'https://www.escavador.com/sobre/521343/daniel-guzman-del-rio'
      }
    ]
  }
];

export const SCIENTIFIC_INITIATIONS = [
  {
    anchorId: 'pesquisa-ic-comunicacao-2024',
    code: 'IC. 01',
    year: '2024',
    title: 'Avaliação de Tecnologias de Comunicação sem Fio para Embarcação Movida a Energia Solar',
    detail: 'Orientação iniciada em 2024 na UEA — Prof. Moisés Pereira Bastos.',
    linkLabel: 'Ver referência (Lattes)',
    url: 'https://www.escavador.com/sobre/6959012/moises-pereira-bastos'
  },
  {
    anchorId: 'pesquisa-ic-direcao-paic',
    code: 'IC. 02',
    year: 'PAIC',
    title: 'Análise cinemática do sistema de direção',
    detail:
      'Registro de iniciação científica no currículo de Thomas Laureano Litaiff Rodrigues Botelho (ex-capitão da Equipe Leviatã, Engenharia Mecânica EST/UEA). Título truncado no trecho público.',
    linkLabel: 'Ver referência (Lattes)',
    url: 'https://www.escavador.com/sobre/492292144/thomas-laureano-litaiff-rodrigues-botelho'
  },
  {
    anchorId: 'pesquisa-ic-catamara-2020',
    code: 'IC. 03',
    year: '2020',
    title: 'Iniciação científica sobre barco solar tipo catamarã',
    detail:
      'Orientação em Engenharia Mecânica na UEA — Prof. Eduardo Rafael Barreda del Campo (coordenador do projeto desde 2016). Título completo não exibido no trecho público.',
    linkLabel: 'Ver referência (Lattes)',
    url: 'https://www.escavador.com/sobre/503129/eduardo-rafael-barreda-del-campo'
  }
];

export const DEFAULT_ENGINEERING_VIEW = {
  label: 'Visão conjunta do Poraquê',
  contributions: {
    'mecanica-naval': {
      text: 'Prepara o casco, a propulsão, o posto do piloto e o carrinho de transporte para os testes na água e as etapas nacionais.',
      linkLabel: 'Ver setor Mecânica Naval',
      sectorId: 'mecanica-naval'
    },
    eletrica: {
      text: 'Integra captação solar, acionamentos e telemetria para registrar dados confiáveis durante toda a navegação.',
      linkLabel: 'Ver ficha: telemetria (2023)',
      href: '#pesquisa-telemetria-2023'
    },
    gestao: {
      text: 'Organiza compras, cronogramas, logística de viagem e integração do trabalho entre os setores.',
      linkLabel: 'Ver setor Gestão Estratégica',
      sectorId: 'gestao'
    }
  }
};

// Matriz de possibilidades de colaboração segundo o catálogo regular da EST/UEA
export const ENGINEERING_COURSES = [
  {
    id: 'civil',
    name: 'Engenharia Civil',
    shortName: 'Civil',
    contributions: {
      'mecanica-naval': {
        text: 'Analisar suportes e a estrutura do carrinho de transporte.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Ajudar a organizar a infraestrutura da bancada de testes.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Planejar a montagem e o transporte da embarcação.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'computacao',
    name: 'Engenharia da Computação',
    shortName: 'Computação',
    contributions: {
      'mecanica-naval': {
        text: 'Criar ferramentas para analisar dados de testes de navegação.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Desenvolver firmware, telemetria e visualização de dados.',
        linkLabel: 'Ver ficha: telemetria (2023)',
        href: '#pesquisa-telemetria-2023'
      },
      gestao: {
        text: 'Estruturar o acervo digital e o registro de resultados.',
        linkLabel: 'GitHub da equipe',
        externalUrl: 'https://github.com/eliasdopontiac/telemetria-leviata/'
      }
    }
  },
  {
    id: 'controle-automacao',
    name: 'Engenharia de Controle e Automação',
    shortName: 'Controle e Automação',
    contributions: {
      'mecanica-naval': {
        text: 'Instrumentar o leme e avaliar a resposta do sistema de direção.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Integrar sensores, comandos e rotinas de teste.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Padronizar a coleta de dados e os procedimentos de validação.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'materiais',
    name: 'Engenharia de Materiais',
    shortName: 'Materiais',
    contributions: {
      'mecanica-naval': {
        text: 'Avaliar compósitos, revestimentos e fixações do casco.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Selecionar materiais para invólucros e vedações.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Apoiar critérios de compra e durabilidade de materiais.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'producao',
    name: 'Engenharia de Produção',
    shortName: 'Produção',
    contributions: {
      'mecanica-naval': {
        text: 'Melhorar a montagem do carrinho e os processos de oficina (tema de TCC 2026 da UEA).',
        linkLabel: 'Ver ficha: TCC do carrinho',
        href: '#pesquisa-carrinho-de-transporte'
      },
      eletrica: {
        text: 'Organizar a montagem e a inspeção dos chicotes.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Planejar compras, estoques, cronogramas e logística.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'eletronica',
    name: 'Engenharia Eletrônica',
    shortName: 'Eletrônica',
    contributions: {
      'mecanica-naval': {
        text: 'Instrumentar ensaios de vibração, rotação ou direção.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Desenvolver placas, aquisição de sinais e comunicação embarcada.',
        linkLabel: 'Ver ficha: telemetria (2023)',
        href: '#pesquisa-telemetria-2023'
      },
      gestao: {
        text: 'Apoiar o controle de componentes e a rastreabilidade dos testes.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'eletrica',
    name: 'Engenharia Elétrica',
    shortName: 'Elétrica',
    contributions: {
      'mecanica-naval': {
        text: 'Colaborar na integração física do conjunto motriz e dos cabos.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Trabalhar com geração solar, baterias, distribuição e proteção.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Planejar manutenção e reposição de componentes elétricos.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'mecanica',
    name: 'Engenharia Mecânica',
    shortName: 'Mecânica',
    contributions: {
      'mecanica-naval': {
        text: 'Desenvolver transmissão, suportes e ergonomia do posto do piloto.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Projetar, em conjunto com a Elétrica, suportes e soluções de dissipação térmica.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Planejar manutenção e organizar recursos de oficina.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'naval',
    name: 'Engenharia Naval',
    shortName: 'Naval',
    contributions: {
      'mecanica-naval': {
        text: 'Trabalhar com casco, estabilidade e desempenho na água.',
        linkLabel: 'Ver ficha: propulsores (2018)',
        href: '#pesquisa-propulsores-2018'
      },
      eletrica: {
        text: 'Avaliar, em conjunto com a Elétrica, a distribuição de massa dos painéis e baterias.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Planejar a operação do barco e o cronograma dos testes na água.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  },
  {
    id: 'quimica',
    name: 'Engenharia Química',
    shortName: 'Química',
    contributions: {
      'mecanica-naval': {
        text: 'Avaliar resinas, revestimentos e degradação por exposição à água.',
        linkLabel: 'Ver Mecânica Naval',
        sectorId: 'mecanica-naval'
      },
      eletrica: {
        text: 'Colaborar na avaliação de corrosão de conectores e compatibilidade de materiais de vedação.',
        linkLabel: 'Ver Elétrica Embarcada',
        sectorId: 'eletrica'
      },
      gestao: {
        text: 'Apoiar a organização, a documentação e a destinação de insumos.',
        linkLabel: 'Ver Gestão Estratégica',
        sectorId: 'gestao'
      }
    }
  }
];

export const SPONSORS = [
  {
    name: 'Critéria Energia Solar',
    type: 'Patrocinador',
    logo: '/logos/criteria-energia.png',
    instagram: 'https://www.instagram.com/criteriaenergia/'
  },
  {
    name: 'UEA · EST',
    type: 'Instituição Sede',
    logo: '/logos/uea-est.png',
    instagram: 'https://www.instagram.com/ueaest/'
  },
  {
    name: 'BA Elétrica',
    type: 'Patrocinador',
    logo: '/logos/ba-eletrica.png',
    instagram: 'https://www.instagram.com/baeletrica/'
  },
  {
    name: 'Tintas WEG',
    type: 'Patrocinador',
    logo: '/logos/tintas-weg.png',
    instagram: 'https://www.instagram.com/wegtintas/'
  },
  {
    name: 'Juruá Estaleiro & Navegação',
    type: 'Patrocinador',
    logo: '/logos/jurua.png',
    instagram: 'https://www.instagram.com/juruaestaleiro/'
  },
  {
    name: 'I2S Equipamentos Industriais',
    type: 'Patrocinador',
    logo: '/logos/i2s.png',
    instagram: 'https://www.instagram.com/i2scomercio/'
  },
  {
    name: 'Mútua',
    type: 'Apoio Institucional',
    logo: '/logos/mutua.png',
    badge: true,
    instagram: 'https://www.instagram.com/mutua.amazonas/'
  },
  {
    name: 'TOKIO',
    type: 'Patrocinador',
    logo: '/logos/tokio.png',
    badge: true,
    instagram: 'https://www.instagram.com/tokiocomponentes/'
  }
];

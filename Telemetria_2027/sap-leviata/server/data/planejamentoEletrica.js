export const ATIVIDADES_ELETRICA = [
  {
    "id": "taiga-el-166",
    "codigo": "EL-166",
    "titulo": "Busca por organizadores de cabos para o interior da embarcação, prensa cabos e terminais de conexão",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "O objetivo desta atividade é fazer com que os fios que forem entrar na caixa de elétrica não fiquem suspensos de forma desorganizada, deixando eles fixados nas paredes internas até o ponto que eles forem se conectar (contatactora, controladora, relés). Além disso, verificar a quantidade de prensa-cabos  e de terminais que temos através do inventário e fazer um orçamento para terminais de pelo menos 100 (para os que mais estiverem faltando e mais usamos) e para prensa-cabos irá depender das atividades que serão realizadas nesse ciclo.",
    "responsavelId": "usr-el-rvrz",
    "responsaveisIds": [
      "usr-el-rvrz"
    ],
    "checklist": [
      {
        "id": "taiga-el-tarefa-167",
        "texto": "Organizadores de Cabos",
        "concluida": false
      },
      {
        "id": "taiga-el-tarefa-168",
        "texto": "Prensa-Cabos",
        "concluida": false
      },
      {
        "id": "taiga-el-tarefa-169",
        "texto": "Terminais",
        "concluida": false
      }
    ],
    "comentarios": []
  },
  {
    "id": "taiga-el-170",
    "codigo": "EL-170",
    "titulo": "Busca por DC-DC com saída ajustável",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-10",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Especificações técnicas obrigatórias: \n\n- Tensão de entrada máxima maior ou igual a 60V;\n- Potência mínima necessária deve ser calculada com base na quantidade de corrente que o DC-DC pode alimentar (Bombas, telemetria, rádio, buzina, bateria e relés), porém recomenda-se potências maiores que 240W;\n- sua saída deve alcançar a tensão de 13,8~14,6V.\n\nObs: É necessário a confecção ou a compra de um suporte para este DC-DC caso o mesma esteja com sua placa eletrônica exposta",
    "responsavelId": "usr-el-gndo",
    "responsaveisIds": [
      "usr-el-gndo",
      "usr-el-ian"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-171",
    "codigo": "EL-171",
    "titulo": "Busca por componentes para a proteção dos DC-DCs",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-10",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Dimensionamento e busca por componentes de proteção para ambos os DC-DCs (o exclusivo das ventoinhas, já disponível na sala, e o principal, com saída ajustável) como fusíveis, TVS, varistor e diodo Schotky. Para fusível, verificar porta-fusíveis.",
    "responsavelId": "usr-el-gndo",
    "responsaveisIds": [
      "usr-el-gndo"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-172",
    "codigo": "EL-172",
    "titulo": "Busca por bateria do secundário",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-10",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Montar a tabela de cargas do secundário, com corrente × horas de uso de bombas, telemetria, rádio, buzina, relés e ventoinhas. Com ela, dimensionar a capacidade da nova bateria e procurar fornecedores, dando preferência aos mais próximos de Manaus por causa do prazo de entrega.",
    "responsavelId": "usr-el-gndo",
    "responsaveisIds": [
      "usr-el-gndo"
    ],
    "checklist": [
      {
        "id": "taiga-el-tarefa-173",
        "texto": "Tabela de cargas",
        "concluida": false
      },
      {
        "id": "taiga-el-tarefa-174",
        "texto": "Dimensionamento da capacidade ",
        "concluida": false
      },
      {
        "id": "taiga-el-tarefa-175",
        "texto": "Orçamento com fornecedores",
        "concluida": false
      }
    ],
    "comentarios": []
  },
  {
    "id": "taiga-el-176",
    "codigo": "EL-176",
    "titulo": "Busca por baterias de íon-lítio e BMS",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-02-28",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Com as distribuidoras já catalogadas, procurar células de LiFepo4 com capacidade limitada a 40 Ah por célula, e um BMS separado que proteja o banco. É o item de maior custo e maior prazo de entrega do ciclo, por isso precisa começar cedo.",
    "responsavelId": "usr-el-ian",
    "responsaveisIds": [
      "usr-el-ian"
    ],
    "checklist": [
      {
        "id": "taiga-el-tarefa-177",
        "texto": "Busca por células",
        "concluida": false
      },
      {
        "id": "taiga-el-tarefa-178",
        "texto": "Busca por BMS",
        "concluida": false
      }
    ],
    "comentarios": []
  },
  {
    "id": "taiga-el-179",
    "codigo": "EL-179",
    "titulo": "Busca por chicotes de 1 a 6 vias",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Realizar a busca por mais conectores chicotes de 1 a 6 vias. O ideal é pelo menos 3 maletinhas.",
    "responsavelId": "usr-el-rvrz",
    "responsaveisIds": [
      "usr-el-rvrz"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-180",
    "codigo": "EL-180",
    "titulo": "Busca por conector Mike para o novo volante",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Procurar um conector Mike de 8 vias ou mais para a saída do novo volante. Verificar também se dá para implementar uma trava mecânica com MecNav.",
    "responsavelId": "usr-el-rvrz",
    "responsaveisIds": [
      "usr-el-rvrz"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-181",
    "codigo": "EL-181",
    "titulo": "Busca por caixas patolas, fita isolante, fios e botões (se necessários)",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Comparar com o inventário e orçar o que estiver faltando: caixas patolas, fita isolante, termorretrátil e fios e botões, estes três últimos só se houver necessidade.",
    "responsavelId": "usr-el-rvrz",
    "responsaveisIds": [
      "usr-el-rvrz"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-182",
    "codigo": "EL-182",
    "titulo": "Busca por suportes das bombas e mangueira",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-10",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Procurar ou projetar suportes definitivos para fixar as bombas, inclusive as de porão, e as caixas de float no casco.  Assim como as mangueiras para a saída de água. Alinhar com a mecnav (MCNV).",
    "responsavelId": "usr-el-rvrz",
    "responsaveisIds": [
      "usr-el-rvrz"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-183",
    "codigo": "EL-183",
    "titulo": "Busca por mostradores digitais",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2026-12-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Procurar mostradores para os parâmetros do barco e para a temperatura da controladora e do motor. Antes, definir de onde vem a temperatura: de um sensor próprio ou de um dado lido da controladora pela telemetria.",
    "responsavelId": "usr-el-cnm",
    "responsaveisIds": [
      "usr-el-cnm"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-184",
    "codigo": "EL-184",
    "titulo": "Busca por novo acelerador e dead man switch",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Levantar opções de acelerador e de dead man switch que sejam compatíveis com a controladora atual, e orçar.",
    "responsavelId": "usr-el-gndo",
    "responsaveisIds": [
      "usr-el-gndo"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-185",
    "codigo": "EL-185",
    "titulo": "Teste de funcionamento do motor",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Testar os sensores de efeito Hall do motor. Verificar com o Rubens formas de checar se entrou água no motor.",
    "responsavelId": "usr-el-ian",
    "responsaveisIds": [
      "usr-el-ian"
    ],
    "checklist": [
      {
        "id": "taiga-el-tarefa-186",
        "texto": "teste dos sensores de efeito hall",
        "concluida": false
      },
      {
        "id": "taiga-el-tarefa-187",
        "texto": "testar se entrou ou não água",
        "concluida": false
      }
    ],
    "comentarios": []
  },
  {
    "id": "taiga-el-188",
    "codigo": "EL-188",
    "titulo": "Contato com o Rairon sobre o motor de 3 kW",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2026-12-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Entrar em contato com o Rairon para saber como está o motor de 3 kW: em que situação está hoje, qual o prazo previsto e se a equipe precisa fazer alguma coisa para ele andar. Registrar a resposta nos comentários desta história, para o setor acompanhar.",
    "responsavelId": "usr-el-ian",
    "responsaveisIds": [
      "usr-el-ian"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-189",
    "codigo": "EL-189",
    "titulo": "Busca por disjuntor náutico CC",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-10",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Procurar um disjuntor náutico especificado para corrente contínua, com tensão CC nominal maior que a tensão máxima da bateria carregada.",
    "responsavelId": "usr-el-ian",
    "responsaveisIds": [
      "usr-el-ian"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-190",
    "codigo": "EL-190",
    "titulo": "Busca por ventoinhas",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-31",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "Escolher as ventoinhas pela vazão necessária e pela tensão do DC-DC dedicado. Todas precisam ser do mesmo modelo, de preferência com grau IP para ambiente úmido.",
    "responsavelId": "usr-el-rvrz",
    "responsaveisIds": [
      "usr-el-rvrz"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-191",
    "codigo": "EL-191",
    "titulo": "Busca de uma nova contactora de 48V 200A",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-14",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "",
    "responsavelId": "usr-el-ian",
    "responsaveisIds": [
      "usr-el-ian"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-192",
    "codigo": "EL-192",
    "titulo": "Estudar a Telemetria da embarcação",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-01-25",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "",
    "responsavelId": "usr-el-cnm",
    "responsaveisIds": [
      "usr-el-cnm"
    ],
    "checklist": [],
    "comentarios": []
  },
  {
    "id": "taiga-el-193",
    "codigo": "EL-193",
    "titulo": "Fazer orçamento e ordem de compra de itens levantados pelos membros, além de ferro de solda e multímetros",
    "setorId": "eletrica",
    "subsetor": "",
    "visibilidade": "setor",
    "setoresCompartilhados": [],
    "status": "a_fazer",
    "prazo": "2027-02-03",
    "prioridade": "media",
    "caminhoCritico": false,
    "dependeDe": [],
    "descricao": "",
    "responsavelId": "usr-el-rafael",
    "responsaveisIds": [
      "usr-el-rafael",
      "usr-el-kamylly"
    ],
    "checklist": [],
    "comentarios": []
  }
];

# Guia de mudanças do SAP Leviatã

O SAP Leviatã é o portal interno da equipe para acompanhar atividades, consultar o calendário, registrar decisões em atas e acompanhar compras. O protótipo usa dados fictícios salvos no navegador e permite simular perfis. Este guia descreve a próxima versão do portal.

## Identidade visual e navegação

- Usar o site institucional da Equipe Leviatã como referência para o logo, a tipografia, o azul royal (`#024ED7`), o fundo claro (`#F4F7FC`) e o laranja (`#FF6705`) nas ações de destaque.
- Levar a navegação principal para o cabeçalho no desktop. Posicionar o logo à esquerda, os links **Início**, **Atividades**, **Calendário**, **Atas**, **Compras** e **Estoque** no centro e o perfil à direita. O perfil exibe nome, setor, subsetor e cargo.
- Agrupar os links em um menu compacto no celular. Os filtros de cada tela ficam junto ao conteúdo, como os filtros de prazo no quadro de atividades.
- Aproveitar a largura liberada pela barra lateral para o quadro de atividades e o calendário. Dar espaço aos títulos, aos prazos e às ações de cada registro.

## Página inicial do membro

1. Mostrar o nome do membro e seu vínculo na equipe. Exemplo — **Marketing › Produção Audiovisual · Membro**.
2. Colocar **Minhas atividades** e **Próximos compromissos** no primeiro bloco. Mostrar o responsável, o prazo e o status quando se aplicarem.
3. Mostrar abaixo os encaminhamentos de atas, os bloqueios por materiais e as compras que o membro pode acompanhar.
4. Exibir ações de criação, publicação e aprovação conforme as permissões da conta. Mostrar o fluxo de solicitação formal na tela de Compras.

## Setores, subsetores e cargos

Cada subsetor pertence a um setor. O cadastro vincula a conta ao cargo e, quando houver vínculo setorial, ao setor e ao subsetor. Em **Marketing**, os subsetores são **Design e Identidade Visual** e **Produção Audiovisual**. **Telemetria** pertence à **Elétrica Embarcada** e **Estruturas** à **Mecânica Naval**.

| Informação | O que define |
| --- | --- |
| Conta individual | Quem entrou e quem realizou cada operação. |
| Setor | O vínculo de trabalho e o escopo de acesso aos registros setoriais. |
| Subsetor | O contexto inicial de trabalho e, quando previsto pelas regras, a visibilidade de registros específicos. |
| Cargo | As ações permitidas sobre os registros aos quais a conta tem acesso. |

O login usa a conta individual. O servidor carrega os vínculos cadastrados e aplica as permissões. No perfil de Membro, a interface abre com foco no próprio subsetor.

### Os quatro cargos

| Cargo | Responsabilidade |
| --- | --- |
| Membro | Executa as atividades do próprio setor e subsetor. |
| Gerente | Apoia a gestão do próprio setor e assume, em formação para a liderança, funções próximas às do Líder. |
| Líder | Responde pela gestão do próprio setor e acompanha o andamento dos seus subsetores. |
| Capitão | Lidera a equipe inteira e acompanha o projeto como um todo. |

### Permissões para atividades e atas

| Ação | Quem pode executar |
| --- | --- |
| Atribuir ou reatribuir, registrar a entrega, encerrar e reabrir uma atividade | Líder e Gerente, dentro do seu escopo de atuação. |
| Consultar atividades, atas e demais registros de todos os setores e alterar prazos de atividades | Capitão. |
| Registrar uma ata de reunião setorial | Líder e Gerente do setor. O registro é imediato. |
| Redigir e enviar uma ata de compra para validação | Líder e Gerente, dentro do seu escopo de atuação. |
| Validar uma ata de compra | Financeiro e Capitão. A ata de compra fica validada após os dois registros. |

Membros atribuídos executam suas etapas e registram o progresso no checklist. A entrega formal, o encerramento e a reabertura ficam a cargo do Líder ou Gerente. A validação de uma ata de compra é uma ação distinta da aprovação da despesa.

### Diretoria

A Diretoria reúne o Capitão, os Gerentes e os Líderes dos setores para discutir o andamento geral do projeto. No portal, ela funciona como uma área compartilhada para pautas, atas e acompanhamento das decisões da Diretoria. O vínculo com o setor e o subsetor de origem continua identificando a atuação de cada Gerente ou Líder.

O painel da Diretoria deve reunir informações compartilhadas para acompanhamento do projeto. O acesso a registros internos de outros setores depende de uma regra específica de visibilidade.

1. **Sugerir pauta.** Qualquer Líder, Gerente ou o Capitão pode incluir um assunto com título e um resumo do que precisa ser discutido ou decidido. O portal registra autoria, data e setor de origem quando houver. A sugestão aparece na fila da Diretoria assim que for salva.
2. **Montar a reunião.** A agenda oferece a pauta fixa **Apresentação dos setores**, com uma caixa por setor cadastrado. Quem organiza marca apenas os setores que apresentarão naquela reunião. Cada seleção cria um item na agenda para o setor discutir o andamento das atividades, próximos prazos, bloqueios e decisões que precisa da Diretoria. O organizador define a ordem dessas apresentações e dos assuntos avulsos. Os assuntos avulsos adiados continuam na fila.
3. **Registrar a decisão.** Ao discutir o assunto, a Diretoria registra a decisão na ata da reunião. Se houver trabalho a executar, o encaminhamento ganha responsável e prazo e pode ser vinculado a uma atividade do setor.

O Capitão, os Líderes e os Gerentes podem trabalhar nas pautas e decisões da Diretoria e receber encaminhamentos como responsáveis. Um encaminhamento atribuído ao Capitão mantém seu vínculo com a Diretoria. Quando houver trabalho de um setor, a Diretoria pode vinculá-lo à atividade correspondente. O backend deve aplicar essas permissões e preservar a autoria e o histórico ao mudar a reunião, o responsável, o prazo, o status ou o desfecho.

A seleção de setores fica salva por reunião. Os setores desmarcados ficam fora da agenda daquela reunião e podem ser selecionados nas próximas. A equipe pode abrir os cartões vinculados à apresentação conforme suas permissões. A ata registra as decisões e os encaminhamentos dos setores que efetivamente apresentaram.

**Proposta para a visibilidade dentro do setor.** Permitir registros compartilhados com o setor inteiro e registros exclusivos de um subsetor. Por exemplo, um cronograma do Marketing pode ser compartilhado com os dois subsetores, enquanto uma ata interna da Produção Audiovisual pode ficar restrita a esse subsetor. A equipe precisa validar essa regra antes de aplicá-la aos dados reais.

### Mapa de montagem do Poraquê

A aba **Montagem** abre com a **vista superior do Poraquê inteiro**, derivada do modelo existente. As regiões são identificadas no desenho. Ao tocar na área da caixa elétrica ou do volante, a vista amplia e centraliza a região escolhida, mantendo a orientação da embarcação. Os pontos do conjunto aparecem em detalhe. O botão **Ver embarcação inteira** retorna à visão geral. [Modelo do Poraquê no site da equipe](../site-equipe/public/poraque.glb)

No celular, a lista de regiões oferece o mesmo acesso por toque. Ao focar uma região, os detalhes aparecem abaixo do desenho. No computador, podem aparecer ao lado. A transição respeita a preferência por movimento reduzido.

O controle **Opacidade das placas** revela os cascos sob as placas solares. Líderes, Gerentes e Capitão podem adicionar pinos. Em **Adicionar pino**, a pessoa toca ou clica na posição, confere a marca de prévia, dá um nome ao conjunto e pode vincular uma atividade. Em **Reposicionar**, o mapa mantém o nome e os vínculos do pino. O servidor salva a posição, verifica a versão e registra a alteração no histórico.

Ao selecionar um ponto, o membro vê **o que precisa estar pronto antes da montagem**, o que já foi confirmado, quais atividades ou materiais faltam, quem está responsável e o próximo prazo. Cada ponto aponta para os cartões e entregas compartilhadas já registrados. O responsável atualiza a atividade no quadro e o mapa reflete a mudança. Desenhos, fotos de conferência ou documentos podem ser ligados ao item conforme o recurso de arquivos estiver disponível.

| Estado no mapa | Significado |
| --- | --- |
| A conferir | Os pré-requisitos ainda precisam ser confirmados pelos setores envolvidos. |
| Pendente ou bloqueado | Uma atividade, peça ou definição ainda falta. A tela identifica a pendência e o responsável quando houver. |
| Pronto para montagem | Os pré-requisitos registrados foram cumpridos e alguém autorizado confirmou a preparação. |
| Montado | A equipe registrou a montagem, com data e responsável. |

Começar pela **caixa elétrica** e pelo **volante**. Para a caixa, a Mecânica Naval acompanha a medição e a fabricação, e a Elétrica acompanha os requisitos de passagem e fixação de cabos. Para o volante, o cartão da Elétrica sobre o conector já pede alinhamento com a Mecânica sobre a trava. Os responsáveis confirmam quais atividades realmente liberam cada montagem antes de cadastrar os vínculos. Depois, incluir convés, propulsão, bombas e outros conjuntos conforme o planejamento.

O mapa oferece filtros por setor e estado e mostra os bloqueios antes dos itens prontos. O Capitão usa a visão geral para revisar a preparação e definir datas de teste. A confirmação de um conjunto no mapa registra a preparação ou a montagem daquele ponto.

**Critério de aceite.** Ao abrir o mapa no celular, um líder consegue ampliar a região da caixa elétrica, identificar o conjunto bloqueado, abrir a atividade que o impede de avançar e voltar à vista superior inteira. Um conjunto sem confirmação permanece a conferir. A mudança de estado fica no histórico.

### Visão do Projeto do Capitão

Incluir **Visão do Projeto** no menu do Capitão, no desktop e no celular. A página reúne o andamento de todos os setores e permite abrir o resumo de cada setor e de seus subsetores.

- **Próximos marcos.** Mostrar testes e entregas com data, responsável e situação.
- **Andamento por setor.** Mostrar atividades em andamento, concluídas, atrasadas e bloqueadas, com opção de consultar por subsetor.
- **Bloqueios e dependências.** Destacar pendências que podem atrasar um marco, com o responsável e o próximo passo quando registrado.
- **Decisões da Diretoria.** Mostrar encaminhamentos que afetam o projeto, com prazo e responsável. A abertura da ata segue as permissões do registro.

O Capitão pode abrir os resumos e os registros detalhados de todos os setores. Na visão do projeto, pode alterar o prazo de uma atividade e registrar o motivo. A alteração atualiza o cronograma e os painéis vinculados.

## Atividades entre setores técnicos

Permitir que **Mecânica Naval** e **Elétrica Embarcada** vinculem suas atividades a uma entrega compartilhada. Cada atividade tem um setor responsável, pode ser atribuída a um subsetor e indica de quais etapas depende. A entrega reúne os requisitos, os arquivos autorizados e o andamento das atividades vinculadas.

### Exemplo da caixa elétrica

| Etapa | Responsável | Resultado esperado |
| --- | --- | --- |
| Informar os limites da embarcação | Mecânica Naval | Compartilhar o espaço disponível e os pontos de fixação. |
| Informar os requisitos dos componentes | Elétrica Embarcada | Compartilhar as dimensões dos itens e o espaço necessário para montagem e passagem dos cabos. |
| Dimensionar a caixa | Mecânica Naval e Elétrica Embarcada | Conferir juntos se o desenho respeita os limites da embarcação e comporta os componentes. Atribuir um responsável pelo fechamento do desenho. |
| Fabricar a caixa | Mecânica Naval | Fabricar conforme o desenho validado e sinalizar quando a peça estiver pronta para montagem. |
| Montar os componentes | Elétrica Embarcada | Montar os itens após o recebimento da caixa e registrar o resultado. |

Cada setor atualiza as atividades sob sua responsabilidade. Os dois acompanham o status e os materiais compartilhados na entrega. Se o desenho ainda estiver em validação, a fabricação indica essa dependência. Se a caixa ainda não tiver sido entregue, a montagem mostra o que falta e qual setor é responsável pela etapa anterior.

O acesso entre setores vale para a entrega compartilhada e os registros explicitamente vinculados e liberados nela. O vínculo não concede acesso ao restante do quadro, das atas ou das compras do outro setor. A **Visão do Projeto** mostra o andamento e os bloqueios dessa entrega para o Capitão.

## Cronograma e painéis do SAP Leviatã

OpenProject, ClickUp e Asana são referências de design para funcionalidades desenvolvidas no SAP Leviatã. As atividades, datas, dependências e permissões serão registradas no banco do portal e consultadas pela própria API. O quadro, a lista, o cronograma e os painéis exibem diferentes visões dos mesmos registros.

- **OpenProject — cronograma.** Mostrar atividades como barras entre as datas de início e fim, com setas entre etapas dependentes e marcos como testes e entregas. Permitir agrupar por setor ou por entrega compartilhada. [Referência de Gantt](https://www.openproject.org/docs/user-guide/gantt-chart/)
- **ClickUp — painéis.** No painel de Líderes e Gerentes, mostrar próximas entregas, atrasos e bloqueios por subsetor. Na **Visão do Projeto**, mostrar a situação de cada setor e os marcos em risco. Cada indicador abre os registros que compõem o total, conforme as permissões da conta. [Referência de dashboards](https://clickup.com/features/dashboards)
- **Asana — colaboração.** Exibir a mesma entrega compartilhada nos quadros dos setores envolvidos. A atualização de uma etapa aparece nas visões autorizadas, com o responsável e a situação da dependência. [Referência de colaboração entre projetos](https://help.asana.com/s/article/different-types-of-tasks?language=en_US)

No cenário da caixa elétrica, o cronograma mostra que a montagem depende da fabricação. Se a nova previsão da fabricação comprometer a montagem a tempo do teste na água, a **Visão do Projeto** mostra o marco em risco e a etapa responsável pelo atraso.

## Etapas, comentários e mensagens

### Editar uma atividade

O detalhe da atividade oferece a ação **Editar atividade** para quem tem essa permissão. A atribuição do responsável é feita por Líder ou Gerente. O Capitão pode alterar prazos em todos os setores. O quadro, a lista, o cronograma e os painéis passam a mostrar a atualização. O checklist, os comentários e os vínculos da atividade permanecem associados ao mesmo registro.

O campo **Responsável** é um seletor pesquisável de membros cadastrados e elegíveis para a atividade. Em uma atividade setorial, o seletor usa o setor e o subsetor quando aplicável. Em uma entrega compartilhada, a seleção considera o setor responsável pela etapa. O portal salva o identificador da conta selecionada e a API valida a atribuição ao criar ou editar a atividade. O cadastro de uma nova pessoa é feito no cadastro de membros.

### Painel por atividade para Líderes e Gerentes

Ao abrir uma atividade pelo quadro ou pela lista, o Líder e o Gerente podem acessar seu painel individual. O painel reúne os dados da atividade selecionada para acompanhar a execução e decidir o próximo passo.

- **Situação e prazo.** Mostrar status, responsável, setor, subsetor, prazo e indicação de atraso, quando houver.
- **Progresso do checklist.** Mostrar etapas concluídas e pendentes, responsáveis e próximos prazos. Exemplo **2 de 4 etapas concluídas**.
- **Bloqueios e dependências.** Mostrar o que impede o avanço, incluindo uma etapa de outro setor ou um material indisponível, e indicar o responsável pela resolução quando cadastrado.
- **Histórico.** Mostrar comentários recentes e alterações de status, prazo e responsável, com autoria e data.

O painel acompanha os dados da própria atividade e respeita o acesso setorial. Em uma entrega compartilhada, os dois setores veem as dependências e os registros explicitamente liberados. As ações de editar, reatribuir ou alterar prazos aparecem conforme as permissões de cada cargo.

### Checklist de cada atividade

Cada atividade tem um checklist ordenado. Quem tem permissão para editar a atividade pode adicionar, renomear e reordenar etapas. Membros atribuídos podem marcar o progresso da execução. Uma etapa pode ter responsável e prazo próprios quando necessário. A atividade mostra o progresso, como **2 de 4 etapas concluídas**, e registra quem marcou cada etapa e quando.

Uma etapa que precisa de prazo no cronograma, responsável de outro setor ou dependência de outra atividade pode virar uma atividade vinculada à mesma entrega. Líder ou Gerente confere as etapas e dependências antes de registrar a entrega e encerrar a atividade. Se houver correções, pode reabri-la e registrar o motivo.

### Comentários na atividade

Os comentários ficam no histórico da atividade, com autor e data. Servem para registrar dúvidas, decisões, evidências e atualizações ligadas à execução. Em uma atividade compartilhada, os setores envolvidos podem participar conforme suas permissões. Menções a pessoas notificam apenas quem já tem acesso ao registro.

### Conversas por entrega compartilhada

O portal prevê conversas em grupo vinculadas a uma entrega compartilhada. Cada conversa mostra seus participantes e indica mensagens novas. Uma mensagem pode apontar para uma atividade para facilitar a consulta. O acesso ao registro vinculado continua sujeito às permissões do portal. Quando uma conversa define um prazo, uma decisão ou um novo passo, a informação deve ser registrada na atividade para aparecer no histórico e nos painéis correspondentes.

**Exemplo da caixa elétrica.** Na atividade **Fabricar a caixa**, Mecânica pode marcar *cortar as peças*, *montar a caixa* e *conferir as dimensões*. A Elétrica registra no comentário da atividade compartilhada a medida que precisa ser conferida. Quando a fabricação terminar, os dois setores podem combinar a entrega por mensagem. A conclusão da fabricação é registrada na atividade para atualizar a dependência da montagem no cronograma.

## Estoque por setor

A seção **Estoque** abre no setor vinculado à conta e permite filtrar por subsetor. Cada um dos quatro setores mantém seu inventário no próprio SAP Leviatã.

| Setor | Exemplos de itens |
| --- | --- |
| Mecânica Naval | Chapas, fixadores, ferramentas e componentes da embarcação. |
| Elétrica Embarcada | Cabos, conectores, sensores, módulos e instrumentos de medição. |
| Marketing | Câmeras, microfones, tripés, banners e materiais de divulgação. |
| Gestão Estratégica | Material de escritório, itens para eventos e materiais de apoio logístico. |

- **Cadastro de itens.** Nome, categoria, unidade, localização e setor responsável, com subsetor quando aplicável. Para consumíveis, mostrar saldo e nível mínimo quando definido. Para itens reutilizáveis, acompanhar disponibilidade e empréstimos.
- **Movimentações.** Registrar entradas, retiradas, devoluções, transferências e ajustes com data, quantidade, responsável e motivo. Vincular a movimentação à compra ou à atividade quando houver relação. Em recebimentos parciais, contar somente o que foi recebido e evitar duplicação se o registro for reenviado.
- **Reservas e empréstimos.** Reservar material para uma atividade e indicar quem retirou um equipamento e quando deve devolver. O saldo disponível para novas retiradas considera o que já está reservado ou emprestado.
- **Transferências entre setores.** Registrar a saída no estoque de origem e a entrada no destino como uma única operação. Compartilhar o comprovante da transferência com os setores envolvidos, conforme as permissões.
- **Acompanhamento.** Mostrar no painel do setor itens abaixo do mínimo, devoluções atrasadas e atividades aguardando material. A Capitania acompanha os bloqueios de material que afetam marcos do projeto.

## Reuniões setoriais e disponibilidade

No **Calendário**, Líderes e Gerentes podem marcar reuniões do próprio setor. Ao criar uma reunião, o organizador escolhe o setor, o subsetor quando aplicável e os participantes cadastrados. O convite inclui pauta, data, horário, duração e local ou link. Os convidados podem confirmar, recusar ou indicar que ainda precisam confirmar. A ata setorial fica disponível ao ser registrada e pode ser vinculada ao evento.

Cada pessoa registra a própria disponibilidade semanal e pode adicionar exceções para datas específicas. Na seção **Disponibilidade do setor**, Líderes e Gerentes consultam os horários de cada membro do próprio setor, com filtro por subsetor e período. Essa consulta fica disponível diretamente no Calendário, inclusive antes de criar um convite.

A grade acadêmica do portal usa aulas de **50 minutos**, dentro da faixa de **07h30 a 21h20** no horário de Manaus. O cadastro de cada semestre deve informar os horários exatos de início, fim e intervalos. [Horários acadêmicos no plano de backend](./Plano-Backend.md#horários-acadêmicos-e-disponibilidade)

Ao montar o convite, o calendário compara a disponibilidade declarada com os compromissos já marcados e destaca os horários em que todos os convidados podem participar. Horários sem informação aparecem como **Disponibilidade não informada**. Se houver conflito, o organizador vê quem está indisponível e pode ajustar os convidados, a duração ou o horário.

A consulta mostra apenas os horários livres ou ocupados para o agendamento, sem exibir o motivo da indisponibilidade. A criação, a remarcação e o cancelamento da reunião geram avisos aos convidados e atualizam o evento no calendário de quem tem acesso.

## Aba Membros para Líderes e Gerentes

Exibir **Membros** no menu de Líderes e Gerentes. A aba lista as pessoas vinculadas ao próprio setor, com busca por nome e filtros por subsetor e cargo. Cada pessoa tem uma ficha com seu vínculo, atividades atribuídas, próximos prazos e disponibilidade semanal. A lista facilita encontrar quem está trabalhando em cada entrega e quem tem horário para participar de uma reunião.

A ficha usa os mesmos dados de atividades e disponibilidade do Calendário. Ao marcar uma reunião, o calendário compara os horários dos convidados. A consulta da disponibilidade na ficha mostra os horários livres, ocupados ou não informados e preserva a privacidade do motivo. Alterações de cargo, setor e acesso dependem das permissões de gestão de contas.

## Avisos, histórico e gestão de membros

- **Avisos da atividade.** Notificar Líderes e Gerentes responsáveis e os membros atribuídos à atividade sobre atribuições, mudanças de prazo, bloqueios, registro de entrega, encerramento e reabertura. O aviso aponta para a atividade e informa o que mudou.
- **Histórico de decisões.** Registrar autoria, data e motivo de mudanças relevantes. Em alterações de prazo, manter o prazo anterior e o novo. Registrar também entregas, encerramentos, reaberturas e cada uma das duas validações das atas de compra.
- **Entrada, saída e troca de função.** Usar contas individuais para cadastro, mudanças de setor, subsetor e cargo e encerramento de acesso. Atualizar as permissões quando o vínculo mudar e preservar a autoria das ações anteriores quando uma conta for desativada.

### Decisões pendentes

- Definir quem, dentro do Financeiro, fica autorizado a validar atas de compra e como o portal publica a versão validada.
- Definir quem aprova despesas e registra recebimentos.
- Definir quais informações setoriais entram no painel compartilhado da Diretoria.
- Definir quais eventos do calendário, como datas acadêmicas da UEA, podem ser compartilhados com toda a equipe.
- Confirmar a lista de subsetores e quem mantém os vínculos das contas atualizados.
- Definir quem pode abrir uma entrega compartilhada e incluir atividades ou anexos nela.
- Definir quem pode iniciar conversas em grupo e incluir participantes em uma entrega compartilhada.
- Definir quais cargos podem cadastrar itens, registrar movimentações, ajustar saldos e autorizar transferências ou empréstimos.

## Implementação

1. Usar os perfis fictícios para validar a navegação e a hierarquia das informações. Incluir exemplos dos quatro cargos, da visão da Diretoria e da **Visão do Projeto** do Capitão.
2. Integrar o login individual à API e persistir cargos e vínculos com setores, subsetores e Diretoria. Validar que cada subsetor cadastrado pertence ao setor correspondente.
3. Aplicar as permissões no servidor em cada consulta e operação, incluindo anexos e exportações. Listagens, buscas e totais devem considerar apenas os registros autorizados. Registrar as operações com a identidade da sessão.
4. Validar as permissões em ambiente de teste antes de carregar dados reais. Aplicar as mesmas regras de acesso aos registros do portal e aos seus anexos.

## Critérios de aceite

- No desktop, as entradas principais, incluindo **Estoque**, ficam no cabeçalho. No celular, ficam acessíveis pelo menu compacto.
- Depois do login, a página inicial mostra o vínculo da conta e abre no contexto do subsetor cadastrado.
- Uma conta do Marketing recebe apenas registros, contagens, resultados de busca e arquivos autorizados para seu vínculo. Registros restritos de outro setor ficam inacessíveis.
- Se a visibilidade por subsetor for aprovada, validar com duas contas do Marketing que ambas acessam um registro compartilhado com o setor e que apenas o subsetor autorizado acessa seu registro exclusivo.
- O Capitão e os Gerentes e Líderes de setores diferentes acessam as mesmas pautas e atas da Diretoria. Cada um pode sugerir uma pauta, e o organizador consegue incluí-la na reunião sem perder a autoria.
- A Diretoria atribui um encaminhamento ao Capitão. Ele consulta o prazo e atualiza o andamento. A mudança aparece para os participantes e fica no histórico com sua autoria.
- O organizador marca apenas Elétrica e Mecânica Naval em uma reunião. A agenda mostra as duas apresentações e os assuntos avulsos selecionados. Uma reunião posterior pode ter outra seleção, e a primeira continua com sua agenda registrada.
- O Capitão acessa **Visão do Projeto** no desktop e no celular e consegue identificar os próximos marcos, os bloqueios e os encaminhamentos e consultar o andamento de cada setor e subsetor.
- Mecânica Naval e Elétrica Embarcada conseguem acompanhar a entrega da caixa elétrica. Cada setor atualiza suas próprias etapas, e ambos veem quando a fabricação libera a montagem. Essa colaboração dá acesso somente ao conteúdo compartilhado da entrega.
- Uma mudança de prazo na fabricação da caixa aparece no quadro e no cronograma. Se a mudança ameaçar o teste na água, o painel do Capitão identifica o marco em risco e a dependência que o afeta.
- Ao marcar uma etapa como concluída, o progresso do checklist é atualizado e o registro identifica quem fez a alteração. A atividade preserva seus comentários ao mudar de status.
- Uma atividade salva pode ser editada conforme as permissões da conta. O campo de responsável aceita somente membros cadastrados e elegíveis, tanto na criação quanto na edição. As alterações aparecem nas demais visões da atividade.
- Um Líder ou Gerente consegue abrir o painel de uma atividade autorizada pelo quadro ou pela lista. O painel mostra o progresso do checklist, os prazos, os bloqueios e o histórico dessa atividade. A atualização de uma etapa é refletida no painel.
- Uma conversa compartilhada só é acessível aos seus participantes. Um link enviado na conversa só abre a atividade para quem já tem permissão de consulta.
- Cada um dos quatro setores tem seu próprio inventário. Uma conta acessa os itens e as movimentações autorizados para seu vínculo, e uma transferência atualiza uma única vez os estoques de origem e destino.
- Uma compra só pode ser aprovada por uma conta com essa permissão no escopo da compra, e a aprovação registra a identidade dessa conta.
- A API permite atribuir, entregar, encerrar e reabrir atividades somente a Líderes e Gerentes no escopo autorizado. O Capitão consulta registros de todos os setores e consegue alterar prazos.
- Uma ata de reunião setorial aparece imediatamente para os perfis autorizados após o registro. Uma ata de compra permanece pendente até receber as validações do Financeiro e do Capitão.
- Ao mudar o prazo de uma atividade, o histórico conserva a data anterior, a nova, o autor, a data da alteração e o motivo. O aviso chega aos Líderes e Gerentes responsáveis e aos membros atribuídos.
- Uma mudança de setor ou cargo atualiza o acesso da conta. A desativação encerra o acesso e mantém a autoria dos registros anteriores.
- Um Líder ou Gerente seleciona participantes cadastrados, compara seus horários e marca uma reunião do setor. O calendário distingue conflito de falta de informação. Ao remarcar ou cancelar a reunião, os convidados recebem um aviso e o evento é atualizado em suas agendas.
- Líderes e Gerentes podem consultar a disponibilidade individual de cada membro do próprio setor pelo Calendário, filtrando por subsetor e período. A consulta individual segue o vínculo setorial e mostra os horários sem expor o motivo da indisponibilidade.
- Líderes e Gerentes conseguem abrir a aba **Membros**, filtrar o próprio setor por subsetor ou cargo e consultar as atividades, os prazos e a disponibilidade de uma pessoa vinculada ao setor.

O desenho da API e as integrações previstas estão na [Proposta do SAP Leviatã](./Proposta-SAP-Leviata.md).

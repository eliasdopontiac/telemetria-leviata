# SAP Leviatã — proposta de portal interno

Leviatã UEA · Ciclo 2027 · Proposta para discussão

Propomos testar um portal para acompanhar prazos, registrar decisões e identificar quais testes dependem de materiais ainda pendentes. A coordenação escolheria um setor piloto e um teste do Poraquê para avaliar se o portal reduz o retrabalho da equipe.

## O que cada pessoa poderá fazer

| Área | Uso previsto no piloto |
| --- | --- |
| Atividades | Membros executam as tarefas atribuídas. Líderes e Gerentes atribuem, registram a entrega, encerram e reabrem atividades. O Capitão consulta todos os setores e pode alterar prazos. |
| Calendário | A coordenação cadastra as datas acadêmicas da UEA. As pessoas informam sua disponibilidade, e Líderes e Gerentes consultam os horários de cada membro do próprio setor para planejar reuniões. O setor acompanha conflitos com provas, recessos, testes e entregas. |
| Reuniões e atas | Líderes e Gerentes registram as atas de reuniões setoriais com as decisões e os encaminhamentos. O registro fica disponível imediatamente conforme a visibilidade da ata. A equipe pode gerar um PDF para arquivamento. |
| Compras | O membro registra uma compra simples ou inicia uma solicitação formal. O vínculo com uma tarefa ou um teste é opcional e ajuda a mostrar quais entregas estão bloqueadas. |
| Coordenação | O painel reúne prazos por setor, compras aguardando aprovação e atividades que podem atrasar o próximo teste. |

## Como registrar uma compra

Líderes e Gerentes redigem as atas de compra dentro do seu escopo. A ata só fica validada após as validações do Financeiro e do Capitão. O registro e a aprovação da despesa seguem as regras de compras.

| Modalidade | Quando usar | O que registrar |
| --- | --- | --- |
| Fluxo formal | Solicitação de compra conforme as regras da equipe e da verba utilizada. | Registrar as cotações e a aprovação conforme as regras aplicáveis. Emitir ordem numerada quando exigida e registrar quantidades recebidas se houver entrega parcial. |

A coordenação define as aprovações conforme as regras da verba utilizada. O mesmo membro pode acumular funções quando as regras permitirem, e o portal registra quem solicitou, aprovou e recebeu. Atividades e compras podem ser abertas diretamente. A ata pode ser vinculada quando houver uma decisão a consultar.

## Exemplo de uso em um teste do Poraquê

Ao marcar um teste, a equipe identifica uma semana de provas e ajusta a data.

Se o teste depender de dez conectores comprados com verba que exige aprovação, a elétrica vincula o pedido à atividade. Quando chegam seis, o portal mostra os quatro pendentes e o teste que depende deles.

## Estoque e orçamento por setor

O escopo inclui o fluxo do pedido ao recebimento e o controle de estoque por setor, com movimentações, reservas e empréstimos. Os detalhes do inventário estão no [guia de mudanças](./guia-de-mudancas.md#estoque-por-setor). O orçamento por setor fica para um próximo ciclo.

## Implantação e avaliação do piloto

A Leviatã estima de 20 a 40 membros e poucos acessos diários. Propomos iniciar com a coordenação e um setor, usando dados de teste até validar os acessos e a recuperação dos registros.

**Nenhum dado confirmado pode se perder.** A entrada em produção depende da conferência da migração e de um teste de recuperação que inclua registros, históricos, versões de documentos e anexos originais. [Requisito de preservação dos dados](./Plano-Backend.md#requisito-de-preservação-dos-dados)

### Front-end primeiro

O portal React usa a API para autenticação, atividades e consulta de membros. As telas com integração pendente permanecem identificadas no portal.

A API gerencia as atividades e o cronograma no banco do SAP. O arquivamento de documentos no Drive está previsto na etapa de atas.

### Identidade visual e animações

O SAP seguirá a identidade do site institucional da Leviatã. O front-end reaproveitará a paleta de azul-escuro com destaques em azul-claro e laranja, a tipografia Plus Jakarta Sans e Instrument Serif e os padrões de ícones, botões e cartões que servirem às telas de gestão. A navegação e os formulários serão testados em celular e computador. [Estilos do site institucional](../site-equipe/src/index.css)

As animações podem usar o Motion, já presente no site. No portal, elas ajudam a indicar mudanças na interface, como abrir o detalhe de um cartão, alternar entre mês e semana no calendário ou confirmar o registro de uma compra. As transições serão breves e respeitarão a preferência do dispositivo por movimento reduzido. [Referência de movimento no site](../site-equipe/src/App.jsx)

### Organização do código

O [plano de backend](./Plano-Backend.md) detalha o contrato da API, a migração dos dados reais e os critérios para validar as entregas.

Estrutura proposta para o projeto em `Telemetria_2027/sap-leviata/`.

```text
sap-leviata/
  web/
    src/features/          # Atividades, calendário, reuniões e compras
    src/components/        # Componentes visuais reutilizáveis
    src/services/          # Serviços usados pelas telas para consultar a API
  api/
    src/modules/           # Acesso, atividades, calendário, reuniões e compras
    src/integrations/      # Cliente do Google Drive para arquivos
    db/migrations/         # Alterações no esquema do PostgreSQL
```

1. **Conectar o front-end à API.** O portal usa a sessão e os registros retornados pelo servidor.
2. **Conectar a API em Node.js e Express.** As mesmas funções passam a chamar rotas como `GET /api/atividades?setor=eletrica` e `POST /api/atas/:id/publicar`. A API verifica login e permissões. O PostgreSQL guarda os cartões, os vínculos entre atividades, as datas e as referências aos arquivos.
3. **Arquivar documentos pelo servidor.** A publicação da ata é registrada no SAP. Quando a equipe solicitar o arquivamento, o servidor salva o PDF na pasta autorizada do Google Drive da equipe. O portal registra o identificador do arquivo e permite retomar um envio pendente sem criar outra ata.
4. **Validar o fluxo em ambiente de teste.** Abrir o calendário, criar um cartão a partir de uma ata, publicar o PDF e registrar uma compra com entrega parcial. Conferir também o acesso de membros de setores diferentes e o que a tela informa quando um serviço externo falha.

### Onde ficam os dados e quanto pode custar

O portal em React e a API em Node.js podem rodar no Vercel. A equipe deve confirmar a elegibilidade do plano e medir o uso. Se já houver uma Raspberry Pi 3 disponível, a equipe pode testar a hospedagem local e avaliar energia, internet e manutenção. [Plano Hobby do Vercel](https://vercel.com/docs/plans/hobby)

O Google Drive da equipe guarda os PDFs, cotações e comprovantes. O PostgreSQL guarda as atividades, rascunhos, permissões, aprovações e referências aos arquivos. Antes de contratar serviços, a coordenação deve confirmar a conta do Drive e cotar o banco com backups. [Permissões do Drive](https://developers.google.com/workspace/drive/api/guides/about-shareddrives)

### Cronograma proposto

Estimativa inicial de seis semanas, sujeita à disponibilidade dos desenvolvedores e à liberação dos acessos pela equipe.

| Período | Entrega e responsável pela validação |
| --- | --- |
| Semana 1 | Desenvolvimento monta a base visual do portal a partir do site institucional. A coordenação define permissões e regras de compra para os cenários do protótipo. |
| Semanas 2 e 3 | Validar quadro, calendário de prazos e mapa anual com dados do servidor. Ajustar os fluxos em celular e computador. |
| Semanas 4 e 5 | Desenvolvimento configura login e banco, conecta as atividades à API do portal, testa o arquivamento no Google Drive e valida a compra formal com aprovação e entrega parcial. |
| Semana 6 | O setor usa o portal em uma atividade real. A equipe compara o esforço de registro com o processo atual e testa a restauração de um backup. |

### Critérios para ampliar o acesso

A equipe deve conseguir registrar uma compra pequena em uma única tela e identificar, pelo quadro, quais testes aguardam material. Nas compras formais, a coordenação deve conseguir consultar o histórico e verificar quem aprovou e o que ainda falta receber. A equipe verifica se repetir uma operação interrompida preserva um único registro e usa o retorno do setor piloto para retirar campos e etapas que geraram retrabalho antes de ampliar o acesso.

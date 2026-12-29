# SAP Leviatã — proposta de portal interno

Leviatã UEA · Ciclo 2027 · Proposta para discussão

Propomos testar um portal para acompanhar prazos, registrar decisões e identificar quais testes dependem de materiais ainda pendentes. A coordenação escolheria um setor piloto e um teste do Poraquê para avaliar se o portal reduz o retrabalho da equipe.

## O que cada pessoa poderá fazer

| Área | Uso previsto no piloto |
| --- | --- |
| Atividades | Membros executam as tarefas atribuídas. Líderes e Gerentes atribuem, registram a entrega, encerram e reabrem atividades. O Capitão consulta todos os setores e pode alterar prazos. |
| Calendário | A coordenação cadastra as datas acadêmicas da UEA. As pessoas informam sua disponibilidade, e Líderes e Gerentes consultam os horários de cada membro do próprio setor para planejar reuniões. O setor acompanha conflitos com provas, recessos, testes e entregas. |
| Reuniões e atas | Líderes e Gerentes redigem as atas com as decisões e os encaminhamentos. O Financeiro e o Capitão registram as duas validações necessárias. A equipe pode gerar um PDF para prestação de contas ou arquivamento quando precisar. |
| Compras | O membro registra uma compra simples ou inicia uma solicitação formal. O vínculo com uma tarefa ou um teste é opcional e ajuda a mostrar quais entregas estão bloqueadas. |
| Coordenação | O painel reúne prazos por setor, compras aguardando aprovação e atividades que podem atrasar o próximo teste. |

## Como registrar uma compra

Líderes e Gerentes redigem as atas de compra dentro do seu escopo. A ata só fica validada após as validações do Financeiro e do Capitão. O registro e a aprovação da despesa seguem as regras de compras.

| Modalidade | Quando usar | O que registrar |
| --- | --- | --- |
| Registro rápido | Compra pequena ou urgente dentro das regras da equipe e da verba utilizada. | Item, valor e responsável. Anexar o comprovante quando exigido e vincular à atividade se isso ajudar o setor. |
| Fluxo formal | Compra acima do limite definido pela coordenação ou sujeita às regras da UEA, de um edital ou de um patrocinador. | Registrar as cotações e a aprovação conforme as regras aplicáveis. Emitir ordem numerada quando exigida e registrar quantidades recebidas se houver entrega parcial. |

Antes do piloto, a coordenação define quais despesas podem seguir pelo registro rápido e quais exigem aprovação. Uma urgência segue as condições da verba usada. O mesmo membro pode acumular funções quando as regras permitirem, e o portal registra quem solicitou, aprovou e recebeu. Atividades e compras podem ser abertas diretamente. A ata pode ser vinculada quando houver uma decisão a consultar.

## Exemplo de uso em um teste do Poraquê

Ao marcar um teste, a equipe identifica uma semana de provas e ajusta a data. Se a elétrica precisar comprar fita isolante dentro do limite combinado, o membro registra a compra diretamente.

Se o teste depender de dez conectores comprados com verba que exige aprovação, a elétrica vincula o pedido à atividade. Quando chegam seis, o portal mostra os quatro pendentes e o teste que depende deles.

## Estoque e orçamento por setor

O escopo inclui o fluxo do pedido ao recebimento e o controle de estoque por setor, com movimentações, reservas e empréstimos. Os detalhes do inventário estão no [guia de mudanças](./guia-de-mudancas.md#estoque-por-setor). O orçamento por setor fica para um próximo ciclo.

## Implantação e avaliação do piloto

A Leviatã estima de 20 a 40 membros e poucos acessos diários. Propomos iniciar com a coordenação e um setor, usando dados de teste até validar os acessos e a recuperação dos registros.

### Front-end primeiro

A primeira entrega será um protótipo navegável em React com dados fictícios. O setor piloto poderá abrir o calendário, identificar um conflito entre um teste e uma semana de provas, consultar suas atividades, conferir o encaminhamento de uma ata e registrar uma compra pequena em uma única tela. O teste deve mostrar onde o fluxo pode perder campos ou cliques antes da integração.

As telas chamarão funções como `listarAtividades` e `publicarAta`. No protótipo, essas funções usam os dados de demonstração. Depois da validação, passam a chamar a API do portal. A API gerencia as atividades e o cronograma no banco do SAP e arquiva as atas publicadas no Google Drive. As referências para o desenvolvimento do cronograma e dos painéis estão no [guia de mudanças](./guia-de-mudancas.md#cronograma-e-painéis-do-sap-leviatã).

### Identidade visual e animações

O SAP seguirá a identidade do site institucional da Leviatã. O front-end reaproveitará a paleta de azul-escuro com destaques em azul-claro e laranja, a tipografia Plus Jakarta Sans e Instrument Serif e os padrões de ícones, botões e cartões que servirem às telas de gestão. A navegação e os formulários serão testados em celular e computador. [Estilos do site institucional](../site-equipe/src/index.css)

As animações podem usar o Motion, já presente no site. No portal, elas ajudam a indicar mudanças na interface, como abrir o detalhe de um cartão, alternar entre mês e semana no calendário ou confirmar o registro de uma compra. As transições serão breves e respeitarão a preferência do dispositivo por movimento reduzido. [Referência de movimento no site](../site-equipe/src/App.jsx)

### Organização do código

Estrutura proposta para o projeto em `Telemetria_2027/sap-leviata/`.

```text
sap-leviata/
  web/
    src/features/          # Atividades, calendário, reuniões e compras
    src/components/        # Componentes visuais reutilizáveis
    src/services/          # Funções usadas pelas telas e dados de demonstração
  api/
    src/modules/           # Acesso, atividades, calendário, reuniões e compras
    src/integrations/      # Cliente do Google Drive para arquivos
    db/migrations/         # Alterações no esquema do PostgreSQL
```

1. **Montar o front-end em React, TypeScript e Vite.** Começar pelos componentes compartilhados e pelas telas do fluxo piloto. As funções em `web/src/services/` retornam dados fictícios no formato que as telas vão consumir.
2. **Conectar a API em Node.js e Express.** As mesmas funções passam a chamar rotas como `GET /api/atividades?setor=eletrica` e `POST /api/atas/:id/publicar`. A API verifica login e permissões. O PostgreSQL guarda os cartões, os vínculos entre atividades, as datas e as referências aos arquivos.
3. **Arquivar documentos pelo servidor.** O cliente do Drive arquiva o PDF da ata na pasta autorizada. As credenciais ficam no servidor. O portal confirma a publicação quando recebe o identificador do arquivo e permite retomar um envio pendente sem criar outra ata.
4. **Validar o fluxo em ambiente de teste.** Abrir o calendário, criar um cartão a partir de uma ata, publicar o PDF e registrar uma compra com entrega parcial. Conferir também o acesso de membros de setores diferentes e o que a tela informa quando um serviço externo falha.

### Onde ficam os dados e quanto pode custar

O portal em React e a API em Node.js podem rodar no Vercel. A equipe deve confirmar a elegibilidade do plano e medir o uso. Se já houver uma Raspberry Pi 3 disponível, a equipe pode testar a hospedagem local e avaliar energia, internet e manutenção. [Plano Hobby do Vercel](https://vercel.com/docs/plans/hobby)

O Google Drive da equipe guarda os PDFs, cotações e comprovantes. O PostgreSQL guarda as atividades, rascunhos, permissões, aprovações e referências aos arquivos. Antes de contratar serviços, a coordenação deve confirmar a conta do Drive e cotar o banco com backups. [Permissões do Drive](https://developers.google.com/workspace/drive/api/guides/about-shareddrives)

### Cronograma proposto

Estimativa inicial de seis semanas, sujeita à disponibilidade dos desenvolvedores e à liberação dos acessos pela equipe.

| Período | Entrega e responsável pela validação |
| --- | --- |
| Semana 1 | Desenvolvimento monta a base visual do portal a partir do site institucional. A coordenação define permissões e regras de compra para os cenários do protótipo. |
| Semanas 2 e 3 | O setor testa o protótipo com dados fictícios, incluindo quadro, calendário, atas e compra rápida. Desenvolvimento ajusta os fluxos e as animações após o teste em celular e computador. |
| Semanas 4 e 5 | Desenvolvimento configura login e banco, conecta as atividades à API do portal, testa o arquivamento no Google Drive e valida a compra formal com aprovação e entrega parcial. |
| Semana 6 | O setor usa o portal em uma atividade real. A equipe compara o esforço de registro com o processo atual e testa a restauração de um backup. |

### Critérios para ampliar o acesso

A equipe deve conseguir registrar uma compra pequena em uma única tela e identificar, pelo quadro, quais testes aguardam material. Nas compras formais, a coordenação deve conseguir consultar o histórico e verificar quem aprovou e o que ainda falta receber. A equipe verifica se repetir uma operação interrompida preserva um único registro e usa o retorno do setor piloto para retirar campos e etapas que geraram retrabalho antes de ampliar o acesso.

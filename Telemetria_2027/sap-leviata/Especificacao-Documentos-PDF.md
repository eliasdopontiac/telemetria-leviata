# Documentos PDF do SAP Leviatã

O SAP gera PDFs para consultar, compartilhar ou arquivar o conteúdo de um registro em uma data específica. A equipe continua editando atividades, atas e compras pelo portal. O Drive da equipe recebe os arquivos que precisarem ser arquivados.

## Documentos gerados

| Documento | Quando gerar | Conteúdo |
| --- | --- | --- |
| **Ata de reunião** | A partir de uma ata registrada, quando alguém autorizado solicitar o PDF. | Código da ata, título, data, setor, local ou modalidade quando informados, participantes, responsável pelo registro, pauta, decisões e encaminhamentos. Cada encaminhamento traz responsável, prazo e código da atividade vinculada quando houver. |
| **Ata de compra** | A versão para arquivamento fica disponível após as validações do Financeiro e do Capitão. | Código da ata, setor, justificativa da compra, itens e quantidades, cotações vinculadas e valor, quando registrados. Incluir nome, função e data de cada validação. Mostrar o código da solicitação ou da ordem associada quando houver. |
| **Ordem de compra** | Depois da aprovação da despesa e da emissão da ordem, quando o processo exigir esse documento. | Número da ordem, data de emissão, setor, fornecedor, descrição, quantidade e unidade dos itens, valor unitário e total, prazo de entrega quando acordado e referência à cotação aprovada. |

A validação de uma ata de compra é uma decisão sobre a ata. A aprovação da despesa é um registro separado. O PDF mostra cada uma com seu nome e situação. Uma prévia exportada antes da validação, se for necessária, deve aparecer com a marca **Rascunho** em todas as páginas.

Notas fiscais, cupons, cotações e recibos do fornecedor entram como **anexos originais**. Uma entrega parcial atualiza o recebimento no SAP. A ordem arquivada continua mostrando as quantidades originalmente autorizadas.

## Modelo visual

- **Página A4 em retrato**, logotipo da Leviatã, nome do documento, código e versão no cabeçalho. Usar azul-escuro para títulos e azul-claro nos destaques, com texto legível em impressão em preto e branco.
- **Corpo pesquisável e selecionável**, com data em dia/mês/ano e valores em reais. Em atas, separar decisões dos encaminhamentos. Nas ordens, repetir o cabeçalho da tabela quando os itens passarem de uma página.
- **Rodapé com código, versão e numeração de páginas.** A data da reunião ou da emissão aparece no corpo. A data de geração do arquivo aparece separadamente. Usar o código do documento também no nome do arquivo, como `ATA-2027-014-v01.pdf`.
- **Dados adequados ao destinatário.** Exibir nomes e funções quando forem parte do registro. Evitar e-mails dos membros, comentários internos e listas de usuários do portal. Uma ordem destinada ao fornecedor reúne os dados necessários à execução do pedido.

## Geração, versões e Drive

1. **Gerar e baixar.** O servidor verifica se a pessoa pode consultar e exportar o registro, valida sua situação e gera o arquivo com base na versão registrada no PostgreSQL. O portal pode baixar o PDF mesmo quando o Drive estiver indisponível.
2. **Arquivar no Drive.** Para cada modelo, configurar uma pasta autorizada da equipe. Ao arquivar, salvar no banco o tipo de documento, código, versão, data de geração, autor da ação, situação e ID do arquivo no Drive. Só disponibilizar o arquivo conforme a visibilidade do registro e as permissões da pasta.
3. **Corrigir um documento.** Uma correção no conteúdo já emitido gera uma nova versão e preserva as anteriores para consulta. Se mudar o conteúdo de uma ata de compra validada, a nova versão segue o fluxo de validação antes de ser arquivada como definitiva. A mesma versão conserva o mesmo arquivo em novas tentativas de envio ao Drive.

**O documento emitido precisa ser recuperável na versão exata em que foi gerado.** Conservar o PDF, os anexos originais, o histórico de versões e o vínculo com o registro da ata ou da compra. Se a gravação no Drive falhar, manter a cópia durável para reenvio. Se um arquivo arquivado desaparecer ou mudar no Drive, sinalizar a divergência e disponibilizar a recuperação pela cópia de segurança. O portal só confirma o arquivamento após verificar o arquivo. [Requisito de preservação dos dados](./Plano-Backend.md#requisito-de-preservação-dos-dados)

## Validação do primeiro modelo

Começar com a **ata de reunião**, usando um exemplo de revisão da caixa elétrica do Poraquê. Conferir um encaminhamento vinculado a uma atividade, uma ata com várias páginas, acentos em nomes e títulos, impressão em preto e branco, acesso por perfil e reenvio após falha no Drive. A ata de compra e a ordem entram junto com a etapa de compras formais.

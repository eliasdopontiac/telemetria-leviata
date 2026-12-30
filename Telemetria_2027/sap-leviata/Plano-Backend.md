# Plano de backend do Portal Leviatã

O primeiro objetivo é permitir que Rafael, Kamylly e Felipe trabalhem sobre os mesmos dados em celulares e computadores diferentes. O primeiro recorte inclui login, permissões, atividades e os prazos que alimentam o Kanban, o Início e o mapa anual (Gantt). A primeira versão de backend e hospedagem roda **na Vercel**; uma eventual migração para servidor Linux/Raspberry Pi fica apenas como opção futura, sem acoplar o piloto a disco local.

## Requisito de preservação dos dados

**Nenhum dado confirmado pelo Portal Leviatã pode se perder.** A regra vale para registros, históricos, responsáveis, prazos, vínculos, versões de documentos e anexos originais. Também vale durante a migração, uma atualização do sistema, uma falha do Drive e a troca de gestão da equipe.

| Situação | O que deve ser preservado e como verificar |
| --- | --- |
| **Migração** | Inventariar e copiar as fontes antes da carga, incluindo os dados salvos em cada navegador com registros válidos. Conciliar IDs, campos, prazos, responsáveis e vínculos. Cada registro deve constar como importado, preservado no arquivo original ou pendente de resolução. Um item pendente impede a troca definitiva para a base nova. As fontes ficam disponíveis para recuperação. |
| **Gravação e edição** | Confirmar operações só depois da gravação durável. Uma mudança que envolva vários registros deve ser concluída inteira ou revertida. Preservar o histórico de alterações. Se houver conflito de edição ou falha no envio, manter a edição para revisão e nova tentativa. |
| **Documentos e anexos** | Manter os arquivos originais, as versões emitidas e seus vínculos com atas e compras. Se o Drive falhar, manter o arquivo em armazenamento durável externo (Object Storage) e o envio como pendente. Confirmar o arquivamento após verificar o arquivo armazenado. |
| **Recuperação** | Configurar backups do PostgreSQL gerenciado com recuperação até um ponto no tempo (PITR) e cópias verificadas de PDFs e anexos em armazenamento independente do ambiente de produção. Guardar um inventário que relacione registros, versões e arquivos. Testar a recuperação dos vínculos e a integridade dos arquivos, além da abertura do portal. |

**Critérios separados por etapa** (para não travar a Entrega 1–2):
- **Entrega 1–2 (Atividades e prazos):** PostgreSQL gerenciado com PITR/backups automatizados, transações ACID, versionamento otimista (`versao`), exclusão lógica (`excluida_em`), `audit_logs` e relatório de reconciliação da carga inicial.
- **Entrega 3–4 (Atas, Compras e PDFs):** Object Storage durável independente do filesystem efêmero da Vercel e do Drive, reenvio idempotente com reuso do ID no Drive e teste de restauração de arquivos + vínculos.

A perda aceitável para uma operação confirmada é **zero**. Antes de usar dados reais, a equipe deve verificar se a hospedagem e o armazenamento escolhidos conseguem preservar as gravações confirmadas nos cenários de falha do piloto.

## Arquitetura (Vercel primeiro)

- **Interface existente.** Manter o React e o Vite na estrutura atual. Migrar as chamadas de `src/services/sapService.js` para HTTP por módulo, mantendo a assinatura das funções consumidas pelas telas onde fizer sentido. O portal exige sessão e usa os registros retornados pela API.
- **API na Vercel.** Criar `api/` com Node.js LTS, Express e TypeScript sob a **mesma origem** do portal (`vercel.json` + rota `/api/*`). Manter rotas, autorização, regras de negócio e acesso ao banco no mesmo serviço. [Express no Vercel](https://vercel.com/docs/frameworks/backend/express)
- **Sessão segura e stateless.** Como funções serverless da Vercel não compartilham memória (`MemoryStore`), as sessões devem ser persistidas no PostgreSQL e entregues via cookie `HttpOnly; Secure; SameSite=Lax`, com expiração e revogação no servidor.
- **PostgreSQL gerenciado.** Fonte oficial de atividades, datas, responsáveis, dependências, atas, aprovações, permissões e auditoria. Usar serviço gerenciado (ex.: Neon ou Supabase) com backups automatizados e PITR ativos. Usar migrações versionadas e restrições de integridade.
- **Object Storage durável + Google Drive da equipe.** Na Vercel o disco local é efêmero, então a cópia durável de PDFs, cotações e comprovantes antes/independentemente do Drive fica em Object Storage externo (ex.: Vercel Blob ou Cloudflare R2). O Google Drive compartilhado da equipe recebe o arquivamento final em pastas autorizadas. O portal guarda o identificador do arquivo, o hash e o estado do arquivamento. As credenciais ficam exclusivamente no servidor. [Drive compartilhado](https://developers.google.com/workspace/drive/api/guides/about-shareddrives)

```text
sap-leviata/
  vercel.json                 # Security headers (CSP, HSTS, etc.) e rewrite /api/* -> /api/index
  src/services/               # Serviços HTTP consumidos pelo React
  api/
    index.ts                  # Único entrypoint serverless (1 function no plano Hobby)
  server/
    src/app.ts                # Express, middlewares de segurança, rotas e erros
    src/modules/              # Acesso, atividades, calendário, atas e compras
    src/integrations/drive/   # Arquivamento e reenvio idempotente (etapa posterior)
    db/migrations/            # Esquema, RLS e integridade dos dados
    scripts/                  # Prévia, importação, migrações e convites
```

## Primeira entrega

| Entidade | Dados e regras iniciais |
| --- | --- |
| Membros e setores | Identidade de login, vínculo ativo, setor, subsetor (`""` permitido para gestão geral do setor), cargo e `dataNascimento` (usada nos aniversários automáticos do calendário). |
| Ciclos e atividades | Ciclo, identificador estável, código, título, descrição, `frente`, setor, subsetor, visibilidade, status, prioridade, `caminhoCritico`, `inicio` opcional, `prazo`, `resultado`, `linkResultado`, `resultadoAtualizadoPor`, `resultadoAtualizadoEm`, `versao` e `excluidaEm` (soft delete). Usar `DATE` para prazos civis e `TIMESTAMPTZ` para auditoria. |
| Responsáveis, checklist e comentários | Relações por ID com suporte a vários responsáveis e flag `responsaveisTodos` (*Todos do setor*). Checklist preserva texto, ordem, conclusão, responsável, prazo e autoria. Comentários preservam autor, data e texto (sem módulo de chat). |
| Dependências | Relação entre duas atividades (`depende_de`), validada contra autodependência e ciclos, mais `dependenciaNota` para dependências externas (ex.: `"Regulamento"`, `"Dados Elétrica"`). Compartilhamento explícito para atividades que ligam setores. |
| Auditoria e ciclo de vida | Registrar autor, data, ação e alteração relevante (`entrega`, `encerramento`, `reabertura` com motivo obrigatório ao reabrir, prazo, status, responsáveis, resultado e exclusão lógica). Edições concorrentes usam `versao` e retornam `409 Conflict` para revisão. |

### Contrato inicial da API

| Rota | Uso |
| --- | --- |
| `GET /api/me` | Retorna identidade, vínculo, cargo e permissões da sessão. |
| `GET /api/atividades` | Lista atividades do ciclo/setor para Kanban, Lista e Mapa anual (Gantt), com filtros de setor, subsetor, prioridade, caminho crítico, prazo, status e busca. O servidor filtra a visibilidade antes de responder. Como cada setor tem dezenas de atividades por ciclo, o quadro/Gantt carrega o conjunto completo do ciclo (com teto seguro); paginação fica reservada para auditoria, atas e compras antigas. |
| `GET /api/atividades/:id` | Abre detalhes da atividade, incluindo responsáveis, checklist, comentários, dependências, resultado e histórico que o membro pode consultar. |
| `POST /api/atividades` | Cria atividade no setor autorizado com dados validados. |
| `PATCH /api/atividades/:id` | Atualiza apenas os campos permitidos para o cargo/vínculo. Exige `versao` para evitar sobrescrever silenciosamente outra edição. |
| `DELETE /api/atividades/:id` | Exclusão lógica (`excluidaEm`) com auditoria e limpeza de vínculos ativos. |
| `PATCH /api/atividades/:id/resultado` | Registra `resultado` e `linkResultado` (validado para `http://` ou `https://`) por qualquer membro autorizado a consultar a atividade. |
| `POST /api/atividades/:id/ciclo` | Ações explícitas de `entrega`, `encerramento` e `reabertura` (com `motivo` obrigatório ao reabrir). |
| `POST/PATCH/DELETE /api/atividades/:id/checklist` | Gerencia itens de checklist preservando ordem e autoria da conclusão. |
| `POST/DELETE /api/atividades/:id/comentarios` | Adiciona ou remove comentários na atividade (exclusão permitida ao autor ou à gestão do setor/Capitão). |
| `GET /api/painel/prazos` | Retorna contagem e fila de atividades atrasadas ou a vencer nos próximos 7 dias para o **Início**. |
| `GET /api/painel/gantt?ano=2027` | Retorna os 6 indicadores do topo (`total`, `concluidas`, `emAndamento`, `caminhoCritico`, `atrasadas`, `progressoMedio`) e as linhas do mapa anual no formato de planilha (**4 semanas por mês**, `S1–S48`) com filtros de setor/subsetor. |

Os painéis usam a mesma base de atividades do Kanban e do cronograma. O calendário lista compromissos e agrega os prazos das atividades visíveis. Um prazo editado aparece em todas as visões sem duplicar registros.

### Acesso

Usar **autenticação própria** (sem dependência de Google OAuth): login individual com **e-mail + senha (`scrypt` com salt aleatório)**, **convite único com validade de 72h** (hash SHA-256 no banco), **bloqueio temporário após 5 falhas seguidas (15 min)** e sessão persistida no PostgreSQL (cookie `HttpOnly; Secure; SameSite=Lax`). A API determina o cargo e o escopo pelo vínculo no banco — nunca por valor enviado pelo cliente. Validar cada leitura e escrita com RLS real (`SET LOCAL ROLE portal_app`, sem `BYPASSRLS`), inclusive acessos diretos por ID e consultas de resumo. O perfil ativo é determinado pela sessão do servidor.

Líder e Gerente gerenciam o setor autorizado. O Capitão consulta todos os setores, pode corrigir prazos conforme o guia e é responsável por definir e alterar as datas dos testes. A futura API de agenda deve reservar essas ações ao Capitão. O cronograma exibe marcos a partir de datas explicitamente registradas. O acesso entre setores se limita aos registros explicitamente compartilhados. Para os dados reais já levantados:
- **Elétrica Embarcada:** `Rafael` (`Líder`), `Kamylly` (`Gerente`), `Rosangel Valentina`, `Gustavo Nunes`, `Ian Lopes` e `Caroline Nunes` (`Membro`). Resta confirmar os e-mails de login reais de cada um.
- **Mecânica Naval:** `Felipe` (`Líder`, sem Gerente cadastrado), `Geovanna`, `Anandrea`, `Emanuelle`, `Paulo` e `Françoar` (`Membro`). [Guia de permissões do Portal](./guia-de-mudancas.md)

## Auditoria e controles de segurança (11 pontos na Vercel)

| # | Controle | Como será aplicado na versão com backend na Vercel |
| --- | --- | --- |
| 1 | **RLS (Row-Level Security)** | Ativar RLS no PostgreSQL por `setor_id`, `subsetor`, `visibilidade` e `setores_compartilhados`, somado à checagem na API (defesa em profundidade). O navegador nunca acessa o banco diretamente. |
| 2 | **Rate limit** | Regras `rate_limit` no Vercel WAF para `/api/auth/*` (proteção contra força bruta) e `/api/*`, com retorno `429 Too Many Requests`. |
| 3 | **MFA** | Autenticação própria com senha forte (`scrypt`), bloqueio após 5 falhas (15 min) e convite único com expiração de 72h; suporte a 2FA/TOTP opcional previsto para perfis de gestão (`Capitão`, `Líder`, `Gerente`, `Financeiro`). |
| 4 | **Secret management** | Vercel Environment Variables separadas por ambiente (`Preview` / `Production`). Proibir segredos em variáveis `VITE_*`. Dumps brutos (`eliasdopontiac-eletrica-leviata-*.json`) bloqueados no `.gitignore` e no `.vercelignore`. |
| 5 | **Input validation** | Validação estrita no servidor com `Zod` em `body`, `query` e `params`, limite de tamanho do payload (`100kb`), checagem de URL (`http://`/`https://`) e validação de tipo/tamanho em uploads. |
| 6 | **Queries parametrizadas** | 100% consultas parametrizadas (`$1, $2` ou ORM como Drizzle/Prisma). Proibição de concatenar entrada do usuário em SQL. |
| 7 | **Security headers** | Configurados em `vercel.json`: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` e `Permissions-Policy`. |
| 8 | **Dependency scan** | `npm audit` no pipeline de CI e alertas automáticos de vulnerabilidade (Dependabot) no front-end e em `api/`. |
| 9 | **Audit logs** | Tabela `audit_logs` append-only no PostgreSQL com `ator_id`, `acao`, `entidade`, `entidade_id`, `diff`, `ip`, `user_agent` e `criado_em`. |
| 10 | **WAF** | Vercel Firewall ativo (proteção DDoS automática em todos os planos + regras customizadas para bloquear métodos/caminhos indevidos e bots abusivos em `/api/*`). |
| 11 | **Backups automatizados** | PostgreSQL gerenciado com PITR e snapshots diários + Object Storage durável independente para PDFs/anexos + simulação periódica de restauração. |

## Migração dos dados

1. Fazer uma prévia da carga inicial com os **18 cartões planejados e 10 subtarefas da Elétrica**, mais as **41 atividades de Mecânica Naval**. Usar os registros já reunidos no projeto. Listar contas/e-mails reais a confirmar e registros que seriam excluídos por serem exemplos. Preservar prazos, status e referências à origem.
2. Usar chaves estáveis por origem e registro (`taiga-el-166`, `nv-com-01`, etc.). Uma nova execução insere apenas o que falta e relata divergências com registros já editados no portal.
3. Se houver alterações feitas apenas no navegador, exportar os registros de cada perfil autorizado e reconciliar com a carga antes de definir o banco como referência oficial.
4. Manter os arquivos brutos usados no levantamento fora do Git e do deploy (`.gitignore` + `.vercelignore`). Antes de disponibilizar o portal com dados reais, remover essas atividades do bundle estático do navegador e confirmar que uma visita sem sessão não recebe dados reais.

## Horários acadêmicos e disponibilidade

A referência informada para a UEA é de **50 minutos por aula**, com horários entre **07h30 e 21h20**, no horário de Manaus. A agenda deve usar a grade de início e fim de cada bloco do semestre, incluindo intervalos. A faixa diária e a duração da aula, por si só, deixam os horários exatos dos intervalos em aberto.

O membro pode registrar os blocos em que tem aula e acrescentar exceções para datas específicas. Ao propor uma reunião ou um teste, o portal verifica se o intervalo se sobrepõe às aulas, aos compromissos e às exceções dos convidados. O organizador vê a disponibilidade, com **Livre**, **Ocupado** ou **Não informado**. Um horário sem aula cadastrada só aparece como livre se houver disponibilidade registrada.

## Histórico dos testes

Só o Capitão pode agendar, remarcar ou cancelar um teste. O teste mantém o mesmo identificador e os vínculos com suas atividades, atas e documentos durante todo o ciclo.

| Ação | O que aparece no calendário | O que fica salvo no histórico |
| --- | --- | --- |
| Agendar | Teste na data e no horário definidos pelo Capitão. | Primeira data, horário, local se informados, autor e momento do registro. |
| Remarcar | Teste na nova data. O detalhe identifica que houve remarcação. | Data e horário anteriores, novos valores, autor, momento da alteração e motivo. |
| Cancelar | O teste sai da lista de próximos compromissos ativos. O registro continua consultável como **Cancelado**. | Última data e horário planejados, status anterior, autor, momento do cancelamento e motivo. |

A API grava a mudança e a nova entrada de histórico na mesma transação do PostgreSQL. O autor vem da sessão e cada entrada é adicionada sem sobrescrever as anteriores. O cronograma usa a data vigente dos testes agendados. As atividades vinculadas conservam seus prazos próprios até serem alteradas explicitamente.

**Teste de aceite.** Agendar um teste, remarcar duas vezes e cancelar. Reabrir o registro em outro dispositivo e conferir todas as datas, os motivos, a autoria e os vínculos. Uma tentativa de alteração por outro cargo deve ser recusada. Uma falha entre a atualização do teste e a gravação do histórico deve reverter a operação inteira.

## Sequência de desenvolvimento

| Entrega | Critério para seguir |
| --- | --- |
| 1. Banco, segurança base e acesso | Configurar PostgreSQL gerenciado (com RLS e backup/PITR), variáveis de ambiente na Vercel, rate limit/WAF, `audit_logs` e login por convite com MFA. Demonstrar que um perfil acessa seu setor e que um ID de outro setor é recusado sem compartilhamento. |
| 2. Dados e atividades | Carregar os dois setores em teste. Editar um prazo em um dispositivo e ver a mudança em outro, no Kanban, no Início, no Calendário e no mapa anual (Gantt). Repetir a importação sem duplicar registros e testar conflito de edição (`409`). |
| 3. Calendário, reuniões e atas | Persistir compromissos, presença, encaminhamentos e vínculo opcional com atividades. Publicar uma ata interna e testar geração/arquivamento de PDF com Object Storage durável. |
| 4. Compras e estoque | Implementar solicitação formal e validar aprovações, ordem numerada quando exigida, recebimentos parciais e movimentações em transações com chaves de idempotência para evitar duplicidade. |
| 5. Operação do piloto | Definir responsáveis por acesso, hospedagem e recuperação. Simular falha após confirmar alterações recentes e restaurar em ambiente de teste. Comparar registros, versões de PDFs, anexos e vínculos com o inventário anterior à falha. |

Na etapa do Drive, separar a publicação interna da situação do arquivo. Se o envio falhar, mostrar `arquivamento pendente` e reaproveitar o mesmo ID do arquivo em uma nova tentativa. [Envio de arquivos e reutilização de IDs no Drive](https://developers.google.com/workspace/drive/api/guides/manage-uploads#use_a_pre-generated_id_to_upload_files)

Os campos, os critérios de emissão e o modelo visual de cada documento estão na [especificação dos PDFs](./Especificacao-Documentos-PDF.md).

## Decisões para o piloto

- Confirmar as contas de login (e-mails reais) de Rafael, Kamylly, Felipe e dos demais membros da Elétrica e Mecânica Naval.
- Escolher o provedor de PostgreSQL gerenciado na Vercel (ex.: Neon ou Supabase), o provedor de Object Storage (ex.: Vercel Blob ou Cloudflare R2) e quem administra os acessos.
- Usar uma entrega conjunta (ex.: caixa elétrica) como teste de aceitação, validando que a mudança de prazo aparece corretamente para os dois setores autorizados.

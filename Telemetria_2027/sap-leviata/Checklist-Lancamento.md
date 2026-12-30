# Revisão de lançamento do SAP Leviatã

Revisão de 29/12/2026. O portal está publicado no Vercel. A recomendação é liberar primeiro um **piloto de atividades e prazos** para Elétrica e Mecânica Naval, após validar a entrada dos membros, o isolamento entre setores e a recuperação do banco. O lançamento com compras, atas, estoque e diretoria depende das APIs desses módulos.

## Verificações concluídas

| Verificação | Resultado |
| --- | --- |
| Deploy do Vercel | Projeto `portal-leviata` com deploy de produção marcado como `Ready`. O endereço principal respondeu com HTTP 200. [Portal](https://portal-leviata.vercel.app) |
| API em produção | `/api/health` respondeu 200 e informou banco conectado. `/api/me` e `/api/atividades` responderam 401 sem sessão. As respostas dessas rotas incluíam `Cache-Control: no-store`. |
| Arquivos públicos | O JavaScript principal e o do login não continham os marcadores verificados de modo demo, compra rápida ou dos arquivos de carga. Isso foi uma verificação pontual desses dois arquivos. |
| PostgreSQL configurado no ambiente local | A consulta somente leitura confirmou três migrações aplicadas, RLS habilitada em atividades e a role `portal_app` disponível e sem `BYPASSRLS`. A consulta conferiu a configuração da role. O teste com usuários reais pela API permanece pendente. |
| Planejamentos | O banco consultado contém 18 atividades ativas da Elétrica e 41 da Mecânica Naval, todas com prazo. Na Mecânica Naval, 20 estão sem responsável individual ou atribuição para todos. |
| Contas iniciais | Rafael está cadastrado como Líder da Elétrica, Kamylly como Gerente da Elétrica e Felipe como Líder de Mecânica Naval. As três contas estão ativas no cadastro e ainda aguardam ativação de senha. |
| Build e dependências | Build do React, checagem de tipos da API e prévia da carga concluídos. O `npm audit` reportou zero vulnerabilidades conhecidas nas dependências analisadas. |

## O que falta para liberar o piloto de atividades

Cada item deve ter uma evidência registrada antes de ampliar o acesso.

| Item | Critério de aceite |
| --- | --- |
| 1. Confirmar o escopo | Coordenação aprova que o piloto cobre atividades, mapa anual, calendário de prazos e consulta de membros. Os módulos sem API aparecem como pendentes no portal. |
| 2. Validar o ambiente | Confirmar que o deploy de produção usa a instância de banco esperada. Configurar um preview com banco separado para testes que criam ou alteram registros. [Ambientes do Vercel](https://vercel.com/docs/deployments/environments) |
| 3. Identificar a versão | Registrar a revisão do Git ou o artefato associado ao deploy, o domínio oficial e a versão anterior pronta para reversão. |
| 4. Ativar os três perfis | Confirmar o e-mail institucional ou autorizado de Rafael, Kamylly e Felipe. Emitir os convites e validar a entrada individual pelo celular. |
| 5. Confirmar acessos de apoio | Identificar quem fará testes como membro e Capitão e rever quais contas de Desenvolvedor realmente precisam de acesso global. |
| 6. Testar ciclo de acesso | Testar convite expirado ou já usado, troca de senha, saída e recuperação de conta. Definir quem revoga o acesso de um membro e como sessões antigas são encerradas. |
| 7. Validar escopo por setor | Rafael e Kamylly consultam o que lhes foi liberado na Elétrica. Felipe consulta a Mecânica Naval. Testar também um registro compartilhado e um registro restrito, incluindo acessos por link direto. |
| 8. Validar ações por cargo | Confirmar que membro, líder, gerente e Capitão conseguem executar somente as ações previstas no guia. Incluir alteração de prazo, responsáveis, status, checklist e resultado. |
| 9. Validar sessão em produção | Em HTTPS, conferir os atributos do cookie de sessão e repetir o teste de acesso sem sessão para detalhes de atividades, membros e painéis. |
| 10. Validar proteção de login | O código tem bloqueio temporário por conta após falhas. Conferir limite por origem no ambiente de produção e registrar a decisão sobre MFA para perfis privilegiados. |
| 11. Conferir a carga inicial | Comparar referências, títulos, prazos, subtarefas e responsáveis com o material aprovado da Elétrica e Mecânica Naval. Os totais de 18 e 41 são o ponto de partida da conferência. |
| 12. Reconciliar registros locais | Inventariar registros reais ainda salvos em navegadores do protótipo. Exportar e conciliar divergências antes de dar a migração como concluída. |
| 13. Revisar as atividades sem responsável | Classificar as 20 de Mecânica Naval como atribuídas, a definir ou compartilhadas, conforme Felipe confirmar. Priorizar as que estão no caminho crítico ou próximas do vencimento. |
| 14. Definir a regra de backup | Confirmar frequência, janela de recuperação, responsável e armazenamento do PostgreSQL. Verificar que dados confirmados podem ser recuperados nos cenários de falha exigidos pelo plano de backend. |
| 15. Restaurar em ambiente separado | Simular falha após confirmar mudanças de prazo e status. Restaurar e comparar atividades, responsáveis, checklist, dependências e histórico. Registrar diferença encontrada e tempo até recuperar o serviço. |
| 16. Testar do começo ao fim | Com uma atividade autorizada de teste, alterar o prazo em um dispositivo e conferir o mesmo valor em outro, no Kanban, no mapa anual, no Início e no calendário de prazos. |
| 17. Testar concorrência | Abrir o mesmo cartão em dois dispositivos. A segunda gravação com versão antiga deve indicar conflito, preservar o que a pessoa estava editando e permitir revisão antes de reenviar. |
| 18. Conferir calendário e prazos | Testar a virada de ano, a semana 53 quando aplicável, a data de referência em Manaus e as atividades que vencem hoje. Confirmar coerência de datas entre navegador e banco. |
| 19. Testar celular e acessibilidade | Validar Android e iPhone ou seus equivalentes de teste, com zoom, teclado e telas estreitas. Repetir o calendário e colunas cheias, mapa anual e controles de edição sem depender dos dados da antiga demonstração. |
| 20. Validar falhas no portal | Simular indisponibilidade da API e do banco. Exibir um erro compreensível, preservar os dados em edição e confirmar a ação somente após resposta de sucesso. |
| 21. Conferir auditoria | Verificar que login, mudanças de prazo, alterações de status e operações relevantes registram o membro, o instante e a mudança no banco. Conferir a política de acesso e retenção desses logs. |
| 22. Monitorar a operação | Nomear responsáveis por alertas e incidentes. Acompanhar erros de login, HTTP 5xx, atrasos de resposta e saturação das conexões do banco. O monitor de saúde deve verificar também o estado do banco. |
| 23. Planejar reversão | Definir como voltar a um deploy anterior preservando gravações feitas desde a publicação. Testar compatibilidade de migrações antes de usar reversão de código. |
| 24. Conferir configuração de deploy | Confirmar variáveis por ambiente, permissões dos administradores, plano, cotas e destino dos logs. Manter exportações brutas e relatórios de teste fora do deploy. [Configuração de produção do Vercel](https://vercel.com/docs/production-checklist) |
| 25. Documentar o uso | Preparar instruções curtas para ativar a conta, localizar prazos, registrar resultados e avisar a coordenação em caso de erro. Registrar quem dá suporte na troca de gestão. |
| 26. Registrar aceite da coordenação | Rafael, Kamylly e Felipe concluem uma revisão real do planejamento. A coordenação registra a aprovação, a data e a lista de perfis liberados. |

## O que falta para o lançamento completo

| Entrega | Critério de aceite |
| --- | --- |
| Agenda de equipe | Persistir eventos, reuniões, disponibilidade e calendário acadêmico. O calendário atual já exibe os prazos de atividades do banco. |
| Atas e versões | Registrar atas, encaminhamentos vinculados às atividades, acessos por visibilidade e histórico. Para ata de compra, registrar as duas validações previstas. |
| PDFs e Drive | Gerar e baixar PDFs versionados. Arquivar no Drive da equipe, verificar permissões, preservar anexos originais e retomar envios sem duplicação. Testar recuperação do arquivo exato e do vínculo com o banco. [Especificação dos PDFs](./Especificacao-Documentos-PDF.md) |
| Compras formais | Persistir solicitação, cotação, aprovação e ordem quando exigida. Registrar recebimentos parciais sem duplicar quantidades ou ordens em caso de nova tentativa. |
| Estoque | Persistir entrada, retirada e transferência. Testar saldo, trilha de movimentações e vínculo com recebimentos. |
| Diretoria e gestão de membros | Persistir pautas e encaminhamentos. Salvar por reunião a seleção e a ordem das apresentações dos setores junto com os assuntos avulsos. Integrar as operações de cadastro e atualização de membros que ainda não estão disponíveis pela interface atual. |
| Testes recorrentes | Atualizar os roteiros antigos de Playwright que dependiam do demo ou de compra rápida. Rodar casos do backend contra um banco de teste antes da publicação. |
| Crescimento de registros | Paginar a listagem de atividades, que hoje tem limite de 500 itens, antes de usar o banco como histórico de vários ciclos. Conferir que filtros e totais abrangem todo o conjunto autorizado. |

## Ordem recomendada

1. Confirmar o banco e o ambiente do piloto.
2. Ativar os três perfis e validar os acessos.
3. Conferir a carga e ensaiar a restauração.
4. Validar edição em dois dispositivos e aprovar o piloto.
5. Entregar os demais módulos de acordo com o [plano de backend](./Plano-Backend.md).

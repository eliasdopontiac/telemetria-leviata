# Validação de bancada da ND72450

Use este roteiro para confirmar a telemetria do Fardriver Pro 2027, reproduzir falhas e decidir se o aplicativo pode substituir a versão Python na bancada.

## Antes de conectar

- Registre modelo e firmware da controladora, versão do app, adaptador, porta COM, data e responsável pelo ensaio.
- Confirme com o responsável pela bancada o chicote da unidade, as condições do ensaio e como interrompê-lo. Use o manual do fabricante correspondente ao hardware instalado. Comece com a propulsão inibida pelo procedimento da bancada. [Documentação FarDriver](https://www.far-driver.com/download/)
- Prepare uma pasta por ensaio para guardar o dump bruto, o CSV, o relatório, o backup original e as observações. Preserve os originais e use cópias para replay e comparação.
- Faça primeiro uma sessão em **Modo Demo** para verificar dashboard, CSV e relatório. Use **ND72450 Virtual (Loopback)** para testar o fluxo de escrita e auditoria. Na primeira conexão física, mantenha a proteção de escrita ativa.

## Sequência de ensaio

1. Com a controladora indisponível e o adaptador reconhecido, selecione a COM e tente conectar. Anote se o app indica conexão antes de receber um pacote válido e quanto tempo leva para indicar ausência de dados.
2. Com a bancada pronta e a controladora disponível, confira a COM pelo Gerenciador de Dispositivos. Desative **Modo Demo**, conecte e verifique se o horário da última leitura e a contagem de amostras avançam. Registre o tempo até a primeira leitura.
3. Com a propulsão inibida, colete 60 segundos em repouso. Compare os sinais disponíveis com o aplicativo oficial ou com o instrumento de referência da bancada. Use uma ferramenta de comunicação por vez.
4. Desconecte o WPF e use o [script de captura de referência](fixtures/README.md) na mesma COM. O script envia o keep-alive para solicitar telemetria e salva os bytes recebidos. Analise o dump e abra o BIN no WPF. Quando o Python não importar o mesmo BIN, compare sessões equivalentes e identifique a origem de cada leitura.
5. Teste perda e recuperação da comunicação em condição de repouso, conforme o procedimento da bancada. Depois repita a conexão e confirme que os indicadores voltaram a atualizar com dados novos.
6. Exporte CSV e relatório. Abra os arquivos fora da sessão ao vivo e confira unidades, horários, duração, origem dos dados e lacunas. Só avance para ensaios dinâmicos aprovados pela equipe depois da leitura em repouso. Para adoção do WPF, faça também o teste de estabilidade de uma hora previsto no plano de migração.

## Cenários e resposta

| Cenário | Resultado esperado | Como investigar e registrar |
| --- | --- | --- |
| A COM não aparece | O Windows lista o adaptador e o app permite atualizar a lista | Confira se o adaptador aparece no Gerenciador de Dispositivos. Registre a porta e teste um adaptador conhecido pela equipe se a enumeração falhar. |
| A COM aparece, mas a abertura falha | O app explica que a porta não pôde ser aberta | Feche a versão Python, o capturador e outros aplicativos que possam estar usando a porta. Anote a mensagem e tente uma vez com a COM liberada. |
| A COM abre sem telemetria | A interface indica espera pelo primeiro pacote e depois falta de dados | Compare horário e contador antes e depois de conectar. Se exibir **Online** com zero pacotes válidos, registre a indicação como falha de interface. Se o capturador também não receber dados, verifique a configuração e o adaptador com o responsável. |
| A leitura para ou a COM some | O app destaca a interrupção e volta a atualizar somente com dados novos | Registre o último horário válido, a duração da interrupção e se foi preciso reconectar. Confira se o CSV tem uma lacuna correspondente. |
| Um valor diverge da referência | RPM, tensão, corrente e temperaturas são coerentes com a referência, dentro das tolerâncias combinadas antes do ensaio | Registre valor, unidade, horário e fonte dos dois lados. Confira se a comparação é do mesmo sinal. Corrente de linha e de fase devem ser avaliadas separadamente. Preserve o dump para distinguir erro de decodificação de erro de apresentação. |
| O replay diverge do que foi gravado | A reprodução segue a ordem do arquivo e o CSV mantém os valores e unidades | Compare amostras no começo, no meio e no fim. Anote o arquivo, o horário e o campo da primeira divergência. |
| A escrita é bloqueada na COM física | O botão ou a mensagem deixa claro que a escrita física está protegida | Registre como comportamento esperado. Se o app indicar que gravou, encerre o ensaio físico e verifique o estado da proteção e a origem da sessão. |
| O loopback diz que enviou, mas o valor não mudou | Uma leitura nova confirma o valor esperado | Guarde a auditoria e registre valor anterior, solicitado e lido. Marque como falha de confirmação mesmo que a auditoria mostre envio bem-sucedido. |
| O motor se move de forma inesperada ou surge anomalia elétrica | O responsável interrompe o ensaio pelo procedimento da bancada | Suspenda o teste, preserve os registros disponíveis e retome apenas após a equipe identificar a causa e liberar a bancada. |

## Aprovação e registro

- **Leitura aprovada** quando a origem da sessão é identificável, os sinais batem com a referência nas tolerâncias registradas, as interrupções são detectadas e o replay e os arquivos conferem.
- **Escrita física pendente** enquanto não houver ensaio específico aprovado pela equipe, backup original validado e revisão da divergência entre os formatos de escrita da referência C++. Nessa etapa, o critério é confrontar o valor lido depois do envio com o solicitado e comparar os backups anterior e posterior. Auto-Learn, Factory Reset e atualização de firmware ficam fora deste roteiro.
- Classifique cada cenário como **Aprovado**, **Falhou** ou **Não executado**. Para qualquer divergência, preencha o registro abaixo e repita o cenário após a correção.

```text
Ensaio / data / responsável
Modelo e firmware / versão do app / porta e adaptador
Condição inicial e origem dos dados
Passos para reproduzir
Resultado esperado e critério de comparação
Resultado observado, horário e frequência
Evidências (dump, CSV, relatório, backup ou captura de tela)
Decisão e próximo teste
```

Consulte também o [plano de migração](../../Telemetria_2026/Fardriver_pro/PLANO_MIGRACAO_WPF.md) para os critérios das fases de captura, validação de escrita e transição.

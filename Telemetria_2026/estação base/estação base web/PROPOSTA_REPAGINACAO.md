# Proposta de repaginação da Telemetria Web Leviatã

## Objetivo

Levar a identidade visual do site da equipe para a estação base e facilitar a leitura do painel durante provas e testes. A primeira entrega se concentra em paleta, tipografia e componentes existentes. O operador deve conseguir localizar rapidamente a navegação, a sessão, as leituras principais e os alertas.

A referência visual são as seções técnicas do site da equipe. A estação base adota suas superfícies escuras, bordas discretas e tipografia compartilhada, com alta densidade de informação e posições estáveis para as leituras.

## Direção visual

| Elemento | Aplicação proposta |
| --- | --- |
| Fundo e superfícies | Fundo azul-marinho `#040B1A`, painéis `#071226`, bordas finas e cantos discretos. |
| Azul-royal `#024ED7` | Seleção, navegação ativa e ações primárias. Verificar o contraste do texto e do foco em cada aplicação. |
| Azul-claro `#3FB0FE` | Destaque de leituras e séries em condição normal. Usar unidade, rótulo ou legenda para identificar as grandezas. |
| Laranja `#FF6705` | Avisos de atenção e ações pontuais no padrão do site. Em botões laranja, usar texto escuro `#040B1A`. Identificar avisos por texto e ícone. |
| Vermelho | Reservado para condições críticas, com rótulo de severidade e descrição legível. |
| Plus Jakarta Sans | Navegação, títulos, rótulos e controles. |
| JetBrains Mono | Leituras numéricas e horários, com `font-variant-numeric: tabular-nums`. Reservar espaço para a faixa esperada de valores e alinhar as unidades para estabilizar a leitura durante as atualizações. |

Em campo, a leitura depende das condições de iluminação e da tela usada pela equipe. A paleta é o ponto de partida para verificar contraste, tamanho de texto e visibilidade dos alertas no notebook da estação base.

## Primeira entrega

| Área | Mudança proposta |
| --- | --- |
| [Estilos da aplicação](frontend-react/src/index.css) | Definir variáveis para superfícies, texto, bordas, destaque e severidade. Aplicar as duas famílias tipográficas e revisar estados de foco, seleção e desabilitado. |
| [Cabeçalho](frontend-react/src/components/Header.jsx) | Aplicar o emblema da Leviatã e padronizar controles e navegação no cabeçalho em uso. Dar hierarquia ao nome da sessão e aos indicadores de conexão existentes. Manter as ações identificáveis quando o espaço horizontal diminuir. |
| [Manômetros](frontend-react/src/components/CircularGauge.jsx) | Aplicar a tipografia numérica e a paleta a velocidade, RPM e potência solar. Preservar o formato circular e as faixas atuais nesta etapa. |
| [Cartões](frontend-react/src/components/MetricCard.jsx) e [bateria](frontend-react/src/components/BatteryWidget.jsx) | Alinhar valores e unidades, uniformizar bordas e espaçamentos e melhorar a leitura das temperaturas, corrente, sinal e carga. |
| [Alertas](frontend-react/src/components/AlertBanner.jsx) | Aplicar texto, ícone e cor de forma consistente com a severidade existente. Reservar o destaque mais forte para falhas críticas. |

Os componentes continuam usando os dados, unidades, limites e eventos já disponíveis. LoRa, serial, sincronização, mapa e replay seguem com o comportamento atual. O trabalho de navegação começa em `Header.jsx`, componente montado pelo [App.jsx](frontend-react/src/App.jsx).

## Sequência de execução

1. Definir os estilos compartilhados a partir do [CSS do site da equipe](../../Telemetria_2027/site-equipe/src/index.css) e aplicá-los ao cabeçalho.
2. Aplicar a nova hierarquia aos manômetros, cartões, bateria e alertas. Revisar a tela com telemetria normal e com alertas existentes.
3. Comparar o painel atual com a proposta no notebook usado pela equipe e em uma tela estreita. Ajustar espaçamento, contraste e tamanho de texto com base nessa comparação.

## Critérios de aceite

- Velocidade, RPM, bateria e estado de conexão ficam fáceis de localizar, com rótulos e unidades legíveis.
- Transições como `9,9` para `10,0` mantêm alinhadas as unidades e os controles ao redor.
- Alertas de atenção e críticos são distinguíveis pelo texto e pelo ícone, inclusive sem depender da percepção de cor.
- Cabeçalho e ações essenciais funcionam por teclado, com foco visível. Em tela estreita, controles e leituras ficam acessíveis sem rolagem horizontal da página.
- As operações de conexão, sessão, mapa e replay apresentam o mesmo comportamento observado antes da alteração visual.
- Na iluminação usada em prova ou teste, a equipe consegue ler as métricas principais e identificar um alerta ativo no notebook da estação.

## Evolução após a primeira entrega

A melhoria funcional prioritária é distinguir **estação conectada** de **telemetria atual do barco**. Isso requer registrar o instante de chegada do pacote ao vivo, identificar a fonte e diferenciar valores iniciais, amostras históricas e dados recém-recebidos. O limiar de atraso deve ser definido após observar a cadência de cada fonte em teste. A hora do GPS e a idade do último pacote podem então aparecer com rótulos próprios.

A equipe também pode avaliar em campo se mapa e cronômetro devem ficar mais próximos e se geração solar, corrente líquida e carga da bateria devem formar um bloco único de energia. A decisão depende de onde os operadores procuram essas informações durante a prova.

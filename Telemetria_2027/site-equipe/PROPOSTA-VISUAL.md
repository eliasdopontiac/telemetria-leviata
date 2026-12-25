# Proposta visual para o site da Equipe Leviatã UEA

O site deve apresentar os estudantes da Leviatã, o trabalho dos três setores e o catamarã solar Poraquê. A proposta é trazer para a abertura o tratamento dado às pessoas nos posts da equipe, com retratos recortados que fazem parte da composição. Na seção do barco, a fotografia do Poraquê em ação prepara o visitante para explorar o modelo 3D. O acervo final ainda está em seleção.

A [proposta de design e integração das engenharias](PROPOSTA-DESIGN-E-ENGENHARIAS.md) estende essa direção às demais seções e mostra como os cursos da EST/UEA podem colaborar no Poraquê.

## Referências visuais da Leviatã

| Referência | O que aproveitar |
| --- | --- |
| [Processo Seletivo 2024](WhatsApp%20Image%202026-12-20%20at%2023.01.05.jpeg%281%29.jpeg) | Um retrato em destaque, recortado na altura do tronco. A forma laranja atrás da pessoa separa o uniforme azul do fundo e a sobreposição dá profundidade à composição. |
| [Conheça a equipe Leviatã](WhatsApp%20Image%202026-12-20%20at%2023.01.05.jpeg) | A imagem do barco e da água ocupa toda a largura da arte. O piloto avança sobre a área do título, fazendo a fotografia participar da composição. |
| [Processo Seletivo Relâmpago 2025](WhatsApp%20Image%202026-12-19%20at%2018.09.11.jpeg) | A combinação de azul royal, azul-claro e laranja, os títulos brancos em negrito e a grade que alterna pessoas e detalhes da embarcação. |

Os prints servem como referência de direção visual. Para o site, selecionar fotos originais do acervo da equipe.

## Por que essa direção visual

- **Reconhecer a Leviatã logo na abertura.** O site atual já usa o azul royal e o laranja dos posts. O retrato em camadas, os títulos fortes e os blocos de cor trazem também o modo como a Leviatã compõe suas peças. Isso ajuda a criar continuidade entre o Instagram e o site.
- **Dar protagonismo aos integrantes.** Na prévia, a fotografia coletiva fica contida em um retângulo e o visitante divide a atenção entre rostos, bandeira e fundo. Um retrato recortado sobre a forma laranja concentra o olhar na pessoa e no uniforme. A foto coletiva ganha espaço mais abaixo, com largura suficiente para valorizar o grupo.
- **Usar o movimento para revelar a composição.** A sequência mostra a relação entre forma, título e retrato. O impacto vem da sobreposição e do ritmo entre as entradas. Manter o botão visível desde o início deixa o visitante agir enquanto a animação acontece.
- **Dar ao celular uma composição própria.** Um retrato grande e bem recortado mantém o rosto reconhecível em uma tela estreita. Um título compacto e uma chamada logo abaixo ajudam a entender quem é a equipe e como acompanhá-la nas primeiras rolagens.
- **Mostrar o Poraquê em contexto.** A foto na água mostra o porte da embarcação, o piloto e o ambiente de prova. O modelo 3D complementa a fotografia ao permitir observar elementos como casco e convés de outros ângulos.
- **Aproximar os setores de quem pensa em ingressar.** Começar pelo casco, pela estação de telemetria ou pela logística de uma competição dá um exemplo do trabalho antes dos esquemas e das listas de atribuições. A estrutura compartilhada ajuda o visitante a explorar as três áreas.

## Abertura com retrato recortado

### Desktop

À esquerda, usar o título **Equipe Leviatã UEA** em branco, com fonte sem serifa forte. Logo abaixo, uma frase deve apresentar a equipe universitária e o catamarã Poraquê. Dar fundo laranja à ação principal e manter “Apoie a equipe” como ação secundária. Usar “Acompanhar processo seletivo” enquanto o destino for o Instagram e “Inscreva-se” quando houver um formulário aberto.

À direita, posicionar um retrato recortado sobre uma forma laranja ampla, com o azul royal da página visível ao redor. Enquadrar do tronco para cima, preservando rosto, uniforme e postura. A cabeça ou o ombro pode ultrapassar a forma laranja, desde que o rosto fique afastado do título e do menu. Usar uma linha ou forma azul-clara adicional apenas quando ajudar a equilibrar a composição.

Começar com um integrante em destaque. Se o acervo tiver retratos com iluminação, perspectiva e escala compatíveis, experimentar um segundo integrante em um plano atrás, sem encobrir rostos. A foto coletiva tem espaço próprio logo abaixo da abertura, onde pode ser vista com o grupo inteiro.

### Celular

Empilhar o título, a apresentação curta, a chamada e a composição com o retrato. Usar um único integrante como proposta inicial e ajustar o enquadramento especificamente para telas estreitas. Em torno de 390 px, o botão principal deve aparecer cedo e pelo menos o rosto do integrante deve entrar na primeira tela. Conferir também a largura de 320 px, sem corte no título, na navegação ou no rosto.

### Acervo e preparação dos recortes

- Priorizar retratos originais com boa definição, o uniforme visível e espaço ao redor da cabeça e dos ombros. Evitar selecionar a imagem só pelo fundo, pois ele será removido.
- Preservar contornos de cabelo, mangas e braços e conferir o recorte sobre o azul e o laranja. Exportar uma versão com transparência, como WebP, e manter o original no acervo.
- Testar o enquadramento de cada arquivo no desktop e no celular. Enquanto as fotos finais estiverem em seleção, a área de texto, os botões e o fundo devem funcionar de forma completa com uma imagem provisória.

## Animação de entrada

A entrada deve chamar atenção pela montagem em camadas. A forma laranja estabelece o espaço, o título aparece junto ao retrato e a silhueta termina avançando sobre o bloco. O fundo e o botão principal ficam visíveis desde o primeiro momento.

| Momento aproximado | Movimento proposto |
| --- | --- |
| 0 a 350 ms | A forma laranja entra de lado e se acomoda em sua posição. |
| 100 a 650 ms | O título é revelado por uma máscara vertical e fica totalmente legível. |
| 170 a 850 ms | O retrato surge de baixo para cima, com desaceleração no final e sobreposição visível da silhueta. |
| 330 a 950 ms | Se houver um segundo integrante, ele entra em um plano atrás do primeiro, com um deslocamento menor. |

### Movimento das formas laranjas

A forma principal entra de lado por trás do retrato. Ela pode começar como uma faixa estreita, se expandir até a largura final e desacelerar ao chegar à posição de apoio. Enquanto ela termina de se abrir, o retrato sobe e ultrapassa sua borda superior. A diferença de direção ajuda a perceber que são duas camadas.

No desktop, se a composição pedir uma segunda forma laranja, usar um bloco menor que deslize por um trecho curto perto da base e pare junto com o retrato. No celular, a forma principal já dá ritmo à entrada. Depois que a composição se formar, os blocos ficam em repouso. Manter o fundo laranja do botão estável para que a chamada continue fácil de ler e clicar.

Esses tempos são ponto de partida para testar com o recorte escolhido. A sequência deve ser perceptível em uma única passagem. Preservar a rolagem e o acesso aos botões durante o movimento. Para quem prefere movimento reduzido, usar a composição pronta ou uma transição breve de opacidade. A abertura também deve manter o layout e o texto legíveis enquanto a imagem carrega.

## Poraquê em ação

1. **Foto ampla da embarcação.** Usar um registro real de teste ou competição que mostre o barco, a água e, quando possível, a pilotagem. Dar espaço horizontal à cena, com corte próprio para o celular. Se a imagem permitir, deixar a silhueta do piloto ou do barco avançar sobre uma área de cor, mantendo o título em uma região de leitura clara.
2. **Identificação do projeto.** Apresentar o nome Poraquê e uma explicação curta sobre o catamarã solar. Informar local, prova ou ano na legenda quando o acervo trouxer esses dados confirmados.
3. **Exploração técnica.** Manter o modelo 3D sobre azul-marinho com a instrução para manipular o barco e o controle para mostrar ou ocultar cotas. No celular, colocar a fotografia antes do modelo e deixar espaço para arrastar sem disputar a rolagem da página.

## Setores e demais seções

- Apresentar Mecânica Naval, Elétrica Embarcada e Gestão Estratégica em três blocos inspirados na grade de 2025. Combinar uma imagem do trabalho, uma descrição curta e um link identificável para cada página de setor.
- Nas páginas internas, destacar um projeto concreto logo após a apresentação. Sugestões para o acervo são o casco em Mecânica Naval, a estação de telemetria em Elétrica Embarcada e a logística de uma competição em Gestão Estratégica. Os esquemas técnicos podem complementar esses exemplos.
- No histórico e na produção científica, priorizar a leitura de resultados e publicações. O artigo de telemetria de 2023 pode servir de entrada para o acervo técnico à medida que ele for publicado.

## Cores, tipografia e movimento

| Elemento | Aplicação proposta |
| --- | --- |
| Azul royal `#024ED7` | Fundo da abertura e blocos que apresentam a equipe |
| Laranja `#FF6705` | Forma de apoio atrás do retrato, chamada principal e detalhes da grade |
| Azul-claro `#3FB0FE` | Cotas, links e detalhes técnicos |
| Azul-marinho `#040B1A` | Seção do barco e outras áreas técnicas |
| Branco | Títulos e textos sobre os fundos escuros |

Dar mais peso à fonte sem serifa que o site já usa. Reservar a fonte monoespaçada para códigos, medidas e legendas técnicas. Usar Aceternity e React Bits como referências para composição e revelação por máscara, Anime.js como opção para coordenar a sequência da abertura e Magic UI como referência para o feedback de botões e links.

## Navegação e detalhes visuais

- Simplificar a barra flutuante com um fundo sólido e menos contornos. Dar destaque ao emblema e manter uma única ação em evidência. No celular, usar rótulos diretos e alvos de toque confortáveis.
- Usar blocos retangulares com espaçamento consistente para aproximar a composição do post. Reservar as linhas finas e as legendas monoespaçadas para detalhes técnicos, como as cotas do Poraquê.
- Nas seções de histórico e produção científica, destacar ano, resultado e título com tamanho e peso de fonte. Usar o laranja com moderação para valorizar marcos como o pódio de 2018.

## Prioridades de redesign

1. **Aprovar a composição estática da abertura.** Conferir o retrato, a sobreposição e a legibilidade no desktop e no celular antes de definir o movimento.
2. **Ajustar a entrada em camadas.** Testar a sequência com o recorte escolhido, o acesso às chamadas durante a entrada e a preferência por movimento reduzido.
3. **Compor a seção do Poraquê.** Conferir o enquadramento da foto de navegação, a leitura das legendas e a interação com o 3D em telas estreitas.
4. **Aplicar a identidade aos setores.** Ajustar os recortes da grade e dar destaque a um projeto de cada área antes de revisar histórico, pesquisa e parcerias.

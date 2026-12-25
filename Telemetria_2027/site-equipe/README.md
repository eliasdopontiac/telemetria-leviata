# Site institucional da Equipe Leviatã UEA

Site público de apresentação da equipe e do catamarã solar Poraquê. Reúne os setores, o histórico de competições, a produção científica, os patrocinadores e os caminhos para ingressar ou apoiar o projeto. O site está em desenvolvimento e as imagens da prévia fazem parte de um acervo em seleção.

## Rodar localmente

Use uma versão do Node.js compatível com o Vite do projeto, como a 22.12 ou posterior.

Instale as dependências e inicie o servidor na pasta `Telemetria_2027/site-equipe`.

```powershell
npm.cmd ci
npm.cmd run dev
```

Abra o endereço exibido pelo Vite. Em ambientes que usam o comando `npm` diretamente, use `npm ci` e `npm run dev`.

## Gerar e conferir a versão de produção

```powershell
npm.cmd run build
npm.cmd run preview
```

O build é gerado em `dist/`. Ao configurar a hospedagem, use `Telemetria_2027/site-equipe` como diretório do projeto e `dist` como saída. Para deploy pela Vercel, execute o comando **dentro** de `Telemetria_2027/site-equipe` (onde ficam `.vercel/` e `.env.local`) e revise o [`.vercelignore`](.vercelignore), que mantém `public/images/` liberado e ignora apenas arquivos brutos, mídias não utilizadas e pesados.

> **Nota sobre mídia pesada:** `public/images/projeto-dashboard-telemetria.gif` (`22,8 MB`) está listado no `.gitignore` para não sobrecarregar o repositório e precisa ser otimizado/convertido (ex.: `.mp4`/`.webm`) antes de subir para a Vercel, pois excede o limite de `10 MB` da CLI.

## Onde editar

| Caminho | Conteúdo |
| --- | --- |
| [`src/App.jsx`](src/App.jsx) | Ordem e composição das seções da página principal |
| [`src/data/leviataData.js`](src/data/leviataData.js) | Dados da equipe, setores, resultados, publicações e parceiros |
| [`src/components/`](src/components/) | Navegação, páginas de setor, modelo 3D e componentes visuais |
| [`src/index.css`](src/index.css) | Paleta, tipografia e estilos globais |
| [`public/images/`](public/images/) | Fotografias e imagens usadas na prévia |
| [`public/poraque.glb`](public/poraque.glb) | Modelo 3D do Poraquê |

A [proposta visual](PROPOSTA-VISUAL.md) registra as referências da identidade da equipe e os critérios para a abertura, as fotos e a navegação.

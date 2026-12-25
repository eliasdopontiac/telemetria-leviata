# Painel da estação base Leviatã

Interface em React para acompanhar a telemetria da embarcação, visualizar mapas da raia e analisar sessões e voltas. A [documentação da estação](../README.md) explica como iniciar o backend Node.js e conectar o receptor LoRa.

Com o backend rodando na porta 3001, execute nesta pasta.

```sh
npm ci
npm run dev
```

Abra a URL exibida pelo Vite. Use `npm run build` para gerar o painel de produção em `dist/`, servido pelo backend. Os mapas PMTiles ficam em `public/tiles/` e acompanham o build.

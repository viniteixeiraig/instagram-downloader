# InstaDown

Aplicação web para preparar downloads de vídeos de publicações públicas do Instagram.

## Stack
- React + Vite + TypeScript
- Vercel Functions
- Lucide React

## Desenvolvimento
```bash
npm install
npm run dev
```

## Deploy
Importe o repositório na Vercel. O build usa `npm run build` e o output padrão do Vite (`dist`).

## Extração de mídia
A interface e a validação de URLs estão implementadas. A rota `/api/resolve` ainda é um adaptador inicial e retorna uma mensagem clara até que um provedor de extração autorizado seja configurado.

Não forneça credenciais do Instagram. Não tente acessar publicações privadas nem contornar controles de acesso. Use o sistema somente para conteúdos que você tem direito ou autorização para baixar.

# InstaDown

Aplicação web para preparar downloads de vídeos de publicações públicas do Instagram.

## Stack
- React + Vite + TypeScript
- Vercel Functions
- Apify Instagram Scraper
- Lucide React

## Desenvolvimento
```bash
npm install
npm run dev
```

## Configuração da integração

1. Crie uma conta na [Apify](https://console.apify.com/).
2. Gere um token em **Settings → Integrations → API tokens**.
3. Na Vercel, abra o projeto **instagram-downloader**.
4. Acesse **Settings → Environment Variables**.
5. Crie `APIFY_API_TOKEN` com o token gerado. Marque Production e Preview.
6. Faça um novo deploy para aplicar a variável.

O backend usa o ator `apify/instagram-scraper` para localizar a mídia e uma rota própria para transferir o MP4. O token fica somente no servidor e nunca é enviado ao navegador.

## Observações
- O serviço de extração da Apify tem cobrança por uso; confira os limites e preços atuais antes de utilizar.
- Links temporários de mídia podem expirar; gere um novo download se isso acontecer.
- Só utilize o sistema para conteúdos que você tem direito ou autorização para baixar.
- Não forneça credenciais do Instagram. O sistema não tenta acessar publicações privadas nem contornar controles de acesso.


## YouTube
O seletor de plataforma também permite validar e pré-visualizar vídeos do YouTube pelo player oficial incorporado. Para baixar vídeos enviados pelo próprio usuário, o fluxo direciona ao YouTube Studio, que oferece o download oficial. O projeto não extrai arquivos de vídeos de outros canais nem contorna as restrições de download da plataforma.

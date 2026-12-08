# 05. GUIA DE DEPLOY 100% GRATUITO (WEB + API + BANCO) E GERAÇÃO DE APK ANDROID — MYSTRA

Este guia permite colocar toda a plataforma **MYSTRA** online na internet e gerar um **`.apk` instalável para Android** gastando **R$ 0,00** (usando apenas os planos gratuitos oficiais — sem necessidade de cartão de crédito).

---

## 🗺️ ARQUITETURA FREE TIER CONFIGURADA

| Camada | Serviço Gratuito | O que roda lá | Limite Free |
| :--- | :--- | :--- | :--- |
| **Código Fonte** | **GitHub** (`github.com`) | Repositório Monorepo | Ilimitado |
| **Banco PostgreSQL** | **Neon** (`neon.tech`) | PostgreSQL 16 Gerenciado | 500 MB (não pausa) |
| **Backend + Lives WS** | **Render** (`render.com`) | `@mystra/api` (Node + Express + Socket.io) | 750h/mês (hiberna após 15 min ocioso e acorda em ~30s) |
| **Web + Painel Admin** | **Vercel** (`vercel.com`) | `@mystra/web` (Next.js 15 Responsivo) | Ilimitado (Hobby) |
| **APK Android** | **Expo EAS Build** (`expo.dev`) | `@mystra/mobile` (Compilação na nuvem) | 30 builds/mês |

---

## PASSO 1 — Subir o Projeto para o GitHub

O repositório Git local já foi inicializado e configurado com `.gitignore` seguro.

1. Crie um repositório vazio em **https://github.com/new** chamado `mystra` (pode ser privado ou público).
2. No terminal na pasta raiz `C:\Users\Moises\Desktop\AxePlay`, conecte e envie o código:
   ```bash
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/mystra.git
   git push -u origin main
   ```

---

## PASSO 2 — Criar o Banco PostgreSQL Gratuito no Neon

1. Acesse **https://neon.tech** e crie uma conta gratuita (pode entrar com o GitHub).
2. Crie um projeto chamado `mystra-db`.
3. Copie a **Connection String** (ela começa com `postgresql://...` e termina com `?sslmode=require`).
4. Guarde essa URL para colar no Passo 3!

---

## PASSO 3 — Subir o Backend (API + WebSockets) no Render (Grátis)

O arquivo `render.yaml` na raiz do projeto já está 100% configurado!

1. Acesse **https://dashboard.render.com** e entre com sua conta do GitHub.
2. Clique em **New +** → **Blueprint**.
3. Selecione o repositório `mystra` e clique em **Connect**.
4. O Render lerá o arquivo `render.yaml` automaticamente e pedirá apenas a variável **`DATABASE_URL`**:
   - Cole a **Connection String do Neon** (do Passo 2).
5. Clique em **Apply**.
6. Aguarde ~3 minutos. No primeiro start, o script `db:prod:setup` criará todas as 23 tabelas no PostgreSQL e carregará automaticamente os 14 Presentes Virtuais (Rosa, Tridente de Exu, Bode, Dragão...), regras de comissão e contas de teste (`[DEMO]`) — e nos próximos deploys nunca apagará seus dados reais!
7. Ao concluir, o Render exibirá a URL pública da sua API, por exemplo:
   `https://mystra-api.onrender.com`
   - Teste abrindo `https://mystra-api.onrender.com/api/health` no navegador!

---

## PASSO 4 — Subir a Plataforma Web + Painel Admin na Vercel (Grátis)

1. Acesse **https://vercel.com/new** e entre com sua conta do GitHub.
2. Importe o repositório `mystra`.
3. Em **Root Directory**, clique em **Edit** e selecione **`apps/web`**.
   *(O arquivo `apps/web/vercel.json` já cuida do comando de build do monorepo automaticamente!)*
4. Em **Environment Variables**, adicione:
   - **Key:** `NEXT_PUBLIC_API_URL`
   - **Value:** `https://SUA-URL-DO-RENDER.onrender.com/api` *(atenção ao `/api` no final!)*
5. Clique em **Deploy**.
6. Em ~2 minutos, sua plataforma Web responsiva + Painel do Criador + Painel Admin estará no ar em `https://mystra-xxxx.vercel.app`!

---

## PASSO 5 — Gerar o APK Instalável para Android (Grátis na Nuvem Expo)

Agora que sua API está online em HTTPS (Passo 3), vamos apontar o app para ela e gerar o arquivo **`.apk`**:

1. Abra o arquivo `apps/mobile/eas.json` e substitua `"https://mystra-api.onrender.com/api"` pela URL exata da sua API no Render (com `/api` no final).
2. Crie uma conta gratuita em **https://expo.dev** (se ainda não tiver).
3. No terminal dentro de `apps/mobile`, rode:
   ```bash
   cd apps/mobile
   npx eas-cli login
   npx eas-cli build:configure
   npm run build:apk
   ```
4. Quando o EAS perguntar:
   - *"Generate a new Android Keystore?"* → Responda **`Y` (Yes)**.
5. Aguarde na fila gratuita (~5 a 10 minutos). Ao concluir, o terminal exibirá um **Link Direto** e um **QR Code** para baixar o arquivo **`MYSTRA.apk`**.
6. Envie o link ou abra o QR Code no seu celular Android, toque em **Baixar** e depois em **Instalar** (permita *"Instalar apps de fontes desconhecidas"* na primeira vez).

---

## 💡 OBSERVAÇÕES IMPORTANTES DO PLANO GRATUITO

* **Cold Start do Render Free:** Se ninguém acessar a API por 15 minutos, o Render hiberna o servidor gratuito. O primeiro acesso seguinte leva cerca de 30 segundos para acordar; depois disso, navega instantaneamente. (Quando começar a faturar ou quiser zero espera, basta migrar o plano do Render para US$ 7/mês ou VPS).
* **Publicação futura na Google Play Store:** Quando quiser subir para a Play Store, basta rodar `npm run build:aab` em `apps/mobile` para gerar o pacote `.aab` assinado.

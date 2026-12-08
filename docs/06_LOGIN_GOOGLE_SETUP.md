# 06. COMO ATIVAR O LOGIN COM GOOGLE (100% GRATUITO) NA MYSTRA

O código do **Login com Google** (Web + APK Android + Backend `/api/auth/google`) já está 100% implementado!
Para ativar o botão **"Continuar com Google"** para os seus usuários, basta pegar seu **Client ID gratuito** no Google Cloud (leva 2 minutos, sem cartão de crédito):

---

## PASSO 1 — Criar o Client ID no Google Cloud (Grátis)

1. Acesse **https://console.cloud.google.com/apis/credentials** (entre com sua conta Google).
2. No topo, crie um projeto novo chamado **`MYSTRA`**.
3. Clique em **+ CRIAR CREDENCIAIS** → **ID do cliente OAuth**.
   *(Se pedir para configurar a Tela de permissão OAuth primeiro: escolha **Externo**, coloque nome do app **`MYSTRA`**, seu e-mail e salve).*
4. Em **Tipo de aplicativo**, escolha **Aplicativo da Web**.
5. Em **Origens JavaScript autorizadas**, adicione:
   - `http://localhost:3000`
   - A URL pública da sua Web na Vercel (ex.: `https://mystra-6zgqqrhdx-dk-28.vercel.app` e seu domínio fixo `https://mystra-dk-28.vercel.app`).
6. Em **URIs de redirecionamento autorizados**, adicione:
   - `https://auth.expo.io/@axeplay/mystra-social`
7. Clique em **Criar** e **copie o ID do cliente** (termina com `.apps.googleusercontent.com`).

---

## PASSO 2 — Colar o Client ID na Vercel e no Render

1. **Na Vercel** (Projeto `mystra` → **Settings → Environment Variables**):
   - **Key:** `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
   - **Value:** `SEU_ID.apps.googleusercontent.com`
   - Clique em **Save** e depois em **Deployments → Redeploy**.

2. **No Render** (Serviço `mystra-api` → **Environment**):
   - **Key:** `GOOGLE_CLIENT_ID`
   - **Value:** `SEU_ID.apps.googleusercontent.com`
   - Clique em **Save Changes**.

3. **No APK Android (`apps/mobile/eas.json`):**
   - Adicione `"EXPO_PUBLIC_GOOGLE_CLIENT_ID": "SEU_ID.apps.googleusercontent.com"` dentro de `build.preview.env` e gere o novo APK (`npm run build:apk`).

Pronto! Qualquer pessoa poderá clicar em **"Continuar com Google"** igual ao TikTok, entrar com 1 toque e já receber a carteira da MYSTRA automaticamente!

# 01. ARQUITETURA TÉCNICA, PLANEJAMENTO FINANCEIRO, DEPENDÊNCIAS E RISCOS — MYSTRA

## 1. VISÃO GERAL DA ARQUITETURA

A **MYSTRA** foi projetada como um ecossistema unificado de alta disponibilidade, onde **Android, iOS e Web Responsiva (incluindo o Painel do Criador e o Painel Administrativo)** consomem um **único Backend Modular e um único Banco de Dados relacional (PostgreSQL)**, garantindo consistência transacional absoluta — especialmente nas operações financeiras, carteiras, comissões e presentes virtuais.

```mermaid
flowchart TD
    subgraph Clients["Camada de Apresentação (Clientes)"]
        MobileAndroid["App Android (React Native / Expo)"]
        MobileIOS["App iOS (React Native / Expo)"]
        WebApp["Web App Responsivo + Painel Criador (Next.js)"]
        AdminPanel["Painel Administrativo Master (Next.js RBAC)"]
    end

    subgraph Edge["Camada de Borda, Segurança & Mídia"]
        WAF["Cloudflare WAF / Rate Limiting / DDoS"]
        CDN["CDN Global (HLS Vídeos, Imagens, Assets)"]
    end

    subgraph Backend["Backend Central Unificado (Node.js / TypeScript)"]
        API["API Gateway REST + WebSockets (Socket.io)"]
        AuthMod["Módulo Auth, KYC & RBAC"]
        SocialMod["Módulo Social (Feed, Perfis, Comunidades, Templos)"]
        LiveMod["Módulo MYSTRA LIVE & Chat Real-time"]
        GiftMod["Módulo de Moedas & Presentes Virtuais"]
        FinanceMod["Motor Financeiro Central & Comissões Dinâmicas"]
        MarketMod["Módulo Marketplace, Cursos & Consultas"]
        AdsMod["Módulo Mystra Ads, Patrocínios & Afiliados"]
        ModMod["Módulo Moderação, Denúncias & Auditoria"]
    end

    subgraph Data["Persistência & Processamento Assíncrono"]
        Postgres[("PostgreSQL 14+ (Prisma ORM)\nLedger ACID & Dados Relacionais")]
        Redis[("Redis (Cache, Filas BullMQ, Pub/Sub Live)")]
        Workers["Workers de Fila (Transcodificação, Webhooks, Repasses)"]
    end

    subgraph External["Provedores Externos Homologados"]
        PaymentPSP["Gateway de Pagamento c/ Split & Pix\n(Asaas / Pagar.me / Efí / Stripe)"]
        MediaEngine["Infraestrutura de Vídeo & Live\n(Cloudflare Stream / Mux / LiveKit + S3)"]
        PushEngine["Notificações Push & E-mail\n(Expo Push / FCM / APNs / Resend)"]
    end

    MobileAndroid & MobileIOS & WebApp & AdminPanel --> WAF
    WAF --> API
    MobileAndroid & MobileIOS & WebApp -. "Streaming HLS / WebRTC" .-> CDN
    API --> AuthMod & SocialMod & LiveMod & GiftMod & FinanceMod & MarketMod & AdsMod & ModMod
    AuthMod & SocialMod & LiveMod & GiftMod & FinanceMod & MarketMod & AdsMod & ModMod --> Postgres
    AuthMod & LiveMod & GiftMod & FinanceMod --> Redis
    Redis --> Workers
    FinanceMod & Workers <-->|"Webhooks Assinados & Idempotência"| PaymentPSP
    LiveMod & Workers <-->|"Ingest RTMP/WebRTC & Transcode"| MediaEngine
    MediaEngine --> CDN
    Workers --> PushEngine
```

---

## 2. STACK TECNOLÓGICA ESCOLHIDA (MONOREPO UNIFICADO)

Para cumprir a exigência de **não desenvolver três sistemas independentes** e manter máxima velocidade de evolução:

| Camada | Tecnologia | Justificativa Técnica |
| :--- | :--- | :--- |
| **Gerenciamento de Repositório** | **Monorepo (NPM Workspaces / Turborepo)** | Compartilha tipagens TypeScript, contratos de validação (Zod), regras de negócio e esquema do banco (`@mystra/database`, `@mystra/shared`) entre Backend, Web e Mobile. |
| **Banco de Dados Principal** | **PostgreSQL 14+ com Prisma ORM** | Garante transações **ACID** (`prisma.$transaction`) indispensáveis para o Livro-Razão (Ledger) financeiro, carteiras de criadores, controle de estoque e prevenção de concorrência. |
| **Backend & API Unificada** | **Node.js (v22) + TypeScript + Express/NestJS Modular + Socket.io** | Arquitetura limpa dividida por domínios. Suporta REST para operações padrão, WebSockets (Socket.io) para chat da MYSTRA LIVE, animações de presentes em tempo real e mensagens privadas. |
| **Aplicação Web & Painel Admin** | **Next.js (App Router) + React + TailwindCSS + Lucide Icons** | Interface 100% responsiva (adapta-se de celulares a monitores ultrawide), SEO para páginas públicas de criadores/templos/produtos e Painel Administrativo completo integrado. |
| **Aplicativos Android e iOS** | **React Native + Expo (Expo Router)** | Código único compilado nativamente para Android (`.apk`/`.aab`) e iOS (`.ipa`), consumindo os mesmos endpoints, tokens JWT e WebSockets da plataforma Web. |
| **Processamento de Vídeo & Lives** | **FFmpeg + HLS/DASH + LiveKit / Cloudflare Stream / S3 R2** | Vídeos enviados passam por fila de compressão e geração de manifesto adaptativo (HLS `.m3u8`) para reprodução instantânea no feed vertical. Lives utilizam ingestão WebRTC/RTMP de baixa latência. |
| **Filas e Cache** | **Redis + BullMQ (com fallback em memória/banco para dev local)** | Processamento assíncrono de webhooks financeiros, cálculo de recomendações, envio de notificações de início de live e transcodificação de mídia. |

---

## 3. ARQUITETURA DOS MÓDULOS DO SISTEMA

### Módulo 1: Identidade, Autenticação, KYC e RBAC (`auth` & `users`)
- **Contas Públicas Gratuitas e Contas de Criador/Vendedor:** Toda conta nasce gratuita; o usuário pode ativar recursos de Criador gratuitamente a qualquer momento. Para habilitar **saques e recebimento financeiro**, o sistema exige **KYC (Verificação de Identidade: CPF/CNPJ, Documento, Chave Pix titular e maioridade +18)**.
- **Páginas de Templos, Terreiros, Covens, Ordens e Organizações:** Perfis institucionais com endereço (mapa), calendário de giras/rituais/eventos, história, liderança espiritual e catálogo próprio.
- **Universalidade Religiosa:** Cadastro de tradições/vertentes aberto e neutro (Umbanda, Quimbanda/Kimbanda, Candomblé, Luciferianismo, Satanismo, Bruxaria, Wicca, Ocultismo, Esoterismo, Espiritualismo, Cartomancia/Oráculos, Hermetismo, Thelema, Paganismo, Jurema Sagrada, Xamanismo, etc.).
- **RBAC (Controle de Acesso Baseado em Papéis):**
  - `OWNER` (Proprietário — controle total e configuração de comissões)
  - `ADMIN` (Administrador geral)
  - `FINANCE` (Gestão de saques, conciliação, estornos e relatórios)
  - `MODERATOR` (Análise de denúncias, moderação de lives, vídeos e comunidades)
  - `SUPPORT` (Atendimento a usuários e criadores)
  - `CREATOR` / `SELLER` (Criador de conteúdo e vendedor)
  - `USER` (Conta pública gratuita)

### Módulo 2: Rede Social e Feed Vertical (`social` & `feed`)
- **Feed Vertical ("Para Você" e "Seguindo"):** Reprodução automática contínua, pré-carregamento do próximo vídeo, controle de áudio, curtidas com animação, gaveta de comentários e respostas aninhadas, compartilhamento, salvar nos favoritos e botão direto de enviar **Presente Virtual**.
- **Algoritmo de Recomendação Transparente:** Pontua vídeos com base em:
  1. Afinidade com as tradições/interesses escolhidos pelo usuário;
  2. Taxa de retenção (tempo assistido), curtidas, comentários, compartilhamentos e presentes recebidos;
  3. Recência da publicação;
  4. Respeito estrito a bloqueios e filtros de sensibilidade do usuário.

### Módulo 3: Comunidades, Eventos e Mensagens (`communities`, `events`, `chat`)
- **Comunidades Temáticas:** Grupos públicos ou privados moderados por tradição ou tema de estudo (ex.: *Estudos de Quimbanda*, *Tarot & Oráculos*, *Ervas e Banhos*, *Filosofia Luciferiana*, *Pontos Cantados*, *Bruxaria Natural*).
- **Eventos (Presenciais e Online):** Divulgação de giras, rituais abertos, palestras, workshops e encontros, com emissão de **Ingressos Digitais (QR Code)** gratuitos ou pagos (com comissão configurável para a MYSTRA).
- **Mensagens Privadas:** Chat direto entre usuários, criadores e clientes de consultas, com travas contra spam, bloqueio instantâneo e botão de denúncia.

### Módulo 4: MYSTRA LIVE e Loja de Presentes Virtuais (`live` & `gifts`)
- **MYSTRA LIVE:** Diretório ao vivo em tempo real. Suporta transmissão individual ou com convidados (multi-host), chat rolante em tempo real, moderadores nomeados pelo criador, fixação de links de produtos/consultas na live e **Lives Exclusivas (com ingresso ou apenas para assinantes)**.
- **Loja de Moedas e Presentes Virtuais Expandida:**
  - O usuário compra pacotes de **Moedas Místicas (Mystra Coins)** via Pix ou Cartão.
  - Durante lives ou em vídeos do feed, o usuário envia presentes animados:
    - 🌹 **Rosa Mística**
    - ⭐ **Estrela Guia**
    - 🌙 **Lua Crescente**
    - 👑 **Coroa Imperial**
    - 🌀 **Portal Místico**
    - 💎 **Cristal Energético**
    - 🐉 **Dragão Ancestral**
    - 🔱 **Tridente de Exu**
    - 🐐 **Bode Sabático (Baphomet)**
    - ⭐ **Pentagrama Dourado**
    - 🧪 **Caldeirão de Bruxa**
    - 🐚 **Jogo de Búzios Sagrados**
    - 🪓 **Machado de Xangô**
    - 🪞 **Espelho de Oxum**
    - 🔥 **Chama Luciferiana**
    - 👁️ **Olho de Hórus / Providência**

### Módulo 5: Motor Financeiro Centralizado e Monetização 360° (`finance`)
Este é o coração comercial da MYSTRA. **Nenhuma comissão é engessada no código.**
- **Tabela de Regras de Comissão Dinâmicas (`CommissionRule`):** O Proprietário define no Painel Administrativo a taxa percentual (`percentageFee`) e/ou taxa fixa em centavos (`fixedFeeCents`) para cada uma das modalidades:
  1. `GIFT` (Presentes virtuais em lives e vídeos)
  2. `LIVE_TICKET` (Ingressos para lives fechadas / participações pagas)
  3. `SUBSCRIPTION` (Assinaturas mensais de criadores / clubes)
  4. `EXCLUSIVE_CONTENT` (Vídeos avulsos pagos / séries digitais)
  5. `BOOK_SALE` (Venda de livros físicos e e-books)
  6. `PHYSICAL_PRODUCT` (Artigos esotéricos, baralhos, imagens, velas, artesanatos)
  7. `COURSE` (Cursos gravados e workshops)
  8. `CONSULTATION` (Consultas de oráculos, tarot, búzios, astrologia, mentorias)
  9. `EVENT_TICKET` (Ingressos para eventos presenciais ou online)
  10. `SPONSORSHIP` (Patrocínios e campanhas de marcas intermediadas pela MYSTRA)
  11. `ADVERTISING` (Anúncios no feed / impulsionamento — 100% receita MYSTRA)
  12. `AFFILIATE` (Comissão de afiliados que indicam vendas no marketplace)
- **Hierarquia de Prioridade da Comissão (sem alterar código):**
  1. Regra específica para uma **Campanha Promocional** ativa;
  2. Regra específica negociada para um **Criador/Vendedor VIP**;
  3. Regra específica de uma **Categoria de Produto**;
  4. Regra padrão da **Modalidade de Monetização**.
- **Separação Contábil Estrita (Ledger de Partidas Dobradas):**
  - Todo pagamento confirmado gera registros imutáveis separando:
    - `grossAmountCents` (Valor bruto pago pelo cliente)
    - `gatewayFeeCents` (Taxa do provedor de pagamento externo)
    - `platformFeeCents` (**Receita Própria da MYSTRA**)
    - `affiliateFeeCents` (Comissão de afiliado, se houver)
    - `creatorNetCents` (**Valor Líquido pertencente ao Criador/Vendedor**)
  - O valor do criador entra primeiro em **Saldo Pendente (`pendingBalanceCents`)** respeitando o prazo de segurança/antifraude e regras de arrependimento (CDC), migrando após liberação para **Saldo Disponível (`availableBalanceCents`)** apto para saque via Pix.

---

## 4. DEPENDÊNCIAS EXTERNAS E INTEGRAÇÕES RECOMENDADAS

Para operar legalmente no Brasil sem manter custódia irregular de valores de terceiros em conta bancária comum (conforme exigido na Seção 9 e normas do Banco Central do Brasil):

1. **Provedor de Pagamentos e Split de Marketplace (PSP):**
   - **Opções Recomendadas no Brasil:** **Pagar.me (Stone)**, **Asaas** ou **Efí (ex-Gerencianet)** / **Mercado Pago Split**.
   - **Por quê:** São instituições de pagamento homologadas pelo Banco Central que suportam **Split de Pagamento nativo**, **Subcontas de Vendedores/Criadores**, **Pix Cobrança Imediata (QR Code dinâmico)**, **Pix Saque/Transferência via API** e **Retenção de Chargeback**.
   - *Nota para Compras In-App (Android/iOS):* Nas lojas Google Play e Apple App Store, pacotes de moedas digitais consumíveis dentro do app podem exigir integração com **Google Play Billing / Apple In-App Purchase (via RevenueCat)**, além de checkout externo/web conforme as políticas vigentes das lojas. O motor financeiro da MYSTRA registra as taxas externas da loja antes de aplicar a divisão de receita.
2. **Infraestrutura de Vídeo, Armazenamento e CDN:**
   - **Armazenamento de Objetos:** Cloudflare R2 (zero custo de tráfego de saída/egress) ou AWS S3.
   - **Streaming de Vídeo Sob Demanda (VOD):** Cloudflare Stream ou Mux Video (transcodificação automática para HLS adaptativo).
   - **Transmissão Ao Vivo (MYSTRA LIVE):** LiveKit Cloud (WebRTC de sub-segundo para lives com múltiplos convidados e chat sincronizado) ou AWS IVS.
3. **Notificações, E-mail e Antifraude:**
   - **Push Mobile:** Expo Push Notifications + Firebase Cloud Messaging (Android) + APNs (iOS).
   - **E-mail Transacional:** Resend ou Amazon SES.
   - **Verificação de Identidade (KYC):** Validação documental integrada ao onboarding da subconta financeira do PSP.

---

## 5. ESTIMATIVA DE CUSTOS DE INFRAESTRUTURA E OPERAÇÃO

Abaixo está o planejamento financeiro de custos técnicos mensais da plataforma, dividido por estágio de crescimento (valores estimados em Reais — BRL):

| Item de Infraestrutura | Fase 1: Lançamento / MVP (Até 2.000 usuários ativos) | Fase 2: Tração Inicial (10.000 a 50.000 usuários) | Fase 3: Escala Nacional (100.000+ usuários ativos) |
| :--- | :--- | :--- | :--- |
| **Servidores Backend & Web (Cloud / VPS / Containers)** | R$ 150 – R$ 300 / mês | R$ 800 – R$ 1.800 / mês | R$ 3.500 – R$ 8.000 / mês |
| **Banco de Dados PostgreSQL Gerenciado + Backups + Redis** | R$ 100 – R$ 250 / mês | R$ 500 – R$ 1.200 / mês | R$ 2.500 – R$ 5.000 / mês |
| **Armazenamento de Mídia + CDN (Cloudflare R2 + CDN)** | R$ 50 – R$ 150 / mês | R$ 400 – R$ 1.200 / mês | R$ 2.500 – R$ 6.500 / mês |
| **Streaming de Lives (WebRTC / RTMP Minutos Assistidos)** | R$ 100 – R$ 350 / mês | R$ 1.200 – R$ 3.500 / mês | R$ 8.000 – R$ 20.000+ / mês *(pago pelas moedas/presentes das lives)* |
| **Contas de Desenvolvedor nas Lojas** | Google Play: US$ 25 (taxa única)<br>Apple Developer: US$ 99 / ano (~R$ 580/ano) | Incluso na anuidade | Incluso na anuidade |
| **Gateway de Pagamentos (Pix / Cartão / Split)** | R$ 0 mensalidade (taxa por transação: ~0,99% a 1,99% no Pix; ~3,49% a 4,99% no Cartão) | Taxa por transação (descontada no fluxo financeiro) | Negociação de taxas reduzidas por volume |
| **TOTAL FIXO MENSAL ESTIMADO** | **R$ 400 a R$ 1.050 / mês** | **R$ 2.900 a R$ 7.700 / mês** | **R$ 16.500 a R$ 39.500 / mês** |

> **Sustentabilidade Comercial:** Os maiores custos variáveis (streaming de lives e processamento de pagamentos) crescem proporcionalmente ao uso comercial. Como a MYSTRA retém comissão configurável sobre moedas/presentes, lives pagas, cursos, consultas, produtos e anúncios, a própria operação financia a escala da infraestrutura.

---

## 6. MATRIZ DE RISCOS E ESTRATÉGIAS DE MITIGAÇÃO

| Categoria de Risco | Descrição do Risco | Mitigação Implementada na Arquitetura MYSTRA |
| :--- | :--- | :--- |
| **1. Risco Financeiro (Fraude, Duplicidade e Chargeback)** | Tentativas de envio duplo de presentes, manipulação de valores no frontend, compras com cartões clonados seguidas de saque rápido via Pix. | • **Zero confiança no frontend:** Todo preço e comissão é calculado no servidor.<br>• **Chave de Idempotência (`idempotencyKey`)** única em toda transação.<br>• **Trava de Saldo Pendente:** Recebíveis de cartão e vendas ficam em `pendingBalance` pelo período de segurança configurável antes de liberar para `availableBalance`.<br>• **Bloqueio de Transação Suspeita:** Painel Admin permite congelar saques e carteiras sob investigação. |
| **2. Risco Regulatório e Tributário (Bitributação e Custódia)** | Receber o dinheiro total dos vendedores na conta da empresa sem split causaria tributação sobre 100% do valor bruto em vez de apenas sobre a comissão da MYSTRA. | • Uso de **Split de Pagamentos na origem** via PSP homologado pelo BACEN.<br>• Separação contábil rigorosa no banco de dados entre `platformFeeCents` (receita da MYSTRA) e `creatorNetCents` (repasse de terceiros). |
| **3. Risco Jurídico e de Moderação (Intolerância Religiosa ou Práticas Ilícitas)** | Conflitos entre diferentes vertentes espirituais, promessas de curas médicas ilegais, golpes financeiros ou charlatanismo. | • **Diretrizes da Comunidade estritas:** Neutralidade absoluta entre vertentes lícitas, mas tolerância zero contra intolerância religiosa, ameaças, exploração de vulneráveis, promessas de cura médica ou conteúdo ilegal.<br>• **Fluxo Completo de Moderação:** Denúncia categorizada $\rightarrow$ Fila humana no Painel Admin $\rightarrow$ Decisão fundamentada $\rightarrow$ Direito de Recurso (`Appeal`) $\rightarrow$ Log de Auditoria imutável. |
| **4. Risco de Aprovação nas Lojas (Apple App Store & Google Play)** | Rejeição do app por falta de moderação de conteúdo gerado por usuário (UGC) ou regras de compras digitais. | • Implementação obrigatória de: (a) Aceite dos Termos no cadastro, (b) Botão de Denunciar Conteúdo/Usuário em todas as telas, (c) Botão de Bloquear Usuário imediato, (d) Exclusão de conta sob demanda (LGPD + exigência Apple). |
| **5. Risco de Explosão de Custos de Vídeo/Live** | Usuários subindo arquivos gigantescos em 4K bruto ou lives ociosas consumindo banda. | • Limite de duração/tamanho por upload, compressão automática para 720p/1080p otimizado (H.264/HLS), encerramento automático de lives sem host ativo e painel de monitoramento de custos de armazenamento/streaming no Admin. |

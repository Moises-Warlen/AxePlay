# 03. MODELAGEM DE DADOS COMPLETA (PRISMA ORM + POSTGRESQL) — MYSTRA

## 1. ARQUITETURA DO BANCO DE DADOS E REGRA FINANCEIRA CENTRALIZADA

O banco de dados relacional em **PostgreSQL** foi modelado para suportar todas as funcionalidades sociais, de streaming, marketplace, agendamento de serviços, publicidade e governança financeira da **MYSTRA**.

### Destaques da Modelagem Financeira:
1. **Valores Monetários Inteiros (`Int` em Centavos):** Para eliminar erros de ponto flutuante (`IEEE 754`), todo valor em Reais (BRL) é armazenado em **centavos** (ex.: `R$ 10,00` = `1000` centavos) e toda taxa percentual é armazenada em **basis points / centésimos de por cento** (ex.: `15,00%` = `1500` bps; `12,50%` = `1250` bps).
2. **Motor de Comissões Dinâmicas (`CommissionRule`):**
   - Permite configurar comissões individualmente para: `GIFT`, `LIVE_TICKET`, `SUBSCRIPTION`, `EXCLUSIVE_CONTENT`, `BOOK_SALE`, `PHYSICAL_PRODUCT`, `DIGITAL_PRODUCT`, `COURSE`, `CONSULTATION`, `EVENT_TICKET`, `SPONSORSHIP`, `ADVERTISING`, `AFFILIATE`.
   - Suporta **taxa percentual** + **taxa fixa em centavos**, com regras específicas por **modalidade**, **categoria**, **vendedor/criador** ou **campanha promocional**, sem jamais fixar 16% no código-fonte.
3. **Separação Estrita de Receita Própria vs. Custódia de Terceiros (`FinancialTransaction` & `Wallet`):**
   - Cada transação registra de forma auditável: `grossAmountCents` (bruto), `externalGatewayFeeCents` (taxa do PSP), `platformCommissionCents` (receita líquida da MYSTRA), `affiliateCommissionCents` (afiliado) e `creatorNetAmountCents` (valor devido ao criador/vendedor).
   - A carteira do criador possui `pendingBalanceCents` (sujeito a prazo de garantia/estorno) e `availableBalanceCents` (liberado para saque via Pix), além de `coinBalance` (saldo de Mystra Coins para enviar presentes).

---

## 2. DIAGRAMA ENTIDADE-RELACIONAMENTO (RESUMO EXECUTIVO)

```mermaid
erDiagram
    User ||--o| Wallet : "possui carteira"
    User ||--o{ Post : "publica vídeos/fotos"
    User ||--o{ LiveStream : "transmite lives"
    User ||--o{ SpiritualCenter : "administra templo/terreiro"
    User ||--o{ Product : "vende no marketplace"
    User ||--o{ ServiceOffering : "oferece consultas"
    User ||--o{ CreatorSubscriptionPlan : "cria planos"
    Community ||--o{ CommunityMember : "possui membros"
    LiveStream ||--o{ GiftTransaction : "recebe presentes"
    Post ||--o{ GiftTransaction : "recebe presentes"
    VirtualGift ||--o{ GiftTransaction : "item enviado"
    CommissionRule ||--o{ FinancialTransaction : "calcula comissão"
    Wallet ||--o{ LedgerEntry : "movimentações"
    Wallet ||--o{ PayoutRequest : "solicita saques Pix"
    User ||--o{ ModerationReport : "denuncia / modera"
    User ||--o{ AuditLog : "gera auditoria"
```

---

## 3. ESQUEMA PRISMA COMPLETO (`schema.prisma`)

Este esquema será utilizado diretamente no pacote `@mystra/database` compartilhado entre Backend, Web e Mobile:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================================
// 1. ENUMS GLOBAIS (PAPÉIS, MODALIDADES DE MONETIZAÇÃO, STATUS)
// ============================================================================

enum UserRole {
  USER        // Conta pública gratuita
  CREATOR     // Criador de conteúdo e vendedor
  MODERATOR   // Moderador de conteúdo e lives
  SUPPORT     // Atendimento e suporte ao usuário
  FINANCE     // Gestão financeira, saques e conciliação
  ADMIN       // Administrador geral
  OWNER       // Proprietário da MYSTRA (controle total)
}

enum AccountStatus {
  ACTIVE
  PENDING_VERIFICATION
  SUSPENDED
  BANNED
}

enum KycStatus {
  NOT_SUBMITTED
  PENDING
  APPROVED
  REJECTED
}

enum MonetizationModality {
  GIFT                // Presentes virtuais (Rosa, Tridente, Bode, Dragão, etc.)
  LIVE_TICKET         // Ingressos de lives exclusivas / participações especiais
  SUBSCRIPTION        // Assinaturas mensais de criadores / clubes
  EXCLUSIVE_CONTENT   // Vídeos avulsos pagos / séries digitais
  BOOK_SALE           // Venda de livros físicos e digitais
  PHYSICAL_PRODUCT    // Produtos esotéricos, baralhos, cartas de búzios, artesanatos
  DIGITAL_PRODUCT     // E-books, apostilas, materiais de estudo
  COURSE              // Cursos gravados e workshops
  CONSULTATION        // Consultas espirituais, leituras de cartas, búzios, oráculos
  EVENT_TICKET        // Eventos presenciais e online
  SPONSORSHIP         // Patrocínios intermediados pela MYSTRA
  ADVERTISING         // Anúncios no feed / vídeos patrocinados (Mystra Ads)
  AFFILIATE           // Comissões de programas de afiliados
}

enum TransactionStatus {
  PENDING             // Aguardando confirmação do provedor
  ESCROW_HOLD         // Pago, em período de segurança no saldo pendente
  AVAILABLE           // Liberado no saldo disponível do criador/vendedor
  COMPLETED           // Finalizado / liquidado
  REFUNDED            // Reembolsado ao comprador
  CHARGEBACK          // Estornado / contestado
  BLOCKED_FRAUD       // Bloqueado pelo sistema antifraude ou administrador
  FAILED              // Falha no pagamento
}

enum PayoutStatus {
  REQUESTED
  UNDER_REVIEW
  APPROVED
  PROCESSING_PIX
  PAID
  REJECTED
}

enum PostVisibility {
  PUBLIC
  FOLLOWERS_ONLY
  SUBSCRIBERS_ONLY
  PAY_PER_VIEW
}

enum ProductType {
  BOOK
  ORACLE_DECK         // Baralhos de cartas, tarot, lenormand, búzios
  ESOTERIC_ITEM       // Velas, cristais, incensos, imagens, ferramentas rituais
  CRAFTWORK           // Artesanato religioso/místico
  STUDY_MATERIAL      // Apostilas, grimórios digitais, PDFs
  COURSE              // Curso completo / workshop
}

enum ReportStatus {
  OPEN
  IN_REVIEW
  ACTION_TAKEN
  DISMISSED
  APPEALED
  APPEAL_RESOLVED
}

// ============================================================================
// 2. USUÁRIOS, PERFIS, AUTENTICAÇÃO E TRADIÇÕES ESPIRITUAIS
// ============================================================================

model User {
  id                    String        @id @default(uuid())
  email                 String        @unique
  username              String        @unique
  passwordHash          String
  displayName           String
  bio                   String?
  avatarUrl             String?
  bannerUrl             String?
  tradition             String?       // Ex: Umbanda, Quimbanda, Luciferianismo, Bruxaria, Wicca, Candomblé, Tarot...
  secondaryTraditions   String[]      // Múltiplas afinidades espirituais
  city                  String?
  state                 String?
  country               String        @default("BR")
  role                  UserRole      @default(USER)
  status                AccountStatus @default(ACTIVE)
  isCreator             Boolean       @default(false)
  isVerified            Boolean       @default(false)
  kycStatus             KycStatus     @default(NOT_SUBMITTED)
  documentCpfCnpj       String?       // Criptografado / restrito para KYC e Nota/Split
  pixKey                String?
  pixKeyType            String?       // CPF, CNPJ, EMAIL, PHONE, EVP
  externalSubaccountId  String?       // ID da subconta no provedor de pagamento (Split)
  birthDate             DateTime?
  isDemoData            Boolean       @default(false) // Identifica dados de demonstração claramente
  termsAcceptedAt       DateTime?
  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt

  // Relacionamentos
  wallet                Wallet?
  posts                 Post[]
  comments              Comment[]
  likes                 PostLike[]
  bookmarks             PostBookmark[]
  watchHistory          WatchHistory[]
  followers             Follow[]                  @relation("UserFollowers")
  following             Follow[]                  @relation("UserFollowing")
  communitiesOwned      Community[]
  communityMemberships  CommunityMember[]
  spiritualCenters      SpiritualCenter[]
  eventsOrganized       SpiritualEvent[]
  eventTickets          EventTicket[]
  liveStreams           LiveStream[]
  products              Product[]
  ordersAsBuyer         MarketplaceOrder[]        @relation("BuyerOrders")
  ordersAsSeller        MarketplaceOrder[]        @relation("SellerOrders")
  serviceOfferings      ServiceOffering[]
  consultationsAsClient ServiceBooking[]          @relation("ClientBookings")
  consultationsAsHost   ServiceBooking[]          @relation("HostBookings")
  subscriptionPlans     CreatorSubscriptionPlan[]
  subscriptionsActive   UserSubscription[]        @relation("SubscriberRelation")
  giftsSent             GiftTransaction[]         @relation("GiftSender")
  giftsReceived         GiftTransaction[]         @relation("GiftReceiver")
  notifications         Notification[]
  messagesSent          DirectMessage[]           @relation("MessageSender")
  messagesReceived      DirectMessage[]           @relation("MessageReceiver")
  blockedUsers          UserBlock[]               @relation("Blocker")
  blockedByUsers        UserBlock[]               @relation("Blocked")
  reportsCreated        ModerationReport[]        @relation("Reporter")
  reportsReceived       ModerationReport[]        @relation("ReportedUser")
  auditLogs             AuditLog[]
}

model Follow {
  id          String   @id @default(uuid())
  followerId  String
  followingId String
  createdAt   DateTime @default(now())

  follower    User     @relation("UserFollowing", fields: [followerId], references: [id], onDelete: Cascade)
  following   User     @relation("UserFollowers", fields: [followingId], references: [id], onDelete: Cascade)

  @@unique([followerId, followingId])
}

model UserBlock {
  id        String   @id @default(uuid())
  blockerId String
  blockedId String
  reason    String?
  createdAt DateTime @default(now())

  blocker   User     @relation("Blocker", fields: [blockerId], references: [id], onDelete: Cascade)
  blocked   User     @relation("Blocked", fields: [blockedId], references: [id], onDelete: Cascade)

  @@unique([blockerId, blockedId])
}

// ============================================================================
// 3. REDE SOCIAL: VÍDEOS, FEED, COMENTÁRIOS, COMUNIDADES E TEMPLOS/TERREIROS
// ============================================================================

model Post {
  id                String         @id @default(uuid())
  authorId          String
  caption           String
  mediaType         String         @default("VIDEO") // VIDEO, IMAGE, TEXT
  videoUrl          String?
  hlsManifestUrl    String?
  thumbnailUrl      String?
  durationSeconds   Int?
  traditionTag      String?
  hashtags          String[]
  locationName      String?
  visibility        PostVisibility @default(PUBLIC)
  priceCents        Int            @default(0) // Para vídeos Pay-Per-View / Conteúdo Exclusivo
  isSponsored       Boolean        @default(false)
  viewsCount        Int            @default(0)
  likesCount        Int            @default(0)
  commentsCount     Int            @default(0)
  sharesCount       Int            @default(0)
  savesCount        Int            @default(0)
  giftsTotalCoins   Int            @default(0)
  communityId       String?
  spiritualCenterId String?
  isDemoData        Boolean        @default(false)
  createdAt         DateTime       @default(now())
  updatedAt         DateTime       @updatedAt

  author            User             @relation(fields: [authorId], references: [id], onDelete: Cascade)
  community         Community?       @relation(fields: [communityId], references: [id])
  spiritualCenter   SpiritualCenter? @relation(fields: [spiritualCenterId], references: [id])
  comments          Comment[]
  likes             PostLike[]
  bookmarks         PostBookmark[]
  watchHistory      WatchHistory[]
  giftTransactions  GiftTransaction[]
}

model Comment {
  id        String    @id @default(uuid())
  postId    String
  authorId  String
  parentId  String?
  content   String
  likesCount Int      @default(0)
  createdAt DateTime  @default(now())

  post      Post      @relation(fields: [postId], references: [id], onDelete: Cascade)
  author    User      @relation(fields: [authorId], references: [id], onDelete: Cascade)
  parent    Comment?  @relation("CommentReplies", fields: [parentId], references: [id])
  replies   Comment[] @relation("CommentReplies")
}

model PostLike {
  id        String   @id @default(uuid())
  postId    String
  userId    String
  createdAt DateTime @default(now())

  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([postId, userId])
}

model PostBookmark {
  id        String   @id @default(uuid())
  postId    String
  userId    String
  createdAt DateTime @default(now())

  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([postId, userId])
}

model WatchHistory {
  id             String   @id @default(uuid())
  userId         String
  postId         String
  watchedSeconds Int      @default(0)
  completed      Boolean  @default(false)
  viewedAt       DateTime @default(now())

  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  post           Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
}

model Community {
  id           String            @id @default(uuid())
  slug         String            @unique
  name         String
  description  String
  tradition    String            // Umbanda, Quimbanda, Luciferianismo, Bruxaria, Wicca, Candomblé, Oráculos, etc.
  iconUrl      String?
  bannerUrl    String?
  isPrivate    Boolean           @default(false)
  creatorId    String
  membersCount Int               @default(1)
  isDemoData   Boolean           @default(false)
  createdAt    DateTime          @default(now())

  creator      User              @relation(fields: [creatorId], references: [id])
  members      CommunityMember[]
  posts        Post[]
}

model CommunityMember {
  id          String    @id @default(uuid())
  communityId String
  userId      String
  role        String    @default("MEMBER") // MEMBER, MODERATOR, ADMIN
  joinedAt    DateTime  @default(now())

  community   Community @relation(fields: [communityId], references: [id], onDelete: Cascade)
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([communityId, userId])
}

// Páginas de Templos, Terreiros, Covens, Ordens e Organizações
model SpiritualCenter {
  id            String           @id @default(uuid())
  slug          String           @unique
  name          String           // Ex: Terreiro de Oxalá, Templo Estrela da Manhã, Coven Lua Negra...
  type          String           // Terreiro, Templo, Ilê, Roça, Coven, Ordem Iniciática, Casa Esotérica
  tradition     String
  description   String
  foundedYear   Int?
  city          String
  state         String
  address       String?
  latitude      Float?
  longitude     Float?
  phone         String?
  websiteUrl    String?
  avatarUrl     String?
  bannerUrl     String?
  ownerId       String
  followersCount Int             @default(0)
  isVerified    Boolean          @default(false)
  isDemoData    Boolean          @default(false)
  createdAt     DateTime         @default(now())

  owner         User             @relation(fields: [ownerId], references: [id])
  posts         Post[]
  events        SpiritualEvent[]
}

// ============================================================================
// 4. EVENTOS, LIVES (MYSTRA LIVE) E LOJA DE PRESENTES VIRTUAIS
// ============================================================================

model SpiritualEvent {
  id                String           @id @default(uuid())
  title             String
  description       String
  category          String           // Gira, Ritual, Palestra, Curso, Encontro, Festival
  tradition         String
  startDate         DateTime
  endDate           DateTime?
  isOnline          Boolean          @default(false)
  locationName      String?
  city              String?
  state             String?
  bannerUrl         String?
  ticketPriceCents  Int              @default(0) // 0 = Gratuito
  capacity          Int?
  ticketsSold       Int              @default(0)
  organizerId       String
  spiritualCenterId String?
  isDemoData        Boolean          @default(false)
  createdAt         DateTime         @default(now())

  organizer         User             @relation(fields: [organizerId], references: [id])
  spiritualCenter   SpiritualCenter? @relation(fields: [spiritualCenterId], references: [id])
  tickets           EventTicket[]
}

model EventTicket {
  id            String         @id @default(uuid())
  eventId       String
  buyerId       String
  qrCodeToken   String         @unique
  paidCents     Int
  transactionId String?
  checkedInAt   DateTime?
  createdAt     DateTime       @default(now())

  event         SpiritualEvent @relation(fields: [eventId], references: [id])
  buyer         User           @relation(fields: [buyerId], references: [id])
}

model LiveStream {
  id                  String            @id @default(uuid())
  hostId              String
  title               String
  tradition           String?
  thumbnailUrl        String?
  status              String            @default("LIVE") // SCHEDULED, LIVE, ENDED
  streamKey           String            @unique
  playbackUrl         String?
  isExclusive         Boolean           @default(false)
  ticketPriceCents    Int               @default(0)
  viewerCountCurrent  Int               @default(0)
  viewerCountPeak     Int               @default(0)
  totalGiftsCoins     Int               @default(0)
  totalRevenueCents   Int               @default(0)
  guestIds            String[]          // Suporte a convidados na live (multi-host)
  moderatorIds        String[]
  startedAt           DateTime          @default(now())
  endedAt             DateTime?
  isDemoData          Boolean           @default(false)

  host                User              @relation(fields: [hostId], references: [id])
  giftTransactions    GiftTransaction[]
  chatMessages        LiveChatMessage[]
}

model LiveChatMessage {
  id           String     @id @default(uuid())
  liveStreamId String
  senderId     String
  senderName   String
  senderAvatar String?
  message      String
  isHighlighted Boolean   @default(false) // Mensagem especial paga / Superchat
  createdAt    DateTime   @default(now())

  liveStream   LiveStream @relation(fields: [liveStreamId], references: [id], onDelete: Cascade)
}

model VirtualGift {
  id                String            @id @default(uuid())
  code              String            @unique // rosa_mistica, tridente_exu, bode_sabatico, dragao_ancestral...
  name              String
  iconEmoji         String
  animationType     String            @default("STANDARD") // STANDARD, GOLDEN_BURST, FULLSCREEN_PORTAL
  coinCost          Int               // Preço em Mystra Coins
  baseValueCents    Int               // Valor base em centavos de Real (ex: 150 moedas = 1500 centavos = R$ 15,00)
  traditionCategory String            @default("Universal")
  isActive          Boolean           @default(true)
  sortOrder         Int               @default(0)
  createdAt         DateTime          @default(now())

  transactions      GiftTransaction[]
}

model GiftTransaction {
  id                     String      @id @default(uuid())
  idempotencyKey         String      @unique
  giftId                 String
  senderId               String
  receiverId             String
  liveStreamId           String?
  postId                 String?
  quantity               Int         @default(1)
  totalCoinsSpent        Int
  grossValueCents        Int
  platformCommissionCents Int
  creatorNetCents        Int
  financialTransactionId String?
  createdAt              DateTime    @default(now())

  gift                   VirtualGift @relation(fields: [giftId], references: [id])
  sender                 User        @relation("GiftSender", fields: [senderId], references: [id])
  receiver               User        @relation("GiftReceiver", fields: [receiverId], references: [id])
  liveStream             LiveStream? @relation(fields: [liveStreamId], references: [id])
  post                   Post?       @relation(fields: [postId], references: [id])
}

// ============================================================================
// 5. MOTOR FINANCEIRO CENTRALIZADO, CARTEIRA, COMISSÕES DINÂMICAS E PIX
// ============================================================================

model CommissionRule {
  id                  String               @id @default(uuid())
  name                String               // Ex: "Comissão Padrão Presentes", "Comissão Consultas Oraculares"
  modality            MonetizationModality
  categorySlug        String?              // Opcional: regra específica por categoria
  specificUserId      String?              // Opcional: regra negociada para um criador/vendedor específico
  campaignCode        String?              // Opcional: campanha promocional temporária
  percentageBps       Int                  // Ex: 1500 = 15.00%, 2000 = 20.00%, 1250 = 12.50% (Configurável pelo Admin!)
  fixedFeeCents       Int                  @default(0) // Taxa fixa adicional em centavos, se aplicável
  escrowDays          Int                  @default(7) // Dias de segurança antes de liberar do saldo pendente para disponível
  isActive            Boolean              @default(true)
  updatedByAdminId    String?
  createdAt           DateTime             @default(now())
  updatedAt           DateTime             @updatedAt

  transactions        FinancialTransaction[]
}

model Wallet {
  id                    String               @id @default(uuid())
  userId                String               @unique
  coinBalance           Int                  @default(0) // Saldo de Moedas Místicas do usuário para enviar presentes
  pendingBalanceCents   Int                  @default(0) // Saldo pendente do criador/vendedor (aguardando liberação)
  availableBalanceCents Int                  @default(0) // Saldo disponível para saque via Pix
  totalEarnedCents      Int                  @default(0) // Histórico acumulado ganho pelo criador
  totalWithdrawnCents   Int                  @default(0) // Total já sacado via Pix
  isFrozen              Boolean              @default(false) // Bloqueio preventivo antifraude
  updatedAt             DateTime             @updatedAt

  user                  User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
  ledgerEntries         LedgerEntry[]
  payoutRequests        PayoutRequest[]
}

model FinancialTransaction {
  id                      String               @id @default(uuid())
  idempotencyKey          String               @unique
  modality                MonetizationModality
  status                  TransactionStatus    @default(PENDING)
  buyerId                 String?
  beneficiaryId           String?              // Criador ou Vendedor que recebe
  affiliateId             String?              // Afiliado, se houver
  commissionRuleId        String?
  description             String
  paymentMethod           String               @default("PIX") // PIX, CREDIT_CARD, COINS, IN_APP_PURCHASE
  externalProvider        String               @default("ASAAS_PAGARME")
  externalReferenceId     String?              @unique
  grossAmountCents        Int                  // Valor total pago pelo cliente
  externalGatewayFeeCents Int                  @default(0) // Taxa cobrada pelo PSP/Loja
  platformCommissionCents Int                  // Receita Própria da MYSTRA
  affiliateCommissionCents Int                 @default(0)
  creatorNetAmountCents   Int                  // Valor líquido destinado ao Criador/Vendedor
  appliedPercentageBps    Int                  // Snapshot da % aplicada no momento da venda
  appliedFixedFeeCents    Int                  @default(0)
  releaseAvailableAt      DateTime?            // Data em que migra de Pendente para Disponível
  isFlaggedSuspect        Boolean              @default(false)
  fraudNotes              String?
  isDemoData              Boolean              @default(false)
  createdAt               DateTime             @default(now())
  updatedAt               DateTime             @updatedAt

  commissionRule          CommissionRule?      @relation(fields: [commissionRuleId], references: [id])
  ledgerEntries           LedgerEntry[]
}

model LedgerEntry {
  id                     String               @id @default(uuid())
  walletId               String
  financialTransactionId String?
  entryType              String               // CREDIT_PENDING, RELEASE_TO_AVAILABLE, DEBIT_PAYOUT, REFUND_DEDUCTION, COIN_PURCHASE, COIN_SPEND
  amountCents            Int                  @default(0)
  coinDelta              Int                  @default(0)
  balanceAfterCents      Int                  @default(0)
  description            String
  createdAt              DateTime             @default(now())

  wallet                 Wallet               @relation(fields: [walletId], references: [id])
  financialTransaction   FinancialTransaction? @relation(fields: [financialTransactionId], references: [id])
}

model PayoutRequest {
  id                  String       @id @default(uuid())
  walletId            String
  userId              String
  amountCents         Int
  payoutFeeCents      Int          @default(0)
  netPayoutCents      Int
  pixKey              String
  pixKeyType          String
  status              PayoutStatus @default(REQUESTED)
  externalTransferId  String?
  receiptUrl          String?
  reviewedByAdminId   String?
  rejectionReason     String?
  requestedAt         DateTime     @default(now())
  processedAt         DateTime?

  wallet              Wallet       @relation(fields: [walletId], references: [id])
}

// ============================================================================
// 6. MARKETPLACE, SERVIÇOS (ORÁCULOS/CONSULTAS), ASSINATURAS E PUBLICIDADE
// ============================================================================

model Product {
  id                String             @id @default(uuid())
  sellerId          String
  title             String
  slug              String             @unique
  description       String
  productType       ProductType
  category          String             // Livros, Baralhos, Búzios, Produtos Esotéricos, Artesanatos, Cursos...
  tradition         String?
  priceCents        Int
  stockQuantity     Int                @default(10)
  isDigital         Boolean            @default(false)
  digitalFileUrl    String?
  imageUrls         String[]
  affiliateBps      Int                @default(1000) // % opcional para afiliados que indicarem o produto
  ratingAverage     Float              @default(5.0)
  reviewsCount      Int                @default(0)
  salesCount        Int                @default(0)
  isActive          Boolean            @default(true)
  isDemoData        Boolean            @default(false)
  createdAt         DateTime           @default(now())

  seller            User               @relation(fields: [sellerId], references: [id])
  orders            MarketplaceOrder[]
}

model MarketplaceOrder {
  id                     String   @id @default(uuid())
  productId              String
  buyerId                String
  sellerId               String
  quantity               Int      @default(1)
  totalPriceCents        Int
  shippingCents          Int      @default(0)
  trackingCode           String?
  deliveryStatus         String   @default("PROCESSING") // PROCESSING, SHIPPED, DELIVERED, DIGITAL_UNLOCKED, CANCELLED
  financialTransactionId String?
  buyerRating            Int?
  buyerReview            String?
  createdAt              DateTime @default(now())

  product                Product  @relation(fields: [productId], references: [id])
  buyer                  User     @relation("BuyerOrders", fields: [buyerId], references: [id])
  seller                 User     @relation("SellerOrders", fields: [sellerId], references: [id])
}

model ServiceOffering {
  id              String           @id @default(uuid())
  hostId          String
  title           String           // Ex: "Leitura Completa de Tarot Terapêutico", "Jogo de Búzios Tradicional"
  description     String
  category        String           // Cartomancia, Búzios, Astrologia, Consultoria Espiritual, Mentoria
  durationMinutes Int              @default(60)
  priceCents      Int
  isActive        Boolean          @default(true)
  isDemoData      Boolean          @default(false)
  createdAt       DateTime         @default(now())

  host            User             @relation(fields: [hostId], references: [id])
  bookings        ServiceBooking[]
}

model ServiceBooking {
  id                     String          @id @default(uuid())
  serviceId              String
  clientId               String
  hostId                 String
  scheduledAt            DateTime
  status                 String          @default("CONFIRMED") // PENDING, CONFIRMED, COMPLETED, CANCELLED
  meetingRoomUrl         String?
  priceCents             Int
  financialTransactionId String?
  createdAt              DateTime        @default(now())

  service                ServiceOffering @relation(fields: [serviceId], references: [id])
  client                 User            @relation("ClientBookings", fields: [clientId], references: [id])
  host                   User            @relation("HostBookings", fields: [hostId], references: [id])
}

model CreatorSubscriptionPlan {
  id            String             @id @default(uuid())
  creatorId     String
  name          String             // Ex: "Círculo Interno", "Iniciados do Templo"
  description   String
  priceCents    Int                // Mensalidade definida pelo criador
  benefits      String[]
  isActive      Boolean            @default(true)
  createdAt     DateTime           @default(now())

  creator       User               @relation(fields: [creatorId], references: [id])
  subscriptions UserSubscription[]
}

model UserSubscription {
  id               String                  @id @default(uuid())
  planId           String
  subscriberId     String
  status           String                  @default("ACTIVE") // ACTIVE, CANCELLED, EXPIRED
  currentPeriodEnd DateTime
  createdAt        DateTime                @default(now())

  plan             CreatorSubscriptionPlan @relation(fields: [planId], references: [id])
  subscriber       User                    @relation("SubscriberRelation", fields: [subscriberId], references: [id])
}

model AdCampaign {
  id                     String   @id @default(uuid())
  advertiserName         String
  title                  String
  targetTraditions       String[]
  mediaUrl               String
  destinationUrl         String
  campaignType           String   // FEED_AD, SPONSORED_VIDEO, CREATOR_SPONSORSHIP
  budgetCents            Int
  spentCents             Int      @default(0)
  impressionsCount       Int      @default(0)
  clicksCount            Int      @default(0)
  status                 String   @default("ACTIVE")
  financialTransactionId String?
  createdAt              DateTime @default(now())
}

// ============================================================================
// 7. COMUNICAÇÃO, NOTIFICAÇÕES, MODERAÇÃO E AUDITORIA
// ============================================================================

model DirectMessage {
  id         String   @id @default(uuid())
  senderId   String
  receiverId String
  content    String
  isRead     Boolean  @default(false)
  createdAt  DateTime @default(now())

  sender     User     @relation("MessageSender", fields: [senderId], references: [id], onDelete: Cascade)
  receiver   User     @relation("MessageReceiver", fields: [receiverId], references: [id], onDelete: Cascade)
}

model Notification {
  id        String   @id @default(uuid())
  userId    String
  type      String   // FOLLOW, LIKE, COMMENT, LIVE_STARTED, GIFT_RECEIVED, PIX_RECEIVED, SALE_COMPLETED, MODERATION
  title     String
  body      String
  actionUrl String?
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model ModerationReport {
  id                 String       @id @default(uuid())
  reporterId         String
  reportedUserId     String?
  targetType         String       // POST, COMMENT, LIVE, USER, PRODUCT, COMMUNITY
  targetId           String
  reasonCategory     String       // RELIGIOUS_INTOLERANCE, SCAM_FRAUD, HARASSMENT, MINOR_SAFETY, ILLEGAL_CONTENT, PRIVACY
  description        String
  status             ReportStatus @default(OPEN)
  moderatorId        String?
  decisionNotes      String?      // Justificativa humana obrigatória
  appealText         String?      // Recurso enviado pelo usuário afetado
  appealDecisionNote String?
  createdAt          DateTime     @default(now())
  resolvedAt         DateTime?

  reporter           User         @relation("Reporter", fields: [reporterId], references: [id])
  reportedUser       User?        @relation("ReportedUser", fields: [reportedUserId], references: [id])
}

model AuditLog {
  id          String   @id @default(uuid())
  actorId     String
  actorRole   UserRole
  action      String   // Ex: UPDATE_COMMISSION_RULE, APPROVE_PAYOUT, SUSPEND_USER, FREEZE_WALLET
  entityType  String
  entityId    String
  oldValue    Json?
  newValue    Json?
  ipAddress   String?
  createdAt   DateTime @default(now())

  actor       User     @relation(fields: [actorId], references: [id])
}
```

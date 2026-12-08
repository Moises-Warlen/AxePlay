import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

export function hashPassword(password: string): string {
  const salt = 'mystra_sacred_salt_2026';
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
}

async function main() {
  console.log('✨ Iniciando Seed da plataforma MYSTRA (Dados de Demonstração identificados com [DEMO])...');

  // Limpa dados anteriores para seed idempotente
  await prisma.auditLog.deleteMany();
  await prisma.moderationReport.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.directMessage.deleteMany();
  await prisma.adCampaign.deleteMany();
  await prisma.userSubscription.deleteMany();
  await prisma.creatorSubscriptionPlan.deleteMany();
  await prisma.serviceBooking.deleteMany();
  await prisma.serviceOffering.deleteMany();
  await prisma.marketplaceOrder.deleteMany();
  await prisma.product.deleteMany();
  await prisma.payoutRequest.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.financialTransaction.deleteMany();
  await prisma.commissionRule.deleteMany();
  await prisma.giftTransaction.deleteMany();
  await prisma.virtualGift.deleteMany();
  await prisma.liveChatMessage.deleteMany();
  await prisma.liveStream.deleteMany();
  await prisma.eventTicket.deleteMany();
  await prisma.spiritualEvent.deleteMany();
  await prisma.postBookmark.deleteMany();
  await prisma.postLike.deleteMany();
  await prisma.watchHistory.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.spiritualCenter.deleteMany();
  await prisma.communityMember.deleteMany();
  await prisma.community.deleteMany();
  await prisma.userBlock.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.wallet.deleteMany();
  await prisma.user.deleteMany();

  const defaultPass = hashPassword('Mystra@2026');

  // ==========================================================================
  // 1. USUÁRIOS (PROPRIETÁRIO, CRIADORES DE DIVERSAS VERTENTES E PÚBLICO)
  // ==========================================================================
  const owner = await prisma.user.create({
    data: {
      email: 'admin@mystra.app',
      username: 'mystra_owner',
      passwordHash: defaultPass,
      displayName: 'Moisés — Proprietário MYSTRA',
      bio: 'Guardião e Administrador Geral do Ecossistema MYSTRA. Conectando todas as sendas espirituais.',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
      tradition: 'Universalista & Ocultismo',
      city: 'São Paulo',
      state: 'SP',
      role: 'OWNER',
      isCreator: true,
      isVerified: true,
      kycStatus: 'APPROVED',
      pixKey: 'financeiro@mystra.app',
      pixKeyType: 'EMAIL',
      isDemoData: true,
      termsAcceptedAt: new Date(),
    },
  });

  const paiOgum = await prisma.user.create({
    data: {
      email: 'ogum@mystra.app',
      username: 'ogum_da_fe',
      passwordHash: defaultPass,
      displayName: 'Pai Carlos de Ogum [DEMO]',
      bio: 'Sacerdote de Umbanda e Candomblé • Sabedoria dos Orixás, Ervas Sagradas e Búzios. Axé e respeito a todos os caminhos!',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900&auto=format&fit=crop&q=80',
      tradition: 'Umbanda & Candomblé',
      city: 'São Paulo',
      state: 'SP',
      role: 'CREATOR',
      isCreator: true,
      isVerified: true,
      kycStatus: 'APPROVED',
      pixKey: '11999990001',
      pixKeyType: 'PHONE',
      isDemoData: true,
      termsAcceptedAt: new Date(),
    },
  });

  const ladyHecate = await prisma.user.create({
    data: {
      email: 'hecate@mystra.app',
      username: 'lady_hecate_noctis',
      passwordHash: defaultPass,
      displayName: 'Morgana Noctis [DEMO]',
      bio: 'Alta Sacerdotisa • Bruxaria Tradicional, Wicca, Luciferianismo Filosófico & Tarot de Thoth. Grimórios, Rituais Lunares e Oráculos.',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=900&auto=format&fit=crop&q=80',
      tradition: 'Bruxaria, Wicca & Ocultismo',
      city: 'Curitiba',
      state: 'PR',
      role: 'CREATOR',
      isCreator: true,
      isVerified: true,
      kycStatus: 'APPROVED',
      pixKey: 'morgana@mystra.app',
      pixKeyType: 'EMAIL',
      isDemoData: true,
      termsAcceptedAt: new Date(),
    },
  });

  const mestreExu = await prisma.user.create({
    data: {
      email: 'quimbanda@mystra.app',
      username: 'guardiao_7_encruzilhadas',
      passwordHash: defaultPass,
      displayName: 'Tata Rafael das 7 Encruzilhadas [DEMO]',
      bio: 'Mestre de Quimbanda, Kimbanda e Tradição Luciferiana • Estudos sérios sobre Guardiões, Exus, Pombagiras e Alta Magia.',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
      tradition: 'Quimbanda & Luciferianismo',
      city: 'Rio de Janeiro',
      state: 'RJ',
      role: 'CREATOR',
      isCreator: true,
      isVerified: true,
      kycStatus: 'APPROVED',
      pixKey: '21988887777',
      pixKeyType: 'PHONE',
      isDemoData: true,
      termsAcceptedAt: new Date(),
    },
  });

  const maeJanaina = await prisma.user.create({
    data: {
      email: 'janaina@mystra.app',
      username: 'mae_janaina_oxum',
      passwordHash: defaultPass,
      displayName: 'Mãe Janaína de Oxum [DEMO]',
      bio: 'Iyalorixá • Cartomancia, Búzios, Banhos de Prosperidade e Amor Próprio. Ora Yê Yê Ô!',
      avatarUrl: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=300&auto=format&fit=crop&q=80',
      tradition: 'Candomblé & Oráculos',
      city: 'Salvador',
      state: 'BA',
      role: 'CREATOR',
      isCreator: true,
      isVerified: true,
      kycStatus: 'APPROVED',
      pixKey: 'janaina@mystra.app',
      pixKeyType: 'EMAIL',
      isDemoData: true,
      termsAcceptedAt: new Date(),
    },
  });

  const publicUser = await prisma.user.create({
    data: {
      email: 'usuario@mystra.app',
      username: 'buscador_astral',
      passwordHash: defaultPass,
      displayName: 'Lucas Buscador [DEMO]',
      bio: 'Estudante de espiritualidade, tarot, ocultismo e tradições ancestrais.',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&auto=format&fit=crop&q=80',
      tradition: 'Esoterismo & Cartomancia',
      city: 'Belo Horizonte',
      state: 'MG',
      role: 'USER',
      isCreator: false,
      isVerified: false,
      kycStatus: 'NOT_SUBMITTED',
      isDemoData: true,
      termsAcceptedAt: new Date(),
    },
  });

  // ==========================================================================
  // 2. CARTEIRAS (WALLETS) INICIAIS
  // ==========================================================================
  await prisma.wallet.createMany({
    data: [
      {
        userId: owner.id,
        coinBalance: 5000,
        pendingBalanceCents: 185000,
        availableBalanceCents: 642000,
        totalEarnedCents: 1480000,
        totalWithdrawnCents: 653000,
      },
      {
        userId: paiOgum.id,
        coinBalance: 1200,
        pendingBalanceCents: 94500,    // R$ 945,00 pendente
        availableBalanceCents: 328000, // R$ 3.280,00 disponível para saque Pix
        totalEarnedCents: 785000,      // R$ 7.850,00 ganhos
        totalWithdrawnCents: 362500,
      },
      {
        userId: ladyHecate.id,
        coinBalance: 850,
        pendingBalanceCents: 142000,
        availableBalanceCents: 419000,
        totalEarnedCents: 910000,
        totalWithdrawnCents: 349000,
      },
      {
        userId: mestreExu.id,
        coinBalance: 1500,
        pendingBalanceCents: 112000,
        availableBalanceCents: 289000,
        totalEarnedCents: 640000,
        totalWithdrawnCents: 239000,
      },
      {
        userId: maeJanaina.id,
        coinBalance: 600,
        pendingBalanceCents: 68000,
        availableBalanceCents: 215000,
        totalEarnedCents: 490000,
        totalWithdrawnCents: 207000,
      },
      {
        userId: publicUser.id,
        coinBalance: 2500, // 2.500 Mystra Coins para testar envio de presentes!
        pendingBalanceCents: 0,
        availableBalanceCents: 0,
        totalEarnedCents: 0,
        totalWithdrawnCents: 0,
      },
    ],
  });

  // ==========================================================================
  // 3. REGRAS DE COMISSÃO DINÂMICAS (NÃO FIXADAS EM 16% — TOTALMENTE CONFIGURÁVEIS)
  // ==========================================================================
  const rules = await Promise.all([
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Presentes Virtuais (Rosa, Tridente, Bode, Dragão, etc.)',
        modality: 'GIFT',
        percentageBps: 3000, // 30.00% para a MYSTRA, 70.00% para o Criador (ajustável no Admin!)
        fixedFeeCents: 0,
        escrowDays: 2,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Lives Pagas e Ingressos Ao Vivo',
        modality: 'LIVE_TICKET',
        percentageBps: 2000, // 20.00%
        fixedFeeCents: 100,  // + R$ 1,00 fixo
        escrowDays: 3,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Clubes de Assinatura de Criadores',
        modality: 'SUBSCRIPTION',
        percentageBps: 1500, // 15.00%
        fixedFeeCents: 0,
        escrowDays: 7,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Conteúdos Exclusivos (Vídeos Pay-Per-View)',
        modality: 'EXCLUSIVE_CONTENT',
        percentageBps: 1800, // 18.00%
        fixedFeeCents: 0,
        escrowDays: 7,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Vendas de Livros e Grimórios',
        modality: 'BOOK_SALE',
        percentageBps: 1200, // 12.00%
        fixedFeeCents: 150,  // + R$ 1,50
        escrowDays: 7,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Produtos Esotéricos, Baralhos, Búzios e Artesanato',
        modality: 'PHYSICAL_PRODUCT',
        percentageBps: 1400, // 14.00%
        fixedFeeCents: 200,  // + R$ 2,00
        escrowDays: 10,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Cursos Gravados e Workshops',
        modality: 'COURSE',
        percentageBps: 1500, // 15.00%
        fixedFeeCents: 0,
        escrowDays: 7,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Consultas Espirituais, Cartomancia, Tarot e Búzios',
        modality: 'CONSULTATION',
        percentageBps: 1750, // 17.50%
        fixedFeeCents: 0,
        escrowDays: 3,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Ingressos de Eventos Presenciais e Giras/Rituais',
        modality: 'EVENT_TICKET',
        percentageBps: 1000, // 10.00%
        fixedFeeCents: 100,
        escrowDays: 5,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Comissão sobre Patrocínios Intermediados pela MYSTRA',
        modality: 'SPONSORSHIP',
        percentageBps: 2200, // 22.00%
        fixedFeeCents: 0,
        escrowDays: 5,
      },
    }),
    prisma.commissionRule.create({
      data: {
        name: 'Receita de Publicidade Direta (Mystra Ads)',
        modality: 'ADVERTISING',
        percentageBps: 10000, // 100% Receita da Plataforma
        fixedFeeCents: 0,
        escrowDays: 0,
      },
    }),
  ]);

  // ==========================================================================
  // 4. LOJA DE PRESENTES VIRTUAIS COMPLETA (ROSA, TRIDENTE DE EXU, BODE, DRAGÃO...)
  // ==========================================================================
  const giftsData = [
    {
      code: 'rosa_mistica',
      name: 'Rosa Mística',
      iconEmoji: '🌹',
      animationType: 'STANDARD',
      coinCost: 5,
      baseValueCents: 50,
      traditionCategory: 'Universal / Pombagira / Amor',
      description: 'Oferenda de carinho, beleza e reverência espiritual.',
      sortOrder: 1,
    },
    {
      code: 'chama_sagrada',
      name: 'Vela & Chama Sagrada',
      iconEmoji: '🕯️',
      animationType: 'STANDARD',
      coinCost: 10,
      baseValueCents: 100,
      traditionCategory: 'Universal / Firmeza',
      description: 'Ilumina a transmissão e envia firmeza ao criador.',
      sortOrder: 2,
    },
    {
      code: 'estrela_guia',
      name: 'Estrela Guia',
      iconEmoji: '⭐',
      animationType: 'STANDARD',
      coinCost: 20,
      baseValueCents: 200,
      traditionCategory: 'Esoterismo & Luz Astral',
      description: 'Brilho estelar de orientação e sabedoria.',
      sortOrder: 3,
    },
    {
      code: 'lua_mistica',
      name: 'Lua Tripla Mística',
      iconEmoji: '🌙',
      animationType: 'STANDARD',
      coinCost: 35,
      baseValueCents: 350,
      traditionCategory: 'Wicca & Bruxaria',
      description: 'Símbolo da Deusa e dos mistérios noturnos.',
      sortOrder: 4,
    },
    {
      code: 'cristal_energia',
      name: 'Cristal Energético',
      iconEmoji: '💎',
      animationType: 'GOLDEN_BURST',
      coinCost: 50,
      baseValueCents: 500,
      traditionCategory: 'Esoterismo & Xamanismo',
      description: 'Amplificador de alta vibração e prosperidade.',
      sortOrder: 5,
    },
    {
      code: 'buzios_sagrados',
      name: 'Búzios do Destino',
      iconEmoji: '🐚',
      animationType: 'GOLDEN_BURST',
      coinCost: 75,
      baseValueCents: 750,
      traditionCategory: 'Candomblé, Umbanda & Oráculos',
      description: 'A voz ancestral do oráculo sagrado.',
      sortOrder: 6,
    },
    {
      code: 'caldeirao_bruxa',
      name: 'Caldeirão de Hécate',
      iconEmoji: '🧪',
      animationType: 'GOLDEN_BURST',
      coinCost: 100,
      baseValueCents: 1000,
      traditionCategory: 'Bruxaria & Alquimia',
      description: 'Transmutação, magia antiga e poções de sabedoria.',
      sortOrder: 7,
    },
    {
      code: 'tridente_exu',
      name: 'Tridente de Exu',
      iconEmoji: '🔱',
      animationType: 'GOLDEN_BURST',
      coinCost: 150,
      baseValueCents: 1500,
      traditionCategory: 'Quimbanda, Kimbanda & Umbanda',
      description: 'Laroyê! Força, abertura de caminhos e proteção dos Guardiões.',
      sortOrder: 8,
    },
    {
      code: 'machado_xango',
      name: 'Machado de Xangô & Ouro de Oxum',
      iconEmoji: '🪓',
      animationType: 'GOLDEN_BURST',
      coinCost: 200,
      baseValueCents: 2000,
      traditionCategory: 'Matrizes Africanas',
      description: 'Justiça suprema, equilíbrio e riqueza dourada.',
      sortOrder: 9,
    },
    {
      code: 'pentagrama_imperial',
      name: 'Pentagrama Imperial',
      iconEmoji: '✡️',
      animationType: 'GOLDEN_BURST',
      coinCost: 250,
      baseValueCents: 2500,
      traditionCategory: 'Ocultismo & Alta Magia',
      description: 'Domínio dos cinco elementos e geometria oculta.',
      sortOrder: 10,
    },
    {
      code: 'bode_sabatico',
      name: 'Bode Sabático (Baphomet)',
      iconEmoji: '🐐',
      animationType: 'FULLSCREEN_PORTAL',
      coinCost: 350,
      baseValueCents: 3500,
      traditionCategory: 'Ocultismo, Luciferianismo & Satanismo',
      description: 'Solve et Coagula — Sabedoria oculta, dualidade e iluminação.',
      sortOrder: 11,
    },
    {
      code: 'coroa_imperial',
      name: 'Coroa Real Mística',
      iconEmoji: '👑',
      animationType: 'FULLSCREEN_PORTAL',
      coinCost: 500,
      baseValueCents: 5000,
      traditionCategory: 'Universal / Soberania',
      description: 'Coroação máxima para grandes mestres e sacerdotes na live.',
      sortOrder: 12,
    },
    {
      code: 'portal_mistico',
      name: 'Portal Astral Místico',
      iconEmoji: '🌀',
      animationType: 'FULLSCREEN_PORTAL',
      coinCost: 1000,
      baseValueCents: 10000,
      traditionCategory: 'Viagem Astral & Magia Cerimonial',
      description: 'Abre um portal dimensional dourado e roxo em toda a tela da live!',
      sortOrder: 13,
    },
    {
      code: 'dragao_ancestral',
      name: 'Dragão Guardião Ancestral',
      iconEmoji: '🐉',
      animationType: 'FULLSCREEN_PORTAL',
      coinCost: 2500,
      baseValueCents: 25000,
      traditionCategory: 'Magia Draconiana & Poder Primordial',
      description: 'O presente supremo da MYSTRA! Animação épica em tela cheia.',
      sortOrder: 14,
    },
  ];

  for (const g of giftsData) {
    await prisma.virtualGift.create({ data: g });
  }

  // ==========================================================================
  // 5. PÁGINAS DE TEMPLOS, TERREIROS, COVENS E ORDENS
  // ==========================================================================
  const terreiroOxala = await prisma.spiritualCenter.create({
    data: {
      slug: 'terreiro-de-oxala-sp',
      name: 'Terreiro Ilê Axé de Oxalá & Ogum [DEMO]',
      type: 'Terreiro de Umbanda e Candomblé',
      tradition: 'Umbanda & Candomblé',
      description: 'Fundado em 1998, o Terreiro é um espaço de fé, respeito, caridade e tradição ancestral. Trabalhamos com todos os Orixás, Guias e Guardiões.',
      foundedYear: 1998,
      city: 'São Paulo',
      state: 'SP',
      address: 'Av. das Tradições, 777 — Zona Sul, São Paulo - SP',
      phone: '(11) 99999-0001',
      websiteUrl: 'https://mystra.app/templos/terreiro-de-oxala-sp',
      avatarUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&auto=format&fit=crop&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1000&auto=format&fit=crop&q=80',
      ownerId: paiOgum.id,
      followersCount: 12450,
      videosCount: 38,
      eventsCount: 14,
      isVerified: true,
      isDemoData: true,
    },
  });

  const covenHecate = await prisma.spiritualCenter.create({
    data: {
      slug: 'coven-estrela-noturna',
      name: 'Coven & Ordem Estrela de Hécate [DEMO]',
      type: 'Coven de Bruxaria & Ordem Ocultista',
      tradition: 'Bruxaria, Wicca & Ocultismo',
      description: 'Santuário dedicado aos estudos de Bruxaria Tradicional, Esbats, Sabás da Roda do Ano, Hermetismo e Oráculos.',
      foundedYear: 2014,
      city: 'Curitiba',
      state: 'PR',
      address: 'Rua dos Ciprestes, 333 — Curitiba - PR',
      phone: '(41) 98888-1111',
      websiteUrl: 'https://mystra.app/templos/coven-estrela-noturna',
      avatarUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=300&auto=format&fit=crop&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1000&auto=format&fit=crop&q=80',
      ownerId: ladyHecate.id,
      followersCount: 9820,
      videosCount: 45,
      eventsCount: 9,
      isVerified: true,
      isDemoData: true,
    },
  });

  const temploQuimbanda = await prisma.spiritualCenter.create({
    data: {
      slug: 'templo-7-encruzilhadas',
      name: 'Templo Maioral das 7 Encruzilhadas [DEMO]',
      type: 'Templo de Quimbanda & Luciferianismo',
      tradition: 'Quimbanda & Luciferianismo',
      description: 'Casa iniciática voltada ao culto tradicional de Exu e Pombagira, filosofia luciferiana e gnose da mão esquerda com seriedade e ética.',
      foundedYear: 2016,
      city: 'Rio de Janeiro',
      state: 'RJ',
      address: 'Centro Histórico — Rio de Janeiro - RJ',
      phone: '(21) 98888-7777',
      websiteUrl: 'https://mystra.app/templos/templo-7-encruzilhadas',
      avatarUrl: 'https://images.unsplash.com/photo-1514539079130-25950c84af65?w=300&auto=format&fit=crop&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1000&auto=format&fit=crop&q=80',
      ownerId: mestreExu.id,
      followersCount: 15300,
      videosCount: 52,
      eventsCount: 11,
      isVerified: true,
      isDemoData: true,
    },
  });

  // ==========================================================================
  // 6. COMUNIDADES TEMÁTICAS UNIVERSAIS
  // ==========================================================================
  const communitiesData = [
    {
      slug: 'umbanda-sagrada',
      name: 'Umbanda Sagrada & Guias de Luz',
      description: 'Pontos cantados, fundamento dos Orixás, Pretos Velhos, Caboclos, Baianos e caridade.',
      tradition: 'Umbanda',
      iconEmoji: '🕊️',
      creatorId: paiOgum.id,
      membersCount: 18420,
      isDemoData: true,
    },
    {
      slug: 'quimbanda-e-guardioes',
      name: 'Quimbanda, Kimbanda & Guardiões',
      description: 'Estudos tradicionais sobre Reinos de Exu, Pombagira, firmezas, história e fundamentos.',
      tradition: 'Quimbanda & Kimbanda',
      iconEmoji: '🔱',
      creatorId: mestreExu.id,
      membersCount: 14250,
      isDemoData: true,
    },
    {
      slug: 'candomble-orixas',
      name: 'Candomblé, Ketu, Angola & Jeje',
      description: 'Cultura afro-brasileira, culinária sagrada, itans, folhas (Ewé) e sabedoria ancestral.',
      tradition: 'Candomblé',
      iconEmoji: '🐚',
      creatorId: maeJanaina.id,
      membersCount: 12900,
      isDemoData: true,
    },
    {
      slug: 'luciferianismo-e-ocultismo',
      name: 'Luciferianismo, Satanismo & Via Sinistra',
      description: 'Debates filosóficos, gnose luciferiana, ocultismo ocidental, Goetia e simbolismo.',
      tradition: 'Luciferianismo & Satanismo',
      iconEmoji: '🐐',
      creatorId: mestreExu.id,
      membersCount: 11680,
      isDemoData: true,
    },
    {
      slug: 'bruxaria-wicca-magia',
      name: 'Bruxaria, Wicca & Magia Natural',
      description: 'Grimórios, cristais, ervas, fases da Lua, Sabás, altares e feitiçaria ética.',
      tradition: 'Bruxaria & Wicca',
      iconEmoji: '🌙',
      creatorId: ladyHecate.id,
      membersCount: 21340,
      isDemoData: true,
    },
    {
      slug: 'tarot-cartomancia-oraculos',
      name: 'Cartomancia, Tarot, Lenormand & Oráculos',
      description: 'Tiragens, estudos de arcanos, baralho cigano, runas, astrologia e búzios.',
      tradition: 'Cartomancia & Oráculos',
      iconEmoji: '🃏',
      creatorId: maeJanaina.id,
      membersCount: 19750,
      isDemoData: true,
    },
    {
      slug: 'ervas-banhos-alquimia',
      name: 'Ervas Sagradas, Banhos & Defumação',
      description: 'O poder oculto das plantas, banhos de descarrego, prosperidade e abertura de caminhos.',
      tradition: 'Esoterismo & Ervas',
      iconEmoji: '🌿',
      creatorId: paiOgum.id,
      membersCount: 16500,
      isDemoData: true,
    },
  ];

  for (const c of communitiesData) {
    await prisma.community.create({ data: c });
  }

  // ==========================================================================
  // 7. PUBLICAÇÕES DE VÍDEOS NO FEED VERTICAL (PÚBLICOS, EXCLUSIVOS E PATROCINADOS)
  // ==========================================================================
  const post1 = await prisma.post.create({
    data: {
      authorId: paiOgum.id,
      spiritualCenterId: terreiroOxala.id,
      caption: 'Força de Ogum para abrir seus caminhos nesta semana! Ogunhê, meu Pai! ⚔️🔥 Nunca esqueça que quem tem fé e caminha na justiça jamais anda sozinho. [DEMO]',
      mediaType: 'VIDEO',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-candles-lit-in-a-dark-room-42874-large.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80',
      durationSeconds: 52,
      traditionTag: 'Umbanda & Candomblé',
      hashtags: JSON.stringify(['#ogum', '#umbanda', '#candomble', '#axe', '#mystra']),
      locationName: 'São Paulo - SP',
      visibility: 'PUBLIC',
      viewsCount: 28400,
      likesCount: 4820,
      commentsCount: 342,
      sharesCount: 910,
      savesCount: 1205,
      giftsTotalCoins: 850,
      isDemoData: true,
    },
  });

  const post2 = await prisma.post.create({
    data: {
      authorId: ladyHecate.id,
      spiritualCenterId: covenHecate.id,
      caption: 'Ritual da Lua Negra para banimento energético e proteção do seu altar 🌙🕯️ Aprenda a consagrar o sal negro e o cristal de obsidiana. [DEMO]',
      mediaType: 'VIDEO',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-holding-a-burning-sage-smudge-stick-42654-large.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80',
      durationSeconds: 68,
      traditionTag: 'Bruxaria & Wicca',
      hashtags: JSON.stringify(['#bruxaria', '#wicca', '#hecate', '#luaminguante', '#ocultismo']),
      locationName: 'Curitiba - PR',
      visibility: 'PUBLIC',
      viewsCount: 34900,
      likesCount: 6150,
      commentsCount: 418,
      sharesCount: 1420,
      savesCount: 2890,
      giftsTotalCoins: 1420,
      isDemoData: true,
    },
  });

  const post3 = await prisma.post.create({
    data: {
      authorId: mestreExu.id,
      spiritualCenterId: temploQuimbanda.id,
      caption: 'O verdadeiro significado do Tridente de Exu e da Chama Luciferiana do Conhecimento 🔱🔥 Desmistificando preconceitos com filosofia e fundamento ancestral. [DEMO]',
      mediaType: 'VIDEO',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fire-flames-on-black-background-4147-large.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1514539079130-25950c84af65?w=600&auto=format&fit=crop&q=80',
      durationSeconds: 85,
      traditionTag: 'Quimbanda & Luciferianismo',
      hashtags: JSON.stringify(['#quimbanda', '#exu', '#luciferianismo', '#ocultismo', '#sabedoria']),
      locationName: 'Rio de Janeiro - RJ',
      visibility: 'PUBLIC',
      viewsCount: 41200,
      likesCount: 7340,
      commentsCount: 690,
      sharesCount: 2150,
      savesCount: 3410,
      giftsTotalCoins: 2950,
      isDemoData: true,
    },
  });

  const post4 = await prisma.post.create({
    data: {
      authorId: maeJanaina.id,
      caption: 'Mensagem urgente do Tarot e dos Búzios para quem parou neste vídeo! 🐚🃏 Escolha entre o Cristal Dourado (1) ou a Rosa Vermelha (2) e receba o conselho. [DEMO]',
      mediaType: 'VIDEO',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-fortune-teller-reading-tarot-cards-42651-large.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=600&auto=format&fit=crop&q=80',
      durationSeconds: 60,
      traditionTag: 'Cartomancia & Oráculos',
      hashtags: JSON.stringify(['#tarot', '#buzios', '#cartomancia', '#oxum', '#oraculos']),
      locationName: 'Salvador - BA',
      visibility: 'PUBLIC',
      viewsCount: 52100,
      likesCount: 9400,
      commentsCount: 1280,
      sharesCount: 3100,
      savesCount: 4120,
      giftsTotalCoins: 1890,
      isDemoData: true,
    },
  });

  const post5 = await prisma.post.create({
    data: {
      authorId: ladyHecate.id,
      caption: '[AULA EXCLUSIVA] Grimório de Alta Magia & Consagração de Pentagramas e Sigilos ✡️👑 Vídeo completo exclusivo para apoiadores ou desbloqueio avulso. [DEMO]',
      mediaType: 'VIDEO',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-candles-lit-in-a-dark-room-42874-large.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=600&auto=format&fit=crop&q=80',
      durationSeconds: 940,
      traditionTag: 'Ocultismo & Alta Magia',
      hashtags: JSON.stringify(['#altamagia', '#grimorio', '#sigilos', '#exclusivo']),
      locationName: 'Curitiba - PR',
      visibility: 'PAY_PER_VIEW',
      priceCents: 2990, // R$ 29,90
      viewsCount: 4100,
      likesCount: 890,
      commentsCount: 112,
      sharesCount: 95,
      savesCount: 640,
      giftsTotalCoins: 500,
      isDemoData: true,
    },
  });

  // Comentários iniciais no Feed
  await prisma.comment.createMany({
    data: [
      {
        postId: post1.id,
        authorId: publicUser.id,
        content: 'Ogunhê! Que vídeo maravilhoso, senti uma paz imensa assistindo!',
        likesCount: 42,
      },
      {
        postId: post1.id,
        authorId: maeJanaina.id,
        content: 'Axé meu irmão! Que Ogum e Oxum abençoem sempre sua casa!',
        likesCount: 78,
      },
      {
        postId: post3.id,
        authorId: ladyHecate.id,
        content: 'Excelente explicação histórica e filosófica. O respeito entre todas as vertentes é o que torna a MYSTRA única!',
        likesCount: 134,
      },
    ],
  });

  // ==========================================================================
  // 8. TRANSMISSÕES AO VIVO (MYSTRA LIVE) EM ANDAMENTO
  // ==========================================================================
  const live1 = await prisma.liveStream.create({
    data: {
      hostId: maeJanaina.id,
      title: '🔮 Tiragem de Cartas e Búzios Ao Vivo + Banhos de Oxum [DEMO]',
      tradition: 'Candomblé & Oráculos',
      thumbnailUrl: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=600&auto=format&fit=crop&q=80',
      status: 'LIVE',
      streamKey: 'mystra_live_janaina_01',
      playbackUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-fortune-teller-reading-tarot-cards-42651-large.mp4',
      isExclusive: false,
      ticketPriceCents: 0,
      viewerCountCurrent: 1248,
      viewerCountPeak: 1890,
      totalGiftsCoins: 4350,
      totalRevenueCents: 43500,
      guestIdsJson: JSON.stringify([paiOgum.id]),
      moderatorIdsJson: JSON.stringify([owner.id]),
      isDemoData: true,
    },
  });

  const live2 = await prisma.liveStream.create({
    data: {
      hostId: mestreExu.id,
      title: '🔱 Filosofia Oculta, Quimbanda e Perguntas Ao Vivo [DEMO]',
      tradition: 'Quimbanda & Luciferianismo',
      thumbnailUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&auto=format&fit=crop&q=80',
      status: 'LIVE',
      streamKey: 'mystra_live_exu_02',
      playbackUrl: 'https://assets.mixkit.co/videos/preview/mixkit-fire-flames-on-black-background-4147-large.mp4',
      isExclusive: false,
      ticketPriceCents: 0,
      viewerCountCurrent: 965,
      viewerCountPeak: 1410,
      totalGiftsCoins: 6120,
      totalRevenueCents: 61200,
      guestIdsJson: JSON.stringify([ladyHecate.id]),
      moderatorIdsJson: JSON.stringify([owner.id]),
      isDemoData: true,
    },
  });

  const live3 = await prisma.liveStream.create({
    data: {
      hostId: ladyHecate.id,
      title: '🌙 Círculo de Bruxaria, Tarot Noturno e Magia Planetária [DEMO]',
      tradition: 'Bruxaria & Wicca',
      thumbnailUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&auto=format&fit=crop&q=80',
      status: 'LIVE',
      streamKey: 'mystra_live_hecate_03',
      playbackUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-holding-a-burning-sage-smudge-stick-42654-large.mp4',
      isExclusive: true,
      ticketPriceCents: 1990, // Live especial com ingresso R$ 19,90
      viewerCountCurrent: 412,
      viewerCountPeak: 580,
      totalGiftsCoins: 3800,
      totalRevenueCents: 75000,
      isDemoData: true,
    },
  });

  // Mensagens iniciais no Chat da Live
  await prisma.liveChatMessage.createMany({
    data: [
      {
        liveStreamId: live1.id,
        senderId: publicUser.id,
        senderName: 'Lucas Buscador',
        message: 'Que energia linda nessa live! Ora Yê Yê Ô! ✨',
      },
      {
        liveStreamId: live1.id,
        senderId: paiOgum.id,
        senderName: 'Pai Carlos de Ogum',
        message: 'Salve a força das águas doces! Muito axé a todos os irmãos presentes!',
      },
      {
        liveStreamId: live1.id,
        senderId: ladyHecate.id,
        senderName: 'Morgana Noctis',
        message: 'Enviou um Tridente de Exu 🔱 e uma Rosa Mística 🌹!',
        giftName: 'Tridente de Exu',
        giftEmoji: '🔱',
        isHighlighted: true,
      },
    ],
  });

  // ==========================================================================
  // 9. EVENTOS ESPIRITUAIS, GIRAS, RITUAIS E WORKSHOPS
  // ==========================================================================
  await prisma.spiritualEvent.createMany({
    data: [
      {
        title: 'Gira Festiva de Ogum e Exu — Abertura de Caminhos [DEMO]',
        description: 'Gira aberta ao público com atendimento espiritual gratuito, passe energético e ponto cantado.',
        category: 'Giras & Rituais',
        tradition: 'Umbanda',
        startDate: new Date(Date.now() + 86400000 * 5),
        isOnline: false,
        locationName: 'Terreiro Ilê Axé de Oxalá',
        city: 'São Paulo',
        state: 'SP',
        bannerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        ticketPriceCents: 0, // Entrada gratuita
        capacity: 150,
        ticketsSold: 84,
        organizerId: paiOgum.id,
        spiritualCenterId: terreiroOxala.id,
        isDemoData: true,
      },
      {
        title: 'Sabá de Plenilúnio & Workshop Prático de Magia com Cristais e Ervas [DEMO]',
        description: 'Encontro ritualístico e aula prática sobre consagração de instrumentos mágicos, proteção psíquica e Roda do Ano.',
        category: 'Cursos & Rituais',
        tradition: 'Bruxaria & Wicca',
        startDate: new Date(Date.now() + 86400000 * 9),
        isOnline: true,
        locationName: 'Transmissão Exclusiva MYSTRA LIVE',
        city: 'Curitiba',
        state: 'PR',
        bannerUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80',
        ticketPriceCents: 4990, // R$ 49,90
        capacity: 300,
        ticketsSold: 142,
        organizerId: ladyHecate.id,
        spiritualCenterId: covenHecate.id,
        isDemoData: true,
      },
      {
        title: 'Simpósio Nacional de Ocultismo, Quimbanda e Filosofia Luciferiana [DEMO]',
        description: 'Palestras históricas, lançamento de grimórios, estudos de simbologia hermética e mesa de debates.',
        category: 'Palestras',
        tradition: 'Ocultismo & Quimbanda',
        startDate: new Date(Date.now() + 86400000 * 14),
        isOnline: false,
        locationName: 'Centro de Convenções Mystra — RJ',
        city: 'Rio de Janeiro',
        state: 'RJ',
        bannerUrl: 'https://images.unsplash.com/photo-1514539079130-25950c84af65?w=600&auto=format&fit=crop&q=80',
        ticketPriceCents: 8990, // R$ 89,90
        capacity: 250,
        ticketsSold: 190,
        organizerId: mestreExu.id,
        spiritualCenterId: temploQuimbanda.id,
        isDemoData: true,
      },
      {
        title: 'Festa das Águas — Homenagem a Iemanjá e Oxum [DEMO]',
        description: 'Grande celebração anual com cânticos, cortejo cultural, oficinas de cantigas e confraternização.',
        category: 'Giras & Rituais',
        tradition: 'Candomblé & Umbanda',
        startDate: new Date(Date.now() + 86400000 * 21),
        isOnline: false,
        locationName: 'Orla do Rio Vermelho',
        city: 'Salvador',
        state: 'BA',
        bannerUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80',
        ticketPriceCents: 0,
        capacity: 500,
        ticketsSold: 312,
        organizerId: maeJanaina.id,
        isDemoData: true,
      },
    ],
  });

  // ==========================================================================
  // 10. MARKETPLACE (LIVROS, BARALHOS, BÚZIOS, ARTIGOS ESOTÉRICOS E CURSOS)
  // ==========================================================================
  await prisma.product.createMany({
    data: [
      {
        sellerId: mestreExu.id,
        title: 'Livro: Fundamentos Ocultos da Quimbanda & Guardiões das Encruzilhadas [DEMO]',
        slug: 'livro-fundamentos-quimbanda',
        description: 'Obra completa em edição de luxo capa dura (380 páginas) abordando a história, os sete reinos, pontos riscados, ética e filosofia dos Guardiões.',
        productType: 'BOOK',
        category: 'Livros & Grimórios',
        tradition: 'Quimbanda & Kimbanda',
        priceCents: 8990, // R$ 89,90
        stockQuantity: 45,
        isDigital: false,
        imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&auto=format&fit=crop&q=80',
        ratingAverage: 4.9,
        reviewsCount: 87,
        salesCount: 312,
        isDemoData: true,
      },
      {
        sellerId: ladyHecate.id,
        title: 'Baralho Tarot Noctis Gold — 78 Lâminas com Borda Folheada a Ouro [DEMO]',
        slug: 'baralho-tarot-noctis-gold',
        description: 'Deck exclusivo de Tarot tradicional com estética preta, roxa e dourada, acompanhando livro guia completo de tiragens e bolsa de veludo.',
        productType: 'ORACLE_DECK',
        category: 'Baralhos & Oráculos',
        tradition: 'Cartomancia & Ocultismo',
        priceCents: 14990, // R$ 149,90
        stockQuantity: 28,
        isDigital: false,
        imageUrl: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80',
        ratingAverage: 5.0,
        reviewsCount: 124,
        salesCount: 450,
        isDemoData: true,
      },
      {
        sellerId: maeJanaina.id,
        title: 'Kit Jogo de Búzios Africanos Naturais + Peneira e Guia de Odus [DEMO]',
        slug: 'kit-jogo-de-buzios-africanos',
        description: 'Conjunto com 21 búzios naturais selecionados e abertos artesanalmente, acompanhando apostila introdutória ao estudo dos 16 Odus.',
        productType: 'ORACLE_DECK',
        category: 'Cartas & Búzios',
        tradition: 'Candomblé & Umbanda',
        priceCents: 11900, // R$ 119,00
        stockQuantity: 19,
        isDigital: false,
        imageUrl: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=600&auto=format&fit=crop&q=80',
        ratingAverage: 4.9,
        reviewsCount: 64,
        salesCount: 195,
        isDemoData: true,
      },
      {
        sellerId: ladyHecate.id,
        title: 'Curso Completo: Bruxaria Prática, Alta Magia, Sigilos e Astrologia Ritual [DEMO]',
        slug: 'curso-bruxaria-e-alta-magia',
        description: '42 videoaulas em alta definição + Grimório Digital em PDF. Acesso imediato na plataforma MYSTRA com certificado.',
        productType: 'COURSE',
        category: 'Cursos & Workshops',
        tradition: 'Bruxaria, Wicca & Ocultismo',
        priceCents: 24700, // R$ 247,00
        stockQuantity: 9999,
        isDigital: true,
        imageUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=600&auto=format&fit=crop&q=80',
        ratingAverage: 5.0,
        reviewsCount: 210,
        salesCount: 680,
        isDemoData: true,
      },
      {
        sellerId: paiOgum.id,
        title: 'Kit Defumação Sagrada & 7 Ervas de Limpeza e Prosperidade [DEMO]',
        slug: 'kit-defumacao-7-ervas',
        description: 'Turíbulo artesanal em metal dourado + blend de resinas naturais (Mirra, Olíbano, Benjoim, Arruda, Guiné e Alecrim).',
        productType: 'ESOTERIC_ITEM',
        category: 'Produtos Esotéricos & Artesanato',
        tradition: 'Universal / Umbanda / Esoterismo',
        priceCents: 6800, // R$ 68,00
        stockQuantity: 60,
        isDigital: false,
        imageUrl: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?w=600&auto=format&fit=crop&q=80',
        ratingAverage: 4.8,
        reviewsCount: 93,
        salesCount: 410,
        isDemoData: true,
      },
      {
        sellerId: mestreExu.id,
        title: 'Estátua Artesanal Baphomet / Sabedoria Hermética em Resina Bronze & Ouro [DEMO]',
        slug: 'estatua-baphomet-bronze-ouro',
        description: 'Peça de altar esculpida com riqueza de detalhes (25cm), acabamento em resina de alta densidade com pátina dourada.',
        productType: 'CRAFTWORK',
        category: 'Produtos Esotéricos & Artesanato',
        tradition: 'Ocultismo & Luciferianismo',
        priceCents: 18900, // R$ 189,00
        stockQuantity: 15,
        isDigital: false,
        imageUrl: 'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=600&auto=format&fit=crop&q=80',
        ratingAverage: 5.0,
        reviewsCount: 51,
        salesCount: 138,
        isDemoData: true,
      },
    ],
  });

  // ==========================================================================
  // 11. SERVIÇOS E AGENDAMENTOS (LEITURAS DE CARTAS, BÚZIOS, CONSULTORIAS)
  // ==========================================================================
  await prisma.serviceOffering.createMany({
    data: [
      {
        hostId: maeJanaina.id,
        title: 'Consulta Completa aos Búzios Sagrados (60 min por Vídeo)',
        description: 'Abertura tradicional para orientação sobre caminhos profissionais, afetivos, espiritualidade e equilíbrio energético.',
        category: 'Leitura de Búzios',
        tradition: 'Candomblé & Umbanda',
        durationMinutes: 60,
        priceCents: 18000, // R$ 180,00
        isDemoData: true,
      },
      {
        hostId: ladyHecate.id,
        title: 'Leitura de Tarot Terapêutico & Mapa de Trânsitos Astrais (60 min)',
        description: 'Análise profunda com Tarot de Thoth e Astrologia para tomada de decisões e autoconhecimento.',
        category: 'Leitura de Cartas & Tarot',
        tradition: 'Cartomancia & Ocultismo',
        durationMinutes: 60,
        priceCents: 16000, // R$ 160,00
        isDemoData: true,
      },
      {
        hostId: mestreExu.id,
        title: 'Mentoria Individual de Estudos Esotéricos e Filosofia Oculta (45 min)',
        description: 'Sessão de orientação teórica e prática para estudantes de ocultismo, quimbanda e tradições iniciáticas.',
        category: 'Consultoria & Mentoria',
        tradition: 'Quimbanda & Luciferianismo',
        durationMinutes: 45,
        priceCents: 15000, // R$ 150,00
        isDemoData: true,
      },
    ],
  });

  // ==========================================================================
  // 12. PLANOS DE ASSINATURA DE CRIADORES
  // ==========================================================================
  await prisma.creatorSubscriptionPlan.createMany({
    data: [
      {
        creatorId: paiOgum.id,
        name: 'Filhos de Fé — Círculo de Estudos',
        description: 'Acesso aos vídeos exclusivos de estudos de ervas, pontos cantados e lives fechadas mensais.',
        priceCents: 1990, // R$ 19,90/mês
        benefitsJson: JSON.stringify([
          'Vídeos exclusivos toda semana',
          'Insígnia dourada no chat das lives',
          'Acesso à comunidade fechada de estudos',
          'Desconto em cursos e eventos do Terreiro',
        ]),
      },
      {
        creatorId: ladyHecate.id,
        name: 'Iniciados do Grimório Noctis',
        description: 'Clube de assinatura com aulas semanais de bruxaria, ocultismo, PDFs mensais e tiragens coletivas.',
        priceCents: 2990, // R$ 29,90/mês
        benefitsJson: JSON.stringify([
          'Acesso liberado a todos os vídeos exclusivos',
          'Grimório mensal em PDF para download',
          'Lives fechadas em todas as Luas Cheias e Novas',
          'Prioridade na agenda de consultas de Tarot',
        ]),
      },
    ],
  });

  // ==========================================================================
  // 13. TRANSAÇÕES FINANCEIRAS, SAQUES PENDENTES E CAMPANHAS DE PUBLICIDADE
  // ==========================================================================
  await prisma.financialTransaction.createMany({
    data: [
      {
        idempotencyKey: 'demo_tx_gift_001',
        modality: 'GIFT',
        status: 'AVAILABLE',
        buyerId: publicUser.id,
        beneficiaryId: mestreExu.id,
        commissionRuleId: rules[0].id,
        description: 'Envio de Presente Virtual: Bode Sabático (Baphomet) 🐐 + Tridente de Exu 🔱',
        paymentMethod: 'COINS',
        grossAmountCents: 5000,          // R$ 50,00
        externalGatewayFeeCents: 0,
        platformCommissionCents: 1500,   // R$ 15,00 Receita MYSTRA (30%)
        creatorNetAmountCents: 3500,     // R$ 35,00 Criador (70%)
        appliedPercentageBps: 3000,
        isDemoData: true,
      },
      {
        idempotencyKey: 'demo_tx_course_002',
        modality: 'COURSE',
        status: 'AVAILABLE',
        buyerId: publicUser.id,
        beneficiaryId: ladyHecate.id,
        commissionRuleId: rules[6].id,
        description: 'Venda de Curso: Bruxaria Prática, Alta Magia e Sigilos',
        paymentMethod: 'PIX',
        grossAmountCents: 24700,         // R$ 247,00
        externalGatewayFeeCents: 245,    // Taxa Pix PSP (~0.99%)
        platformCommissionCents: 3705,   // R$ 37,05 Receita MYSTRA (15%)
        creatorNetAmountCents: 20750,    // R$ 207,50 Criadora
        appliedPercentageBps: 1500,
        isDemoData: true,
      },
      {
        idempotencyKey: 'demo_tx_consult_003',
        modality: 'CONSULTATION',
        status: 'ESCROW_HOLD',
        buyerId: publicUser.id,
        beneficiaryId: maeJanaina.id,
        commissionRuleId: rules[7].id,
        description: 'Agendamento de Consulta: Jogo de Búzios Sagrados (60 min)',
        paymentMethod: 'PIX',
        grossAmountCents: 18000,         // R$ 180,00
        externalGatewayFeeCents: 180,
        platformCommissionCents: 3150,   // R$ 31,50 Receita MYSTRA (17.5%)
        creatorNetAmountCents: 14670,    // R$ 146,70 Criadora
        appliedPercentageBps: 1750,
        releaseAvailableAt: new Date(Date.now() + 86400000 * 3),
        isDemoData: true,
      },
      {
        idempotencyKey: 'demo_tx_book_004',
        modality: 'BOOK_SALE',
        status: 'AVAILABLE',
        buyerId: publicUser.id,
        beneficiaryId: paiOgum.id,
        commissionRuleId: rules[4].id,
        description: 'Venda Marketplace: Kit Defumação Sagrada & 7 Ervas + Apostila',
        paymentMethod: 'CREDIT_CARD',
        grossAmountCents: 6800,
        externalGatewayFeeCents: 238,
        platformCommissionCents: 966,    // 12% + R$ 1,50 fixo = R$ 9,66 Receita MYSTRA
        creatorNetAmountCents: 5596,
        appliedPercentageBps: 1200,
        appliedFixedFeeCents: 150,
        isDemoData: true,
      },
      {
        idempotencyKey: 'demo_tx_ads_005',
        modality: 'ADVERTISING',
        status: 'COMPLETED',
        buyerId: ladyHecate.id,
        beneficiaryId: owner.id,
        commissionRuleId: rules[10].id,
        description: 'Campanha Publicitária Mystra Ads — Divulgação Baralho Tarot Noctis Gold',
        paymentMethod: 'PIX',
        grossAmountCents: 50000,         // R$ 500,00
        externalGatewayFeeCents: 495,
        platformCommissionCents: 49505,  // 100% Receita MYSTRA
        creatorNetAmountCents: 0,
        appliedPercentageBps: 10000,
        isDemoData: true,
      },
    ],
  });

  // Solicitação de Saque Pendente para demonstração no Painel Administrativo
  const ogumWallet = await prisma.wallet.findUnique({ where: { userId: paiOgum.id } });
  if (ogumWallet) {
    await prisma.payoutRequest.create({
      data: {
        walletId: ogumWallet.id,
        userId: paiOgum.id,
        amountCents: 120000, // R$ 1.200,00 solicitados via Pix
        payoutFeeCents: 0,
        netPayoutCents: 120000,
        pixKey: '11999990001',
        pixKeyType: 'PHONE',
        status: 'REQUESTED',
      },
    });
  }

  // Campanhas Publicitárias (Mystra Ads)
  await prisma.adCampaign.createMany({
    data: [
      {
        advertiserName: 'Editora Grimório & Sabedoria',
        title: 'Coleção Clássicos do Ocultismo, Umbanda e Tarot com Frete Grátis',
        targetTraditions: 'Universal',
        mediaUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&auto=format&fit=crop&q=80',
        destinationUrl: '/marketplace',
        campaignType: 'FEED_AD',
        budgetCents: 150000,
        spentCents: 64000,
        impressionsCount: 48200,
        clicksCount: 3410,
        status: 'ACTIVE',
        isDemoData: true,
      },
    ],
  });

  // Denúncia de Exemplo para o Painel de Moderação
  await prisma.moderationReport.create({
    data: {
      reporterId: publicUser.id,
      reportedUserId: null,
      targetType: 'COMMENT',
      targetId: 'comment_demo_spam_99',
      reasonCategory: 'SCAM_FRAUD',
      description: '[DEMO] Comentário suspeito tentando oferecer falso trabalho espiritual mediante depósito fora da plataforma.',
      status: 'OPEN',
      isDemoData: true,
    },
  });

  // Mensagens Privadas e Notificações Iniciais
  await prisma.directMessage.createMany({
    data: [
      {
        senderId: paiOgum.id,
        receiverId: publicUser.id,
        content: 'Boa noite, irmão! Que Ogum abençoe seus caminhos. A gira de sexta-feira começa às 20h!',
        isRead: false,
      },
      {
        senderId: ladyHecate.id,
        receiverId: publicUser.id,
        content: 'Olá Lucas! Seu acesso ao Grimório e às aulas da Lua Negra já está liberado.',
        isRead: true,
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: paiOgum.id,
        type: 'PIX_RECEIVED',
        title: 'Venda Confirmada no Marketplace!',
        body: 'Você recebeu R$ 55,96 líquidos pela venda do Kit Defumação Sagrada.',
      },
      {
        userId: mestreExu.id,
        type: 'GIFT_RECEIVED',
        title: 'Presente Místico Recebido!',
        body: 'Lucas Buscador enviou um Bode Sabático 🐐 e um Tridente de Exu 🔱 na sua Live!',
      },
    ],
  });

  console.log('✅ Seed da MYSTRA concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no Seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

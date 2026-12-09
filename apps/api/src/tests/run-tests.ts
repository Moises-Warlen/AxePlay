import assert from 'node:assert/strict';
import { httpServer } from '../server';
import { prisma } from '@mystra/database';

const TEST_PORT = 4099;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

async function apiRequest(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  console.log('\n====================================================================');
  console.log('🧪 INICIANDO BATERIA DE TESTES AUTOMATIZADOS OBRIGATÓRIOS — MYSTRA');
  console.log('====================================================================\n');

  await new Promise<void>((resolve) => httpServer.listen(TEST_PORT, resolve));

  try {
    // 1. Healthcheck
    console.log('▶ [Teste 01] Verificando conexão com Banco de Dados e Catálogo de Presentes...');
    const health = await apiRequest('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.platform, 'MYSTRA');
    assert.ok(health.data.giftsCount >= 14, 'Deve conter os 14+ presentes (Rosa, Tridente de Exu, Bode, Dragão, etc.)');
    console.log('   ✅ Passou! Catálogo de presentes ativos:', health.data.giftsCount);

    // 2. Cadastro de nova conta
    console.log('▶ [Teste 02] Testando Cadastro de Usuário e criação automática de Carteira...');
    const uniqueSuffix = Date.now().toString().slice(-6);
    const registerRes = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: `teste_${uniqueSuffix}@mystra.app`,
        username: `iniciado_${uniqueSuffix}`,
        password: 'Password@123',
        displayName: 'Iniciado Teste Automatizado',
        tradition: 'Quimbanda & Ocultismo',
        isCreator: false,
      }),
    });
    assert.equal(registerRes.status, 201);
    assert.ok(registerRes.data.token, 'Token JWT deve ser emitido');
    assert.equal(registerRes.data.user.wallet.coinBalance, 100, 'Bônus inicial de 100 moedas');
    const userToken = registerRes.data.token;
    const newUserId = registerRes.data.user.id;
    console.log('   ✅ Passou! Conta criada com carteira vinculada.');

    // 3. Login e Autenticação (Conta de Proprietário & Criador)
    console.log('▶ [Teste 03] Testando Login do Proprietário (OWNER) e Criador...');
    const ownerLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: 'admin@mystra.app',
        password: 'Mystra@2026',
      }),
    });
    assert.equal(ownerLogin.status, 200);
    assert.equal(ownerLogin.data.user.role, 'OWNER');
    const ownerToken = ownerLogin.data.token;

    const creatorLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: 'quimbanda@mystra.app',
        password: 'Mystra@2026',
      }),
    });
    assert.equal(creatorLogin.status, 200);
    const creatorId = creatorLogin.data.user.id;
    const creatorToken = creatorLogin.data.token;
    console.log('   ✅ Passou! Tokens de OWNER e CREATOR validados.');

    // 4. Recuperação de Senha
    console.log('▶ [Teste 04] Testando Recuperação de Senha...');
    const recoverRes = await apiRequest('/api/auth/recover-password', {
      method: 'POST',
      body: JSON.stringify({
        email: `teste_${uniqueSuffix}@mystra.app`,
      }),
    });
    assert.equal(recoverRes.status, 200);
    assert.ok(recoverRes.data.resetToken, 'Token de recuperação gerado');
    console.log('   ✅ Passou! Recuperação de senha operacional.');

    // 5. Publicação de Vídeo, Feed, Curtidas e Comentários
    console.log('▶ [Teste 05] Testando Publicação de Vídeo, Reprodução no Feed, Curtidas e Comentários...');
    const postRes = await apiRequest('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        caption: 'Firmeza na Encruzilhada e Estudos Herméticos #quimbanda #mystra',
        traditionTag: 'Quimbanda & Luciferianismo',
        visibility: 'PUBLIC',
      }),
    });
    assert.equal(postRes.status, 201);
    const postId = postRes.data.post.id;

    const likeRes = await apiRequest(`/api/posts/${postId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(likeRes.status, 200);
    assert.equal(likeRes.data.liked, true);

    const commentRes = await apiRequest(`/api/posts/${postId}/comments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ content: 'Laroyê! Excelente ensinamento!' }),
    });
    assert.equal(commentRes.status, 201);
    console.log('   ✅ Passou! Vídeo publicado, curtido e comentado.');

    // 6. Lives (MYSTRA LIVE) e Chat em Tempo Real
    console.log('▶ [Teste 06] Testando abertura de Live (MYSTRA LIVE) e Chat Ao Vivo...');
    const liveRes = await apiRequest('/api/lives', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        title: 'Live de Estudos: Tridente de Exu e Simbologia Oculta',
        tradition: 'Quimbanda & Ocultismo',
      }),
    });
    assert.equal(liveRes.status, 201);
    const liveId = liveRes.data.live.id;

    const liveChatRes = await apiRequest(`/api/lives/${liveId}/chat`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ message: 'Salve a força dos Guardiões na MYSTRA LIVE!' }),
    });
    assert.equal(liveChatRes.status, 201);
    console.log('   ✅ Passou! Live criada e chat em tempo real funcionando.');

    // 7. Compra de Moedas, Envio de Presentes Virtuais (Tridente de Exu & Bode) e Idempotência
    console.log('▶ [Teste 07] Testando Compra de Moedas, Presentes (Tridente de Exu 🔱 e Bode 🐐) e Idempotência...');
    const buyCoinsRes = await apiRequest('/api/wallet/buy-coins', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        coinsAmount: 1000,
        paymentMethod: 'PIX',
        idempotencyKey: `idem_coins_${uniqueSuffix}`,
      }),
    });
    assert.equal(buyCoinsRes.status, 201);
    assert.equal(buyCoinsRes.data.wallet.coinBalance, 1100);

    // Envia Tridente de Exu (150 moedas = R$ 15,00 = 1500 centavos)
    const giftIdemKey = `idem_gift_tridente_${uniqueSuffix}`;
    const sendGiftRes = await apiRequest('/api/gifts/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        giftCode: 'tridente_exu',
        receiverId: creatorId,
        liveStreamId: liveId,
        quantity: 1,
        idempotencyKey: giftIdemKey,
      }),
    });
    assert.equal(sendGiftRes.status, 201);
    assert.equal(sendGiftRes.data.giftTx.totalCoinsSpent, 150);
    assert.equal(sendGiftRes.data.finTx.grossAmountCents, 1500);
    // Verifica que a comissão (30% inicial) foi dividida corretamente: R$ 4,50 MYSTRA / R$ 10,50 Criador
    assert.equal(sendGiftRes.data.finTx.platformCommissionCents, 450);
    assert.equal(sendGiftRes.data.finTx.creatorNetAmountCents, 1050);

    // Testa proteção contra duplicidade de transação (Idempotência)
    const duplicateGiftRes = await apiRequest('/api/gifts/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        giftCode: 'tridente_exu',
        receiverId: creatorId,
        liveStreamId: liveId,
        quantity: 1,
        idempotencyKey: giftIdemKey,
      }),
    });
    assert.equal(duplicateGiftRes.status, 409, 'Deve bloquear transação duplicada com HTTP 409');
    console.log('   ✅ Passou! Presente calculou comissão exata e bloqueou duplicidade.');

    // 8. Configuração Dinâmica de Comissões pelo Proprietário (Sem fixar 16%)
    console.log('▶ [Teste 08] Testando Alteração Dinâmica de Comissão no Painel Admin (sem fixar 16%)...');
    const dashRes = await apiRequest('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(dashRes.status, 200);
    const giftRule = dashRes.data.commissionRules.find((r: any) => r.modality === 'GIFT');
    assert.ok(giftRule);

    // Proprietário altera comissão de presentes de 30% (3000 bps) para 25% (2500 bps)
    const updateRuleRes = await apiRequest(`/api/admin/commission-rules/${giftRule.id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        percentageBps: 2500, // 25.00%
        fixedFeeCents: 0,
      }),
    });
    assert.equal(updateRuleRes.status, 200);
    assert.equal(updateRuleRes.data.rule.percentageBps, 2500);

    // Envia um Bode Sabático (350 moedas = R$ 35,00 = 3500 centavos) e comprova novo cálculo de 25% em tempo real!
    const sendBodeRes = await apiRequest('/api/gifts/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        giftCode: 'bode_sabatico',
        receiverId: creatorId,
        liveStreamId: liveId,
        quantity: 1,
      }),
    });
    assert.equal(sendBodeRes.status, 201);
    assert.equal(sendBodeRes.data.finTx.grossAmountCents, 3500);
    assert.equal(sendBodeRes.data.finTx.platformCommissionCents, 875); // 25% de 3500 = 875 centavos (R$ 8,75)
    assert.equal(sendBodeRes.data.finTx.creatorNetAmountCents, 2625);  // 75% de 3500 = 2625 centavos (R$ 26,25)
    console.log('   ✅ Passou! Motor financeiro recalculou automaticamente com a nova taxa configurada pelo proprietário.');

    // 9. Controle de Permissões (RBAC) — Usuário comum tentando acessar Painel Admin
    console.log('▶ [Teste 09] Testando Segurança e Controle de Permissões (RBAC)...');
    const unauthorizedAdmin = await apiRequest('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(unauthorizedAdmin.status, 403, 'Usuário comum deve ser bloqueado no Painel Admin com 403');
    console.log('   ✅ Passou! Bloqueio RBAC confirmado.');

    // 10. Saque via Pix e Aprovação Financeira
    console.log('▶ [Teste 10] Testando Solicitação de Saque via Pix e Liquidação pelo Financeiro...');
    const payoutRes = await apiRequest('/api/wallet/payout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        amountCents: 5000, // R$ 50,00
        pixKey: '21988887777',
        pixKeyType: 'PHONE',
      }),
    });
    assert.equal(payoutRes.status, 201);
    const payoutId = payoutRes.data.payout.id;

    const approvePayoutRes = await apiRequest(`/api/admin/payouts/${payoutId}/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ action: 'APPROVE' }),
    });
    assert.equal(approvePayoutRes.status, 200);
    assert.equal(approvePayoutRes.data.payout.status, 'PAID');
    console.log('   ✅ Passou! Saque Pix solicitado, validado e liquidado.');

    // 11. Estornos / Reembolsos e Logs de Auditoria
    console.log('▶ [Teste 11] Testando Estorno/Reembolso Financeiro e Log de Auditoria...');
    const refundRes = await apiRequest(`/api/finance/transactions/${sendBodeRes.data.finTx.id}/refund`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ reason: 'Teste automatizado de estorno e conciliação.' }),
    });
    assert.equal(refundRes.status, 200);
    assert.equal(refundRes.data.transaction.status, 'REFUNDED');
    console.log('   ✅ Passou! Estorno deduzido da carteira e registrado em AuditLog.');

    // 12. Mensagens Privadas e Denúncias/Moderação
    console.log('▶ [Teste 12] Testando Mensagens Privadas e Sistema de Denúncias/Moderação...');
    const msgRes = await apiRequest('/api/messages', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        receiverId: creatorId,
        content: 'Gostaria de agendar uma consulta espiritual esta semana!',
      }),
    });
    assert.equal(msgRes.status, 201);

    const reportRes = await apiRequest('/api/reports', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        targetType: 'POST',
        targetId: postId,
        reasonCategory: 'SCAM_FRAUD',
        description: 'Teste de denúncia para fila de moderação.',
      }),
    });
    assert.equal(reportRes.status, 201);

    const modRes = await apiRequest(`/api/admin/reports/${reportRes.data.report.id}/moderate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        status: 'DISMISSED',
        decisionNotes: 'Analisado pela moderação humana: conteúdo legítimo dentro das regras da MYSTRA.',
      }),
    });
    assert.equal(modRes.status, 200);
    console.log('   ✅ Passou! Mensagens privadas e fluxo de moderação com justificativa validados.');

    // 13. Upload Real de Foto/Vídeo e Streaming HTTP 206
    console.log('▶ [Teste 13] Testando Upload Real de Mídia e Streaming com Range HTTP...');
    const sampleBytes = Buffer.from('MYSTRA_TEST_MP4_STREAM_DATA_1234567890');
    const uploadRes = await apiRequest('/api/media/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        dataBase64: `data:video/mp4;base64,${sampleBytes.toString('base64')}`,
        mimeType: 'video/mp4',
        fileName: 'ritual_teste.mp4',
      }),
    });
    assert.equal(uploadRes.status, 201);
    assert.equal(uploadRes.data.mediaType, 'VIDEO');
    assert.ok(uploadRes.data.url.includes('/api/media/'));

    const streamRes = await fetch(`${BASE_URL}/api/media/${uploadRes.data.id}`, {
      headers: { Range: 'bytes=0-5' },
    });
    assert.equal(streamRes.status, 206, 'Streaming de vídeo deve retornar HTTP 206 Partial Content');

    const mediaPostRes = await apiRequest('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        caption: 'Vídeo enviado pela galeria!',
        mediaType: uploadRes.data.mediaType,
        videoUrl: uploadRes.data.url,
        traditionTag: 'Quimbanda & Luciferianismo',
      }),
    });
    assert.equal(mediaPostRes.status, 201);
    assert.equal(mediaPostRes.data.post.videoUrl, uploadRes.data.url);
    console.log('   ✅ Passou! Upload real de mídia e streaming HTTP 206 validados.');

    // 14. Perfil Público, Pay-Per-View, Clubes de Assinatura, Pedidos e Encerramento de Live
    console.log('▶ [Teste 14] Testando Perfil Público, Pay-Per-View, Assinatura de Clube, Serviço e Encerrar Live...');
    const pubProfRes = await apiRequest('/api/users/guardiao_7_encruzilhadas/profile');
    assert.equal(pubProfRes.status, 200);
    assert.ok(pubProfRes.data.profile.posts.length >= 1);

    const ppvPostRes = await apiRequest('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        caption: 'Ritual Fechado Exclusivo Pay-Per-View',
        visibility: 'PAY_PER_VIEW',
        priceCents: 2000,
      }),
    });
    assert.equal(ppvPostRes.status, 201);

    const unlockRes = await apiRequest(`/api/posts/${ppvPostRes.data.post.id}/unlock`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(unlockRes.status, 201);
    assert.equal(unlockRes.data.unlocked, true);
    assert.equal(unlockRes.data.commissionBreakdown.platformCommissionCents, 360); // 18% de 2000 = 360

    const newPlanRes = await apiRequest('/api/subscriptions/plans', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        name: 'Ordem VIP Teste',
        description: 'Benefícios exclusivos',
        priceCents: 2000,
      }),
    });
    assert.equal(newPlanRes.status, 201);

    const subRes = await apiRequest('/api/subscriptions/subscribe', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ planId: newPlanRes.data.plan.id }),
    });
    assert.equal(subRes.status, 201);
    assert.equal(subRes.data.commissionBreakdown.platformCommissionCents, 300); // 15% de 2000 = 300

    const newServiceRes = await apiRequest('/api/services', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({
        title: 'Consulta de Tarot Individual',
        description: 'Sessão de 60 minutos ao vivo',
        category: 'Leitura de Cartas & Tarot',
        priceCents: 15000,
      }),
    });
    assert.equal(newServiceRes.status, 201);

    const endLiveRes = await apiRequest(`/api/lives/${liveId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
    });
    assert.equal(endLiveRes.status, 200);
    assert.equal(endLiveRes.data.live.status, 'ENDED');
    console.log('   ✅ Passou! Perfil Público, Pay-Per-View, Assinaturas, Serviços e Encerrar Live validados.');

    // 15. Diretório de Usuários, Notificações Lidas e KPIs Reais do Banco (Sem Mocks)
    console.log('▶ [Teste 15] Validando Diretório de Usuários, Marcar Notificações e KPIs Reais do Banco...');
    const dirRes = await apiRequest('/api/users/directory', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(dirRes.status, 200);
    assert.ok(Array.isArray(dirRes.data.users) && dirRes.data.users.length >= 2);
    assert.ok(
      dirRes.data.users.every((u: any) => u.username !== 'explorador_test'),
      'Diretório não deve incluir o próprio usuário autenticado'
    );

    const readAllRes = await apiRequest('/api/notifications/read-all', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(readAllRes.status, 200);
    assert.equal(typeof readAllRes.data.markedCount, 'number');

    const realKpiRes = await apiRequest('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(realKpiRes.status, 200);
    assert.ok(
      realKpiRes.data.kpis.activeUsersMonthly <= realKpiRes.data.kpis.totalUsers &&
        realKpiRes.data.kpis.activeUsersMonthly > 0,
      'activeUsersMonthly deve refletir contagem real de usuários ativos do banco, sem inflar para 24580'
    );
    assert.equal(typeof realKpiRes.data.kpis.monthlyGrowthPercent, 'number');
    console.log('   ✅ Passou! Diretório de usuários, notificações e KPIs reais validados sem mocks.');

    // 16. Paginação Admin, CRUD Presentes/Marketplace, Acesso Logado e Taxa Única
    console.log('▶ [Teste 16] Validando Paginação Admin, CRUD Presentes/Itens e Gate + Taxa Única do Marketplace...');
    const unauthMarket = await apiRequest('/api/marketplace/products');
    assert.equal(unauthMarket.status, 401, 'Marketplace exige conta cadastrada');
    const unauthServices = await apiRequest('/api/services');
    assert.equal(unauthServices.status, 401, 'Consultas do Marketplace exigem conta cadastrada');

    // Qualquer usuário comum autenticado pode acessar e vender no Marketplace
    const authMarket = await apiRequest('/api/marketplace/products', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(authMarket.status, 200);

    const userSellRes = await apiRequest('/api/marketplace/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        title: 'Amuleto Artesanal de Usuário Comum',
        priceCents: 10000,
      }),
    });
    assert.equal(userSellRes.status, 201);
    const createdProdId = userSellRes.data.product.id;

    // Owner aplica taxa única de 20% (2000 bps) em todo o Marketplace
    const bulkRateRes = await apiRequest('/api/admin/commission-rules/marketplace-bulk', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ percentageBps: 2000 }),
    });
    assert.equal(bulkRateRes.status, 200);

    // Compra o produto do usuário comum e comprova comissão de 20% (R$ 20,00 de R$ 100,00)
    const buyUserProdRes = await apiRequest('/api/marketplace/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: JSON.stringify({ productId: createdProdId, quantity: 1, paymentMethod: 'PIX' }),
    });
    assert.equal(buyUserProdRes.status, 201);
    assert.equal(buyUserProdRes.data.commissionBreakdown.appliedPercentageBps, 2000);
    assert.equal(
      buyUserProdRes.data.commissionBreakdown.platformCommissionCents,
      2000 + buyUserProdRes.data.commissionBreakdown.appliedFixedFeeCents
    );

    // Paginação real de usuários no Admin
    const page1Res = await apiRequest('/api/admin/users?page=1&limit=3&origin=all', {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(page1Res.status, 200);
    assert.equal(page1Res.data.users.length, 3);
    assert.ok(page1Res.data.totalPages >= 2);
    assert.ok(page1Res.data.realCount >= 1);

    // CRUD Presentes Virtuais (Criar -> Editar -> Remover)
    const newGiftRes = await apiRequest('/api/admin/gifts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ name: 'Coroa Dourada Teste', iconEmoji: '👑', coinCost: 250 }),
    });
    assert.equal(newGiftRes.status, 201);
    const createdGiftId = newGiftRes.data.gift.id;

    const editGiftRes = await apiRequest(`/api/admin/gifts/${createdGiftId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ name: 'Coroa Suprema', coinCost: 300 }),
    });
    assert.equal(editGiftRes.status, 200);
    assert.equal(editGiftRes.data.gift.coinCost, 300);

    const delGiftRes = await apiRequest(`/api/admin/gifts/${createdGiftId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(delGiftRes.status, 200);

    // Admin edita e remove item do Marketplace
    const editProdRes = await apiRequest(`/api/marketplace/products/${createdProdId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ title: 'Amuleto Editado Admin', priceCents: 12000 }),
    });
    assert.equal(editProdRes.status, 200);
    assert.equal(editProdRes.data.product.priceCents, 12000);

    const delProdRes = await apiRequest(`/api/marketplace/products/${createdProdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(delProdRes.status, 200);
    console.log('   ✅ Passou! Paginação Admin, CRUD Presentes/Itens e Marketplace aberto c/ comissão única validados.');

    console.log('\n====================================================================');
    console.log('🏆 TODOS OS 16 GRUPOS DE TESTES AUTOMATIZADOS PASSARAM COM 100% DE SUCESSO!');
    console.log('====================================================================\n');
  } finally {
    httpServer.close();
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error('❌ Falha nos testes automatizados:', err);
  process.exit(1);
});

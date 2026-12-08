import { prisma } from '@mystra/database';

export interface CommissionCalculationInput {
  modality: string;
  grossAmountCents: number;
  paymentMethod?: 'PIX' | 'CREDIT_CARD' | 'COINS' | 'IN_APP_PURCHASE';
  categorySlug?: string;
  specificUserId?: string;
  campaignCode?: string;
  affiliateBps?: number;
  hasAffiliate?: boolean;
}

export interface CommissionCalculationResult {
  ruleId: string | null;
  ruleName: string;
  grossAmountCents: number;
  externalGatewayFeeCents: number;
  platformCommissionCents: number;
  affiliateCommissionCents: number;
  creatorNetAmountCents: number;
  appliedPercentageBps: number;
  appliedFixedFeeCents: number;
  escrowDays: number;
}

/**
 * MOTOR FINANCEIRO CENTRALIZADO DA MYSTRA
 * Regra Financeira:
 * - Nunca confia em cálculos vindos do frontend.
 * - Não fixa comissão em 16%: busca dinamicamente na tabela CommissionRule.
 * - Suporta prioridade por: Campanha > Vendedor Específico > Categoria > Modalidade Padrão.
 * - Separa rigorosamente Taxa Externa do Gateway, Receita Própria da MYSTRA e Saldo Líquido do Criador.
 */
export async function calculateDynamicCommission(
  input: CommissionCalculationInput
): Promise<CommissionCalculationResult> {
  if (input.grossAmountCents < 0 || !Number.isInteger(input.grossAmountCents)) {
    throw new Error('Valor bruto inválido. Todos os valores devem ser inteiros em centavos.');
  }

  const rules = await prisma.commissionRule.findMany({
    where: {
      modality: input.modality,
      isActive: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  // Hierarquia de prioridade: Campanha -> Usuário Específico -> Categoria -> Regra Geral da Modalidade
  let selectedRule =
    rules.find((r) => input.campaignCode && r.campaignCode === input.campaignCode) ||
    rules.find((r) => input.specificUserId && r.specificUserId === input.specificUserId) ||
    rules.find((r) => input.categorySlug && r.categorySlug === input.categorySlug) ||
    rules.find((r) => !r.campaignCode && !r.specificUserId && !r.categorySlug) ||
    rules[0];

  const percentageBps = selectedRule ? selectedRule.percentageBps : 1500; // Fallback seguro 15% se não cadastrado
  const fixedFeeCents = selectedRule ? selectedRule.fixedFeeCents : 0;
  const escrowDays = selectedRule ? selectedRule.escrowDays : 7;

  // Taxa externa do provedor de pagamentos (PSP)
  let externalGatewayFeeCents = 0;
  if (input.paymentMethod === 'PIX') {
    externalGatewayFeeCents = Math.round(input.grossAmountCents * 0.0099); // 0.99% Pix
  } else if (input.paymentMethod === 'CREDIT_CARD') {
    externalGatewayFeeCents = Math.round(input.grossAmountCents * 0.0349) + 49; // 3.49% + R$ 0,49
  } else if (input.paymentMethod === 'IN_APP_PURCHASE') {
    externalGatewayFeeCents = Math.round(input.grossAmountCents * 0.15); // 15% taxa reduzida App Store / Play Store
  }

  // Cálculo da comissão da MYSTRA
  let platformCommissionCents =
    Math.round((input.grossAmountCents * percentageBps) / 10000) + fixedFeeCents;

  if (platformCommissionCents > input.grossAmountCents - externalGatewayFeeCents) {
    platformCommissionCents = Math.max(0, input.grossAmountCents - externalGatewayFeeCents);
  }

  // Cálculo de afiliado opcional
  let affiliateCommissionCents = 0;
  if (input.hasAffiliate && input.affiliateBps && input.affiliateBps > 0) {
    affiliateCommissionCents = Math.round((input.grossAmountCents * input.affiliateBps) / 10000);
  }

  const creatorNetAmountCents = Math.max(
    0,
    input.grossAmountCents -
      externalGatewayFeeCents -
      platformCommissionCents -
      affiliateCommissionCents
  );

  return {
    ruleId: selectedRule?.id || null,
    ruleName: selectedRule?.name || `Regra Padrão (${input.modality})`,
    grossAmountCents: input.grossAmountCents,
    externalGatewayFeeCents,
    platformCommissionCents,
    affiliateCommissionCents,
    creatorNetAmountCents,
    appliedPercentageBps: percentageBps,
    appliedFixedFeeCents: fixedFeeCents,
    escrowDays,
  };
}

import { toNumber } from '../utils/format';

export const PART = '1';
export const LABOR = '2';

const STATUS = {
  RS: { label: 'Recusado', tone: 'danger' },
  RC: { label: 'Recusado', tone: 'danger' },
  AT: { label: 'Autorizado', tone: 'success' },
  LC: { label: 'Lançado', tone: 'neutral' },
  EO: { label: 'Em orçamentação', tone: 'info' },
  EX: { label: 'Executada', tone: 'success' },
  EE: { label: 'Em execução', tone: 'warning' },
  AV: { label: 'Autorizada execução', tone: 'warning' },
  FA: { label: 'Análise solicitante', tone: 'warning' },
};

export const statusInfo = (code) => STATUS[code] ?? { label: code || 'Não informado', tone: 'neutral' };

export const quoteTotal = (quote) => toNumber(quote.orc_vlr_total_pecas) + toNumber(quote.orc_vlr_total_mao_de_obra);

export const isClosed = (quote) => quote.orc_encerrado?.trim() === 'S';

export function itemAmounts(item) {
  const [quantity, unit] =
    String(item.oit_peca_servico) === PART
      ? [item.oit_qtde_pecas_lancado, item.oit_vlr_uni_pecas_lancado]
      : [item.oit_qtde_mao_de_obra_lancado, item.oit_vlr_uni_mao_de_obra_lancado];
  return { quantity: toNumber(quantity), unit: toNumber(unit), total: toNumber(quantity) * toNumber(unit) };
}

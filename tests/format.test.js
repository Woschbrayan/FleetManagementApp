import { expect, it } from 'vitest';

import { canApprove, homeItems, orderItems } from '../src/domain/access';
import { itemAmounts, quoteTotal } from '../src/domain/quotes';
import { formatCpf, formatDate, formatDateTime, formatMoney, isNewerVersion, isValidCpf, parseDecimal, toIsoDate, toIsoDateTime } from '../src/utils/format';

it('reads Brazilian and plain decimals', () => {
  expect(['10,50', '1.234,56', '10.5', '7', ' 3 '].map(parseDecimal)).toEqual([10.5, 1234.56, 10.5, 7, 3]);
  expect(['', 'abc', '10,5,1', '-1', null].map(parseDecimal)).toEqual([null, null, null, null, null]);
});

it('keeps the day the server sent', () => {
  expect(formatDate('2025-01-10')).toBe('10/01/2025');
  expect(formatDateTime('2025-01-10 08:05:00')).toBe('10/01/2025 08:05');
  expect(formatDate('10/01/2025')).toBe('10/01/2025');
  expect(formatDate(null)).toBe('Não informada');
});

it('sends local dates', () => {
  const late = new Date(2025, 0, 9, 23, 30, 5);
  expect(toIsoDate(late)).toBe('2025-01-09');
  expect(toIsoDateTime(late)).toBe('2025-01-09 23:30:05');
});

it('checks and masks CPF', () => {
  expect(formatCpf('52998224725')).toBe('529.982.247-25');
  expect(formatCpf('5299')).toBe('529.9');
  expect(isValidCpf('529.982.247-25')).toBe(true);
  expect(['529.982.247-24', '111.111.111-11', '123'].some(isValidCpf)).toBe(false);
});

it('compares versions', () => {
  expect(isNewerVersion('1.0.10', '1.0.9')).toBe(true);
  expect(isNewerVersion('1.0.9', '1.0.9')).toBe(false);
  expect(isNewerVersion('1.0', '1.0.1')).toBe(false);
});

it('adds up quotes and items', () => {
  expect(quoteTotal({ orc_vlr_total_pecas: '100.50', orc_vlr_total_mao_de_obra: null })).toBe(100.5);
  expect(itemAmounts({ oit_peca_servico: '2', oit_qtde_mao_de_obra_lancado: '2', oit_vlr_uni_mao_de_obra_lancado: '30.5' }).total).toBe(61);
  expect(formatMoney('1234.5')).toBe('R$ 1.234,50');
});

it('follows the approval limits and menus of each level', () => {
  expect(canApprove(227, 2000)).toBe(true);
  expect(canApprove(227, 2000.01)).toBe(false);
  expect(canApprove(998, 1)).toBe(false);
  expect(homeItems(252).map(({ route }) => route)).toEqual(['ChecklistGroups', 'Incidents']);
  expect(orderItems(251).map(({ route }) => route)).toEqual(['ProviderQuotes', 'ProviderChecklists']);
  expect(orderItems(960).map(({ route }) => route)).toEqual(['NewOrder', 'ServiceRequests', 'QuoteDistribution', 'Quotes']);
  expect(homeItems(1)).toEqual([]);
});

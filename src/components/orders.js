import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { getList } from '../api/client';
import { itemAmounts, quoteTotal, statusInfo } from '../domain/quotes';
import { colors } from '../theme';
import { formatDateTime, formatMoney } from '../utils/format';
import { Badge, Card, Divider, Info, Note, Title } from './ui';

export const OrderSummary = ({ order, status, heading = 'Ordem de serviço' }) => (
  <>
    <Title>{`${heading} ${order.os_codigo}`}</Title>
    {status && <Badge label={status} tone="info" />}
    <Info label="Veículo">{order.veiculo_detalhes || order.veiculo_nome}</Info>
    <Info label="Data">{formatDateTime(order.os_data_lancamento)}</Info>
    <Info label="Observação">{order.os_obs || 'Nenhuma'}</Info>
  </>
);

export function QuoteSummary({ quote, status, tone, children }) {
  const info = statusInfo(quote.orc_status);
  return (
    <Card style={styles.nested}>
      <Title>{`Orçamento ${quote.orc_codigo}`}</Title>
      <Badge label={status ?? info.label} tone={tone ?? info.tone} />
      <Info label="Responsável">{quote.orc_responsavel_nome || quote.responsavel_nome}</Info>
      <Info label="Peças">{formatMoney(quote.orc_vlr_total_pecas)}</Info>
      <Info label="Mão de obra">{formatMoney(quote.orc_vlr_total_mao_de_obra)}</Info>
      <Info label="Total">{formatMoney(quoteTotal(quote))}</Info>
      {children}
    </Card>
  );
}

export function QuoteItem({ item, children }) {
  const { quantity, unit, total } = itemAmounts(item);
  return (
    <View>
      <Divider />
      <Info label="Item">{item.oit_descricao_item}</Info>
      <Info label="Quantidade">{`${quantity.toLocaleString('pt-BR')} × ${formatMoney(unit)} = ${formatMoney(total)}`}</Info>
      {children}
    </View>
  );
}

export const listOf = (items, render, empty) => (items?.length ? items.map(render) : <Note>{empty}</Note>);

const WORKSHOP_ITEMS = { e1: 'Vidros', e2: 'Pintura', e3: 'Limpeza interna', e4: 'Manuais', e5: 'Palhetas' };
export const workshopItems = Object.entries(WORKSHOP_ITEMS);

function WorkshopVisit({ checklist, suffix }) {
  const isEntry = suffix === 'entrada';
  // Exit answers may come in s1–s5 instead of e1–e5.
  const answer = (key) => (isEntry ? checklist[key] : (checklist[key.replace('e', 's')] ?? checklist[key]));
  return (
    <Card style={styles.nested}>
      <Title>{isEntry ? 'Checklist de entrada' : 'Checklist de saída'}</Title>
      <Info label="Feito por">{checklist[`usuario_${suffix}_nome`]}</Info>
      <Info label="Data">{formatDateTime(checklist[`chc_data_${suffix}`])}</Info>
      <Info label="Observação">{checklist[`chc_obs_${suffix}`] || 'Nenhuma'}</Info>
      {workshopItems.map(([key, label]) => (
        <Info key={key} label={label}>
          {answer(key) === 'S' ? 'OK' : 'Não OK'}
        </Info>
      ))}
    </Card>
  );
}

/** One record may hold the entry, the exit or both. */
export const WorkshopChecklist = ({ checklist }) =>
  ['entrada', 'saida']
    .filter((suffix) => checklist[`chc_${suffix}`] === 'S')
    .map((suffix) => <WorkshopVisit key={suffix} checklist={checklist} suffix={suffix} />);

export const ChecklistAnswers = ({ items }) =>
  listOf(
    items,
    (entry, index) => (
      <View key={index}>
        <Info label={entry.item}>{entry.status}</Info>
        {entry.obs && <Info label="Observação">{entry.obs}</Info>}
      </View>
    ),
    'Nenhum item encontrado.',
  );

export const Photos = ({ photos }) =>
  photos?.length ? (
    <ScrollView horizontal contentContainerStyle={styles.photos}>
      {photos.map((photo) => (
        <Image key={photo.id} source={{ uri: photo.foto_url }} style={styles.photo} accessibilityLabel="Foto do checklist" />
      ))}
    </ScrollView>
  ) : (
    <Note>Nenhuma foto encontrada.</Note>
  );

export const loadChecklistPhotos = (id) => getList('ConsultaChecklistScreen.php', { checklist_id: id }, { key: 'fotos' });
export const loadChecklistItems = (id) => getList('ItensChecklistApi.php', { idCheck: id }, { key: 'items' });

const styles = StyleSheet.create({
  nested: { backgroundColor: colors.background },
  photos: { gap: 8 },
  photo: { width: 160, height: 120, borderRadius: 8, backgroundColor: colors.border },
});

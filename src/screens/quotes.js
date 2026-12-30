import { useCallback, useState } from 'react';

import { getList, send } from '../api/client';
import { OrderSummary, QuoteItem, QuoteSummary, listOf } from '../components/orders';
import { Badge, Button, Card, Choice, Expandable, Info, ListScreen, LoadError, Loading, Row, Screen, Select } from '../components/ui';
import { canApprove } from '../domain/access';
import { quoteTotal, statusInfo } from '../domain/quotes';
import { useSession } from '../session';
import { confirm, notify } from '../utils/dialogs';
import { formatDateTime, formatMoney } from '../utils/format';
import { useLoad, useSubmit } from '../utils/hooks';

const loadQuotes = () => getList('ordensSevico.php', { status: 'orcamentos' });
const loadApprovals = () => getList('ordensSevico.php', { status: 'avaliacao' });
const loadDistribution = () => getList('distribuicao.php');
const loadProviders = () => getList('inserirCotacao.php');
const NO_ORDERS = 'Nenhuma ordem de serviço encontrada.';
const NO_QUOTES = 'Nenhum orçamento encontrado.';
const orderKey = (order) => order.os_codigo;

/** Status name for the quotes screen, where "AT" means the quote was filled in. */
const quoteStatus = (quote) => (quote.orc_status === 'AT' ? 'Lançada' : undefined);

export function Quotes() {
  const source = useLoad(loadQuotes);
  const [submit, busy] = useSubmit();

  const run = async (question, detail, label, path, body, success) => {
    if (!(await confirm(question, detail, label))) return;
    if (await submit(() => send(path, body))) {
      notify(success);
      source.reload();
    }
  };

  return (
    <ListScreen
      source={source}
      keyOf={orderKey}
      empty={NO_ORDERS}
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} status={order.os_status_nome || statusInfo(order.os_status).label} />
          {order.os_status === 'EO' && (
            <Button
              title="Enviar para avaliação"
              icon="send-outline"
              disabled={busy}
              onPress={() => run('Enviar para avaliação?', `Ordem de serviço ${order.os_codigo}.`, 'Enviar', 'enviarAvaliacao.php', { os_codigo: order.os_codigo }, 'Ordem enviada para avaliação')}
            />
          )}
          <Expandable title={`Orçamentos (${order.orcamentos?.length ?? 0})`}>
            {listOf(
              order.orcamentos,
              (quote) => {
                const body = { orcamentoId: quote.orc_codigo, osId: order.os_codigo };
                const detail = `Orçamento ${quote.orc_codigo}, ordem ${order.os_codigo}.`;
                return (
                  <QuoteSummary key={quote.orc_codigo} quote={quote} status={quoteStatus(quote)}>
                    <Row>
                      <Button title="Reabrir" icon="refresh" variant="secondary" disabled={busy} onPress={() => run('Reabrir orçamento?', detail, 'Reabrir', 'reabreReplica.php', { ...body, action: 'reabrir' }, 'Orçamento reaberto')} />
                      <Button title="Replicar" icon="copy-outline" variant="secondary" disabled={busy} onPress={() => run('Replicar orçamento?', detail, 'Replicar', 'reabreReplica.php', { ...body, action: 'replicar' }, 'Orçamento replicado')} />
                    </Row>
                    {quote.itens?.length > 0 && (
                      <Expandable title={`Itens (${quote.itens.length})`}>
                        {quote.itens.map((item) => (
                          <QuoteItem key={item.id} item={item} />
                        ))}
                      </Expandable>
                    )}
                  </QuoteSummary>
                );
              },
              NO_QUOTES,
            )}
          </Expandable>
        </Card>
      )}
    />
  );
}

export function QuoteApproval({ navigation }) {
  const { user } = useSession();
  const source = useLoad(loadApprovals);
  const [submit, busy] = useSubmit();

  const decide = async (quote, approve) => {
    const total = quoteTotal(quote);
    const label = approve ? 'Autorizar' : 'Recusar';
    if (!(await confirm(`${label} orçamento ${quote.orc_codigo}?`, `Valor total: ${formatMoney(total)}.`, label))) return;
    const body = { acao: approve ? 1 : 2, orcCodigo: quote.orc_codigo, valorTotal: total, nivelAcesso: user.level, cad_codigo: user.code };
    if (await submit(() => send('avaliacaOrc.php', body))) {
      notify(approve ? 'Orçamento autorizado' : 'Orçamento recusado');
      source.reload();
    }
  };

  return (
    <ListScreen
      source={source}
      keyOf={orderKey}
      empty="Nenhuma ordem aguardando avaliação."
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} status={order.os_status_nome} />
          <Expandable title={`Orçamentos (${order.orcamentos?.length ?? 0})`}>
            {listOf(
              order.orcamentos,
              (quote) => {
                const ids = { quoteId: quote.orc_codigo, orderId: order.os_codigo };
                return (
                  <QuoteSummary key={quote.orc_codigo} quote={quote}>
                    {canApprove(user.level, quoteTotal(quote)) ? (
                      <Row>
                        <Button title="Autorizar" icon="checkmark" onPress={() => decide(quote, true)} disabled={busy} />
                        <Button title="Recusar" icon="close" variant="danger" onPress={() => decide(quote, false)} disabled={busy} />
                      </Row>
                    ) : (
                      <Button title="Validar" icon="shield-checkmark-outline" onPress={() => navigation.navigate('ApprovalReview', ids)} />
                    )}
                    <Button title="Ver assinaturas" icon="create-outline" variant="secondary" onPress={() => navigation.navigate('QuoteSignatures', ids)} />
                  </QuoteSummary>
                );
              },
              NO_QUOTES,
            )}
          </Expandable>
        </Card>
      )}
    />
  );
}

const OPINIONS = [
  { label: 'Aprovado', value: 1 },
  { label: 'Não aprovado', value: 2 },
];

/** Opinion of someone whose limit is below the quote's total. */
export function ApprovalReview({ navigation, route }) {
  const { quoteId, orderId } = route.params;
  const { user } = useSession();
  const [opinion, setOpinion] = useState(null);
  const [submit, busy] = useSubmit();

  const save = () =>
    submit(async () => {
      if (!opinion) throw new Error('Escolha sua avaliação.');
      const data = await send('avaliacaOrc.php', { status: opinion, orcCodigo: quoteId, osCodigo: orderId, cadCodigo: user.code, nivelAcesso: user.level });
      notify('Avaliação registrada', data.message);
      navigation.goBack();
    });

  return (
    <Screen>
      <Info label="Orçamento">{quoteId}</Info>
      <Info label="Ordem de serviço">{orderId}</Info>
      <Choice label="Sua avaliação" value={opinion} onChange={setOpinion} options={OPINIONS} />
      <Button title="Confirmar" onPress={save} busy={busy} />
    </Screen>
  );
}

const OPINION_STATUS = { 1: { label: 'Aprovado', tone: 'success' }, 2: { label: 'Reprovado', tone: 'danger' } };

export function QuoteSignatures({ route }) {
  const { quoteId } = route.params;
  const source = useLoad(useCallback(() => getList('signatures.php', { orcamento: quoteId }, { emptyWhenRefused: true }), [quoteId]));
  return (
    <ListScreen
      source={source}
      keyOf={(signature) => signature.id}
      empty="Este orçamento ainda não tem assinaturas."
      renderItem={(signature) => (
        <Card>
          <Info label="Responsável">{signature.responsavel_nome}</Info>
          <Info label="Tipo de usuário">{signature.tipo_user_nome}</Info>
          <Info label="Data">{formatDateTime(signature.data_assinatura)}</Info>
          <Badge {...(OPINION_STATUS[signature.validacao] ?? { label: 'Pendente' })} />
        </Card>
      )}
    />
  );
}

export function QuoteDistribution({ navigation }) {
  const source = useLoad(loadDistribution);
  return (
    <ListScreen
      source={source}
      keyOf={orderKey}
      empty={NO_ORDERS}
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} status={order.os_status_nome} />
          <Button title="Novo orçamentista" icon="person-add-outline" onPress={() => navigation.navigate('SelectProvider', { orderId: order.os_codigo })} />
          <Expandable title={`Orçamentos (${order.orcamentos?.length ?? 0})`}>
            {listOf(order.orcamentos, (quote) => <QuoteSummary key={quote.orc_codigo} quote={quote} status={quote.orc_status_nome} />, NO_QUOTES)}
          </Expandable>
        </Card>
      )}
    />
  );
}

export function SelectProvider({ navigation, route }) {
  const { data: providers, error, reload } = useLoad(loadProviders);
  const [selected, setSelected] = useState('');
  const [submit, busy] = useSubmit();

  const save = () =>
    submit(async () => {
      if (!selected) throw new Error('Escolha um credenciado.');
      await send('inserirCotacao.php', { cad_codigo: selected, os: route.params.orderId }, { query: { action: 'inserirCredenciado' } });
      notify('Orçamentista incluído');
      navigation.goBack();
    });

  if (error && !providers) return <LoadError error={error} onRetry={reload} />;
  if (!providers) return <Loading />;
  return (
    <Screen>
      <Info label="Ordem de serviço">{route.params.orderId}</Info>
      <Select label="Credenciado" value={selected} onChange={setSelected} options={providers.map((item) => ({ value: String(item.cad_codigo), label: item.cad_nome }))} />
      <Button title="Incluir" onPress={save} busy={busy} />
    </Screen>
  );
}

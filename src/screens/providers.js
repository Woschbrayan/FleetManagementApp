import { useCallback, useState } from 'react';

import { getList, send } from '../api/client';
import { OrderSummary, QuoteItem, QuoteSummary, WorkshopChecklist, listOf, workshopItems } from '../components/orders';
import { Button, Card, Choice, Expandable, Field, Info, ListScreen, Row, Screen } from '../components/ui';
import { LABOR, PART, isClosed, itemAmounts } from '../domain/quotes';
import { useSession } from '../session';
import { confirm, notify } from '../utils/dialogs';
import { formatCpf, formatMoney, isValidCpf, onlyDigits, parseDecimal, toIsoDateTime } from '../utils/format';
import { useLoad, useSubmit } from '../utils/hooks';

const orderKey = (order) => order.os_codigo;

export function ProviderQuotes({ navigation }) {
  const { user } = useSession();
  const source = useLoad(useCallback(() => getList('ordensSevicoCredenciado.php', { cadCodigo: user.code }), [user.code]));
  const [submit, busy] = useSubmit();

  const close = async (quote) => {
    if (!(await confirm(`Encerrar orçamento ${quote.orc_codigo}?`, 'Depois de encerrado, você não poderá mudar os itens.', 'Encerrar'))) return;
    if (await submit(() => send('encerrarOrcamento.php', { orc_codigo: quote.orc_codigo }))) {
      notify('Orçamento encerrado');
      source.reload();
    }
  };

  return (
    <ListScreen
      source={source}
      keyOf={orderKey}
      empty="Nenhuma ordem de serviço para você."
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} />
          <Expandable title={`Orçamentos (${order.orcamentos?.length ?? 0})`}>
            {listOf(
              order.orcamentos,
              (quote) => {
                const closed = isClosed(quote);
                const edit = (item) => navigation.navigate('QuoteItemForm', { quoteId: quote.orc_codigo, item });
                return (
                  <QuoteSummary key={quote.orc_codigo} quote={quote} status={closed ? 'Encerrado' : 'Aberto'} tone={closed ? 'neutral' : 'info'}>
                    {!closed && (
                      <Row>
                        <Button title="Incluir item" icon="add" onPress={() => edit()} />
                        <Button title="Encerrar" icon="lock-closed-outline" variant="danger" onPress={() => close(quote)} disabled={busy} />
                      </Row>
                    )}
                    {listOf(
                      quote.itens,
                      (item) => (
                        <QuoteItem key={item.id} item={item}>
                          {!closed && <Button title="Editar item" icon="create-outline" variant="secondary" onPress={() => edit(item)} />}
                        </QuoteItem>
                      ),
                      'Nenhum item incluído.',
                    )}
                  </QuoteSummary>
                );
              },
              'Nenhum orçamento encontrado.',
            )}
          </Expandable>
        </Card>
      )}
    />
  );
}

const ITEM_TYPES = [
  { label: 'Peça', value: PART },
  { label: 'Serviço', value: LABOR },
];
const toInput = (value) => (value ? String(value).replace('.', ',') : '');

export function QuoteItemForm({ navigation, route }) {
  const { quoteId, item } = route.params;
  const current = item && itemAmounts(item);
  const [type, setType] = useState(String(item?.oit_peca_servico ?? PART));
  const [name, setName] = useState(item?.oit_descricao_item ?? '');
  const [unit, setUnit] = useState(toInput(current?.unit));
  const [quantity, setQuantity] = useState(toInput(current?.quantity));
  const [submit, busy] = useSubmit();
  const [unitValue, quantityValue] = [parseDecimal(unit), parseDecimal(quantity)];

  const save = () =>
    submit(async () => {
      if (!name.trim()) throw new Error('Informe o nome do item.');
      if (unitValue === null) throw new Error('Informe um valor unitário válido, como 10,50.');
      if (!quantityValue) throw new Error('Informe uma quantidade maior que zero.');
      await send('saveItem.php', {
        id: item?.id ?? null,
        mov_orcamento_orc_codigo: quoteId,
        oit_peca_servico: type,
        oit_descricao_item: name.trim(),
        oit_qtde: quantityValue,
        oit_vlr_unitario: unitValue,
      });
      notify(item ? 'Item atualizado' : 'Item incluído');
      navigation.goBack();
    });

  return (
    <Screen>
      <Choice label="Tipo" value={type} onChange={setType} options={ITEM_TYPES} />
      <Field label="Nome do item" value={name} onChangeText={setName} />
      <Field label="Valor unitário (R$)" value={unit} onChangeText={setUnit} keyboardType="decimal-pad" />
      <Field label="Quantidade" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
      <Info label="Total">{formatMoney((unitValue ?? 0) * (quantityValue ?? 0))}</Info>
      <Button title={item ? 'Salvar item' : 'Incluir item'} onPress={save} busy={busy} />
    </Screen>
  );
}

export function ProviderChecklists({ navigation }) {
  const { user } = useSession();
  const source = useLoad(useCallback(() => getList('ordensSevicoCheckCred.php', { cadCodigo: user.code }), [user.code]));
  return (
    <ListScreen
      source={source}
      keyOf={orderKey}
      empty="Nenhuma ordem de serviço para checklist."
      renderItem={(order) => {
        const checklists = order.checklists ?? [];
        const done = (field) => checklists.some((checklist) => checklist[field] === 'S');
        const pending = !done('chc_entrada') ? 'entrada' : !done('chc_saida') ? 'saida' : null;
        return (
          <Card>
            <OrderSummary order={order} />
            {pending && (
              <Button
                title={pending === 'entrada' ? 'Fazer checklist de entrada' : 'Fazer checklist de saída'}
                onPress={() => navigation.navigate('WorkshopChecklistForm', { orderId: order.os_codigo, type: pending })}
              />
            )}
            <Expandable title={`Checklists (${checklists.length})`}>
              {listOf(checklists, (checklist, index) => <WorkshopChecklist key={index} checklist={checklist} />, 'Nenhum checklist feito.')}
            </Expandable>
          </Card>
        );
      }}
    />
  );
}

const ANSWERS = [
  { label: 'OK', value: 'S' },
  { label: 'Não OK', value: 'N' },
];

export function WorkshopChecklistForm({ navigation, route }) {
  const { orderId, type } = route.params;
  const { user } = useSession();
  const [form, setForm] = useState({ nome: '', cpf: '', km: '', observacao: '' });
  const [items, setItems] = useState({});
  const [submit, busy] = useSubmit();
  const set = (field, format = (text) => text) => (text) => setForm((previous) => ({ ...previous, [field]: format(text) }));
  const person = type === 'entrada' ? 'quem entregou' : 'quem retirou';

  const save = () =>
    submit(async () => {
      if (!form.nome.trim() || !form.km) throw new Error('Informe o nome e o KM.');
      if (form.cpf && !isValidCpf(form.cpf)) throw new Error('Confira o CPF: os números não são válidos.');
      if (workshopItems.some(([key]) => !items[key])) throw new Error('Responda todos os itens.');
      await send('saveChecklist.php', { osId: orderId, cadCodigo: user.code, type, ...form, items, dataAtual: toIsoDateTime(new Date()) });
      notify('Checklist salvo');
      navigation.goBack();
    });

  return (
    <Screen>
      <Info label="Ordem de serviço">{orderId}</Info>
      <Field label={`Nome de ${person}`} value={form.nome} onChangeText={set('nome')} />
      <Field label={`CPF de ${person} (opcional)`} value={form.cpf} onChangeText={set('cpf', formatCpf)} keyboardType="number-pad" />
      <Field label="KM" value={form.km} onChangeText={set('km', onlyDigits)} keyboardType="number-pad" />
      <Field label="Observação (opcional)" value={form.observacao} onChangeText={set('observacao')} multiline />
      {workshopItems.map(([key, label]) => (
        <Choice key={key} label={label} value={items[key]} onChange={(value) => setItems((previous) => ({ ...previous, [key]: value }))} options={ANSWERS} />
      ))}
      <Button title="Salvar checklist" onPress={save} busy={busy} />
    </Screen>
  );
}

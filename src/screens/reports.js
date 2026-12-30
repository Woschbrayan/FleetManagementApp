import { useCallback, useLayoutEffect } from 'react';

import { getList } from '../api/client';
import { OrderSummary, QuoteItem, QuoteSummary, listOf } from '../components/orders';
import { Card, Expandable, Info, ListScreen, MenuItem, Screen, Title } from '../components/ui';
import { isClosed } from '../domain/quotes';
import { useLoad } from '../utils/hooks';
import { ChecklistOrders } from './requests';

const STATUSES = [
  { code: 'EO', title: 'Em orçamentação' },
  { code: 'AV', title: 'Em avaliação' },
  { code: 'AE', title: 'Autorizada a execução' },
  { code: 'FN', title: 'Finalizadas' },
];

const loadOrders = (status) => getList('consultar_ordens.php', { status }, { emptyWhenRefused: true });
const loadQuotes = () => loadOrders('orc');
const loadChecklists = () => loadOrders('check');
const loadVehicles = () => getList('veiculos.php');
const orderKey = (order) => order.os_codigo;

export const OrderStatusReport = ({ navigation }) => (
  <Screen>
    {STATUSES.map((status) => (
      <MenuItem key={status.code} title={status.title} icon="folder-open-outline" onPress={() => navigation.navigate('OrderStatusList', status)} />
    ))}
  </Screen>
);

export function OrderStatusList({ navigation, route }) {
  const { code, title } = route.params;
  const source = useLoad(useCallback(() => loadOrders(code), [code]));
  useLayoutEffect(() => navigation.setOptions({ title }), [navigation, title]);
  return (
    <ListScreen
      source={source}
      keyOf={orderKey}
      empty="Nenhuma ordem de serviço com este status."
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} status={title} />
          <Info label="Responsável">{order.responsavel_nome}</Info>
        </Card>
      )}
    />
  );
}

export function QuoteReport() {
  const source = useLoad(loadQuotes);
  return (
    <ListScreen
      source={source}
      keyOf={orderKey}
      empty="Nenhuma ordem de serviço encontrada."
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} />
          <Expandable title={`Orçamentos (${order.orcamentos?.length ?? 0})`}>
            {listOf(
              order.orcamentos,
              (quote) => (
                <QuoteSummary key={quote.orc_codigo} quote={quote} status={isClosed(quote) ? 'Encerrado' : 'Lançado'} tone="neutral">
                  {quote.itens?.map((item) => <QuoteItem key={item.id} item={item} />)}
                </QuoteSummary>
              ),
              'Nenhum orçamento encontrado.',
            )}
          </Expandable>
        </Card>
      )}
    />
  );
}

export const ChecklistReport = () => <ChecklistOrders source={useLoad(loadChecklists)} />;

/** `kind`: "user" for the team, "cred" for the accredited workshops. */
export function PeopleReport({ navigation, route }) {
  const { kind } = route.params;
  const source = useLoad(useCallback(() => getList('usuarios.php', { status: kind }), [kind]));
  useLayoutEffect(() => navigation.setOptions({ title: kind === 'cred' ? 'Credenciados' : 'Usuários' }), [navigation, kind]);
  return (
    <ListScreen
      source={source}
      keyOf={(person) => person.cad_codigo}
      empty="Nenhum cadastro encontrado."
      renderItem={(person) => (
        <Card>
          <Title>{person.cad_nome}</Title>
          <Info label="CPF/CNPJ">{person.cad_cpf_cnpj}</Info>
          <Info label="E-mail">{person.cad_mail}</Info>
          <Info label="Telefone">{person.cad_fone_1}</Info>
          <Info label="Acesso">{person.nome_nivel}</Info>
        </Card>
      )}
    />
  );
}

export function VehicleReport() {
  const source = useLoad(loadVehicles);
  return (
    <ListScreen
      source={source}
      keyOf={(vehicle) => vehicle.vei_codigo}
      empty="Nenhum veículo encontrado."
      renderItem={(vehicle) => (
        <Card>
          <Title>{vehicle.veiculo_detalhes}</Title>
          <Info label="Placa">{vehicle.vai_placa}</Info>
          <Info label="Cor">{vehicle.vei_cor}</Info>
          <Info label="Chassi">{vehicle.vei_chassi}</Info>
          <Info label="Renavam">{vehicle.vei_renavam}</Info>
        </Card>
      )}
    />
  );
}

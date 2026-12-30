import { getList, send } from '../api/client';
import { Lazy } from '../components/Lazy';
import { ChecklistAnswers, OrderSummary, Photos, WorkshopChecklist, listOf, loadChecklistItems, loadChecklistPhotos } from '../components/orders';
import { Badge, Button, Card, Expandable, Info, ListScreen, Row, Title } from '../components/ui';
import { confirm, notify } from '../utils/dialogs';
import { formatDate } from '../utils/format';
import { useLoad, useSubmit } from '../utils/hooks';

const loadRequests = () => getList('solicitacao.php');
const loadChecklists = () => getList('ordensSevicoCheck.php');
const DECIDED = { cancelado: 'danger', autorizado: 'success' };

export function ServiceRequests() {
  const source = useLoad(loadRequests);
  const [submit, busy] = useSubmit();

  const decide = async (request, action) => {
    const label = action === 'aprovar' ? 'Aprovar' : 'Recusar';
    if (!(await confirm(`${label} a solicitação ${request.id}?`, request.veiculo_detalhes ?? '', label))) return;
    if (await submit(() => send('solicitacao.php', undefined, { query: { acao: action, id: request.id }, method: 'GET' }))) {
      notify(action === 'aprovar' ? 'Solicitação aprovada' : 'Solicitação recusada');
      source.reload();
    }
  };

  return (
    <ListScreen
      source={source}
      keyOf={(request) => request.id}
      empty="Nenhuma solicitação encontrada."
      renderItem={(request) => (
        <Card>
          <Title>{`Solicitação ${request.id}`}</Title>
          <Badge label={request.status} tone={DECIDED[request.status] ?? 'warning'} />
          <Info label="Solicitante">{request.user_name}</Info>
          <Info label="Veículo">{request.veiculo_detalhes}</Info>
          <Info label="Data">{formatDate(request.datainserido)}</Info>
          <Info label="Observações">{request.observacao || 'Nenhuma'}</Info>
          {!DECIDED[request.status] && (
            <Row>
              <Button title="Aprovar" icon="checkmark" onPress={() => decide(request, 'aprovar')} disabled={busy} />
              <Button title="Recusar" icon="close" variant="danger" onPress={() => decide(request, 'recusar')} disabled={busy} />
            </Row>
          )}
          <Lazy title="Fotos" load={() => loadChecklistPhotos(request.idvistoria)} render={(photos) => <Photos photos={photos} />} />
          <Lazy title="Itens" load={() => loadChecklistItems(request.idvistoria)} render={(items) => <ChecklistAnswers items={items} />} />
        </Card>
      )}
    />
  );
}

export const ChecklistOrders = ({ source }) => (
  <ListScreen
    source={source}
    keyOf={(order) => order.os_codigo}
    empty="Nenhuma ordem de serviço com checklist."
    renderItem={(order) => (
      <Card>
        <OrderSummary order={order} />
        <Expandable title={`Checklists (${order.checklists?.length ?? 0})`}>
          {listOf(order.checklists, (checklist, index) => <WorkshopChecklist key={index} checklist={checklist} />, 'Nenhum checklist encontrado.')}
        </Expandable>
      </Card>
    )}
  />
);

export const OrderChecklists = () => <ChecklistOrders source={useLoad(loadChecklists)} />;

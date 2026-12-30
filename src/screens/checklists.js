import { useCallback, useState } from 'react';
import { Image } from 'react-native';

import { getList, send } from '../api/client';
import { DateField } from '../components/DateField';
import { Lazy } from '../components/Lazy';
import { ChecklistAnswers, Photos, loadChecklistItems, loadChecklistPhotos } from '../components/orders';
import { Button, Card, Choice, Field, Info, ListScreen, LoadError, Loading, Note, Screen, Select, Title } from '../components/ui';
import { useSession } from '../session';
import { notify } from '../utils/dialogs';
import { formatDate, onlyDigits, toIsoDate } from '../utils/format';
import { useLoad, useSubmit } from '../utils/hooks';
import { appendPhoto, pickPhoto } from '../utils/photos';

const loadGroups = () => getList('grupochecklist.php');
const YES_NO = [
  { label: 'Sim', value: true },
  { label: 'Não', value: false },
];

export function ChecklistGroups({ navigation }) {
  const source = useLoad(loadGroups);
  return (
    <ListScreen
      source={source}
      keyOf={(group) => group.id}
      empty="Nenhum grupo de checklist cadastrado."
      renderItem={(group) => (
        <Card>
          <Title>{group.nome}</Title>
          <Button title="Novo checklist" icon="add" onPress={() => navigation.navigate('ChecklistStart', { groupId: group.id })} />
          <Button title="Ver checklists feitos" icon="images-outline" variant="secondary" onPress={() => navigation.navigate('ChecklistHistory', { groupId: group.id })} />
        </Card>
      )}
    />
  );
}

export function ChecklistStart({ navigation, route }) {
  const { groupId } = route.params;
  const { user } = useSession();
  const { data, error, reload } = useLoad(useCallback(() => getList('veiculos.php', { grupoid: groupId }), [groupId]));
  const [vehicle, setVehicle] = useState('');
  const [km, setKm] = useState('');
  const [oilChange, setOilChange] = useState(() => new Date());
  const [notes, setNotes] = useState('');

  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const next = () => {
    if (!vehicle || !km || !notes.trim()) {
      notify('Faltam informações', 'Informe o veículo, o KM e as observações.');
      return;
    }
    navigation.navigate('ChecklistItems', {
      checklistData: { cadCodigo: user.code, groupId, veiculoSelecionado: vehicle, km, dataTrocaOleo: toIsoDate(oilChange), observacoes: notes.trim() },
    });
  };

  return (
    <Screen>
      <Select label="Veículo" value={vehicle} onChange={setVehicle} options={data.map((item) => ({ value: String(item.vei_codigo), label: item.veiculo_detalhes }))} />
      <Field label="KM atual" value={km} onChangeText={(text) => setKm(onlyDigits(text))} keyboardType="number-pad" />
      <DateField label="Troca de óleo" value={oilChange} onChange={setOilChange} />
      <Field label="Observações" value={notes} onChangeText={setNotes} multiline />
      <Button title="Continuar para os itens" onPress={next} />
    </Screen>
  );
}

export function ChecklistItems({ navigation, route }) {
  const { checklistData } = route.params;
  const { groupId } = checklistData;
  const { data, error, reload } = useLoad(useCallback(() => getList('CheckItemsA.php', { tipoCheck: groupId }), [groupId]));
  const [failed, setFailed] = useState({});
  const [submit, busy] = useSubmit();

  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const finish = () =>
    submit(async () => {
      await send('submit_checklist.php', {
        checklistData,
        tipoCheck: groupId,
        itens: data.map(({ id }) => ({ id, status: failed[id] ? 2 : 1 })),
        solicitacao: 1,
      });
      notify('Checklist enviado');
      navigation.popTo('ChecklistGroups');
    });

  return (
    <Screen>
      <Note>Os itens começam como “Sim”. Mude os que tiverem problema.</Note>
      {data.map((item) => (
        <Card key={item.id}>
          <Choice label={item.nome} value={!failed[item.id]} onChange={(value) => setFailed((previous) => ({ ...previous, [item.id]: !value }))} options={YES_NO} />
        </Card>
      ))}
      <Button title="Finalizar checklist" onPress={finish} busy={busy} disabled={!data.length} />
    </Screen>
  );
}

export function ChecklistHistory({ navigation, route }) {
  const { groupId } = route.params;
  const source = useLoad(useCallback(() => getList('ConsultaChecklistScreen.php', { groupId }, { key: 'checklists' }), [groupId]));
  return (
    <ListScreen
      source={source}
      keyOf={(checklist) => checklist.id}
      empty="Nenhum checklist feito neste grupo."
      renderItem={(checklist) => (
        <Card>
          <Title>{`Checklist ${checklist.id}`}</Title>
          <Info label="Veículo">{checklist.detalhes_veiculo}</Info>
          <Info label="Avaliador">{checklist.avaliador_nome}</Info>
          <Info label="Data">{formatDate(checklist.ava_data)}</Info>
          <Info label="KM">{checklist.ava_km}</Info>
          <Info label="Troca de óleo">{formatDate(checklist.ava_data_troca_oleo)}</Info>
          <Info label="Observações">{checklist.ava_obs || 'Nenhuma'}</Info>
          <Lazy title="Fotos" load={() => loadChecklistPhotos(checklist.id)} render={(photos) => <Photos photos={photos} />} />
          <Lazy title="Itens" load={() => loadChecklistItems(checklist.id)} render={(items) => <ChecklistAnswers items={items} />} />
          <Button title="Adicionar foto" icon="camera-outline" variant="secondary" onPress={() => navigation.navigate('ChecklistPhoto', { checklistId: checklist.id })} />
        </Card>
      )}
    />
  );
}

export function ChecklistPhoto({ navigation, route }) {
  const { user } = useSession();
  const [photo, setPhoto] = useState(null);
  const [submit, busy] = useSubmit();

  const pick = (source) =>
    submit(async () => {
      const picked = await pickPhoto(source);
      if (picked) setPhoto(picked);
    });

  const upload = () =>
    submit(async () => {
      const form = new FormData();
      form.append('checklist_id', String(route.params.checklistId));
      form.append('cadcodigo', String(user.code));
      await appendPhoto(form, 'foto', photo);
      await send('UploadFotoChecklist.php', form);
      notify('Foto enviada');
      navigation.goBack();
    });

  return (
    <Screen>
      <Button title="Tirar foto" icon="camera-outline" variant="secondary" onPress={() => pick('camera')} disabled={busy} />
      <Button title="Escolher da galeria" icon="images-outline" variant="secondary" onPress={() => pick('library')} disabled={busy} />
      {photo && <Image source={{ uri: photo.uri }} style={{ width: '100%', height: 280, borderRadius: 10 }} resizeMode="contain" accessibilityLabel="Foto escolhida" />}
      <Button title="Enviar foto" icon="cloud-upload-outline" onPress={upload} busy={busy} disabled={!photo} />
    </Screen>
  );
}

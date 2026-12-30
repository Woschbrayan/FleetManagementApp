import { useState } from 'react';
import { Image } from 'react-native';

import { getList, send } from '../api/client';
import { Lazy } from '../components/Lazy';
import { OrderSummary, listOf } from '../components/orders';
import { Button, Card, Field, Info, ListScreen, Screen } from '../components/ui';
import { DRIVER } from '../domain/access';
import { useSession } from '../session';
import { confirm, notify } from '../utils/dialogs';
import { formatCpf, formatDateTime, isValidCpf } from '../utils/format';
import { useLoad, useSubmit } from '../utils/hooks';
import { appendPhoto, pickPhoto } from '../utils/photos';

const loadIncidents = () => getList('ordensSevico.php', { status: 'Ro' });
const loadReport = () => getList('consultar_ordens.php', { status: 'RO' }, { emptyWhenRefused: true });
const EMPTY = 'Nenhum registro de ocorrência.';

const Signatures = ({ order }) => (
  <Lazy
    title="Assinaturas"
    load={() => getList('buscar_assinaturas.php', { registro: order.os_codigo }, { emptyWhenRefused: true })}
    render={(signatures) =>
      listOf(
        signatures,
        (signature, index) => (
          <Card key={signature.id ?? index}>
            <Info label="Nome">{signature.nome}</Info>
            <Info label="CPF">{signature.cpf}</Info>
            <Info label="Observação">{signature.observacao}</Info>
            <Info label="Data">{formatDateTime(signature.data)}</Info>
            {Number(signature.nivelacesso) === DRIVER && signature.foto_url && (
              <Image source={{ uri: signature.foto_url }} style={{ width: '100%', height: 200 }} resizeMode="contain" accessibilityLabel={`Foto de ${signature.nome}`} />
            )}
          </Card>
        ),
        'Nenhuma assinatura encontrada.',
      )
    }
  />
);

export function Incidents({ navigation }) {
  const { user } = useSession();
  const source = useLoad(loadIncidents);
  const [submit, busy] = useSubmit();

  const sendToQuote = async (order) => {
    if (!(await confirm('Enviar para orçamentação?', `O registro ${order.os_codigo} deixará esta lista.`, 'Enviar'))) return;
    const sent = await submit(() => send('alterar_os.php', new URLSearchParams({ os_codigo: String(order.os_codigo) }), { confirmed: false }));
    if (sent) source.reload();
  };

  return (
    <ListScreen
      source={source}
      keyOf={(order) => order.os_codigo}
      empty={EMPTY}
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} status={order.os_status_nome} heading="Ocorrência" />
          {order.os_status === 'RO' && (
            <>
              {user.level !== DRIVER && <Button title="Enviar para orçamentação" icon="arrow-forward" onPress={() => sendToQuote(order)} disabled={busy} />}
              <Button title="Assinar" icon="pencil-outline" variant="secondary" onPress={() => navigation.navigate('IncidentSignature', { orderId: order.os_codigo })} />
            </>
          )}
          <Signatures order={order} />
        </Card>
      )}
    />
  );
}

export function IncidentReport() {
  const source = useLoad(loadReport);
  return (
    <ListScreen
      source={source}
      keyOf={(order) => order.os_codigo}
      empty={EMPTY}
      renderItem={(order) => (
        <Card>
          <OrderSummary order={order} status={order.os_status_nome || order.os_status} heading="Ocorrência" />
          <Signatures order={order} />
        </Card>
      )}
    />
  );
}

export function IncidentSignature({ navigation, route }) {
  const { user } = useSession();
  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [submit, busy] = useSubmit();
  const isDriver = user.level === DRIVER;

  const takePhoto = () =>
    submit(async () => {
      const picked = await pickPhoto('camera');
      if (picked) setPhoto(picked);
    });

  const sign = () =>
    submit(async () => {
      if (!name.trim() || !description.trim()) throw new Error('Informe o nome e a descrição.');
      if (!isValidCpf(cpf)) throw new Error('Confira o CPF: os números não são válidos.');
      const form = new FormData();
      form.append('registro', String(route.params.orderId));
      form.append('usuariocodigo', String(user.code));
      form.append('name', name.trim());
      form.append('cpf', cpf);
      form.append('description', description.trim());
      form.append('nivelacesso', String(user.level));
      if (isDriver && photo) await appendPhoto(form, 'photo', photo);
      await send('regsitro_assinatura.php', form, { query: { acao: 'Assinado' }, confirmed: false });
      notify('Assinatura registrada');
      navigation.goBack();
    });

  return (
    <Screen>
      <Field label="Nome" value={name} onChangeText={setName} autoComplete="name" />
      <Field label="CPF" value={cpf} onChangeText={(text) => setCpf(formatCpf(text))} keyboardType="number-pad" />
      <Field label="Descrição" value={description} onChangeText={setDescription} multiline />
      {isDriver && <Button title={photo ? 'Trocar foto' : 'Tirar foto'} icon="camera-outline" variant="secondary" onPress={takePhoto} disabled={busy} />}
      {photo && <Image source={{ uri: photo.uri }} style={{ width: '100%', height: 240 }} resizeMode="contain" accessibilityLabel="Foto da assinatura" />}
      <Button title="Assinar" onPress={sign} busy={busy} />
    </Screen>
  );
}

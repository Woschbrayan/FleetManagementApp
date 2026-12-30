import { useEffect, useState } from 'react';

import { getList, send } from '../api/client';
import { Button, Choice, Field, LoadError, Loading, Note, Screen, Select, Title } from '../components/ui';
import { notify } from '../utils/dialogs';
import { onlyDigits } from '../utils/format';
import { useLoad, useSubmit } from '../utils/hooks';

const VEHICLE_TYPES = ['Leves', 'Médios', 'Pesados', 'Máquinas e equipamentos', 'Motos', 'Embarcação'].map((label, index) => ({ label, value: String(index + 1) }));
const ORDER_TYPES = [
  { label: 'Corretiva', value: '1' },
  { label: 'Preventiva', value: '2' },
  { label: 'Insumos', value: '3' },
];
const YES_NO = [
  { label: 'Sim', value: 'sim' },
  { label: 'Não', value: 'não' },
];
/** Order template that needs a driver, by the server's code. */
const DRIVER_TEMPLATE = '27';
const MAX_CITIES = 50;

const EMPTY = {
  tipoVeiculo: '',
  veiculoSelecionado: '',
  kmAtual: '',
  cidadeAbertura: '',
  inoperante: '',
  complementar: '',
  tipoOS: '1',
  padraoSelecionado: '',
  motoristaSelecionado: '',
};

const STEPS = [
  { title: '1 de 3: veículo', required: { tipoVeiculo: 'o tipo de veículo', veiculoSelecionado: 'o veículo' } },
  { title: '2 de 3: abertura', required: { kmAtual: 'o KM atual', cidadeAbertura: 'a cidade' } },
  { title: '3 de 3: padrão', required: { padraoSelecionado: 'o padrão da ordem' } },
];

const toOptions = (items, value, label) => items.map((item) => ({ value: String(item[value]), label: item[label] }));

async function loadOptions() {
  const [cities, templates, drivers] = await Promise.all([
    getList('tab_cidades.php', { action: 'getSelectOptions' }),
    getList('mov_os_especial.php'),
    getList('motoristas.php'),
  ]);
  return {
    cities: toOptions(cities, 'cid_codigo', 'cidade'),
    templates: toOptions(templates, 'oes_codigo', 'oes_nome'),
    drivers: toOptions(drivers, 'cad_codigo', 'cad_nome'),
  };
}

export function NewOrder({ navigation }) {
  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState(0);
  const { data: options, error, reload } = useLoad(loadOptions);
  const [vehicles, setVehicles] = useState(null);
  const [vehicleError, setVehicleError] = useState(null);
  const [search, setSearch] = useState('');
  const [submit, busy] = useSubmit();
  const set = (field) => (value) => setForm((previous) => ({ ...previous, [field]: value }));

  const { tipoVeiculo } = form;
  useEffect(() => {
    if (!tipoVeiculo) return undefined;
    let active = true;
    getList('veiculos.php', { tipoVeiculo }, { emptyWhenRefused: true }).then(
      (items) => active && setVehicles(toOptions(items, 'vei_codigo', 'veiculo_detalhes')),
      (failure) => active && setVehicleError(failure),
    );
    return () => {
      active = false;
    };
  }, [tipoVeiculo]);

  const chooseType = (value) => {
    setVehicles(null);
    setVehicleError(null);
    setForm((previous) => ({ ...previous, tipoVeiculo: value, veiculoSelecionado: '' }));
  };

  const needsDriver = form.padraoSelecionado === DRIVER_TEMPLATE;
  const checkStep = () => {
    const missing = Object.entries(STEPS[step].required).find(([field]) => !form[field]);
    if (missing) throw new Error(`Informe ${missing[1]}.`);
    if (step === 2 && needsDriver && !form.motoristaSelecionado) throw new Error('Informe o motorista.');
  };

  const advance = () =>
    submit(async () => {
      checkStep();
      if (step < STEPS.length - 1) {
        setStep(step + 1);
        return;
      }
      await send('insert_mov_os.php', { ...form, motoristaSelecionado: needsDriver ? form.motoristaSelecionado : '' });
      notify('Ordem de serviço aberta');
      navigation.goBack();
    });

  if (error && !options) return <LoadError error={error} onRetry={reload} />;
  if (!options) return <Loading />;

  const term = search.trim().toLowerCase();
  const matches = options.cities.filter((city) => city.label.toLowerCase().includes(term));
  const cities = matches.slice(0, MAX_CITIES);
  const chosen = options.cities.find((city) => city.value === form.cidadeAbertura);
  if (chosen && !cities.includes(chosen)) cities.unshift(chosen);

  return (
    <Screen>
      <Title>{`Etapa ${STEPS[step].title}`}</Title>

      {step === 0 && (
        <>
          <Select label="Tipo de veículo" value={tipoVeiculo} onChange={chooseType} options={VEHICLE_TYPES} />
          {vehicleError && <Note tone="danger">{`${vehicleError.message} Escolha o tipo de novo.`}</Note>}
          {tipoVeiculo && !vehicles && !vehicleError && <Note>Carregando veículos...</Note>}
          {tipoVeiculo && vehicles?.length === 0 && <Note>Nenhum veículo deste tipo.</Note>}
          {tipoVeiculo && vehicles?.length > 0 && <Select label="Veículo" value={form.veiculoSelecionado} onChange={set('veiculoSelecionado')} options={vehicles} />}
        </>
      )}

      {step === 1 && (
        <>
          <Field label="KM atual" value={form.kmAtual} onChangeText={(text) => set('kmAtual')(onlyDigits(text))} keyboardType="number-pad" />
          <Field
            label="Buscar cidade"
            value={search}
            onChangeText={setSearch}
            hint={matches.length > MAX_CITIES ? `Mostrando ${MAX_CITIES} de ${matches.length} cidades. Digite para filtrar.` : undefined}
          />
          <Select label="Cidade de abertura" value={form.cidadeAbertura} onChange={set('cidadeAbertura')} options={cities} />
          <Choice label="Veículo inoperante" value={form.inoperante} onChange={set('inoperante')} options={YES_NO} />
          <Choice label="Ordem complementar" value={form.complementar} onChange={set('complementar')} options={YES_NO} />
          <Choice label="Tipo de ordem" value={form.tipoOS} onChange={set('tipoOS')} options={ORDER_TYPES} />
        </>
      )}

      {step === 2 && (
        <>
          <Select label="Padrão da ordem" value={form.padraoSelecionado} onChange={set('padraoSelecionado')} options={options.templates} />
          {needsDriver && <Select label="Motorista" value={form.motoristaSelecionado} onChange={set('motoristaSelecionado')} options={options.drivers} />}
        </>
      )}

      <Button title={step === 2 ? 'Abrir ordem' : 'Avançar'} onPress={advance} busy={busy} />
      {step > 0 && <Button title="Voltar etapa" variant="secondary" onPress={() => setStep(step - 1)} disabled={busy} />}
    </Screen>
  );
}

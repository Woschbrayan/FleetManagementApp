import { Linking } from 'react-native';

import { getList } from '../api/client';
import { Button, Card, Info, ListScreen, Note, Title } from '../components/ui';
import { useLoad } from '../utils/hooks';

const load = () => getList('veiculos.php');

function mapUrl({ latitude, longitude }) {
  const [lat, lng] = [latitude, longitude].map((value) => Number.parseFloat(value));
  return Number.isFinite(lat) && Number.isFinite(lng) ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : null;
}

export function VehicleTracking() {
  const source = useLoad(load);
  return (
    <ListScreen
      source={source}
      keyOf={(vehicle) => vehicle.vei_codigo}
      empty="Nenhum veículo encontrado."
      renderItem={(vehicle) => {
        const url = mapUrl(vehicle);
        return (
          <Card>
            <Title>{vehicle.veiculo_detalhes}</Title>
            <Info label="Placa">{vehicle.vai_placa}</Info>
            {url ? <Button title="Ver no mapa" icon="location-outline" variant="secondary" onPress={() => Linking.openURL(url)} /> : <Note>Sem localização registrada.</Note>}
          </Card>
        );
      }}
    />
  );
}

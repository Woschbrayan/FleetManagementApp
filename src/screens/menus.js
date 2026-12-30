import { Info, MenuItem, Note, Screen, Title } from '../components/ui';
import { homeItems, orderItems } from '../domain/access';
import { useSession } from '../session';

const REPORTS = [
  { route: 'OrderStatusReport', title: 'Ordens de serviço', icon: 'construct-outline' },
  { route: 'IncidentReport', title: 'Registros de ocorrência', icon: 'warning-outline' },
  { route: 'QuoteReport', title: 'Orçamentos', icon: 'calculator-outline' },
  { route: 'ChecklistReport', title: 'Checklists', icon: 'checkbox-outline' },
  { route: 'PeopleReport', title: 'Usuários', icon: 'people-outline', params: { kind: 'user' } },
  { route: 'PeopleReport', title: 'Credenciados', icon: 'business-outline', params: { kind: 'cred' } },
  { route: 'VehicleReport', title: 'Veículos', icon: 'car-outline' },
];

const Menu = ({ navigation, items }) =>
  items.length ? (
    items.map((item) => <MenuItem key={item.title} title={item.title} icon={item.icon} onPress={() => navigation.navigate(item.route, item.params)} />)
  ) : (
    <Note>Seu nível de acesso não tem funções aqui. Fale com o administrador.</Note>
  );

export function Home({ navigation }) {
  const { user } = useSession();
  return (
    <Screen>
      <Title>{`Olá, ${user.name}`}</Title>
      <Info label="Acesso">{user.levelName}</Info>
      <Menu navigation={navigation} items={homeItems(user.level)} />
    </Screen>
  );
}

export function Orders({ navigation }) {
  const { user } = useSession();
  return (
    <Screen>
      <Menu navigation={navigation} items={orderItems(user.level)} />
    </Screen>
  );
}

export const Reports = ({ navigation }) => (
  <Screen>
    <Menu navigation={navigation} items={REPORTS} />
  </Screen>
);

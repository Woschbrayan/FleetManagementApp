import Ionicons from '@expo/vector-icons/Ionicons';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Pressable } from 'react-native';

import { ChecklistGroups, ChecklistHistory, ChecklistItems, ChecklistPhoto, ChecklistStart } from './screens/checklists';
import { IncidentReport, IncidentSignature, Incidents } from './screens/incidents';
import { Login } from './screens/Login';
import { Home, Orders, Reports } from './screens/menus';
import { NewOrder } from './screens/NewOrder';
import { ProviderChecklists, ProviderQuotes, QuoteItemForm, WorkshopChecklistForm } from './screens/providers';
import { ApprovalReview, QuoteApproval, QuoteDistribution, QuoteSignatures, Quotes, SelectProvider } from './screens/quotes';
import { ChecklistReport, OrderStatusList, OrderStatusReport, PeopleReport, QuoteReport, VehicleReport } from './screens/reports';
import { OrderChecklists, ServiceRequests } from './screens/requests';
import { VehicleTracking } from './screens/VehicleTracking';
import { useSession } from './session';
import { colors } from './theme';

const Stack = createStackNavigator();

const SCREENS = [
  ['Home', Home, 'Início'],
  ['Orders', Orders, 'Ordens de serviço'],
  ['Reports', Reports, 'Relatórios'],
  ['ChecklistGroups', ChecklistGroups, 'Checklist de veículos'],
  ['ChecklistStart', ChecklistStart, 'Novo checklist'],
  ['ChecklistItems', ChecklistItems, 'Itens do checklist'],
  ['ChecklistHistory', ChecklistHistory, 'Checklists feitos'],
  ['ChecklistPhoto', ChecklistPhoto, 'Adicionar foto'],
  ['VehicleTracking', VehicleTracking, 'Localização dos veículos'],
  ['Incidents', Incidents, 'Registros de ocorrência'],
  ['IncidentSignature', IncidentSignature, 'Assinar ocorrência'],
  ['NewOrder', NewOrder, 'Abrir ordem de serviço'],
  ['ServiceRequests', ServiceRequests, 'Solicitações'],
  ['QuoteDistribution', QuoteDistribution, 'Distribuição'],
  ['SelectProvider', SelectProvider, 'Novo orçamentista'],
  ['Quotes', Quotes, 'Orçamentos'],
  ['QuoteApproval', QuoteApproval, 'Avaliação'],
  ['ApprovalReview', ApprovalReview, 'Validar orçamento'],
  ['QuoteSignatures', QuoteSignatures, 'Assinaturas do orçamento'],
  ['OrderChecklists', OrderChecklists, 'Checklists das ordens'],
  ['ProviderQuotes', ProviderQuotes, 'Preencher orçamento'],
  ['QuoteItemForm', QuoteItemForm, 'Item do orçamento'],
  ['ProviderChecklists', ProviderChecklists, 'Preencher checklist'],
  ['WorkshopChecklistForm', WorkshopChecklistForm, 'Checklist da oficina'],
  ['OrderStatusReport', OrderStatusReport, 'Ordens por status'],
  ['OrderStatusList', OrderStatusList, 'Ordens de serviço'],
  ['IncidentReport', IncidentReport, 'Registros de ocorrência'],
  ['QuoteReport', QuoteReport, 'Orçamentos'],
  ['ChecklistReport', ChecklistReport, 'Checklists'],
  ['PeopleReport', PeopleReport, 'Usuários'],
  ['VehicleReport', VehicleReport, 'Veículos'],
];

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, text: colors.ink, primary: colors.ink } };

function SignOutButton() {
  const { signOut } = useSession();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Sair" hitSlop={12} onPress={signOut} style={{ paddingHorizontal: 16 }}>
      <Ionicons name="log-out-outline" size={24} color={colors.ink} />
    </Pressable>
  );
}

export function Navigation() {
  const { user } = useSession();
  return (
    <NavigationContainer theme={theme} documentTitle={{ formatter: (options) => options?.title ?? 'Gestão de frota' }}>
      <Stack.Navigator screenOptions={{ headerBackButtonDisplayMode: 'minimal', cardStyle: { flex: 1 } }}>
        {user ? (
          SCREENS.map(([name, component, title]) => (
            <Stack.Screen key={name} name={name} component={component} options={{ title, ...(name === 'Home' && { headerRight: () => <SignOutButton /> }) }} />
          ))
        ) : (
          <Stack.Screen name="Login" component={Login} options={{ headerShown: false, title: 'Entrar' }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

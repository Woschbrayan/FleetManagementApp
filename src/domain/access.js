/** Access level codes defined by the server. */
export const DRIVER = 252;

const APPROVERS = [223, 224, 225, 227, 228, 229, 800, 995, 997, 998];
const PROVIDERS = [250, 251];

const HOME_ITEMS = [
  { route: 'ChecklistGroups', title: 'Checklist de veículos', icon: 'checkbox-outline', levels: [999, 222, 252, 960, ...APPROVERS] },
  { route: 'Orders', title: 'Ordens de serviço', icon: 'construct-outline', levels: [999, 222, 960, ...APPROVERS, ...PROVIDERS] },
  { route: 'Incidents', title: 'Registros de ocorrência', icon: 'warning-outline', levels: [999, 222, 252, 960, ...APPROVERS] },
  { route: 'VehicleTracking', title: 'Localização dos veículos', icon: 'location-outline', levels: [999] },
  { route: 'Reports', title: 'Relatórios', icon: 'bar-chart-outline', levels: [999] },
];

const ORDER_ITEMS = [
  { route: 'NewOrder', title: 'Abrir ordem de serviço', icon: 'add-circle-outline', levels: [999, 960] },
  { route: 'ServiceRequests', title: 'Solicitações', icon: 'file-tray-outline', levels: [999, 960] },
  { route: 'QuoteDistribution', title: 'Distribuição', icon: 'git-branch-outline', levels: [999, 960] },
  { route: 'Quotes', title: 'Orçamentos', icon: 'calculator-outline', levels: [999, 222, 960] },
  { route: 'QuoteApproval', title: 'Avaliação', icon: 'shield-checkmark-outline', levels: [999, ...APPROVERS] },
  { route: 'OrderChecklists', title: 'Checklists das ordens', icon: 'list-outline', levels: [999, 222, ...APPROVERS] },
  { route: 'ProviderQuotes', title: 'Preencher orçamento', icon: 'create-outline', levels: PROVIDERS },
  { route: 'ProviderChecklists', title: 'Preencher checklist', icon: 'checkbox-outline', levels: PROVIDERS },
];

/** Highest quote, in BRL, that each level can approve alone. */
const APPROVAL_LIMITS = { 223: 10000, 224: 50000, 225: 5000, 227: 2000, 228: 10000, 229: 50000, 999: 99999999 };

const allowed = (items, level) => items.filter((item) => item.levels.includes(level));

export const homeItems = (level) => allowed(HOME_ITEMS, level);
export const orderItems = (level) => allowed(ORDER_ITEMS, level);
export const canApprove = (level, total) => total <= (APPROVAL_LIMITS[level] ?? -1);

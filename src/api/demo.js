/** In-memory server with made-up data. It never touches the network. */
const ACCOUNTS = {
  admin: { code: 1, name: 'Ana Martins', levels: [[999, 'Administrador']] },
  gestor: { code: 2, name: 'Bruno Costa', levels: [[227, 'Supervisor de frota'], [960, 'Gestão de frota']] },
  motorista: { code: 3, name: 'Carla Dias', levels: [[252, 'Motorista']] },
  oficina: { code: 4, name: 'Oficina Central', levels: [[251, 'Credenciado']] },
};

const VEHICLES = [
  { vei_codigo: 1, veiculo_detalhes: 'Fiat Strada 1.4 - DEM0A01', vai_placa: 'DEM0A01', vei_cor: 'Branca', vei_chassi: 'DEMO0000000000001', vei_renavam: '00000000001', latitude: '-25.4284', longitude: '-49.2733' },
  { vei_codigo: 2, veiculo_detalhes: 'VW Delivery 9.170 - DEM0B02', vai_placa: 'DEM0B02', vei_cor: 'Prata', vei_chassi: 'DEMO0000000000002', vei_renavam: '00000000002', latitude: '-25.5163', longitude: '-54.5854' },
  { vei_codigo: 3, veiculo_detalhes: 'Honda CG 160 - DEM0C03', vai_placa: 'DEM0C03', vei_cor: 'Vermelha', vei_chassi: 'DEMO0000000000003', vei_renavam: '00000000003', latitude: null, longitude: null },
];

const item = (id, type, name, quantity, unit) => ({
  id,
  oit_peca_servico: type,
  oit_descricao_item: name,
  oit_qtde_pecas_lancado: type === '1' ? String(quantity) : null,
  oit_vlr_uni_pecas_lancado: type === '1' ? String(unit) : null,
  oit_qtde_mao_de_obra_lancado: type === '2' ? String(quantity) : null,
  oit_vlr_uni_mao_de_obra_lancado: type === '2' ? String(unit) : null,
});

const quote = (code, status, items) => ({ orc_codigo: code, orc_status: status, orc_status_nome: 'Lançado', orc_encerrado: 'N', orc_responsavel_nome: 'Oficina Central', responsavel_nome: 'Oficina Central', itens: items });

function initialState() {
  return {
    nextId: 900,
    orders: [
      { os_codigo: 101, os_status: 'EO', os_status_nome: 'Em orçamentação', vehicle: 1, os_data_lancamento: '2026-01-12 08:30:00', os_obs: 'Freio com ruído ao parar.', orcamentos: [quote(501, 'LC', [item(1, '1', 'Pastilha de freio', 2, 145.5), item(2, '2', 'Troca de pastilhas', 1, 180)])], checklists: [] },
      { os_codigo: 102, os_status: 'FA', os_status_nome: 'Em avaliação', vehicle: 2, os_data_lancamento: '2026-01-14 14:05:00', os_obs: 'Revisão de 40 mil km.', orcamentos: [quote(502, 'LC', [item(3, '1', 'Kit de filtros', 1, 620), item(4, '2', 'Revisão completa', 4, 210)])], checklists: [{ chc_entrada: 'S', usuario_entrada_nome: 'Oficina Central', chc_data_entrada: '2026-01-14 15:00:00', chc_obs_entrada: 'Tanque pela metade.', e1: 'S', e2: 'N', e3: 'S', e4: 'S', e5: 'S' }] },
      { os_codigo: 103, os_status: 'RO', os_status_nome: 'Registro de ocorrência', vehicle: 3, os_data_lancamento: '2026-01-15 09:10:00', os_obs: 'Retrovisor quebrado no pátio.', orcamentos: [], checklists: [] },
    ],
    signatures: [],
    quoteSignatures: [],
    checklists: [{ id: 31, detalhes_veiculo: VEHICLES[0].veiculo_detalhes, avaliador_nome: 'Carla Dias', ava_data: '2026-01-10', ava_km: '40210', ava_data_troca_oleo: '2025-12-01', ava_obs: 'Pneu dianteiro gasto.', fotos: [], itens: [{ item: 'Pneus', status: 'NOK', obs: 'Trocar' }, { item: 'Faróis', status: 'OK' }] }],
    requests: [{ id: 71, idvistoria: 31, user_name: 'Carla Dias', veiculo_detalhes: VEHICLES[0].veiculo_detalhes, datainserido: '2026-01-10', observacao: 'Pneu dianteiro gasto.', status: 'lançado' }],
  };
}

let state = initialState();
export const resetDemo = () => {
  state = initialState();
};

const ok = (data) => ({ status: 'success', data });
const done = { success: true, status: 'success' };
const refuse = (message) => ({ success: false, status: 'error', message });
const sum = (items, type) => items.filter((i) => i.oit_peca_servico === type).reduce((total, i) => total + (type === '1' ? i.oit_qtde_pecas_lancado * i.oit_vlr_uni_pecas_lancado : i.oit_qtde_mao_de_obra_lancado * i.oit_vlr_uni_mao_de_obra_lancado), 0);

const viewOrder = (order) => ({
  ...order,
  veiculo_detalhes: VEHICLES.find((v) => v.vei_codigo === order.vehicle).veiculo_detalhes,
  veiculo_nome: VEHICLES.find((v) => v.vei_codigo === order.vehicle).veiculo_detalhes,
  responsavel_nome: 'Ana Martins',
  orcamentos: order.orcamentos.map((q) => ({ ...q, orc_vlr_total_pecas: sum(q.itens, '1').toFixed(2), orc_vlr_total_mao_de_obra: sum(q.itens, '2').toFixed(2) })),
});
const orders = (...statuses) => state.orders.filter((o) => !statuses.length || statuses.includes(o.os_status)).map(viewOrder);
const findOrder = (id) => state.orders.find((o) => o.os_codigo === Number(id));
const findQuote = (id) => state.orders.flatMap((o) => o.orcamentos).find((q) => q.orc_codigo === Number(id));
const people = (cred) => Object.entries(ACCOUNTS).filter(([key]) => (key === 'oficina') === cred).map(([key, a]) => ({ cad_codigo: a.code, cad_nome: a.name, cad_mail: `${key}@example.com`, cad_fone_1: '(00) 0000-0000', cad_cpf_cnpj: null, nome_nivel: a.levels[0][1] }));

const HANDLERS = {
  'verificar_versao.php': () => ({ status: 'success', latest_version: '0.0.0' }),
  'recover_password.php': () => done,
  'cad_usuario.php': (_, body) => {
    const account = ACCOUNTS[body.usu_login?.trim().toLowerCase()];
    if (!account) return refuse('Usuário ou senha inválidos.');
    const base = { cad_codigo: account.code, cad_nome: account.name };
    if (account.levels.length > 1) return { status: 'multi_access', ...base, niveis_acesso: account.levels.map(([ace_nivel_acesso, niv_nome]) => ({ ace_nivel_acesso, niv_nome })) };
    return { status: 'success', ...base, nivel_acesso: account.levels[0][0], nome_nivel: account.levels[0][1] };
  },
  'veiculos.php': () => ok(VEHICLES),
  'motoristas.php': () => ok([{ cad_codigo: 3, cad_nome: 'Carla Dias' }]),
  'tab_cidades.php': () => ok([{ cid_codigo: 1, cidade: 'Curitiba - PR' }, { cid_codigo: 2, cidade: 'Foz do Iguaçu - PR' }]),
  'mov_os_especial.php': () => ok([{ oes_codigo: 26, oes_nome: 'Padrão' }, { oes_codigo: 27, oes_nome: 'Multa de trânsito' }]),
  'insert_mov_os.php': (_, body) => {
    state.orders.unshift({ os_codigo: (state.nextId += 1), os_status: 'EO', os_status_nome: 'Em orçamentação', vehicle: Number(body.veiculoSelecionado), os_data_lancamento: '2026-01-16 10:00:00', os_obs: `Aberta com ${body.kmAtual} km.`, orcamentos: [], checklists: [] });
    return done;
  },
  'grupochecklist.php': () => ok([{ id: 1, nome: 'Veículos leves' }, { id: 2, nome: 'Caminhões' }]),
  'CheckItemsA.php': () => ok(['Pneus', 'Faróis', 'Extintor', 'Documentos'].map((nome, i) => ({ id: i + 1, nome }))),
  'submit_checklist.php': (_, { checklistData: c, itens }) => {
    state.checklists.unshift({ id: (state.nextId += 1), detalhes_veiculo: VEHICLES[Number(c.veiculoSelecionado) - 1].veiculo_detalhes, avaliador_nome: 'Você', ava_data: c.dataTrocaOleo, ava_km: c.km, ava_data_troca_oleo: c.dataTrocaOleo, ava_obs: c.observacoes, fotos: [], itens: itens.map((i) => ({ item: `Item ${i.id}`, status: i.status === 1 ? 'OK' : 'NOK' })) });
    return done;
  },
  'ConsultaChecklistScreen.php': ({ checklist_id: id }) => (id ? { status: 'success', fotos: state.checklists.find((c) => c.id === Number(id))?.fotos ?? [] } : { status: 'success', checklists: state.checklists.map(({ fotos, itens, ...c }) => c) }),
  'ItensChecklistApi.php': ({ idCheck }) => ({ status: 'success', items: state.checklists.find((c) => c.id === Number(idCheck))?.itens ?? [] }),
  'UploadFotoChecklist.php': () => done,
  'solicitacao.php': ({ acao, id }) => {
    if (!acao) return ok(state.requests);
    state.requests = state.requests.filter((r) => r.id !== Number(id));
    return done;
  },
  'distribuicao.php': () => orders('EO'),
  'inserirCotacao.php': ({ action }, body) => {
    if (!action) return { success: true, data: people(true) };
    findOrder(body.os).orcamentos.push(quote((state.nextId += 1), 'LC', []));
    return done;
  },
  'ordensSevico.php': ({ status }) => orders(...{ orcamentos: ['EO'], avaliacao: ['FA'], Ro: ['RO'] }[status]),
  'ordensSevicoCredenciado.php': () => orders('EO', 'FA'),
  'ordensSevicoCheck.php': () => orders('EO', 'FA'),
  'ordensSevicoCheckCred.php': () => orders('EO', 'FA'),
  'enviarAvaliacao.php': (_, body) => Object.assign(findOrder(body.os_codigo), { os_status: 'FA', os_status_nome: 'Em avaliação' }) && done,
  'reabreReplica.php': (_, body) => {
    const source = findQuote(body.orcamentoId);
    if (body.action === 'reabrir') source.orc_encerrado = 'N';
    else findOrder(body.osId).orcamentos.push({ ...quote((state.nextId += 1), 'LC', source.itens.map((i) => ({ ...i, id: (state.nextId += 1) }))) });
    return done;
  },
  'encerrarOrcamento.php': (_, body) => Object.assign(findQuote(body.orc_codigo), { orc_encerrado: 'S' }) && done,
  'saveItem.php': (_, body) => {
    const target = findQuote(body.mov_orcamento_orc_codigo).itens;
    const saved = item(body.id ?? (state.nextId += 1), body.oit_peca_servico, body.oit_descricao_item, body.oit_qtde, body.oit_vlr_unitario);
    const index = target.findIndex((i) => i.id === body.id);
    if (index < 0) target.push(saved);
    else target[index] = saved;
    return done;
  },
  'avaliacaOrc.php': (_, body) => {
    const approved = (body.acao ?? body.status) === 1;
    findQuote(body.orcCodigo).orc_status = approved ? 'AT' : 'RS';
    state.quoteSignatures.push({ id: (state.nextId += 1), quote: body.orcCodigo, responsavel_nome: 'Você', tipo_user_nome: 'Avaliador', data_assinatura: '2026-01-16 11:00:00', validacao: approved ? 1 : 2 });
    return { ...done, message: 'Avaliação registrada.' };
  },
  'signatures.php': ({ orcamento }) => ok(state.quoteSignatures.filter((s) => s.quote === Number(orcamento))),
  'alterar_os.php': (_, body) => Object.assign(findOrder(new URLSearchParams(body).get('os_codigo')), { os_status: 'EO', os_status_nome: 'Em orçamentação' }) && { error: false },
  'buscar_assinaturas.php': ({ registro }) => ({ data: state.signatures.filter((s) => s.order === Number(registro)) }),
  'regsitro_assinatura.php': (_, form) => {
    state.signatures.push({ id: (state.nextId += 1), order: Number(form.get('registro')), nome: form.get('name'), cpf: form.get('cpf'), observacao: form.get('description'), data: '2026-01-16 11:00:00', nivelacesso: Number(form.get('nivelacesso')) });
    return { message: 'ok' };
  },
  'saveChecklist.php': (_, body) => {
    const suffix = body.type === 'entrada' ? 'entrada' : 'saida';
    findOrder(body.osId).checklists.push({ [`chc_${suffix}`]: 'S', [`usuario_${suffix}_nome`]: body.nome, [`chc_data_${suffix}`]: body.dataAtual, [`chc_obs_${suffix}`]: body.observacao, ...body.items });
    return done;
  },
  'consultar_ordens.php': ({ status }) => ({ error: false, data: { RO: orders('RO'), orc: orders(), check: orders() }[status] ?? orders(status) }),
  'usuarios.php': ({ status }) => ({ error: false, data: people(status === 'cred') }),
};

export async function demoRequest(path, { query = {}, body } = {}) {
  const handler = HANDLERS[path];
  if (!handler) throw new Error(`Demo endpoint not found: ${path}`);
  const isJson = typeof body === 'string' && body.startsWith('{');
  return JSON.parse(JSON.stringify(handler(query, isJson ? JSON.parse(body) : body)));
}

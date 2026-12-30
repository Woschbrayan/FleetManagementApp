import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, View } from 'react-native';

import { get, isDemo, login, send } from '../api/client';
import { Button, Card, Field, Note, Screen, Title } from '../components/ui';
import { useSession } from '../session';
import { notify } from '../utils/dialogs';
import { isNewerVersion } from '../utils/format';
import { useSubmit } from '../utils/hooks';

const VERSION = Constants.expoConfig?.version ?? '1.0.0';
const STORE_URL = 'https://play.google.com/store/apps/details?id=com.brayanwosch.eloinfraestrutura';

export function Login() {
  const { signIn } = useSession();
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [choice, setChoice] = useState(null);
  const [update, setUpdate] = useState(null);
  const [submit, busy] = useSubmit();

  useEffect(() => {
    let active = true;
    // A failed version check must not keep people out of the app.
    get('verificar_versao.php')
      .then((data) => {
        if (active && data.status === 'success' && isNewerVersion(data.latest_version, VERSION)) {
          setUpdate({ message: data.message || `A versão ${data.latest_version} está disponível.`, required: Boolean(data.force_update) });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const enter = (account, level, levelName) =>
    signIn({ code: account.cad_codigo, name: account.cad_nome, level: Number(level), levelName });

  const handleLogin = () =>
    submit(async () => {
      if (!user.trim() || !password) throw new Error('Informe o usuário e a senha.');
      const data = await login(user.trim(), password);
      if (data.status === 'success') enter(data, data.nivel_acesso, data.nome_nivel);
      else if (data.status === 'multi_access') setChoice(data);
      else throw new Error(data.message || 'Usuário ou senha inválidos.');
    });

  const handleRecover = () =>
    submit(async () => {
      if (!user.trim()) throw new Error('Informe o usuário para recuperar a senha.');
      await send('recover_password.php', undefined, { query: { login: user.trim() }, method: 'GET' });
      notify('Pedido enviado', 'Confira o e-mail cadastrado para este usuário.');
    });

  return (
    <Screen>
      <View style={styles.brand}>
        <Image source={require('../../assets/icon.png')} style={styles.logo} accessibilityLabel="Logotipo" />
        <Title>Gestão de frota</Title>
      </View>

      {update && (
        <Card>
          <Title>Atualização disponível</Title>
          <Note>{update.message}</Note>
          {Platform.OS === 'android' && <Button title="Atualizar" icon="download-outline" onPress={() => Linking.openURL(STORE_URL)} />}
          {!update.required && <Button title="Agora não" variant="secondary" onPress={() => setUpdate(null)} />}
        </Card>
      )}

      {choice ? (
        <Card>
          <Title>Escolha o nível de acesso</Title>
          {choice.niveis_acesso.map((level) => (
            <Button
              key={level.ace_nivel_acesso}
              title={level.niv_nome || `Nível ${level.ace_nivel_acesso}`}
              onPress={() => enter(choice, level.ace_nivel_acesso, level.niv_nome)}
            />
          ))}
          <Button title="Voltar" variant="secondary" onPress={() => setChoice(null)} />
        </Card>
      ) : (
        <Card>
          <Field label="Usuário" value={user} onChangeText={setUser} autoCapitalize="none" autoCorrect={false} autoComplete="username" />
          <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry={!visible} autoCapitalize="none" autoComplete="password" onSubmitEditing={handleLogin} />
          <Button title={visible ? 'Ocultar senha' : 'Mostrar senha'} icon={visible ? 'eye-off-outline' : 'eye-outline'} variant="secondary" onPress={() => setVisible(!visible)} />
          <Button title="Entrar" onPress={handleLogin} busy={busy} disabled={update?.required} />
          <Button title="Recuperar senha" variant="secondary" onPress={handleRecover} disabled={busy || update?.required} />
        </Card>
      )}

      {isDemo && <Note>Demonstração com dados fictícios. Usuários: admin, gestor, motorista ou oficina, com qualquer senha.</Note>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: 8, paddingTop: 48 },
  logo: { width: 112, height: 112, borderRadius: 20 },
});

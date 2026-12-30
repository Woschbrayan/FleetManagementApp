import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { notify } from './dialogs';

const OPTIONS = { mediaTypes: ['images'], quality: 0.7 };

export async function pickPhoto(source) {
  const camera = source === 'camera';
  if (camera) {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      notify('Câmera bloqueada', 'Libere a câmera para este app nos ajustes do aparelho.');
      return null;
    }
  }
  const result = await (camera ? ImagePicker.launchCameraAsync(OPTIONS) : ImagePicker.launchImageLibraryAsync(OPTIONS));
  return result.canceled ? null : result.assets[0];
}

export async function appendPhoto(form, field, photo) {
  const name = `foto_${Date.now()}.jpg`;
  if (Platform.OS === 'web') form.append(field, await (await fetch(photo.uri)).blob(), name);
  else form.append(field, { uri: photo.uri, name, type: photo.mimeType ?? 'image/jpeg' });
}

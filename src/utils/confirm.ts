import { Alert, Platform } from 'react-native';

/** Alert.alert does nothing on react-native-web, so the browser's confirm is used there. */
export function confirm(title: string, message: string, confirmLabel = 'Apagar'): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

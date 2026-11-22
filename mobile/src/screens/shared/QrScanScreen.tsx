import { useState } from 'react';
import { View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import type { RootStackParamList } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/theme';
import { AppText, Button, Screen, Spinner } from '../../components/ui';
import { ScreenHeader } from '../../components/Header';

export function QrScanScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  if (!permission) {
    return (
      <Screen>
        <ScreenHeader title="Scan QR code" onBack={() => navigation.goBack()} />
        <Spinner label="Loading camera..." />
      </Screen>
    );
  }

  if (!permission.granted) {
    return (
      <Screen>
        <ScreenHeader title="Scan QR code" onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
          <Ionicons name="camera-outline" size={48} color={colors.textMuted} />
          <AppText variant="body" color={colors.textMuted} style={{ textAlign: 'center', marginTop: spacing.md }}>
            Camera permission is needed to scan QR codes.
          </AppText>
          <Button label="Grant permission" onPress={() => void requestPermission()} style={{ marginTop: spacing.md }} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title="Scan QR code" onBack={() => navigation.goBack()} />
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : (result) => {
          setScanned(true);
          const data = result.data;
          const match = data.match(/jeep:(.+)/);
          if (match?.[1]) {
            navigation.navigate('JeepInfo', { jeepneyId: match[1] });
          } else {
            setScanned(false);
          }
        }}
      />
    </Screen>
  );
}

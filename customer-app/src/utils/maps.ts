import { Linking, Platform } from 'react-native';

import type { Clinic } from '@/types';

/** Opens Google Maps turn-by-turn directions to a clinic (app if installed, else web). */
export function openMaps(clinic: Clinic) {
  const web = `https://www.google.com/maps/dir/?api=1&destination=${clinic.lat},${clinic.lng}`;
  const url = Platform.OS === 'ios' ? `comgooglemaps://?daddr=${clinic.lat},${clinic.lng}&directionsmode=driving` : web;
  Linking.openURL(url).catch(() => Linking.openURL(web));
}

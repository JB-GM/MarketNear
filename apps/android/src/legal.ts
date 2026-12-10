import Constants from 'expo-constants';
import { Linking } from 'react-native';
import { legalUrl, type LegalDoc } from './legal-text';
export { reviewCountLabel, starsLabel } from './legal-text';

export function openLegal(doc: LegalDoc) {
  void Linking.openURL(legalUrl(doc, String(Constants.expoConfig?.extra?.apiOrigin ?? ''))).catch(() => {});
}

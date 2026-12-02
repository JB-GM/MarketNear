import { Image } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

export type NavigationIconName = 'explore' | 'listings' | 'chat' | 'profile';
const logo: ImageSourcePropType = require('../assets/brand-v1/logo.png');
const icons: Record<NavigationIconName, ImageSourcePropType> = {
  explore: require('../assets/brand-v1/explore.png'),
  listings: require('../assets/brand-v1/listings.png'),
  chat: require('../assets/brand-v1/chat.png'),
  profile: require('../assets/brand-v1/profile.png'),
};
export function BrandMark({ size = 46 }: { size?: number }) {
  return <Image source={logo} resizeMode="contain" accessible={false} style={{ width: size, height: size }}/>;
}
export function NavigationIcon({ name, selected }: { name: NavigationIconName; selected: boolean }) {
  return <Image source={icons[name]} resizeMode="contain" accessible={false} style={{ width: 36, height: 36, opacity: selected ? 1 : .7 }}/>;
}

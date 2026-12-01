/**
 * Brand and demo imagery for the customer app (cropped from the URJA design mockup).
 * Replace these files with real photography before launch.
 */
import type { ImageSourcePropType } from 'react-native';

export const brandImages = {
  logo: require('../../assets/images/logo.png'),
  logoSmall: require('../../assets/images/logo_small.png'),
  couple: require('../../assets/images/couple.png'),
  bannerDoctor: require('../../assets/images/banner_doctor.png'),
  promoBottles: require('../../assets/images/promo_bottles.png'),
  user: require('../../assets/images/user_rahul.png'),
} as const;

const doctorPhotos: Record<string, ImageSourcePropType> = {
  d1: require('../../assets/images/dr_vaibhav.png'),
  d2: require('../../assets/images/dr_rohit.png'),
  d4: require('../../assets/images/dr_meera.png'),
  d6: require('../../assets/images/dr_sneha.png'),
};

const doctorHeroes: Record<string, ImageSourcePropType> = {
  d1: require('../../assets/images/doctor_hero.png'),
};

const bottles: ImageSourcePropType[] = [
  require('../../assets/images/prod_1.png'),
  require('../../assets/images/prod_2.png'),
  require('../../assets/images/prod_3.png'),
  require('../../assets/images/prod_4.png'),
];

export function doctorPhoto(id: string): ImageSourcePropType | undefined {
  return doctorPhotos[id];
}

/** Large header photo for a doctor profile; falls back to the round photo. */
export function doctorHero(id: string): ImageSourcePropType | undefined {
  return doctorHeroes[id] ?? doctorPhotos[id];
}

/** Every product gets a bottle shot; ids cycle through the four mockup bottles. */
export function productImage(id: string): ImageSourcePropType {
  const n = Number(id.replace(/\D/g, '')) || 1;
  return bottles[(n - 1) % bottles.length];
}

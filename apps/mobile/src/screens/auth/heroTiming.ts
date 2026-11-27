import { Easing } from "react-native-reanimated";

/** Sheet önce kayar: giriş yelpazesi o büyük ölçüde göründükten sonra yükselir */
export const LOGIN_HERO_START = 260;
export const LOGIN_HERO_EASE = { duration: 620, easing: Easing.out(Easing.cubic) };

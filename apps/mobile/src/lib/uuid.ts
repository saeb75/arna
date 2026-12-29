import { uuid } from "expo-modules-core";

/** Rastgele UUID v4 — native üreteç (yeni paket gerekmez) */
export const newId = (): string => uuid.v4();

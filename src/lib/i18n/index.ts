import type { Locale } from "@/types";
import { enDictionary } from "./en";
import { faDictionary } from "./fa";

export function getDictionary(locale: Locale) {
  return locale === "fa" ? faDictionary : enDictionary;
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return locale === "fa" ? "rtl" : "ltr";
}

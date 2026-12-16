declare module "arabic-persian-reshaper" {
  export const PersianShaper: {
    convertArabic(input: string): string;
    convertArabicBack(input: string): string;
  };
  export const ArabicShaper: {
    convertArabic(input: string): string;
    convertArabicBack(input: string): string;
  };
}

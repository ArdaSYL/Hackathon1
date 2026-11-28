/** Single place to rename the product (docs/SPEC.md §1). */
export const brand = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Birlikte",
  tagline: "Akran öğrenme ve YZ destekli değerlendirme",
} as const;

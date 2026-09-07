/**
 * Central registry of the studio's real product photography.
 * Every product, category and collection image resolves through here,
 * so asset paths live in exactly one place.
 */

import tulips from "@/assets/Handmade tulips.jpeg"
import hibiscus from "@/assets/Hibiscus.jpeg"
import lilies from "@/assets/Lilies.jpeg"
import bouquetSpiderman from "@/assets/Bouquet/Custom made spider man bouquet.jpeg"
import bouquetSunflowerDouble from "@/assets/Bouquet/Double sunflower bouquet.jpeg"
import bouquetLili from "@/assets/Bouquet/lili bouquet.jpeg"
import bouquetRose from "@/assets/Bouquet/rose bouquet.jpeg"
import bouquetSunflowerSingle from "@/assets/Bouquet/Single sunflower bouquet.jpeg"
import bouquetSunflowerSingleAlt from "@/assets/Bouquet/Single_sunflower bouquet.jpeg"
import potOne from "@/assets/Handmade flower pot/WhatsApp Image 2026-09-07 at 1.03.14 AM (1).jpeg"
import potOneAlt from "@/assets/Handmade flower pot/WhatsApp Image 2026-09-07 at 1.03.14 AM.jpeg"
import potTwo from "@/assets/Handmade flower pot/WhatsApp Image 2026-09-07 at 1.03.15 AM (1).jpeg"
import potTwoAlt from "@/assets/Handmade flower pot/WhatsApp Image 2026-09-07 at 1.03.15 AM.jpeg"
import hairBun from "@/assets/Handmade hairbun/WhatsApp Image 2026-09-07 at 1.02.12 AM.jpeg"
import hairBunAlt from "@/assets/Handmade hairbun/WhatsApp Image 2026-09-07 at 1.02.13 AM (1).jpeg"
import hairBunTwo from "@/assets/Handmade hairbun/WhatsApp Image 2026-09-07 at 1.02.13 AM.jpeg"

export const IMAGES = {
  tulips,
  hibiscus,
  lilies,
  bouquetSpiderman,
  bouquetSunflowerDouble,
  bouquetLili,
  bouquetRose,
  bouquetSunflowerSingle,
  bouquetSunflowerSingleAlt,
  potOne,
  potOneAlt,
  potTwo,
  potTwoAlt,
  hairBun,
  hairBunAlt,
  hairBunTwo,
} as const

import type { NavigationConfig } from "./schema"

export const navigationConfig: NavigationConfig = {
  headerLinks: [
    { label: "Produkty", href: "/produkty" },
    { label: "Kategorie", href: "/kategorie" },
    { label: "Koszyk", href: "/koszyk" },
    { label: "Konto", href: "/konto" },
  ],
  footerColumns: [
    {
      title: "Sklep",
      links: [
        { label: "Wszystkie produkty", href: "/produkty" },
        { label: "Kategorie", href: "/kategorie" },
        { label: "Koszyk", href: "/koszyk" },
        { label: "Zamówienie", href: "/checkout" },
      ],
    },
    {
      title: "Konto klienta",
      links: [
        { label: "Logowanie i rejestracja", href: "/konto" },
        { label: "Historia zamówień", href: "/konto#zamowienia" },
        { label: "Zapisane adresy", href: "/konto#adresy" },
      ],
    },
  ],
  legalLinks: [
    { label: "Regulamin", href: "/informacje/regulamin" },
    { label: "Polityka prywatności", href: "/informacje/prywatnosc" },
    { label: "Dostawa i płatności", href: "/informacje/dostawa" },
  ],
}

# Custom Medusa v2 Modules

W tym katalogu dodawaj własne moduły domenowe specyficzne dla klienta (np. integracje ERP, fakturowanie Fakturownia/inFakt, programy lojalnościowe, paczkomaty).

Każdy moduł powinien korzystać z `model` oraz `MedusaService` z `@medusajs/framework/utils` i być rejestrowany w `apps/backend/medusa-config.ts`.

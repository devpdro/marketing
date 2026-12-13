# Arquitetura do Marketing

O projeto é separado em duas aplicações independentes:

- `frontend`: Next.js com páginas, apresentação, dados e factories.
- `backend`: Laravel com API HTTP e domínios de negócio.

## Primeiro domínio

`Onboarding` concentra o processo de transformar a primeira conversa com um
cliente em um contexto revisável para a estratégia de marketing.

As regras de negócio serão adicionadas em `backend/app/Domain/Onboarding`.
O frontend deve consumir a API por meio de `frontend/src/data/services` e
manter componentes de interface em `frontend/src/presentation`.

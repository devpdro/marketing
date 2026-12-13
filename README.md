# Marketing

Base local para a plataforma de onboarding de clientes de marketing.

## Aplicações

- `frontend`: Next.js. Execute `npm run dev` dentro dessa pasta. O comando inicia o túnel PostgreSQL, a API Laravel e a interface em http://127.0.0.1:3011.
- `backend`: Laravel, API local em http://127.0.0.1:8011/api.

O endpoint de verificação local da API é `GET /api/health`.

Clientes usam PostgreSQL no banco `marketing`, com o usuário `marketing_app`, acessado por túnel SSH local na porta 55432. Credenciais ficam somente em `backend/.env`; a chave e destino do túnel ficam em `frontend/.env.local`. A interface não recebe credenciais do banco ou da API.

O banco possui `users` e `sessions` (estrutura padrão do Laravel). A tabela `users` inclui `role` (`admin` ou `operator`), `is_active` e `last_login_at`. A tela `/login` cria contas e autentica por e-mail e senha; após entrar, abre `/clientes`. A sessão do Laravel fica em cookie HttpOnly e as rotas internas e de clientes exigem usuário ativo. Não há senha ou token de acesso no navegador via `localStorage`.

Por segurança, o cadastro direto pela tela só é liberado nos ambientes `local` e `testing`. Antes de publicar para outras pessoas, defina uma regra de admissão de novos usuários (por exemplo, código de acesso ou aprovação administrativa). Contas criadas pela tela recebem `operator`; não há promoção automática para `admin`. A recuperação de senha, o convite por e-mail e permissões detalhadas ainda não foram implementados. Para produção, configure HTTPS e `SESSION_SECURE_COOKIE=true`.

O onboarding salva contexto, revisão manual e confirmação. IA e leitura automática de sites ainda não estão conectadas. Rascunhos antigos do navegador são importados por UUID, sem sobrescrever registros existentes e sem apagar a cópia local.

Para novas migrações: com o túnel ativo, execute `php artisan migrate` em `backend`. Os testes de onboarding e autenticação usam PostgreSQL e transações revertidas; não use `migrate:fresh` nem `RefreshDatabase` contra o banco compartilhado.

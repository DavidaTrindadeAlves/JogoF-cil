# Bola na Rede

Aplicação web mobile-first em React, TypeScript e Vite. Autenticação e persistência de produto usam Supabase; o frontend não cria usuários, partidas ou estatísticas de demonstração.

## Conectar o Supabase

1. Crie um projeto Supabase.
2. No SQL Editor do projeto, execute [`supabase/schema.sql`](./supabase/schema.sql). O script cria perfis ligados a `auth.users`, peladas, participantes, equipes, eventos, políticas RLS, operações de inscrição protegidas e views de placar/estatísticas.
3. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os valores de **Project URL** e **anon/public key** do Supabase. Nunca coloque a `service_role` key no frontend.
4. Em **Authentication → URL Configuration**, configure o endereço do site e inclua `http://localhost:5173/reset-password` entre os Redirect URLs. Ative a confirmação de e-mail conforme a política do projeto.
5. Instale e execute:

   ```powershell
   npm install
   npm run dev
   ```

O cliente Supabase cuida da persistência e renovação da sessão. Sem as variáveis de ambiente, as telas de autenticação informam que o backend está desconectado e as chamadas de dados retornam um erro explícito, sem gravar dados importantes em `localStorage`.

## Estrutura

- `src/auth/`: estado e restauração da sessão.
- `src/services/authService.ts`: cadastro, login, logout, recuperação de senha e perfil.
- `src/services/gameService.ts`: descoberta, criação/edição, inscrições, participantes, times, convites e eventos.
- `src/pages/`: autenticação e fluxos da plataforma.
- `src/types/database.ts`: contratos TypeScript do modelo Supabase.
- `supabase/schema.sql`: tabelas, validações, RPCs, RLS, placar, estatísticas e publicação Realtime.

## Fluxos implementados

- Cadastro, login, logout, recuperação e atualização de senha; rotas `/app` protegidas.
- Descoberta pública sem login; detalhes públicos e convites privados por link.
- Criação/edição/cancelamento de peladas públicas ou privadas.
- Inscrição sem duplicidade, aprovação do organizador e lista de espera com controle concorrente de vagas no banco.
- Aba **Minhas Peladas**, perfil e estatísticas derivadas dos eventos.
- Gerenciamento de participantes e equipes; placar, eventos e timeline atualizados por Supabase Realtime.

## Dependências externas restantes

As funcionalidades de conta e dados só ficam operacionais depois de configurar um projeto Supabase, executar o schema e definir URLs de autenticação. E-mail de recuperação/confirmação depende do provedor de e-mail configurado no Supabase. Realtime depende de o projeto permitir a publicação `supabase_realtime`; o schema tenta incluir as tabelas necessárias quando essa publicação existe.

As estatísticas são calculadas pelos eventos registrados. Não há integração de pagamentos, notificações push ou cobrança automática nesta implementação.

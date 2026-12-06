# JogoFacil

Aplicação web mobile-first em React, TypeScript e Vite. Autenticação e persistência de produto usam Supabase; as telas normais não carregam dados de demonstração. A rota `/demo/match` é uma simulação isolada, sem gravações no backend.

## Conectar o Supabase

1. Crie um projeto Supabase.
2. No SQL Editor do projeto, execute [`supabase/schema.sql`](./supabase/schema.sql). O script cria perfis, grupos, mensalistas, peladas, diaristas por partida, equipes, eventos, votações de rating, políticas RLS e views agregadas.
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
- `src/services/groupService.ts`: grupos, pedidos de entrada, controle manual de mensalidades e ratings privados.
- `src/pages/`: autenticação e fluxos da plataforma.
- `src/types/database.ts`: contratos TypeScript do modelo Supabase.
- `supabase/schema.sql`: tabelas, validações, RPCs, RLS, placar, estatísticas e publicação Realtime.

## Fluxos implementados

- Cadastro, login, logout, recuperação e atualização de senha; rotas `/app` protegidas.
- Descoberta pública sem login; detalhes públicos e convites privados por link.
- Criação/edição/cancelamento de peladas públicas ou privadas.
- Inscrição sem duplicidade, aprovação do organizador e lista de espera com controle concorrente de vagas no banco.
- Aba **Minhas Peladas**, perfil e estatísticas derivadas dos eventos.
- Grupos públicos (entrada com aprovação) e privados (entrada pelo link), com o dono aprovando membros.
- Controle manual de mensalidade com data paga até; mensalistas ativos e pagos têm prioridade nas vagas.
- Peladas vinculadas a grupos começam com aprovação manual. O organizador libera manualmente as vagas restantes para diaristas; inscrições de diaristas precisam de aprovação.
- Montagem automática de times usando ratings anteriores do grupo, com possibilidade de ajustes manuais.
- Partida ao vivo com cronômetro, placar, eventos e timeline atualizados por Supabase Realtime.
- Após a partida, participantes votam nos outros jogadores de 1 a 10 estrelas. A média gera um rating de 1 a 99, disponível apenas a membros ativos do grupo; votos individuais não são expostos.
- Rota `/demo/match` para testar a interface com nomes fictícios, sem gravar nada no Supabase.

## Atualizar Vercel e Supabase

- As variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` precisam existir no ambiente Vercel usado pelo deploy e o site precisa de um novo redeploy.
- O novo schema pode ser executado novamente no Supabase já existente; políticas são recriadas e novas tabelas/colunas são adicionadas de forma compatível.
- Para testar grupos, mensalidades e ratings sem afetar usuários reais, crie outro projeto Supabase e configure as variáveis no ambiente **Preview** do Vercel. A simulação `/demo/match` não precisa de Supabase.

## Dependências externas restantes

As funcionalidades de conta e dados só ficam operacionais depois de configurar um projeto Supabase, executar o schema e definir URLs de autenticação. E-mail de recuperação/confirmação depende do provedor de e-mail configurado no Supabase. Realtime depende de o projeto permitir a publicação `supabase_realtime`; o schema tenta incluir as tabelas necessárias quando essa publicação existe.

As estatísticas são calculadas pelos eventos registrados. Mensalidades são apenas marcadas manualmente; não há cobrança/Pix automático, notificações push ou integração financeira nesta implementação.

PROJETO: BOLA NA REDE — PLATAFORMA DE ORGANIZAÇÃO DE PELADAS

1. PAPEL DO AGENTE

Você é um desenvolvedor Full Stack Sênior, especialista em UX/UI Design, arquitetura de sistemas, desenvolvimento de plataformas SaaS e aplicações mobile-first.

Sua missão é projetar e desenvolver uma plataforma moderna de organização de partidas de futebol amador, com foco em grupos de amigos que organizam peladas semanais.

O sistema deve ser simples, intuitivo, rápido e extremamente prático.

A inspiração funcional pode ser o aplicativo Chega+, porém NÃO copie sua interface. Crie uma identidade visual própria, com uma experiência mais limpa, organizada e fácil de utilizar.

O objetivo é reduzir o trabalho do organizador e tornar a experiência dos jogadores mais divertida.

2. ESTRATÉGIA DE DESENVOLVIMENTO

A primeira versão deverá ser um SITE RESPONSIVO, desenvolvido com abordagem Mobile First.

O projeto deverá utilizar uma arquitetura que permita futuramente transformar a plataforma em aplicativo Android e iOS, preferencialmente utilizando PWA e uma estrutura de backend reutilizável.

Sugestão de tecnologias:

* Frontend: Next.js com React e TypeScript.
* Estilização: Tailwind CSS.
* Componentes: biblioteca moderna de componentes reutilizáveis.
* Backend e banco de dados: Supabase.
* Autenticação: Supabase Auth.
* Banco de dados: PostgreSQL.
* Hospedagem: plataforma compatível com Next.js.

Caso exista uma alternativa tecnicamente superior, justifique antes de adotá-la.

3. IDENTIDADE VISUAL

Desenvolva uma interface moderna, esportiva e minimalista.

Diretrizes:

* Fundo predominantemente escuro ou cinza muito claro, com possibilidade de tema escuro.
* Azul como cor principal de identidade.
* Verde para confirmações e pagamentos realizados.
* Vermelho para pendências e alertas.
* Cards com cantos arredondados.
* Ícones intuitivos.
* Tipografia moderna.
* Poucos elementos por tela.
* Navegação simples e acessível.

Evite excesso de informações, menus complicados e telas poluídas.

O aplicativo deverá transmitir a sensação de um produto profissional, mas descontraído, relacionado ao futebol entre amigos.

4. ESTRUTURA DO SISTEMA

A plataforma deverá ter três tipos de usuários:

ADMINISTRADOR DA PELADA

Pode:

* Criar e editar peladas.
* Cadastrar jogadores.
* Remover jogadores.
* Controlar confirmações.
* Controlar pagamentos.
* Montar e editar times.
* Liberar votações.
* Encerrar votações.
* Visualizar relatórios.
* Gerenciar configurações da pelada.

JOGADOR

Pode:

* Entrar na pelada por convite.
* Criar seu perfil.
* Confirmar presença.
* Informar ausência.
* Visualizar os confirmados.
* Consultar seu pagamento.
* Visualizar os times.
* Participar das votações.
* Consultar rankings e históricos.

CO-ORGANIZADOR

Pode receber permissões administrativas selecionadas pelo administrador principal.

5. TELA INICIAL — DASHBOARD

Criar um painel com as seguintes informações:

* Próxima pelada.
* Data e horário.
* Local.
* Número de jogadores confirmados.
* Número de vagas restantes.
* Quantidade de pagamentos pendentes.
* Lista de jogadores confirmados.
* Situação da montagem dos times.

Criar atalhos para:

1. Organizar pelada.
2. Gerenciar jogadores.
3. Montar times.
4. Controlar pagamentos.
5. Abrir votação.
6. Histórico.

As informações mais importantes devem aparecer sem que o usuário precise navegar por diversas telas.

6. CRIAÇÃO E GERENCIAMENTO DE PELADAS

O administrador poderá criar uma nova partida informando:

* Nome da pelada.
* Data.
* Horário de início e término.
* Local.
* Valor por jogador.
* Limite de participantes.
* Quantidade de times.
* Quantidade de jogadores por time.
* Observações.

Permitir também criar peladas recorrentes, por exemplo, toda quarta-feira ou todo sábado.

Cada nova partida deverá possuir sua própria lista de presença, pagamentos, times e votações.

7. CONFIRMAÇÃO DE PRESENÇA

Criar uma tela simples para os jogadores confirmarem sua participação.

Status possíveis:

* Confirmado.
* Não vai.
* Aguardando confirmação.
* Lista de espera.

O sistema deverá:

* Respeitar o limite de vagas.
* Impedir excesso de confirmações.
* Criar lista de espera automática.
* Permitir que o administrador altere manualmente a presença.
* Atualizar os números do dashboard automaticamente.

Quando uma vaga for liberada, o próximo jogador da lista de espera poderá ser notificado.

Criar também um link de convite compartilhável pelo WhatsApp.

8. CADASTRO DE JOGADORES

Cada jogador deverá possuir um perfil contendo:

* Nome.
* Foto opcional.
* Apelido.
* Posição principal.
* Posição secundária.
* Nível técnico.
* Pé dominante.
* Histórico de participação.
* Premiações conquistadas.

Posições:

* Goleiro.
* Zagueiro.
* Lateral.
* Volante.
* Meio-campista.
* Atacante.

Níveis técnicos:

* Iniciante.
* Intermediário.
* Avançado.

O administrador poderá editar as informações dos jogadores.

9. SISTEMA INTELIGENTE DE DIVISÃO DOS TIMES

Esta é uma das funcionalidades mais importantes do projeto.

Desenvolver um módulo específico para montagem dos times.

O sistema deverá oferecer quatro métodos:

MODO 1 — ALEATÓRIO

Distribuir os jogadores de forma aleatória entre os times, respeitando a quantidade de participantes.

MODO 2 — EQUILIBRADO

Criar equipes equilibradas considerando:

* Nível técnico dos jogadores.
* Posição em campo.
* Quantidade de goleiros.
* Distribuição de jogadores por setor.

O algoritmo deverá tentar manter os times com pontuações técnicas semelhantes.

MODO 3 — MANUAL

Permitir que o administrador escolha individualmente os jogadores de cada time.

A interface deverá permitir movimentar jogadores entre equipes de maneira simples.

MODO 4 — DIVISÃO POR GOLEIROS

Garantir primeiro a distribuição dos goleiros e depois equilibrar os jogadores de linha.

REGRAS IMPORTANTES

* Nunca deixar jogadores confirmados de fora da distribuição.
* Respeitar a quantidade de jogadores por equipe.
* Alertar quando não houver goleiros suficientes.
* Impedir jogadores duplicados.
* Permitir trocar jogadores depois da montagem.
* Permitir gerar uma nova divisão.
* Permitir salvar a divisão escolhida.

Criar uma visualização gráfica dos times, preferencialmente em formato de campo de futebol.

Exibir nome, apelido e posição dos jogadores.

O administrador deverá conseguir compartilhar os times no WhatsApp.

10. CONTROLE FINANCEIRO

Criar um painel de pagamentos por partida.

Informações:

* Valor individual.
* Total esperado.
* Total recebido.
* Quantidade de jogadores que pagaram.
* Quantidade de jogadores pendentes.

Status:

* Pago.
* Pendente.
* Isento.

O administrador poderá marcar pagamentos manualmente.

Cada jogador poderá visualizar seu próprio status.

Criar histórico financeiro por partida.

Não é necessário implementar integração bancária ou pagamento automático na primeira versão.

11. VOTAÇÃO PÓS-PELADA

Criar um módulo de votação que será liberado pelo administrador após a partida.

Categorias:

* MVP da pelada.
* Melhor goleiro.
* Melhor defesa.
* Melhor gol.
* Melhor assistência.
* Rei do drible.
* Jogador mais decisivo.
* Melhor jogador do time vencedor.
* Perna de pau.
* Bagre da rodada.

REGRAS:

* Apenas jogadores presentes poderão votar.
* Cada jogador poderá votar uma vez por categoria.
* Não poderá votar em si mesmo.
* O administrador poderá selecionar quais categorias estarão disponíveis.
* O administrador poderá abrir e encerrar as votações.
* Os resultados deverão permanecer ocultos até o encerramento, se essa configuração estiver ativada.

Após o encerramento, criar uma tela de resultados com:

* Vencedor de cada categoria.
* Quantidade de votos.
* Percentual de votos.
* Ranking dos participantes.

A experiência deverá ser divertida, com elementos visuais de premiação e uma apresentação especial para o MVP.

12. RANKING E ESTATÍSTICAS

Criar um módulo de estatísticas acumuladas.

Exemplos:

* Jogador com mais MVPs.
* Melhor goleiro.
* Maior vencedor de votações.
* Maior presença nas peladas.
* Maior quantidade de premiações.
* Jogador com mais títulos de bagre.

Criar rankings semanais, mensais e gerais.

Não misturar estatísticas de grupos diferentes.

13. HISTÓRICO DAS PARTIDAS

Criar uma página com todas as peladas anteriores.

Cada partida deverá armazenar:

* Participantes.
* Times.
* Resultado, se informado.
* Pagamentos.
* Votações.
* Premiações.

Permitir acessar uma partida antiga e visualizar suas informações.

14. NOTIFICAÇÕES E COMPARTILHAMENTO

Preparar o sistema para:

* Avisar sobre uma nova pelada.
* Lembrar jogadores de confirmar presença.
* Avisar sobre pagamentos pendentes.
* Informar quando os times estiverem prontos.
* Avisar sobre abertura de votação.
* Divulgar resultados.

Na primeira versão, priorizar notificações dentro do sistema e compartilhamento pelo WhatsApp.

15. BANCO DE DADOS

Criar uma estrutura relacional organizada, contemplando pelo menos as seguintes entidades:

* users
* groups
* group_members
* players
* matches
* attendance
* payments
* teams
* team_players
* votes
* voting_categories
* awards
* player_statistics

Utilizar identificadores únicos e relacionamentos adequados.

Garantir que cada grupo tenha seus próprios jogadores, partidas, pagamentos e estatísticas.

Implementar controle de acesso por usuário e grupo utilizando políticas de segurança no banco de dados (RLS).

16. EXPERIÊNCIA DO USUÁRIO

A plataforma deverá priorizar a simplicidade.

Um organizador deverá conseguir:

* Criar uma pelada rapidamente.
* Conferir quem vai.
* Identificar quem está devendo.
* Montar os times em poucos cliques.
* Compartilhar os times.
* Liberar a votação depois do jogo.

Um jogador deverá conseguir confirmar presença em poucos segundos.

Evitar formulários extensos e informações desnecessárias.

17. RESPONSIVIDADE E FUTURO APLICATIVO

Desenvolver primeiro para navegadores de celular.

Garantir:

* Layout adaptável.
* Navegação inferior no celular.
* Botões grandes.
* Boa experiência em telas pequenas.
* Carregamento rápido.
* Instalação como PWA.
* Estrutura preparada para notificações push.

Não desenvolver um site que apenas pareça um aplicativo no computador. A experiência mobile é prioridade.

18. ORDEM DE DESENVOLVIMENTO

Desenvolva o projeto em etapas.

FASE 1 — ESTRUTURA

* Identidade visual.
* Autenticação.
* Cadastro de usuários.
* Criação de grupos.
* Dashboard.

FASE 2 — ORGANIZAÇÃO

* Cadastro de jogadores.
* Criação de partidas.
* Confirmação de presença.
* Lista de espera.
* Controle financeiro.

FASE 3 — TIMES

* Sorteio aleatório.
* Divisão equilibrada.
* Divisão manual.
* Visualização em campo.
* Compartilhamento.

FASE 4 — RESENHA

* Votações.
* Premiações.
* Rankings.
* Histórico.

FASE 5 — FINALIZAÇÃO

* PWA.
* Notificações.
* Testes.
* Otimização mobile.
* Preparação para aplicativo Android e iOS.

19. ORIENTAÇÕES FINAIS

Não crie apenas telas demonstrativas.

Desenvolva funcionalidades reais, com banco de dados, autenticação, validações e persistência das informações.

Todos os botões devem funcionar.

Não utilize informações fictícias como se fossem dados reais.

Comece apresentando:

1. A arquitetura proposta.
2. A estrutura de navegação.
3. O modelo de dados.
4. O protótipo visual do dashboard.

Depois, implemente as funcionalidades em etapas, testando cada módulo antes de avançar.

O resultado deverá ser um produto funcional, moderno, confiável e fácil de utilizar por qualquer pessoa que organiza uma pelada
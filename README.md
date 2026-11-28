# Digao Motoboys

Plataforma web de gestão de entregas com contas de empresa e motoboy.

## Stack

- Vite para compilar as páginas.
- Netlify Identity para cadastro, login, sessão e recuperação de senha.
- Netlify Functions para a API autenticada.
- Netlify Database (Postgres) para perfis e entregas.

## Deploy

O projeto está configurado em netlify.toml:

- Build command: npm run build
- Publish directory: dist
- Functions: netlify/functions

Conecte o repositório GitHub ao projeto Netlify e faça o primeiro deploy. A presença de @netlify/database inicia o provisionamento do banco no deploy; o recurso consome créditos Netlify conforme o uso e depende de um plano compatível.

## Configuração obrigatória no painel Netlify

1. Abra Project configuration → Identity e habilite Netlify Identity.
2. Em Registration, permita cadastro aberto para que empresas e motoboys possam criar contas.
3. Mantenha a confirmação de e-mail habilitada.
4. Configure o endereço de retorno do site para a URL pública correta.
5. Faça um deploy depois de habilitar Identity e de adicionar as configurações.

A proteção SSO do projeto não pode bloquear o site inteiro: empresas e motoboys externos precisam conseguir abrir a página pública e autenticar suas próprias contas. A autenticação da aplicação é feita pelo Identity.

## Contas e permissões

- O cadastro define o perfil como empresa ou motoboy.
- A função de evento Identity atribui a role em app_metadata e cria o perfil no banco.
- Empresas consultam e alteram somente entregas que pertencem à sua conta.
- Motoboys consultam somente entregas atribuídas ao próprio perfil e podem iniciar/concluir essas entregas.
- Senhas não são armazenadas no banco da aplicação nem no localStorage.

## Rotas da API

- GET /api/me: perfil autenticado.
- GET /api/couriers: lista de motoboys para empresas.
- GET /api/deliveries: entregas visíveis ao perfil autenticado.
- POST /api/deliveries: criação de entrega por empresa.
- PATCH /api/deliveries/:id: atualização de status com validação de propriedade.

## Limitações da primeira versão

- Ainda não há vínculo/convite de motoboy por empresa; a lista mostra motoboys cadastrados na plataforma.
- Não há painel administrativo para aprovar contas.
- O backend e as migrações precisam ser implantados e testados em um deploy real antes de uso operacional.
- Não use dados reais de clientes até concluir os testes de autenticação, permissões e banco em ambiente de teste.

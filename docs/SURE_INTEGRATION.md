# Integracao Sure — Finance App

Esta branch inicia a integracao do Finance App com uma instalacao multiusuario do Sure.

## Arquitetura

- Expo/React Native mantem a interface e a sessao do Supabase Auth.
- Supabase Edge Functions validam o JWT do usuario e fazem a comunicacao com o Sure.
- O Sure e a fonte oficial de contas e transacoes.
- O Supabase continua armazenando perfil e dados auxiliares.
- Cada usuario do Finance App conecta uma API Key propria do Sure.
- A instalacao do Sure e compartilhada, mas os dados seguem o modelo de usuarios/familias do Sure.

**Importante:** usuarios que pertencem a mesma familia no Sure podem ter acesso aos dados compartilhados dessa familia, conforme as permissoes do proprio Sure. Para isolamento individual, cada pessoa deve usar sua propria familia no Sure.

## Estado desta implementacao

Incluido nesta branch:

- Migracao SQL para armazenar conexoes individuais.
- RLS habilitado e acesso direto as credenciais bloqueado para clientes.
- Criptografia AES-256-GCM da API Key em Edge Functions.
- Endpoints de conexao, status, desconexao e proxy REST com allowlist.
- Cliente TypeScript e hook useSureConnection.

Ainda necessario antes de usar:

- Publicar o Sure no Render.
- Aplicar a migracao no projeto Supabase de teste.
- Configurar os secrets das Edge Functions.
- Fazer deploy das Edge Functions.
- Conectar uma API Key de teste com escopo read_write.
- Validar as respostas com a versao exata do Sure implantada.

A integracao nesta branch ainda nao substitui os servicos de contas e transacoes usados pelas telas atuais. Isso sera feito depois de validar os contratos reais da API e mapear os tipos do Finance App.

## 1. Implantar o Sure no Render

Use o repositorio oficial e a documentacao de hospedagem Docker do Sure:
- https://github.com/we-promise/sure
- https://github.com/we-promise/sure/blob/main/docs/hosting/docker.md
- https://render.com/docs/blueprint-spec

Crie os recursos necessarios conforme a documentacao da versao escolhida: servico web Rails, worker Sidekiq, PostgreSQL persistente e Redis/Key Value. Nao use um banco efemero para dados financeiros.

Configure HTTPS e um dominio estavel. Nao habilite cadastro publico durante o piloto; prefira convites enquanto valida o isolamento entre usuarios.

## 2. Secrets do Supabase

Configure estes secrets no projeto Supabase de teste:

- SURE_BASE_URL: URL HTTPS publica da instalacao Sure, sem barra final.
- SURE_CREDENTIAL_ENCRYPTION_KEY: chave aleatoria de 32 bytes codificada em Base64.

A chave de criptografia pode ser gerada localmente com:

    openssl rand -base64 32

O runtime Edge ja fornece SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY. Nunca coloque a service-role key, a chave de criptografia ou uma Sure API Key em variaveis EXPO_PUBLIC_*, no app mobile, no Git ou em logs.

## 3. Aplicar migracao e publicar funcoes

Com Supabase CLI instalado e o projeto de teste vinculado:

    supabase db push
    supabase functions deploy sure-connect
    supabase functions deploy sure-status
    supabase functions deploy sure-disconnect
    supabase functions deploy sure-api

Configure os secrets antes de testar as funcoes.

## 4. Criar API Key por usuario

Cada pessoa deve criar sua propria API Key no Sure com os escopos necessarios. Para a integracao completa de leitura e escrita, a chave precisa permitir read_write.

O app envia a chave apenas para sure-connect por HTTPS. A funcao testa GET /api/v1/accounts?page=1&per_page=1, criptografa a credencial e armazena o ciphertext. O app nunca recebe a chave de volta.

## 5. API suportada inicialmente

- GET /api/v1/accounts — listagem inicial (ate 100 por pagina).
- GET /api/v1/transactions — filtros e paginacao permitidos.
- GET /api/v1/transactions/:id
- POST /api/v1/transactions
- PATCH /api/v1/transactions/:id
- DELETE /api/v1/transactions/:id

O proxy aceita somente esses recursos e metodos. As escritas de transacoes devem seguir o schema do Sure, por exemplo { "transaction": { ... } }. O contrato deve ser conferido no OpenAPI da versao implantada antes de ligar as telas.

## 6. Teste de isolamento obrigatorio

Use duas contas de teste do Finance App, cada uma conectada a uma API Key diferente:

1. Conecte a API Key A e confirme que a consulta retorna apenas o escopo de dados de A.
2. Conecte a API Key B e confirme que a consulta retorna apenas o escopo de dados de B.
3. Tente chamar as Edge Functions sem sessao e com sessao de outro usuario.
4. Confirme que nenhuma API Key aparece em logs, respostas ou armazenamento local.
5. Teste conexao invalida, desconexao, falha do Sure e revogacao da API Key.

Nao use dados financeiros reais durante esse piloto.

## 7. Proxima etapa no frontend

Apos os testes, adaptar useAccounts e useTransactions para consumir sureService, converter os modelos Sure para os tipos de UI e remover os caminhos de escrita antigos do Supabase para essas entidades. Nao manter dois sistemas como fonte oficial dos mesmos dados.

# Supabase — Allexya Studio

## Projeto remoto
- Nome: `allexya-studio`
- Ref: `wfvwlmopnpqrrugdvsws`
- Região: São Paulo (`sa-east-1`)
- URL: `https://wfvwlmopnpqrrugdvsws.supabase.co`

## Estado
O schema inicial foi aplicado ao projeto remoto. Migrações registradas: `initial_allexya_studio_schema` e `tighten_rls_and_add_indexes`. O banco tem 21 tabelas, Row Level Security ativada, permissões de leitura anônima limitadas a colunas públicas e dois buckets: `site-public-media` e `site-private-media`.

O projeto contém 8 registros de projetos: Clara & Matteo (público) e 7 projetos secretos. Também contém os 7 universos e os 6 tropes confirmados de Clara & Matteo. Nenhum dos projetos está marcado como publicado; todos permanecem em desenvolvimento editorial.

## Criar o primeiro administrador
1. Abra o [painel do projeto Supabase](https://supabase.com/dashboard/project/wfvwlmopnpqrrugdvsws).
2. Vá em **Authentication → Users**.
3. Escolha **Add user → Create new user** e cadastre o e-mail que será usado no Allexya Studio. Defina a senha diretamente no Supabase; não a envie por chat.
4. Depois que o usuário existir, copie o UUID dele na lista de usuários.
5. No **SQL Editor**, execute o comando abaixo substituindo `UUID_DO_USUARIO` pelo UUID real:

```sql
insert into public.admin_users (user_id)
values ('UUID_DO_USUARIO'::uuid)
on conflict (user_id) do nothing;
```

A tabela `admin_users` é a lista de administradores autorizados. A função de verificação fica no schema não exposto `private`; não conceda acesso público a esse schema.

## Buckets de mídia
- `site-public-media`: bucket público. Envie para ele somente arquivos já aprovados para publicação.
- `site-private-media`: bucket privado, reservado para arquivos de trabalho e conteúdo secreto.

## Segurança e testes realizados
- RLS ativada em todas as 21 tabelas públicas.
- Papel `anon` vê apenas 1 projeto, 7 universos e os 6 tropes ligados ao projeto público.
- Campos internos como `working_title`, `official_synopsis` e metadados SEO não têm permissão de leitura anônima.
- Advisors de segurança: sem alertas após o ajuste das políticas.
- Índices de chaves estrangeiras criados; alertas de índices ainda não utilizados são informativos neste banco recém-criado e devem ser reavaliados quando houver tráfego.

## Importante
A interface do site e do Studio ainda não consome o banco remoto. O schema está provisionado, mas a integração do cliente Supabase, autenticação, sincronização e uploads será a etapa seguinte. Não exponha `service_role`/secret key em código de navegador. Use apenas a publishable key no cliente, com RLS ativa.

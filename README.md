# Allexya Oliveira — site + Allexya Studio

## Estado do projeto
- Front-end público: `index.html`, `styles.css`, `content.js`, `app.js`.
- Painel administrativo em protótipo: `studio.html`, `studio.css`, `studio.js`.
- Backend Supabase: projeto remoto criado e schema inicial aplicado.

## Supabase provisionado
- Projeto: `allexya-studio`
- Project ref: `wfvwlmopnpqrrugdvsws`
- Região: São Paulo (`sa-east-1`)
- URL: `https://wfvwlmopnpqrrugdvsws.supabase.co`
- Banco: PostgreSQL 17
- Migrações aplicadas: `initial_allexya_studio_schema` e `tighten_rls_and_add_indexes`.

O banco contém 21 tabelas com RLS, dados iniciais dos 8 projetos, 7 universos e 6 tropes confirmados para Clara & Matteo. Apenas Clara & Matteo está público; os outros 7 projetos permanecem secretos. O conteúdo privado e os campos internos não são concedidos ao papel anônimo.

## Como testar o projeto
1. Extraia a pasta `allexya-site`.
2. Publique os arquivos em um host estático (ou sirva a pasta por um servidor local). Para testar o login do Studio, não abra o HTML como `file://`; use um endereço HTTP/HTTPS.
3. Abra `index.html` para ver a versão pública atual.
4. Abra `studio.html` e entre com o e-mail e a senha criados em Supabase Auth.

## Allexya Studio — integração atual
- Login por e-mail e senha via Supabase Auth.
- Verificação adicional de autorização na tabela `public.admin_users`.
- Biblioteca, universos, projetos, tropes e personagens carregados do banco remoto.
- Edição de título de trabalho, estado do título, universo principal, status, visibilidade, apresentação, frase, descrição pública, tropes e destaque da Home.
- Alterações gravadas no Supabase com RLS; os projetos secretos só são consultados depois de autenticar como administradora.
- `supabase-config.js` contém somente a URL do projeto e a publishable key, que é própria para uso público no navegador.

A lista de personagens nesta primeira versão acrescenta nomes novos, mas ainda não oferece edição de fichas existentes nem remoção de personagens. O botão de importação de backup também permanece desativado para evitar sobrescrever dados sem uma rotina de validação.

## O que ainda falta antes da publicação
- O site público já consulta apenas projetos públicos, universos públicos e tropes confirmados no Supabase. Se a conexão falhar, mantém a apresentação estática de segurança.
- Uploads de capas e imagens ainda não foram conectados ao Supabase Storage.
- Newsletter e formulário de contato ainda não enviam dados a serviços externos.
- Faltam testes completos em hospedagem HTTPS, celular e fluxo de recuperação de senha.
- O Studio está integrado ao banco, mas deve ser validado com o login real da administradora antes de ser considerado pronto para produção.

## Próximos passos
1. Criar o usuário administrativo em Supabase Auth.
2. Autorizar o usuário em `public.admin_users` (bootstrap explicado em `supabase/README.md`).
3. Conectar o site público às consultas públicas do Supabase sem carregar projetos secretos.
4. Conectar uploads ao Storage e formulários públicos com validação e proteção anti-spam.
5. Testar o Studio e o site em hospedagem HTTPS, inclusive no celular.
6. Publicar quando os testes estiverem concluídos.

**Nunca coloque uma `service_role` ou secret key em HTML, JavaScript público, repositório ou arquivo enviado ao navegador.**

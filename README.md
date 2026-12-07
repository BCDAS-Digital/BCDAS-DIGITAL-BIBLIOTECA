# BCDAS Digital

Sistema Web desenvolvido para a Biblioteca Comunitária
Desembargador Amaral e Silva, localizada em Balneário
Camboriú, Santa Catarina.

O projeto foi desenvolvido como parte das atividades
de extensão do curso de Ciência da Computação da
Universidade do Vale do Itajaí (UNIVALI).

## 1. Sobre o projeto

O BCDAS Digital tem como objetivo ampliar a presença
digital da biblioteca, facilitar o acesso da comunidade
às informações institucionais e auxiliar na organização
e no gerenciamento do acervo bibliográfico.

A solução é composta por um site institucional de
acesso público e um ambiente administrativo destinado
aos responsáveis pelo gerenciamento do acervo.

O sistema foi desenvolvido considerando sua utilização
contínua pela instituição, permitindo a atualização
dos registros bibliográficos sem a necessidade de
alterações diretas no código-fonte.

## 2. Acesso ao sistema

Sistema em produção:

https://bcdas-digital.netlify.app/

Repositório do projeto:

https://github.com/BCDAS-Digital/BCDAS-DIGITAL-BIBLIOTECA

## 3. Funcionalidades

### 3.1. Área pública

- Apresentação institucional da biblioteca.
- Consulta ao acervo bibliográfico.
- Pesquisa de livros por título e autor.
- Filtragem de livros por categoria.
- Ordenação dos resultados.
- Visualização das informações bibliográficas.
- Visualização das capas dos livros.
- Divulgação dos projetos da instituição.
- Informações sobre doações.
- Disponibilização dos canais de contato.

### 3.2. Área administrativa

- Autenticação de administradores.
- Recuperação de senha.
- Cadastro de livros.
- Cadastro e associação de autores.
- Associação de categorias aos livros.
- Edição de informações bibliográficas.
- Envio e gerenciamento de capas.
- Validação de ISBN.
- Controle da quantidade de exemplares.
- Registro de entradas e saídas de exemplares.
- Histórico de movimentações.
- Histórico de alterações bibliográficas.
- Controle de versões das informações bibliográficas.
- Exportação de registros em formato CSV.

### 3.3. Limitações do escopo

O sistema não contempla funcionalidades de empréstimo,
devolução, reserva de livros ou cadastro de leitores.

As movimentações de exemplares correspondem às entradas,
retiradas definitivas e correções das quantidades
registradas no acervo.

## 4. Tecnologias utilizadas

| Tecnologia | Finalidade |
|------------|------------|
| HTML5 | Estruturação das páginas Web |
| CSS3 | Estilização e organização visual |
| JavaScript | Interatividade e lógica do frontend |
| Bootstrap | Componentes visuais e responsividade |
| PostgreSQL | Banco de dados relacional |
| Supabase | Infraestrutura de backend |
| Supabase Auth | Autenticação dos administradores |
| Supabase Storage | Armazenamento das capas |
| Supabase Data API | Comunicação com o banco de dados |
| PostgREST | Disponibilização de operações via API |
| Brevo | Serviço SMTP para recuperação de senha |
| Git | Controle de versões |
| GitHub | Armazenamento e colaboração no código |
| Netlify | Hospedagem e publicação do frontend |
| Google Search Console | Monitoramento da indexação |

## 5. Arquitetura do sistema

O projeto utiliza uma arquitetura cliente-servidor,
com separação entre frontend e backend.

O frontend é composto por arquivos estáticos HTML,
CSS e JavaScript, hospedados no Netlify.

O backend utiliza os serviços disponibilizados pelo
Supabase, incluindo banco de dados PostgreSQL,
autenticação, armazenamento de arquivos e APIs.

A comunicação entre o frontend e o backend ocorre
por meio da biblioteca JavaScript do Supabase,
utilizando requisições HTTPS.

Fluxo simplificado:

```text
Usuario
   |
   v
Frontend - Netlify
HTML / CSS / JavaScript / Bootstrap
   |
   | HTTPS / API
   v
Supabase
   |
   +-- PostgreSQL
   +-- Authentication
   +-- Storage
   +-- Data API / RPC
   |
   +-- SMTP Brevo
```

Não é necessário manter um servidor de aplicação
Node.js em execução para disponibilizar o frontend.

## 6. Estrutura do projeto

```text
BCDAS-DIGITAL-BIBLIOTECA/
|
|-- banco/
|   |-- schema.sql
|   |-- politicas.sql
|   |-- cadastro.sql
|   |-- consultas.sql
|   |-- storage.sql
|   |-- exemplares.sql
|   |-- gerenciamento.sql
|   |-- edicao.sql
|   |-- isbn.sql
|   |-- exportacao.sql
|   |-- seguranca.sql
|   |-- integridade.sql
|   |-- versionamento.sql
|   |-- auditoria.sql
|   |-- manutencao-capas.sql
|   |-- categorias.sql
|
|-- public/
|   |-- estilos/
|   |-- imagens/
|   |-- scripts/
|   |-- inicial.html
|   |-- acervo.html
|   |-- doacoes.html
|   |-- projetos.html
|   |-- contato.html
|   |-- login-acervo.html
|   |-- admin-acervo.html
|   |-- cadastro-livro.html
|   |-- gerenciar-acervo.html
|   |-- movimentacoes-acervo.html
|   |-- recuperar-senha.html
|   |-- navbar.html
|   |-- footer.html
|   |-- carousel.html
|   |-- robots.txt
|   |-- sitemap.xml
|   |-- sitemap.txt
|   |-- _headers
|   |-- _redirects
|
|-- .gitignore
|-- wrangler.jsonc
|-- README.md
```

A pasta `public` contém os arquivos responsáveis
pela interface Web.

A pasta `banco` contém os scripts SQL utilizados
na implementação e evolução do banco de dados.

O arquivo `wrangler.jsonc` corresponde à configuração
da hospedagem anteriormente utilizada no Cloudflare
Workers.

## 7. Requisitos para execução local

Para executar o frontend localmente, recomenda-se:

- Git.
- Visual Studio Code.
- Extensão Live Server.
- Navegador Web atualizado.
- Conexão com a Internet.

Links:

- Git: https://git-scm.com/
- Visual Studio Code: https://code.visualstudio.com/
- Live Server:
  https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer

Não é necessário instalar dependências utilizando
npm para executar a versão estática do frontend.

## 8. Instalação e execução local

### 8.1. Clonar o repositório

Abra um terminal e execute:

```bash
git clone https://github.com/BCDAS-Digital/BCDAS-DIGITAL-BIBLIOTECA.git
```

Acesse a pasta do projeto:

```bash
cd BCDAS-DIGITAL-BIBLIOTECA
```

Caso o Visual Studio Code esteja disponível no PATH,
execute:

```bash
code .
```

Também é possível baixar o projeto diretamente
pelo GitHub utilizando a opção Code > Download ZIP.

### 8.2. Executar com Live Server

1. Abra o Visual Studio Code.
2. Abra a pasta `public` como pasta de trabalho.
3. Instale a extensão Live Server.
4. Localize o arquivo `inicial.html`.
5. Clique com o botão direito sobre o arquivo.
6. Selecione Open with Live Server.

O sistema deverá ser disponibilizado em um endereço
semelhante a:

```text
http://127.0.0.1:5500/inicial.html
```

A porta poderá variar conforme a configuração
do ambiente local.

Não se recomenda abrir os arquivos diretamente
pelo protocolo file://, pois o sistema utiliza
requisições para carregar componentes e se
comunicar com serviços externos.

### 8.3. Comunicação com o banco de dados

O projeto possui uma configuração de conexão
com o Supabase no arquivo:

```text
public/scripts/supabase-config.js
```

A execução local do frontend, sem modificar esse
arquivo, continuará utilizando o projeto Supabase
configurado no sistema.

Isso permite consultar o catálogo público sem
a necessidade de criar um novo banco de dados.

ATENÇÃO: operações administrativas realizadas
com uma conta autorizada poderão modificar os
dados reais da biblioteca.

Para testes de cadastro, edição e movimentação,
recomenda-se utilizar um ambiente Supabase
independente do ambiente de produção.

## 9. Configuração de um ambiente independente

Esta seção destina-se aos responsáveis pela
instalação de uma nova instância do sistema.

### 9.1. Criar um projeto Supabase

1. Acesse https://supabase.com/.
2. Crie uma conta ou utilize uma conta existente.
3. Crie um novo projeto.
4. Configure as credenciais privadas do projeto.
5. Acesse o SQL Editor.

### 9.2. Configurar o frontend

No painel do Supabase, localize a URL do projeto
e sua chave pública Publishable.

Abra o arquivo:

```text
public/scripts/supabase-config.js
```

Configure os valores do novo ambiente:

```javascript
const supabaseUrl = "URL_DO_NOVO_PROJETO";

const supabaseKey = "CHAVE_PUBLICA_DO_NOVO_PROJETO";

const supabaseClient = window.supabase.createClient(
    supabaseUrl,
    supabaseKey
);
```

A chave utilizada pelo frontend deve ser uma
chave pública Publishable ou anon.

Nunca utilize chaves privadas secret ou
service_role no frontend.

### 9.3. Configurar o banco de dados

Os scripts necessários para estruturar e evoluir
o banco de dados encontram-se na pasta `banco`.

A sequência sugerida de instalação é:

| Ordem | Arquivo | Finalidade |
|-------|---------|------------|
| 01 | schema.sql | Criação das tabelas iniciais |
| 02 | politicas.sql | Autorização e políticas RLS |
| 03 | storage.sql | Políticas de armazenamento |
| 04 | cadastro.sql | Cadastro completo de livros |
| 05 | consultas.sql | Consultas ao acervo |
| 06 | exemplares.sql | Controle de exemplares |
| 07 | gerenciamento.sql | Gerenciamento e movimentações |
| 08 | edicao.sql | Edição bibliográfica |
| 09 | isbn.sql | Tratamento e consulta de ISBN |
| 10 | exportacao.sql | Exportação de registros |
| 11 | seguranca.sql | Restrições de acesso direto |
| 12 | integridade.sql | Validação e integridade dos dados |
| 13 | versionamento.sql | Controle de versões |
| 14 | auditoria.sql | Histórico de edições |
| 15 | manutencao-capas.sql | Proteção das capas |
| 16 | categorias.sql | Estrutura relacional de categorias |

Os scripts representam etapas incrementais de
desenvolvimento do banco de dados.

A sequência apresentada deve ser validada em um
projeto Supabase novo e vazio antes de ser utilizada
como procedimento definitivo de instalação.

Não execute todos os scripts novamente no banco
de produção, pois alguns comandos criam ou
modificam estruturas que já podem existir.

A estrutura auxiliar criada por categorias.sql
não representa, isoladamente, a implementação
completa do suporte a múltiplas categorias.

### 9.4. Configurar o armazenamento de capas

No painel do Supabase, acesse Storage e crie
um bucket com as seguintes configurações:

| Configuração | Valor |
|--------------|-------|
| Nome | capas-livros |
| Visibilidade | Público |
| Limite por arquivo | 2 MB |
| Formatos | JPEG, PNG e WebP |

O bucket é público para permitir a visualização
das capas no catálogo bibliográfico.

O envio e a remoção de arquivos devem permanecer
restritos pelas políticas de segurança.

### 9.5. Configurar o primeiro administrador

A criação de administradores deve ser realizada
por uma pessoa autorizada, utilizando o painel
do Supabase.

1. Acesse Authentication > Users.
2. Crie o usuário administrativo autorizado.
3. Copie o UUID do usuário criado.
4. Acesse o SQL Editor.
5. Associe o usuário à tabela de administradores.

Exemplo:

```sql
INSERT INTO public.administradores (
    usuario_id,
    nome,
    ativo
)
VALUES (
    'UUID_DO_USUARIO',
    'NOME_DO_ADMINISTRADOR',
    TRUE
);
```

Substitua os valores de exemplo pelas informações
do usuário autorizado.

A existência de uma conta no Supabase Auth não
concede automaticamente acesso administrativo.

O usuário também deve possuir um registro ativo
na tabela `administradores`.

### 9.6. Configurar a autenticação

No painel do Supabase, acesse:

Authentication > URL Configuration

Configure a Site URL de acordo com o ambiente
utilizado.

Para desenvolvimento local, autorize:

```text
http://127.0.0.1:5500/recuperar-senha.html
http://localhost:5500/recuperar-senha.html
```

Para o ambiente de produção atual, autorize:

```text
https://bcdas-digital.netlify.app/recuperar-senha
https://bcdas-digital.netlify.app/recuperar-senha.html
```

Caso seja utilizado outro domínio, substitua os
endereços pelos correspondentes ao novo ambiente.

Recomenda-se desabilitar o cadastro público de
usuários e restringir a criação de administradores
aos responsáveis autorizados pela instituição.

### 9.7. Configurar o envio de e-mails

A recuperação de senha utiliza o Supabase Auth,
integrado a um serviço SMTP da Brevo.

Para configurar o envio:

1. Crie uma conta na Brevo.
2. Configure um remetente autorizado.
3. Gere uma credencial SMTP.
4. Acesse as configurações de SMTP do Supabase.
5. Informe os dados fornecidos pela Brevo.

Configuração de referência:

| Campo | Valor |
|-------|-------|
| Servidor SMTP | smtp-relay.brevo.com |
| Porta | 587 |
| Usuário | Usuário SMTP fornecido pela Brevo |
| Senha | Chave SMTP privada |

As credenciais SMTP devem permanecer exclusivamente
nas configurações privadas do serviço.

Não armazene essas informações no GitHub ou nos
arquivos JavaScript do frontend.

## 10. Banco de dados

O banco de dados utiliza o PostgreSQL e possui
estruturas destinadas ao armazenamento e
relacionamento das informações bibliográficas.

| Tabela | Finalidade |
|--------|------------|
| livros | Informações bibliográficas |
| autores | Cadastro de autores |
| categorias | Classificação das obras |
| livros_autores | Associação entre livros e autores |
| livros_categorias | Estrutura auxiliar de associação de categorias |
| administradores | Controle dos usuários administrativos |
| movimentacoes_exemplares | Histórico de entradas e saídas |
| historico_edicoes_livros | Auditoria das alterações bibliográficas |

O banco também utiliza:

- Chaves primárias e estrangeiras.
- Restrições de integridade.
- Índices para consultas.
- Funções SQL.
- Procedimentos acessados via RPC.
- Políticas Row Level Security (RLS).
- Controle de versões bibliográficas.
- Validação de informações.
- Registro de operações administrativas.

## 11. Segurança

O sistema utiliza recursos de segurança no frontend
e, principalmente, no backend.

Entre os mecanismos implementados, destacam-se:

- Autenticação por meio do Supabase Auth.
- Verificação de permissões administrativas.
- Políticas Row Level Security.
- Restrições de acesso direto às tabelas.
- Validação das operações administrativas.
- Controle de integridade dos registros.
- Histórico de movimentações e alterações.
- Controle de concorrência nas edições.
- Restrições de envio e exclusão de capas.
- Comunicação por HTTPS no ambiente de produção.

O repositório possui código-fonte público, mas isso
não concede acesso administrativo ao banco de dados.

Os dados destinados à consulta pública podem ser
acessados conforme as permissões configuradas.

Os dados administrativos e as operações de escrita
devem permanecer restritos aos usuários autorizados.

As políticas do banco de dados devem ser revisadas
periodicamente pelos responsáveis pela manutenção.

## 12. Hospedagem e implantação

### 12.1. Frontend

O frontend encontra-se hospedado no Netlify.

A hospedagem está integrada ao repositório GitHub,
permitindo a publicação de novas versões a partir
das alterações enviadas à branch main.

Configurações utilizadas:

| Campo | Valor |
|-------|-------|
| Production branch | main |
| Base directory | Não configurado |
| Build command | Não configurado |
| Publish directory | public |

O sistema não necessita de uma etapa de compilação,
pois utiliza arquivos estáticos.

### 12.2. Backend

O backend encontra-se hospedado no Supabase,
responsável pelo banco de dados, autenticação,
armazenamento de arquivos e disponibilização
das APIs utilizadas pelo frontend.

### 12.3. Publicação de atualizações

Para enviar alterações ao repositório:

```bash
git status
git add CAMINHO_DO_ARQUIVO
git commit -m "Descricao da alteracao"
git push origin main
```

Com a publicação automática habilitada, o Netlify
identificará o novo commit e iniciará um deploy.

Antes do envio, revise os arquivos modificados
para evitar a publicação de informações privadas
ou alterações não relacionadas à atualização.

Após o deploy, verifique se o sistema permanece
funcionando corretamente.

## 13. Utilização do sistema

### 13.1. Consulta pública

A consulta pública pode ser realizada sem a
necessidade de cadastro ou autenticação.

Acesse:

https://bcdas-digital.netlify.app/acervo

O visitante poderá pesquisar livros, utilizar
os filtros disponíveis e visualizar as informações
bibliográficas cadastradas.

### 13.2. Administração do acervo

O ambiente administrativo pode ser acessado em:

https://bcdas-digital.netlify.app/login-acervo

O acesso é destinado exclusivamente aos usuários
autorizados pela instituição.

Após realizar a autenticação, o administrador
poderá cadastrar livros, editar informações,
gerenciar exemplares, consultar movimentações
e exportar registros.

As credenciais administrativas não são
disponibilizadas neste documento.

## 14. Otimização para mecanismos de busca

O sistema possui configurações destinadas a
facilitar sua descoberta por mecanismos de busca.

Entre os recursos utilizados, estão:

- Títulos e descrições das páginas.
- Metadados Open Graph.
- URLs canônicas.
- Arquivo robots.txt.
- Sitemap XML.
- Sitemap TXT.
- Google Search Console.
- Diretivas de não indexação nas páginas
  administrativas.

O processamento do sitemap e a indexação das
páginas são realizados pelos mecanismos de busca,
não sendo garantidos pela hospedagem.

## 15. Manutenção e continuidade

Para garantir a continuidade do sistema,
recomenda-se:

- Manter as informações institucionais atualizadas.
- Revisar periodicamente as contas administrativas.
- Desativar contas que não necessitem de acesso.
- Monitorar a disponibilidade dos serviços.
- Realizar backups periódicos do banco de dados.
- Realizar backups dos arquivos armazenados.
- Validar os procedimentos de restauração.
- Revisar as políticas de segurança.
- Testar alterações antes da publicação.
- Manter a documentação técnica atualizada.

A administração cotidiana do acervo pode ser
realizada pelo painel administrativo, sem a
necessidade de modificar o código-fonte.

Alterações estruturais e atividades de manutenção
técnica devem ser realizadas por profissionais
ou responsáveis devidamente autorizados.

## 16. Instituição beneficiada

Biblioteca Comunitária Desembargador Amaral e Silva.

Localização: Balneário Camboriú, Santa Catarina, Brasil.

O sistema foi desenvolvido com a finalidade de
contribuir para a organização do acervo,
a divulgação das atividades institucionais e
o acesso da comunidade às informações da biblioteca.

## 17. Acesso rápido

- [Sistema Web em produção](https://bcdas-digital.netlify.app/)
- [Repositório do projeto](https://github.com/BCDAS-Digital/BCDAS-DIGITAL-BIBLIOTECA)
- [Instalação e execução local](#8-instalação-e-execução-local)
- [Evidências em vídeo](https://drive.google.com/file/d/1vniJVAK2QBr1S2spiOCxTAWi4DSHB9uO/view?usp=sharing)
- [Divulgação do projeto](https://www.linkedin.com/feed/update/urn:li:activity:7535451522101440512/)

## 18. Equipe de desenvolvimento

- Rodrigo Lunardon Moraes
- Paulo Ricardo Delai
- Eduardo de Carvalho Ramos

## 19. Informações acadêmicas

Instituição de ensino:
Universidade do Vale do Itajaí (UNIVALI).

Curso:
Ciência da Computação.

Professor:
Jhonatan Alves.

Projeto:
BCDAS Digital.

Ano:
2026.

## 19. Direitos de utilização

O projeto foi desenvolvido para atender às
necessidades da Biblioteca Comunitária
Desembargador Amaral e Silva, no contexto
das atividades acadêmicas de extensão.

A disponibilidade pública do código-fonte não
implica autorização irrestrita de utilização
das imagens, marcas, logotipos e demais materiais
pertencentes à instituição ou a terceiros.

As condições de distribuição e licenciamento
do código deverão ser definidas pelos responsáveis
pelo projeto e pela instituição beneficiada.

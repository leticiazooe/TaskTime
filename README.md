# TaskTime

> Aplicação web em Flask para registro de horas, tarefas, categorias e acompanhamento de atividades em uma base SQLite local.

## Sobre o projeto

O **TaskTime** é uma evolução web do conceito de controle de atividades e tempo. O projeto utiliza Flask e SQLite para organizar usuários, lançamentos de horas, tarefas e categorias, oferecendo páginas de administração e uma estrutura inicial para relatórios e indicadores.

O código atual deve ser tratado como **protótipo em desenvolvimento**: algumas rotas ainda possuem lógica incompleta e existem configurações de segurança que precisam ser substituídas antes de qualquer uso real.

## Funcionalidades identificadas

- aplicação web baseada em Flask;
- banco de dados SQLite criado automaticamente;
- cadastro estrutural de usuários;
- cadastro de lançamentos de horas;
- cálculo de tempo decorrido;
- cadastro de tarefas/lembretes;
- prioridade e prazo para tarefas;
- categorias personalizadas com cor;
- páginas para relatórios;
- área administrativa;
- gerenciamento de usuários;
- gerenciamento de categorias;
- página para configuração de fábricas/departamentos;
- estrutura de rotas API para operações administrativas;
- filtros Jinja personalizados;
- dados iniciais de demonstração para testes locais.

## Modelo de dados

A aplicação cria inicialmente quatro estruturas principais:

```text
usuarios
   ├── identificação
   ├── e-mail
   ├── registro
   ├── fábrica
   └── departamento

lancamentos
   ├── início / fim
   ├── observação
   ├── categoria
   ├── tempo decorrido
   └── usuário

tarefas
   ├── descrição
   ├── categoria
   ├── status
   ├── prioridade
   └── prazo

categorias
   ├── nome
   └── cor
```

## Arquitetura

```text
Navegador
    ↓
Flask / Jinja
    ↓
Rotas web + API
    ↓
SQLite
```

## Tecnologias

- Python
- Flask
- Jinja2
- SQLite
- HTML
- CSS
- JavaScript

## Execução local

Requisitos:

- Python 3;
- Flask.

Crie um ambiente virtual e instale o Flask:

```bash
python -m venv .venv
```

No Windows:

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip install flask
```

Execute o arquivo principal da aplicação Flask presente no repositório.

Na primeira execução, o banco `taskflow.db` pode ser criado automaticamente pela aplicação.

## Estado atual e limitações

A revisão do código mostra que o projeto ainda possui pontos de protótipo, incluindo:

- fluxo de login ainda incompleto;
- algumas páginas com lógica provisória;
- uso temporário de um usuário fixo em determinadas consultas;
- dados demonstrativos inseridos no banco inicial;
- SQLite local como persistência;
- ausência de uma camada completa de autenticação e autorização.

Esses pontos são documentados para diferenciar claramente o que já existe do que ainda precisa evoluir.

## Segurança — atenção antes de produção

A implementação atual **não deve ser utilizada em produção sem revisão de segurança**.

Entre os pontos que precisam ser corrigidos:

- mover a chave secreta do Flask para variável de ambiente;
- nunca armazenar senhas em texto puro;
- utilizar hash de senha apropriado, como Werkzeug/Argon2/bcrypt;
- implementar sessões e autenticação reais;
- aplicar autorização por usuário/perfil nas rotas;
- remover contas e credenciais demonstrativas do processo de inicialização;
- validar entradas das APIs;
- definir proteção CSRF quando aplicável;
- não versionar o banco SQLite contendo dados reais.

## Possíveis evoluções

- autenticação completa;
- RBAC/perfis de acesso;
- dashboards com indicadores reais;
- filtros avançados de produtividade;
- exportação de relatórios;
- migração para PostgreSQL em cenário multiusuário;
- testes automatizados;
- configuração por variáveis de ambiente;
- empacotamento/deploy estruturado.

## Autoria

Desenvolvido por **Letícia Vitória**.

GitHub: **@leticiazooe**

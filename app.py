from flask import Flask, render_template, request, url_for, redirect, g, jsonify
import sqlite3
import os
from datetime import datetime, timedelta
from typing import List, Dict, Any

# Define o nome do arquivo do banco de dados
DATABASE = 'taskflow.db'

# Inicializa o aplicativo Flask
app = Flask(__name__)
app.config['SECRET_KEY'] = 'uma_chave_secreta_muito_segura' 

# -----------------------------------------------------
# NOVOS FILTROS JINJA2 PERSONALIZADOS PARA O TEMPLATE
# -----------------------------------------------------

@app.template_filter('split')
def split_filter(value, sep=None, maxsplit=-1):
    """Implementa a função split do Python como filtro Jinja."""
    if value is None:
        return []
    return value.split(sep, maxsplit)

@app.template_filter('capitalize')
def capitalize_filter(value):
    """Implementa a função capitalize do Python como filtro Jinja."""
    if value is None:
        return ""
    return value.capitalize()

@app.template_filter('first')
def first_filter(value):
    """Retorna o primeiro item de uma lista ou tupla (necessário após o split)."""
    if isinstance(value, (list, tuple)) and value:
        return value[0]
    return value

@app.template_filter('last')
def last_filter(value):
    """Retorna o último item de uma lista ou tupla (necessário após o split)."""
    if isinstance(value, (list, tuple)) and value:
        return value[-1]
    return value

# -----------------------------------------------------
# 1. FUNÇÕES DE CONEXÃO E UTILIDADE DO BANCO DE DADOS (DB)
# -----------------------------------------------------

def time_to_seconds(time_str: str) -> int:
    """Converte uma string de tempo 'HH:MM:SS' para segundos totais."""
    if not time_str:
        return 0
    try:
        parts = list(map(int, time_str.split(':')))
        if len(parts) == 3:
            h, m, s = parts
        elif len(parts) == 2:
            h = 0
            m, s = parts
        else:
            return 0
            
        return h * 3600 + m * 60 + s
    except ValueError:
        return 0

def get_db():
    """Cria uma conexão com o banco de dados SQLite e registra funções personalizadas."""
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE)
        db.row_factory = sqlite3.Row 
        db.create_function("TIME_TO_SECONDS", 1, time_to_seconds)
        
    return db

@app.teardown_appcontext
def close_connection(exception):
    """Fecha a conexão com o banco de dados no final da requisição."""
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def init_db():
    """Inicializa o banco de dados e cria as tabelas."""
    with app.app_context():
        db = get_db()
        cursor = db.cursor()
        
        # Tabela 1: Usuarios
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                sobrenome TEXT,
                email TEXT NOT NULL UNIQUE,
                senha TEXT NOT NULL,
                registro TEXT NOT NULL UNIQUE,
                fabrica TEXT,
                departamento TEXT
            );
        ''')
        
        # Tabela 2: Lancamentos
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS lancamentos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id INTEGER NOT NULL,
                data_inicio TEXT NOT NULL,
                hora_inicio TEXT NOT NULL,
                data_fim TEXT NOT NULL,
                hora_fim TEXT NOT NULL,
                observacao TEXT,
                categoria TEXT,
                tempo_decorrido TEXT,
                fabrica TEXT,
                departamento TEXT,
                FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
            );
        ''')

        # Tabela 3: Tarefas (To Do List) - Incluindo prioridade e prazo
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS tarefas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id INTEGER NOT NULL,
                descricao TEXT NOT NULL,
                fabrica TEXT,
                departamento TEXT,
                categoria TEXT,
                status TEXT DEFAULT 'Pendente',
                prioridade TEXT,           
                prazo TEXT,                
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
            );
        ''')

        # Tabela 4: Categorias (ATUALIZADA com campo 'cor')
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS categorias (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL UNIQUE,
                cor TEXT NOT NULL DEFAULT '#cccccc'
            );
        ''')

        # Insere usuários e lançamentos de exemplo
        try:
            # Usuário 1 (Admin)
            cursor.execute("INSERT INTO usuarios (nome, sobrenome, email, senha, registro, fabrica, departamento) VALUES (?, ?, ?, ?, ?, ?, ?)",
                             ('Admin', 'Task Flow', 'admin@taskflow.com', '123', 'A0001', 'Fábrica 1', 'TI'))
            # Usuário 2 (Teste)
            cursor.execute("INSERT INTO usuarios (nome, sobrenome, email, senha, registro, fabrica, departamento) VALUES (?, ?, ?, ?, ?, ?, ?)",
                             ('Teste', 'User', 'teste@flow.com', '123', 'B0002', 'Extrema', 'RH'))
            
            # Categorias Iniciais (Utilizando a lista fornecida)
            categorias_iniciais_db = [
                ('desenvolvimento', '#007bff'), 
                ('alteração/correção', '#ffc107'), 
                ('criação de conteúdo', '#28a745'), 
                ('treinamento', '#fd7e14'),     
                ('reunião', '#6f42c1'),
                ('manutenção', '#6c757d')
            ] 
            
            cursor.executemany("INSERT INTO categorias (nome, cor) VALUES (?, ?)", categorias_iniciais_db)

            # Dados de exemplo em lancamentos
            cursor.execute("INSERT INTO lancamentos (usuario_id, data_inicio, hora_inicio, data_fim, hora_fim, observacao, categoria, tempo_decorrido, fabrica, departamento) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            (1, '2025-10-01', '09:00:00', '2025-10-01', '10:00:00', 'Projeto X', 'desenvolvimento', '01:00:00', 'Fábrica 1', 'TI'))
            cursor.execute("INSERT INTO lancamentos (usuario_id, data_inicio, hora_inicio, data_fim, hora_fim, observacao, categoria, tempo_decorrido, fabrica, departamento) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            (1, '2025-10-02', '11:00:00', '2025-10-02', '12:30:00', 'Reunião com cliente', 'reunião', '01:30:00', 'Fábrica 1', 'TI'))
            
            db.commit() 
            print("Estrutura do DB, usuários e categorias iniciais configurados.")
        except sqlite3.IntegrityError:
            print("Usuário/Categorias iniciais já existem (Ignorando INSERTs de dados iniciais).")
        
        db.close() 


# -----------------------------------------------------
# 2. ROTAS DE CONTROLE (SETUP E LOGIN)
# -----------------------------------------------------

@app.before_request
def before_request():
    """Garante que o banco de dados seja inicializado antes da primeira requisição."""
    if not os.path.exists(DATABASE):
        init_db()

# Rota de Login (GET para exibir, POST para processar)
@app.route('/login', methods=['GET', 'POST'])
def login():
    # Lógica de login omitida para brevidade
    if request.method == 'POST':
        # ... processamento de login ...
        pass
    return render_template('login.html', title='Login', error_message=None)


# -----------------------------------------------------
# 3. ROTAS DE RENDERIZAÇÃO DE PÁGINAS
# -----------------------------------------------------

# Rota para a Página Principal (Home)
@app.route('/')
@app.route('/principal')
def principal():
    # Lógica de KPIs e tarefas omitida para brevidade
    return render_template('principal.html', 
                           title='Início',
                           atividades_finalizadas=0,
                           atividades_pendentes=0,
                           kpis_categoria=[],
                           tarefas_pendentes=[])


@app.route('/lembretes')
def lembretes():
    """Rota para exibir a página de lembretes/tarefas, carregando as categorias do DB."""
    db = get_db()
    cursor = db.cursor()
    
    # Busca Categorias para os filtros e modal
    cursor.execute("SELECT id, nome FROM categorias ORDER BY nome ASC")
    categorias_raw = cursor.fetchall()
    categorias_list = [dict(c) for c in categorias_raw]
    
    # Busca Lembretes (Tarefas)
    # AJUSTAR: Se não houver usuário logado, isso pode falhar. Por enquanto, usa usuário 1.
    cursor.execute("SELECT id, descricao, categoria, status, prioridade, prazo FROM tarefas WHERE usuario_id = 1 ORDER BY prazo, prioridade DESC")
    lembretes_raw = cursor.fetchall()
    lembretes_list = [dict(l) for l in lembretes_raw]
    
    return render_template('lembretes.html', 
                           title='Meus Lembretes e Tarefas',
                           categorias=categorias_list,
                           lembretes=lembretes_list) # Passa a lista para o template

@app.route('/relatorios')
def relatorios():
    return render_template('relatorios.html', title='Relatórios')

@app.route('/administrador')
def administrador():
    return render_template('administrador.html', title='Administrador')

@app.route('/lancamento_horas')
def lancamento_horas():
    return render_template('lancamento_horas.html', title='Lançar Horas')

@app.route('/todo_list', methods=['GET'])
def todo_list():
    return render_template('todo_list.html', title='Nova Tarefa')

# -----------------------------------------------------
# 4. ROTAS DE GERENCIAMENTO (ADMIN)
# -----------------------------------------------------

@app.route('/admin/usuarios')
def gerenciar_usuarios():
    """Rota para gerenciar o cadastro de usuários e exibir a tabela."""
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute("""
        SELECT id, nome, sobrenome, email, registro, fabrica, departamento
        FROM usuarios
        ORDER BY nome ASC
    """)
    usuarios = cursor.fetchall() 
    usuarios_list = [dict(u) for u in usuarios]
    
    return render_template('gerenciar_usuarios.html', 
                           title='Gerenciar Usuários',
                           usuarios=usuarios_list)

@app.route('/admin/configuracao')
def configurar_localizacao():
    """Rota para configurar fábricas e departamentos."""
    return render_template('configurar_localizacao.html', title='Configurar Fábricas/Deptos')

@app.route('/admin/categorias')
def gerenciar_categorias():
    """Rota para gerenciar categorias (Desenvolvimento, Suporte, etc.) e exibir a tabela."""
    db = get_db()
    cursor = db.cursor()

    # Busca todas as categorias, incluindo a nova coluna 'cor'
    cursor.execute("SELECT id, nome, cor FROM categorias ORDER BY nome ASC")
    categorias_raw = cursor.fetchall()
    categorias_list = [dict(c) for c in categorias_raw]
    
    return render_template('gerenciar_categorias.html', 
                           title='Gerenciar Categorias',
                           categorias=categorias_list)

@app.route('/admin/processos')
def gerenciar_processos():
    """Rota para gerenciar processos e fluxos de trabalho."""
    return render_template('gerenciar_processos.html', title='Gerenciar Processos')


# -----------------------------------------------------
# 5. ROTAS DA API (CRUD DE USUÁRIOS E CATEGORIAS)
# -----------------------------------------------------

# API 1: CRUD de Usuários (Sem alteração)
@app.route('/api/usuarios', methods=['POST', 'PUT', 'DELETE'])
def api_usuarios():
    """API Unificada para Cadastro (POST), Edição (PUT) e Exclusão (DELETE) de usuários."""
    db = get_db()
    cursor = db.cursor()
    data = request.get_json()
    
    try:
        if request.method == 'POST':
            # --- CADASTRO DE NOVO USUÁRIO ---
            required_fields = ['nome', 'sobrenome', 'email', 'senha', 'registro']
            if not all(field in data for field in required_fields):
                return jsonify({"error": "Dados incompletos para cadastro."}), 400
            
            if data['senha'] != data.get('confirma_senha'):
                return jsonify({"error": "As senhas não coincidem."}), 400

            cursor.execute("""
                INSERT INTO usuarios (nome, sobrenome, email, senha, registro, fabrica, departamento)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (data['nome'], data['sobrenome'], data['email'], data['senha'], data['registro'], 
                  data.get('fabrica'), data.get('departamento')))
            db.commit()
            return jsonify({"message": "Usuário cadastrado com sucesso!", "id": cursor.lastrowid}), 201
            
        elif request.method == 'PUT':
            # --- EDIÇÃO DE USUÁRIO EXISTENTE ---
            usuario_id = data.get('id')
            if not usuario_id:
                return jsonify({"error": "ID do usuário é obrigatório para edição."}), 400
            
            updates = []; params = []
            if 'nome' in data: updates.append("nome = ?"); params.append(data['nome'])
            if 'sobrenome' in data: updates.append("sobrenome = ?"); params.append(data['sobrenome'])
            if 'email' in data: updates.append("email = ?"); params.append(data['email'])
            
            if 'senha' in data and data['senha']:
                if data['senha'] != data.get('confirma_senha'):
                    return jsonify({"error": "As novas senhas não coincidem."}), 400
                updates.append("senha = ?"); params.append(data['senha'])
            
            if 'registro' in data: updates.append("registro = ?"); params.append(data['registro'])
            if 'fabrica' in data: updates.append("fabrica = ?"); params.append(data['fabrica'])
            if 'departamento' in data: updates.append("departamento = ?"); params.append(data['departamento'])

            if not updates:
                return jsonify({"message": "Nenhum campo fornecido para atualização."}), 200
            
            sql_query = f"UPDATE usuarios SET {', '.join(updates)} WHERE id = ?"
            params.append(usuario_id)
            cursor.execute(sql_query, params)
            db.commit()
            
            if cursor.rowcount == 0:
                return jsonify({"error": "Usuário não encontrado."}), 404
            
            return jsonify({"message": f"Usuário ID {usuario_id} atualizado com sucesso!"}), 200
            
        elif request.method == 'DELETE':
            # --- EXCLUSÃO DE USUÁRIO ---
            usuario_id = data.get('id')
            if not usuario_id:
                return jsonify({"error": "ID do usuário é obrigatório para exclusão."}), 400
                
            cursor.execute("DELETE FROM usuarios WHERE id = ?", (usuario_id,))
            db.commit()
            
            if cursor.rowcount == 0:
                return jsonify({"error": "Usuário não encontrado."}), 404
                
            return jsonify({"message": f"Usuário ID {usuario_id} excluído com sucesso!"}), 200
            
    except sqlite3.IntegrityError as e:
        error_msg = str(e)
        if 'UNIQUE constraint failed: usuarios.email' in error_msg:
            return jsonify({"error": "Email já cadastrado. Tente outro."}), 409
        if 'UNIQUE constraint failed: usuarios.registro' in error_msg:
            return jsonify({"error": "Registro (ID Único) já cadastrado."}), 409
        return jsonify({"error": "Erro de integridade do banco de dados."}), 500

    except Exception as e:
        print(f"Erro na API de Usuários: {e}")
        return jsonify({"error": f"Erro interno do servidor: {str(e)}"}), 500


# API 2: CRUD de Categorias (Atualizada)
@app.route('/api/categorias', methods=['POST', 'PUT', 'DELETE'])
def api_categorias():
    """API Unificada para CRUD de Categorias (Nome e Cor)."""
    db = get_db()
    cursor = db.cursor()
    data = request.get_json()

    try:
        if request.method == 'POST':
            # --- CADASTRO DE NOVA CATEGORIA ---
            nome = data.get('nome')
            cor = data.get('cor', '#cccccc') # Pega a cor ou usa default
            if not nome:
                return jsonify({"error": "O nome da categoria é obrigatório."}), 400
            
            cursor.execute("INSERT INTO categorias (nome, cor) VALUES (?, ?)", (nome, cor))
            db.commit()
            return jsonify({"message": "Categoria cadastrada com sucesso!", "id": cursor.lastrowid}), 201

        elif request.method == 'PUT':
            # --- EDIÇÃO DE CATEGORIA ---
            categoria_id = data.get('id')
            novo_nome = data.get('nome')
            nova_cor = data.get('cor')
            
            if not categoria_id:
                return jsonify({"error": "ID da categoria é obrigatório para edição."}), 400
            
            updates = []; params = []
            if novo_nome: updates.append("nome = ?"); params.append(novo_nome)
            if nova_cor: updates.append("cor = ?"); params.append(nova_cor)

            if not updates:
                return jsonify({"message": "Nenhum campo fornecido para atualização."}), 200

            sql_query = f"UPDATE categorias SET {', '.join(updates)} WHERE id = ?"
            params.append(categoria_id)
            
            cursor.execute(sql_query, params)
            db.commit()
            
            if cursor.rowcount == 0:
                return jsonify({"error": "Categoria não encontrada."}), 404
                
            return jsonify({"message": f"Categoria ID {categoria_id} atualizada com sucesso!"}), 200

        elif request.method == 'DELETE':
            # --- EXCLUSÃO DE CATEGORIA ---
            categoria_id = data.get('id')
            if not categoria_id:
                return jsonify({"error": "ID da categoria é obrigatório para exclusão."}), 400

            cursor.execute("DELETE FROM categorias WHERE id = ?", (categoria_id,))
            db.commit()
            
            if cursor.rowcount == 0:
                return jsonify({"error": "Categoria não encontrada."}), 404
                
            return jsonify({"message": f"Categoria ID {categoria_id} excluída com sucesso!"}), 200

    except sqlite3.IntegrityError as e:
        if 'UNIQUE constraint failed: categorias.nome' in str(e):
            return jsonify({"error": "Já existe uma categoria com este nome."}), 409
        return jsonify({"error": "Erro de integridade do banco de dados."}), 500
    
    except Exception as e:
        print(f"Erro na API de Categorias: {e}")
        return jsonify({"error": f"Erro interno do servidor: {str(e)}"}), 500

# -----------------------------------------------------
# 6. ROTAS DA API (CRUD DE LEMBRETES/TAREFAS)
# -----------------------------------------------------

@app.route('/api/lembretes', methods=['POST'])
def api_novo_lembrete():
    """API para criar um novo lembrete/tarefa (POST)."""
    db = get_db()
    cursor = db.cursor()
    data = request.get_json()
    
    # Validação básica dos campos
    required_fields = ['titulo', 'prazo', 'prioridade', 'categoria_id']
    if not all(field in data for field in required_fields):
        return jsonify({"error": "Dados incompletos: título, prazo, prioridade e categoria são obrigatórios."}), 400

    # Valores que virão do modal do front-end
    titulo = data.get('titulo')
    descricao = data.get('descricao', '') # Opcional
    prazo = data.get('prazo') # Ex: '2025-10-15'
    prioridade = data.get('prioridade') # Ex: 'alta', 'media', 'baixa'
    categoria_id = data.get('categoria_id')
    
    # Valores que viriam da sessão do usuário logado (Simulando usuário 1)
    usuario_id = 1 
    fabrica = 'Fábrica 1' 
    departamento = 'TI'
    
    try:
        # Busca o nome da categoria usando o ID
        cursor.execute("SELECT nome FROM categorias WHERE id = ?", (categoria_id,))
        categoria_row = cursor.fetchone()
        if not categoria_row:
            return jsonify({"error": "ID de categoria inválido."}), 400
        categoria_nome = categoria_row['nome']

        # Concatena título e descrição com um separador único, facilitando a separação no Jinja2
        descricao_completa = titulo 
        if descricao:
            descricao_completa += " - " + descricao

        # O campo 'status' da tabela tarefas tem DEFAULT 'Pendente'
        cursor.execute("""
            INSERT INTO tarefas (usuario_id, descricao, categoria, fabrica, departamento, prioridade, prazo)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (usuario_id, descricao_completa, categoria_nome, fabrica, departamento, prioridade, prazo))
        
        db.commit()
        return jsonify({"message": "Lembrete/Tarefa cadastrada com sucesso!", "id": cursor.lastrowid}), 201

    except Exception as e:
        print(f"Erro ao cadastrar novo lembrete: {e}")
        return jsonify({"error": f"Erro interno do servidor ao salvar tarefa: {str(e)}"}), 500
@app.route('/kanban')
def kanban():
    """Renderiza a tela de Kanban com todas as tarefas."""
    db = get_db()
    cursor = db.cursor()
    
    # 1. Buscar Categorias (para o filtro)
    cursor.execute("SELECT id, nome FROM categorias ORDER BY nome")
    categorias = cursor.fetchall()
    
    # 2. Buscar Todas as Tarefas (as tarefas serão separadas em colunas no template)
    # Nota: Precisamos de uma coluna 'status_kanban' que mapeie para 'A Fazer', 'Fazendo', 'Finalizado'.
    # Vou assumir que:
    # - status='Pendente' (padrão) vai para "A Fazer" ou "Fazendo" (inicialmente, usaremos a prioridade)
    # - status='Concluída' vai para "Finalizado"

    # Para simplificar, vamos criar um campo virtual para a coluna Kanban:
    # Se a prioridade for Alta/Média (e Pendente), vai para 'Fazendo'
    # Se a prioridade for Baixa (e Pendente), vai para 'A Fazer'
    # Se o status for 'Concluída', vai para 'Finalizado'

    cursor.execute("""
        SELECT 
            t.id, 
            t.descricao, 
            t.prioridade, 
            t.prazo, 
            c.nome AS categoria_nome,
            t.status,
            CASE 
                WHEN t.status = 'Concluída' THEN 'Finalizado'
                WHEN t.prioridade = 'alta' OR t.prioridade = 'media' THEN 'Fazendo'
                ELSE 'A Fazer'
            END AS status_kanban
        FROM tarefas t
        JOIN categorias c ON t.categoria = c.nome  # Assumindo que t.categoria armazena o nome, não o ID
        WHERE t.usuario_id = 1  # Simulação de usuário logado
        ORDER BY t.prazo ASC
    """)
    tarefas = cursor.fetchall()
    
    # Prepara os dados para o template Jinja
    # Agrupamos as tarefas por coluna Kanban
    colunas_kanban = {
        "A Fazer": [],
        "Fazendo": [],
        "Finalizado": []
    }
    
    for tarefa in tarefas:
        coluna = tarefa['status_kanban']
        if coluna in colunas_kanban:
            colunas_kanban[coluna].append(tarefa)

    return render_template('kanban.html', 
                           categorias=categorias, 
                           colunas_kanban=colunas_kanban)

# A nova API para atualização (adicionar ao app.py)
@app.route('/api/lembretes/<int:tarefa_id>/status', methods=['PUT'])
def api_atualizar_status_kanban(tarefa_id):
    """Atualiza o status de uma tarefa ao arrastar no Kanban."""
    db = get_db()
    cursor = db.cursor()
    data = request.get_json()
    novo_status_kanban = data.get('novo_status') # 'A Fazer', 'Fazendo', 'Finalizado'
    
    # Mapeamento do status Kanban para o campo 'status' do BD ('Pendente' ou 'Concluída')
    # Regra de Negócio: Se o card cair em 'Finalizado', o status é 'Concluída'.
    # Se cair em 'A Fazer' ou 'Fazendo', o status é 'Pendente'.
    
    status_db = 'Pendente'
    if novo_status_kanban == 'Finalizado':
        status_db = 'Concluída'

    try:
        # 1. Atualizar o status (e, opcionalmente, a prioridade para manter a consistência da coluna)
        cursor.execute("""
            UPDATE tarefas 
            SET status = ?
            WHERE id = ? AND usuario_id = 1
        """, (status_db, tarefa_id))
        
        db.commit()
        
        # Opcionalmente, você pode ajustar a prioridade aqui se o usuário mudar de 'A Fazer' para 'Fazendo'
        # Isso é mais complexo, mas por enquanto, manteremos apenas o status_db.

        return jsonify({"message": f"Status da tarefa {tarefa_id} atualizado para {novo_status_kanban}."}), 200

    except Exception as e:
        print(f"Erro ao atualizar status Kanban: {e}")
        db.rollback()
        return jsonify({"error": "Erro interno ao atualizar status."}), 500






# -----------------------------------------------------
# FUNÇÕES DE CÁLCULO DE TEMPO
# -----------------------------------------------------
# Funções seconds_to_dhms, sum_time_strings e outras utilidades omitidas para brevidade

if __name__ == '__main__':
    # Garante que o banco de dados será inicializado na primeira execução
    init_db()
    # Inicia o servidor Flask em modo de depuração
    app.run(debug=True)
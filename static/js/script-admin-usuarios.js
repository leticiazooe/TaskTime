document.addEventListener('DOMContentLoaded', function() {
    const formCadastroUsuario = document.getElementById('formCadastroUsuario');
    const tabelaUsuarios = document.getElementById('tabelaUsuarios');
    const alertPlaceholder = document.getElementById('alertPlaceholder');
    const modalEdicao = new bootstrap.Modal(document.getElementById('modalEdicao'));
    const btnSalvarEdicao = document.getElementById('btnSalvarEdicao');
    
    // Variável para armazenar o ID do usuário que está sendo editado
    let usuarioEmEdicaoId = null;

    // --- FUNÇÃO DE UTILIDADE: EXIBIR ALERTA ---
    function showAlert(message, type = 'success') {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = [
            `<div class="alert alert-${type} alert-dismissible fade show" role="alert">`,
            `   <div>${message}</div>`,
            '   <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>',
            '</div>'
        ].join('');
        
        // Limpa o placeholder antes de adicionar o novo alerta
        alertPlaceholder.innerHTML = '';
        alertPlaceholder.append(wrapper);
        
        // Remove o alerta após 5 segundos
        setTimeout(() => {
            const alertElement = wrapper.querySelector('.alert');
            if (alertElement) {
                const bsAlert = bootstrap.Alert.getOrCreateInstance(alertElement);
                bsAlert.close();
            }
        }, 5000);
    }
    
    // --- 1. CADASTRO DE USUÁRIO (POST) ---
    formCadastroUsuario.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Coleta os dados do formulário
        const data = {
            nome: document.getElementById('inputNome').value.trim(),
            sobrenome: document.getElementById('inputSobrenome').value.trim(),
            email: document.getElementById('inputEmail').value.trim(),
            registro: document.getElementById('inputRegistro').value.trim(),
            senha: document.getElementById('inputSenha').value,
            confirma_senha: document.getElementById('inputConfirmaSenha').value,
            fabrica: document.getElementById('selectFabrica').value,
            departamento: document.getElementById('selectDepartamento').value
        };

        if (data.senha !== data.confirma_senha) {
            showAlert('Erro: As senhas não coincidem.', 'danger');
            return;
        }

        try {
            const response = await fetch('/api/usuarios', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                showAlert(result.message, 'success');
                formCadastroUsuario.reset(); // Limpa o formulário

                // O ideal é recarregar apenas a tabela ou a página. 
                // Para simplificar, faremos um reload da página:
                setTimeout(() => window.location.reload(), 1000);
            } else {
                showAlert(`Erro ao cadastrar: ${result.error || 'Erro desconhecido.'}`, 'danger');
            }
        } catch (error) {
            console.error('Erro na requisição POST:', error);
            showAlert('Erro de conexão com o servidor.', 'danger');
        }
    });

    // --- 2. EXCLUSÃO E EDIÇÃO DE USUÁRIOS (DELEGATE) ---
    tabelaUsuarios.addEventListener('click', function(e) {
        const target = e.target.closest('button');
        if (!target) return;

        const usuarioId = target.dataset.id;
        const linha = target.closest('tr');
        if (!usuarioId || !linha) return;

        if (target.classList.contains('btn-excluir')) {
            // --- EXCLUIR (DELETE) ---
            if (confirm(`Tem certeza que deseja excluir o usuário de registro ${linha.children[0].textContent.trim()}?`)) {
                handleDelete(usuarioId, linha);
            }
        } else if (target.classList.contains('btn-editar')) {
            // --- ABRIR MODAL DE EDIÇÃO ---
            handleEditModalOpen(usuarioId, linha);
        }
    });
    
    // Função de Exclusão
    async function handleDelete(id, linha) {
        try {
            const response = await fetch('/api/usuarios', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ id: id })
            });
            
            const result = await response.json();

            if (response.ok) {
                showAlert(result.message, 'warning');
                linha.remove(); // Remove a linha da tabela
            } else {
                showAlert(`Erro ao excluir: ${result.error || 'Usuário não encontrado.'}`, 'danger');
            }

        } catch (error) {
            console.error('Erro na requisição DELETE:', error);
            showAlert('Erro de conexão ao excluir.', 'danger');
        }
    }

    // --- 3. EDIÇÃO DE USUÁRIO (PUT) ---
    function handleEditModalOpen(id, linha) {
        usuarioEmEdicaoId = id;
        
        // Preenche o nome no título do modal
        const nomeCompleto = linha.children[1].textContent.trim();
        document.getElementById('usuarioNomeEdit').textContent = nomeCompleto;
        
        // --- CONSTRÓI O FORMULÁRIO DE EDIÇÃO DENTRO DO MODAL ---
        const modalBody = document.querySelector('#modalEdicao .modal-body');
        
        // Para simplificar, vamos recriar o formulário de cadastro, adaptando-o para a edição.
        // Em um projeto maior, você faria uma requisição GET separada para obter os dados do usuário.
        
        // Dados atuais (mockados, idealmente viriam do backend)
        const dadosAtuais = {
            nome: linha.children[1].textContent.trim().split(' ')[0],
            sobrenome: linha.children[1].textContent.trim().split(' ').slice(1).join(' '),
            email: linha.children[2].textContent.trim(),
            registro: linha.children[0].textContent.trim(),
            fabrica: linha.children[3].textContent.trim().split(' / ')[0].trim(),
            departamento: linha.children[3].textContent.trim().split(' / ')[1].trim()
        };
        
        modalBody.innerHTML = `
            <form id="formEdicaoUsuario" class="row g-3">
                <div class="col-md-6">
                    <label for="editNome" class="form-label">Nome</label>
                    <input type="text" class="form-control" id="editNome" value="${dadosAtuais.nome}" required>
                </div>
                <div class="col-md-6">
                    <label for="editSobrenome" class="form-label">Sobrenome</label>
                    <input type="text" class="form-control" id="editSobrenome" value="${dadosAtuais.sobrenome}" required>
                </div>
                <div class="col-md-6">
                    <label for="editEmail" class="form-label">Email</label>
                    <input type="email" class="form-control" id="editEmail" value="${dadosAtuais.email}" required>
                </div>
                <div class="col-md-6">
                    <label for="editRegistro" class="form-label">Registro</label>
                    <input type="text" class="form-control" id="editRegistro" value="${dadosAtuais.registro}" required>
                </div>
                
                <hr class="my-3">
                
                <h6 class="text-danger">Deixar em branco para manter a senha atual</h6>
                <div class="col-md-6">
                    <label for="editSenha" class="form-label">Nova Senha</label>
                    <input type="password" class="form-control" id="editSenha">
                </div>
                <div class="col-md-6">
                    <label for="editConfirmaSenha" class="form-label">Confirmar Nova Senha</label>
                    <input type="password" class="form-control" id="editConfirmaSenha">
                </div>
                
                <div class="col-md-6">
                    <label for="editFabrica" class="form-label">Fábrica</label>
                    <select class="form-select" id="editFabrica">
                        <option value="">N/A (Selecione)</option>
                        <option value="Fábrica 1" ${dadosAtuais.fabrica === 'Fábrica 1' ? 'selected' : ''}>Fábrica 1</option>
                        <option value="Extrema" ${dadosAtuais.fabrica === 'Extrema' ? 'selected' : ''}>Extrema</option>
                        <option value="Fábrica 2" ${dadosAtuais.fabrica === 'Fábrica 2' ? 'selected' : ''}>Fábrica 2</option>
                    </select>
                </div>
                <div class="col-md-6">
                    <label for="editDepartamento" class="form-label">Departamento</label>
                    <select class="form-select" id="editDepartamento">
                        <option value="">N/A (Selecione)</option>
                        <option value="TI" ${dadosAtuais.departamento === 'TI' ? 'selected' : ''}>TI</option>
                        <option value="RH" ${dadosAtuais.departamento === 'RH' ? 'selected' : ''}>Recursos Humanos</option>
                    </select>
                </div>
            </form>
        `;
        
        modalEdicao.show();
    }
    
    // Função para salvar a Edição
    btnSalvarEdicao.addEventListener('click', async function() {
        if (!usuarioEmEdicaoId) return;

        const formEdicao = document.getElementById('formEdicaoUsuario');
        
        const data = {
            id: usuarioEmEdicaoId,
            nome: document.getElementById('editNome').value.trim(),
            sobrenome: document.getElementById('editSobrenome').value.trim(),
            email: document.getElementById('editEmail').value.trim(),
            registro: document.getElementById('editRegistro').value.trim(),
            fabrica: document.getElementById('editFabrica').value,
            departamento: document.getElementById('editDepartamento').value
        };
        
        const novaSenha = document.getElementById('editSenha').value;
        const confirmaNovaSenha = document.getElementById('editConfirmaSenha').value;

        // Se a senha foi preenchida, adiciona ao payload e valida
        if (novaSenha) {
            if (novaSenha !== confirmaNovaSenha) {
                showAlert('Erro: As novas senhas não coincidem.', 'danger');
                return;
            }
            data.senha = novaSenha;
            data.confirma_senha = confirmaNovaSenha;
        }

        try {
            const response = await fetch('/api/usuarios', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                showAlert(result.message, 'success');
                modalEdicao.hide();
                
                // Recarrega a página para atualizar a tabela
                setTimeout(() => window.location.reload(), 500);
            } else {
                showAlert(`Erro ao atualizar: ${result.error || 'Erro desconhecido.'}`, 'danger');
            }
        } catch (error) {
            console.error('Erro na requisição PUT:', error);
            showAlert('Erro de conexão com o servidor na edição.', 'danger');
        }
    });
});
document.addEventListener('DOMContentLoaded', function() {
    const formCadastroCategoria = document.getElementById('formCadastroCategoria');
    const alertPlaceholder = document.getElementById('alertPlaceholder');

    // --- FUNÇÃO DE UTILIDADE: EXIBIR ALERTA ---
    function showAlert(message, type = 'success') {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = [
            `<div class="alert alert-${type} alert-dismissible fade show" role="alert">`,
            `   <div>${message}</div>`,
            '   <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>',
            '</div>'
        ].join('');
        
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

    // ----------------------------------------------------------------------
    // --- 1. FUNÇÃO DE CADASTRO DE CATEGORIA (POST) ---
    // ----------------------------------------------------------------------
    formCadastroCategoria.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Coleta o nome da categoria
        const nomeCategoria = document.getElementById('inputNomeCategoria').value.trim();
        
        if (!nomeCategoria) {
            showAlert('O nome da categoria é obrigatório.', 'warning');
            return;
        }

        try {
            const response = await fetch('/api/categorias', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    nome: nomeCategoria 
                })
            });

            const result = await response.json();

            if (response.ok) {
                showAlert(result.message || 'Categoria cadastrada com sucesso!', 'success');
                formCadastroCategoria.reset(); 
                
                // Recarrega a página para exibir a nova categoria na tabela
                setTimeout(() => window.location.reload(), 800);
            } else {
                showAlert(`Erro ao cadastrar: ${result.error || 'Erro desconhecido.'}`, 'danger');
            }
        } catch (error) {
            console.error('Erro na requisição POST:', error);
            showAlert('Erro de conexão com o servidor. Verifique se o backend está funcionando.', 'danger');
        }
    });

    // ----------------------------------------------------------------------
    // --- 2. FUNÇÕES DE EDIÇÃO E EXCLUSÃO (PUT/DELETE) ---
    // (Ainda precisam ser completadas baseadas no seu backend)
    // ----------------------------------------------------------------------
    
    // Seu código para EDITAR e EXCLUIR categorias viria aqui...
    // Ele precisa pegar os botões .btn-editar e .btn-excluir e chamar a API.
    
    // Exemplo de estrutura básica para os botões de Ação na Tabela:
    
    const tabelaCategorias = document.getElementById('tabelaCategorias');
    const modalEdicaoCategoria = new bootstrap.Modal(document.getElementById('modalEdicaoCategoria'));
    const editCategoriaId = document.getElementById('editCategoriaId');
    const editNomeCategoria = document.getElementById('editNomeCategoria');
    const btnSalvarEdicaoCategoria = document.getElementById('btnSalvarEdicaoCategoria');

    tabelaCategorias.addEventListener('click', function(e) {
        const target = e.target.closest('button');
        if (!target) return;

        const categoriaId = target.dataset.id;
        const linha = target.closest('tr');
        if (!categoriaId || !linha) return;

        if (target.classList.contains('btn-excluir')) {
            // Lógica de exclusão
            const nomeCategoria = linha.children[1].textContent.trim(); 
            if (confirm(`Tem certeza que deseja excluir a categoria "${nomeCategoria}"?`)) {
                // Chamar a função handleDelete(categoriaId, linha);
                // Por enquanto, apenas para demonstração:
                // handleDelete(categoriaId, linha);
                showAlert(`Exclusão de ${nomeCategoria} (ID: ${categoriaId}) simulada.`, 'info');
            }
        } else if (target.classList.contains('btn-editar')) {
            // Lógica para abrir o modal de edição
            const nomeAtual = target.dataset.nome;
            editCategoriaId.value = categoriaId;
            editNomeCategoria.value = nomeAtual;
            modalEdicaoCategoria.show();
        }
    });

    // Lógica para salvar a edição no modal (PUT)
    btnSalvarEdicaoCategoria.addEventListener('click', async function() {
        const id = editCategoriaId.value;
        const novoNome = editNomeCategoria.value.trim();

        if (!id || !novoNome) {
            showAlert('Dados inválidos para edição.', 'warning');
            return;
        }

        try {
            const response = await fetch('/api/categorias', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    id: id, 
                    nome: novoNome
                })
            });

            const result = await response.json();

            if (response.ok) {
                showAlert(result.message || 'Categoria atualizada com sucesso!', 'success');
                modalEdicaoCategoria.hide();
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
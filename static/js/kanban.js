document.addEventListener('DOMContentLoaded', function() {
    const kanbanLists = document.querySelectorAll('.kanban-list');
    
    // URL da API para atualização de status (deve ser atualizada no futuro se necessário)
    const API_BASE_URL = '/api/lembretes/'; 

    // 1. Inicializa o Sortable.js em cada lista de tarefas (coluna)
    kanbanLists.forEach(list => {
        new Sortable(list, {
            group: 'kanban-tarefas', // Permite arrastar entre todas as listas
            animation: 150,
            ghostClass: 'sortable-ghost', // Classe CSS definida no HTML
            
            // Evento disparado quando um item é solto em uma nova coluna
            onEnd: function (evt) {
                // Obtém o elemento movido (o card da tarefa)
                const itemEl = evt.item; 
                
                // Obtém o ID da tarefa (definido no data-id do card)
                const tarefaId = itemEl.dataset.id;
                
                // Obtém a coluna de destino (onde o item foi solto)
                const novaColuna = evt.to;
                
                // Obtém o nome do status Kanban da nova coluna (data-status-kanban)
                const novoStatusKanban = novaColuna.dataset.statusKanban;
                
                console.log(`Tarefa ID: ${tarefaId} movida para a coluna: ${novoStatusKanban}`);
                
                // Chama a função para atualizar o status no banco de dados
                updateTaskStatus(tarefaId, novoStatusKanban);
            },
        });
    });
    
    // 2. Função para chamar a API e atualizar o status no Flask
    function updateTaskStatus(tarefaId, novoStatus) {
        const url = `${API_BASE_URL}${tarefaId}/status`;
        
        fetch(url, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ novo_status: novoStatus }),
        })
        .then(response => {
            if (!response.ok) {
                // Se a API falhar, recarrega a página para reverter visualmente
                alert('Erro ao atualizar o status da tarefa no servidor. Recarregando...');
                window.location.reload(); 
            }
            return response.json();
        })
        .then(data => {
            console.log('API Sucesso:', data.message);
            
            // Opcional: Atualizar a contagem no cabeçalho após sucesso (mais complexo, recarregar é mais simples por enquanto)
            // Para projetos maiores, você atualizaria a contagem e faria manipulação DOM aqui.
        })
        .catch(error => {
            console.error('Erro de rede ou API:', error);
            alert('Erro de conexão. Verifique o console.');
            // Reverter visualmente (se possível) ou recarregar
            window.location.reload(); 
        });
    }

    // 3. Lógica de Filtros (A ser implementada com Fetch para filtrar dinamicamente)
    // Por enquanto, apenas recarregaremos a página com os filtros.
    const filtroPrioridade = document.getElementById('filtroPrioridade');
    const filtroCategoria = document.getElementById('filtroCategoria');
    const filtroBusca = document.getElementById('filtroBusca');

    function applyFilters() {
        const prioridade = filtroPrioridade.value;
        const categoria = filtroCategoria.value;
        const busca = filtroBusca.value;

        // Por enquanto, apenas um alerta, mas o ideal seria fazer uma chamada AJAX (fetch GET) aqui
        // para buscar apenas os cards que correspondem aos filtros e redesenhar o Kanban.
        console.log(`Filtros a serem aplicados: Prioridade=${prioridade}, Categoria=${categoria}, Busca=${busca}`);
        // Para uma implementação completa, seria necessário implementar a lógica de filtragem no Flask e no JS.
    }

    filtroPrioridade.addEventListener('change', applyFilters);
    filtroCategoria.addEventListener('change', applyFilters);
    filtroBusca.addEventListener('input', applyFilters); // Usa 'input' para busca em tempo real

});
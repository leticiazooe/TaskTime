// static/js/script-lembretes.js
// Certifica-se de que o DOM está totalmente carregado antes de manipular elementos
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('formNovoLembrete');
    
    if (form) {
        form.addEventListener('submit', handleNewReminderSubmit);
    }
});

// Função que contém a lógica de salvamento e interação com a API
function handleNewReminderSubmit(e) {
    e.preventDefault(); 

    const form = e.target;
    const submitButton = document.querySelector('button[form="formNovoLembrete"]');
    
    // 1. Coleta os dados
    const data = {
        titulo: form.elements['tarefaTitulo'].value,
        prazo: form.elements['tarefaPrazo'].value,
        prioridade: form.elements['tarefaPrioridade'].value,
        categoria_id: form.elements['tarefaCategoria'].value,
        descricao: form.elements['tarefaDescricao'].value,
    };

    // 2. Desabilita o botão e mostra um spinner (Feedback para o usuário)
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute('data-original-text', submitButton.innerHTML); // Guarda o texto original
        submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Salvando...';
    }

    // 3. Obtém a URL da API do atributo 'data-api-url' no formulário
    const apiUrl = form.getAttribute('data-api-url'); 
    
    // 4. Envio para a API (Fetch)
    fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    })
    .then(response => response.json().then(json => ({
        ok: response.ok, 
        status: response.status, 
        body: json
    })))
    .then(result => {
        if (result.ok) {
            // Sucesso
            alert('Lembrete cadastrado com sucesso!');
            
            // Tenta fechar o modal (requer que a variável 'bootstrap' esteja acessível)
            if (typeof bootstrap !== 'undefined') {
                const modalElement = document.getElementById('novoLembreteModal');
                const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
                modal.hide();
            }
            
            // Recarrega a página para exibir o novo item
            setTimeout(() => {
                window.location.reload();
            }, 500); 

        } else {
            // Erro
            alert('Erro ao salvar lembrete: ' + (result.body.error || 'Erro desconhecido.'));
        }
    })
    .catch(error => {
        console.error('Erro de rede:', error);
        alert('Erro de conexão ao salvar lembrete. Verifique o console.');
    })
    .finally(() => {
        // 5. Reabilita o botão se a página ainda não tiver recarregado
        if (submitButton && submitButton.disabled) {
            submitButton.disabled = false;
            submitButton.innerHTML = submitButton.getAttribute('data-original-text');
            submitButton.removeAttribute('data-original-text');
        }
    });
}
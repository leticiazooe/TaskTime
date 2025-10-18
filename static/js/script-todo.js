document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('formNovaTarefa');
    const selectFabrica = document.getElementById('selectFabrica');
    const selectDepartamento = document.getElementById('selectDepartamento');
    const descricaoTarefaInput = document.getElementById('descricaoTarefa');
    const selectCategoria = document.getElementById('selectCategoria');

    // Mapeamento fornecido para Fábricas e Departamentos
    const departamentosPorFabrica = {
        'fabrica1': ['Produção A', 'Logística', 'Qualidade F1'],
        'fabrica2': ['Produção B', 'Manutenção', 'P&D'],
        'fabrica4': ['Administrativo', 'Compras'],
        'extrema': ['Distribuição', 'Suporte'],
        'casabranca': ['Recursos Humanos', 'Financeiro']
    };

    // --- LÓGICA DE ATUALIZAÇÃO DO DEPARTAMENTO ---
    selectFabrica.addEventListener('change', (e) => {
        const fabricaSelecionada = e.target.value;
        selectDepartamento.innerHTML = ''; // Limpa as opções atuais
        
        if (fabricaSelecionada && departamentosPorFabrica[fabricaSelecionada]) {
            selectDepartamento.disabled = false;
            selectDepartamento.innerHTML = '<option value="" disabled selected>Selecione o Departamento</option>';
            departamentosPorFabrica[fabricaSelecionada].forEach(departamento => {
                const option = document.createElement('option');
                // Usa um valor simples e sem espaços para o backend
                option.value = departamento.toLowerCase().replace(/\s/g, ''); 
                option.textContent = departamento;
                selectDepartamento.appendChild(option);
            });
        } else {
            selectDepartamento.disabled = true;
            selectDepartamento.innerHTML = '<option value="" disabled selected>Selecione uma Fábrica primeiro</option>';
        }
    });


    // --- FUNÇÃO DE SUBMISSÃO (SALVAR NO BANCO DE DADOS) ---
    form.addEventListener('submit', async (e) => {
        e.preventDefault(); // Impede o envio padrão do formulário

        // Coleta os dados do formulário
        const formData = {
            descricao: descricaoTarefaInput.value,
            fabrica: selectFabrica.value,
            departamento: selectDepartamento.value,
            categoria: selectCategoria.value
            // O campo 'status' não é enviado, pois o Flask/DB
            // assume o DEFAULT 'Pendente', conforme solicitado.
        };

        // Envia os dados para a rota POST no Flask
        try {
            const response = await fetch('/salvar_tarefa', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const result = await response.json();

            if (response.ok) {
                alert(`Tarefa cadastrada com sucesso! ID: ${result.id}. Status: Pendente.`);
                form.reset(); // Limpa o formulário
                
                // Reseta o estado do campo de departamento para a mensagem inicial
                selectDepartamento.disabled = true;
                selectDepartamento.innerHTML = '<option value="" disabled selected>Selecione uma Fábrica primeiro</option>';
            } else {
                alert(`Erro ao cadastrar tarefa: ${result.error}`);
            }
        } catch (error) {
            console.error('Erro de rede ou servidor:', error);
            alert('Erro de conexão. Tente novamente mais tarde.');
        }
    });

});
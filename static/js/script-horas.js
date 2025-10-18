document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('formLancamentoHoras');
    const dataInicialInput = document.getElementById('dataInicial');
    const horaInicialInput = document.getElementById('horaInicial');
    const dataFinalInput = document.getElementById('dataFinal');
    const horaFinalInput = document.getElementById('horaFinal');
    const tempoTotalInput = document.getElementById('tempoTotal');

    // NOVAS REFERÊNCIAS DOS BOTÕES
    const btnInicioTarefa = document.getElementById('btnInicioTarefa');
    const btnFimTarefa = document.getElementById('btnFimTarefa');

    // Mapeamento de Departamentos por Fábrica (Exemplo)
    const departamentosPorFabrica = {
        'fabrica1': ['Produção A', 'Logística', 'Qualidade F1'],
        'fabrica2': ['Produção B', 'Manutenção', 'P&D'],
        'fabrica4': ['Administrativo', 'Compras'],
        'extrema': ['Distribuição', 'Suporte'],
        'casabranca': ['Recursos Humanos', 'Financeiro']
    };

    // --- FUNÇÃO DE CÁLCULO DE TEMPO ---
    function calcularTempoTotal() {
        const dataInicial = dataInicialInput.value;
        const horaInicial = horaInicialInput.value;
        const dataFinal = dataFinalInput.value;
        const horaFinal = horaFinalInput.value;

        if (dataInicial && horaInicial && dataFinal && horaFinal) {
            // Se o campo de hora tiver apenas HH:MM, adicionamos :00 para segundos.
            const horaInicioFormatada = horaInicial.length === 5 ? `${horaInicial}:00` : horaInicial;
            const horaFimFormatada = horaFinal.length === 5 ? `${horaFinal}:00` : horaFinal;
            
            // Concatena e cria o objeto Date
            const inicio = new Date(`${dataInicial}T${horaInicioFormatada}`);
            const fim = new Date(`${dataFinal}T${horaFimFormatada}`);
            
            const diferencaMs = fim - inicio;

            if (diferencaMs < 0) {
                tempoTotalInput.value = 'Erro: Data/Hora final anterior à inicial.';
                tempoTotalInput.style.color = 'red';
                return;
            }

            // Converte milissegundos para horas, minutos e segundos
            const totalSegundos = Math.floor(diferencaMs / 1000);
            const horas = Math.floor(totalSegundos / 3600);
            const minutos = Math.floor((totalSegundos % 3600) / 60);
            const segundos = totalSegundos % 60;

            // Formato H:MM:SS
            const tempoFormatado = `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
            
            tempoTotalInput.value = tempoFormatado;
            tempoTotalInput.style.color = ''; // Limpa a cor de erro
        } else {
            tempoTotalInput.value = 'Calculado Automaticamente';
        }
    }

    // Adiciona o evento de cálculo ao mudar os campos de data/hora
    [dataInicialInput, horaInicialInput, dataFinalInput, horaFinalInput].forEach(input => {
        input.addEventListener('change', calcularTempoTotal);
    });

    // --- FUNÇÃO AUXILIAR PARA PREENCHER DATA E HORA ATUAL (COM SEGUNDOS) ---
    function preencherDataHoraAtual(dataInput, horaInput) {
        const agora = new Date();
        
        // Formata a data (YYYY-MM-DD)
        const dataFormatada = [
            agora.getFullYear(),
            String(agora.getMonth() + 1).padStart(2, '0'),
            String(agora.getDate()).padStart(2, '0')
        ].join('-');
        
        // Formata a hora (HH:MM:SS)
        const horaFormatada = [
            String(agora.getHours()).padStart(2, '0'),
            String(agora.getMinutes()).padStart(2, '0'),
            String(agora.getSeconds()).padStart(2, '0') 
        ].join(':');

        dataInput.value = dataFormatada;
        horaInput.value = horaFormatada;
    }

    // --- LÓGICA DE AÇÃO DOS BOTÕES ---

    // AÇÃO DO BOTÃO "INÍCIO TAREFA"
    btnInicioTarefa.addEventListener('click', () => {
        // Preenche Data Inicial e Hora Inicial
        preencherDataHoraAtual(dataInicialInput, horaInicialInput);
        
        // Limpa os campos de fim e tempo total para começar do zero
        dataFinalInput.value = '';
        horaFinalInput.value = '';
        tempoTotalInput.value = 'Calculado Automaticamente';

        // Gerencia o estado dos botões: Início fica desabilitado, Fim fica habilitado
        btnInicioTarefa.disabled = true;
        btnFimTarefa.disabled = false;
    });

    // AÇÃO DO BOTÃO "FIM TAREFA"
    btnFimTarefa.addEventListener('click', () => {
        // Preenche Data Final e Hora Final com o momento atual (Múltiplos cliques permitidos)
        preencherDataHoraAtual(dataFinalInput, horaFinalInput);
        
        // Força o recálculo do tempo total (para mostrar o tempo decorrido atualizado)
        calcularTempoTotal();

        // **NÃO DESABILITAMOS O FIM AQUI** para permitir cliques repetidos.
        // btnFimTarefa.disabled = true; <-- Esta linha foi removida/comentada
    });


    // --- LÓGICA DE ATUALIZAÇÃO DO DEPARTAMENTO ---
    const selectFabrica = document.getElementById('selectFabrica');
    const selectDepartamento = document.getElementById('selectDepartamento');

    selectFabrica.addEventListener('change', (e) => {
        const fabricaSelecionada = e.target.value;
        selectDepartamento.innerHTML = ''; // Limpa as opções atuais
        
        if (fabricaSelecionada && departamentosPorFabrica[fabricaSelecionada]) {
            selectDepartamento.disabled = false;
            selectDepartamento.innerHTML = '<option value="" disabled selected>Selecione o Departamento</option>';
            departamentosPorFabrica[fabricaSelecionada].forEach(departamento => {
                const option = document.createElement('option');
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

        // 1. Coleta e validação dos dados
        calcularTempoTotal(); // Garante que o tempo total está atualizado

        // Converte os dados do formulário para um objeto JavaScript
        const formData = {
            nome: document.getElementById('inputNome').value,
            fabrica: selectFabrica.value,
            departamento: selectDepartamento.value,
            data_inicio: dataInicialInput.value,
            hora_inicio: horaInicialInput.value,
            data_fim: dataFinalInput.value,
            hora_fim: horaFinalInput.value,
            tempo_decorrido: tempoTotalInput.value,
            observacao: document.getElementById('descricaoTarefa').value,
            // Categoria: Adicione um campo <select> no HTML para torná-lo dinâmico
            categoria: 'Desenvolvimento' 
        };

        // 2. Envia os dados para o Flask
        try {
            const response = await fetch('/lancar_horas', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const result = await response.json();

            if (response.ok) {
                alert(`Sucesso! Horas lançadas. ID: ${result.id}`);
                form.reset(); // Limpa o formulário
                
                // Reset manual dos inputs controlados e estado dos botões para a próxima tarefa
                tempoTotalInput.value = 'Calculado Automaticamente';
                btnInicioTarefa.disabled = false; // Habilita o Início
                btnFimTarefa.disabled = true; // Desabilita o Fim
            } else {
                alert(`Erro ao lançar horas: ${result.error}`);
            }
        } catch (error) {
            console.error('Erro de rede ou servidor:', error);
            alert('Erro de conexão. Tente novamente mais tarde.');
        }
    });

});

// Dicionário de exemplo para simular a dependência Fábrica -> Departamento
const departamentosPorFabrica = {
    'fabrica1': ['TI', 'Produção', 'Qualidade'],
    'fabrica2': ['TI', 'Logística', 'Financeiro'],
    'fabrica4': ['Produção', 'Manutenção'],
    'extrema': ['TI', 'Vendas'],
    'casabranca': ['Qualidade', 'RH'],
};

// Referências aos elementos do DOM
const selectFabrica = document.getElementById('selectFabrica');
const selectDepartamento = document.getElementById('selectDepartamento');
const selectCategoria = document.getElementById('selectCategoria');
const rowRfc = document.getElementById('rowRfc');
const inputRfc = document.getElementById('inputRfc');
const checkVincularTodo = document.getElementById('checkVincularTodo');
const selectTarefaTodoRow = document.getElementById('selectTarefaTodoRow');
const selectTarefa = document.getElementById('selectTarefa');

// ------------------------------------------------------------------
// Lógica de Dependência: Fábrica -> Departamento
// ------------------------------------------------------------------
selectFabrica.addEventListener('change', function() {
    const fabricaSelecionada = this.value;
    const departamentos = departamentosPorFabrica[fabricaSelecionada] || [];

    // Limpa e preenche o select de departamento
    selectDepartamento.innerHTML = '';
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = '-- Selecione o Departamento --';
    defaultOption.disabled = true;
    defaultOption.selected = true;
    selectDepartamento.appendChild(defaultOption);

    departamentos.forEach(departamento => {
        const option = document.createElement('option');
        option.value = departamento.toLowerCase();
        option.textContent = departamento;
        selectDepartamento.appendChild(option);
    });
    
    selectDepartamento.disabled = false;
});


// ------------------------------------------------------------------
// Lógica de Dependência: Categoria -> RFC
// ------------------------------------------------------------------
selectCategoria.addEventListener('change', function() {
    // Se a categoria for 'desenvolvimento', mostra o campo RFC e torna-o obrigatório
    if (this.value === 'desenvolvimento') {
        rowRfc.style.display = 'flex'; // Mostra a linha
        inputRfc.required = true;      // Torna o campo obrigatório
    } else {
        rowRfc.style.display = 'none'; // Esconde a linha
        inputRfc.required = false;     // Remove a obrigatoriedade
        inputRfc.value = '';           // Limpa o valor
    }
});


// ------------------------------------------------------------------
// Lógica de Vincular To Do
// ------------------------------------------------------------------
checkVincularTodo.addEventListener('change', function() {
    if (this.checked) {
        selectTarefaTodoRow.style.display = 'flex';
        selectTarefa.required = true;
    } else {
        selectTarefaTodoRow.style.display = 'none';
        selectTarefa.required = false;
        selectTarefa.value = '';
    }
});


// ------------------------------------------------------------------
// Lógica de Timer e Cálculo de Tempo (Exemplo)
// ------------------------------------------------------------------

// (Aqui você adicionaria o código completo para os botões Início Tarefa / Fim Tarefa, 
// o cálculo de tempo e o envio do formulário, conforme seu projeto original.)
// Exemplo de Timer/Cálculo de Tempo:

const btnInicioTarefa = document.getElementById('btnInicioTarefa');
const btnFimTarefa = document.getElementById('btnFimTarefa');
const dataInicial = document.getElementById('dataInicial');
const horaInicial = document.getElementById('horaInicial');
const dataFinal = document.getElementById('dataFinal');
const horaFinal = document.getElementById('horaFinal');
const tempoTotal = document.getElementById('tempoTotal');

let startTime = null;
let intervalId = null;

function updateTimeDisplay() {
    if (!startTime) return;

    const now = new Date();
    const duration = now - startTime;
    
    const seconds = Math.floor((duration / 1000) % 60);
    const minutes = Math.floor((duration / (1000 * 60)) % 60);
    const hours = Math.floor((duration / (1000 * 60 * 60)));

    tempoTotal.value = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

btnInicioTarefa.addEventListener('click', () => {
    startTime = new Date();
    
    // Define Data/Hora Inicial
    dataInicial.value = startTime.toISOString().substring(0, 10);
    horaInicial.value = startTime.toTimeString().substring(0, 8);

    tempoTotal.value = '00:00:00';
    btnInicioTarefa.disabled = true;
    btnFimTarefa.disabled = false;

    // Inicia o timer
    intervalId = setInterval(updateTimeDisplay, 1000);
});

btnFimTarefa.addEventListener('click', () => {
    if (!startTime) return;

    clearInterval(intervalId);
    
    const endTime = new Date();
    
    // Define Data/Hora Final
    dataFinal.value = endTime.toISOString().substring(0, 10);
    horaFinal.value = endTime.toTimeString().substring(0, 8);
    
    // Força o cálculo final para a precisão
    const duration = endTime - startTime;
    const seconds = Math.floor((duration / 1000) % 60);
    const minutes = Math.floor((duration / (1000 * 60)) % 60);
    const hours = Math.floor((duration / (1000 * 60 * 60)));

    tempoTotal.value = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;


    btnInicioTarefa.disabled = false;
    btnFimTarefa.disabled = true;
    startTime = null; 
});


// Lógica de envio do formulário (apenas um exemplo de prevenção)
document.getElementById('formLancamentoHoras').addEventListener('submit', function(event) {
    event.preventDefault();
    
    // Você faria a validação final e a chamada AJAX/Fetch aqui
    alert('Horas Lançadas! (Funcionalidade de envio simulada)');
    // console.log({
    //     nome: document.getElementById('inputNome').value,
    //     fabrica: selectFabrica.value,
    //     departamento: selectDepartamento.value,
    //     categoria: selectCategoria.value,
    //     rfc: inputRfc.value,
    //     tempo: tempoTotal.value,
    //     // ... outros campos
    // });
});
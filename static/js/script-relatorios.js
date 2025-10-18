document.addEventListener('DOMContentLoaded', function() {
    // Referências aos elementos do DOM
    const formFiltros = document.querySelector('form.row.g-3.align-items-end');
    const dataInicioInput = document.getElementById('dataInicio');
    const dataFimInput = document.getElementById('dataFim');
    const filtroCategoriaSelect = document.getElementById('filtroCategoria');
    const chartContainer = document.getElementById('chartContainer');
    const chartTypeRadios = document.querySelectorAll('input[name="chart-type"]');
    const btnPdf = document.querySelector('.btn-outline-danger');
    const btnExcel = document.querySelector('.btn-outline-success');

    // Dicionário para mapear IDs/títulos dos gráficos
    const chartTitles = {
        'chartBarra': 'Horas Totais por Categoria',
        'chartLinha': 'Tendência de Horas no Período',
        'chartPizza': 'Distribuição Percentual de Horas'
    };

    // Variável para armazenar os dados brutos, caso a exportação precise deles.
    let dadosLancamentos = [];

    // --------------------------------------------------------
    // FUNÇÃO CENTRAL PARA BUSCAR DADOS DO BACKEND (Tabela 'lancamentos')
    // --------------------------------------------------------
    async function buscarDadosRelatorio(filtros) {
        // **Este é o ponto onde você faria a chamada real para sua API/Backend**
        // Exemplo de uma chamada real usando Fetch:
        /*
        try {
            const response = await fetch('/api/relatorio/lancamentos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(filtros)
            });
            if (!response.ok) throw new Error('Falha ao buscar dados.');
            const data = await response.json();
            return data.lancamentos; // Supondo que o backend retorna um array de lançamentos
        } catch (error) {
            console.error('Erro na busca de dados:', error);
            return [];
        }
        */

        // SIMULAÇÃO DE DADOS MOCADOS (Remover em produção)
        console.log("Simulando busca de dados com filtros:", filtros);
        await new Promise(resolve => setTimeout(resolve, 500)); // Simula latência de rede
        
        const dadosSimulados = [
            { categoria: 'Trabalho', horas: Math.floor(Math.random() * 50) + 10 },
            { categoria: 'Pessoal', horas: Math.floor(Math.random() * 20) + 5 },
            { categoria: 'Estudos', horas: Math.floor(Math.random() * 30) + 8 }
        ];

        // Filtra pelo valor da categoria, se não for "Todas as Categorias"
        if (filtros.categoria !== 'Todas as Categorias') {
             return dadosSimulados.filter(d => d.categoria === filtros.categoria);
        }

        return dadosSimulados; 
    }
    
    // --------------------------------------------------------
    // FUNÇÃO PARA RENDERIZAR O GRÁFICO (Simulada)
    // --------------------------------------------------------
    function renderizarGrafico(tipo, dados) {
        // Limpa o container
        chartContainer.innerHTML = `<canvas id="meuGrafico" width="400" height="200"></canvas>`;
        
        const titulo = chartTitles[tipo] || 'Visualização do Relatório';

        // Atualiza o título do relatório
        const cardTitle = document.querySelector('.card.p-4.shadow-sm h5');
        if (cardTitle) {
             cardTitle.textContent = 'Visualização do Relatório: ' + titulo;
        }

        if (dados.length === 0) {
            chartContainer.innerHTML = `<p class="text-warning mt-3"><i class="fas fa-exclamation-triangle"></i> Nenhum lançamento encontrado para os filtros selecionados.</p>`;
            return;
        }

        const labels = dados.map(d => d.categoria);
        const dataValues = dados.map(d => d.horas);

        // **A partir daqui, você usaria uma biblioteca de gráficos como Chart.js**
        // Exemplo simplificado (você precisaria ter o Chart.js incluído no base.html):
        /* new Chart(document.getElementById('meuGrafico').getContext('2d'), {
            type: tipo.replace('chart', '').toLowerCase(), // 'barra' -> 'bar', 'linha' -> 'line', 'pizza' -> 'pie'
            data: {
                labels: labels,
                datasets: [{
                    label: 'Horas Registradas',
                    data: dataValues,
                    backgroundColor: ['#007bff', '#28a745', '#ffc107'] // Cores de exemplo
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
        */
       
        // Placeholder visual para mostrar que os dados foram recebidos:
        const listaDados = dados.map(d => `<li>${d.categoria}: ${d.horas} horas</li>`).join('');
        chartContainer.insertAdjacentHTML('beforeend', `
            <div class="alert alert-success mt-3" role="alert">
                <p><strong>Gráfico Renderizado: ${titulo}</strong></p>
                <p>Foram encontrados ${dados.length} conjuntos de dados:</p>
                <ul>${listaDados}</ul>
                <p class="small text-muted">A integração real do gráfico deve ser feita aqui.</p>
            </div>
        `);
    }

    // --------------------------------------------------------
    // 1. Lógica de Aplicação de Filtros (Chama a busca de dados)
    // --------------------------------------------------------
    formFiltros.addEventListener('submit', async function(event) {
        event.preventDefault(); 

        const dataInicio = dataInicioInput.value;
        const dataFim = dataFimInput.value;
        const categoria = filtroCategoriaSelect.options[filtroCategoriaSelect.selectedIndex].text;
        const tipoGraficoAtual = document.querySelector('input[name="chart-type"]:checked').id;

        if (!dataInicio || !dataFim) {
             alert('Por favor, selecione as datas de Início e Fim.');
             return;
        }

        chartContainer.innerHTML = `<div class="text-center mt-5"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Carregando...</span></div><p class="mt-2">Carregando dados da tabela 'lancamentos'...</p></div>`;

        const filtros = {
            data_inicio: dataInicio,
            data_fim: dataFim,
            categoria: categoria
        };
        
        // 1. Buscar os dados do backend
        dadosLancamentos = await buscarDadosRelatorio(filtros);

        // 2. Renderizar o gráfico com base no tipo selecionado
        renderizarGrafico(tipoGraficoAtual, dadosLancamentos);
    });

    // --------------------------------------------------------
    // 2. Lógica de Seleção do Tipo de Gráfico
    // --------------------------------------------------------
    chartTypeRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            if (this.checked && dadosLancamentos.length > 0) {
                // Se já houver dados carregados, apenas renderiza com o novo tipo
                renderizarGrafico(this.id, dadosLancamentos);
            } else if (this.checked) {
                // Se não houver dados, exibe a mensagem de placeholder
                chartContainer.innerHTML = `<p class="text-muted">Selecione os filtros e clique em "Aplicar" para carregar o gráfico. (Gráfico do tipo: <strong>${chartTitles[this.id]}</strong>)</p>`;
            }
        });
    });

    // --------------------------------------------------------
    // 3. Lógica de Exportação
    // --------------------------------------------------------
    btnPdf.addEventListener('click', function() {
        if (dadosLancamentos.length === 0) {
            alert('Não há dados carregados para exportar. Aplique um filtro primeiro.');
            return;
        }
        alert(`Exportando ${dadosLancamentos.length} registros para PDF...`);
    });

    btnExcel.addEventListener('click', function() {
        if (dadosLancamentos.length === 0) {
            alert('Não há dados carregados para exportar. Aplique um filtro primeiro.');
            return;
        }
        alert(`Exportando ${dadosLancamentos.length} registros para Excel...`);
    });
    
    // Define o estado inicial do container
    document.getElementById('chartBarra').dispatchEvent(new Event('change'));
});


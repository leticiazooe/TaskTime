document.getElementById('loginForm').addEventListener('submit', function(event) {
    
    // 1. Coleta os valores
    const email = document.getElementById('inputEmail').value;
    const senha = document.getElementById('inputSenha').value;

    // 2. Validação Simples Client-Side
    if (!email || !senha) {
        alert("Por favor, preencha o email e a senha para continuar.");
        event.preventDefault(); // Impede o envio do formulário ao servidor Flask
        return;
    }
    
    // Se passar na validação JS, o formulário será enviado ao Flask (POST).
    console.log("Tentativa de Login (Dados enviados ao servidor Flask)...");
});
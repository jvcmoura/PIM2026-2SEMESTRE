// ========== CONEXÃO COM A API (UltraFit.Api) ==========
// Endereço da API. Rode o backend com "dotnet run" (perfil http, porta 5260).
const API_URL = "http://localhost:5260";

/**
 * Faz uma requisição à API e devolve o JSON da resposta.
 * Em caso de erro, lança um Error com a mensagem enviada pela API
 * (campo "message") e o código HTTP em error.status.
 */
async function apiRequest(caminho, { metodo = "GET", corpo, token } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    let resposta;
    try {
        resposta = await fetch(API_URL + caminho, {
            method: metodo,
            headers,
            body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
        });
    } catch (e) {
        const erro = new Error("Não foi possível conectar ao servidor. Verifique se a API está ligada.");
        erro.semConexao = true;
        throw erro;
    }

    if (!resposta.ok) {
        let mensagem = `Erro inesperado (${resposta.status}).`;
        try {
            const dados = await resposta.json();
            if (dados.message) mensagem = dados.message;
            else if (dados.title) mensagem = dados.title; // erros de validação do ASP.NET
        } catch (e) {}
        const erro = new Error(mensagem);
        erro.status = resposta.status;
        throw erro;
    }

    if (resposta.status === 204) return null;
    return resposta.json();
}

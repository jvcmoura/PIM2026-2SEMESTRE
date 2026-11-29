/**
 * Ultra Fit Academia - Sistema de Cadastro
 * Funcionalidades: Validação, cadastro na API (banco de dados), integração com planos
 */

// ========== BENEFÍCIOS DOS PLANOS ==========
const beneficiosPlanos = {
    basico: [
        "Musculação completa",
        "Acesso em horário comercial (06h-18h)",
        "Avaliação física inicial",
        "App de acompanhamento",
        "Suporte via WhatsApp"
    ],
    premium: [
        "Musculação completa",
        "Aulas de grupo (Yoga, Pilates, Zumba)",
        "Avaliação física mensal",
        "Área cardio liberada",
        "Estacionamento incluso",
        "Toalha e chaveiro"
    ],
    ultra: [
        "Musculação completa",
        "Todas as aulas liberadas",
        "Personal trainer incluso",
        "Acesso 24h por dia",
        "Área premium VIP",
        "Cadeira de massagem",
        "Estacionamento VIP",
        "Acompanhamento nutricional"
    ]
};

// ========== PREÇOS DOS PLANOS ==========
const precosPlanos = {
    basico: 79,
    premium: 109,
    ultra: 149
};

// ========== NOMES DOS PLANOS ==========
const nomesPlanos = {
    basico: "Básico",
    premium: "Premium",
    ultra: "Ultra"
};

// ========== VARIÁVEIS GLOBAIS ==========
let planoAtual = null;

// Planos vindos da API, por tipo do site: { basico: { id, nomePlano, valor, ... } }
const planosApi = {};
let carregamentoPlanos = null;

// ========== PLANOS DO BANCO DE DADOS ==========
// Busca os planos na API (GET /api/planos) e liga cada botão do site
// ao plano de mesmo nome no banco. O preço exibido passa a ser o do banco.
function carregarPlanosApi() {
    if (!carregamentoPlanos) {
        carregamentoPlanos = apiRequest('/api/planos')
            .then(planos => {
                Object.keys(nomesPlanos).forEach(tipo => {
                    const plano = planos.find(p => p.ativo && p.nomePlano === nomesPlanos[tipo]);
                    if (plano) {
                        planosApi[tipo] = plano;
                        precosPlanos[tipo] = plano.valor;
                    }
                });
                if (planoAtual && document.getElementById('planoSelecionado').classList.contains('show')) {
                    exibirPlanoSelecionado(planoAtual);
                }
            })
            .catch(erro => {
                carregamentoPlanos = null; // permite tentar de novo no envio
                console.warn('Não foi possível carregar os planos da API:', erro.message);
            });
    }
    return carregamentoPlanos;
}

// ========== INICIALIZAÇÃO ==========
document.addEventListener('DOMContentLoaded', function() {
    initPlano();
    setupForm();
    setupCPFMask();
    setupPasswordToggles();
    loadSavedPlano();
    carregarPlanosApi();
});

// ========== 1. INICIALIZAR PLANO ==========
function initPlano() {
    const planoSaved = localStorage.getItem('planoEscolhido');
    
    if (planoSaved) {
        try {
            const plano = JSON.parse(planoSaved);
            planoAtual = plano.tipo;
            exibirPlanoSelecionado(plano.tipo);
            esconderOpcoesPlano();
            atualizarBeneficios(plano.tipo);
        } catch (e) {
            console.error('Erro ao ler plano:', e);
            mostrarOpcoesPlano();
        }
    } else {
        mostrarOpcoesPlano();
        setupPlanoButtons();
    }
}

// ========== 2. EXIBIR PLANO SELECIONADO ==========
function exibirPlanoSelecionado(plano) {
    const container = document.getElementById('planoSelecionado');
    
    container.innerHTML = `
        <div class="plano-nome">Plano ${nomesPlanos[plano]}</div>
        <div class="plano-preco">R$ ${precosPlanos[plano]} / mês</div>
        <div class="plano-badge">
            <i class="fas fa-check-circle"></i> Plano pré-selecionado
        </div>
    `;
    container.classList.add('show');
}

// ========== 3. MOSTRAR/ESCONDER OPÇÕES DE PLANO ==========
function mostrarOpcoesPlano() {
    const opcoes = document.getElementById('planosOpcoes');
    if (opcoes) opcoes.style.display = 'block';
}

function esconderOpcoesPlano() {
    const opcoes = document.getElementById('planosOpcoes');
    if (opcoes) opcoes.style.display = 'none';
}

// ========== 4. CONFIGURAR BOTÕES DE PLANO ==========
function setupPlanoButtons() {
    const buttons = document.querySelectorAll('.plano-option');
    
    buttons.forEach(button => {
        button.addEventListener('click', function() {
            buttons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            planoAtual = this.getAttribute('data-plano');
            atualizarBeneficios(planoAtual);
            
            const container = document.getElementById('planoSelecionado');
            container.classList.remove('show');
        });
    });
}

// ========== 5. ATUALIZAR BENEFÍCIOS ==========
function atualizarBeneficios(plano) {
    const beneficios = beneficiosPlanos[plano];
    const lista = document.getElementById('beneficiosList');
    
    if (beneficios) {
        lista.innerHTML = beneficios.map(beneficio => 
            `<li><i class="fas fa-check-circle"></i> ${beneficio}</li>`
        ).join('');
    }
}

// ========== 6. MÁSCARA DE CPF ==========
function setupCPFMask() {
    const cpfInput = document.getElementById('cpf');
    
    cpfInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        
        if (value.length > 11) {
            value = value.slice(0, 11);
        }
        
        if (value.length > 9) {
            value = value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        } else if (value.length > 6) {
            value = value.replace(/(\d{3})(\d{3})(\d{3})/, '$1.$2.$3');
        } else if (value.length > 3) {
            value = value.replace(/(\d{3})(\d{3})/, '$1.$2');
        } else if (value.length > 0) {
            value = value.replace(/(\d{3})/, '$1');
        }
        
        e.target.value = value;
    });
}

// ========== 7. CONFIGURAR TOGGLE DE SENHA ==========
function setupPasswordToggles() {
    const toggles = document.querySelectorAll('.toggle-password');
    
    toggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            const targetId = this.getAttribute('data-target');
            const input = document.getElementById(targetId);
            const icon = this.querySelector('i');
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });
}

// ========== 8. VALIDAR CPF ==========
function validarCPF(cpf) {
    cpf = cpf.replace(/[^\d]/g, '');
    if (cpf.length !== 11) return false;
    if (/^(\d)\1+$/.test(cpf)) return false;
    
    let soma = 0;
    let resto;
    
    for (let i = 1; i <= 9; i++) {
        soma += parseInt(cpf.substring(i - 1, i)) * (11 - i);
    }
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(9, 10))) return false;
    
    soma = 0;
    for (let i = 1; i <= 10; i++) {
        soma += parseInt(cpf.substring(i - 1, i)) * (12 - i);
    }
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(10, 11))) return false;
    
    return true;
}

// ========== 9. VALIDAR IDADE ==========
function validarIdade(dataNascimento) {
    const hoje = new Date();
    const nascimento = new Date(dataNascimento);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const mes = hoje.getMonth() - nascimento.getMonth();
    
    if (mes < 0 || (mes === 0 && hoje.getDate() < nascimento.getDate())) {
        idade--;
    }
    
    return idade >= 12;
}

// ========== 10. VALIDAR FORMULÁRIO ==========
function validarFormulario() {
    const nome = document.getElementById('nome').value.trim();
    const sobrenome = document.getElementById('sobrenome').value.trim();
    const dataNascimento = document.getElementById('dataNascimento').value;
    const cpf = document.getElementById('cpf').value;
    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;
    const confirmarSenha = document.getElementById('confirmarSenha').value;
    
    if (!nome || !sobrenome || !dataNascimento || !cpf || !email || !senha || !confirmarSenha) {
        mostrarErro('Por favor, preencha todos os campos');
        return false;
    }
    
    if (nome.length < 2) {
        mostrarErro('Nome deve ter pelo menos 2 caracteres');
        return false;
    }
    
    if (!validarCPF(cpf)) {
        mostrarErro('CPF inválido');
        return false;
    }
    
    if (!email.includes('@') || !email.includes('.')) {
        mostrarErro('Email inválido');
        return false;
    }
    
    if (senha.length < 4) {
        mostrarErro('A senha deve ter no mínimo 4 caracteres');
        return false;
    }
    
    if (senha !== confirmarSenha) {
        mostrarErro('As senhas não coincidem');
        return false;
    }
    
    if (!planoAtual) {
        mostrarErro('Por favor, selecione um plano');
        return false;
    }
    
    if (!validarIdade(dataNascimento)) {
        mostrarErro('Idade mínima para cadastro é 12 anos');
        return false;
    }
    
    return true;
}

// ========== 11. SALVAR ALUNO (NA API / BANCO DE DADOS) ==========
// Cria o aluno via POST /api/alunos com o plano escolhido. A API grava,
// numa única transação, o aluno (senha com hash BCrypt), a matrícula e a
// primeira mensalidade como Pendente. E-mail duplicado volta HTTP 409.
// Depende de ../js/config.js (apiRequest).
async function salvarAluno() {
    await carregarPlanosApi();
    const plano = planosApi[planoAtual];
    if (!plano) {
        mostrarErro('Não foi possível carregar os planos. Verifique se a API está ligada e tente novamente.');
        return false;
    }

    const nome = document.getElementById('nome').value.trim();
    const sobrenome = document.getElementById('sobrenome').value.trim();
    const nomeCompleto = `${nome} ${sobrenome}`;
    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;
    const dataNascimento = document.getElementById('dataNascimento').value;
    const cpf = document.getElementById('cpf').value;

    let alunoCriado;
    try {
        alunoCriado = await apiRequest('/api/alunos', {
            metodo: 'POST',
            corpo: { nome: nomeCompleto, email, senha, telefone: null, planoId: plano.id }
        });
    } catch (erro) {
        mostrarErro(erro.status === 409
            ? 'Este email já está cadastrado. Use outro email ou faça login.'
            : erro.message);
        return false;
    }

    // CPF e nascimento ainda não existem na API: ficam salvos no navegador
    // (sem a senha) para o painel do aluno do site exibir.
    const alunos = JSON.parse(localStorage.getItem('alunos')) || [];
    alunos.push({
        id: alunoCriado.id,
        nome: alunoCriado.nome,
        email: alunoCriado.email,
        cpf,
        dataNascimento,
        plano: planoAtual,
        planoNome: nomesPlanos[planoAtual],
        planoPreco: precosPlanos[planoAtual],
        dataMatricula: alunoCriado.dataCadastro
    });
    localStorage.setItem('alunos', JSON.stringify(alunos));

    localStorage.removeItem('planoEscolhido');

    return true;
}

// ========== 13. CONFIGURAR FORMULÁRIO ==========
function setupForm() {
    const form = document.getElementById('cadastroForm');
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        if (!validarFormulario()) {
            return;
        }
        
        const btn = document.querySelector('.btn-cadastrar');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cadastrando...';
        btn.disabled = true;
        
        salvarAluno().then(sucesso => {
            if (sucesso) {
                mostrarSucesso('Cadastro realizado com sucesso! Redirecionando...');

                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            } else {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    });
}

// ========== 14. MOSTRAR MENSAGEM DE ERRO ==========
function mostrarErro(mensagem) {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');
    
    successDiv.classList.remove('show');
    errorDiv.textContent = mensagem;
    errorDiv.classList.add('show');
    
    const form = document.querySelector('.cadastro-form');
    form.style.animation = 'shake 0.5s ease';
    setTimeout(() => {
        form.style.animation = '';
    }, 500);
    
    setTimeout(() => {
        errorDiv.classList.remove('show');
    }, 4000);
}

// ========== 15. MOSTRAR MENSAGEM DE SUCESSO ==========
function mostrarSucesso(mensagem) {
    const successDiv = document.getElementById('successMessage');
    const errorDiv = document.getElementById('errorMessage');
    
    errorDiv.classList.remove('show');
    successDiv.textContent = mensagem;
    successDiv.classList.add('show');
}

// ========== 16. CARREGAR PLANO SALVO ==========
function loadSavedPlano() {
    const planoSaved = localStorage.getItem('planoEscolhido');
    if (planoSaved) {
        try {
            const plano = JSON.parse(planoSaved);
            const buttons = document.querySelectorAll('.plano-option');
            buttons.forEach(btn => {
                if (btn.getAttribute('data-plano') === plano.tipo) {
                    btn.classList.add('active');
                }
            });
        } catch (e) {}
    }
}
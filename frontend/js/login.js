// Login integrado à API (UltraFit.Api): alunos e professores são
// autenticados no banco de dados via POST /api/auth/login.
// Depende de ../js/config.js (API_URL e apiRequest).

// ========== ADMINISTRADOR (LOCAL) ==========
// A API só tem os perfis Aluno e Professor. O painel administrativo
// continua com este acesso local, sem banco de dados.
const ADMIN_LOCAL = {
    id: 0,
    nome: "Administrador",
    email: "admin@ultrafit.com",
    senha: "admin123",
    tipo: "admin"
};

// ========== INICIALIZAR SISTEMA ==========
function initLoginSystem() {
    // Limpar sessão anterior
    localStorage.removeItem('usuarioLogado');
    localStorage.removeItem('alunoLogado');
    localStorage.removeItem('professorLogado');
    localStorage.removeItem('token');
}

// ========== SALVAR SESSÃO ==========
function salvarSessao(dadosUsuario, token) {
    localStorage.setItem('usuarioLogado', JSON.stringify(dadosUsuario));
    if (token) localStorage.setItem('token', token);

    if (dadosUsuario.tipo === 'aluno') {
        localStorage.setItem('alunoLogado', JSON.stringify(dadosUsuario));
    }
    if (dadosUsuario.tipo === 'professor') {
        localStorage.setItem('professorLogado', JSON.stringify(dadosUsuario));
    }
}

// ========== FUNÇÃO DE LOGIN ==========
async function fazerLogin(email, senha) {
    // Acesso local do administrador
    if (email === ADMIN_LOCAL.email && senha === ADMIN_LOCAL.senha) {
        const admin = {
            id: ADMIN_LOCAL.id,
            nome: ADMIN_LOCAL.nome,
            email: ADMIN_LOCAL.email,
            tipo: ADMIN_LOCAL.tipo,
            dataLogin: new Date().toISOString()
        };
        salvarSessao(admin);
        return { sucesso: true, tipo: admin.tipo, usuario: admin };
    }

    try {
        // A API devolve { token, nome, perfil } — perfil é "Aluno" ou "Professor"
        const sessao = await apiRequest('/api/auth/login', {
            metodo: 'POST',
            corpo: { email, senha }
        });

        const dadosUsuario = {
            id: null,
            nome: sessao.nome,
            email: email,
            tipo: sessao.perfil.toLowerCase(),
            dataLogin: new Date().toISOString()
        };

        // Para o aluno, busca o id e os dados do cadastro no banco
        if (dadosUsuario.tipo === 'aluno') {
            try {
                const perfil = await apiRequest('/api/me', { token: sessao.token });
                dadosUsuario.id = perfil.id;
                dadosUsuario.email = perfil.email;
                dadosUsuario.telefone = perfil.telefone;
                dadosUsuario.dataCadastro = perfil.dataCadastro;
            } catch (e) {
                console.warn('Não foi possível carregar o perfil do aluno:', e.message);
            }
        }

        salvarSessao(dadosUsuario, sessao.token);
        return { sucesso: true, tipo: dadosUsuario.tipo, usuario: dadosUsuario };
    } catch (erro) {
        return {
            sucesso: false,
            mensagem: erro.status === 401 ? 'Email ou senha incorretos' : erro.message
        };
    }
}

// ========== REDIRECIONAMENTO ==========
function redirecionarUsuario(tipo) {
    console.log('Redirecionando usuário tipo:', tipo);
    
    const caminhos = {
        'admin': 'Painel_Adm.html/paineladm.html',
        'aluno': 'Aluno/Alunos.html',
        'professor': 'Professores/professores.html'
    };
    
    const destino = caminhos[tipo];
    
    if (destino) {
        console.log('Redirecionando para:', destino);
        setTimeout(() => {
            window.location.href = destino;
        }, 500);
    } else {
        console.error('Tipo de usuário desconhecido:', tipo);
        mostrarErro('Erro ao redirecionar. Contate o suporte.');
    }
}

// ========== EXIBIR MENSAGEM DE ERRO ==========
function mostrarErro(mensagem) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = mensagem;
        errorDiv.classList.add('show');
        
        setTimeout(() => {
            errorDiv.classList.remove('show');
        }, 3000);
    } else {
        alert(mensagem);
    }
}

// ========== VALIDAR FORMULÁRIO ==========
function validarFormulario(email, senha) {
    if (!email || !senha) {
        mostrarErro('Por favor, preencha todos os campos');
        return false;
    }
    
    if (!email.includes('@')) {
        mostrarErro('Por favor, insira um email válido');
        return false;
    }
    
    if (senha.length < 4) {
        mostrarErro('A senha deve ter no mínimo 4 caracteres');
        return false;
    }
    
    return true;
}

// ========== EVENTO DE SUBMIT ==========
function setupLoginForm() {
    const form = document.getElementById('loginForm');
    
    if (!form) {
        console.error('Formulário não encontrado!');
        return;
    }
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const senha = document.getElementById('senha').value;
        
        if (!validarFormulario(email, senha)) {
            return;
        }
        
        const btn = document.querySelector('.btn-login');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Entrando...';
        btn.disabled = true;
        
        fazerLogin(email, senha).then(resultado => {
            if (resultado.sucesso) {
                btn.innerHTML = '<i class="fas fa-check"></i> Sucesso!';
                mostrarMensagemSucesso(`Bem-vindo, ${resultado.usuario.nome}!`);
                redirecionarUsuario(resultado.tipo);
            } else {
                btn.innerHTML = originalText;
                btn.disabled = false;
                mostrarErro(resultado.mensagem);
                document.getElementById('senha').value = '';
                document.getElementById('senha').focus();
            }
        });
    });
}

// ========== MENSAGEM DE SUCESSO ==========
function mostrarMensagemSucesso(mensagem) {
    const successDiv = document.createElement('div');
    successDiv.innerHTML = `
        <div style="
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 12px 24px;
            border-radius: 8px;
            font-family: 'Inter', sans-serif;
            font-size: 0.9rem;
            z-index: 9999;
            animation: slideInRight 0.3s ease;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        ">
            ✓ ${mensagem}
        </div>
    `;
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.remove();
    }, 2000);
}

// ========== MOSTRAR/ESCONDER SENHA ==========
function togglePassword() {
    const senhaInput = document.getElementById('senha');
    if (senhaInput) {
        const icon = document.querySelector('.toggle-password i');
        if (senhaInput.type === 'password') {
            senhaInput.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            senhaInput.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }
}

// ========== INICIALIZAR ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Sistema de login iniciado');
    initLoginSystem();
    setupLoginForm();
});

// ========== FUNÇÕES DE DEBUG ==========
function listarUsuarios() {
    alert('Os usuários agora ficam no banco de dados. Consulte pelo Swagger: ' + API_URL + '/swagger');
}

function limparTudo() {
    if (confirm('⚠️ Remover todos os usuários?')) {
        localStorage.clear();
        alert('✅ Dados limpos! Recarregue a página.');
        location.reload();
    }
}

window.listarUsuarios = listarUsuarios;
window.limparTudo = limparTudo;
window.togglePassword = togglePassword;
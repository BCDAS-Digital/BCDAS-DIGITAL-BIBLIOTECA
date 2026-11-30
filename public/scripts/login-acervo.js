
const exibirMensagemLogin = (texto, sucesso) => {
    const mensagem = document.getElementById("mensagem-login");

    mensagem.className = sucesso
        ? "alert alert-success"
        : "alert alert-danger";

    mensagem.textContent = texto;

    mensagem.hidden = false;
};


const alternarSenhaLogin = () => {
    const senha = document.getElementById("senha-login");
    const botao = document.getElementById("mostrar-senha");

    const mostrar = senha.type === "password";

    senha.type = mostrar
        ? "text"
        : "password";

    botao.textContent = mostrar
        ? "Ocultar"
        : "Mostrar";

    botao.setAttribute("aria-pressed", String(mostrar));
};


const realizarLoginAcervo = async (e) => {
    e.preventDefault();

    const email = document.getElementById("email-login").value.trim();
    const senha = document.getElementById("senha-login").value;

    const botao = document.getElementById("botao-login");
    const recuperar = document.getElementById("esqueci-senha");
    const mensagem = document.getElementById("mensagem-login");

    mensagem.hidden = true;

    botao.disabled = true;
    recuperar.disabled = true;

    botao.textContent = "Entrando...";

    try {
        await entrarAcervo(email, senha);

        window.location.replace("admin-acervo.html");

    } catch (error) {
        if (error.message === "ACESSO_NEGADO") {
            exibirMensagemLogin(
                "Este usuário não possui autorização administrativa.",
                false
            );

        } else if (error.code === "invalid_credentials") {
            exibirMensagemLogin(
                "E-mail ou senha inválidos.",
                false
            );

        } else {
            console.error("Erro ao realizar login:", error);

            exibirMensagemLogin(
                "Não foi possível realizar o login. Tente novamente.",
                false
            );
        }

    } finally {
        document.getElementById("senha-login").value = "";

        botao.disabled = false;
        recuperar.disabled = false;

        botao.textContent = "Entrar";
    }
};


const recuperarSenhaLogin = async () => {
    const campoEmail = document.getElementById("email-login");

    const botao = document.getElementById("esqueci-senha");

    const botaoLogin = document.getElementById("botao-login");

    if (!campoEmail.value.trim() || !campoEmail.checkValidity()) {
        exibirMensagemLogin(
            "Informe um e-mail válido para recuperar sua senha.",
            false
        );

        campoEmail.focus();

        return;
    }

    botao.disabled = true;
    botaoLogin.disabled = true;

    botao.textContent = "Enviando...";

    try {
        await solicitarRecuperacaoSenha(
            campoEmail.value.trim()
        );

        exibirMensagemLogin(
            "Caso o e-mail esteja cadastrado, você receberá instruções para recuperar sua senha.",
            true
        );

} catch (error) {
    console.error("Erro na recuperação de senha:", error);

    if (error.status === 429) {
        exibirMensagemLogin(
            "O limite de solicitações foi atingido. Aguarde alguns instantes antes de tentar novamente.",
            false
        );

    } else {
        exibirMensagemLogin(
            "Não foi possível solicitar a recuperação. Tente novamente mais tarde.",
            false
        );
    }
} finally {
        botao.disabled = false;
        botaoLogin.disabled = false;

        botao.textContent = "Esqueci minha senha";
    }
};


const iniciarLoginAcervo = async () => {
    const formulario = document.getElementById("form-login-acervo");

    formulario.addEventListener(
        "submit",
        realizarLoginAcervo
    );

    document.getElementById("mostrar-senha")
        .addEventListener(
            "click",
            alternarSenhaLogin
        );

    document.getElementById("esqueci-senha")
        .addEventListener(
            "click",
            recuperarSenhaLogin
        );

    try {
        const usuario = await obterAdministradorAcervo();

        if (usuario) {
            window.location.replace("admin-acervo.html");
        }

    } catch (error) {
        console.error("Erro ao consultar sessão:", error);
    }
};

document.addEventListener("DOMContentLoaded", iniciarLoginAcervo);

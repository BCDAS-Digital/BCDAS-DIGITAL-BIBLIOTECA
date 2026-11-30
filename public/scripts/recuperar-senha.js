
let recuperacaoAutorizada = false;

let tempoRecuperacao;


const exibirMensagemRecuperacao = (texto, sucesso) => {
    const mensagem = document.getElementById(
        "mensagem-recuperacao"
    );

    mensagem.className = sucesso
        ? "alert alert-success mt-3"
        : "alert alert-danger mt-3";

    mensagem.textContent = texto;

    mensagem.hidden = false;
};


const liberarFormularioRecuperacao = async () => {
    try {
        const usuario = await obterAdministradorAcervo();

        if (!usuario) {
            document.getElementById("status-recuperacao").textContent =
                "Usuário não possui acesso administrativo. Solicitação não autorizado.";

            return;
        }

        recuperacaoAutorizada = true;

        document.getElementById("status-recuperacao").hidden = true;

        document.getElementById("form-recuperacao").hidden = false;

    } catch (error) {
        console.error("Erro ao verificar recuperação:", error);

        document.getElementById("status-recuperacao").textContent =
            "Não foi possível verificar a recuperação.";
    }
};


supabaseClient.auth.onAuthStateChange((evento, sessao) => {
    if (evento === "PASSWORD_RECOVERY" && sessao) {
        clearTimeout(tempoRecuperacao);

        setTimeout(liberarFormularioRecuperacao, 0);
    }

    if (evento === "SIGNED_OUT") {
        recuperacaoAutorizada = false;

        document.getElementById("form-recuperacao").hidden = true;
    }
});


const redefinirSenhaAcervo = async (e) => {
    e.preventDefault();

    if (!recuperacaoAutorizada) {
        return;
    }

    const senha = document.getElementById("nova-senha").value;

    const confirmacao =
        document.getElementById("confirmar-senha").value;

    const botao = document.getElementById("botao-recuperacao");

    if (senha.length < 8) {
        exibirMensagemRecuperacao(
            "A senha deve possuir pelo menos 8 caracteres.",
            false
        );

        return;
    }

    if (senha !== confirmacao) {
        exibirMensagemRecuperacao(
            "As senhas informadas não são iguais.",
            false
        );

        return;
    }

    botao.disabled = true;

    botao.textContent = "Alterando...";

    try {
        await atualizarSenhaAcervo(senha);

    } catch (error) {
        console.error("Erro ao alterar senha:", error);

        exibirMensagemRecuperacao(
            "Não foi possível alterar a senha. Solicite um novo link caso o problema continue.",
            false
        );

        botao.disabled = false;

        botao.textContent = "Alterar senha";

        return;
    }

    recuperacaoAutorizada = false;

    document.getElementById("form-recuperacao").reset();

    document.getElementById("form-recuperacao").hidden = true;

    try {
        await sairAcervo();

        exibirMensagemRecuperacao(
            "Senha alterada com sucesso! Volte ao login para acessar sua conta.",
            true
        );

    } catch (error) {
        console.error("Erro ao encerrar sessão:", error);

        exibirMensagemRecuperacao(
            "A senha foi alterada, mas não foi possível encerrar a sessão. Utilize o botão Sair no painel administrativo.",
            false
        );
    }
};


const iniciarRecuperacaoAcervo = () => {
    document.getElementById("form-recuperacao")
        .addEventListener(
            "submit",
            redefinirSenhaAcervo
        );

    if (!recuperacaoAutorizada) {
        tempoRecuperacao = setTimeout(() => {
            if (!recuperacaoAutorizada) {
                document.getElementById("status-recuperacao").textContent =
                    "Link inválido ou expirado. Volte ao login e solicite um novo link.";
            }
        }, 15000);
    }
};

document.addEventListener(
    "DOMContentLoaded",
    iniciarRecuperacaoAcervo
);

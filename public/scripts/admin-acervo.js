
const encerrarSessaoAdmin = async () => {
    const botao = document.getElementById("sair-admin");

    const mensagem = document.getElementById("mensagem-admin");

    mensagem.hidden = true;

    botao.disabled = true;

    botao.textContent = "Saindo...";

    try {
        await sairAcervo();

        window.location.replace("login-acervo.html");

    } catch (error) {
        console.error("Erro ao encerrar sessão:", error);

        mensagem.textContent =
            "Não foi possível encerrar a sessão. Tente novamente.";

        mensagem.hidden = false;

        botao.disabled = false;

        botao.textContent = "Sair";
    }
};


const carregarDadosAdmin = async (usuario) => {
    const { data, error } = await supabaseClient
        .from("administradores")
        .select("nome, ativo")
        .eq("usuario_id", usuario.id)
        .single();

    if (error || !data || !data.ativo) {
        throw new Error("Administrador não autorizado");
    }

    document.getElementById("nome-admin").textContent =
        "Olá, " + data.nome;

    document.getElementById("email-admin").textContent =
        usuario.email;
};


const iniciarPainelAdmin = async () => {
    const usuario = await protegerPaginaAcervo();

    if (!usuario) {
        return;
    }

    try {
        await carregarDadosAdmin(usuario);

        document.getElementById("carregando-admin").hidden = true;

        document.getElementById("conteudo-admin").hidden = false;

        document.getElementById("sair-admin")
            .addEventListener(
                "click",
                encerrarSessaoAdmin
            );

    } catch (error) {
        console.error("Erro ao carregar administrador:", error);

        document.getElementById("carregando-admin").textContent =
            "Não foi possível verificar sua autorização.";

        document.getElementById("conteudo-admin").hidden = true;
    }
};

document.addEventListener("DOMContentLoaded", iniciarPainelAdmin);

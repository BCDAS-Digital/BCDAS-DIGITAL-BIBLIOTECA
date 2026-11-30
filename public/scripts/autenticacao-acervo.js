
const verificarAdministradorAcervo = async () => {
    const { data, error } = await supabaseClient
        .rpc("eh_administrador");

    if (error) {
        throw error;
    }

    return data === true;
};


const sairAcervo = async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        throw error;
    }
};


const entrarAcervo = async (email, senha) => {
    const { data, error } = await supabaseClient.auth
        .signInWithPassword({
            email: email,
            password: senha
        });

    if (error) {
        throw error;
    }

    try {
        const administrador = await verificarAdministradorAcervo();

        if (!administrador) {
            throw new Error("ACESSO_NEGADO");
        }

        return data.user;

    } catch (error) {
        await sairAcervo();

        throw error;
    }
};


const obterAdministradorAcervo = async () => {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        return null;
    }

    const administrador = await verificarAdministradorAcervo();

    if (!administrador) {
        return null;
    }

    return data.user;
};


const protegerPaginaAcervo = async () => {
    try {
        const usuario = await obterAdministradorAcervo();

        if (!usuario) {
            window.location.replace("login-acervo.html");

            return null;
        }

        return usuario;

    } catch (error) {
        console.error("Erro ao verificar autenticação:", error);

        window.location.replace("login-acervo.html");

        return null;
    }
};


const solicitarRecuperacaoSenha = async (email) => {

    const ambienteLocal = [

        "localhost",

        "127.0.0.1"

    ].includes(window.location.hostname);


    const paginaRecuperacao = ambienteLocal

        ? "recuperar-senha.html"

        : "recuperar-senha";


    const enderecoRecuperacao = new URL(

        paginaRecuperacao,

        window.location.href

    ).href;


    const { error } = await supabaseClient

        .auth

        .resetPasswordForEmail(

            email.trim(),

            {

                redirectTo: enderecoRecuperacao

            }

        );


    if (error) {

        throw error;

    }

};


const atualizarSenhaAcervo = async (senha) => {
    const { error } = await supabaseClient.auth
        .updateUser({
            password: senha
        });

    if (error) {
        throw error;
    }
};

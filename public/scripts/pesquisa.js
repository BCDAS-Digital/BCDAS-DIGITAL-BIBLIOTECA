const pesquisarPagina = () => {
    const formulario = document.getElementById("form-pesquisa");
    document.addEventListener("submit", (e) => {
        if(e.target.id === "form-pesquisa") {
            e.preventDefault();

            const pesquisa = document.getElementById("pesquisa").value
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .trim();

            const paginas = {
                "sobre": "inicial.html",
                "acervo": "acervo.html",
                "doacoes": "doacoes.html",
                "contato": "contato.html",
                "projetos": "projetos.html",
            };

            if (paginas[pesquisa]) {
                window.location.href = paginas[pesquisa];
            } else {
                alert("Pagina não encontrada")
            }
        }
    });
};

document.addEventListener("DOMContentLoaded", pesquisarPagina);
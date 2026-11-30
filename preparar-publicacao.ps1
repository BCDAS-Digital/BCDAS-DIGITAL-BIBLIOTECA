$ErrorActionPreference = "Stop"

$origem = $PSScriptRoot

$destino = Join-Path $origem "public"


if (Test-Path $destino) {

    Remove-Item $destino -Recurse -Force

}


New-Item `
    -ItemType Directory `
    -Path $destino `
    -Force | Out-Null


# Copiar páginas HTML da raiz.

Get-ChildItem `
    -Path $origem `
    -Filter "*.html" `
    -File |

ForEach-Object {

    Copy-Item $_.FullName -Destination $destino

}


# Copiar pastas necessárias para o frontend.

$pastas = @(

    "estilos",

    "scripts",

    "imagens"

)


foreach ($pasta in $pastas) {

    $caminho = Join-Path $origem $pasta

    if (Test-Path $caminho) {

        Copy-Item `
            -Path $caminho `
            -Destination $destino `
            -Recurse

    }

}

# Criar a pagina inicial padrao da hospedagem.

$paginaInicial = Join-Path $destino "inicial.html"

if (Test-Path $paginaInicial) {

    Copy-Item `
        -Path $paginaInicial `
        -Destination (Join-Path $destino "index.html") `
        -Force

}

Write-Host ""

Write-Host `
    "Pasta de publicacao criada com sucesso!" `
    -ForegroundColor Green

Write-Host $destino
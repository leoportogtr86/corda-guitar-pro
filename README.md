# Corda | Leitor Guitar Pro

**Site no GitHub Pages:** [Abrir Corda](https://leoportogtr86.github.io/corda-guitar-pro/)

Leitor de tablaturas Guitar Pro com seleção de faixas, zoom e reprodução.

[Visitar o site publicado](https://corda-guitar-pro.leoporto.chatgpt.site)

## Como rodar localmente

O projeto estático está em `dist/` e não precisa de instalação de dependências.

```bash
python3 -m http.server 8000 --directory dist
```

Abra http://localhost:8000 no navegador.

## Sobre o projeto

Abra um arquivo Guitar Pro, selecione a faixa e ajuste o zoom. O exemplo `dist/primeiros-acordes.gp` acompanha a cópia. A biblioteca alphaTab e os recursos de notação e áudio ficam em `dist/vendor/`; consulte as licenças incluídas.

## Sobre esta cópia

Exportação do código da versão 1 do site. Este repositório não altera nem republica o site hospedado e não inclui credenciais nem dados de produção.

# S&A Soluções Informáticas — Site Informativo

Site informativo estático da **S&A Soluções Informáticas**: assistência técnica, websites, lojas online e acompanhamento contínuo. Sem login, sem base de dados, sem custo de alojamento — os pedidos são feitos por email.

**Site publicado:** https://pedrosousa-dev13.github.io/S-A_SolucoesInformaticas/

## Contacto

- **Email:** sasolucoesinformaticas@gmail.com
- **Horário:** segunda a sexta, 09:00–18:00 (Europa/Lisboa)

## Build local

```powershell
./build.ps1
```

Abre o resultado em `dist/` (por exemplo com `python -m http.server` dentro de `dist/`).

## Estrutura

- `templates/` — páginas HTML (fonte de verdade do conteúdo).
- `assets/` — CSS, JS, imagens e Bootstrap.
- `site.config.json` — contacto, base path e URL canónica.
- `build.ps1` — gera `dist/` a partir de `templates/` + `assets/`.
- `.github/workflows/static-pages.yml` — publica em GitHub Pages no push para `main`.

## Notas

- Sem segredos nem dados sensíveis no repositório.
- O site não tem formulários nem área de cliente; pedidos são por email.
- Para atualizar o site, edita `templates/` e/ou `site.config.json`, corre `./build.ps1` e faz push.
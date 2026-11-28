# S&A Soluções Informáticas — Site Informativo

Site informativo estático da **S&A Soluções Informáticas**: assistência técnica, websites, lojas online e acompanhamento contínuo. Sem login, sem base de dados, sem custo de alojamento — os pedidos são feitos por email.

## Publicar no GitHub Pages

1. Criar um repositório no GitHub (nome sugerido: `s-a-solucoes` ou `sasolucoes`).
2. `git remote add origin https://github.com/<utilizador>/<repo>.git`
3. `git push -u origin main`
4. GitHub → Settings → Pages → Source: **GitHub Actions**.
5. Ajustar `site.config.json`:
   - Se o site ficar em `https://<utilizador>.github.io/<repo>/`, alterar `base` para `/<repo>/` e `siteUrl` para o URL final.
   - Se for domínio próprio ou user site (`<utilizador>.github.io`), manter `base` em `/`.
   - Preencher `contactPhone` e `contactAddress` se quiseres (a página de Contactos mostra só o email por defeito).

## Build local

```powershell
./build.ps1
```

Abre o resultado em `dist/` (por exemplo com `python -m http.server` dentro de `dist/`).

## Estrutura

- `templates/` — páginas HTML (fonte de verdade do conteúdo).
- `assets/` — CSS, JS, imagens e Bootstrap (copiados do projeto original).
- `site.config.json` — contacto, base path e URL canónica.
- `build.ps1` — gera `dist/` a partir de `templates/` + `assets/`.
- `.github/workflows/static-pages.yml` — publica em GitHub Pages.

## Contacto

- Email: `sasolucoesinformaticas@gmail.com`
- Horário: segunda a sexta, 09:00–18:00 (Europa/Lisboa)

## Notas

- Sem segredos nem dados sensíveis no repositório.
- O site não tem formulários nem área de cliente; pedidos são por email.
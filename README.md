# Editorial Calendar Wallpaper

![Preview do Editorial Calendar Wallpaper — Agosto 2026](preview.png)

Calendário minimalista em tela cheia inspirado em design editorial suíço (*grade de 4 faixas horizontais*, tipografia neo-grotesca e paleta distinta para cada um dos 12 meses).

> Inspiração visual: *2026 Calendar Wallpaper* por `@robert.mccombe`.

## Recursos

- **Grade editorial de 4 faixas** com linhas horizontais sutis e alinhamento em 3 colunas no topo.
- **Paleta completa dos 12 meses** com contraste automático claro/escuro e personalização de cores por mês.
- **Qualquer ano**: calcula automaticamente dias do mês, fins de semana, dia inicial/final e anos bissextos.
- **EN / PT-BR**: alternância instantânea entre inglês e português.
- **Galeria 4×3 (`G`)**: visão geral dos 12 meses em uma única tela.
- **Exportação PNG em alta resolução**: Full HD (`1920×1080`), QHD (`2560×1440`), 4K (`3840×2160`), Ultrawide (`3440×1440`) ou pacote com os 12 meses.
- **Modo Wallpaper**: barra flutuante com auto-hide, tela cheia (`F`) e opção de margem segura para taskbar/dock.
- **Zero dependências / zero build**: HTML, CSS e JavaScript puros.

## Atalhos de teclado

| Tecla | Ação |
| --- | --- |
| `←` / `→` | Mês anterior / próximo |
| `↑` / `↓` | Próximo / anterior ano |
| `G` | Abrir/fechar galeria de 12 meses |
| `F` | Alternar tela cheia |
| `Esc` | Fechar painéis/galeria |

## Parâmetros de URL

Útil para usar em **Lively Wallpaper**, **Wallpaper Engine** ou favoritos:

- `?month=8` — mês de `1` a `12`
- `?year=2026` — ano desejado (`1970`–`2100`)
- `?lang=pt` ou `?lang=en` — idioma
- `?pure=1` — inicia sem exibir a barra flutuante

Exemplo: `?month=8&year=2026&lang=pt&pure=1`

## Uso local

Abra `index.html` diretamente no navegador ou sirva a pasta com qualquer servidor estático:

```bash
python -m http.server 8000
```

## Demo

Publicado via GitHub Pages em `https://sena295.github.io/calendar-wallpaper/`.

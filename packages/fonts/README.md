# Motive fonts

`@motive/fonts/style.css` registers the web fonts and defines `--mt-fonts` for UI text and `--mt-fonts-mono` for code. The [UI stylesheet](../ui/src/style/main.css) imports it for the simulator and Storybook. No external font service is needed.

The [TypeScript entry point](src/index.ts) exports `katexRegular` and `katexItalic`. Each provides a family name and a list of local asset URLs for the canvas. Pixi loads these separately from the UI fonts.

| Family | Source | Weight |
| --- | --- | --- |
| Noto Sans CJK SC | [Noto CJK 2.004](https://github.com/notofonts/noto-cjk/tree/main/Sans/Variable/TTF) | 100–900 |
| Google Sans Code | [Google Fonts 6.001](https://github.com/google/fonts/tree/main/ofl/googlesanscode) | 300–800, upright and italic |
| KaTeX Main | [KaTeX](https://github.com/KaTeX/KaTeX) 0.0.4 font files | Regular and italic |

The fonts are distributed under the [SIL Open Font License](OFL.txt). The variable fonts were converted from TTF to WOFF2 with FontTools.

## Updating the UI subset

The browser first uses `NotoSansCJKsc-VF-UI.woff2` for the bundled translations and examples. It loads the full variable font when text contains additional glyphs. New translations work without rebuilding the subset.

To refresh the subset, collect the characters used by the simulator, UI and Storybook examples in a UTF-8 file named `strings.txt`. Run the following command with FontTools and Brotli installed, then replace the subset in [src](src/).

```sh
pyftsubset NotoSansCJKsc-VF.ttf --flavor=woff2 --output-file=NotoSansCJKsc-VF-UI.woff2 \
  --text-file=strings.txt --layout-features='*' --name-IDs='*' --name-languages='*' \
  --unicodes='U+0000-024F,U+0300-03FF,U+2000-206F,U+2070-209F,U+2100-214F,U+2190-22FF,U+3000-303F,U+FF00-FFEF'
```

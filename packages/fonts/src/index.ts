import italicWoff2 from "./KaTeX_Main-Italic.woff2";
import italicWoff from "./KaTeX_Main-Italic.woff";
import italicTtf from "./KaTeX_Main-Italic.ttf";
import regularWoff2 from "./KaTeX_Main-Regular.woff2";
import regularWoff from "./KaTeX_Main-Regular.woff";
import regularTtf from "./KaTeX_Main-Regular.ttf";

export const katexRegular = {
  family: "KaTeX-Regular",
  src: [regularWoff2, regularWoff, regularTtf]
};

export const katexItalic = {
  family: "KaTeX-Italic",
  src: [italicWoff2, italicWoff, italicTtf]
};

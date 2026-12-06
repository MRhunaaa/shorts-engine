// Language / script setting for captions, titles and labels. Latin-script languages (Malay, Indonesian, English, Spanish, ...)
// need nothing. For other scripts set SCRIPT so a Noto fallback font is loaded and appended to every font family:
//   "kr" Korean · "jp" Japanese · "sc" Chinese (simplified) · "th" Thai · "ar" Arabic · "hi" Hindi (Devanagari) · "latin" none.
export const SCRIPT: "latin" | "kr" | "jp" | "sc" | "th" | "ar" | "hi" = "latin";

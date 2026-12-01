import * as DocumentPicker from "expo-document-picker";
import AudioEngine from "./index";

let selecionando = false;

export async function selecionarArquivo(
  options: DocumentPicker.DocumentPickerOptions,
): Promise<DocumentPicker.DocumentPickerResult> {
  if (selecionando) {
    return {
      canceled: true,
      assets: null,
    };
  }

  selecionando = true;

  try {
    const tipo = options.type === "video/*" ? "video" : "audio";

    if (AudioEngine?.abrirArchive) {
      const resultado = await AudioEngine.abrirArchive(
        tipo,
        options.multiple ?? false,
      );

      if (resultado.available) {
        if (resultado.canceled || !resultado.assets.length) {
          return {
            canceled: true,
            assets: null,
          };
        }

        return {
          canceled: false,
          assets: resultado.assets.map((arquivo) => ({
            ...arquivo,
            lastModified: 0,
          })),
        };
      }
    }

    return await DocumentPicker.getDocumentAsync(options);
  } finally {
    selecionando = false;
  }
}
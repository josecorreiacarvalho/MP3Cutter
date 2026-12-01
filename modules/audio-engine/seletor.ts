import * as DocumentPicker from "expo-document-picker";
import AudioEngine from "./index";

export async function selecionarArquivo(
  options: DocumentPicker.DocumentPickerOptions,
): Promise<DocumentPicker.DocumentPickerResult> {
  const tipo = options.type === "video/*" ? "video" : "audio";

  if (AudioEngine?.abrirArchive) {
    try {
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
    } catch (error) {
      console.warn("Falha ao abrir Archive:", error);
    }
  }

  return DocumentPicker.getDocumentAsync(options);
}
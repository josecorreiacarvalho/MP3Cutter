import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";

const CHAVE = "@MP3Cutter:pasta";
const SAF = FileSystem.StorageAccessFramework;

export async function obterPasta(): Promise<string | null> {
  return AsyncStorage.getItem(CHAVE);
}

export async function escolherPasta(
  criarSubpasta = false
): Promise<string | null> {
  const permissao =
    await SAF.requestDirectoryPermissionsAsync();

  if (!permissao.granted) return null;

  let pasta = permissao.directoryUri;

  if (criarSubpasta) {
    pasta = await SAF.makeDirectoryAsync(
      pasta,
      "MP3Cutter"
    );
  }

  await AsyncStorage.setItem(CHAVE, pasta);

  return pasta;
}

export function nomePasta(uri: string): string {
  try {
    const caminho = decodeURIComponent(uri);
    return caminho.split(":").pop() || caminho;
  } catch {
    return uri;
  }
}

export async function salvarRecorte(
  origem: string,
  nome: string,
  formato: "mp3" | "wav"
): Promise<string> {
  const pasta = await obterPasta();

  if (!pasta) {
    throw new Error(
      "Configure a pasta de armazenamento em Ajustes."
    );
  }

  const nomeSeguro =
    nome
      .trim()
      .replace(/\.(mp3|wav)$/i, "")
      .replace(/[\\/:*?"<>|]/g, "_") || "Recorte";

  const mimeType =
    formato === "mp3" ? "audio/mpeg" : "audio/wav";

  const destino = await SAF.createFileAsync(
    pasta,
    `${nomeSeguro}.${formato}`,
    mimeType
  );

  try {
    const dados = await FileSystem.readAsStringAsync(
      origem,
      {
        encoding: FileSystem.EncodingType.Base64,
      }
    );

    await FileSystem.writeAsStringAsync(
      destino,
      dados,
      {
        encoding: FileSystem.EncodingType.Base64,
      }
    );

    return destino;
  } catch (erro) {
    await FileSystem.deleteAsync(destino, {
      idempotent: true,
    }).catch(() => {});

    throw erro;
  }
}

export async function listarRecortes(): Promise<string[]> {
  const pasta = await obterPasta();

  if (!pasta) return [];

  const arquivos = await SAF.readDirectoryAsync(pasta);

  return arquivos.filter(uri =>
    /\.(mp3|wav)$/i.test(decodeURIComponent(uri))
  );
}
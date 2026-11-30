import { requireOptionalNativeModule } from "expo";

export type ArchiveAsset = {
  uri: string;
  name: string;
  size: number;
  mimeType: string;
};

export type ArchivePickerResult = {
  available: boolean;
  canceled: boolean;
  assets: ArchiveAsset[];
};

type AudioEngineModule = {
  abrirArchive(
    tipo: "audio" | "video",
    multiplo: boolean
  ): Promise<ArchivePickerResult>;

  verificar(): Promise<boolean>;

  extrairOndas(
    uri: string,
    quantidade: number
  ): Promise<number[]>;

  recortar(
    uri: string,
    inicio: number,
    fim: number,
    fadeIn: number,
    fadeOut: number,
    volume: number
  ): Promise<string>;

  recortarMp3(
    uri: string,
    inicio: number,
    fim: number,
    fadeIn: number,
    fadeOut: number,
    volume: number,
    bitrate: number
  ): Promise<string>;

  converterVideoMp3(
    uri: string,
    bitrate: number
  ): Promise<string>;

  unirAudios(
    uris: string[],
    bitrate: number
  ): Promise<string>;
};

const AudioEngine =
  requireOptionalNativeModule<AudioEngineModule>(
    "AudioEngine"
  );

export default AudioEngine;
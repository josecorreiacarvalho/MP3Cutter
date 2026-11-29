import { requireOptionalNativeModule } from "expo";

type AudioEngineModule = {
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
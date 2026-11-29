import { requireOptionalNativeModule } from "expo";

type AudioEngineModule = {
  verificar(): Promise<boolean>;
  extrairOndas(uri: string, quantidade: number): Promise<number[]>;
  recortar(
    uri: string,
    inicio: number,
    fim: number,
    fadeIn: number,
    fadeOut: number,
    volume: number
  ): Promise<string>;
};

export default requireOptionalNativeModule<AudioEngineModule>("AudioEngine");
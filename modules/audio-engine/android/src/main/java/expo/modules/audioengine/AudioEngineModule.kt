package expo.modules.audioengine

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AudioEngineModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("AudioEngine")

        AsyncFunction("verificar") {
            true
        }

        AsyncFunction("extrairOndas") {
            uri: String, quantidade: Int ->
            val context = appContext.reactContext
                ?: error("Contexto indisponivel.")

            AudioWaveform.extrair(context, uri, quantidade)
        }

        AsyncFunction("recortar") {
            uri: String,
            inicio: Double,
            fim: Double,
            fadeIn: Double,
            fadeOut: Double,
            volume: Double ->

            val context = appContext.reactContext
                ?: error("Contexto indisponivel.")

            AudioExport.recortar(
                context, uri, inicio, fim,
                fadeIn, fadeOut, volume
            )
        }
    }
}
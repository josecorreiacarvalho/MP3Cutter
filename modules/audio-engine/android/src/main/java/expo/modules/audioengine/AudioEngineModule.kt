package expo.modules.audioengine

import android.net.Uri
import java.io.File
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
                ?: error("Contexto indisponível.")

            AudioWaveform.extrair(
                context,
                uri,
                quantidade
            )
        }

        AsyncFunction("recortar") {
            uri: String,
            inicio: Double,
            fim: Double,
            fadeIn: Double,
            fadeOut: Double,
            volume: Double ->

            val context = appContext.reactContext
                ?: error("Contexto indisponível.")

            AudioExport.recortar(
                context,
                uri,
                inicio,
                fim,
                fadeIn,
                fadeOut,
                volume
            )
        }

        AsyncFunction("recortarMp3") {
            uri: String,
            inicio: Double,
            fim: Double,
            fadeIn: Double,
            fadeOut: Double,
            volume: Double,
            bitrate: Int ->

            val context = appContext.reactContext
                ?: error("Contexto indisponível.")

            val wavUri = AudioExport.recortar(
                context,
                uri,
                inicio,
                fim,
                fadeIn,
                fadeOut,
                volume
            )

            val wav = File(
                Uri.parse(wavUri).path
                    ?: error("Arquivo inválido.")
            )

            val mp3 = File(
                wav.parentFile,
                wav.nameWithoutExtension + ".mp3"
            )

            try {
                Mp3Encoder.converter(
                    wav,
                    mp3,
                    bitrate
                )

                Uri.fromFile(mp3).toString()

            } finally {
                wav.delete()
            }
        }
    }
}
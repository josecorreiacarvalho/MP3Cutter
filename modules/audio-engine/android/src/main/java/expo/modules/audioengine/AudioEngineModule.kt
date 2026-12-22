package expo.modules.audioengine

import android.app.Activity
import android.content.Intent
import android.content.ActivityNotFoundException
import android.net.Uri
import android.provider.OpenableColumns
import java.io.File
import java.util.UUID
import java.util.concurrent.atomic.AtomicLong
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AudioEngineModule : Module() {

    private var pickerPromise: Promise? = null
    private val pickerRequestCode = 7821
    private val geracaoOndas = AtomicLong(0)

    override fun definition() = ModuleDefinition {
        Name("AudioEngine")
        Events("onWaveformProgress")

        AsyncFunction("abrirArchive") {
            tipo: String, multiplo: Boolean, promise: Promise ->

            val activity = appContext.currentActivity

            if (activity == null) {
                promise.reject(
                    "ACTIVITY_ERROR",
                    "Activity indisponível.",
                    null
                )
            } else {
                activity.runOnUiThread {
                    if (pickerPromise != null) {
                        promise.reject(
                            "PICKER_BUSY",
                            "Já existe uma seleção em andamento.",
                            null
                        )
                    } else {
                        val intent = Intent(
                            "com.jcorreiacarvalho.archive.PICK_FILES"
                        ).apply {
                            setClassName(
                                "com.jcorreiacarvalho.archive",
                                "com.jcorreiacarvalho.archive.ArchivePickerActivity"
                            )

                            type = if (tipo == "video") {
                                "video/*"
                            } else {
                                "audio/*"
                            }

                            putExtra(
                                Intent.EXTRA_ALLOW_MULTIPLE,
                                multiplo
                            )
                        }

                        pickerPromise = promise

                        try {
                            appContext.throwingActivity.startActivityForResult(
                                intent,
                                pickerRequestCode
                            )
                        } catch (error: ActivityNotFoundException) {
                            pickerPromise = null

                            promise.resolve(
                                mapOf(
                                    "available" to false,
                                    "canceled" to false,
                                    "assets" to emptyList<Any>()
                                )
                            )
                        } catch (error: Exception) {
                            pickerPromise = null

                            promise.reject(
                                "PICKER_ERROR",
                                error.message,
                                error
                            )
                        }
                    }
                }
            }
        }

        OnActivityResult { activity, result ->

            if (result.requestCode == pickerRequestCode) {

                val promise = pickerPromise
                pickerPromise = null

                if (promise != null) {

                    if (result.resultCode != Activity.RESULT_OK) {
                        promise.resolve(
                            mapOf(
                                "available" to true,
                                "canceled" to true,
                                "assets" to emptyList<Any>()
                            )
                        )
                    } else {

                        val uris = mutableListOf<Uri>()
                        val data = result.data
                        val clip = data?.clipData

                        if (clip != null) {
                            for (i in 0 until clip.itemCount) {
                                clip.getItemAt(i).uri?.let {
                                    uris.add(it)
                                }
                            }
                        } else {
                            data?.data?.let {
                                uris.add(it)
                            }
                        }

                        Thread {
                            var temporaryDirectory: File? = null

                            try {
                                val resolver = activity.contentResolver

                                val directory = File(
                                    activity.cacheDir,
                                    "archive-picker/${UUID.randomUUID()}"
                                )

                                temporaryDirectory = directory

                                check(directory.mkdirs()) {
                                    "Não foi possível criar a pasta temporária."
                                }

                                val assets = uris.distinct().mapIndexed {
                                    index, uri ->

                                    var name = "arquivo_${index + 1}"

                                    resolver.query(
                                        uri,
                                        arrayOf(OpenableColumns.DISPLAY_NAME),
                                        null,
                                        null,
                                        null
                                    )?.use { cursor ->

                                        if (cursor.moveToFirst()) {
                                            name = cursor.getString(0) ?: name
                                        }
                                    }

                                    name = name
                                        .replace("/", "_")
                                        .replace("\\", "_")

                                    if (
                                        name.isBlank() ||
                                        name == "." ||
                                        name == ".."
                                    ) {
                                        name = "arquivo_${index + 1}"
                                    }

                                    val destination = File(
                                        directory,
                                        "${index}_$name"
                                    )

                                    resolver.openInputStream(uri)?.use { input ->
                                        destination.outputStream().use { output ->
                                            input.copyTo(output)
                                        }
                                    } ?: error(
                                        "Não foi possível ler o arquivo."
                                    )

                                    mapOf(
                                        "uri" to Uri.fromFile(destination).toString(),
                                        "name" to name,
                                        "size" to destination.length(),
                                        "mimeType" to (
                                            resolver.getType(uri)
                                                ?: "application/octet-stream"
                                        )
                                    )
                                }

                                promise.resolve(
                                    mapOf(
                                        "available" to true,
                                        "canceled" to assets.isEmpty(),
                                        "assets" to assets
                                    )
                                )

                            } catch (error: Exception) {
                                temporaryDirectory?.deleteRecursively()

                                promise.reject(
                                    "ARCHIVE_READ_ERROR",
                                    error.message,
                                    error
                                )
                            }
                        }.start()
                    }
                }
            }
        }

        AsyncFunction("verificar") { true }
        AsyncFunction("extrairOndas") {
            uri: String, quantidade: Int, promise: Promise ->

            val context = appContext.reactContext

            if (context == null) {
                promise.reject("WAVEFORM_ERROR", "Contexto indisponível.", null)
            } else {
                val geracao = geracaoOndas.incrementAndGet()
                Thread {
                    try {
                        val ondas = AudioWaveform.extrairComProgresso(
                            context,
                            uri,
                            quantidade,
                            progressoOndas = { parciais ->
                                if (geracaoOndas.get() == geracao) {
                                    sendEvent(
                                        "onWaveformProgress",
                                        mapOf("uri" to uri, "ondas" to parciais)
                                    )
                                }
                            },
                            cancelado = { geracaoOndas.get() != geracao }
                        )
                        promise.resolve(ondas)
                    } catch (error: Exception) {
                        promise.reject("WAVEFORM_ERROR", error.message, error)
                    }
                }.start()
            }
        }
        AsyncFunction("recortar") {
            uri: String, inicio: Double, fim: Double,
            fadeIn: Double, fadeOut: Double, volume: Double ->

            val context = appContext.reactContext
                ?: error("Contexto indisponível.")

            AudioExport.recortar(
                context, uri, inicio, fim,
                fadeIn, fadeOut, volume
            )
        }

        AsyncFunction("recortarMp3") {
            uri: String, inicio: Double, fim: Double,
            fadeIn: Double, fadeOut: Double,
            volume: Double, bitrate: Int ->

            val context = appContext.reactContext
                ?: error("Contexto indisponível.")

            val wavUri = AudioExport.recortar(
                context, uri, inicio, fim,
                fadeIn, fadeOut, volume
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
                Mp3Encoder.converter(wav, mp3, bitrate)
                Uri.fromFile(mp3).toString()
            } finally {
                wav.delete()
            }
        }

        AsyncFunction("converterVideoMp3") {
            uri: String, bitrate: Int ->

            val context = appContext.reactContext
                ?: error("Contexto indisponível.")

            AudioConverter.converter(context, uri, bitrate)
        }

        AsyncFunction("unirAudios") {
            uris: List<String>, bitrate: Int ->

            require(uris.size >= 2) {
                "Selecione pelo menos dois áudios."
            }

            val context = appContext.reactContext
                ?: error("Contexto indisponível.")

            AudioJoiner.unir(context, uris, bitrate)
        }
    }
}
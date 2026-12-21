package expo.modules.audioengine

import android.content.Context
import android.net.Uri
import java.io.File
import java.io.RandomAccessFile
import java.io.BufferedOutputStream
import java.io.FileOutputStream
import java.util.UUID
import kotlin.math.roundToInt

object AudioExport {
    fun recortar(
        context: Context,
        uri: String,
        inicio: Double,
        fim: Double,
        fadeIn: Double,
        fadeOut: Double,
        volume: Double
    ): String {
        require(listOf(inicio, fim, fadeIn, fadeOut, volume).all { it.isFinite() })
        require(inicio >= 0 && fim > inicio && fadeIn >= 0 && fadeOut >= 0 && volume in 0.0..2.0)

        val pasta = File(context.filesDir, "recortes").apply { mkdirs() }
        val arquivo = File(pasta, "Recorte-${UUID.randomUUID()}.wav")

        var taxa = 0
        var canais = 0
        var bytes = 0L

        try {
                BufferedOutputStream(
             FileOutputStream(arquivo),
              65536
          ).use { out ->
                out.write(ByteArray(44))

                AudioWaveform.extrair(
                            context,
                            uri,
                            20,
                            calcularOndas = false,
                            inicioUs = (inicio * 1000000).toLong(),
                            fimUs = (fim * 1000000).toLong()
                     ) { amostra, tempo, rate, ch ->
                    val t = tempo / 1000000.0

                    if (t >= inicio && t < fim) {
                        if (taxa == 0) {
                            taxa = rate
                            canais = ch
                        }

                        require(taxa == rate && canais == ch)

                        val entrada = if (fadeIn > 0)
                            ((t - inicio) / fadeIn).coerceIn(0.0, 1.0)
                        else 1.0

                        val saida = if (fadeOut > 0)
                            ((fim - t) / fadeOut).coerceIn(0.0, 1.0)
                        else 1.0

                        val v = (amostra * volume * entrada * saida)
                            .roundToInt()
                            .coerceIn(-32768, 32767)

                        out.write(v and 255)
                        out.write((v shr 8) and 255)

                        bytes += 2
                        require(bytes <= 0xFFFFFF00L)
                    }
                }
            }

            require(bytes > 0 && taxa > 0 && canais > 0)

            RandomAccessFile(arquivo, "rw").use { f ->
                fun le(v: Long, n: Int) {
                    repeat(n) {
                        f.write((v shr (8 * it)).toInt() and 255)
                    }
                }

                f.writeBytes("RIFF")
                le(bytes + 36, 4)
                f.writeBytes("WAVEfmt ")
                le(16, 4)
                le(1, 2)
                le(canais.toLong(), 2)
                le(taxa.toLong(), 4)
                le(taxa.toLong() * canais * 2, 4)
                le(canais.toLong() * 2, 2)
                le(16, 2)
                f.writeBytes("data")
                le(bytes, 4)
            }

            return Uri.fromFile(arquivo).toString()

        } catch (e: Exception) {
            arquivo.delete()
            throw e
        }
    }
}
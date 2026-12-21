package expo.modules.audioengine

import android.content.Context
import android.net.Uri
import java.io.File
import java.io.RandomAccessFile
import java.io.BufferedOutputStream
import java.io.FileOutputStream
import java.util.UUID
import kotlin.math.roundToInt

object AudioJoiner {
    private const val TAXA = 44100

    fun unir(context: Context, uris: List<String>, bitrate: Int): String {
        require(uris.isNotEmpty()) { "Selecione pelo menos um arquivo." }
        require(bitrate in listOf(128, 192, 256, 320))
        val pasta = File(context.filesDir, "recortes").apply { mkdirs() }
        val nome = "Audio-${UUID.randomUUID()}"
        val wav = File(pasta, "$nome.wav")
        val mp3 = File(pasta, "$nome.mp3")
        var bytes = 0L
        try {
                BufferedOutputStream(
                    FileOutputStream(wav),
                    65536
                ).use { out ->
                out.write(ByteArray(44))
                fun escrever(v: Double) {
                    val n = v.roundToInt().coerceIn(-32768, 32767)
                    require(bytes + 2 <= 0xFFFFFF00L) { "Arquivo muito grande." }
                    out.write(n and 255)
                    out.write((n shr 8) and 255)
                    bytes += 2
                }
                for (uri in uris) {
                    var taxa = 0
                    var canais = 0
                    var canal = 0
                    var esquerda = 0.0
                    var direita = 0.0
                    var anteriorE = 0.0
                    var anteriorD = 0.0
                    var quadros = 0L
                    var destino = 0L
                    AudioWaveform.extrair(
                        context,
                        uri,
                        20,
                        calcularOndas = false
                    ) { amostra, _, rate, ch ->
                        require(rate > 0 && ch in 1..2) { "Somente áudio mono ou estéreo é suportado." }
                        if (taxa == 0) { taxa = rate; canais = ch }
                        require(taxa == rate && canais == ch) { "Formato alterado durante a decodificação." }
                        if (canal == 0) esquerda = amostra.toDouble() else direita = amostra.toDouble()
                        canal++
                       if (canal == canais) {
                            if (canais == 1) direita = esquerda

                            if (taxa == TAXA) {
                                escrever(esquerda)
                                escrever(direita)
                                anteriorE = esquerda
                                anteriorD = direita
                                quadros++
                                destino++
                                canal = 0
                                return@extrair
                            }
                               if (quadros == 0L) { anteriorE = esquerda; anteriorD = direita }
                            while (destino * taxa.toLong() <= quadros * TAXA.toLong()) {
                                val fracao = if (quadros == 0L) 1.0 else
                                    (destino.toDouble() * taxa / TAXA - (quadros - 1)).coerceIn(0.0, 1.0)
                                escrever(anteriorE + (esquerda - anteriorE) * fracao)
                                escrever(anteriorD + (direita - anteriorD) * fracao)
                                destino++
                            }
                            anteriorE = esquerda
                            anteriorD = direita
                            quadros++
                            canal = 0
                        }
                    }
                    require(quadros > 0 && canal == 0) { "Arquivo sem áudio válido." }
                    while (destino * taxa.toLong() < quadros * TAXA.toLong()) {
                        escrever(anteriorE)
                        escrever(anteriorD)
                        destino++
                    }
                }
            }
            RandomAccessFile(wav, "rw").use { f ->
                fun le(v: Long, n: Int) { repeat(n) { f.write((v shr (8 * it)).toInt() and 255) } }
                f.writeBytes("RIFF")
                le(bytes + 36, 4)
                f.writeBytes("WAVEfmt ")
                le(16, 4); le(1, 2); le(2, 2)
                le(TAXA.toLong(), 4); le(TAXA * 4L, 4)
                le(4, 2); le(16, 2)
                f.writeBytes("data"); le(bytes, 4)
            }
            Mp3Encoder.converter(wav, mp3, bitrate)
            require(mp3.length() > 0) { "Não foi possível gerar o MP3." }
            return Uri.fromFile(mp3).toString()
        } catch (e: Exception) {
            mp3.delete()
            throw e
        } finally {
            wav.delete()
        }
    }
}

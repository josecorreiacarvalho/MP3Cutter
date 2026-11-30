
package expo.modules.audioengine

import android.util.Log
import com.github.axet.lamejni.Lame
import java.io.File
import java.io.RandomAccessFile
import java.io.BufferedOutputStream
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

object Mp3Encoder {

    private const val TAG = "Mp3Encoder"
    private const val TAMANHO_BUFFER = 16384

    fun converter(
        wav: File,
        mp3: File,
        bitrate: Int
    ) {
        require(bitrate in listOf(128, 192, 256, 320)) {
            "Qualidade MP3 inválida."
        }

        val inicio = System.currentTimeMillis()

        try {
            RandomAccessFile(wav, "r").use { entrada ->

                val tamanho = entrada.length()

                require(tamanho > 44) {
                    "Arquivo WAV vazio ou inválido."
                }

                entrada.seek(22)

                val canais = lerShort(entrada)
                val taxa = lerInt(entrada)

                require(canais in 1..2) {
                    "Quantidade de canais não suportada."
                }

                require(taxa > 0) {
                    "Taxa de amostragem inválida."
                }

                entrada.seek(44)

                val totalBytes = tamanho - 44

                require(totalBytes % (canais * 2) == 0L) {
                    "Dados PCM inválidos."
                }

                Log.i(
                    TAG,
                    "Iniciando MP3: canais=$canais, " +
                        "taxa=$taxa, bitrate=$bitrate, " +
                        "bytes=$totalBytes"
                )

                val lame = Lame()

                lame.open(
                    canais,
                    taxa,
                    bitrate,
                    2
                )

                var fechado = false

                try {
                    BufferedOutputStream(
                        FileOutputStream(mp3),
                        65536
                    ).use { saida ->

                        val bytes = ByteArray(TAMANHO_BUFFER)

                        val amostras = ShortArray(
                            TAMANHO_BUFFER / 2
                        )

                        val buffer = ByteBuffer
                            .wrap(bytes)
                            .order(ByteOrder.LITTLE_ENDIAN)

                        var restante = totalBytes
                        var processado = 0L
                        var ultimoProgresso = -1

                        while (restante > 0) {

                            val quantidadeBytes = minOf(
                                bytes.size.toLong(),
                                restante
                            ).toInt()

                            entrada.readFully(
                                bytes,
                                0,
                                quantidadeBytes
                            )

                            buffer.clear()
                            buffer.limit(quantidadeBytes)

                            val quantidadeAmostras =
                                quantidadeBytes / 2

                            buffer.asShortBuffer().get(
                                amostras,
                                0,
                                quantidadeAmostras
                            )

                            val dados = lame.encode(
                                amostras,
                                0,
                                quantidadeAmostras
                            )

                            if (dados.isNotEmpty()) {
                                saida.write(dados)
                            }

                            restante -= quantidadeBytes
                            processado += quantidadeBytes

                            val progresso = (
                                processado * 100L / totalBytes
                            ).toInt()

                            if (
                                progresso >= ultimoProgresso + 10 ||
                                progresso == 100
                            ) {
                                ultimoProgresso = progresso

                                Log.i(
                                    TAG,
                                    "Codificação MP3: $progresso%"
                                )
                            }
                        }

                        fechado = true

                        val finalizacao = lame.close()

                        if (finalizacao.isNotEmpty()) {
                            saida.write(finalizacao)
                        }

                        saida.flush()
                    }

                } finally {

                    if (!fechado) {
                        try {
                            lame.close()
                        } catch (_: Throwable) {
                        }
                    }
                }
            }

            require(mp3.length() > 0) {
                "Não foi possível gerar o MP3."
            }

            val tempo =
                System.currentTimeMillis() - inicio

            Log.i(
                TAG,
                "MP3 concluído em ${tempo}ms. " +
                    "Tamanho: ${mp3.length()} bytes."
            )

        } catch (e: Throwable) {

            Log.e(TAG, "Erro ao gerar MP3.", e)

            mp3.delete()

            throw e
        }
    }

    private fun lerShort(
        arquivo: RandomAccessFile
    ): Int {
        val a = arquivo.readUnsignedByte()
        val b = arquivo.readUnsignedByte()

        return a or (b shl 8)
    }

    private fun lerInt(
        arquivo: RandomAccessFile
    ): Int {
        val a = arquivo.readUnsignedByte()
        val b = arquivo.readUnsignedByte()
        val c = arquivo.readUnsignedByte()
        val d = arquivo.readUnsignedByte()

        return a or
            (b shl 8) or
            (c shl 16) or
            (d shl 24)
    }
}

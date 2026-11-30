package expo.modules.audioengine

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import java.nio.ByteOrder
import kotlin.math.abs

object AudioWaveform {

    fun extrair(
        context: Context,
        uri: String,
        quantidade: Int,
        calcularOndas: Boolean = true,
        consumir: ((Short, Long, Int, Int) -> Unit)? = null
    ): List<Double> {

        val total = quantidade.coerceIn(20, 2000)
        val amplitudes = DoubleArray(total)

        val extractor = MediaExtractor()
        var decoder: MediaCodec? = null

        try {
            extractor.setDataSource(
                context,
                Uri.parse(uri),
                null
            )

            var faixa = -1

            for (i in 0 until extractor.trackCount) {
                val formato = extractor.getTrackFormat(i)
                val mime = formato.getString(MediaFormat.KEY_MIME)

                if (mime?.startsWith("audio/") == true) {
                    faixa = i
                    break
                }
            }

            require(faixa >= 0) {
                "Nenhuma faixa de áudio encontrada."
            }

            extractor.selectTrack(faixa)

            val formato = extractor.getTrackFormat(faixa)

            val mime = formato.getString(MediaFormat.KEY_MIME)
                ?: error("Formato de áudio inválido.")

            val duracao = formato.getLong(
                MediaFormat.KEY_DURATION
            ).coerceAtLeast(1L)

            val codec = MediaCodec.createDecoderByType(mime)
            decoder = codec

            codec.configure(formato, null, null, 0)
            codec.start()

            val info = MediaCodec.BufferInfo()

            var entradaFinalizada = false
            var saidaFinalizada = false
            var tentativas = 0

            var sampleRate = formato.getInteger(
                MediaFormat.KEY_SAMPLE_RATE
            )

            var canais = formato.getInteger(
                MediaFormat.KEY_CHANNEL_COUNT
            ).coerceAtLeast(1)

            while (!saidaFinalizada) {

                var progresso = false

                if (!entradaFinalizada) {

                    val entrada = codec.dequeueInputBuffer(10000)

                    if (entrada >= 0) {

                        val buffer = codec.getInputBuffer(entrada)
                            ?: error("Buffer indisponível.")

                        buffer.clear()

                        val tamanho = extractor.readSampleData(
                            buffer,
                            0
                        )

                        if (tamanho < 0) {

                            codec.queueInputBuffer(
                                entrada,
                                0,
                                0,
                                0,
                                MediaCodec.BUFFER_FLAG_END_OF_STREAM
                            )

                            entradaFinalizada = true

                        } else {

                            codec.queueInputBuffer(
                                entrada,
                                0,
                                tamanho,
                                extractor.sampleTime,
                                0
                            )

                            extractor.advance()
                        }

                        progresso = true
                    }
                }

                val saida = codec.dequeueOutputBuffer(
                    info,
                    10000
                )

                if (saida == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {

                    val novoFormato = codec.outputFormat
                    if (novoFormato.containsKey(MediaFormat.KEY_PCM_ENCODING)) {
                        require(novoFormato.getInteger(MediaFormat.KEY_PCM_ENCODING) == 2) {
                            "PCM nao suportado."
                        }
                    }

                    sampleRate = novoFormato.getInteger(
                        MediaFormat.KEY_SAMPLE_RATE
                    )

                    canais = novoFormato.getInteger(
                        MediaFormat.KEY_CHANNEL_COUNT
                    ).coerceAtLeast(1)

                    progresso = true

                } else if (saida >= 0) {

                    val buffer = codec.getOutputBuffer(saida)

                    if (buffer != null && info.size > 0) {

                        buffer.position(info.offset)
                        buffer.limit(info.offset + info.size)
                        buffer.order(ByteOrder.LITTLE_ENDIAN)

                        val amostras = buffer.asShortBuffer()

                        var indiceAmostra = 0

                        while (amostras.hasRemaining()) {

                            val amostra = amostras.get()
                            val amplitude = abs(amostra.toInt()) / 32768.0

                            val quadro = indiceAmostra / canais

                            val tempo = info.presentationTimeUs +
                                quadro * 1000000L /
                                sampleRate.coerceAtLeast(1)

                            consumir?.invoke(amostra, tempo, sampleRate, canais)
                          if (calcularOndas) {
                            val indice = (
                                tempo.toDouble() / duracao * total
                            ).toInt().coerceIn(0, total - 1)

                            if (amplitude > amplitudes[indice]) {
                                amplitudes[indice] = amplitude
                            }
                        }

                            indiceAmostra++
                        }
                    }

                    saidaFinalizada =
                        (info.flags and
                            MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0

                    codec.releaseOutputBuffer(saida, false)

                    progresso = true
                }

                tentativas = if (progresso) 0 else tentativas + 1

                if (tentativas > 500) {
                    error("Tempo limite ao processar o áudio.")
                }
            }

            val maior = amplitudes.maxOrNull() ?: 0.0

            return amplitudes.map {
                if (maior > 0) it / maior else 0.0
            }

        } finally {

            try {
                decoder?.stop()
            } catch (_: Exception) {
            }

            try {
                decoder?.release()
            } finally {
                extractor.release()
            }
        }
    }
}
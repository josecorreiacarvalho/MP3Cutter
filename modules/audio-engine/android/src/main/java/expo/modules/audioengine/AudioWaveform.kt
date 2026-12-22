package expo.modules.audioengine

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import android.os.SystemClock
import java.nio.ByteOrder
import kotlin.math.abs

object AudioWaveform {

    fun extrair(
        context: Context,
        uri: String,
          quantidade: Int,
         calcularOndas: Boolean = true,
        inicioUs: Long = 0L,
        fimUs: Long = Long.MAX_VALUE,
        consumir: ((Short, Long, Int, Int) -> Unit)? = null
    ): List<Double> = extrairInterno(
        context, uri, quantidade, calcularOndas, inicioUs, fimUs, consumir, null, null
    )

    // Mantém a API de exportação original e adiciona progresso apenas para as ondas.
    fun extrairComProgresso(
        context: Context,
        uri: String,
        quantidade: Int,
        progressoOndas: (List<Double>) -> Unit,
        cancelado: () -> Boolean
    ): List<Double> = extrairInterno(
        context, uri, quantidade, true, 0L, Long.MAX_VALUE, null, progressoOndas, cancelado
    )

    private fun extrairInterno(
        context: Context,
        uri: String,
        quantidade: Int,
        calcularOndas: Boolean,
        inicioUs: Long,
        fimUs: Long,
        consumir: ((Short, Long, Int, Int) -> Unit)?,
        progressoOndas: ((List<Double>) -> Unit)?,
        cancelado: (() -> Boolean)?
    ): List<Double> {
        val total = quantidade.coerceIn(20, 2000)
        val amplitudes = DoubleArray(total)

        fun normalizar(): List<Double> {
            val maior = amplitudes.maxOrNull() ?: 0.0
            return amplitudes.map { if (maior > 0) it / maior else 0.0 }
        }

        val somenteOndas = calcularOndas && consumir == null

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

            if (inicioUs > 0L) {
                extractor.seekTo(
                    inicioUs,
                    MediaExtractor.SEEK_TO_PREVIOUS_SYNC
                )
}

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

            var ultimoProgresso = SystemClock.elapsedRealtime()
            var ultimaPublicacao = 0L

            var sampleRate = formato.getInteger(
                MediaFormat.KEY_SAMPLE_RATE
            ).coerceAtLeast(1)

            var canais = formato.getInteger(
                MediaFormat.KEY_CHANNEL_COUNT
            ).coerceAtLeast(1)

            while (!saidaFinalizada) {
                if (cancelado?.invoke() == true) {
                    throw java.util.concurrent.CancellationException("Análise substituída.")
                }

                var progresso = false
                // Para a forma de onda, alimenta e drena o codec em lotes.
                val lote = if (somenteOndas) 16 else 1
                for (i in 0 until lote) {
                    if (entradaFinalizada) break

                    val entrada = codec.dequeueInputBuffer(
                        if (somenteOndas) 0L else 10000L
                    )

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
                    } else {
                        break
                    }
                }

                for (i in 0 until lote) {
                    if (saidaFinalizada) break
                    val saida = codec.dequeueOutputBuffer(
                        info,
                        if (somenteOndas) {
                            if (i == 0 && !progresso) 1000L else 0L
                        } else {
                            10000L
                        }
                    )
                    if (saida == MediaCodec.INFO_TRY_AGAIN_LATER) break

                    if (saida == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {

                        val novoFormato = codec.outputFormat

                        if (novoFormato.containsKey(
                                MediaFormat.KEY_PCM_ENCODING
                            )
                        ) {
                            require(
                                novoFormato.getInteger(
                                    MediaFormat.KEY_PCM_ENCODING
                                ) == 2
                            ) {
                                "PCM não suportado."
                            }
                        }

                        sampleRate = novoFormato.getInteger(
                            MediaFormat.KEY_SAMPLE_RATE
                        ).coerceAtLeast(1)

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

                            if (somenteOndas && amostras.hasRemaining()) {

                                val quantidadeAmostras =
                                    amostras.remaining()

                                val tempoInicial =
                                    info.presentationTimeUs

                                val tempoFinal =
                                    tempoInicial +
                                        ((quantidadeAmostras - 1) / canais) *
                                        1000000L / sampleRate

                                val indiceInicial = (
                                    tempoInicial.toDouble() /
                                        duracao * total
                                ).toInt().coerceIn(0, total - 1)

                                val indiceFinal = (
                                    tempoFinal.toDouble() /
                                        duracao * total
                                ).toInt().coerceIn(0, total - 1)

                                if (indiceInicial == indiceFinal) {

                                    var pico = 0

                                   val passo = canais * 8

                                        while (amostras.hasRemaining()) {
                                            val posicao = amostras.position()

                                            repeat(minOf(canais, amostras.remaining())) {
                                                val valor = abs(amostras.get().toInt())

                                                if (valor > pico) {
                                                    pico = valor
                                                }
                                            }

                                            amostras.position(
                                                minOf(posicao + passo, amostras.limit())
                                            )
                                        }

                                    val amplitude = pico / 32768.0

                                    if (
                                        amplitude >
                                        amplitudes[indiceInicial]
                                    ) {
                                        amplitudes[indiceInicial] =
                                            amplitude
                                    }

                                } else {

                                    var indiceAmostra = 0

                                    while (amostras.hasRemaining()) {

                                        val amplitude = abs(
                                            amostras.get().toInt()
                                        ) / 32768.0

                                        val quadro =
                                            indiceAmostra / canais

                                        val tempo =
                                            tempoInicial +
                                                quadro * 1000000L /
                                                sampleRate

                                        val indice = (
                                            tempo.toDouble() /
                                                duracao * total
                                        ).toInt().coerceIn(0, total - 1)

                                        if (amplitude > amplitudes[indice]) {
                                            amplitudes[indice] = amplitude
                                        }

                                        indiceAmostra++
                                    }
                                }

                            } else if (consumir != null) {

                                var indiceAmostra = 0

                                while (amostras.hasRemaining()) {

                                    val amostra = amostras.get()

                                    val quadro =
                                        indiceAmostra / canais

                                    val tempo =
                                        info.presentationTimeUs +
                                            quadro * 1000000L /
                                            sampleRate

                                    consumir.invoke(
                                        amostra,
                                        tempo,
                                        sampleRate,
                                        canais
                                    )

                                    if (calcularOndas) {

                                        val amplitude =
                                            abs(amostra.toInt()) / 32768.0

                                        val indice = (
                                            tempo.toDouble() /
                                                duracao * total
                                        ).toInt().coerceIn(0, total - 1)

                                        if (amplitude > amplitudes[indice]) {
                                            amplitudes[indice] = amplitude
                                        }
                                    }

                                    indiceAmostra++
                                }
                            }
                        }

                       saidaFinalizada =
                            (info.flags and
                                MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0 ||
                            info.presentationTimeUs >= fimUs

                        codec.releaseOutputBuffer(saida, false)

                        progresso = true

                        // Publica a forma de onda verdadeira enquanto a leitura avança.
                        if (somenteOndas && progressoOndas != null && info.size > 0) {
                            val agora = SystemClock.elapsedRealtime()
                            if (ultimaPublicacao == 0L || agora - ultimaPublicacao >= 150L) {
                                ultimaPublicacao = agora
                                progressoOndas.invoke(normalizar())
                            }
                        }
                    }
                }
                if (progresso) {

                    ultimoProgresso =
                        SystemClock.elapsedRealtime()

                } else if (
                    SystemClock.elapsedRealtime() -
                    ultimoProgresso > 10000L
                ) {
                    error("Tempo limite ao processar o áudio.")
                }
            }

            return normalizar()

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
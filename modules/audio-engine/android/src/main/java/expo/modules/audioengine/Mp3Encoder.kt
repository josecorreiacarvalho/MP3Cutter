package expo.modules.audioengine

import com.github.axet.lamejni.Lame
import java.io.File
import java.io.RandomAccessFile
import java.io.BufferedOutputStream
import java.io.FileOutputStream

object Mp3Encoder {

    fun converter(
        wav: File,
        mp3: File,
        bitrate: Int
    ) {
        require(bitrate in listOf(128, 192, 256, 320))

        try {
            RandomAccessFile(wav, "r").use { entrada ->

                require(entrada.length() > 44)

                entrada.seek(22)

                val canais = lerShort(entrada)
                val taxa = lerInt(entrada)

                require(canais in 1..2)
                require(taxa > 0)

                entrada.seek(44)

                val lame = Lame()

                lame.open(
                    canais,
                    taxa,
                    bitrate,
                    2
                )

                try {
                    BufferedOutputStream(
                        FileOutputStream(mp3)
                    ).use { saida ->

                        val buffer = ShortArray(8192)
                        var fechado = false

                        try {
                            while (
                                entrada.filePointer + 1 <
                                entrada.length()
                            ) {
                                var quantidade = 0

                                while (
                                    quantidade < buffer.size &&
                                    entrada.filePointer + 1 <
                                    entrada.length()
                                ) {
                                    buffer[quantidade] =
                                        lerShort(entrada).toShort()

                                    quantidade++
                                }

                                if (quantidade > 0) {
                                    val dados = lame.encode(
                                        buffer,
                                        0,
                                        quantidade
                                    )

                                    saida.write(dados)
                                }
                            }

                            fechado = true
                            saida.write(lame.close())

                        } finally {
                            if (!fechado) {
                                fechado = true
                                lame.close()
                            }
                        }
                    }
                } catch (e: Throwable) {
                    throw e
                }
            }

            require(mp3.length() > 0) {
                "Não foi possível gerar o MP3."
            }

        } catch (e: Throwable) {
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
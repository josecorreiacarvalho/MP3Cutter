package expo.modules.audioengine

import android.content.Context
import android.net.Uri
import java.io.File

object AudioConverter {
    fun converter(context: Context, uri: String, bitrate: Int): String {
        return AudioJoiner.unir(context, listOf(uri), bitrate)
    }
}

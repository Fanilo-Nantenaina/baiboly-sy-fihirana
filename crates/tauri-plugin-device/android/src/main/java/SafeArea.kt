package mg.fihirana.device

import android.app.Activity
import android.view.View
import android.view.WindowManager
import android.webkit.WebView
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

// Les WebView d’avant 2025 n’exposent que l’encoche dans env(safe-area-inset-*), jamais la barre de gestes ni le clavier.
class SafeArea(private val activity: Activity) {
    private var webView: WebView? = null
    private var bars = Insets.NONE
    private var keyboard = 0

    fun attach(webView: WebView) {
        this.webView = webView
        @Suppress("DEPRECATION")
        activity.window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        val content = activity.findViewById<View>(android.R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
            bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            keyboard = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
            publish()
            ViewCompat.onApplyWindowInsets(view, insets)
        }
        ViewCompat.requestApplyInsets(content)
    }

    fun publish() {
        val density = activity.resources.displayMetrics.density
        val variables = listOf(
            "--safe-top" to bars.top,
            "--safe-right" to bars.right,
            "--safe-bottom" to bars.bottom,
            "--safe-left" to bars.left,
            "--keyboard" to keyboard,
        ).joinToString("") { (name, pixels) -> "s.setProperty('$name','${pixels / density}px');" }
        webView?.evaluateJavascript("{const s=document.documentElement.style;$variables}", null)
    }
}

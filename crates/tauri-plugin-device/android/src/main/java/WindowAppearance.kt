package mg.fihirana.device

import android.app.Activity
import android.app.UiModeManager
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.LayerDrawable
import android.os.Build
import android.view.Gravity
import android.webkit.WebView
import androidx.core.view.WindowCompat

private const val PREFERENCES = "device.appearance"
private const val DARK = "dark"
private const val BACKGROUND = "background"
private val RGB = Regex("""rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+).*\)""")

class WindowAppearance(private val activity: Activity) {
    private val preferences = activity.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
    private var webView: WebView? = null

    fun attach(webView: WebView) {
        this.webView = webView
        webView.setBackgroundColor(Color.TRANSPARENT)
        showSplash()
    }

    /** L’icône de lancement, sur la couleur de fond choisie. */
    fun showSplash() {
        if (!preferences.contains(BACKGROUND)) return
        styleBars(preferences.getBoolean(DARK, false))
        activity.window.setBackgroundDrawable(splash(preferences.getInt(BACKGROUND, Color.WHITE)))
    }

    fun update(dark: Boolean, followSystem: Boolean, background: String) {
        val color = parseColor(background)
        val editor = preferences.edit()
        if (followSystem) {
            editor.clear()
        } else {
            editor.putBoolean(DARK, dark).putInt(BACKGROUND, color)
        }
        editor.apply()
        rememberNightMode(dark, followSystem)
        styleBars(dark)
        onceDrawn {
            activity.window.setBackgroundDrawable(ColorDrawable(color))
            webView?.setBackgroundColor(color)
        }
    }

    private fun splash(background: Int) =
        LayerDrawable(arrayOf(ColorDrawable(background), activity.getDrawable(R.drawable.splash_mark))).apply {
            setLayerGravity(1, Gravity.CENTER)
        }

    /** L’icône de lancement ne quitte la fenêtre que couverte par la page. */
    private fun onceDrawn(action: () -> Unit) {
        val view = webView ?: return action()
        view.postVisualStateCallback(0, object : WebView.VisualStateCallback() {
            override fun onComplete(requestId: Long) = action()
        })
    }

    private fun styleBars(dark: Boolean) {
        val window = activity.window
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }

    private fun rememberNightMode(dark: Boolean, followSystem: Boolean) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return
        val mode = when {
            followSystem -> UiModeManager.MODE_NIGHT_AUTO
            dark -> UiModeManager.MODE_NIGHT_YES
            else -> UiModeManager.MODE_NIGHT_NO
        }
        activity.getSystemService(UiModeManager::class.java).setApplicationNightMode(mode)
    }

    private fun parseColor(value: String): Int {
        val match = RGB.find(value) ?: return Color.parseColor(value)
        val (red, green, blue) = match.destructured
        return Color.rgb(red.toInt(), green.toInt(), blue.toInt())
    }
}

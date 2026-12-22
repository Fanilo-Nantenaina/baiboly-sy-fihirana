package mg.fihirana.device

import android.app.Activity
import android.app.UiModeManager
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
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
        if (preferences.contains(BACKGROUND)) {
            apply(preferences.getBoolean(DARK, false), preferences.getInt(BACKGROUND, Color.WHITE))
        } else {
            webView.setBackgroundColor(Color.TRANSPARENT)
        }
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
        apply(dark, color)
    }

    private fun apply(dark: Boolean, background: Int) {
        val window = activity.window
        window.setBackgroundDrawable(ColorDrawable(background))
        webView?.setBackgroundColor(background)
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

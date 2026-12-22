package mg.fihirana.device

import android.app.Activity
import android.content.Intent
import android.view.WindowManager
import android.webkit.WebView
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin

@InvokeArg
class ShareArgs {
    lateinit var text: String
    var title: String? = null
}

@InvokeArg
class KeepAwakeArgs {
    var enabled: Boolean = false
}

@InvokeArg
class SystemBarsArgs {
    var dark: Boolean = false
    var followSystem: Boolean = true
    lateinit var background: String
}

@TauriPlugin
class DevicePlugin(private val activity: Activity) : Plugin(activity) {
    private val appearance = WindowAppearance(activity)
    private val safeArea = SafeArea(activity)

    override fun load(webView: WebView) {
        appearance.attach(webView)
        safeArea.attach(webView)
    }

    @Command
    fun share(invoke: Invoke) = onUiThread(invoke) {
        val args = invoke.parseArgs(ShareArgs::class.java)
        val message = Intent(Intent.ACTION_SEND)
            .setType("text/plain")
            .putExtra(Intent.EXTRA_TEXT, args.text)
        args.title?.let {
            message.putExtra(Intent.EXTRA_TITLE, it).putExtra(Intent.EXTRA_SUBJECT, it)
        }
        activity.startActivity(Intent.createChooser(message, args.title))
    }

    @Command
    fun keepAwake(invoke: Invoke) = onUiThread(invoke) {
        val flag = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        if (invoke.parseArgs(KeepAwakeArgs::class.java).enabled) {
            activity.window.addFlags(flag)
        } else {
            activity.window.clearFlags(flag)
        }
    }

    @Command
    fun systemBars(invoke: Invoke) = onUiThread(invoke) {
        val args = invoke.parseArgs(SystemBarsArgs::class.java)
        appearance.update(args.dark, args.followSystem, args.background)
    }

    @Command
    fun safeArea(invoke: Invoke) = onUiThread(invoke) { safeArea.publish() }

    private fun onUiThread(invoke: Invoke, action: () -> Unit) {
        activity.runOnUiThread {
            try {
                action()
                invoke.resolve()
            } catch (error: Exception) {
                invoke.reject(error.message)
            }
        }
    }
}

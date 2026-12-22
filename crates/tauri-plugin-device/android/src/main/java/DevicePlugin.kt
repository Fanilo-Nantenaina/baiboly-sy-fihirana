package mg.fihirana.device

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.view.WindowManager
import android.webkit.WebView
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import kotlin.concurrent.thread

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

@InvokeArg
class SaveDocumentArgs {
    lateinit var path: String
    lateinit var name: String
}

@InvokeArg
class OpenDocumentArgs {
    lateinit var path: String
}

@InvokeArg
class AgendaArgs {
    lateinit var days: String
}

@TauriPlugin
class DevicePlugin(private val activity: Activity) : Plugin(activity) {
    private val appearance = WindowAppearance(activity)
    private val safeArea = SafeArea(activity)
    private val documents = Documents(activity)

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

    @Command
    fun saveDocument(invoke: Invoke) {
        val name = invoke.parseArgs(SaveDocumentArgs::class.java).name
        startActivityForResult(invoke, documents.creation(name), "documentCreated")
    }

    @ActivityCallback
    fun documentCreated(invoke: Invoke, result: ActivityResult) {
        val path = invoke.parseArgs(SaveDocumentArgs::class.java).path
        finish(invoke, result) { documents.write(path, it) }
    }

    @Command
    fun openDocument(invoke: Invoke) =
        startActivityForResult(invoke, documents.selection(), "documentChosen")

    @ActivityCallback
    fun documentChosen(invoke: Invoke, result: ActivityResult) {
        val path = invoke.parseArgs(OpenDocumentArgs::class.java).path
        finish(invoke, result) { documents.read(it, path) }
    }

    @Command
    fun publishAgenda(invoke: Invoke) = onUiThread(invoke) {
        Agenda(activity).save(invoke.parseArgs(AgendaArgs::class.java).days)
        SundayWidget.refresh(activity)
    }

    @Command
    fun takeDestination(invoke: Invoke) {
        invoke.resolve(JSObject().put("destination", Destination.take()))
    }

    private fun finish(invoke: Invoke, result: ActivityResult, copy: (Uri) -> Unit) {
        val document = result.data?.data.takeIf { result.resultCode == Activity.RESULT_OK }
        thread {
            try {
                document?.let(copy)
                invoke.resolve(JSObject().put("done", document != null))
            } catch (error: Exception) {
                invoke.reject(error.message)
            }
        }
    }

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

package mg.fihirana.device

import android.Manifest
import android.app.Activity
import android.net.Uri
import android.os.Build
import android.view.WindowManager
import android.webkit.WebView
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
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
class PathArgs {
    lateinit var path: String
}

@InvokeArg
class AgendaArgs {
    lateinit var days: String
    lateinit var verses: String
}

@InvokeArg
class RemindersArgs {
    /** Heure du rappel ; absente, il n’a pas lieu. */
    var eve: Int? = null
    var verse: Int? = null
}

private const val NOTIFICATIONS = "notifications"

@TauriPlugin(
    permissions = [
        Permission(strings = [Manifest.permission.POST_NOTIFICATIONS], alias = NOTIFICATIONS),
    ],
)
class DevicePlugin(private val activity: Activity) : Plugin(activity) {
    private val appearance = WindowAppearance(activity)
    private val safeArea = SafeArea(activity)
    private val documents = Documents(activity)
    private val sharing = Sharing(activity)
    private val installer = Installer(activity)

    override fun load(webView: WebView) {
        appearance.attach(webView)
        safeArea.attach(webView)
    }

    @Command
    fun share(invoke: Invoke) = onUiThread(invoke) {
        val args = invoke.parseArgs(ShareArgs::class.java)
        sharing.text(args.text, args.title)
    }

    @Command
    fun shareImage(invoke: Invoke) = onUiThread(invoke) {
        val args = invoke.parseArgs(SaveDocumentArgs::class.java)
        sharing.image(args.path, args.name)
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
        val path = invoke.parseArgs(PathArgs::class.java).path
        finish(invoke, result) { documents.read(it, path) }
    }

    @Command
    fun install(invoke: Invoke) {
        val path = invoke.parseArgs(PathArgs::class.java).path
        answer(invoke) { installer.install(path) }
    }

    @Command
    fun confirmEngine(invoke: Invoke) = answer(invoke) {
        Engine(activity.applicationInfo).confirm()
        true
    }

    /** Ne répond pas : l’interface attend, et disparaît avec ce processus. */
    @Command
    fun restart(invoke: Invoke) {
        try {
            RestartActivity.start(activity)
        } catch (error: Exception) {
            invoke.reject(error.message)
        }
    }

    @Command
    fun publishAgenda(invoke: Invoke) = onUiThread(invoke) {
        val args = invoke.parseArgs(AgendaArgs::class.java)
        Agenda(activity).save(args.days, args.verses)
        DayWidget.refreshAll(activity)
    }

    @Command
    fun setReminders(invoke: Invoke) = onUiThread(invoke) {
        val args = invoke.parseArgs(RemindersArgs::class.java)
        val reminders = Reminders(activity)
        reminders.set(Reminder.EVE, args.eve)
        reminders.set(Reminder.VERSE, args.verse)
    }

    @Command
    fun allowNotifications(invoke: Invoke) {
        val asks = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
        if (asks && !Notifications(activity).allowed) {
            requestPermissionForAlias(NOTIFICATIONS, invoke, "notificationsAnswered")
        } else {
            notificationsAnswered(invoke)
        }
    }

    @PermissionCallback
    fun notificationsAnswered(invoke: Invoke) {
        invoke.resolve(JSObject().put("done", Notifications(activity).allowed))
    }

    @Command
    fun takeDestination(invoke: Invoke) {
        invoke.resolve(JSObject().put("destination", Destination.take()))
    }

    private fun finish(invoke: Invoke, result: ActivityResult, copy: (Uri) -> Unit) {
        val document = result.data?.data.takeIf { result.resultCode == Activity.RESULT_OK }
        answer(invoke) {
            document?.let(copy)
            document != null
        }
    }

    private fun answer(invoke: Invoke, task: () -> Boolean) {
        thread {
            try {
                invoke.resolve(JSObject().put("done", task()))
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

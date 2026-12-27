package mg.fihirana.device

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.os.Process
import android.view.View

private const val FORMER = "former"

/**
 * Rouvre l’app dans un processus neuf. Elle vit dans le sien pour survivre à l’ancien, et montre l’icône
 * de lancement jusqu’à ce que l’app la recouvre.
 */
class RestartActivity : Activity() {
    private var relaunched = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowAppearance(this).showSplash()
        setContentView(View(this))
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus || relaunched) return
        relaunched = true
        Process.killProcess(intent.getIntExtra(FORMER, 0))
        packageManager.getLaunchIntentForPackage(packageName)?.let {
            startActivity(it.addFlags(FLAGS or Intent.FLAG_ACTIVITY_CLEAR_TASK))
        }
    }

    override fun onStop() {
        super.onStop()
        finishAndRemoveTask()
        Runtime.getRuntime().exit(0)
    }

    companion object {
        private const val FLAGS = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION

        fun start(activity: Activity) = activity.startActivity(
            Intent(activity, RestartActivity::class.java)
                .putExtra(FORMER, Process.myPid())
                .addFlags(FLAGS),
        )
    }
}

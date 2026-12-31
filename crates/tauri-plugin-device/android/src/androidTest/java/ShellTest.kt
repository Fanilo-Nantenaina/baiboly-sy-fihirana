package mg.fihirana.device

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.io.RandomAccessFile

/** Une mise à jour pose du code natif sans l’installateur du système : seul un paquet de la même main passe. */
@RunWith(AndroidJUnit4::class)
class ShellTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val installed = context.applicationInfo.sourceDir
    private val received = File(context.cacheDir, "received.apk")

    @Before
    fun receive() {
        File(installed).copyTo(received, overwrite = true)
    }

    @After
    fun forget() {
        received.delete()
    }

    @Test
    fun knowsItsOwnPackage() = assertEquals(shell(installed), shell(received.path))

    @Test
    fun refusesAPackageChangedAfterItWasSigned() {
        RandomAccessFile(received, "rw").use { file ->
            val middle = file.length() / 2
            file.seek(middle)
            val byte = file.read()
            file.seek(middle)
            file.write(byte.inv())
        }
        assertNull(Shell.of(context, received.path))
    }

    @Test
    fun tellsWhoSignedAPackage() {
        val other = context.packageManager.getApplicationInfo("com.android.settings", 0).sourceDir
        assertNotEquals(shell(installed).signers, shell(other).signers)
    }

    private fun shell(path: String): Shell = checkNotNull(Shell.of(context, path))
}

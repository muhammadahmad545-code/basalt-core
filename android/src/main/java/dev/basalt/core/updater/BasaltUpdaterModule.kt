package dev.basalt.core.updater

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class UpdaterError(message: String) : CodedException("ERR_BASALT_UPDATER", message, null)

class BasaltUpdaterModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  /** Set by `adb shell am start ... --ez basalt.update.test true`; read once by the next check. */
  private var updateTest = false

  private fun readTestExtra(intent: Intent?) {
    if (intent?.getBooleanExtra(TEST_EXTRA, false) == true) {
      updateTest = true
      intent.removeExtra(TEST_EXTRA)
    }
  }

  override fun definition() = ModuleDefinition {
    Name("BasaltUpdater")

    OnCreate { readTestExtra(appContext.currentActivity?.intent) }
    OnNewIntent { intent -> readTestExtra(intent) }

    /** Size of the installed app (its APK), in bytes. */
    Function("installedSize") {
      runCatching { File(context.applicationInfo.sourceDir).length().toDouble() }.getOrDefault(0.0)
    }

    /** True once after the test intent extra was received (used by the emulator tests only). */
    Function("takeUpdateTest") {
      readTestExtra(appContext.currentActivity?.intent)
      val t = updateTest
      updateTest = false
      t
    }

    Function("enqueue") { url: String, fileName: String, title: String, version: String, size: Double, sha256: String?, test: Boolean ->
      if (!url.startsWith("https://")) throw UpdaterError("The update address is not secure.")
      UpdateDownloads.enqueue(context, url, fileName, title, version, size.toLong(), sha256, test).toDouble()
    }

    Function("status") { UpdateDownloads.status(context) }

    AsyncFunction("verify") { UpdateDownloads.verify(context) }

    Function("cancel") { UpdateDownloads.cancel(context) }

    Function("clearAll") { UpdateDownloads.clearAll(context) }

    Function("canInstall") {
      if (Build.VERSION.SDK_INT < 26) true else context.packageManager.canRequestPackageInstalls()
    }

    Function("openInstallSettings") {
      val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      runCatching { context.startActivity(intent) }.isSuccess
    }

    Function("install") {
      val intent = UpdateDownloads.installIntent(context) ?: throw UpdaterError("The downloaded update is missing. Download it again.")
      context.startActivity(intent)
    }
  }

  companion object {
    const val TEST_EXTRA = "basalt.update.test"
  }
}

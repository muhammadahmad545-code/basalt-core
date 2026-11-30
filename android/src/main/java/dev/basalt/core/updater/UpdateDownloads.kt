package dev.basalt.core.updater

import android.app.DownloadManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.FileProvider
import java.io.File
import java.security.MessageDigest

/** Subclass so the manifest entry never collides with another library's FileProvider. */
class UpdateFileProvider : FileProvider()

/**
 * App updates through Android's DownloadManager, so a download keeps going when the person leaves
 * the app or the phone sleeps (the system owns it, with progress in the notification shade).
 * The job is remembered in prefs so the app picks it up again whenever it is opened.
 */
object UpdateDownloads {
  private const val PREFS = "basalt_updater"
  private const val CHANNEL = "basalt_updates"
  private const val NOTIFICATION_ID = 7301
  const val DIR = "basalt-updates"

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
  private fun dm(ctx: Context) = ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

  fun dir(ctx: Context): File = File(ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), DIR)

  fun enqueue(ctx: Context, url: String, fileName: String, title: String, version: String, size: Long, sha256: String?, test: Boolean): Long {
    cancel(ctx)
    val safe = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_")
    dir(ctx).mkdirs()
    File(dir(ctx), safe).delete()
    val request = DownloadManager.Request(Uri.parse(url))
      .setTitle(title)
      .setDescription("Version $version")
      .setMimeType("application/vnd.android.package-archive")
      .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
      .setAllowedOverMetered(true)
      .setAllowedOverRoaming(true)
      .setDestinationInExternalFilesDir(ctx, Environment.DIRECTORY_DOWNLOADS, "$DIR/$safe")
    val id = dm(ctx).enqueue(request)
    prefs(ctx).edit()
      .putLong("id", id).putString("version", version).putLong("size", size)
      .putString("sha256", sha256).putString("file", safe).putString("title", title).putBoolean("test", test)
      .apply()
    return id
  }

  /** The remembered job, as DownloadManager sees it now. Null when there is none. */
  fun status(ctx: Context): Map<String, Any?>? {
    val p = prefs(ctx)
    val id = p.getLong("id", -1L)
    if (id < 0) return null
    val base = mutableMapOf<String, Any?>(
      "id" to id.toDouble(),
      "version" to p.getString("version", null),
      "expectedSize" to p.getLong("size", 0L).toDouble(),
      "test" to p.getBoolean("test", false),
    )
    dm(ctx).query(DownloadManager.Query().setFilterById(id)).use { c ->
      if (c == null || !c.moveToFirst()) {
        base["status"] = "missing"
        return base
      }
      val st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
      base["status"] = when (st) {
        DownloadManager.STATUS_PENDING -> "pending"
        DownloadManager.STATUS_RUNNING -> "running"
        DownloadManager.STATUS_PAUSED -> "paused"
        DownloadManager.STATUS_SUCCESSFUL -> "successful"
        else -> "failed"
      }
      base["bytes"] = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)).toDouble()
      base["total"] = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)).toDouble()
      base["reason"] = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)).toDouble()
    }
    return base
  }

  private fun file(ctx: Context): File? = prefs(ctx).getString("file", null)?.let { File(dir(ctx), it) }

  /** Size and (when published) SHA-256 of the finished file. Null when it is good, else a reason. */
  fun verify(ctx: Context): String? {
    val f = file(ctx) ?: return "missing"
    if (!f.exists()) return "missing"
    val size = prefs(ctx).getLong("size", 0L)
    if (size > 0 && f.length() != size) return "size"
    val expected = prefs(ctx).getString("sha256", null)
    if (!expected.isNullOrEmpty()) {
      val md = MessageDigest.getInstance("SHA-256")
      f.inputStream().use { input ->
        val buf = ByteArray(64 * 1024)
        while (true) {
          val n = input.read(buf)
          if (n < 0) break
          md.update(buf, 0, n)
        }
      }
      val actual = md.digest().joinToString("") { "%02x".format(it) }
      if (actual != expected.lowercase()) return "checksum"
    }
    return null
  }

  fun installIntent(ctx: Context): Intent? {
    val f = file(ctx)?.takeIf { it.exists() } ?: return null
    val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.basalt.updates", f)
    return Intent(Intent.ACTION_VIEW)
      .setDataAndType(uri, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
  }

  /** Stops the job (if any), deletes its file and forgets it. */
  fun cancel(ctx: Context) {
    val id = prefs(ctx).getLong("id", -1L)
    if (id >= 0) runCatching { dm(ctx).remove(id) }
    file(ctx)?.delete()
    prefs(ctx).edit().clear().apply()
    NotificationManagerCompat.from(ctx).cancel(NOTIFICATION_ID)
  }

  /** Removes every downloaded update, e.g. after the app has been updated. */
  fun clearAll(ctx: Context) {
    cancel(ctx)
    dir(ctx).deleteRecursively()
  }

  fun notifyReady(ctx: Context) {
    val nm = NotificationManagerCompat.from(ctx)
    if (!nm.areNotificationsEnabled()) return
    if (Build.VERSION.SDK_INT >= 26) {
      val sys = ctx.getSystemService(NotificationManager::class.java)
      if (sys.getNotificationChannel(CHANNEL) == null) {
        sys.createNotificationChannel(NotificationChannel(CHANNEL, "App updates", NotificationManager.IMPORTANCE_DEFAULT))
      }
    }
    val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return
    val pending = PendingIntent.getActivity(ctx, NOTIFICATION_ID, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val version = prefs(ctx).getString("version", "") ?: ""
    val title = (prefs(ctx).getString("title", null) ?: "Update").removePrefix("Updating ")
    val n = NotificationCompat.Builder(ctx, CHANNEL)
      .setSmallIcon(android.R.drawable.stat_sys_download_done)
      .setContentTitle("Update ready — tap to install")
      .setContentText(if (version.isEmpty()) title else "$title $version")
      .setContentIntent(pending)
      .setAutoCancel(true)
      .build()
    runCatching { nm.notify(NOTIFICATION_ID, n) }
  }
}

/** DownloadManager reports the finished job here, even when the app is not running. */
class UpdateDoneReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != DownloadManager.ACTION_DOWNLOAD_COMPLETE) return
    val id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L)
    val status = UpdateDownloads.status(context) ?: return
    if ((status["id"] as? Double)?.toLong() != id) return
    if (status["status"] == "successful" && UpdateDownloads.verify(context) == null) UpdateDownloads.notifyReady(context)
  }
}

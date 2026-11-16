package expo.modules.lockremindandroid

import android.app.WallpaperManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

class LockRemindAndroidModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LockRemindAndroid")

    AsyncFunction("applyLockScreenWallpaper") { payload: Map<String, Any?> ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is unavailable")
      val bitmap = renderWallpaper(payload)
      val outputFile = File(context.cacheDir, "lockremind-lockscreen.png")
      FileOutputStream(outputFile).use { stream ->
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream)
      }
      bitmap.recycle()

      FileInputStream(outputFile).use { stream ->
        WallpaperManager.getInstance(context).setStream(
          stream,
          null,
          true,
          WallpaperManager.FLAG_LOCK,
        )
      }
      mapOf("status" to "APPLIED", "path" to outputFile.absolutePath)
    }

    AsyncFunction("updateLockScreenWidget") { payload: Map<String, Any?> ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is unavailable")
      val widgetText = payload["widgetText"] as? String ?: "打开 App 设置要显示的提醒"
      LockRemindWidgetReceiver.saveAndUpdate(context, widgetText)
      mapOf("status" to "UPDATED")
    }

    Function("isAvailable") {
      appContext.reactContext != null
    }
  }

  private fun renderWallpaper(payload: Map<String, Any?>): Bitmap {
    val width = 1080
    val height = 1920
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val backgroundId = payload["backgroundId"] as? String ?: "mist-lines"
    val displayMode = payload["displayMode"] as? String ?: "TEXT_SYMBOL"
    val backgroundUri = payload["backgroundUri"] as? String
    if (!drawCustomBackground(canvas, backgroundUri, width, height)) {
      canvas.drawColor(backgroundColor(backgroundId))
      drawAbstractLines(canvas, backgroundId, width, height)
    }

    val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor(if (backgroundId == "night-orbit") "#FFF9EA" else "#17302D")
      typeface = android.graphics.Typeface.create("sans", android.graphics.Typeface.BOLD)
    }
    val muted = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor(if (backgroundId == "night-orbit") "#D6E1D9" else "#6C7770")
      textSize = 30f
    }

    canvas.drawText("锁屏提醒", 72f, 120f, ink.apply { textSize = 42f })
    canvas.drawText("保持清楚，也保持一点隐私", 72f, 166f, muted)

    val items = payload["items"] as? List<*> ?: emptyList<Any?>()
    var top = 250f
    items.take(8).forEachIndexed { index, rawItem ->
      val item = rawItem as? Map<*, *> ?: return@forEachIndexed
      val statusColor = item["statusColor"] as? String ?: "#6FA77A"
      val text = item["text"] as? String ?: ""
      val symbol = item["symbol"] as? String ?: "•"
      val time = item["time"] as? String ?: "未设时间"
      val showText = displayMode == "TEXT" || displayMode == "TEXT_SYMBOL"
      val showSymbol = displayMode == "SYMBOL" || displayMode == "TEXT_SYMBOL"

      val card = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(205, 255, 252, 246)
      }
      canvas.drawRoundRect(RectF(54f, top - 52f, width - 54f, top + 118f), 30f, 30f, card)
      val dot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor(statusColor) }
      canvas.drawCircle(92f, top - 12f, 13f, dot)

      val title = when {
        showSymbol && showText -> "$symbol  $text"
        showSymbol -> symbol
        showText -> text
        else -> "提醒 ${index + 1}"
      }.take(34)
      canvas.drawText(title, 126f, top + 2f, ink.apply { textSize = 36f })
      canvas.drawText(time, 126f, top + 54f, muted)
      top += 190f
    }
    if (items.isEmpty()) canvas.drawText("暂时没有要显示的提醒", 72f, 280f, muted)
    return bitmap
  }

  private fun backgroundColor(id: String): Int = when (id) {
    "night-orbit" -> Color.rgb(32, 52, 50)
    "paper-garden" -> Color.rgb(237, 225, 207)
    "paper-contours" -> Color.rgb(231, 239, 232)
    else -> Color.rgb(232, 228, 217)
  }

  private fun drawCustomBackground(canvas: Canvas, uri: String?, width: Int, height: Int): Boolean {
    if (uri.isNullOrBlank()) return false
    val bitmap = BitmapFactory.decodeFile(uri.removePrefix("file://")) ?: return false
    canvas.drawBitmap(
      bitmap,
      null,
      RectF(0f, 0f, width.toFloat(), height.toFloat()),
      Paint(Paint.ANTI_ALIAS_FLAG),
    )
    bitmap.recycle()
    return true
  }

  private fun drawAbstractLines(canvas: Canvas, id: String, width: Int, height: Int) {
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = 5f
      color = Color.argb(50, 23, 48, 45)
    }
    val path = android.graphics.Path()
    if (id == "night-orbit") {
      canvas.drawCircle(width - 130f, 210f, 84f, paint)
      canvas.drawCircle(width - 130f, 210f, 140f, paint)
    } else {
      path.moveTo(40f, height - 360f)
      path.cubicTo(260f, height - 620f, 480f, height - 140f, width + 40f, height - 470f)
      canvas.drawPath(path, paint)
    }
  }
}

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

    val darkText = if (backgroundId == "night-orbit") "#FFF9EA" else "#17302D"
    val mutedText = if (backgroundId == "night-orbit") "#D6E1D9" else "#6C7770"
    val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor(darkText)
      typeface = android.graphics.Typeface.create("sans", android.graphics.Typeface.BOLD)
    }
    val muted = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor(mutedText)
      typeface = android.graphics.Typeface.create("sans", android.graphics.Typeface.NORMAL)
    }

    // Pixel 锁屏上方通常由大时钟、天气和通知占用；标题和事项整体下移到中部安全区。
    ink.textSize = 30f
    canvas.drawText("锁屏提醒", 58f, 382f, ink)
    muted.textSize = 21f
    canvas.drawText("保持清楚，也保持一点隐私", 58f, 418f, muted)

    val items = payload["items"] as? List<*> ?: emptyList<Any?>()
    val showText = displayMode == "TEXT" || displayMode == "TEXT_SYMBOL"
    val showSymbol = displayMode == "SYMBOL" || displayMode == "TEXT_SYMBOL"
    val rowHeight = 104f
    val firstTop = 472f

    items.take(10).forEachIndexed { index, rawItem ->
      val item = rawItem as? Map<*, *> ?: return@forEachIndexed
      val top = firstTop + index * rowHeight
      val statusColor = item["statusColor"] as? String ?: "#6FA77A"
      val text = (item["text"] as? String ?: "").take(10)
      val symbol = item["symbol"] as? String ?: "•"
      val time = item["time"] as? String ?: "未设时间"

      val card = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(218, 255, 252, 246)
      }
      canvas.drawRoundRect(RectF(42f, top, width - 42f, top + 82f), 22f, 22f, card)

      val dot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor(statusColor) }
      canvas.drawCircle(70f, top + 41f, 10f, dot)

      var contentX = 98f
      if (showSymbol) {
        ink.textSize = if (symbol.length > 2) 25f else 30f
        canvas.drawText(symbol.take(3), contentX, top + 51f, ink)
        contentX += 60f
      }
      if (showText) {
        ink.textSize = 27f
        val availableRight = width - 300f
        val title = text.take(10)
        var visibleTitle = title
        while (visibleTitle.length > 1 && contentX + ink.measureText(visibleTitle) > availableRight) {
          visibleTitle = visibleTitle.dropLast(1)
        }
        canvas.drawText(visibleTitle, contentX, top + 51f, ink)
      }

      muted.textSize = 20f
      muted.textAlign = Paint.Align.RIGHT
      canvas.drawText(time.take(18), width - 66f, top + 49f, muted)
      muted.textAlign = Paint.Align.LEFT
    }
    if (items.isEmpty()) {
      muted.textSize = 24f
      canvas.drawText("暂时没有要显示的提醒", 58f, firstTop + 50f, muted)
    }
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

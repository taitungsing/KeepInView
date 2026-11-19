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
    val lockScreenPosition = payload["lockScreenPosition"] as? String ?: "CENTER"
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

    val items = payload["items"] as? List<*> ?: emptyList<Any?>()
    val showText = displayMode == "TEXT" || displayMode == "TEXT_SYMBOL"
    val showSymbol = displayMode == "SYMBOL" || displayMode == "TEXT_SYMBOL"
    val cardHeight = 104f
    val rowHeight = 116f
    val firstTop = when (lockScreenPosition) {
      "TOP" -> 430f
      "BOTTOM" -> 900f
      else -> 620f
    }

    // 标题跟随事项组移动，避免固定在 Pixel 大时钟区域。
    ink.textSize = 26f
    canvas.drawText("锁屏提醒", 38f, firstTop - 24f, ink)
    muted.textSize = 18f
    canvas.drawText("保持清楚，也保持一点隐私", 38f, firstTop + 2f, muted)

    items.take(10).forEachIndexed { index, rawItem ->
      val item = rawItem as? Map<*, *> ?: return@forEachIndexed
      val top = firstTop + 28f + index * rowHeight
      val statusColor = item["statusColor"] as? String ?: "#6FA77A"
      val text = (item["text"] as? String ?: "").take(10)
      val symbol = item["symbol"] as? String ?: "•"
      val time = item["time"] as? String ?: "未设时间"

      val card = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(222, 255, 252, 246)
      }
      canvas.drawRoundRect(RectF(24f, top, width - 24f, top + cardHeight), 24f, 24f, card)

      val dot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor(statusColor) }
      canvas.drawCircle(58f, top + 38f, 11f, dot)

      var contentX = 84f
      if (showSymbol) {
        ink.textSize = if (symbol.length > 2) 28f else 34f
        canvas.drawText(symbol.take(3), contentX, top + 49f, ink)
        contentX += 62f
      }
      if (showText) {
        ink.textSize = 34f
        val maxTextWidth = width - contentX - 50f
        var visibleTitle = text
        while (visibleTitle.length > 1 && ink.measureText(visibleTitle) > maxTextWidth) {
          visibleTitle = visibleTitle.dropLast(1)
        }
        canvas.drawText(visibleTitle, contentX, top + 49f, ink)
      }

      muted.textSize = 22f
      val timeX = if (showSymbol) 146f else 84f
      canvas.drawText(time.take(20), timeX, top + 83f, muted)
    }
    if (items.isEmpty()) {
      muted.textSize = 24f
      canvas.drawText("暂时没有要显示的提醒", 38f, firstTop + 80f, muted)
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

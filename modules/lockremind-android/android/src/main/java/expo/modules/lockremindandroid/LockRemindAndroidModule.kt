package expo.modules.lockremindandroid

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.net.Uri
import android.os.Build
import android.view.WindowManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import kotlin.math.max
import kotlin.math.min

class LockRemindAndroidModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LockRemindAndroid")

    AsyncFunction("applyLockScreenWallpaper") { payload: Map<String, Any?> ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is unavailable")
      val bitmap = renderWallpaper(payload, context)
      val outputFile = File(context.cacheDir, "lockremind-lockscreen.png")
      try {
        FileOutputStream(outputFile).use { stream ->
          if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream)) {
            throw IllegalStateException("锁屏壁纸图片编码失败")
          }
        }

        val wallpaperManager = WallpaperManager.getInstance(context)
        var applied = false
        var primaryError: Throwable? = null
        try {
          wallpaperManager.setBitmap(bitmap, null, true, WallpaperManager.FLAG_LOCK)
          applied = true
        } catch (error: Throwable) {
          primaryError = error
        }

        if (!applied) {
          try {
            FileInputStream(outputFile).use { stream ->
              wallpaperManager.setStream(stream, null, true, WallpaperManager.FLAG_LOCK)
            }
            applied = true
          } catch (fallbackError: Throwable) {
            val detail = fallbackError.message ?: primaryError?.message ?: "系统拒绝了锁屏壁纸设置"
            throw IllegalStateException("设置锁屏壁纸失败：$detail", fallbackError)
          }
        }

        mapOf(
          "status" to if (applied) "APPLIED" else "FAILED",
          "path" to outputFile.absolutePath,
          "message" to "锁屏壁纸已写入系统",
        )
      } finally {
        if (!bitmap.isRecycled) bitmap.recycle()
      }
    }

    AsyncFunction("updateLockScreenWidget") { payload: Map<String, Any?> ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is unavailable")
      val widgetText = payload["widgetText"] as? String ?: "打开 App 设置要显示的提醒"
      LockRemindWidgetReceiver.saveAndUpdate(context, widgetText)
      mapOf("status" to "UPDATED")
    }

    AsyncFunction("scheduleLockScreenWallpaperRefreshes") { payload: Map<String, Any?> ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is unavailable")
      WallpaperRefreshScheduler.schedule(context, payload)
      mapOf("status" to "SCHEDULED", "message" to "已安排锁屏状态自动刷新")
    }

    Function("isAvailable") {
      appContext.reactContext != null
    }
  }

  companion object {
    internal fun applyPayload(context: Context, payload: Map<String, Any?>): Boolean {
      val bitmap = renderWallpaper(payload, context)
      val outputFile = File(context.cacheDir, "lockremind-lockscreen-background.png")
      try {
        FileOutputStream(outputFile).use { stream ->
          if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream)) {
            throw IllegalStateException("锁屏壁纸图片编码失败")
          }
        }
        val wallpaperManager = WallpaperManager.getInstance(context)
        try {
          wallpaperManager.setBitmap(bitmap, null, true, WallpaperManager.FLAG_LOCK)
        } catch (primaryError: Throwable) {
          try {
            FileInputStream(outputFile).use { stream ->
              wallpaperManager.setStream(stream, null, true, WallpaperManager.FLAG_LOCK)
            }
          } catch (fallbackError: Throwable) {
            throw IllegalStateException(fallbackError.message ?: primaryError.message ?: "系统拒绝了锁屏壁纸设置", fallbackError)
          }
        }
        return true
      } finally {
        if (!bitmap.isRecycled) bitmap.recycle()
      }
    }

  private fun renderWallpaper(payload: Map<String, Any?>, context: Context): Bitmap {
    val (width, height) = targetDimensions(context)
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val backgroundId = payload["backgroundId"] as? String ?: "mist-lines"
    val displayMode = payload["displayMode"] as? String ?: "TEXT_SYMBOL"
    val lockScreenPosition = payload["lockScreenPosition"] as? String ?: "CENTER"
    val backgroundUri = payload["backgroundUri"] as? String
    if (!drawCustomBackground(canvas, context, backgroundUri, width, height)) {
      canvas.drawColor(backgroundColor(backgroundId))
      drawAbstractLines(canvas, backgroundId, width, height)
    }

    val compactScale = (width.toFloat() / 1080f).coerceIn(0.58f, 1.55f)
    val cardText = Color.parseColor("#17302D")
    val cardMutedText = Color.parseColor("#6C7770")
    val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = cardText
      typeface = android.graphics.Typeface.create("sans", android.graphics.Typeface.BOLD)
    }
    val muted = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = cardMutedText
      typeface = android.graphics.Typeface.create("sans", android.graphics.Typeface.NORMAL)
    }

    val nowMillis = System.currentTimeMillis()
    val rawItems = (payload["items"] as? List<*>)
      ?.mapIndexedNotNull { index, raw ->
        val item = raw as? Map<*, *> ?: return@mapIndexedNotNull null
        Triple(index, item, occurrenceFor(item, nowMillis))
      }
      ?: emptyList()
    val items = rawItems.sortedWith(compareBy<Triple<Int, Map<*, *>, Long?>> {
      val occurrence = it.third
      when {
        occurrence == null -> 2
        occurrence <= nowMillis -> 1
        else -> 0
      }
    }.thenBy { it.third ?: Long.MAX_VALUE }.thenBy { it.first })
    val showText = displayMode == "TEXT" || displayMode == "TEXT_SYMBOL"
    val showSymbol = displayMode == "SYMBOL" || displayMode == "TEXT_SYMBOL"
    val cardHeight = (176f * compactScale).coerceIn(132f, 280f)
    val rowHeight = max(cardHeight + 12f * compactScale, 194f * compactScale)
    val firstTop = when (lockScreenPosition) {
      "TOP" -> height * 0.26f
      "BOTTOM" -> height * 0.54f
      else -> height * 0.36f
    }
    val horizontalMargin = (width * 0.052f).coerceIn(28f, 120f)
    val titleColor = titleColor(context, backgroundId, backgroundUri)

    ink.color = titleColor
    ink.textSize = (30f * compactScale).coerceIn(24f, 42f)
    canvas.drawText("眼前${items.take(10).size}件事", horizontalMargin, firstTop - 24f * compactScale, ink)

    items.take(10).forEachIndexed { index, sortedItem ->
      val item = sortedItem.second
      val top = firstTop + 20f * compactScale + index * rowHeight
      val occurrence = sortedItem.third
      val statusColor = statusColorFor(occurrence, nowMillis, item["statusColor"] as? String)
      val text = (item["text"] as? String ?: "").take(12)
      val symbol = item["symbol"] as? String ?: "⏰"
      val meta = refreshMeta(item["meta"] as? String ?: (item["time"] as? String ?: "未设时间"), occurrence, nowMillis)

      val card = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(232, 255, 252, 246)
      }
      val left = horizontalMargin
      val right = width - horizontalMargin
      canvas.drawRoundRect(RectF(left, top, right, top + cardHeight), 28f * compactScale, 28f * compactScale, card)

      val centerY = top + cardHeight / 2f
      var contentX = left + 24f * compactScale
      if (showSymbol) {
        val symbolSize = min(112f * compactScale, cardHeight - 22f * compactScale).coerceAtLeast(64f * compactScale)
        val symbolTop = top + (cardHeight - symbolSize) / 2f
        val symbolBox = RectF(contentX, symbolTop, contentX + symbolSize, symbolTop + symbolSize)
        val symbolFill = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.argb(34, Color.red(statusColor), Color.green(statusColor), Color.blue(statusColor))
          style = Paint.Style.FILL
        }
        val symbolBorder = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = statusColor
          style = Paint.Style.STROKE
          strokeWidth = 6f * compactScale
        }
        canvas.drawRoundRect(symbolBox, 19f * compactScale, 19f * compactScale, symbolFill)
        canvas.drawRoundRect(symbolBox, 19f * compactScale, 19f * compactScale, symbolBorder)
        ink.color = statusColor
        ink.textSize = if (symbol.length > 2) 36f * compactScale else 56f * compactScale
        val symbolText = symbol.take(3)
        val symbolWidth = ink.measureText(symbolText)
        canvas.drawText(symbolText, symbolBox.centerX() - symbolWidth / 2f, centerY - (ink.ascent() + ink.descent()) / 2f, ink)
        ink.color = cardText
        contentX = symbolBox.right + 20f * compactScale
      }

      val maxTextWidth = right - contentX - 24f * compactScale
      if (showText) {
        ink.textSize = (46f * compactScale).coerceIn(28f, 64f)
        val visibleTitle = fitText(ink, text, maxTextWidth)
        canvas.drawText(visibleTitle, contentX, centerY - 8f * compactScale, ink)
      }

      muted.textSize = (27f * compactScale).coerceIn(18f, 34f)
      val metaText = fitText(muted, meta, maxTextWidth)
      val metaBaseline = if (showText) centerY + 30f * compactScale else centerY - (muted.ascent() + muted.descent()) / 2f
      canvas.drawText(metaText, contentX, metaBaseline, muted)
    }

    if (items.isEmpty()) {
      muted.textSize = (24f * compactScale).coerceIn(18f, 30f)
      canvas.drawText("暂时没有要显示的提醒", horizontalMargin, firstTop + 72f * compactScale, muted)
    }
    return bitmap
  }

  private fun occurrenceFor(item: Map<*, *>, nowMillis: Long): Long? {
    val time = item["occurTime"] as? String
    if (item["repeatDaily"] == true && time != null) {
      val parts = time.split(":")
      if (parts.size == 2) {
        val hour = parts[0].toIntOrNull() ?: return null
        val minute = parts[1].toIntOrNull() ?: return null
        val calendar = java.util.Calendar.getInstance().apply {
          timeInMillis = nowMillis
          set(java.util.Calendar.HOUR_OF_DAY, hour)
          set(java.util.Calendar.MINUTE, minute)
          set(java.util.Calendar.SECOND, 0)
          set(java.util.Calendar.MILLISECOND, 0)
        }
        if (calendar.timeInMillis <= nowMillis) calendar.add(java.util.Calendar.DAY_OF_YEAR, 1)
        return calendar.timeInMillis
      }
    }
    return when (val value = item["occurrenceAt"]) {
      is Number -> value.toLong()
      is String -> value.toLongOrNull()
      else -> null
    }
  }

  private fun statusColorFor(occurrence: Long?, nowMillis: Long, fallback: String?): Int {
    val deltaHours = if (occurrence == null) Double.POSITIVE_INFINITY else (occurrence - nowMillis).toDouble() / (60 * 60 * 1000)
    return when {
      deltaHours <= 0 -> Color.parseColor("#8D9591")
      deltaHours <= 2 -> Color.parseColor("#C96857")
      deltaHours <= 24 -> Color.parseColor("#C79C4A")
      fallback != null -> parseColorOrDefault(fallback, "#6FA77A")
      else -> Color.parseColor("#6FA77A")
    }
  }

  private fun refreshMeta(meta: String, occurrence: Long?, nowMillis: Long): String {
    val withoutStatus = meta.replace(" · 到点", "")
    return if (occurrence != null && occurrence <= nowMillis) "$withoutStatus · 到点" else withoutStatus
  }

  private fun targetDimensions(context: Context): Pair<Int, Int> {
    val metrics = context.resources.displayMetrics
    var width = metrics.widthPixels
    var height = metrics.heightPixels
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val manager = context.getSystemService(WindowManager::class.java)
      val bounds = manager?.currentWindowMetrics?.bounds
      if (bounds != null) {
        width = bounds.width()
        height = bounds.height()
      }
    }
    return Pair(width.coerceIn(480, 4096), height.coerceIn(800, 4096))
  }
  private fun titleColor(context: Context, backgroundId: String, backgroundUri: String?): Int {
    val luminance = if (!backgroundUri.isNullOrBlank()) {
      val sample = decodeSampledBitmap(context, backgroundUri, 8, 8)
      if (sample == null) {
        luminanceOf(backgroundColor(backgroundId))
      } else {
        var total = 0.0
        for (x in 0 until sample.width) {
          for (y in 0 until sample.height) total += luminanceOf(sample.getPixel(x, y))
        }
        if (!sample.isRecycled) sample.recycle()
        total / (sample.width * sample.height).coerceAtLeast(1)
      }
    } else {
      luminanceOf(backgroundColor(backgroundId))
    }
    return if (luminance < 0.52) Color.parseColor("#FFF9EA") else Color.parseColor("#17302D")
  }
  private fun luminanceOf(color: Int): Double {
    return (0.2126 * Color.red(color) + 0.7152 * Color.green(color) + 0.0722 * Color.blue(color)) / 255.0
  }

  private fun fitText(paint: Paint, value: String, maxWidth: Float): String {
    var result = value
    while (result.length > 1 && paint.measureText(result) > maxWidth) result = result.dropLast(1)
    return result
  }

  private fun parseColorOrDefault(value: String?, fallback: String): Int {
    return try {
      Color.parseColor(value ?: fallback)
    } catch (_: IllegalArgumentException) {
      Color.parseColor(fallback)
    }
  }

  private fun backgroundColor(id: String): Int = when (id) {
    "night-orbit" -> Color.rgb(32, 52, 50)
    "paper-garden" -> Color.rgb(237, 225, 207)
    "paper-contours" -> Color.rgb(231, 239, 232)
    else -> Color.rgb(232, 228, 217)
  }

  private fun drawCustomBackground(canvas: Canvas, context: Context, uri: String?, width: Int, height: Int): Boolean {
    if (uri.isNullOrBlank()) return false
    val bitmap = decodeSampledBitmap(context, uri, width, height) ?: return false
    return try {
      val sourceRatio = bitmap.width.toFloat() / bitmap.height.toFloat()
      val targetRatio = width.toFloat() / height.toFloat()
      val sourceRect = if (sourceRatio > targetRatio) {
        val cropWidth = (bitmap.height * targetRatio).toInt().coerceAtLeast(1)
        val left = ((bitmap.width - cropWidth) / 2).coerceAtLeast(0)
        Rect(left, 0, (left + cropWidth).coerceAtMost(bitmap.width), bitmap.height)
      } else {
        val cropHeight = (bitmap.width / targetRatio).toInt().coerceAtLeast(1)
        val top = ((bitmap.height - cropHeight) / 2).coerceAtLeast(0)
        Rect(0, top, bitmap.width, (top + cropHeight).coerceAtMost(bitmap.height))
      }
      canvas.drawBitmap(bitmap, sourceRect, RectF(0f, 0f, width.toFloat(), height.toFloat()), Paint(Paint.ANTI_ALIAS_FLAG))
      true
    } finally {
      if (!bitmap.isRecycled) bitmap.recycle()
    }
  }

  private fun decodeSampledBitmap(context: Context, uriValue: String, targetWidth: Int, targetHeight: Int): Bitmap? {
    return try {
      val uri = Uri.parse(uriValue)
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      openInputStream(context, uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
      if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
      val sample = calculateSampleSize(bounds.outWidth, bounds.outHeight, targetWidth, targetHeight)
      val options = BitmapFactory.Options().apply { inSampleSize = sample; inPreferredConfig = Bitmap.Config.ARGB_8888 }
      openInputStream(context, uri)?.use { BitmapFactory.decodeStream(it, null, options) }
    } catch (_: Throwable) {
      null
    }
  }

  private fun openInputStream(context: Context, uri: Uri) = if (uri.scheme == "content") {
    context.contentResolver.openInputStream(uri)
  } else {
    val path = uri.path ?: uri.toString().removePrefix("file://")
    FileInputStream(File(path))
  }

  private fun calculateSampleSize(sourceWidth: Int, sourceHeight: Int, targetWidth: Int, targetHeight: Int): Int {
    var sample = 1
    while (sourceWidth / (sample * 2) >= targetWidth && sourceHeight / (sample * 2) >= targetHeight) sample *= 2
    return sample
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
}

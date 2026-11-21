package expo.modules.lockremindandroid

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

object WallpaperRefreshScheduler {
  private const val PREFS = "lockremind_wallpaper_refresh"
  private const val PAYLOAD_KEY = "payload"
  private const val TIMES_KEY = "times"
  const val ACTION_REFRESH = "expo.modules.lockremindandroid.REFRESH_WALLPAPER"
  const val ACTION_BOOT = "android.intent.action.BOOT_COMPLETED"

  fun schedule(context: Context, payload: Map<String, Any?>) {
    val json = valueToJson(payload) as JSONObject
    val preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    preferences.edit().putString(PAYLOAD_KEY, json.toString()).apply()
    scheduleFromJson(context, json)
  }

  fun handleRefresh(context: Context) {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(PAYLOAD_KEY, null) ?: return
    val payload = jsonObjectToMap(JSONObject(raw))
    try {
      LockRemindAndroidModule.applyPayload(context, payload)
    } finally {
      scheduleFromJson(context, JSONObject(raw))
    }
  }

  private fun scheduleFromJson(context: Context, payload: JSONObject) {
    val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return
    cancelExisting(context, alarmManager)

    val now = System.currentTimeMillis()
    val times = linkedSetOf<Long>()
    val items = payload.optJSONArray("items") ?: JSONArray()
    for (index in 0 until items.length()) {
      val item = items.optJSONObject(index) ?: continue
      val occurrence = nextOccurrence(item, now) ?: continue
      listOf(occurrence - 24L * 60L * 60L * 1000L, occurrence - 2L * 60L * 60L * 1000L, occurrence)
        .filter { it > now + 1000L }
        .forEach(times::add)
    }

    val scheduled = mutableListOf<Long>()
    times.forEach { triggerAt ->
      val intent = Intent(context, WallpaperRefreshReceiver::class.java).apply {
        action = ACTION_REFRESH
        data = Uri.parse("lockremind://wallpaper-refresh/$triggerAt")
      }
      val pendingIntent = PendingIntent.getBroadcast(
        context,
        requestCode(triggerAt),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
      alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
      scheduled += triggerAt
    }
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putString(TIMES_KEY, scheduled.joinToString(","))
      .apply()
  }

  private fun cancelExisting(context: Context, alarmManager: AlarmManager) {
    val stored = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(TIMES_KEY, null) ?: return
    stored.split(",").mapNotNull { it.toLongOrNull() }.forEach { triggerAt ->
      val intent = Intent(context, WallpaperRefreshReceiver::class.java).apply {
        action = ACTION_REFRESH
        data = Uri.parse("lockremind://wallpaper-refresh/$triggerAt")
      }
      val pendingIntent = PendingIntent.getBroadcast(
        context,
        requestCode(triggerAt),
        intent,
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE,
      )
      if (pendingIntent != null) {
        alarmManager.cancel(pendingIntent)
        pendingIntent.cancel()
      }
    }
  }

  private fun nextOccurrence(item: JSONObject, now: Long): Long? {
    if (item.optBoolean("repeatDaily", false)) {
      val time = item.optString("occurTime", "")
      val parts = time.split(":")
      if (parts.size == 2) {
        val hour = parts[0].toIntOrNull() ?: return null
        val minute = parts[1].toIntOrNull() ?: return null
        val calendar = Calendar.getInstance().apply {
          timeInMillis = now
          set(Calendar.HOUR_OF_DAY, hour)
          set(Calendar.MINUTE, minute)
          set(Calendar.SECOND, 0)
          set(Calendar.MILLISECOND, 0)
        }
        if (calendar.timeInMillis <= now) calendar.add(Calendar.DAY_OF_YEAR, 1)
        return calendar.timeInMillis
      }
    }
    return if (item.isNull("occurrenceAt")) null else item.optLong("occurrenceAt", 0L).takeIf { it > 0L }
  }

  private fun requestCode(triggerAt: Long): Int = (triggerAt xor (triggerAt ushr 32)).toInt()

  private fun valueToJson(value: Any?): Any? = when (value) {
    null -> JSONObject.NULL
    is Map<*, *> -> JSONObject().apply {
      value.forEach { (key, child) -> if (key is String) put(key, valueToJson(child)) }
    }
    is List<*> -> JSONArray().apply { value.forEach { put(valueToJson(it)) } }
    else -> value
  }

  private fun jsonObjectToMap(value: JSONObject): Map<String, Any?> = buildMap {
    val keys = value.keys()
    while (keys.hasNext()) {
      val key = keys.next()
      put(key, jsonToValue(value.get(key)))
    }
  }

  private fun jsonToValue(value: Any?): Any? = when (value) {
    JSONObject.NULL -> null
    is JSONObject -> jsonObjectToMap(value)
    is JSONArray -> buildList { for (index in 0 until value.length()) add(jsonToValue(value.get(index))) }
    else -> value
  }
}

class WallpaperRefreshReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    when (intent?.action) {
      WallpaperRefreshScheduler.ACTION_REFRESH,
      WallpaperRefreshScheduler.ACTION_BOOT -> WallpaperRefreshScheduler.handleRefresh(context)
    }
  }
}

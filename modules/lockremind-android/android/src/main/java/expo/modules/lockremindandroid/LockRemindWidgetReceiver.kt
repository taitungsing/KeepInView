package expo.modules.lockremindandroid

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews

class LockRemindWidgetReceiver : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    appWidgetIds.forEach { appWidgetId ->
      updateWidget(context, appWidgetManager, appWidgetId)
    }
  }

  companion object {
    private const val PREFS_NAME = "lockremind_android_surfaces"
    private const val WIDGET_TEXT_KEY = "widget_text"

    fun saveAndUpdate(context: Context, text: String) {
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString(WIDGET_TEXT_KEY, text)
        .apply()

      val manager = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, LockRemindWidgetReceiver::class.java)
      manager.getAppWidgetIds(component).forEach { appWidgetId ->
        updateWidget(context, manager, appWidgetId)
      }
    }

    private fun updateWidget(
      context: Context,
      manager: AppWidgetManager,
      appWidgetId: Int,
    ) {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val text = prefs.getString(WIDGET_TEXT_KEY, "打开 App 设置要显示的提醒")
        ?: "打开 App 设置要显示的提醒"
      val views = RemoteViews(context.packageName, R.layout.lockremind_widget)
      views.setTextViewText(R.id.lockremind_widget_text, text)
      manager.updateAppWidget(appWidgetId, views)
    }
  }
}

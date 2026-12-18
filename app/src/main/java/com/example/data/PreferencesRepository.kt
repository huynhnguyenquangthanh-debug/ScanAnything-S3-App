package com.example.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.scanPrefsDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "scananything_s3_prefs"
)

data class AppPreferences(
    val baseUrl: String = Esp32UrlValidator.DEFAULT_BASE_URL,
    val demoMode: Boolean = false,
    val autoRefreshEnabled: Boolean = false,
    val autoRefreshIntervalSec: Int = 10
)

class PreferencesRepository(private val context: Context) {

    private object Keys {
        val BASE_URL = stringPreferencesKey("esp32_base_url")
        val DEMO_MODE = booleanPreferencesKey("demo_mode")
        val AUTO_REFRESH_ENABLED = booleanPreferencesKey("auto_refresh_enabled")
        val AUTO_REFRESH_INTERVAL = intPreferencesKey("auto_refresh_interval_sec")
    }

    val preferencesFlow: Flow<AppPreferences> = context.scanPrefsDataStore.data.map { prefs ->
        val rawInterval = prefs[Keys.AUTO_REFRESH_INTERVAL] ?: 10
        AppPreferences(
            baseUrl = prefs[Keys.BASE_URL]?.ifBlank { Esp32UrlValidator.DEFAULT_BASE_URL }
                ?: Esp32UrlValidator.DEFAULT_BASE_URL,
            demoMode = prefs[Keys.DEMO_MODE] ?: false,
            autoRefreshEnabled = prefs[Keys.AUTO_REFRESH_ENABLED] ?: false,
            autoRefreshIntervalSec = if (rawInterval in setOf(5, 10, 30)) rawInterval else 10
        )
    }

    suspend fun saveBaseUrl(url: String) {
        context.scanPrefsDataStore.edit { it[Keys.BASE_URL] = url }
    }

    suspend fun setDemoMode(enabled: Boolean) {
        context.scanPrefsDataStore.edit { it[Keys.DEMO_MODE] = enabled }
    }

    suspend fun setAutoRefreshEnabled(enabled: Boolean) {
        context.scanPrefsDataStore.edit { it[Keys.AUTO_REFRESH_ENABLED] = enabled }
    }

    suspend fun setAutoRefreshInterval(seconds: Int) {
        val safe = if (seconds in setOf(5, 10, 30)) seconds else 10
        context.scanPrefsDataStore.edit { it[Keys.AUTO_REFRESH_INTERVAL] = safe }
    }
}

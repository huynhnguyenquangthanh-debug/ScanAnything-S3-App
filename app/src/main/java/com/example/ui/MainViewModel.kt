package com.example.ui

import android.app.Application
import android.net.Uri
import android.provider.OpenableColumns
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.R
import com.example.data.ApiResult
import com.example.data.ConnectionState
import com.example.data.CsvExporter
import com.example.data.DemoDataProvider
import com.example.data.DeviceAlias
import com.example.data.Esp32ApiClient
import com.example.data.Esp32UrlValidator
import com.example.data.ModuleStatus
import com.example.data.PreferencesRepository
import com.example.data.QuickFilter
import com.example.data.RgbColor
import com.example.data.ScanMode
import com.example.data.SystemInfo
import com.example.data.UrlValidationResult
import com.example.data.WifiBoundSocketProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.IOException
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val prefsRepo = PreferencesRepository(application)
    private val apiClient = Esp32ApiClient(WifiBoundSocketProvider(application))

    private val _uiState = MutableStateFlow(MainUiState())
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    private val _snackbarMessages = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val snackbarMessages: SharedFlow<String> = _snackbarMessages.asSharedFlow()

    private var scanJob: Job? = null
    private var autoRefreshJob: Job? = null
    private var demoAliases: MutableList<DeviceAlias> = DemoDataProvider.initialAliases().toMutableList()
    private val demoStartMillis = System.currentTimeMillis()
    private var isWavesTabVisible = true
    private var isAppInForeground = true

    companion object {
        private const val MAX_OTA_FILE_BYTES = 16L * 1024L * 1024L
    }

    init {
        viewModelScope.launch {
            val prefs = prefsRepo.preferencesFlow.first()
            _uiState.update {
                it.copy(
                    baseUrl = prefs.baseUrl,
                    baseUrlInput = prefs.baseUrl,
                    demoMode = prefs.demoMode,
                    autoRefreshEnabled = prefs.autoRefreshEnabled,
                    autoRefreshIntervalSec = prefs.autoRefreshIntervalSec
                )
            }
            if (prefs.demoMode) {
                populateDemoState(jitter = false)
            } else {
                probeConnection(quickTimeout = true, silentError = true)
            }
            restartAutoRefreshLoop()
        }
    }

    private fun appContext() = getApplication<Application>()

    private fun nowTimeLabel(): String =
        SimpleDateFormat("HH:mm:ss", Locale.forLanguageTag("vi-VN")).format(Date())

    private fun postMessage(message: String) {
        _snackbarMessages.tryEmit(message)
    }

    private fun demoUptimeBoost(): Long =
        ((System.currentTimeMillis() - demoStartMillis) / 1000L).coerceAtLeast(0L)

    private fun populateDemoState(jitter: Boolean) {
        _uiState.update {
            it.copy(
                connectionState = ConnectionState.DEMO,
                activeError = null,
                wifiNetworks = DemoDataProvider.sampleWifi(jitter),
                bleDevices = DemoDataProvider.sampleBle(jitter),
                aliases = demoAliases.sortedBy { a -> a.name.lowercase(Locale.getDefault()) },
                moduleStatus = DemoDataProvider.sampleModules(),
                systemInfo = DemoDataProvider.sampleSystemInfo(demoUptimeBoost()),
                hasAttemptedScan = true,
                lastUpdatedLabel = nowTimeLabel()
            )
        }
    }

    fun setWavesVisibility(visible: Boolean) {
        if (isWavesTabVisible != visible) {
            isWavesTabVisible = visible
            restartAutoRefreshLoop()
        }
    }

    fun setAppForeground(foreground: Boolean) {
        if (isAppInForeground != foreground) {
            isAppInForeground = foreground
            restartAutoRefreshLoop()
        }
    }

    fun dismissError() {
        _uiState.update { it.copy(activeError = null) }
    }

    // --- Tab 1: Waves ---

    fun selectScanMode(mode: ScanMode) {
        _uiState.update { state ->
            val nextFilter = if (mode == ScanMode.BLE && state.selectedFilter == QuickFilter.OPEN) {
                QuickFilter.ALL
            } else {
                state.selectedFilter
            }
            state.copy(
                scanMode = mode,
                selectedFilter = nextFilter,
                selectedChannel = if (mode == ScanMode.BLE) null else state.selectedChannel
            )
        }
    }

    fun startScan(mode: ScanMode, isAuto: Boolean = false) {
        if (_uiState.value.isUploadingOta) return
        if (isAuto && _uiState.value.isScanning) return

        scanJob?.cancel()
        selectScanMode(mode)

        scanJob = viewModelScope.launch {
            _uiState.update {
                it.copy(
                    isScanning = true,
                    scanningMode = mode,
                    hasAttemptedScan = true,
                    activeError = if (isAuto) it.activeError else null
                )
            }

            if (_uiState.value.demoMode) {
                delay(if (mode == ScanMode.WIFI) 450L else 850L)
                _uiState.update {
                    it.copy(
                        isScanning = false,
                        scanningMode = null,
                        connectionState = ConnectionState.DEMO,
                        wifiNetworks = if (mode == ScanMode.WIFI) DemoDataProvider.sampleWifi(jitter = true) else it.wifiNetworks,
                        bleDevices = if (mode == ScanMode.BLE) DemoDataProvider.sampleBle(jitter = true) else it.bleDevices,
                        lastUpdatedLabel = nowTimeLabel()
                    )
                }
                return@launch
            }

            val baseUrl = _uiState.value.baseUrl
            when (mode) {
                ScanMode.WIFI -> {
                    when (val result = apiClient.scanWifi(baseUrl)) {
                        is ApiResult.Success -> {
                            _uiState.update {
                                it.copy(
                                    isScanning = false,
                                    scanningMode = null,
                                    connectionState = ConnectionState.CONNECTED,
                                    activeError = null,
                                    wifiNetworks = result.data,
                                    lastUpdatedLabel = nowTimeLabel()
                                )
                            }
                            if (_uiState.value.aliases.isEmpty() && !isAuto) {
                                refreshAliases(silent = true)
                            }
                        }
                        is ApiResult.Failure -> {
                            _uiState.update {
                                it.copy(
                                    isScanning = false,
                                    scanningMode = null,
                                    connectionState = ConnectionState.OFFLINE,
                                    activeError = result.error
                                )
                            }
                        }
                    }
                }
                ScanMode.BLE -> {
                    when (val result = apiClient.scanBle(baseUrl, durationMs = 4000)) {
                        is ApiResult.Success -> {
                            _uiState.update {
                                it.copy(
                                    isScanning = false,
                                    scanningMode = null,
                                    connectionState = ConnectionState.CONNECTED,
                                    activeError = null,
                                    bleDevices = result.data,
                                    lastUpdatedLabel = nowTimeLabel()
                                )
                            }
                        }
                        is ApiResult.Failure -> {
                            _uiState.update {
                                it.copy(
                                    isScanning = false,
                                    scanningMode = null,
                                    connectionState = ConnectionState.OFFLINE,
                                    activeError = result.error
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    fun setAutoRefreshEnabled(enabled: Boolean) {
        _uiState.update { it.copy(autoRefreshEnabled = enabled) }
        viewModelScope.launch { prefsRepo.setAutoRefreshEnabled(enabled) }
        restartAutoRefreshLoop()
    }

    fun setAutoRefreshInterval(seconds: Int) {
        val safe = if (seconds in setOf(5, 10, 30)) seconds else 10
        _uiState.update { it.copy(autoRefreshIntervalSec = safe) }
        viewModelScope.launch { prefsRepo.setAutoRefreshInterval(safe) }
        restartAutoRefreshLoop()
    }

    private fun restartAutoRefreshLoop() {
        autoRefreshJob?.cancel()
        val state = _uiState.value
        if (!state.autoRefreshEnabled || !isWavesTabVisible || !isAppInForeground) return

        autoRefreshJob = viewModelScope.launch {
            while (isActive) {
                val intervalMs = _uiState.value.autoRefreshIntervalSec.coerceAtLeast(5) * 1000L
                delay(intervalMs)
                val current = _uiState.value
                if (!current.autoRefreshEnabled || !isWavesTabVisible || !isAppInForeground) break
                if (!current.isScanning && !current.isUploadingOta) {
                    startScan(current.scanMode, isAuto = true)
                }
            }
        }
    }

    fun updateSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun selectQuickFilter(filter: QuickFilter) {
        _uiState.update { it.copy(selectedFilter = filter) }
    }

    fun toggleChannelFilter(channel: Int) {
        _uiState.update { state ->
            state.copy(selectedChannel = if (state.selectedChannel == channel) null else channel)
        }
    }

    fun resetWaveFilters() {
        _uiState.update {
            it.copy(searchQuery = "", selectedFilter = QuickFilter.ALL, selectedChannel = null)
        }
    }

    fun exportCsvToUri(uri: Uri) {
        val items = _uiState.value.filteredDevices
        if (items.isEmpty()) {
            postMessage(appContext().getString(R.string.waves_csv_empty))
            return
        }
        viewModelScope.launch {
            val csv = CsvExporter.buildCsv(items)
            val saved = withContext(Dispatchers.IO) {
                try {
                    appContext().contentResolver.openOutputStream(uri)?.use { out ->
                        out.write(csv.toByteArray(Charsets.UTF_8))
                        out.flush()
                    }
                    true
                } catch (_: IOException) {
                    false
                } catch (_: SecurityException) {
                    false
                }
            }
            if (saved) {
                postMessage(appContext().getString(R.string.waves_csv_exported, items.size))
            } else {
                postMessage(appContext().getString(R.string.waves_csv_failed))
            }
        }
    }

    // --- Tab 2: Protocols ---

    fun refreshModules(silent: Boolean = false) {
        viewModelScope.launch {
            if (_uiState.value.demoMode) {
                _uiState.update {
                    it.copy(
                        isLoadingModules = false,
                        moduleStatus = DemoDataProvider.sampleModules(),
                        connectionState = ConnectionState.DEMO
                    )
                }
                return@launch
            }
            _uiState.update { it.copy(isLoadingModules = true) }
            when (val res = apiClient.getStatus(_uiState.value.baseUrl)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            isLoadingModules = false,
                            moduleStatus = res.data,
                            connectionState = ConnectionState.CONNECTED,
                            activeError = null
                        )
                    }
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(
                            isLoadingModules = false,
                            connectionState = ConnectionState.OFFLINE,
                            activeError = if (silent) it.activeError else res.error
                        )
                    }
                }
            }
        }
    }

    // --- Tab 3: Library (Aliases) ---

    fun updateLibrarySearch(query: String) {
        _uiState.update { it.copy(librarySearchQuery = query) }
    }

    fun refreshAliases(silent: Boolean = false) {
        viewModelScope.launch {
            if (_uiState.value.demoMode) {
                _uiState.update {
                    it.copy(
                        isLoadingAliases = false,
                        aliases = demoAliases.sortedBy { a -> a.name.lowercase(Locale.getDefault()) }
                    )
                }
                return@launch
            }
            _uiState.update { it.copy(isLoadingAliases = true) }
            when (val res = apiClient.getAliases(_uiState.value.baseUrl)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            isLoadingAliases = false,
                            aliases = res.data,
                            connectionState = ConnectionState.CONNECTED,
                            activeError = null
                        )
                    }
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(
                            isLoadingAliases = false,
                            connectionState = ConnectionState.OFFLINE,
                            activeError = if (silent) it.activeError else res.error
                        )
                    }
                }
            }
        }
    }

    fun openAddAliasDialog() {
        _uiState.update {
            it.copy(aliasDialog = AliasDialogState(isMacEditable = true))
        }
    }

    fun openEditAliasDialog(mac: String, currentName: String?) {
        _uiState.update {
            it.copy(
                aliasDialog = AliasDialogState(
                    initialMac = Esp32UrlValidator.normalizeMac(mac),
                    initialName = currentName.orEmpty(),
                    isMacEditable = false
                )
            )
        }
    }

    fun dismissAliasDialog() {
        _uiState.update { it.copy(aliasDialog = null) }
    }

    fun saveAlias(macRaw: String, nameRaw: String) {
        val mac = Esp32UrlValidator.normalizeMac(macRaw)
        val name = Esp32UrlValidator.sanitizeAliasName(nameRaw)
        if (!Esp32UrlValidator.isValidMac(mac) || !Esp32UrlValidator.isValidAliasName(name)) return

        viewModelScope.launch {
            _uiState.update { state ->
                state.copy(aliasDialog = state.aliasDialog?.copy(isSaving = true))
            }
            if (_uiState.value.demoMode) {
                demoAliases.removeAll { it.mac.equals(mac, ignoreCase = true) }
                demoAliases.add(DeviceAlias(mac, name))
                _uiState.update {
                    it.copy(
                        aliases = demoAliases.sortedBy { a -> a.name.lowercase(Locale.getDefault()) },
                        aliasDialog = null
                    )
                }
                postMessage(appContext().getString(R.string.library_saved_toast, name))
                return@launch
            }

            when (val res = apiClient.saveAlias(_uiState.value.baseUrl, mac, name)) {
                is ApiResult.Success -> {
                    _uiState.update { state ->
                        val updated = state.aliases.filterNot { it.mac.equals(mac, true) } +
                            DeviceAlias(mac, name)
                        state.copy(
                            aliases = updated.sortedBy { it.name.lowercase(Locale.getDefault()) },
                            aliasDialog = null,
                            connectionState = ConnectionState.CONNECTED,
                            activeError = null
                        )
                    }
                    postMessage(appContext().getString(R.string.library_saved_toast, name))
                }
                is ApiResult.Failure -> {
                    _uiState.update { state ->
                        state.copy(
                            aliasDialog = state.aliasDialog?.copy(isSaving = false),
                            connectionState = ConnectionState.OFFLINE,
                            activeError = res.error
                        )
                    }
                    postMessage(res.error.toLocalizedMessage(appContext()))
                }
            }
        }
    }

    fun deleteAlias(macRaw: String) {
        val mac = Esp32UrlValidator.normalizeMac(macRaw)
        viewModelScope.launch {
            if (_uiState.value.demoMode) {
                demoAliases.removeAll { it.mac.equals(mac, ignoreCase = true) }
                _uiState.update {
                    it.copy(aliases = demoAliases.sortedBy { a -> a.name.lowercase(Locale.getDefault()) })
                }
                postMessage(appContext().getString(R.string.library_deleted_toast))
                return@launch
            }

            when (val res = apiClient.deleteAlias(_uiState.value.baseUrl, mac)) {
                is ApiResult.Success -> {
                    _uiState.update { state ->
                        state.copy(
                            aliases = state.aliases.filterNot { it.mac.equals(mac, true) },
                            connectionState = ConnectionState.CONNECTED,
                            activeError = null
                        )
                    }
                    postMessage(appContext().getString(R.string.library_deleted_toast))
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(connectionState = ConnectionState.OFFLINE, activeError = res.error)
                    }
                    postMessage(res.error.toLocalizedMessage(appContext()))
                }
            }
        }
    }

    // --- Tab 4: System ---

    fun setDemoMode(enabled: Boolean) {
        scanJob?.cancel()
        viewModelScope.launch { prefsRepo.setDemoMode(enabled) }
        if (enabled) {
            _uiState.update {
                it.copy(
                    demoMode = true,
                    isScanning = false,
                    scanningMode = null,
                    selectedChannel = null,
                    activeError = null
                )
            }
            populateDemoState(jitter = false)
        } else {
            _uiState.update {
                it.copy(
                    demoMode = false,
                    isScanning = false,
                    scanningMode = null,
                    connectionState = ConnectionState.OFFLINE,
                    wifiNetworks = emptyList(),
                    bleDevices = emptyList(),
                    aliases = emptyList(),
                    moduleStatus = ModuleStatus(),
                    systemInfo = SystemInfo(),
                    hasAttemptedScan = false,
                    selectedChannel = null,
                    lastUpdatedLabel = null,
                    activeError = null
                )
            }
            probeConnection(quickTimeout = true, silentError = true)
        }
        restartAutoRefreshLoop()
    }

    fun updateBaseUrlInput(value: String) {
        _uiState.update { it.copy(baseUrlInput = value) }
    }

    fun saveAndTestConnection() {
        val raw = _uiState.value.baseUrlInput
        when (val validation = Esp32UrlValidator.validate(raw)) {
            is UrlValidationResult.Invalid -> {
                _uiState.update { it.copy(activeError = validation.error) }
                postMessage(validation.error.toLocalizedMessage(appContext()))
                return
            }
            is UrlValidationResult.Valid -> {
                val normalized = validation.normalized
                _uiState.update {
                    it.copy(baseUrl = normalized, baseUrlInput = normalized, activeError = null)
                }
                viewModelScope.launch { prefsRepo.saveBaseUrl(normalized) }
                if (_uiState.value.demoMode) {
                    postMessage(appContext().getString(R.string.system_connection_demo_hint))
                } else {
                    probeConnection(quickTimeout = false, silentError = false, showSuccessToast = true)
                }
            }
        }
    }

    fun probeConnection(
        quickTimeout: Boolean = false,
        silentError: Boolean = false,
        showSuccessToast: Boolean = false
    ) {
        if (_uiState.value.demoMode) {
            populateDemoState(jitter = false)
            return
        }
        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    connectionState = ConnectionState.CONNECTING,
                    isTestingConnection = !quickTimeout,
                    activeError = if (silentError) it.activeError else null
                )
            }
            val url = _uiState.value.baseUrl
            when (val res = apiClient.getStatus(url, quickTimeout = quickTimeout)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            connectionState = ConnectionState.CONNECTED,
                            isTestingConnection = false,
                            moduleStatus = res.data,
                            activeError = null
                        )
                    }
                    if (showSuccessToast) {
                        postMessage(appContext().getString(R.string.system_connection_ok))
                    }
                    refreshSystemInfo(silent = true)
                    refreshAliases(silent = true)
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(
                            connectionState = ConnectionState.OFFLINE,
                            isTestingConnection = false,
                            activeError = if (silentError) null else res.error
                        )
                    }
                    if (!silentError) {
                        postMessage(res.error.toLocalizedMessage(appContext()))
                    }
                }
            }
        }
    }

    fun refreshSystemInfo(silent: Boolean = false) {
        viewModelScope.launch {
            if (_uiState.value.demoMode) {
                _uiState.update {
                    it.copy(
                        isLoadingSysInfo = false,
                        systemInfo = DemoDataProvider.sampleSystemInfo(demoUptimeBoost()),
                        connectionState = ConnectionState.DEMO
                    )
                }
                return@launch
            }
            _uiState.update { it.copy(isLoadingSysInfo = true) }
            when (val res = apiClient.getSystemInfo(_uiState.value.baseUrl)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            isLoadingSysInfo = false,
                            systemInfo = res.data,
                            connectionState = ConnectionState.CONNECTED,
                            activeError = null
                        )
                    }
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(
                            isLoadingSysInfo = false,
                            connectionState = ConnectionState.OFFLINE,
                            activeError = if (silent) it.activeError else res.error
                        )
                    }
                }
            }
        }
    }

    fun updateLedPreview(color: RgbColor) {
        _uiState.update { it.copy(ledColor = color.clamped()) }
    }

    fun applyLedColor(color: RgbColor = _uiState.value.ledColor, showToast: Boolean = false) {
        val clamped = color.clamped()
        _uiState.update { it.copy(ledColor = clamped, isSendingLed = true) }
        viewModelScope.launch {
            if (_uiState.value.demoMode) {
                delay(120L)
                _uiState.update { it.copy(isSendingLed = false) }
                if (showToast) postMessage(appContext().getString(R.string.system_led_updated))
                return@launch
            }
            when (val res = apiClient.setLed(_uiState.value.baseUrl, clamped)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            isSendingLed = false,
                            connectionState = ConnectionState.CONNECTED,
                            activeError = null
                        )
                    }
                    if (showToast) postMessage(appContext().getString(R.string.system_led_updated))
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(
                            isSendingLed = false,
                            connectionState = ConnectionState.OFFLINE,
                            activeError = res.error
                        )
                    }
                    postMessage(res.error.toLocalizedMessage(appContext()))
                }
            }
        }
    }

    fun onOtaFileSelected(uri: Uri) {
        viewModelScope.launch {
            val meta = withContext(Dispatchers.IO) {
                var name = "firmware.bin"
                var size = -1L
                try {
                    appContext().contentResolver.query(
                        uri,
                        arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE),
                        null,
                        null,
                        null
                    )?.use { cursor ->
                        if (cursor.moveToFirst()) {
                            val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                            val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                            if (nameIdx >= 0 && !cursor.isNull(nameIdx)) name = cursor.getString(nameIdx)
                            if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) size = cursor.getLong(sizeIdx)
                        }
                    }
                    SelectedOtaFile(uri, name, size)
                } catch (_: SecurityException) {
                    null
                }
            }
            if (meta == null) {
                postMessage(appContext().getString(R.string.error_read_file))
                return@launch
            }
            if (!meta.displayName.lowercase(Locale.US).endsWith(".bin")) {
                postMessage(appContext().getString(R.string.system_ota_invalid_ext))
                return@launch
            }
            if (meta.sizeBytes > MAX_OTA_FILE_BYTES) {
                postMessage(appContext().getString(R.string.system_ota_too_large))
                return@launch
            }
            _uiState.update { it.copy(selectedOtaFile = meta, otaProgress = 0) }
        }
    }

    fun uploadOtaFirmware() {
        val file = _uiState.value.selectedOtaFile ?: return
        if (_uiState.value.isUploadingOta) return
        if (_uiState.value.demoMode) {
            postMessage(appContext().getString(R.string.system_ota_demo_msg))
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isUploadingOta = true, otaProgress = 0, activeError = null) }
            val res = apiClient.uploadOta(
                baseUrl = _uiState.value.baseUrl,
                contentResolver = appContext().contentResolver,
                fileUri = file.uri,
                fileName = file.displayName,
                fileSizeBytes = file.sizeBytes,
                onProgress = { pct ->
                    _uiState.update { it.copy(otaProgress = pct) }
                }
            )
            when (res) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(isUploadingOta = false, otaProgress = 100, selectedOtaFile = null)
                    }
                    postMessage(appContext().getString(R.string.system_ota_success))
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(
                            isUploadingOta = false,
                            connectionState = ConnectionState.OFFLINE,
                            activeError = res.error
                        )
                    }
                    postMessage(res.error.toLocalizedMessage(appContext()))
                }
            }
        }
    }

    fun rebootDevice() {
        if (_uiState.value.isRebooting) return
        viewModelScope.launch {
            _uiState.update { it.copy(isRebooting = true) }
            if (_uiState.value.demoMode) {
                delay(400L)
                _uiState.update { it.copy(isRebooting = false) }
                postMessage(appContext().getString(R.string.system_reboot_sent))
                return@launch
            }
            when (val res = apiClient.reboot(_uiState.value.baseUrl)) {
                is ApiResult.Success -> {
                    _uiState.update {
                        it.copy(
                            isRebooting = false,
                            connectionState = ConnectionState.OFFLINE,
                            activeError = null
                        )
                    }
                    postMessage(appContext().getString(R.string.system_reboot_sent))
                }
                is ApiResult.Failure -> {
                    _uiState.update {
                        it.copy(
                            isRebooting = false,
                            connectionState = ConnectionState.OFFLINE,
                            activeError = res.error
                        )
                    }
                    postMessage(res.error.toLocalizedMessage(appContext()))
                }
            }
        }
    }

    override fun onCleared() {
        super.onCleared()
        apiClient.close()
    }
}

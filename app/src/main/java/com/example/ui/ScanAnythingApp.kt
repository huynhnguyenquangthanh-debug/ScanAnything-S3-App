package com.example.ui

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.data.ScanMode
import com.example.ui.components.AliasDialog
import com.example.ui.components.LiquidGlassBackground
import com.example.ui.components.LiquidGlassBottomBar
import com.example.ui.components.LiquidGlassNavRail
import com.example.ui.screens.LibraryScreen
import com.example.ui.screens.ProtocolsScreen
import com.example.ui.screens.SystemScreen
import com.example.ui.screens.WavesScreen
import com.example.ui.theme.LocalGlassColors
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun ScanAnythingApp(
    viewModel: MainViewModel = viewModel()
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route ?: ROUTE_WAVES
    val snackbarHostState = remember { SnackbarHostState() }
    val lifecycleOwner = LocalLifecycleOwner.current
    val glass = LocalGlassColors.current

    // Pause auto-refresh when backgrounded or leaving the Waves tab
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_START -> viewModel.setAppForeground(true)
                Lifecycle.Event.ON_STOP -> viewModel.setAppForeground(false)
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(currentRoute) {
        viewModel.setWavesVisibility(currentRoute == ROUTE_WAVES)
        when (currentRoute) {
            ROUTE_PROTOCOLS -> viewModel.refreshModules(silent = true)
            ROUTE_LIBRARY -> viewModel.refreshAliases(silent = true)
            ROUTE_SYSTEM -> viewModel.refreshSystemInfo(silent = true)
        }
    }

    LaunchedEffect(Unit) {
        viewModel.snackbarMessages.collect { message ->
            snackbarHostState.currentSnackbarData?.dismiss()
            snackbarHostState.showSnackbar(message)
        }
    }

    val csvLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("text/csv")
    ) { uri ->
        if (uri != null) viewModel.exportCsvToUri(uri)
    }

    val otaLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) viewModel.onOtaFileSelected(uri)
    }

    fun navigateToTab(route: String) {
        if (route == currentRoute) return
        navController.navigate(route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    state.aliasDialog?.let { dialogState ->
        AliasDialog(
            state = dialogState,
            onDismiss = viewModel::dismissAliasDialog,
            onConfirm = viewModel::saveAlias
        )
    }

    val hasRogueAlert = remember(state.wifiNetworks) { state.rogueAlerts.isNotEmpty() }
    val navBarBottom = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()

    LiquidGlassBackground {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val useNavRail = maxWidth >= 840.dp
            val contentBottomPadding = if (useNavRail) navBarBottom else navBarBottom + 92.dp

            Row(modifier = Modifier.fillMaxSize()) {
                if (useNavRail) {
                    LiquidGlassNavRail(
                        currentRoute = currentRoute,
                        hasRogueAlert = hasRogueAlert,
                        isDemoMode = state.demoMode,
                        onSelectRoute = ::navigateToTab
                    )
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight(),
                    contentAlignment = Alignment.TopCenter
                ) {
                    NavHost(
                        navController = navController,
                        startDestination = ROUTE_WAVES,
                        enterTransition = { fadeIn(tween(180)) },
                        exitTransition = { fadeOut(tween(140)) },
                        modifier = Modifier
                            .widthIn(max = 760.dp)
                            .fillMaxSize()
                    ) {
                        composable(ROUTE_WAVES) {
                            WavesScreen(
                                state = state,
                                bottomInsetPadding = contentBottomPadding,
                                onScanWifi = { viewModel.startScan(ScanMode.WIFI) },
                                onScanBle = { viewModel.startScan(ScanMode.BLE) },
                                onToggleAutoRefresh = viewModel::setAutoRefreshEnabled,
                                onSelectInterval = viewModel::setAutoRefreshInterval,
                                onSearchChange = viewModel::updateSearchQuery,
                                onSelectFilter = viewModel::selectQuickFilter,
                                onToggleChannel = viewModel::toggleChannelFilter,
                                onResetFilters = viewModel::resetWaveFilters,
                                onSaveAliasClick = viewModel::openEditAliasDialog,
                                onExportCsv = {
                                    val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
                                    val prefix = if (state.scanMode == ScanMode.WIFI) "wifi" else "ble"
                                    csvLauncher.launch("scananything_${prefix}_$stamp.csv")
                                },
                                onEnableDemoMode = { viewModel.setDemoMode(true) },
                                onRetryConnect = { viewModel.probeConnection(quickTimeout = false, silentError = false) },
                                onOpenSystemTab = { navigateToTab(ROUTE_SYSTEM) },
                                onDismissError = viewModel::dismissError
                            )
                        }
                        composable(ROUTE_PROTOCOLS) {
                            ProtocolsScreen(
                                state = state,
                                bottomInsetPadding = contentBottomPadding,
                                onRefreshModules = { viewModel.refreshModules(silent = false) },
                                onOpenSystemTab = { navigateToTab(ROUTE_SYSTEM) },
                                onDismissError = viewModel::dismissError
                            )
                        }
                        composable(ROUTE_LIBRARY) {
                            LibraryScreen(
                                state = state,
                                bottomInsetPadding = contentBottomPadding,
                                onSearchChange = viewModel::updateLibrarySearch,
                                onRefresh = { viewModel.refreshAliases(silent = false) },
                                onAddClick = viewModel::openAddAliasDialog,
                                onEditClick = { viewModel.openEditAliasDialog(it.mac, it.name) },
                                onDeleteConfirm = { viewModel.deleteAlias(it.mac) },
                                onOpenSystemTab = { navigateToTab(ROUTE_SYSTEM) },
                                onDismissError = viewModel::dismissError
                            )
                        }
                        composable(ROUTE_SYSTEM) {
                            SystemScreen(
                                state = state,
                                bottomInsetPadding = contentBottomPadding,
                                onToggleDemoMode = viewModel::setDemoMode,
                                onBaseUrlInputChange = viewModel::updateBaseUrlInput,
                                onSaveAndTestConnection = viewModel::saveAndTestConnection,
                                onRefreshSysInfo = { viewModel.refreshSystemInfo(silent = false) },
                                onLedPreviewChange = viewModel::updateLedPreview,
                                onApplyLed = viewModel::applyLedColor,
                                onPickOtaFile = { otaLauncher.launch(arrayOf("application/octet-stream", "*/*")) },
                                onUploadOta = viewModel::uploadOtaFirmware,
                                onRebootConfirm = viewModel::rebootDevice,
                                onDismissError = viewModel::dismissError
                            )
                        }
                    }

                    // Floating Liquid Glass Snackbar above the dock
                    SnackbarHost(
                        hostState = snackbarHostState,
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .widthIn(max = 520.dp)
                            .fillMaxWidth()
                            .navigationBarsPadding()
                            .padding(
                                start = 20.dp,
                                end = 20.dp,
                                bottom = if (useNavRail) 20.dp else 94.dp
                            )
                    ) { data ->
                        val shape = RoundedCornerShape(18.dp)
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(shape)
                                .background(
                                    Brush.verticalGradient(
                                        colors = listOf(glass.glassDialogFillTop, glass.glassDialogFillBottom)
                                    )
                                )
                                .border(1.dp, glass.skyAccent.copy(alpha = 0.5f), shape)
                                .padding(horizontal = 16.dp, vertical = 13.dp)
                        ) {
                            Text(
                                text = data.visuals.message,
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color.White
                            )
                        }
                    }
                }
            }

            if (!useNavRail) {
                LiquidGlassBottomBar(
                    currentRoute = currentRoute,
                    hasRogueAlert = hasRogueAlert,
                    isDemoMode = state.demoMode,
                    onSelectRoute = ::navigateToTab,
                    modifier = Modifier.align(Alignment.BottomCenter)
                )
            }
        }
    }
}

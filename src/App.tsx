import { useCallback, useState } from 'react';
import { AliasDialog } from './components/AliasDialog';
import { LiquidGlassBottomBar, LiquidGlassNavRail } from './components/LiquidGlassComponents';
import { AppRoute, ScanMode, type ModuleKey } from './data/models';
import { LibraryScreen } from './screens/LibraryScreen';
import { ProtocolsScreen } from './screens/ProtocolsScreen';
import { SystemScreen } from './screens/SystemScreen';
import { WavesScreen } from './screens/WavesScreen';
import { useScanAnythingStore } from './state/useScanAnythingStore';

export function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(AppRoute.WAVES);
  const [pendingModuleKey, setPendingModuleKey] = useState<ModuleKey | null>(null);
  const {
    state,
    snackbar,
    rogueAlerts,
    channelCounts,
    channelRecommendation,
    filteredDevices,
    ssidGroups,
    filteredAliases,
    hasActiveWaveFilters,
    activeNewCount,
    activeVanishedCount,
    actions,
  } = useScanAnythingStore(currentRoute);

  const navigateToTab = useCallback((route: AppRoute) => {
    setCurrentRoute((prev) => {
      if (prev === route) return prev;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return route;
    });
  }, []);

  const openModuleWorkbench = useCallback(
    (key: ModuleKey) => {
      setPendingModuleKey(key);
      navigateToTab(AppRoute.PROTOCOLS);
    },
    [navigateToTab]
  );

  const consumePendingModule = useCallback(() => {
    setPendingModuleKey(null);
  }, []);

  const hasRogueAlert = rogueAlerts.length > 0;

  return (
    <div className="flipper-grid-bg relative min-h-screen w-full text-ink-primary">
      {state.aliasDialog && (
        <AliasDialog
          state={state.aliasDialog}
          onDismiss={actions.dismissAliasDialog}
          onConfirm={(mac, name) => void actions.saveAlias(mac, name)}
        />
      )}

      <div className="flex min-h-screen w-full">
        <LiquidGlassNavRail
          currentRoute={currentRoute}
          hasRogueAlert={hasRogueAlert}
          isDemoMode={state.demoMode}
          onSelectRoute={navigateToTab}
        />

        <main className="relative flex min-w-0 flex-1 justify-center px-4 pb-[112px] min-[840px]:pb-8">
          <div className="w-full max-w-[760px] pt-1">
            {currentRoute === AppRoute.WAVES && (
              <WavesScreen
                state={state}
                filteredDevices={filteredDevices}
                ssidGroups={ssidGroups}
                rogueAlerts={rogueAlerts}
                channelCounts={channelCounts}
                channelRecommendation={channelRecommendation}
                hasActiveFilters={hasActiveWaveFilters}
                activeNewCount={activeNewCount}
                activeVanishedCount={activeVanishedCount}
                onScanWifi={() => void actions.startScan(ScanMode.WIFI)}
                onScanBle={() => void actions.startScan(ScanMode.BLE)}
                onToggleAutoRefresh={actions.setAutoRefreshEnabled}
                onSelectInterval={actions.setAutoRefreshInterval}
                onSearchChange={actions.updateSearchQuery}
                onSelectFilter={actions.selectQuickFilter}
                onSelectSort={actions.setSortOption}
                onToggleGroupBySsid={actions.setGroupBySsid}
                onToggleChannel={actions.toggleChannelFilter}
                onResetFilters={actions.resetWaveFilters}
                onOpenTracker={actions.openTracker}
                onCloseTracker={actions.closeTracker}
                onSaveAliasClick={actions.openEditAliasDialog}
                onToggleWatchlist={actions.toggleWatchlistMac}
                onDismissWatchlistEvents={actions.dismissWatchlistEvents}
                onSaveSnapshot={actions.saveScanSnapshot}
                onCopyScanSummary={() => void actions.copyScanSummary()}
                onExportCsv={actions.exportCsv}
                onExportGpx={actions.exportCurrentGpx}
                onNotify={actions.notify}
                onEnableDemoMode={() => actions.setDemoMode(true)}
                onRetryConnect={() =>
                  void actions.probeConnection({ quickTimeout: false, silentError: false })
                }
                onOpenSystemTab={() => navigateToTab(AppRoute.SYSTEM)}
                onOpenModule={openModuleWorkbench}
                onDismissError={actions.dismissError}
              />
            )}

            {currentRoute === AppRoute.PROTOCOLS && (
              <ProtocolsScreen
                state={state}
                pendingModuleKey={pendingModuleKey}
                onConsumePendingModule={consumePendingModule}
                onRefreshModules={() => void actions.refreshModules(false)}
                onToggleModuleHidden={actions.toggleModuleHidden}
                onResetHiddenModules={actions.resetHiddenModules}
                onSetShowPinouts={actions.setShowPinouts}
                onRefreshSensors={() => void actions.refreshSensors(false)}
                onExportGpx={actions.exportCurrentGpx}
                onScanI2c={() => void actions.runI2cScan()}
                onScanNrf24={() => void actions.runNrf24Scan()}
                onResetNrfMaxHold={actions.resetNrfMaxHold}
                onScanSubGhz={(band) => void actions.runSubGhzScan(band)}
                onResetSubGhzMaxHold={actions.resetSubGhzMaxHold}
                onPingLora={(freq) => void actions.runLoraPing(freq)}
                onScanTag={(proto) => void actions.runTagScan(proto)}
                onSaveTag={actions.saveTagRecord}
                onSendIr={(record) => void actions.sendIrTag(record)}
                onRefreshBusLogs={(bus) => void actions.refreshBusLogs(bus)}
                onClearBusLogs={actions.clearBusLogs}
                onTestBuzzer={(freq, ms) => void actions.testBuzzer(freq, ms)}
                onNotify={actions.notify}
                onOpenSystemTab={() => navigateToTab(AppRoute.SYSTEM)}
                onDismissError={actions.dismissError}
              />
            )}

            {currentRoute === AppRoute.LIBRARY && (
              <LibraryScreen
                state={state}
                filteredAliases={filteredAliases}
                onSearchChange={actions.updateLibrarySearch}
                onRefresh={() => void actions.refreshAliases(false)}
                onAddClick={actions.openAddAliasDialog}
                onEditClick={(alias) => actions.openEditAliasDialog(alias.mac, alias.name)}
                onDeleteConfirm={(alias) => void actions.deleteAlias(alias.mac)}
                onExportAliasesJson={actions.exportAliasesJson}
                onImportAliasesJson={(file) => void actions.importAliasesJson(file)}
                onUpdateTag={actions.updateTagRecord}
                onDuplicateTag={actions.duplicateTagRecord}
                onExportTagsJson={actions.exportTagsJson}
                onImportTagsJson={(file) => void actions.importTagsJson(file)}
                onSendIrTag={(record) => void actions.sendIrTag(record)}
                onDeleteTag={actions.deleteTagRecord}
                onDeleteSession={actions.deleteScanSnapshot}
                onExportSessionCsv={actions.exportSessionCsv}
                onExportSessionGpx={actions.exportSessionGpx}
                onNotify={actions.notify}
                onOpenProtocolsTab={() => navigateToTab(AppRoute.PROTOCOLS)}
                onOpenSystemTab={() => navigateToTab(AppRoute.SYSTEM)}
                onDismissError={actions.dismissError}
              />
            )}

            {currentRoute === AppRoute.SYSTEM && (
              <SystemScreen
                state={state}
                onToggleDemoMode={actions.setDemoMode}
                onBaseUrlInputChange={actions.updateBaseUrlInput}
                onSaveAndTestConnection={actions.saveAndTestConnection}
                onSelectBoardProfile={actions.selectBoardProfile}
                onAddBoardProfile={actions.addBoardProfile}
                onDeleteBoardProfile={actions.deleteBoardProfile}
                onRefreshSysInfo={() => void actions.refreshSystemInfo(false)}
                onRefreshSensors={() => void actions.refreshSensors(false)}
                onLedPreviewChange={actions.updateLedPreview}
                onApplyLed={(color, showToast) => void actions.applyLedColor(color, showToast)}
                onToggleAutoLinkRogueLed={actions.setAutoLinkRogueLed}
                onOtaFileSelected={actions.onOtaFileSelected}
                onUploadOta={() => void actions.uploadOtaFirmware()}
                onRebootConfirm={() => void actions.rebootDevice()}
                onDismissError={actions.dismissError}
              />
            )}
          </div>
        </main>
      </div>

      {snackbar && (
        <div
          key={snackbar.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-[94px] z-40 flex justify-center px-5 min-[840px]:bottom-5 min-[840px]:left-[104px]"
        >
          <button
            type="button"
            onClick={actions.dismissSnackbar}
            className="pointer-events-auto w-full max-w-[520px] rounded-[18px] border border-[#FF8200]/50 bg-gradient-to-b from-glass-dialog-top to-glass-dialog-bottom px-4 py-[13px] text-left font-sans text-[13.5px] leading-[19px] text-white shadow-xl shadow-black/60"
          >
            {snackbar.text}
          </button>
        </div>
      )}

      <LiquidGlassBottomBar
        currentRoute={currentRoute}
        hasRogueAlert={hasRogueAlert}
        isDemoMode={state.demoMode}
        onSelectRoute={navigateToTab}
      />
    </div>
  );
}

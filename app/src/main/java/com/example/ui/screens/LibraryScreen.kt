package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.R
import com.example.data.DeviceAlias
import com.example.data.VendorLookup
import com.example.ui.MainUiState
import com.example.ui.components.LiquidGlassActionButton
import com.example.ui.components.LiquidGlassCard
import com.example.ui.components.LiquidGlassErrorBanner
import com.example.ui.components.LiquidGlassTextField
import com.example.ui.components.LiquidGlassTopHeader
import com.example.ui.theme.LocalGlassColors
import com.example.ui.theme.MonoFontFamily

@Composable
fun LibraryScreen(
    state: MainUiState,
    bottomInsetPadding: Dp,
    onSearchChange: (String) -> Unit,
    onRefresh: () -> Unit,
    onAddClick: () -> Unit,
    onEditClick: (DeviceAlias) -> Unit,
    onDeleteConfirm: (DeviceAlias) -> Unit,
    onOpenSystemTab: () -> Unit,
    onDismissError: () -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val aliases = remember(state.aliases, state.librarySearchQuery) { state.filteredAliases }
    var pendingDelete by remember { mutableStateOf<DeviceAlias?>(null) }

    pendingDelete?.let { target ->
        ConfirmDeleteAliasDialog(
            alias = target,
            onDismiss = { pendingDelete = null },
            onConfirm = {
                pendingDelete = null
                onDeleteConfirm(target)
            }
        )
    }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            start = 16.dp,
            end = 16.dp,
            bottom = bottomInsetPadding + 20.dp
        ),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item(key = "header") {
            LiquidGlassTopHeader(
                title = stringResource(R.string.library_title),
                subtitle = stringResource(R.string.library_subtitle),
                connectionState = state.connectionState,
                onStatusClick = onOpenSystemTab
            )
        }

        item(key = "error_banner") {
            LiquidGlassErrorBanner(error = state.activeError, onDismiss = onDismissError)
        }

        // Actions row
        item(key = "actions") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                LiquidGlassActionButton(
                    text = stringResource(R.string.library_add),
                    onClick = onAddClick,
                    icon = Icons.Rounded.Add,
                    filled = true,
                    accentStart = glass.cyanAccent,
                    accentEnd = glass.cobaltAccent,
                    modifier = Modifier
                        .weight(1f)
                        .testTag("library_add_button")
                )
                LiquidGlassActionButton(
                    text = stringResource(R.string.library_refresh),
                    onClick = onRefresh,
                    icon = Icons.Outlined.Refresh,
                    isLoading = state.isLoadingAliases,
                    filled = false,
                    accentStart = glass.violetAccent,
                    modifier = Modifier.testTag("library_refresh_button")
                )
            }
        }

        // Search
        item(key = "search") {
            LiquidGlassTextField(
                value = state.librarySearchQuery,
                onValueChange = onSearchChange,
                placeholder = stringResource(R.string.library_search_placeholder),
                leadingIcon = Icons.Outlined.Search,
                onClear = { onSearchChange("") },
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("library_search_input")
            )
        }

        item(key = "count") {
            Text(
                text = stringResource(R.string.library_count, aliases.size),
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 2.dp)
            )
        }

        if (aliases.isEmpty()) {
            item(key = "empty") {
                LiquidGlassCard(
                    modifier = Modifier.fillMaxWidth(),
                    contentPadding = PaddingValues(26.dp)
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Box(
                            modifier = Modifier
                                .size(54.dp)
                                .clip(RoundedCornerShape(18.dp))
                                .background(glass.skyAccent.copy(alpha = 0.14f))
                                .border(1.dp, glass.skyAccent.copy(alpha = 0.35f), RoundedCornerShape(18.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Bookmark,
                                contentDescription = null,
                                tint = glass.skyAccent,
                                modifier = Modifier.size(26.dp)
                            )
                        }
                        Spacer(Modifier.height(12.dp))
                        Text(
                            text = stringResource(R.string.library_empty_title),
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = stringResource(R.string.library_empty_body),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        } else {
            items(aliases, key = { it.mac }) { alias ->
                AliasItemCard(
                    alias = alias,
                    onEdit = { onEditClick(alias) },
                    onDelete = { pendingDelete = alias }
                )
            }
        }
    }
}

@Composable
private fun AliasItemCard(
    alias: DeviceAlias,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    val glass = LocalGlassColors.current
    val vendor = remember(alias.mac) { VendorLookup.resolveVendor(alias.mac) }
    LiquidGlassCard(
        cornerRadius = 14.dp,
        contentPadding = PaddingValues(start = 14.dp, top = 12.dp, bottom = 12.dp, end = 6.dp),
        subtle = true,
        accentBorder = glass.skyAccent.copy(alpha = 0.45f),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(42.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(
                        Brush.linearGradient(
                            colors = listOf(
                                glass.skyAccent.copy(alpha = 0.25f),
                                glass.violetAccent.copy(alpha = 0.18f)
                            )
                        )
                    )
                    .border(1.dp, glass.skyAccent.copy(alpha = 0.4f), RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.Bookmark,
                    contentDescription = null,
                    tint = glass.skyAccent,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = alias.name,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = if (vendor.isNotBlank()) "${alias.mac} • $vendor" else alias.mac,
                    style = MaterialTheme.typography.bodySmall.copy(fontFamily = MonoFontFamily),
                    color = glass.textMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            IconButton(onClick = onEdit) {
                Icon(
                    imageVector = Icons.Outlined.Edit,
                    contentDescription = stringResource(R.string.cd_edit_alias, alias.name),
                    tint = glass.skyAccent,
                    modifier = Modifier.size(20.dp)
                )
            }
            IconButton(onClick = onDelete) {
                Icon(
                    imageVector = Icons.Outlined.DeleteOutline,
                    contentDescription = stringResource(R.string.cd_delete_alias, alias.name),
                    tint = glass.roseAccent,
                    modifier = Modifier.size(20.dp)
                )
            }
        }
    }
}

@Composable
private fun ConfirmDeleteAliasDialog(
    alias: DeviceAlias,
    onDismiss: () -> Unit,
    onConfirm: () -> Unit
) {
    val glass = LocalGlassColors.current
    Dialog(onDismissRequest = onDismiss) {
        val shape = RoundedCornerShape(26.dp)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(shape)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(glass.glassDialogFillTop, glass.glassDialogFillBottom)
                    )
                )
                .border(1.dp, glass.glassAlertBorderTop, shape)
                .padding(22.dp)
        ) {
            Text(
                text = stringResource(R.string.library_delete_title),
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(Modifier.height(8.dp))
            Text(
                text = stringResource(R.string.library_delete_body, alias.name, alias.mac),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(20.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                LiquidGlassActionButton(
                    text = stringResource(R.string.action_cancel),
                    onClick = onDismiss,
                    filled = false,
                    accentStart = glass.textMuted,
                    modifier = Modifier.weight(1f)
                )
                LiquidGlassActionButton(
                    text = stringResource(R.string.library_delete_confirm),
                    onClick = onConfirm,
                    filled = true,
                    accentStart = glass.roseAccent,
                    accentEnd = MaterialTheme.colorScheme.errorContainer,
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}

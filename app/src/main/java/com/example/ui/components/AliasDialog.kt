package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Label
import androidx.compose.material.icons.outlined.Router
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.R
import com.example.data.Esp32UrlValidator
import com.example.ui.AliasDialogState
import com.example.ui.theme.LocalGlassColors
import com.example.ui.theme.MonoFontFamily

@Composable
fun AliasDialog(
    state: AliasDialogState,
    onDismiss: () -> Unit,
    onConfirm: (mac: String, name: String) -> Unit
) {
    val glass = LocalGlassColors.current
    var mac by remember(state.initialMac) { mutableStateOf(state.initialMac) }
    var name by remember(state.initialName) { mutableStateOf(state.initialName) }
    var showErrors by remember { mutableStateOf(false) }

    val macValid = Esp32UrlValidator.isValidMac(mac)
    val nameValid = Esp32UrlValidator.isValidAliasName(name)

    fun attemptSave() {
        showErrors = true
        if (macValid && nameValid) {
            onConfirm(mac, name)
        }
    }

    Dialog(onDismissRequest = { if (!state.isSaving) onDismiss() }) {
        val shape = RoundedCornerShape(28.dp)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(shape)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(glass.glassDialogFillTop, glass.glassDialogFillBottom)
                    )
                )
                .border(
                    width = 1.dp,
                    brush = Brush.linearGradient(
                        colors = listOf(glass.glassBorderTop, glass.glassBorderMid, glass.glassBorderBottom)
                    ),
                    shape = shape
                )
                .padding(22.dp)
        ) {
            Text(
                text = stringResource(
                    if (state.isMacEditable) R.string.alias_dialog_add_title else R.string.alias_dialog_edit_title
                ),
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onSurface
            )

            Spacer(Modifier.height(16.dp))

            Text(
                text = stringResource(R.string.alias_mac_label),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(6.dp))
            LiquidGlassTextField(
                value = mac,
                onValueChange = { mac = it.uppercase().take(17) },
                placeholder = stringResource(R.string.alias_mac_placeholder),
                leadingIcon = Icons.Outlined.Router,
                enabled = state.isMacEditable && !state.isSaving,
                isError = showErrors && !macValid,
                textStyle = MaterialTheme.typography.bodyMedium.copy(fontFamily = MonoFontFamily),
                keyboardOptions = KeyboardOptions(
                    capitalization = KeyboardCapitalization.Characters,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("alias_mac_input")
            )
            if (showErrors && !macValid) {
                Spacer(Modifier.height(4.dp))
                Text(
                    text = stringResource(R.string.alias_mac_error),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error
                )
            }

            Spacer(Modifier.height(14.dp))

            Text(
                text = stringResource(R.string.alias_name_label),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(6.dp))
            LiquidGlassTextField(
                value = name,
                onValueChange = { if (it.length <= 48) name = it },
                placeholder = stringResource(R.string.alias_name_placeholder),
                leadingIcon = Icons.Outlined.Label,
                enabled = !state.isSaving,
                isError = showErrors && !nameValid,
                keyboardOptions = KeyboardOptions(
                    capitalization = KeyboardCapitalization.Sentences,
                    imeAction = ImeAction.Done
                ),
                keyboardActions = KeyboardActions(onDone = { attemptSave() }),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("alias_name_input")
            )
            if (showErrors && !nameValid) {
                Spacer(Modifier.height(4.dp))
                Text(
                    text = stringResource(R.string.alias_name_error),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error
                )
            }

            Spacer(Modifier.height(22.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                LiquidGlassActionButton(
                    text = stringResource(R.string.action_cancel),
                    onClick = onDismiss,
                    enabled = !state.isSaving,
                    filled = false,
                    accentStart = glass.textMuted,
                    modifier = Modifier.weight(1f).testTag("alias_cancel_button")
                )
                Spacer(Modifier.width(10.dp))
                LiquidGlassActionButton(
                    text = stringResource(R.string.action_save),
                    onClick = { attemptSave() },
                    isLoading = state.isSaving,
                    filled = true,
                    accentStart = glass.cyanAccent,
                    accentEnd = glass.cobaltAccent,
                    modifier = Modifier.weight(1f).testTag("alias_save_button")
                )
            }
        }
    }
}

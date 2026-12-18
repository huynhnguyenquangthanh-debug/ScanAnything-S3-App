package com.example.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.gestures.detectTapGestures
import com.example.R
import com.example.ui.theme.LocalGlassColors
import com.example.ui.theme.MonoFontFamily

@Composable
fun ChannelAnalyzerChart(
    channelCounts: IntArray,
    selectedChannel: Int?,
    onToggleChannel: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val maxCount = (channelCounts.maxOrNull() ?: 0).coerceAtLeast(1)
    val totalCount = channelCounts.sum()
    val peakIndex = if (totalCount > 0) channelCounts.indices.maxByOrNull { channelCounts[it] } ?: -1 else -1
    val chartCd = stringResource(R.string.cd_channel_chart)

    val animatedFractions = List(13) { idx ->
        val target = if (totalCount == 0) 0f else channelCounts[idx].toFloat() / maxCount.toFloat()
        val animated by animateFloatAsState(
            targetValue = target,
            animationSpec = tween(durationMillis = 360, easing = FastOutSlowInEasing),
            label = "ch_bar_$idx"
        )
        animated
    }

    LiquidGlassCard(
        modifier = modifier
            .fillMaxWidth()
            .testTag("channel_analyzer_card"),
        contentPadding = PaddingValues(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                Icon(
                    imageVector = Icons.Rounded.BarChart,
                    contentDescription = null,
                    tint = glass.skyAccent,
                    modifier = Modifier.size(19.dp)
                )
                Spacer(Modifier.width(8.dp))
                Text(
                    text = stringResource(R.string.waves_channel_title),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }
            if (selectedChannel != null) {
                Text(
                    text = stringResource(R.string.waves_channel_reset),
                    style = MaterialTheme.typography.labelMedium,
                    color = glass.skyAccent,
                    modifier = Modifier
                        .minimumInteractiveComponentSize()
                        .clickable(
                            interactionSource = remember { MutableInteractionSource() },
                            indication = null,
                            onClick = { onToggleChannel(selectedChannel) }
                        )
                        .padding(vertical = 4.dp, horizontal = 4.dp)
                )
            }
        }

        Spacer(Modifier.height(4.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            val subtitleText = when {
                selectedChannel != null -> stringResource(R.string.waves_channel_selected, selectedChannel)
                peakIndex >= 0 -> stringResource(
                    R.string.waves_channel_busiest,
                    peakIndex + 1,
                    channelCounts[peakIndex]
                )
                else -> stringResource(R.string.waves_channel_clear)
            }
            Text(
                text = subtitleText,
                style = MaterialTheme.typography.bodySmall,
                color = if (selectedChannel != null) glass.skyAccent else MaterialTheme.colorScheme.onSurfaceVariant
            )
            if (totalCount > 0 && selectedChannel == null) {
                Text(
                    text = stringResource(R.string.waves_channel_tap_hint),
                    style = MaterialTheme.typography.labelSmall,
                    color = glass.textMuted
                )
            }
        }

        Spacer(Modifier.height(14.dp))

        // Value labels above bars
        Row(modifier = Modifier.fillMaxWidth()) {
            for (i in 0 until 13) {
                val count = channelCounts[i]
                val isSelected = selectedChannel == i + 1
                Text(
                    text = if (count > 0) count.toString() else "",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontFamily = MonoFontFamily,
                        fontSize = 10.sp
                    ),
                    color = when {
                        isSelected -> glass.skyAccent
                        i == peakIndex -> glass.violetAccent
                        else -> MaterialTheme.colorScheme.onSurfaceVariant
                    },
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        Spacer(Modifier.height(4.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(104.dp)
                .semantics { contentDescription = chartCd }
                .pointerInput(Unit) {
                    detectTapGestures { offset ->
                        if (size.width > 0) {
                            val col = ((offset.x / size.width) * 13f).toInt().coerceIn(0, 12)
                            onToggleChannel(col + 1)
                        }
                    }
                }
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                val dashEffect = PathEffect.dashPathEffect(floatArrayOf(6f, 6f), 0f)
                for (lineIdx in 0..3) {
                    val y = size.height * (lineIdx / 3f)
                    drawLine(
                        color = glass.chartGrid,
                        start = Offset(0f, y),
                        end = Offset(size.width, y),
                        strokeWidth = 1.dp.toPx(),
                        pathEffect = if (lineIdx == 3) null else dashEffect
                    )
                }

                val slotWidth = size.width / 13f
                val barWidth = (slotWidth * 0.56f).coerceIn(6.dp.toPx(), 18.dp.toPx())
                val corner = CornerRadius(barWidth / 2f, barWidth / 2f)

                for (i in 0 until 13) {
                    val left = i * slotWidth + (slotWidth - barWidth) / 2f
                    val count = channelCounts[i]
                    val fraction = animatedFractions[i]
                    val isSelected = selectedChannel == i + 1
                    val isDimmed = selectedChannel != null && !isSelected

                    // Subtle base track slot
                    drawRoundRect(
                        color = glass.chartBarEmpty,
                        topLeft = Offset(left, 6.dp.toPx()),
                        size = Size(barWidth, size.height - 6.dp.toPx()),
                        cornerRadius = corner
                    )

                    if (count > 0 && fraction > 0.01f) {
                        val barHeight = (fraction * (size.height - 10.dp.toPx())).coerceAtLeast(8.dp.toPx())
                        val top = size.height - barHeight
                        val alpha = if (isDimmed) 0.28f else 1f
                        val isOverlappingStandard = (i + 1) in setOf(1, 6, 11)
                        val barBrush = when {
                            isSelected -> Brush.verticalGradient(
                                listOf(Color.White, glass.skyAccent, glass.cobaltAccent)
                            )
                            i == peakIndex -> Brush.verticalGradient(
                                listOf(glass.roseAccent.copy(alpha = alpha), glass.violetAccent.copy(alpha = alpha))
                            )
                            isOverlappingStandard -> Brush.verticalGradient(
                                listOf(glass.cyanAccent.copy(alpha = alpha), glass.cobaltAccent.copy(alpha = 0.78f * alpha))
                            )
                            else -> Brush.verticalGradient(
                                listOf(glass.violetAccent.copy(alpha = alpha), glass.indigoAccent.copy(alpha = 0.72f * alpha))
                            )
                        }
                        drawRoundRect(
                            brush = barBrush,
                            topLeft = Offset(left, top),
                            size = Size(barWidth, barHeight),
                            cornerRadius = corner
                        )
                    }
                }
            }
        }

        Spacer(Modifier.height(6.dp))

        // Channel numbers 1..13
        Row(modifier = Modifier.fillMaxWidth()) {
            for (ch in 1..13) {
                val isSelected = selectedChannel == ch
                val isPrimaryCh = ch in setOf(1, 6, 11)
                Text(
                    text = ch.toString(),
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontFamily = MonoFontFamily,
                        fontSize = 10.5.sp
                    ),
                    fontWeight = if (isSelected || isPrimaryCh) FontWeight.Bold else FontWeight.Normal,
                    color = when {
                        isSelected -> glass.skyAccent
                        isPrimaryCh -> MaterialTheme.colorScheme.onSurface
                        else -> glass.textMuted
                    },
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}

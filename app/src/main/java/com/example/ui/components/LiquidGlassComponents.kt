package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BookmarkBorder
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Radar
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.Memory
import androidx.compose.material.icons.rounded.Radar
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.AppError
import com.example.data.ConnectionState
import com.example.ui.ROUTE_LIBRARY
import com.example.ui.ROUTE_PROTOCOLS
import com.example.ui.ROUTE_SYSTEM
import com.example.ui.ROUTE_WAVES
import com.example.ui.theme.LocalGlassColors
import com.example.ui.toLocalizedMessage
import kotlin.math.min

@Composable
fun LiquidGlassBackground(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit
) {
    val glass = LocalGlassColors.current
    val transition = rememberInfiniteTransition(label = "liquid_ambient")
    val drift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 12000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "orb_drift"
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(glass.bgTop, glass.bgMid, glass.bgBottom)
                )
            )
    ) {
        Image(
            painter = painterResource(id = R.drawable.img_liquid_backdrop_1797488512985),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            alpha = 0.62f,
            modifier = Modifier.fillMaxSize()
        )
        Canvas(modifier = Modifier.fillMaxSize()) {
            val radiusBase = min(size.width, size.height)
            val cyanCenter = Offset(
                x = size.width * (0.14f + 0.08f * drift),
                y = size.height * (0.12f + 0.05f * (1f - drift))
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(glass.orbCyan, Color.Transparent),
                    center = cyanCenter,
                    radius = radiusBase * 0.65f
                ),
                radius = radiusBase * 0.65f,
                center = cyanCenter
            )
            val violetCenter = Offset(
                x = size.width * (0.88f - 0.07f * drift),
                y = size.height * (0.28f + 0.08f * drift)
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(glass.orbViolet, Color.Transparent),
                    center = violetCenter,
                    radius = radiusBase * 0.72f
                ),
                radius = radiusBase * 0.72f,
                center = violetCenter
            )
            val cobaltCenter = Offset(
                x = size.width * (0.30f + 0.12f * (1f - drift)),
                y = size.height * 0.88f
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(glass.orbCobalt, Color.Transparent),
                    center = cobaltCenter,
                    radius = radiusBase * 0.68f
                ),
                radius = radiusBase * 0.68f,
                center = cobaltCenter
            )
        }
        content()
    }
}

@Composable
fun LiquidGlassCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 24.dp,
    contentPadding: PaddingValues = PaddingValues(16.dp),
    subtle: Boolean = false,
    accentBorder: Color? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val glass = LocalGlassColors.current
    val shape = RoundedCornerShape(cornerRadius)
    val fillBrush = if (subtle) {
        Brush.verticalGradient(
            colors = listOf(glass.glassSubtleFillTop, glass.glassSubtleFillBottom)
        )
    } else {
        Brush.linearGradient(
            colors = listOf(glass.glassFillTop, glass.glassFillMid, glass.glassFillBottom)
        )
    }
    val borderBrush = Brush.linearGradient(
        colors = listOf(
            accentBorder?.copy(alpha = 0.62f) ?: glass.glassBorderTop,
            accentBorder?.copy(alpha = 0.28f) ?: glass.glassBorderMid,
            glass.glassBorderBottom
        )
    )

    Column(
        modifier = modifier
            .clip(shape)
            .background(fillBrush)
            .drawBehind {
                drawLine(
                    brush = Brush.horizontalGradient(
                        colors = listOf(
                            Color.Transparent,
                            glass.glassSpecular,
                            Color.Transparent
                        )
                    ),
                    start = Offset(cornerRadius.toPx() * 0.7f, 1.dp.toPx()),
                    end = Offset(size.width - cornerRadius.toPx() * 0.7f, 1.dp.toPx()),
                    strokeWidth = 1.dp.toPx()
                )
            }
            .border(width = 1.dp, brush = borderBrush, shape = shape)
            .padding(contentPadding),
        content = content
    )
}

@Composable
fun LiquidGlassAlertCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 22.dp,
    contentPadding: PaddingValues = PaddingValues(16.dp),
    content: @Composable ColumnScope.() -> Unit
) {
    val glass = LocalGlassColors.current
    val shape = RoundedCornerShape(cornerRadius)
    Column(
        modifier = modifier
            .clip(shape)
            .background(
                Brush.linearGradient(
                    colors = listOf(glass.glassAlertFillTop, glass.glassAlertFillBottom)
                )
            )
            .border(
                width = 1.dp,
                brush = Brush.linearGradient(
                    colors = listOf(glass.glassAlertBorderTop, glass.glassAlertBorderBottom)
                ),
                shape = shape
            )
            .padding(contentPadding),
        content = content
    )
}

@Composable
fun LiquidGlassActionButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    isLoading: Boolean = false,
    enabled: Boolean = true,
    accentStart: Color = LocalGlassColors.current.cyanAccent,
    accentEnd: Color = LocalGlassColors.current.cobaltAccent,
    filled: Boolean = true,
    contentColor: Color = MaterialTheme.colorScheme.onSurface
) {
    val glass = LocalGlassColors.current
    val shape = RoundedCornerShape(18.dp)
    val alpha by animateFloatAsState(if (enabled) 1f else 0.48f, label = "btn_alpha")
    val bgBrush = if (filled) {
        Brush.linearGradient(
            colors = listOf(
                accentStart.copy(alpha = 0.85f * alpha),
                accentEnd.copy(alpha = 0.78f * alpha)
            )
        )
    } else {
        Brush.linearGradient(
            colors = listOf(
                accentStart.copy(alpha = 0.16f * alpha),
                glass.glassFillMid.copy(alpha = 0.72f * alpha)
            )
        )
    }
    val borderBrush = Brush.linearGradient(
        colors = listOf(
            Color.White.copy(alpha = (if (filled) 0.55f else 0.30f) * alpha),
            accentStart.copy(alpha = 0.26f * alpha)
        )
    )
    val effectiveTextColor = (if (filled) Color.White else contentColor).copy(alpha = alpha)

    Row(
        modifier = modifier
            .heightIn(min = 48.dp)
            .clip(shape)
            .background(bgBrush)
            .border(1.dp, borderBrush, shape)
            .clickable(
                enabled = enabled && !isLoading,
                interactionSource = remember { MutableInteractionSource() },
                indication = ripple(color = Color.White.copy(alpha = 0.3f)),
                onClick = onClick
            )
            .padding(horizontal = 16.dp, vertical = 12.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (isLoading) {
            CircularProgressIndicator(
                modifier = Modifier.size(18.dp),
                strokeWidth = 2.dp,
                color = effectiveTextColor
            )
            Spacer(Modifier.width(8.dp))
        } else if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = effectiveTextColor,
                modifier = Modifier.size(18.dp)
            )
            Spacer(Modifier.width(8.dp))
        }
        Text(
            text = text,
            style = MaterialTheme.typography.labelLarge,
            color = effectiveTextColor,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
fun LiquidGlassChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    leadingIcon: ImageVector? = null,
    selectedColor: Color = LocalGlassColors.current.skyAccent
) {
    val glass = LocalGlassColors.current
    val shape = CircleShape
    val bgBrush = if (selected) {
        Brush.linearGradient(
            colors = listOf(
                selectedColor.copy(alpha = 0.34f),
                glass.violetAccent.copy(alpha = 0.22f)
            )
        )
    } else {
        Brush.verticalGradient(
            colors = listOf(glass.glassSubtleFillTop, glass.glassSubtleFillBottom)
        )
    }
    val borderColor = if (selected) selectedColor.copy(alpha = 0.72f) else glass.glassBorderTop.copy(alpha = 0.22f)
    val textColor = if (selected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant

    Box(
        modifier = modifier.heightIn(min = 48.dp),
        contentAlignment = Alignment.Center
    ) {
        Row(
            modifier = Modifier
                .minimumInteractiveComponentSize()
                .height(36.dp)
                .clip(shape)
                .background(bgBrush)
                .border(1.dp, borderColor, shape)
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = ripple(color = Color.White.copy(alpha = 0.25f)),
                    onClick = onClick
                )
                .padding(horizontal = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            if (leadingIcon != null) {
                Icon(
                    imageVector = leadingIcon,
                    contentDescription = null,
                    tint = if (selected) selectedColor else textColor,
                    modifier = Modifier.size(15.dp)
                )
                Spacer(Modifier.width(6.dp))
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                color = textColor,
                maxLines = 1
            )
        }
    }
}

@Composable
fun LiquidGlassTextField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    modifier: Modifier = Modifier,
    leadingIcon: ImageVector? = null,
    enabled: Boolean = true,
    isError: Boolean = false,
    textStyle: TextStyle = MaterialTheme.typography.bodyLarge,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    onClear: (() -> Unit)? = null,
    shape: Shape = RoundedCornerShape(18.dp)
) {
    val glass = LocalGlassColors.current
    val borderColor = when {
        isError -> MaterialTheme.colorScheme.error.copy(alpha = 0.85f)
        !enabled -> glass.glassBorderBottom
        else -> glass.glassBorderTop.copy(alpha = 0.28f)
    }

    Row(
        modifier = modifier
            .heightIn(min = 50.dp)
            .clip(shape)
            .background(glass.glassInputFill)
            .border(1.dp, borderColor, shape)
            .padding(start = 14.dp, end = if (onClear != null && value.isNotEmpty()) 2.dp else 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (leadingIcon != null) {
            Icon(
                imageVector = leadingIcon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(20.dp)
            )
            Spacer(Modifier.width(10.dp))
        }
        Box(
            modifier = Modifier
                .weight(1f)
                .padding(vertical = 12.dp),
            contentAlignment = Alignment.CenterStart
        ) {
            if (value.isEmpty()) {
                Text(
                    text = placeholder,
                    style = textStyle,
                    color = glass.textMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            BasicTextField(
                value = value,
                onValueChange = onValueChange,
                enabled = enabled,
                singleLine = true,
                textStyle = textStyle.copy(
                    color = if (enabled) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant
                ),
                cursorBrush = SolidColor(glass.skyAccent),
                keyboardOptions = keyboardOptions,
                keyboardActions = keyboardActions,
                modifier = Modifier.fillMaxWidth()
            )
        }
        if (onClear != null && value.isNotEmpty() && enabled) {
            IconButton(onClick = onClear) {
                Icon(
                    imageVector = Icons.Outlined.Close,
                    contentDescription = stringResource(R.string.waves_search_clear),
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

@Composable
fun StatusPillBadge(
    text: String,
    color: Color,
    modifier: Modifier = Modifier,
    showDot: Boolean = true,
    onClick: (() -> Unit)? = null
) {
    val shape = CircleShape
    val inner: @Composable () -> Unit = {
        Row(
            modifier = Modifier
                .clip(shape)
                .background(color.copy(alpha = 0.16f))
                .border(1.dp, color.copy(alpha = 0.45f), shape)
                .padding(horizontal = 10.dp, vertical = 5.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (showDot) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .clip(CircleShape)
                        .background(color)
                )
                Spacer(Modifier.width(6.dp))
            }
            Text(
                text = text,
                style = MaterialTheme.typography.labelSmall,
                color = color,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1
            )
        }
    }
    if (onClick != null) {
        Box(
            modifier = modifier
                .minimumInteractiveComponentSize()
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = ripple(bounded = false, color = color.copy(alpha = 0.3f)),
                    onClick = onClick
                ),
            contentAlignment = Alignment.Center
        ) {
            inner()
        }
    } else {
        Box(modifier = modifier) { inner() }
    }
}

@Composable
fun LiquidGlassTopHeader(
    title: String,
    subtitle: String?,
    connectionState: ConnectionState,
    onStatusClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val (labelRes, color) = when (connectionState) {
        ConnectionState.CONNECTED -> R.string.status_connected to glass.signalStrong
        ConnectionState.CONNECTING -> R.string.status_connecting to glass.skyAccent
        ConnectionState.DEMO -> R.string.status_demo_badge to glass.demoAccent
        ConnectionState.OFFLINE -> R.string.status_offline to glass.signalWeak
    }

    Row(
        modifier = modifier
            .fillMaxWidth()
            .statusBarsPadding()
            .padding(top = 10.dp, bottom = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (!subtitle.isNullOrBlank()) {
                Spacer(Modifier.height(2.dp))
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        StatusPillBadge(
            text = stringResource(labelRes),
            color = color,
            onClick = onStatusClick,
            modifier = Modifier.testTag("connection_status_pill")
        )
    }
}

@Composable
fun LiquidGlassErrorBanner(
    error: AppError?,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    AnimatedVisibility(
        visible = error != null,
        enter = fadeIn(tween(180)) + expandVertically(),
        exit = fadeOut(tween(150)) + shrinkVertically(),
        modifier = modifier
    ) {
        if (error != null) {
            LiquidGlassAlertCard(
                cornerRadius = 18.dp,
                contentPadding = PaddingValues(start = 14.dp, top = 8.dp, bottom = 8.dp, end = 4.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(
                        imageVector = Icons.Rounded.WifiOff,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.error,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(Modifier.width(10.dp))
                    Text(
                        text = error.toLocalizedMessage(context),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(
                            imageVector = Icons.Outlined.Close,
                            contentDescription = stringResource(R.string.cd_dismiss_error),
                            tint = MaterialTheme.colorScheme.onErrorContainer,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    }
}

data class DockDestination(
    val route: String,
    val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val testTag: String
)

val AppDestinations = listOf(
    DockDestination(ROUTE_WAVES, R.string.nav_waves, Icons.Rounded.Radar, Icons.Outlined.Radar, "nav_tab_waves"),
    DockDestination(ROUTE_PROTOCOLS, R.string.nav_protocols, Icons.Rounded.Memory, Icons.Outlined.Memory, "nav_tab_protocols"),
    DockDestination(ROUTE_LIBRARY, R.string.nav_library, Icons.Rounded.Bookmark, Icons.Outlined.BookmarkBorder, "nav_tab_library"),
    DockDestination(ROUTE_SYSTEM, R.string.nav_system, Icons.Rounded.Settings, Icons.Outlined.Settings, "nav_tab_system")
)

@Composable
fun LiquidGlassBottomBar(
    currentRoute: String,
    hasRogueAlert: Boolean,
    isDemoMode: Boolean,
    onSelectRoute: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val shape = RoundedCornerShape(34.dp)
    val selectedIndex = AppDestinations.indexOfFirst { it.route == currentRoute }.coerceAtLeast(0)

    Box(
        modifier = modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 10.dp),
        contentAlignment = Alignment.Center
    ) {
        BoxWithConstraints(
            modifier = Modifier
                .widthIn(max = 520.dp)
                .fillMaxWidth()
                .height(68.dp)
                .clip(shape)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(glass.glassDockFillTop, glass.glassDockFillBottom)
                    )
                )
                .drawBehind {
                    drawLine(
                        brush = Brush.horizontalGradient(
                            colors = listOf(Color.Transparent, glass.glassSpecular, Color.Transparent)
                        ),
                        start = Offset(32.dp.toPx(), 1.dp.toPx()),
                        end = Offset(size.width - 32.dp.toPx(), 1.dp.toPx()),
                        strokeWidth = 1.dp.toPx()
                    )
                }
                .border(
                    width = 1.dp,
                    brush = Brush.linearGradient(
                        colors = listOf(glass.glassBorderTop, glass.glassBorderMid, glass.glassBorderBottom)
                    ),
                    shape = shape
                )
                .padding(6.dp)
        ) {
            val itemWidth = maxWidth / AppDestinations.size
            val indicatorOffset by animateDpAsState(
                targetValue = itemWidth * selectedIndex,
                animationSpec = spring(
                    dampingRatio = Spring.DampingRatioNoBouncy,
                    stiffness = Spring.StiffnessMediumLow
                ),
                label = "dock_indicator"
            )

            Box(
                modifier = Modifier
                    .offset(x = indicatorOffset)
                    .width(itemWidth)
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(28.dp))
                    .background(
                        Brush.linearGradient(
                            colors = listOf(glass.glassDockActiveTop, glass.glassDockActiveBottom)
                        )
                    )
                    .border(1.dp, glass.glassDockActiveBorder, RoundedCornerShape(28.dp))
            )

            Row(modifier = Modifier.fillMaxSize()) {
                AppDestinations.forEach { dest ->
                    val selected = dest.route == currentRoute
                    val showDot = (dest.route == ROUTE_WAVES && hasRogueAlert) ||
                        (dest.route == ROUTE_SYSTEM && isDemoMode)
                    val dotColor = if (dest.route == ROUTE_WAVES) glass.signalWeak else glass.demoAccent
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                            .clip(RoundedCornerShape(28.dp))
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = ripple(color = Color.White.copy(alpha = 0.2f)),
                                onClick = { onSelectRoute(dest.route) }
                            )
                            .testTag(dest.testTag),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        Box(contentAlignment = Alignment.TopEnd) {
                            Icon(
                                imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                                contentDescription = stringResource(dest.labelRes),
                                tint = if (selected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(22.dp)
                            )
                            if (showDot) {
                                Box(
                                    modifier = Modifier
                                        .offset(x = 3.dp, y = (-2).dp)
                                        .size(7.dp)
                                        .clip(CircleShape)
                                        .background(dotColor)
                                )
                            }
                        }
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = stringResource(dest.labelRes),
                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp),
                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                            color = if (selected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun LiquidGlassNavRail(
    currentRoute: String,
    hasRogueAlert: Boolean,
    isDemoMode: Boolean,
    onSelectRoute: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val shape = RoundedCornerShape(30.dp)
    Column(
        modifier = modifier
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(start = 16.dp, top = 16.dp, bottom = 16.dp)
            .width(88.dp)
            .fillMaxHeight()
            .clip(shape)
            .background(
                Brush.verticalGradient(
                    colors = listOf(glass.glassDockFillTop, glass.glassDockFillBottom)
                )
            )
            .border(
                width = 1.dp,
                brush = Brush.linearGradient(
                    colors = listOf(glass.glassBorderTop, glass.glassBorderMid, glass.glassBorderBottom)
                ),
                shape = shape
            )
            .padding(vertical = 18.dp, horizontal = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterVertically)
    ) {
        AppDestinations.forEach { dest ->
            val selected = dest.route == currentRoute
            val showDot = (dest.route == ROUTE_WAVES && hasRogueAlert) ||
                (dest.route == ROUTE_SYSTEM && isDemoMode)
            val dotColor = if (dest.route == ROUTE_WAVES) glass.signalWeak else glass.demoAccent
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 64.dp)
                    .clip(RoundedCornerShape(22.dp))
                    .then(
                        if (selected) {
                            Modifier
                                .background(
                                    Brush.linearGradient(
                                        colors = listOf(glass.glassDockActiveTop, glass.glassDockActiveBottom)
                                    )
                                )
                                .border(1.dp, glass.glassDockActiveBorder, RoundedCornerShape(22.dp))
                        } else {
                            Modifier
                        }
                    )
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = ripple(color = Color.White.copy(alpha = 0.2f)),
                        onClick = { onSelectRoute(dest.route) }
                    )
                    .testTag(dest.testTag),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
            ) {
                Box(contentAlignment = Alignment.TopEnd) {
                    Icon(
                        imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                        contentDescription = stringResource(dest.labelRes),
                        tint = if (selected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(22.dp)
                    )
                    if (showDot) {
                        Box(
                            modifier = Modifier
                                .offset(x = 3.dp, y = (-2).dp)
                                .size(7.dp)
                                .clip(CircleShape)
                                .background(dotColor)
                        )
                    }
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    text = stringResource(dest.labelRes),
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp),
                    color = if (selected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1
                )
            }
        }
    }
}

package com.kunal.sfinder.ui.watchlist

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kunal.sfinder.data.local.WatchlistEntity
import com.kunal.sfinder.data.local.toEntertainmentItem
import com.kunal.sfinder.domain.model.EntertainmentItem
import com.kunal.sfinder.ui.components.EntertainmentCard
import com.kunal.sfinder.ui.components.TitleDetailDialog
import com.kunal.sfinder.ui.components.WatchlistBookmarkIcon
import com.kunal.sfinder.ui.components.openWhereToWatch
import com.kunal.sfinder.ui.theme.BurgundyMuted
import com.kunal.sfinder.ui.theme.ChampagneGold
import com.kunal.sfinder.ui.theme.ChampagneGoldLight
import com.kunal.sfinder.ui.theme.ChampagneGoldMuted
import com.kunal.sfinder.ui.theme.CinemaBackground
import com.kunal.sfinder.ui.theme.CinemaBorder
import com.kunal.sfinder.ui.theme.CinemaSurface
import com.kunal.sfinder.ui.theme.CinemaSurfaceElevated
import com.kunal.sfinder.ui.theme.TextPrimary
import com.kunal.sfinder.ui.theme.TextSecondary

enum class WatchlistFilter {
    TO_WATCH,
    WATCHED
}

/**
 * Full offline Room-backed Watchlist screen with To Watch / Watched filters,
 * watched toggle, Remove, one-tap S Like handoff, and Where to Watch lookup.
 */
@Composable
fun WatchlistScreen(
    watchlistItems: List<WatchlistEntity> = emptyList(),
    onToggleWatched: (String) -> Unit = {},
    onRemove: (String) -> Unit = {},
    onFindSimilar: (EntertainmentItem) -> Unit = {},
    listState: LazyListState = rememberLazyListState(),
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var selectedFilter by rememberSaveable { mutableStateOf(WatchlistFilter.TO_WATCH) }
    var detailItem by remember { mutableStateOf<EntertainmentItem?>(null) }

    val toWatchItems = remember(watchlistItems) { watchlistItems.filter { !it.isWatched } }
    val watchedItems = remember(watchlistItems) { watchlistItems.filter { it.isWatched } }
    val visibleItems = if (selectedFilter == WatchlistFilter.TO_WATCH) toWatchItems else watchedItems

    detailItem?.let { item ->
        TitleDetailDialog(
            item = item,
            onDismiss = { detailItem = null },
            onFindSimilar = onFindSimilar,
            onWhereToWatch = { target ->
                openWhereToWatch(context, target.title, target.releaseYear)
            },
            isSaved = true,
            onToggleSave = { target ->
                onRemove(target.id)
                detailItem = null
            }
        )
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
    ) {
        Spacer(modifier = Modifier.height(6.dp))

        // Header
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column {
                Text(
                    text = "Watchlist",
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontWeight = FontWeight.ExtraBold,
                        color = TextPrimary,
                        fontSize = 24.sp,
                        letterSpacing = (-0.5).sp
                    )
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "Saved Titles On This Device",
                    style = MaterialTheme.typography.bodySmall.copy(
                        color = TextSecondary,
                        fontSize = 12.sp
                    )
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // Filter Chips: To Watch | Watched (with live counts)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            WatchlistFilterChip(
                label = "To Watch (${toWatchItems.size})",
                selected = selectedFilter == WatchlistFilter.TO_WATCH,
                onClick = { selectedFilter = WatchlistFilter.TO_WATCH },
                testTag = "watchlist_filter_to_watch"
            )
            WatchlistFilterChip(
                label = "Watched (${watchedItems.size})",
                selected = selectedFilter == WatchlistFilter.WATCHED,
                onClick = { selectedFilter = WatchlistFilter.WATCHED },
                testTag = "watchlist_filter_watched"
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (visibleItems.isEmpty()) {
            WatchlistEmptyState(filter = selectedFilter)
        } else {
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .testTag("watchlist_lazy_column"),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                items(
                    items = visibleItems,
                    key = { it.id }
                ) { entity ->
                    val entertainmentItem = remember(entity) { entity.toEntertainmentItem() }
                    EntertainmentCard(
                        item = entertainmentItem,
                        onClick = { detailItem = entertainmentItem },
                        onFindSimilar = onFindSimilar,
                        onWhereToWatch = { target ->
                            openWhereToWatch(context, target.title, target.releaseYear)
                        },
                        isSaved = true,
                        onToggleSave = { onRemove(entity.id) },
                        extraActionsContent = {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(ChampagneGoldMuted)
                                        .border(
                                            1.dp,
                                            ChampagneGold.copy(alpha = 0.45f),
                                            RoundedCornerShape(50)
                                        )
                                        .clickable { onToggleWatched(entity.id) }
                                        .padding(horizontal = 12.dp, vertical = 6.dp)
                                ) {
                                    Text(
                                        text = if (entity.isWatched) "Move to To Watch" else "Mark Watched",
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            color = ChampagneGoldLight,
                                            fontWeight = FontWeight.SemiBold,
                                            fontSize = 11.sp
                                        )
                                    )
                                }

                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(BurgundyMuted)
                                        .border(1.dp, CinemaBorder, RoundedCornerShape(50))
                                        .clickable { onRemove(entity.id) }
                                        .padding(horizontal = 12.dp, vertical = 6.dp)
                                ) {
                                    Text(
                                        text = "Remove",
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            color = TextPrimary,
                                            fontWeight = FontWeight.Medium,
                                            fontSize = 11.sp
                                        )
                                    )
                                }
                            }
                        }
                    )
                }

                item(key = "watchlist_bottom_spacer") {
                    Spacer(modifier = Modifier.height(24.dp))
                }
            }
        }
    }
}

@Composable
private fun WatchlistFilterChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    testTag: String
) {
    Box(
        modifier = Modifier
            .testTag(testTag)
            .clip(RoundedCornerShape(50))
            .background(if (selected) ChampagneGold else CinemaSurfaceElevated)
            .border(
                1.dp,
                if (selected) ChampagneGold else CinemaBorder,
                RoundedCornerShape(50)
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium.copy(
                color = if (selected) CinemaBackground else TextSecondary,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                fontSize = 12.sp
            )
        )
    }
}

@Composable
private fun WatchlistEmptyState(filter: WatchlistFilter) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Box(
            modifier = Modifier
                .size(60.dp)
                .clip(CircleShape)
                .background(ChampagneGoldMuted)
                .border(1.dp, ChampagneGold.copy(alpha = 0.45f), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = WatchlistBookmarkIcon,
                contentDescription = "Empty Watchlist",
                tint = ChampagneGoldLight,
                modifier = Modifier.size(28.dp)
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(CinemaSurface, RoundedCornerShape(16.dp))
                .border(1.dp, CinemaBorder, RoundedCornerShape(16.dp))
                .padding(18.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = if (filter == WatchlistFilter.TO_WATCH) {
                    "Your To Watch list is empty — tap Save on any Discover or S Like card."
                } else {
                    "No watched titles yet — mark titles as Watched from To Watch."
                },
                style = MaterialTheme.typography.bodyMedium.copy(
                    color = TextSecondary,
                    lineHeight = 20.sp,
                    textAlign = TextAlign.Center
                )
            )
        }
    }
}

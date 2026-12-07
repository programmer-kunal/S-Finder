package com.kunal.sfinder.ui.navigation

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
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kunal.sfinder.data.repository.AiCatalogRepository
import com.kunal.sfinder.data.repository.LocalLibraryRepository
import com.kunal.sfinder.domain.model.ContentType
import com.kunal.sfinder.domain.repository.EntertainmentCatalogRepository
import com.kunal.sfinder.ui.components.SLikeSparklesIcon
import com.kunal.sfinder.ui.components.WatchlistBookmarkIcon
import com.kunal.sfinder.ui.home.HomeScreen
import com.kunal.sfinder.ui.home.PrivacyNoticeDialog
import com.kunal.sfinder.ui.home.rememberDiscoverTabStateHolder
import com.kunal.sfinder.ui.slike.SLikeScreen
import com.kunal.sfinder.ui.slike.rememberSLikeTabStateHolder
import com.kunal.sfinder.ui.theme.ChampagneGold
import com.kunal.sfinder.ui.theme.ChampagneGoldLight
import com.kunal.sfinder.ui.theme.ChampagneGoldMuted
import com.kunal.sfinder.ui.theme.CinemaBackground
import com.kunal.sfinder.ui.theme.CinemaBorder
import com.kunal.sfinder.ui.theme.CinemaSurface
import com.kunal.sfinder.ui.theme.TextPrimary
import com.kunal.sfinder.ui.theme.TextSecondary
import com.kunal.sfinder.ui.watchlist.WatchlistScreen
import kotlinx.coroutines.launch

enum class AppTab(
    val label: String,
    val icon: ImageVector
) {
    DISCOVER("Discover", Icons.Filled.Search),
    S_LIKE("S Like", SLikeSparklesIcon),
    WATCHLIST("Watchlist", WatchlistBookmarkIcon)
}

/**
 * Top-level Midnight Cinema shell hosting Discover, S Like, and Room-backed Watchlist tabs.
 * Preserves tab state and scroll position cleanly across tab switches.
 */
@Composable
fun MainAppShell(
    initialQuery: String? = null,
    initialGenre: String = "ANY",
    initialCountry: String = "ANY",
    initialContentType: ContentType = ContentType.ALL,
    repository: EntertainmentCatalogRepository = remember { AiCatalogRepository() },
    localLibraryRepository: LocalLibraryRepository? = null
) {
    val context = LocalContext.current
    val libraryRepo = localLibraryRepository ?: remember(context) {
        LocalLibraryRepository.fromContext(context)
    }
    val scope = rememberCoroutineScope()

    var selectedTab by rememberSaveable { mutableStateOf(AppTab.DISCOVER) }

    val discoverState = rememberDiscoverTabStateHolder(
        initialQuery = initialQuery,
        initialGenre = initialGenre,
        initialCountry = initialCountry,
        initialContentType = initialContentType,
        repository = repository
    )
    LaunchedEffect(discoverState, libraryRepo) {
        discoverState.onQueryRecorded = { queryText ->
            scope.launch {
                libraryRepo.recordSearch(queryText)
            }
        }
    }

    val sLikeState = rememberSLikeTabStateHolder(repository = repository)
    val watchlistListState = rememberLazyListState()

    val savedIds by libraryRepo.observeSavedIds().collectAsState(initial = emptySet())
    val observedToWatchCount by libraryRepo.observeToWatchCount().collectAsState(initial = 0)
    val watchlistItems by libraryRepo.observeWatchlist().collectAsState(initial = emptyList())
    val toWatchCount = remember(watchlistItems, observedToWatchCount) {
        if (watchlistItems.isNotEmpty()) watchlistItems.count { !it.isWatched } else observedToWatchCount
    }
    val recentSearches by libraryRepo.observeRecentSearches().collectAsState(initial = emptyList())
    var showPrivacyDialog by remember { mutableStateOf(false) }

    if (showPrivacyDialog) {
        PrivacyNoticeDialog(onDismiss = { showPrivacyDialog = false })
    }

    Scaffold(
        modifier = Modifier.fillMaxSize(),
        containerColor = CinemaBackground,
        bottomBar = {
            NavigationBar(
                containerColor = CinemaSurface,
                contentColor = ChampagneGold,
                tonalElevation = 0.dp
            ) {
                AppTab.entries.forEach { tab ->
                    val selected = tab == selectedTab
                    NavigationBarItem(
                        selected = selected,
                        onClick = { selectedTab = tab },
                        icon = {
                            if (tab == AppTab.WATCHLIST) {
                                Box(
                                    modifier = Modifier.size(width = 48.dp, height = 34.dp),
                                    contentAlignment = Alignment.BottomCenter
                                ) {
                                    BadgedBox(
                                        badge = {
                                            if (toWatchCount > 0) {
                                                Badge(
                                                    containerColor = ChampagneGold,
                                                    contentColor = CinemaBackground,
                                                    modifier = Modifier.testTag("watchlist_badge")
                                                ) {
                                                    Text(
                                                        text = toWatchCount.toString(),
                                                        color = CinemaBackground,
                                                        fontSize = 10.sp,
                                                        fontWeight = FontWeight.Bold
                                                    )
                                                }
                                            }
                                        }
                                    ) {
                                        Icon(
                                            imageVector = tab.icon,
                                            contentDescription = tab.label,
                                            modifier = Modifier.size(22.dp)
                                        )
                                    }
                                }
                            } else {
                                Icon(
                                    imageVector = tab.icon,
                                    contentDescription = tab.label,
                                    modifier = Modifier.size(22.dp)
                                )
                            }
                        },
                        label = {
                            Text(
                                text = tab.label,
                                fontSize = 11.sp,
                                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
                            )
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = ChampagneGoldLight,
                            selectedTextColor = ChampagneGoldLight,
                            indicatorColor = ChampagneGoldMuted,
                            unselectedIconColor = TextSecondary,
                            unselectedTextColor = TextSecondary
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            // Single Persistent Brand Header across all 3 tabs (with top-right info button)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .padding(top = 8.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text(
                        text = "S Finder",
                        style = MaterialTheme.typography.titleLarge.copy(
                            fontWeight = FontWeight.ExtraBold,
                            color = TextPrimary,
                            fontSize = 24.sp,
                            letterSpacing = (-0.5).sp
                        )
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = "Discover What To Watch",
                        style = MaterialTheme.typography.bodySmall.copy(
                            color = TextSecondary,
                            fontSize = 12.sp
                        )
                    )
                }

                Box(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(CinemaSurface)
                        .border(1.dp, CinemaBorder, CircleShape)
                        .clickable { showPrivacyDialog = true }
                        .padding(6.dp)
                        .testTag("privacy_info_button")
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Info,
                        contentDescription = "Privacy & AI Notice",
                        tint = TextSecondary,
                        modifier = Modifier.size(16.dp)
                    )
                }
            }

            val contentModifier = Modifier
                .fillMaxWidth()
                .weight(1f)

            when (selectedTab) {
                AppTab.DISCOVER -> {
                    HomeScreen(
                        modifier = contentModifier,
                        initialQuery = initialQuery,
                        initialGenre = initialGenre,
                        initialCountry = initialCountry,
                        initialContentType = initialContentType,
                        repository = repository,
                        externalStateHolder = discoverState,
                        onFindSimilar = { item ->
                            sLikeState.launchFromCard(item)
                            selectedTab = AppTab.S_LIKE
                        },
                        savedIds = savedIds,
                        onToggleSave = { item ->
                            scope.launch { libraryRepo.toggleSave(item) }
                        },
                        recentSearches = recentSearches,
                        onDeleteRecentSearch = { normalized ->
                            scope.launch { libraryRepo.deleteSearch(normalized) }
                        },
                        onClearRecentSearches = {
                            scope.launch { libraryRepo.clearRecentSearches() }
                        },
                        useScaffold = false
                    )
                }

                AppTab.S_LIKE -> {
                    SLikeScreen(
                        stateHolder = sLikeState,
                        savedIds = savedIds,
                        onToggleSave = { item ->
                            scope.launch { libraryRepo.toggleSave(item) }
                        },
                        modifier = contentModifier
                    )
                }

                AppTab.WATCHLIST -> {
                    WatchlistScreen(
                        watchlistItems = watchlistItems,
                        onToggleWatched = { id ->
                            scope.launch { libraryRepo.toggleWatched(id) }
                        },
                        onRemove = { id ->
                            scope.launch { libraryRepo.remove(id) }
                        },
                        onFindSimilar = { item ->
                            sLikeState.launchFromCard(item)
                            selectedTab = AppTab.S_LIKE
                        },
                        listState = watchlistListState,
                        modifier = contentModifier
                    )
                }
            }
        }
    }
}

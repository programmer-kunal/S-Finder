package com.kunal.sfinder.ui.navigation

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kunal.sfinder.data.repository.AiCatalogRepository
import com.kunal.sfinder.domain.model.ContentType
import com.kunal.sfinder.domain.repository.EntertainmentCatalogRepository
import com.kunal.sfinder.ui.components.SLikeSparklesIcon
import com.kunal.sfinder.ui.components.WatchlistBookmarkIcon
import com.kunal.sfinder.ui.home.HomeScreen
import com.kunal.sfinder.ui.home.rememberDiscoverTabStateHolder
import com.kunal.sfinder.ui.slike.SLikeScreen
import com.kunal.sfinder.ui.slike.rememberSLikeTabStateHolder
import com.kunal.sfinder.ui.theme.ChampagneGold
import com.kunal.sfinder.ui.theme.ChampagneGoldLight
import com.kunal.sfinder.ui.theme.ChampagneGoldMuted
import com.kunal.sfinder.ui.theme.CinemaBackground
import com.kunal.sfinder.ui.theme.CinemaBorder
import com.kunal.sfinder.ui.theme.CinemaSurface
import com.kunal.sfinder.ui.theme.TextSecondary
import com.kunal.sfinder.ui.watchlist.WatchlistScreen

enum class AppTab(
    val label: String,
    val icon: ImageVector
) {
    DISCOVER("Discover", Icons.Filled.Search),
    S_LIKE("S Like", SLikeSparklesIcon),
    WATCHLIST("Watchlist", WatchlistBookmarkIcon)
}

/**
 * Top-level Midnight Cinema shell hosting Discover, S Like, and Watchlist tabs.
 * Preserves tab state and scroll position cleanly across tab switches.
 */
@Composable
fun MainAppShell(
    initialQuery: String? = null,
    initialGenre: String = "ANY",
    initialCountry: String = "ANY",
    initialContentType: ContentType = ContentType.ALL,
    repository: EntertainmentCatalogRepository = remember { AiCatalogRepository() }
) {
    var selectedTab by rememberSaveable { mutableStateOf(AppTab.DISCOVER) }

    val discoverState = rememberDiscoverTabStateHolder(
        initialQuery = initialQuery,
        initialGenre = initialGenre,
        initialCountry = initialCountry,
        initialContentType = initialContentType,
        repository = repository
    )
    val sLikeState = rememberSLikeTabStateHolder(repository = repository)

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
                            Icon(
                                imageVector = tab.icon,
                                contentDescription = tab.label,
                                modifier = Modifier.size(22.dp)
                            )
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
        val contentModifier = Modifier
            .fillMaxSize()
            .padding(innerPadding)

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
                    useScaffold = false
                )
            }

            AppTab.S_LIKE -> {
                SLikeScreen(
                    stateHolder = sLikeState,
                    modifier = contentModifier
                )
            }

            AppTab.WATCHLIST -> {
                WatchlistScreen(modifier = contentModifier)
            }
        }
    }
}

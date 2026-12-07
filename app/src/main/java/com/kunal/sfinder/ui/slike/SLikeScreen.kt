package com.kunal.sfinder.ui.slike

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kunal.sfinder.data.repository.AiCatalogRepository
import com.kunal.sfinder.domain.model.ContentType
import com.kunal.sfinder.domain.model.EntertainmentItem
import com.kunal.sfinder.domain.model.MediaType
import com.kunal.sfinder.domain.model.SearchResultState
import com.kunal.sfinder.domain.repository.EntertainmentCatalogRepository
import com.kunal.sfinder.ui.components.ContentTypeSelector
import com.kunal.sfinder.ui.components.EmptyStateView
import com.kunal.sfinder.ui.components.EntertainmentCard
import com.kunal.sfinder.ui.components.ErrorStateView
import com.kunal.sfinder.ui.components.LoadingStateView
import com.kunal.sfinder.ui.components.SLikeSparklesIcon
import com.kunal.sfinder.ui.components.SearchInputBar
import com.kunal.sfinder.ui.components.TitleDetailDialog
import com.kunal.sfinder.ui.components.openWhereToWatch
import com.kunal.sfinder.ui.home.HeaderSection
import com.kunal.sfinder.ui.home.ModeStatusBadgeRow
import com.kunal.sfinder.ui.home.PrivacyNoticeDialog
import com.kunal.sfinder.ui.home.StatusExplanationDialog
import com.kunal.sfinder.ui.home.mapDiscoveryErrorMessage
import com.kunal.sfinder.ui.theme.ChampagneGold
import com.kunal.sfinder.ui.theme.ChampagneGoldLight
import com.kunal.sfinder.ui.theme.ChampagneGoldMuted
import com.kunal.sfinder.ui.theme.CinemaBorder
import com.kunal.sfinder.ui.theme.CinemaSurface
import com.kunal.sfinder.ui.theme.CinemaSurfaceElevated
import com.kunal.sfinder.ui.theme.MatchBadgeBg
import com.kunal.sfinder.ui.theme.TextPrimary
import com.kunal.sfinder.ui.theme.TextSecondary
import com.kunal.sfinder.ui.theme.TextTertiary
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.launch

val S_LIKE_STARTER_SEEDS = listOf(
    "John Wick",
    "Dark",
    "KGF: Chapter 1",
    "Death Note",
    "Inception",
    "3 Idiots"
)

class SLikeTabStateHolder(
    private val repository: EntertainmentCatalogRepository,
    private val coroutineScope: CoroutineScope,
    val resultsListState: LazyListState
) {
    var seedInput by mutableStateOf("")
    var activeSeedId by mutableStateOf<String?>(null)
    var selectedContentType by mutableStateOf(ContentType.ALL)
    var resultState by mutableStateOf<SearchResultState>(SearchResultState.Idle)

    private var searchJob: Job? = null
    private var currentRequestId: Int = 0
    private var lastSeedId: String? = null
    private var lastSeedTitle: String? = null
    private var lastContentType: ContentType? = null

    fun cancelActiveSearch() {
        searchJob?.cancel()
        resultState = SearchResultState.Idle
    }

    fun clearResults() {
        searchJob?.cancel()
        resultState = SearchResultState.Idle
        seedInput = ""
        activeSeedId = null
        lastSeedId = null
        lastSeedTitle = null
        lastContentType = null
    }

    fun onSeedInputChange(newText: String) {
        seedInput = newText
        activeSeedId = null
        if (newText.isBlank() && resultState !is SearchResultState.Idle) {
            searchJob?.cancel()
            resultState = SearchResultState.Idle
            lastSeedId = null
            lastSeedTitle = null
            lastContentType = null
        }
    }

    fun launchFromCard(item: EntertainmentItem) {
        val inferredType = when (item.mediaType) {
            MediaType.MOVIES -> ContentType.MOVIES
            MediaType.TV_SERIES,
            MediaType.KDRAMA,
            MediaType.TURKISH_DRAMA,
            MediaType.ANIME,
            MediaType.WEB_SERIES -> ContentType.SERIES
            MediaType.ALL -> ContentType.ALL
        }
        seedInput = item.title
        activeSeedId = item.id
        selectedContentType = inferredType
        findSimilar(
            seedId = item.id,
            seedTitle = item.title,
            contentType = inferredType,
            force = true
        )
    }

    fun findSimilar(
        seedId: String? = activeSeedId,
        seedTitle: String? = seedInput,
        contentType: ContentType = selectedContentType,
        force: Boolean = false,
        page: Int = 1,
        isLoadMore: Boolean = false
    ) {
        val cleanId = seedId?.trim()?.takeIf { it.isNotEmpty() }
        val cleanTitle = seedTitle?.trim()?.takeIf { it.isNotEmpty() }
        if (cleanId == null && cleanTitle == null) {
            clearResults()
            return
        }

        if (!force &&
            !isLoadMore &&
            cleanId == lastSeedId &&
            cleanTitle == lastSeedTitle &&
            contentType == lastContentType &&
            resultState !is SearchResultState.Error
        ) {
            return
        }

        searchJob?.cancel()
        val requestId = ++currentRequestId
        lastSeedId = cleanId
        lastSeedTitle = cleanTitle
        lastContentType = contentType

        searchJob = coroutineScope.launch {
            if (isLoadMore) {
                val current = resultState
                if (current is SearchResultState.Success) {
                    resultState = current.copy(isLoadingMore = true)
                }
            } else {
                resultState = SearchResultState.Loading(
                    "Analyzing ${cleanTitle ?: "title"} story DNA & tropes..."
                )
            }

            try {
                val mappedCategory = when (contentType) {
                    ContentType.ALL -> MediaType.ALL
                    ContentType.MOVIES -> MediaType.MOVIES
                    ContentType.SERIES -> MediaType.TV_SERIES
                }
                repository.findSimilar(
                    seedId = cleanId,
                    seedTitle = cleanTitle,
                    contentType = contentType,
                    genre = "ANY",
                    country = "ANY",
                    page = page,
                    limit = 20
                )
                    .catch { error ->
                        if (requestId == currentRequestId) {
                            if (isLoadMore) {
                                val current = resultState
                                if (current is SearchResultState.Success) {
                                    resultState = current.copy(isLoadingMore = false)
                                }
                            } else {
                                resultState = SearchResultState.Error(
                                    message = mapDiscoveryErrorMessage(error),
                                    canRetry = true
                                )
                            }
                        }
                    }
                    .collect { result ->
                        if (requestId == currentRequestId) {
                            if (isLoadMore) {
                                val current = resultState
                                if (current is SearchResultState.Success) {
                                    val existingIds = current.items.map { it.id }.toSet()
                                    val newUnique = result.items.filter { it.id !in existingIds }
                                    resultState = current.copy(
                                        items = current.items + newUnique,
                                        page = page,
                                        totalCount = result.totalCount.coerceAtLeast(current.items.size + newUnique.size),
                                        hasMore = result.hasMore,
                                        isLoadingMore = false,
                                        seedInfo = current.seedInfo ?: result.seedInfo
                                    )
                                }
                            } else if (result.items.isNotEmpty()) {
                                resultState = SearchResultState.Success(
                                    items = result.items,
                                    queryText = cleanTitle ?: result.seedInfo?.title ?: "",
                                    category = mappedCategory,
                                    searchMode = result.mode,
                                    disclaimer = result.disclaimer,
                                    fallbackUsed = result.fallbackUsed,
                                    totalCount = result.totalCount,
                                    page = result.page,
                                    hasMore = result.hasMore,
                                    isLoadingMore = false,
                                    seedInfo = result.seedInfo
                                )
                                coroutineScope.launch {
                                    resultsListState.scrollToItem(0)
                                }
                            } else {
                                resultState = SearchResultState.Empty(
                                    queryText = cleanTitle ?: "",
                                    suggestions = listOf(
                                        "Check the spelling of the movie, show, or anime title",
                                        "Try setting Content Type to 'All'",
                                        "Try one of the starter seeds like Dark, John Wick, or Death Note"
                                    ),
                                    searchMode = result.mode,
                                    disclaimer = result.disclaimer,
                                    fallbackUsed = result.fallbackUsed
                                )
                            }
                        }
                    }
            } catch (e: Exception) {
                if (requestId == currentRequestId) {
                    if (isLoadMore) {
                        val current = resultState
                        if (current is SearchResultState.Success) {
                            resultState = current.copy(isLoadingMore = false)
                        }
                    } else {
                        resultState = SearchResultState.Error(
                            message = mapDiscoveryErrorMessage(e),
                            canRetry = true
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun rememberSLikeTabStateHolder(
    repository: EntertainmentCatalogRepository = remember { AiCatalogRepository() }
): SLikeTabStateHolder {
    val coroutineScope = rememberCoroutineScope()
    val listState = rememberLazyListState()
    return remember(repository) {
        SLikeTabStateHolder(
            repository = repository,
            coroutineScope = coroutineScope,
            resultsListState = listState
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SLikeScreen(
    stateHolder: SLikeTabStateHolder = rememberSLikeTabStateHolder(),
    savedIds: Set<String> = emptySet(),
    onToggleSave: ((EntertainmentItem) -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var showPrivacyDialog by remember { mutableStateOf(false) }
    var showStatusDialog by remember { mutableStateOf(false) }
    var statusDialogInfo by remember { mutableStateOf<Pair<String, String>?>(null) }
    var detailItem by remember { mutableStateOf<EntertainmentItem?>(null) }

    if (showPrivacyDialog) {
        PrivacyNoticeDialog(onDismiss = { showPrivacyDialog = false })
    }

    if (showStatusDialog && statusDialogInfo != null) {
        StatusExplanationDialog(
            title = statusDialogInfo!!.first,
            explanation = statusDialogInfo!!.second,
            onDismiss = { showStatusDialog = false }
        )
    }

    detailItem?.let { item ->
        TitleDetailDialog(
            item = item,
            onDismiss = { detailItem = null },
            onFindSimilar = { target ->
                stateHolder.launchFromCard(target)
            },
            onWhereToWatch = { target ->
                openWhereToWatch(context, target.title, target.releaseYear)
            },
            isSaved = item.id in savedIds,
            onToggleSave = onToggleSave
        )
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
    ) {
        Spacer(modifier = Modifier.height(6.dp))

        HeaderSection(
            resultState = stateHolder.resultState,
            title = "S Like",
            subtitle = "Find Movies, Series & Anime With Similar DNA",
            onStatusClick = { title, explanation ->
                statusDialogInfo = Pair(title, explanation)
                showStatusDialog = true
            },
            onPrivacyClick = { showPrivacyDialog = true }
        )

        Spacer(modifier = Modifier.height(10.dp))

        SearchInputBar(
            queryText = stateHolder.seedInput,
            onQueryChange = { newText ->
                stateHolder.onSeedInputChange(newText)
            },
            onSearchSubmit = { query ->
                stateHolder.findSimilar(
                    seedId = null,
                    seedTitle = query,
                    contentType = stateHolder.selectedContentType
                )
            },
            placeholder = "Type a movie, series, or anime to find similar ones",
            actionLabel = "S Like",
            hintLabel = "Press S Like to match tone & story DNA",
            buttonTestTag = "slike_submit_button"
        )

        Spacer(modifier = Modifier.height(8.dp))

        ContentTypeSelector(
            selectedContentType = stateHolder.selectedContentType,
            onContentTypeSelected = { newType ->
                stateHolder.selectedContentType = newType
                if (stateHolder.seedInput.isNotBlank() && stateHolder.resultState !is SearchResultState.Idle) {
                    stateHolder.findSimilar(
                        seedId = stateHolder.activeSeedId,
                        seedTitle = stateHolder.seedInput,
                        contentType = newType,
                        force = true
                    )
                }
            },
            showFiltersButton = false
        )

        Spacer(modifier = Modifier.height(10.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
        ) {
            AnimatedContent(
                targetState = stateHolder.resultState,
                contentKey = { state ->
                    when (state) {
                        is SearchResultState.Idle -> 0
                        is SearchResultState.Loading -> 1
                        is SearchResultState.Unsupported -> 2
                        is SearchResultState.Success -> 3
                        is SearchResultState.Empty -> 4
                        is SearchResultState.Error -> 5
                    }
                },
                transitionSpec = { fadeIn() togetherWith fadeOut() },
                label = "slike_results_transition"
            ) { state ->
                when (state) {
                    is SearchResultState.Idle -> {
                        SLikeIdleStarterView(
                            onStarterSeedClick = { seedTitle ->
                                stateHolder.seedInput = seedTitle
                                stateHolder.activeSeedId = null
                                stateHolder.findSimilar(
                                    seedId = null,
                                    seedTitle = seedTitle,
                                    contentType = stateHolder.selectedContentType,
                                    force = true
                                )
                            }
                        )
                    }

                    is SearchResultState.Loading -> {
                        Column(
                            modifier = Modifier.fillMaxSize(),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            LoadingStateView(message = state.message)
                            Spacer(modifier = Modifier.height(16.dp))
                            Text(
                                text = "Tap to cancel",
                                style = MaterialTheme.typography.labelMedium.copy(
                                    color = ChampagneGoldLight,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                modifier = Modifier
                                    .clip(RoundedCornerShape(8.dp))
                                    .clickable { stateHolder.cancelActiveSearch() }
                                    .padding(horizontal = 12.dp, vertical = 6.dp)
                            )
                        }
                    }

                    is SearchResultState.Success -> {
                        SLikeResultsList(
                            state = state,
                            listState = stateHolder.resultsListState,
                            onLoadMore = {
                                if (!state.isLoadingMore && state.hasMore) {
                                    stateHolder.findSimilar(
                                        seedId = stateHolder.activeSeedId,
                                        seedTitle = state.queryText,
                                        contentType = stateHolder.selectedContentType,
                                        force = true,
                                        page = state.page + 1,
                                        isLoadMore = true
                                    )
                                }
                            },
                            onCloseResults = { stateHolder.clearResults() },
                            onCardClick = { item -> detailItem = item },
                            onFindSimilar = { item -> stateHolder.launchFromCard(item) },
                            onWhereToWatch = { item ->
                                openWhereToWatch(context, item.title, item.releaseYear)
                            },
                            savedIds = savedIds,
                            onToggleSave = onToggleSave
                        )
                    }

                    is SearchResultState.Empty -> {
                        Column(modifier = Modifier.fillMaxSize()) {
                            ModeStatusBadgeRow(
                                mode = state.searchMode,
                                fallbackUsed = state.fallbackUsed,
                                onPrivacyClick = { showPrivacyDialog = true }
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            EmptyStateView(
                                queryText = state.queryText,
                                suggestions = state.suggestions,
                                customMessage = state.disclaimer
                            )
                        }
                    }

                    is SearchResultState.Error -> {
                        ErrorStateView(
                            message = state.message,
                            onRetry = {
                                if (stateHolder.seedInput.isNotBlank()) {
                                    stateHolder.findSimilar(
                                        seedId = stateHolder.activeSeedId,
                                        seedTitle = stateHolder.seedInput,
                                        contentType = stateHolder.selectedContentType,
                                        force = true
                                    )
                                } else {
                                    stateHolder.cancelActiveSearch()
                                }
                            },
                            canRetry = state.canRetry
                        )
                    }

                    is SearchResultState.Unsupported -> {
                        EmptyStateView(
                            queryText = stateHolder.seedInput,
                            suggestions = listOf("Try Content Type 'All'"),
                            customMessage = state.message
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SLikeIdleStarterView(
    onStarterSeedClick: (String) -> Unit
) {
    val scrollState = rememberScrollState()
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(scrollState),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(CinemaSurface, RoundedCornerShape(16.dp))
                .border(1.dp, CinemaBorder, RoundedCornerShape(16.dp))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(
                    imageVector = SLikeSparklesIcon,
                    contentDescription = null,
                    tint = ChampagneGold,
                    modifier = Modifier.size(18.dp)
                )
                Text(
                    text = "Try S Like with a popular title",
                    style = MaterialTheme.typography.titleSmall.copy(
                        color = TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp
                    )
                )
            }

            Text(
                text = "Tap any starter chip below to find movies, series, and anime with matching tone, pacing, and narrative tropes.",
                style = MaterialTheme.typography.bodySmall.copy(
                    color = TextSecondary,
                    lineHeight = 18.sp
                )
            )

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                S_LIKE_STARTER_SEEDS.forEach { seedTitle ->
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(ChampagneGoldMuted)
                            .border(1.dp, ChampagneGold.copy(alpha = 0.45f), RoundedCornerShape(50))
                            .clickable { onStarterSeedClick(seedTitle) }
                            .padding(horizontal = 14.dp, vertical = 8.dp)
                    ) {
                        Text(
                            text = seedTitle,
                            style = MaterialTheme.typography.labelMedium.copy(
                                color = ChampagneGoldLight,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 12.sp
                            )
                        )
                    }
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(CinemaSurfaceElevated, RoundedCornerShape(14.dp))
                .border(1.dp, CinemaBorder, RoundedCornerShape(14.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = "How S Like works",
                style = MaterialTheme.typography.labelMedium.copy(
                    color = ChampagneGoldLight,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
            )
            Text(
                text = "• Matches narrative DNA, pacing, tropes, and audience mood rather than surface keywords.",
                style = MaterialTheme.typography.bodySmall.copy(color = TextSecondary, fontSize = 12.sp)
            )
            Text(
                text = "• Excludes the seed title itself so every recommendation is something fresh to watch.",
                style = MaterialTheme.typography.bodySmall.copy(color = TextSecondary, fontSize = 12.sp)
            )
        }
    }
}

@Composable
private fun SLikeResultsList(
    state: SearchResultState.Success,
    listState: LazyListState,
    onLoadMore: () -> Unit,
    onCloseResults: () -> Unit,
    onCardClick: (EntertainmentItem) -> Unit,
    onFindSimilar: (EntertainmentItem) -> Unit,
    onWhereToWatch: (EntertainmentItem) -> Unit,
    savedIds: Set<String> = emptySet(),
    onToggleSave: ((EntertainmentItem) -> Unit)? = null
) {
    LazyColumn(
        state = listState,
        modifier = Modifier
            .fillMaxSize()
            .testTag("slike_results_list"),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item(key = "similar_to_banner") {
            val resolvedTitle = state.seedInfo?.title ?: state.queryText
            val seedMeta = buildList {
                state.seedInfo?.releaseYear?.let { add(it.toString()) }
                if (!state.seedInfo?.genres.isNullOrEmpty()) {
                    add(state.seedInfo!!.genres.take(3).joinToString(" • "))
                }
            }.joinToString("  |  ")

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(MatchBadgeBg, RoundedCornerShape(12.dp))
                    .border(1.dp, ChampagneGold.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = SLikeSparklesIcon,
                            contentDescription = null,
                            tint = ChampagneGold,
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = "Similar to $resolvedTitle",
                            modifier = Modifier.testTag("similar_to_banner"),
                            style = MaterialTheme.typography.titleSmall.copy(
                                color = ChampagneGoldLight,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
                        )
                    }

                    if (seedMeta.isNotBlank()) {
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = seedMeta,
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = TextSecondary,
                                fontSize = 11.sp
                            )
                        )
                    }

                    Spacer(modifier = Modifier.height(2.dp))
                    val countLabel = if (state.totalCount > state.items.size) {
                        "${state.items.size} of ${state.totalCount} matches"
                    } else {
                        "${state.items.size} match${if (state.items.size != 1) "es" else ""}"
                    }
                    Text(
                        text = countLabel,
                        style = MaterialTheme.typography.labelSmall.copy(
                            color = TextTertiary,
                            fontSize = 11.sp
                        )
                    )
                }

                Spacer(modifier = Modifier.width(8.dp))

                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .background(CinemaSurfaceElevated)
                        .border(1.dp, CinemaBorder, RoundedCornerShape(8.dp))
                        .clickable(onClick = onCloseResults)
                        .padding(horizontal = 10.dp, vertical = 5.dp)
                ) {
                    Text(
                        text = "Close",
                        style = MaterialTheme.typography.labelSmall.copy(
                            color = ChampagneGoldLight,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 11.sp
                        )
                    )
                }
            }
        }

        items(
            items = state.items,
            key = { it.id }
        ) { item ->
            EntertainmentCard(
                item = item,
                onClick = { onCardClick(item) },
                onFindSimilar = onFindSimilar,
                onWhereToWatch = onWhereToWatch,
                isSaved = item.id in savedIds,
                onToggleSave = onToggleSave
            )
        }

        if (state.hasMore) {
            item(key = "slike_load_more") {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 8.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Box(
                        modifier = Modifier
                            .testTag("slike_load_more_button")
                            .clip(RoundedCornerShape(10.dp))
                            .background(CinemaSurfaceElevated)
                            .border(1.dp, ChampagneGoldMuted, RoundedCornerShape(10.dp))
                            .clickable(enabled = !state.isLoadingMore, onClick = onLoadMore)
                            .padding(horizontal = 24.dp, vertical = 10.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (state.isLoadingMore) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(16.dp),
                                    color = ChampagneGold,
                                    strokeWidth = 2.dp
                                )
                                Text(
                                    text = "Loading more...",
                                    style = MaterialTheme.typography.labelMedium.copy(
                                        color = ChampagneGoldLight,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 12.sp
                                    )
                                )
                            } else {
                                Text(
                                    text = "Load More Results",
                                    style = MaterialTheme.typography.labelMedium.copy(
                                        color = ChampagneGoldLight,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 12.sp
                                    )
                                )
                            }
                        }
                    }
                }
            }
        }

        item(key = "slike_bottom_spacer") {
            Spacer(modifier = Modifier.height(24.dp))
        }
    }
}

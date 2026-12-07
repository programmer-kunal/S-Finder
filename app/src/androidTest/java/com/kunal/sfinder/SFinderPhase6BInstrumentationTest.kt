package com.kunal.sfinder

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onChild
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.room.Room
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.kunal.sfinder.data.local.RecentSearchDao
import com.kunal.sfinder.data.local.RecentSearchEntity
import com.kunal.sfinder.data.local.SFinderDatabase
import com.kunal.sfinder.data.local.WatchlistDao
import com.kunal.sfinder.data.local.WatchlistEntity
import com.kunal.sfinder.data.repository.LocalLibraryRepository
import com.kunal.sfinder.data.repository.RecentSearchStore
import com.kunal.sfinder.data.repository.WatchlistStore
import com.kunal.sfinder.domain.model.ContentType
import com.kunal.sfinder.domain.model.DiscoveryMode
import com.kunal.sfinder.domain.model.DiscoveryResult
import com.kunal.sfinder.domain.model.EntertainmentItem
import com.kunal.sfinder.domain.model.MediaType
import com.kunal.sfinder.domain.model.SearchQuery
import com.kunal.sfinder.domain.repository.EntertainmentCatalogRepository
import com.kunal.sfinder.ui.navigation.MainAppShell
import com.kunal.sfinder.ui.theme.SFinderTheme
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class SFinderPhase6BInstrumentationTest {

    @get:Rule
    val composeTestRule = createComposeRule()

    private class FakeDiscoveryRepository : EntertainmentCatalogRepository {
        private val inception = EntertainmentItem(
            id = "custom-inception",
            title = "Inception",
            releaseYear = 2010,
            mediaType = MediaType.MOVIES,
            genres = listOf("Science-Fiction", "Action", "Thriller"),
            rating = 8.8,
            synopsis = "A skilled thief steals corporate secrets through dream-sharing technology.",
            matchExplanation = "Direct match for Inception."
        )

        private val interstellar = EntertainmentItem(
            id = "custom-interstellar",
            title = "Interstellar",
            releaseYear = 2014,
            mediaType = MediaType.MOVIES,
            genres = listOf("Science-Fiction", "Adventure", "Drama"),
            rating = 8.7,
            synopsis = "Explorers travel through a wormhole to save humanity.",
            matchExplanation = "Similar to Inception — shares Christopher Nolan sci-fi scale."
        )

        override fun discoverEntertainment(query: SearchQuery): Flow<DiscoveryResult> {
            return flowOf(
                DiscoveryResult(
                    items = listOf(inception),
                    mode = DiscoveryMode.CATALOG_SEARCH,
                    totalCount = 1,
                    page = 1,
                    hasMore = false
                )
            )
        }

        override fun findSimilar(
            seedId: String?,
            seedTitle: String?,
            contentType: ContentType,
            genre: String,
            country: String,
            page: Int,
            limit: Int
        ): Flow<DiscoveryResult> {
            return flowOf(
                DiscoveryResult(
                    items = listOf(interstellar),
                    mode = DiscoveryMode.AI_ENHANCED,
                    totalCount = 1,
                    page = 1,
                    hasMore = false
                )
            )
        }

        override suspend fun getEntertainmentDetails(
            id: String,
            catalogSource: String?
        ): Result<EntertainmentItem> = Result.success(inception)
    }

    private fun buildDiskBackedRepository(
        context: android.content.Context,
        dbName: String
    ): Pair<SFinderDatabase, LocalLibraryRepository> {
        val db = Room.databaseBuilder(context, SFinderDatabase::class.java, dbName)
            .allowMainThreadQueries()
            .build()
        val repo = LocalLibraryRepository(
            watchlistStore = object : WatchlistStore {
                private val dao: WatchlistDao = db.watchlistDao()
                override fun observeAll(): Flow<List<WatchlistEntity>> = dao.observeAll()
                override fun observeSavedIds(): Flow<List<String>> = dao.observeSavedIds()
                override fun observeToWatchCount(): Flow<Int> = dao.observeToWatchCount()
                override suspend fun getById(id: String) = dao.getById(id)
                override suspend fun upsert(entity: WatchlistEntity) = dao.upsert(entity)
                override suspend fun toggleWatched(id: String) = dao.toggleWatched(id)
                override suspend fun deleteById(id: String) = dao.deleteById(id)
            },
            recentSearchStore = object : RecentSearchStore {
                private val dao: RecentSearchDao = db.recentSearchDao()
                override fun observeRecent(limit: Int) = dao.observeRecent(limit)
                override suspend fun upsert(entity: RecentSearchEntity) = dao.upsert(entity)
                override suspend fun deleteByKey(normalizedQuery: String) = dao.deleteByKey(normalizedQuery)
                override suspend fun clearAll() = dao.clearAll()
                override suspend fun trimToLimit(maxCount: Int) = dao.trimToLimit(maxCount)
            }
        )
        return db to repo
    }

    @Test
    fun phase6B_endToEnd_voiceMic_recentSearches_watchlistBadge_andDiskPersistence() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val dbName = "test_phase6b_persistence.db"
        context.deleteDatabase(dbName)

        val (db1, repo1) = buildDiskBackedRepository(context, dbName)
        val fakeCatalog = FakeDiscoveryRepository()

        composeTestRule.setContent {
            SFinderTheme {
                MainAppShell(
                    repository = fakeCatalog,
                    localLibraryRepository = repo1
                )
            }
        }

        // 1. Voice Search mic icon renders cleanly
        composeTestRule.onNodeWithTag("voice_search_button").assertIsDisplayed()

        // 2. Search "Inception", clear results, verify "Recent Searches" chip
        composeTestRule.onNodeWithTag("search_text_field").performTextInput("Inception")
        composeTestRule.onNodeWithTag("discover_button").performClick()
        composeTestRule.waitForIdle()

        // Save "Inception" and verify live Watchlist badge updates to "1"
        composeTestRule.onNodeWithTag("watchlist_badge", useUnmergedTree = true).assertDoesNotExist()
        composeTestRule.onNodeWithText("Save").performClick()
        composeTestRule.waitUntil(timeoutMillis = 3000) {
            composeTestRule
                .onAllNodes(hasTestTag("watchlist_badge"), useUnmergedTree = true)
                .fetchSemanticsNodes()
                .isNotEmpty()
        }
        composeTestRule.onNodeWithText("Saved").assertIsDisplayed()
        composeTestRule.onNodeWithTag("watchlist_badge", useUnmergedTree = true).assertIsDisplayed()
        composeTestRule.onNodeWithTag("watchlist_badge", useUnmergedTree = true).onChild().assertTextEquals("1")

        // Close results and verify Recent Searches contains "Inception"
        composeTestRule.onNodeWithText("Close Results").performClick()
        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithTag("recent_searches_section").assertIsDisplayed()
        composeTestRule.onNodeWithText("Inception").assertIsDisplayed()

        // 3. Switch to Watchlist, toggle to Watched -> badge hides, Watched (1) updates
        composeTestRule.onNodeWithText("Watchlist").performClick()
        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithText("To Watch (1)").assertIsDisplayed()
        composeTestRule.onNodeWithText("Inception").assertIsDisplayed()

        composeTestRule.onNodeWithText("Mark Watched").performClick()
        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithTag("watchlist_badge", useUnmergedTree = true).assertDoesNotExist()
        composeTestRule.onNodeWithText("Watched (1)").assertIsDisplayed()

        composeTestRule.onNodeWithText("Watched (1)").performClick()
        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithText("Inception").assertIsDisplayed()

        // 4. Tap S Like inside Watchlist card -> navigates cleanly to S Like
        composeTestRule.onAllNodesWithText("S Like").onFirst().performClick()
        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithText("Similar to Inception").assertIsDisplayed()
        composeTestRule.onNodeWithText("Interstellar").assertIsDisplayed()

        // 5. Close Room DB and reopen from disk to verify persistence across restarts
        db1.close()
        val (db2, repo2) = buildDiskBackedRepository(context, dbName)
        runBlocking {
            val savedAfterRestart = repo2.observeWatchlist().first()
            val recentAfterRestart = repo2.observeRecentSearches().first()
            assertEquals(1, savedAfterRestart.size)
            assertEquals("Inception", savedAfterRestart.first().title)
            assertTrue(savedAfterRestart.first().isWatched)
            assertEquals(listOf("Inception"), recentAfterRestart.map { it.displayQuery })
        }
        db2.close()
        context.deleteDatabase(dbName)
    }
}

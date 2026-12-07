package com.kunal.sfinder.data.repository

import com.kunal.sfinder.data.remote.ai.AiDiscoveryApiClient
import com.kunal.sfinder.data.remote.ai.AiDiscoveryNetworkException
import com.kunal.sfinder.data.remote.ai.AiDiscoveryResponse
import com.kunal.sfinder.data.remote.ai.AiDiscoveryServerException
import com.kunal.sfinder.data.remote.tvmaze.TvMazeApiClient
import com.kunal.sfinder.domain.model.ContentType
import com.kunal.sfinder.domain.model.DiscoveryMode
import com.kunal.sfinder.domain.model.EntertainmentItem
import com.kunal.sfinder.domain.model.MediaType
import com.kunal.sfinder.domain.model.SearchQuery
import com.sun.net.httpserver.HttpServer
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetSocketAddress

class AiCatalogRepositoryTest {

    @Test
    fun blankQuery_returnsEmptyModeImmediately() = runBlocking {
        val repo = AiCatalogRepository()
        val result = repo.discoverEntertainment(SearchQuery(rawText = "   ")).first()

        assertEquals(DiscoveryMode.EMPTY, result.mode)
        assertTrue(result.items.isEmpty())
        assertFalse(result.fallbackUsed)
    }

    @Test
    fun parseModeEnum_safelyHandlesUnexpectedStrings() {
        assertEquals(DiscoveryMode.AI_ENHANCED, DiscoveryMode.fromString("AI_ENHANCED"))
        assertEquals(DiscoveryMode.CATALOG_SEARCH, DiscoveryMode.fromString("CATALOG_SEARCH"))
        assertEquals(DiscoveryMode.EMPTY, DiscoveryMode.fromString("EMPTY"))
        assertEquals(DiscoveryMode.ERROR, DiscoveryMode.fromString("ERROR"))
        assertEquals(DiscoveryMode.CATALOG_SEARCH, DiscoveryMode.fromString("SOMETHING_ELSE"))
        assertEquals(DiscoveryMode.CATALOG_SEARCH, DiscoveryMode.fromString(null))
    }

    @Test
    fun findSimilar_blankSeeds_returnsEmptyImmediately() = runBlocking {
        val repo = AiCatalogRepository()
        val res = repo.findSimilar(seedId = "", seedTitle = "   ").first()
        assertEquals(DiscoveryMode.EMPTY, res.mode)
        assertTrue(res.items.isEmpty())
    }

    @Test
    fun findSimilar_parsesSeedInfoAndItemsFromBackend() = runBlocking {
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        val payload = """
            {
              "mode": "AI_ENHANCED",
              "query": "Dark",
              "seed": {
                "id": "custom-dark",
                "title": "Dark",
                "releaseYear": 2017,
                "mediaType": "SERIES",
                "genres": ["Mystery", "Science-Fiction"]
              },
              "resolvedCount": 1,
              "totalCount": 1,
              "page": 1,
              "limit": 20,
              "hasMore": false,
              "items": [
                {
                  "id": "tvmaze-36146",
                  "title": "1899",
                  "releaseYear": 2022,
                  "mediaType": "TV_SERIES",
                  "genres": ["Mystery", "Drama"],
                  "synopsis": "Mysterious events aboard an immigrant ship.",
                  "matchExplanation": "From the creators of Dark with puzzle-box mythology."
                }
              ],
              "fallbackUsed": false
            }
        """.trimIndent()
        server.createContext("/api/v1/similar") { ex ->
            val bytes = payload.toByteArray(Charsets.UTF_8)
            ex.sendResponseHeaders(200, bytes.size.toLong())
            ex.responseBody.use { it.write(bytes) }
        }
        server.start()

        try {
            val repo = AiCatalogRepository(
                aiClient = AiDiscoveryApiClient(baseUrl = "http://127.0.0.1:${server.address.port}")
            )
            val result = repo.findSimilar(seedTitle = "Dark", contentType = ContentType.SERIES).first()
            assertEquals(DiscoveryMode.AI_ENHANCED, result.mode)
            assertNotNull(result.seedInfo)
            assertEquals("Dark", result.seedInfo?.title)
            assertEquals(1, result.items.size)
            assertEquals("1899", result.items.first().title)
        } finally {
            server.stop(0)
        }
    }
}

import os
import httpx
import logging
import asyncio

logger = logging.getLogger(__name__)

GOOGLE_SEARCH_API_KEY = os.getenv("GOOGLE_SEARCH_API_KEY")
GOOGLE_SEARCH_ENGINE_ID = os.getenv("GOOGLE_SEARCH_ENGINE_ID")

# Simple in-memory cache (clears on server restart)
_cache = {}

async def search_the_web(query: str) -> str:
    """
    Performs a web search using Google Custom Search JSON API.
    Uses local cache to avoid repeat slow calls.
    """
    query = query.strip().lower()
    if query in _cache:
        logger.info(f"🔁 Returning cached result for query: '{query}'")
        return _cache[query]

    if not GOOGLE_SEARCH_API_KEY or not GOOGLE_SEARCH_ENGINE_ID:
        logger.error("Missing GOOGLE_SEARCH_API_KEY or GOOGLE_SEARCH_ENGINE_ID.")
        return "Search configuration error."

    url = "https://www.googleapis.com/customsearch/v1"
    params = {"key": GOOGLE_SEARCH_API_KEY, "cx": GOOGLE_SEARCH_ENGINE_ID, "q": query, "num": 5}

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()

        data = response.json()
        if "items" not in data:
            return "No relevant search results found."

        formatted_results = []
        for item in data["items"]:
            formatted_results.append(
                f"📘 **{item.get('title', 'Untitled')}**\n"
                f"{item.get('snippet', 'No description available.')}\n"
                f"🔗 {item.get('link', '#')}\n---"
            )

        final_text = "\n".join(formatted_results)
        _cache[query] = final_text  # Store in cache

        logger.info(f"✅ Google Search successful for query: '{query}'")
        return final_text

    except httpx.HTTPStatusError as e:
        logger.error(f"HTTP error: {e}")
        return f"Google Search API error: {e.response.status_code}"
    except Exception as e:
        logger.error(f"Unexpected error: {e}", exc_info=True)
        return "An unexpected error occurred during web search."
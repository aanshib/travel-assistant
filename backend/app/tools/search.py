from ddgs import DDGS


def web_search(query: str, max_results: int = 5) -> dict:
    """Search the web (DuckDuckGo). Returns titles, links and snippets."""
    try:
        results = DDGS().text(query, max_results=max_results)
        items = [
            {"title": x.get("title"), "url": x.get("href"), "snippet": x.get("body")}
            for x in results
        ]
        if not items:
            return {"error": f"No results for: {query}"}
        return {"query": query, "results": items, "source": "DuckDuckGo"}
    except Exception as e:
        return {"error": f"Search failed: {e}"}

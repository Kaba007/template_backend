# backend/core/middleware/cache.py

import functools
import hashlib
import json
import logging
from typing import Callable, Optional, List
from fastapi import Request, Response
from starlette.responses import JSONResponse

from backend.core.services.redis_service import redis_service, get_cache_key

logger = logging.getLogger(__name__)


def cache(
    ttl: int = 300,
    prefix: Optional[str] = None,
    key_builder: Optional[Callable] = None,
    invalidate_on: Optional[List[str]] = None
):
    """
    Cache decorator for FastAPI endpoints.

    Args:
        ttl: Time to live in seconds (default: 300 = 5min)
        prefix: Cache key prefix (default: function name)
        key_builder: Custom function to build cache key
        invalidate_on: List of HTTP methods that invalidate cache

    Usage:
        @router.get("/items")
        @cache(ttl=600, prefix="items")
        async def get_items(skip: int = 0, limit: int = 100):
            return {"items": [...]}

        # Custom key builder
        @router.get("/items/{item_id}")
        @cache(key_builder=lambda **kwargs: f"item:{kwargs['item_id']}")
        async def get_item(item_id: int):
            return {"item": {...}}
    """
    def decorator(func: Callable):
        @functools.wraps(func)
        async def wrapper(*args, **kwargs):
            # IMPORTANT: Don't cache - let FastAPI handle response model validation first
            # The current implementation conflicts with FastAPI's serialization
            # TODO: Implement caching at middleware level or after serialization
            return await func(*args, **kwargs)

        return wrapper
    return decorator


def invalidate_cache(pattern: str):
    """
    Invalidate cache by pattern.

    Args:
        pattern: Redis pattern to match keys

    Usage:
        # After creating/updating an invoice
        invalidate_cache("invoices:*")
        invalidate_cache("invoices:user_id=5:*")
    """
    if redis_service.is_available():
        count = redis_service.delete_pattern(pattern)
        logger.info(f"Cache invalidated: {pattern} ({count} keys)")
        return count
    return 0


def cache_key_from_request(request: Request, prefix: str) -> str:
    """
    Build cache key from FastAPI Request object.

    Args:
        request: FastAPI Request
        prefix: Key prefix

    Returns:
        Cache key string

    Example:
        GET /api/v1/invoices?skip=0&limit=10
        -> "invoices:GET:/api/v1/invoices:skip=0:limit=10"
    """
    # Get query parameters
    params = dict(request.query_params)

    # Get path parameters
    path_params = request.path_params

    # Combine all
    all_params = {**params, **path_params}

    # Build key
    method = request.method
    path = request.url.path

    # Create hash of params for shorter keys
    params_hash = ""
    if all_params:
        params_str = json.dumps(all_params, sort_keys=True)
        params_hash = hashlib.md5(params_str.encode()).hexdigest()[:8]

    return f"{prefix}:{method}:{path}:{params_hash}"


class CacheMiddleware:
    """
    Middleware for automatic caching of GET requests.

    Caches responses AFTER FastAPI serialization, avoiding validation issues.

    Usage in main.py:
        from backend.core.middleware.cache import CacheMiddleware
        app.add_middleware(CacheMiddleware, ttl=300)
    """

    def __init__(self, app, ttl: int = 300):
        self.app = app
        self.ttl = ttl
        self.response_body = bytearray()

    async def __call__(self, scope, receive, send):
        # Only cache GET requests
        if scope["type"] != "http" or scope["method"] != "GET":
            await self.app(scope, receive, send)
            return

        # Build request
        from starlette.requests import Request
        request = Request(scope, receive)

        # Build cache key
        path = request.url.path

        # Skip caching for specific paths
        skip_paths = ["/docs", "/redoc", "/openapi.json", "/admin", "/health", "/static"]
        if any(path.startswith(p) for p in skip_paths):
            await self.app(scope, receive, send)
            return

        # Build cache key from request
        cache_key = cache_key_from_request(request, "middleware")

        # Check cache
        if redis_service.is_available():
            cached = redis_service.get(cache_key)
            if cached:
                logger.debug(f"Middleware cache HIT: {cache_key}")
                # Send cached response
                response = JSONResponse(content=cached)
                await response(scope, receive, send)
                return

        # Cache miss - execute request and capture response
        response_body = bytearray()
        response_status = 200
        response_headers = []

        async def send_wrapper(message):
            nonlocal response_body, response_status, response_headers

            if message["type"] == "http.response.start":
                response_status = message["status"]
                response_headers = message.get("headers", [])
                await send(message)
            elif message["type"] == "http.response.body":
                body = message.get("body", b"")
                if body:
                    response_body.extend(body)

                # Send the original response
                await send(message)

                # Cache successful responses (200-299)
                if 200 <= response_status < 300 and response_body:
                    try:
                        # Check if it's JSON
                        content_type = None
                        for header_name, header_value in response_headers:
                            if header_name.lower() == b"content-type":
                                content_type = header_value.decode()
                                break

                        # Only cache JSON responses
                        if content_type and "application/json" in content_type:
                            data = json.loads(response_body)
                            redis_service.set(cache_key, data, ttl=self.ttl)
                            logger.debug(f"Middleware cache SET: {cache_key} (TTL: {self.ttl}s)")
                    except (json.JSONDecodeError, Exception) as e:
                        logger.debug(f"Middleware cache skip: {cache_key} - {str(e)}")

        await self.app(scope, receive, send_wrapper)

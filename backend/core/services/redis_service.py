# backend/core/services/redis_service.py

import redis
import json
import logging
from typing import Any, Optional
from datetime import timedelta

from backend.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class RedisService:
    """
    Simple Redis service for caching.

    Usage:
        redis_service = RedisService()
        redis_service.set("key", {"data": "value"}, ttl=300)
        data = redis_service.get("key")
    """

    def __init__(self):
        """Initialize Redis connection pool."""
        try:
            self.client = redis.Redis(
                host=settings.redis_host,
                port=settings.redis_port,
                db=settings.redis_db,
                decode_responses=True,
                socket_connect_timeout=5,
                socket_timeout=5,
                retry_on_timeout=True,
                health_check_interval=30
            )
            # Test connection
            self.client.ping()
            logger.info(f"✅ Redis connected: {settings.redis_host}:{settings.redis_port}")
        except redis.ConnectionError as e:
            logger.warning(f"⚠️ Redis connection failed: {e}. Cache will be disabled.")
            self.client = None
        except Exception as e:
            logger.error(f"❌ Redis initialization error: {e}")
            self.client = None

    def get(self, key: str) -> Optional[Any]:
        """
        Get value from cache.

        Args:
            key: Cache key

        Returns:
            Cached value (deserialized from JSON) or None
        """
        if not self.client:
            return None

        try:
            value = self.client.get(key)
            if value:
                logger.debug(f"Cache HIT: {key}")
                return json.loads(value)
            logger.debug(f"Cache MISS: {key}")
            return None
        except json.JSONDecodeError:
            logger.warning(f"Invalid JSON in cache for key: {key}")
            self.delete(key)
            return None
        except Exception as e:
            logger.error(f"Redis GET error for key {key}: {e}")
            return None

    def set(
        self,
        key: str,
        value: Any,
        ttl: Optional[int] = 300
    ) -> bool:
        """
        Set value in cache.

        Args:
            key: Cache key
            value: Value to cache (will be JSON serialized)
            ttl: Time to live in seconds (default: 300s = 5min)

        Returns:
            True if successful, False otherwise
        """
        if not self.client:
            return False

        try:
            serialized = json.dumps(value, default=str)
            if ttl:
                self.client.setex(key, ttl, serialized)
            else:
                self.client.set(key, serialized)
            logger.debug(f"Cache SET: {key} (TTL: {ttl}s)")
            return True
        except (TypeError, ValueError) as e:
            logger.error(f"JSON serialization error for key {key}: {e}")
            return False
        except Exception as e:
            logger.error(f"Redis SET error for key {key}: {e}")
            return False

    def delete(self, key: str) -> bool:
        """
        Delete key from cache.

        Args:
            key: Cache key to delete

        Returns:
            True if deleted, False otherwise
        """
        if not self.client:
            return False

        try:
            result = self.client.delete(key)
            logger.debug(f"Cache DELETE: {key}")
            return bool(result)
        except Exception as e:
            logger.error(f"Redis DELETE error for key {key}: {e}")
            return False

    def delete_pattern(self, pattern: str) -> int:
        """
        Delete all keys matching pattern.

        Args:
            pattern: Redis pattern (e.g., "invoices:*")

        Returns:
            Number of keys deleted
        """
        if not self.client:
            return 0

        try:
            keys = self.client.keys(pattern)
            if keys:
                count = self.client.delete(*keys)
                logger.debug(f"Cache DELETE pattern: {pattern} ({count} keys)")
                return count
            return 0
        except Exception as e:
            logger.error(f"Redis DELETE pattern error for {pattern}: {e}")
            return 0

    def exists(self, key: str) -> bool:
        """
        Check if key exists in cache.

        Args:
            key: Cache key

        Returns:
            True if exists, False otherwise
        """
        if not self.client:
            return False

        try:
            return bool(self.client.exists(key))
        except Exception as e:
            logger.error(f"Redis EXISTS error for key {key}: {e}")
            return False

    def get_ttl(self, key: str) -> Optional[int]:
        """
        Get remaining TTL for key.

        Args:
            key: Cache key

        Returns:
            Remaining seconds or None
        """
        if not self.client:
            return None

        try:
            ttl = self.client.ttl(key)
            return ttl if ttl > 0 else None
        except Exception as e:
            logger.error(f"Redis TTL error for key {key}: {e}")
            return None

    def clear_all(self) -> bool:
        """
        Clear all keys in current database.

        WARNING: Use with caution!

        Returns:
            True if successful
        """
        if not self.client:
            return False

        try:
            self.client.flushdb()
            logger.warning("Cache FLUSHED (all keys deleted)")
            return True
        except Exception as e:
            logger.error(f"Redis FLUSH error: {e}")
            return False

    def is_available(self) -> bool:
        """
        Check if Redis is available.

        Returns:
            True if Redis is connected and responsive
        """
        if not self.client:
            return False

        try:
            self.client.ping()
            return True
        except Exception:
            return False


# Global instance
redis_service = RedisService()


def get_cache_key(prefix: str, **kwargs) -> str:
    """
    Generate cache key from prefix and parameters.

    Args:
        prefix: Key prefix (e.g., "invoices", "leads")
        **kwargs: Key components

    Returns:
        Formatted cache key

    Example:
        get_cache_key("invoices", id=123) -> "invoices:123"
        get_cache_key("leads", user_id=5, status="new") -> "leads:user_id=5:status=new"
    """
    if not kwargs:
        return prefix

    # Sort for consistent keys
    parts = [f"{k}={v}" for k, v in sorted(kwargs.items()) if v is not None]
    return f"{prefix}:{':'.join(parts)}"

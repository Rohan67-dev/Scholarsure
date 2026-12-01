"""Abstract storage interface so local storage can be swapped for cloud object storage."""

from abc import ABC, abstractmethod


class StorageInterface(ABC):
    """Storage provider contract."""

    @abstractmethod
    def save(self, user_id: str, extension: str, data: bytes) -> str:
        """Persist bytes and return an opaque storage_key."""

    @abstractmethod
    def read(self, storage_key: str) -> bytes:
        """Read bytes for a stored object."""

    @abstractmethod
    def delete(self, storage_key: str) -> bool:
        """Delete a stored object. Returns True if deleted, False if missing."""

    @abstractmethod
    def exists(self, storage_key: str) -> bool:
        """Return True if the object exists in storage."""


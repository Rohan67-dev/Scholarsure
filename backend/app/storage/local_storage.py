"""Local filesystem storage implementation with path-traversal protection."""

import uuid
from pathlib import Path

from app.core.config import get_settings
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.storage.storage_interface import StorageInterface


class LocalStorage(StorageInterface):
    """Stores private uploaded documents outside public static folders."""

    def __init__(self, base_dir: Path | None = None) -> None:
        settings = get_settings()
        self.base_dir = (base_dir or settings.upload_path).resolve()
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_key(self, storage_key: str) -> Path:
        if not storage_key or "\\" in storage_key or storage_key.startswith("/") or ".." in Path(storage_key).parts:
            raise PermissionDeniedError("Invalid storage key", code="INVALID_STORAGE_KEY")
        target = (self.base_dir / storage_key).resolve()
        if not target.is_relative_to(self.base_dir):
            raise PermissionDeniedError("Invalid storage key path", code="INVALID_STORAGE_KEY")
        return target

    def save(self, user_id: str, extension: str, data: bytes) -> str:
        safe_ext = extension if extension.startswith(".") else f".{extension}"
        safe_user = "".join(ch for ch in str(user_id) if ch.isalnum() or ch == "-")
        if not safe_user:
            raise ValueError("Invalid user_id for storage")
        filename = f"{uuid.uuid4().hex}{safe_ext.lower()}"
        storage_key = f"{safe_user}/{filename}"
        target = self._resolve_key(storage_key)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return storage_key

    def read(self, storage_key: str) -> bytes:
        target = self._resolve_key(storage_key)
        if not target.is_file():
            raise NotFoundError("Stored document file not found", code="DOCUMENT_FILE_MISSING")
        return target.read_bytes()

    def delete(self, storage_key: str) -> bool:
        target = self._resolve_key(storage_key)
        if target.is_file():
            target.unlink()
            return True
        return False

    def exists(self, storage_key: str) -> bool:
        target = self._resolve_key(storage_key)
        return target.is_file()


def get_storage() -> StorageInterface:
    """Return configured storage backend."""
    return LocalStorage()


import uuid
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional
from PIL import Image

from app.core.config import Settings, get_settings


class ImageStorage(ABC):
    """Abstract interface for image persistence (local disk, S3, GCS, etc.)."""

    @abstractmethod
    def save(self, image: Image.Image, filename: Optional[str] = None) -> str:
        """Persist a PIL image and return its publicly accessible URL."""
        pass


class LocalImageStorage(ImageStorage):
    """Local filesystem image storage serving files via static route."""

    def __init__(self, output_dir: str, public_base_url: str) -> None:
        self.output_dir = Path(output_dir)
        self.public_base_url = public_base_url.rstrip("/")
        self.output_dir.mkdir(parents=True, exist_ok=True)

    def save(self, image: Image.Image, filename: Optional[str] = None) -> str:
        """Save image locally and return public URL."""
        if not filename:
            filename = f"{uuid.uuid4().hex}.png"
        filepath = self.output_dir / filename
        image.save(filepath, format="PNG")
        return f"{self.public_base_url}/images/{filename}"


def get_storage(settings: Optional[Settings] = None) -> ImageStorage:
    """Dependency / helper to construct the configured image storage provider."""
    cfg = settings or get_settings()
    return LocalImageStorage(
        output_dir=cfg.OUTPUT_DIR,
        public_base_url=cfg.PUBLIC_BASE_URL,
    )

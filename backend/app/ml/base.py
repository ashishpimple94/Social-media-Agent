from abc import ABC, abstractmethod
from PIL import Image

from app.schemas import GenerationRequest


class ImageGenerator(ABC):
    """Abstract interface for text-to-image generator engines."""

    @abstractmethod
    def load(self) -> None:
        """Load model weights and initialize pipeline into memory / device."""
        pass

    @abstractmethod
    def generate(self, request: GenerationRequest) -> list[Image.Image]:
        """Generate a list of PIL Images given the generation request parameters."""
        pass

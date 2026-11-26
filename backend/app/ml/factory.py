from app.core.config import Settings
from app.ml.base import ImageGenerator
from app.ml.diffusers_generator import DiffusersImageGenerator
from app.ml.flux_generator import FluxImageGenerator
from app.ml.mock_generator import MockImageGenerator


def build_generator(settings: Settings) -> ImageGenerator:
    """Instantiate the configured ImageGenerator implementation.
    
    To register a new model or backend, implement the ImageGenerator interface
    and add a branch in this factory.
    """
    if settings.GENERATOR_BACKEND == "flux":
        return FluxImageGenerator()
    elif settings.GENERATOR_BACKEND == "diffusers":
        return DiffusersImageGenerator(
            model_id=settings.MODEL_ID,
            device_preference=settings.DEVICE,
        )
    elif settings.GENERATOR_BACKEND == "mock":
        return MockImageGenerator()
    else:
        raise ValueError(f"Unsupported generator backend: {settings.GENERATOR_BACKEND}")

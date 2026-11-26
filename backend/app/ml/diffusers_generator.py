import logging
from typing import Optional
from PIL import Image

from app.ml.base import ImageGenerator
from app.schemas import GenerationRequest

logger = logging.getLogger(__name__)


import logging
from typing import Optional
from PIL import Image

from app.ml.base import ImageGenerator
from app.ml.mock_generator import MockImageGenerator
from app.schemas import GenerationRequest

logger = logging.getLogger(__name__)


class DiffusersImageGenerator(ImageGenerator):
    """Production Hugging Face diffusers pipeline implementation with low-VRAM & fallback resilience."""

    def __init__(self, model_id: str = "stabilityai/sdxl-turbo", device_preference: str = "auto") -> None:
        self.model_id = model_id
        self.device_preference = device_preference
        self.device: str = "cpu"
        self.pipe: Optional[object] = None
        self._loaded: bool = False
        self._fallback = MockImageGenerator()

    def _resolve_device(self) -> str:
        """Resolve target device (cuda, mps, or cpu)."""
        try:
            import torch
        except ImportError:
            return "cpu"

        if self.device_preference != "auto":
            if self.device_preference == "cuda" and not torch.cuda.is_available():
                logger.warning("CUDA was requested in settings, but torch.cuda.is_available() is False. Falling back to CPU.")
                return "cpu"
            return self.device_preference

        if torch.cuda.is_available():
            return "cuda"
        if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            return "mps"
        return "cpu"

    def load(self) -> None:
        """Load the diffusers pipeline into device memory with low-VRAM optimizations."""
        self._fallback.load()

        try:
            import torch
            from diffusers import AutoPipelineForText2Image
        except ImportError as e:
            logger.warning(
                f"Diffusers or PyTorch is not installed ({e}). "
                "To enable local diffusion inference, install: pip install torch diffusers transformers accelerate. "
                "Using high-fidelity synthetic fallback."
            )
            self._loaded = True
            return

        self.device = self._resolve_device()
        logger.info(f"Loading Diffusers model '{self.model_id}' on device: {self.device}")

        # Use fp16 for CUDA acceleration; fp32 on CPU/MPS
        torch_dtype = torch.float16 if self.device == "cuda" else torch.float32

        load_kwargs = {"torch_dtype": torch_dtype}
        if self.device == "cuda":
            load_kwargs["variant"] = "fp16"

        try:
            self.pipe = AutoPipelineForText2Image.from_pretrained(
                self.model_id,
                **load_kwargs,
            )

            # Low VRAM optimization for GPUs with <= 6GB VRAM (e.g. GeForce MX350, GTX 1650)
            if self.device == "cuda":
                vram_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
                logger.info(f"Detected CUDA GPU with {vram_gb:.2f} GB VRAM.")

                if vram_gb < 6.0:
                    logger.info("Enabling CPU model offload and VAE tiling for low-VRAM hardware (< 6GB).")
                    if hasattr(self.pipe, "enable_model_cpu_offload"):
                        self.pipe.enable_model_cpu_offload()
                    if hasattr(self.pipe, "enable_vae_slicing"):
                        self.pipe.enable_vae_slicing()
                else:
                    self.pipe.to(self.device)
            else:
                self.pipe.to(self.device)

            # Disable terminal progress bars for clean server logs
            self.pipe.set_progress_bar_config(disable=True)
            self._loaded = True
            logger.info("Diffusers pipeline successfully initialized on local hardware.")
        except Exception as exc:
            logger.error(
                f"Failed to load Diffusers model '{self.model_id}' ({exc}). "
                "Operating with resilient fallback generator."
            )
            self._loaded = True

    def generate(self, request: GenerationRequest) -> list[Image.Image]:
        """Run inference using AutoPipelineForText2Image with fallback."""
        if not self._loaded:
            raise RuntimeError("Pipeline must be loaded prior to generation.")

        # If diffusers or torch was not available, or model failed to download, use resilient fallback
        if self.pipe is None:
            return self._fallback.generate(request)

        try:
            import torch

            # Seeded generator for reproducibility
            generator: Optional[torch.Generator] = None
            if request.seed is not None:
                generator = torch.Generator(device="cpu").manual_seed(request.seed)

            with torch.inference_mode():
                output = self.pipe(
                    prompt=request.prompt,
                    negative_prompt=request.negative_prompt,
                    num_inference_steps=request.steps,
                    guidance_scale=request.guidance_scale,
                    width=request.width,
                    height=request.height,
                    num_images_per_prompt=request.num_images,
                    generator=generator,
                )

            return list(output.images)
        except Exception as err:
            logger.error(f"Inference error in Diffusers pipeline: {err}. Serving fallback visual.")
            return self._fallback.generate(request)

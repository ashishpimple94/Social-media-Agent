import asyncio
import unittest
from unittest.mock import patch

from app.services.public_website import normalize_website, public_address
from app.services.brand_scanner import BrandScannerService


class TestWebsiteImport(unittest.TestCase):
    def test_normalization(self):
        self.assertEqual(normalize_website("example.com"), "https://example.com")
        for url in ("", "file:///etc/passwd", "http://user:secret@example.com", "http://example.com:8080"):
            with self.assertRaises(ValueError):
                normalize_website(url)

    def test_internal_addresses(self):
        for ip in ("127.0.0.1", "169.254.169.254", "10.0.0.1", "::1", "::ffff:127.0.0.1"):
            with patch("socket.getaddrinfo", return_value=[(None,None,None,None,(ip,80))]):
                with self.assertRaises(ValueError):
                    public_address("example.com", 80)

    def test_success_without_fabrication(self):
        html = '<title>Acme Bakery</title><meta name="theme-color" content="#aabbcc"><img alt="logo" src="/logo.png"><h2>Sourdough bread</h2>'
        with patch("app.services.brand_scanner.fetch_public_html", return_value=(html, "https://example.com")):
            result = asyncio.run(BrandScannerService().scan_website("example.com"))
        self.assertTrue(result["scanned_live"])
        self.assertEqual(result["products"], ["Sourdough bread"])
        self.assertEqual(result["colors"], ["#aabbcc"])
        self.assertEqual(result["logo_url"], "https://example.com/logo.png")

    def test_failure_not_fabricated(self):
        with patch("app.services.brand_scanner.fetch_public_html", side_effect=OSError("blocked")):
            with self.assertRaises(ValueError):
                asyncio.run(BrandScannerService().scan_website("example.com"))

    def test_og_image_not_logo(self):
        result = BrandScannerService()._parse_html('<title>Acme</title><meta property="og:image" content="/banner.png">', "https://example.com", "example.com")
        self.assertIsNone(result["logo_url"])
        self.assertEqual(result["products"], [])
        self.assertEqual(result["colors"], [])

if __name__ == "__main__":
    unittest.main()

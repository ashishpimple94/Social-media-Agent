import tempfile
import unittest
from pathlib import Path
from uuid import uuid4
from unittest.mock import patch, MagicMock
from types import SimpleNamespace

from app.services.approval_email import ReviewDraft, build_message, local_image, review_url, send_message, generated_caption

BASE = "https://zorvyn.metrova.in"
PNG = b"\x89PNG\r\n\x1a\n" + b"example"

class ApprovalEmailTests(unittest.TestCase):
    def test_three_platforms_with_inline_art_and_safe_copy(self):
        with tempfile.TemporaryDirectory() as directory:
            drafts = []
            for platform in ("linkedin", "instagram", "facebook"):
                name = uuid4().hex + ".png"
                Path(directory, name).write_bytes(PNG)
                drafts.append(ReviewDraft(uuid4(), platform, BASE + "/images/" + name, "<script> & Updated offer", "#Launch"))
            message = build_message(recipient="owner@example.com", sender="studio@example.com", base=BASE, output_dir=directory, drafts=drafts)
            html = message.get_body(preferencelist=("html",)).get_content()
            plain = message.get_body(preferencelist=("plain",)).get_content()
            for platform in ("LinkedIn", "Instagram", "Facebook"):
                self.assertIn(platform, html)
                self.assertIn(platform, plain)
            self.assertEqual(sum(part.get_content_maintype() == "image" for part in message.walk()), 3)
            self.assertNotIn("<script>", html)
            self.assertIn("&lt;script&gt; &amp;", html)
            self.assertIn("/approvals?drafts=", html)
            self.assertIn("Opening this email does not publish anything", html)
            self.assertEqual(message["To"], "owner@example.com")

    def test_shared_studio_image_has_three_previews_and_one_attachment(self):
        with tempfile.TemporaryDirectory() as directory:
            name = uuid4().hex + ".png"
            Path(directory, name).write_bytes(PNG)
            job_id = uuid4()
            drafts = [ReviewDraft(job_id, platform, BASE + "/images/" + name, "Shared copy", "#Launch")
                      for platform in ("linkedin", "instagram", "facebook")]
            message = build_message(recipient="owner@example.com", sender="studio@example.com",
                                    base=BASE, output_dir=directory, drafts=drafts, shared_image_index=1)
            html = message.get_body(preferencelist=("html",)).get_content()
            self.assertEqual(html.count("cid:"), 3)
            self.assertEqual(sum(part.get_content_maintype() == "image" for part in message.walk()), 1)
            self.assertIn("image=1", html)
            self.assertNotIn("%2C", review_url(BASE, [job_id, job_id, job_id], 1))
            for platform in ("LinkedIn", "Instagram", "Facebook"):
                self.assertIn(platform, html)

    def test_selected_caption_tone_and_review_link(self):
        caption = "Happy New Year. Celebrate together."
        self.assertEqual(generated_caption(caption, "Shop now", "Brand", "engaging"), caption + "\n\n👉 Shop now")
        self.assertEqual(generated_caption(caption, None, "Brand", "short"), "Happy New Year. ✨")
        self.assertIn("At Brand", generated_caption(caption, None, "Brand", "professional"))
        self.assertIn("❤️", generated_caption(caption, None, "Brand", "emotional"))
        self.assertEqual(generated_caption("", None, None, "engaging"), "")
        self.assertIn("tone=short", review_url(BASE, [uuid4()], 0, "short"))
        with tempfile.TemporaryDirectory() as directory:
            drafts = [ReviewDraft(uuid4(), "linkedin", "", caption, "#NewYear")]
            message = build_message(recipient="owner@example.com", sender="studio@example.com",
                                    base=BASE, output_dir=directory, drafts=drafts, shared_image_index=0, shared_caption_tone="short")
            self.assertIn("tone=short", message.get_body(preferencelist=("html",)).get_content())

    def test_no_external_fetch_or_traversal(self):
        with tempfile.TemporaryDirectory() as directory:
            filename = uuid4().hex + ".png"
            Path(directory, filename).write_bytes(PNG)
            self.assertIsNone(local_image("https://evil.example/images/" + filename, BASE, directory, 4096))
            self.assertIsNone(local_image(BASE + "/images/../secret", BASE, directory, 4096))
            self.assertIsNone(local_image(BASE + "/images/" + filename, BASE, directory, 1))
            self.assertEqual(local_image(BASE + "/images/" + filename, BASE, directory, 4096), (PNG, "png"))

    def test_requires_https_link(self):
        for base in ("http://localhost:8000", "https://example.com/path", "https://user:pass@example.com"):
            with self.assertRaises(ValueError):
                review_url(base, [uuid4()])

    def test_tls_smtp(self):
        config = SimpleNamespace(SMTP_HOST="smtp.example.com", SMTP_PORT=465, SMTP_SECURITY="ssl",
                                 SMTP_USERNAME="studio@example.com", SMTP_PASSWORD="test")
        with patch("app.services.approval_email.smtplib.SMTP_SSL") as smtp:
            client = smtp.return_value
            message = MagicMock()
            send_message(config, message)
            client.login.assert_called_once_with(config.SMTP_USERNAME, config.SMTP_PASSWORD)
            client.send_message.assert_called_once_with(message)

if __name__ == "__main__":
    unittest.main()

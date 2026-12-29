"""Transactional, campaign review email. No model or cloud storage calls."""
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import formataddr, make_msgid
from html import escape
from pathlib import Path
import re
import smtplib
import ssl
import secrets
import hashlib
from urllib.parse import urlencode, urlsplit
from uuid import UUID

PLATFORMS = {
    "linkedin": ("LinkedIn", "#0a66c2"),
    "instagram": ("Instagram", "#a32373"),
    "facebook": ("Facebook", "#1877f2"),
}
IMAGE_PATH = re.compile(r"/images/([a-fA-F0-9]{32}\.(?:png|jpe?g|webp))")
MAX_INLINE_BYTES = 6 * 1024 * 1024


@dataclass(frozen=True)
class ReviewDraft:
    job_id: UUID
    platform: str
    image_url: str
    caption: str
    hashtags: str


def generated_caption(caption: str, cta: str | None, brand: str | None, tone: str) -> str:
    if not caption.strip():
        return ""
    action = f"\n\n👉 {cta}" if cta else ""
    if tone == "short":
        return f"{caption.split('.')[0]}. ✨{action}"
    if tone == "professional":
        return f"At {brand or 'Zorvyn AI'}, we architect category-defining experiences.\n\n{caption}{action}"
    if tone == "emotional":
        return f"Built for those who pour their heart into their craft. ❤️\n\n{caption}{action}"
    return caption + action


def review_url(base: str, ids: list[UUID], shared_image_index: int | None = None, shared_caption_tone: str | None = None) -> str:
    parsed = urlsplit(base)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or parsed.path not in ("", "/") or parsed.query or parsed.fragment:
        raise ValueError("A public HTTPS base URL is required for email approvals.")
    query = {"drafts": ",".join(map(str, dict.fromkeys(ids)))}
    if shared_image_index is not None:
        query["image"] = str(shared_image_index)
        if shared_caption_tone is not None:
            query["tone"] = shared_caption_tone
    return f"{base.rstrip('/')}/approvals?{urlencode(query)}"


def local_image(url: str, base: str, output_dir: str, remaining: int) -> tuple[bytes, str] | None:
    """Read only an existing generated image from our shared volume, never fetch URLs."""
    parsed, origin = urlsplit(url), urlsplit(base)
    match = IMAGE_PATH.fullmatch(parsed.path)
    if not match or parsed.scheme != origin.scheme or parsed.netloc != origin.netloc:
        return None
    try:
        root = Path(output_dir).resolve()
        path = (root / match[1]).resolve()
        if path.parent != root or not path.is_file() or path.stat().st_size > remaining:
            return None
        with path.open("rb") as file:
            payload = file.read(remaining + 1)
        if len(payload) > remaining:
            return None
        if payload.startswith(b"\x89PNG\r\n\x1a\n"):
            return payload, "png"
        if payload.startswith(b"\xff\xd8\xff"):
            return payload, "jpeg"
        if payload[:4] == b"RIFF" and payload[8:12] == b"WEBP":
            return payload, "webp"
    except OSError:
        pass
    return None


REVIEW_TTL = 7 * 24 * 3600
EMAIL_PATTERN = re.compile(r"[A-Za-z0-9.!#$%&'*+/=?^_{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}")


def normalize_recipients(values: list[str]) -> list[str]:
    result, seen = [], set()
    for value in values:
        email = value.strip()
        if len(email) > 254 or not EMAIL_PATTERN.fullmatch(email) or ".." in email:
            raise ValueError("Enter valid email addresses separated by commas.")
        if email.lower() not in seen:
            result.append(email)
            seen.add(email.lower())
    if not 1 <= len(result) <= 3:
        raise ValueError("Choose between one and three reviewers.")
    return result


def new_review_token() -> str:
    return secrets.token_urlsafe(32)


def review_token_key(token: str) -> str:
    if not re.fullmatch(r"[A-Za-z0-9_-]{43}", token):
        raise ValueError("Invalid review link.")
    return hashlib.sha256(token.encode()).hexdigest()


def guest_review_url(base: str, token: str) -> str:
    review_url(base, [])
    review_token_key(token)
    return f"{base.rstrip('/')}/email-review#{token}"


def smtp_error_message(exc: Exception) -> str:
    if isinstance(exc, smtplib.SMTPAuthenticationError):
        return "Mailbox login failed. Check your SMTP username and password."
    if isinstance(exc, smtplib.SMTPRecipientsRefused):
        return "The mail server refused this recipient. Check the email address."
    if isinstance(exc, smtplib.SMTPSenderRefused):
        return "The mail server refused the sender. Check the configured From address."
    if isinstance(exc, ssl.SSLError):
        return "SMTP TLS failed. Check the SMTP port and security mode."
    if isinstance(exc, smtplib.SMTPDataError):
        return "The mail server rejected the message content or size. Ask your administrator to check SMTP logs."
    if isinstance(exc, (TimeoutError, OSError, smtplib.SMTPConnectError, smtplib.SMTPServerDisconnected)):
        return "Could not connect to the SMTP server. Check its host, port and outbound network access."
    if isinstance(exc, ValueError):
        return "Approval email configuration is invalid. Check the public HTTPS URL and mail settings."
    return "The mail server could not accept this email. Ask your administrator to check SMTP logs."


def build_message(*, recipient: str, sender: str, base: str, output_dir: str, drafts: list[ReviewDraft], shared_image_index: int | None = None, shared_caption_tone: str | None = None, guest_link: str | None = None) -> EmailMessage:
    link = guest_link or review_url(base, [d.job_id for d in drafts], shared_image_index, shared_caption_tone)
    shared_note = "The same generated artwork and caption appear in each platform preview. Choose the publishing channels on the review page." if shared_image_index is not None else ""
    if guest_link and shared_image_index is not None:
        shared_note = "The same generated artwork and caption appear in each platform preview."
    confirmation = "Review and approve without signing in. Only the creator can schedule or publish. This link expires after seven days." if guest_link else "Sign in to confirm your approval."
    msg = EmailMessage()
    msg["Subject"] = "Zorvyn AI | Your campaign is ready for approval"
    msg["From"] = formataddr(("Zorvyn AI", sender))
    msg["To"] = recipient
    msg["Message-ID"] = make_msgid()
    plain = ["Your campaign is ready for review.", confirmation + " Opening this email does not publish anything.", ""]
    sections, attachments = [], []
    image_cids: dict[str, str] = {}
    if shared_note:
        plain.extend([shared_note, ""])
    remaining = MAX_INLINE_BYTES
    for draft in drafts:
        name, color = PLATFORMS[draft.platform]
        individual = guest_link or review_url(base, [draft.job_id], shared_image_index, shared_caption_tone)
        plain.extend([name, draft.caption, draft.hashtags, f"Review visual and approve: {individual}", ""])
        cid = image_cids.get(draft.image_url)
        if cid is None:
            source = local_image(draft.image_url, base, output_dir, remaining)
            if source:
                payload, subtype = source
                remaining -= len(payload)
                cid = make_msgid()
                image_cids[draft.image_url] = cid
                attachments.append((payload, subtype, cid))
        if cid:
            creative = f'<img src="cid:{cid[1:-1]}" alt="{name} generated campaign artwork" width="536" style="display:block;width:100%;height:auto;max-width:536px;border-radius:12px;border:0;">'
        else:
            creative = f'<p style="font-size:13px;color:#75665c;">Open the review page to see the generated visual.</p>'
        caption = escape(draft.caption)
        tags = escape(draft.hashtags)
        sections.append(f"""
        <tr><td style="padding:0 22px 18px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e7ddd4;border-radius:16px;background:#ffffff;">
            <tr><td style="padding:17px 18px 10px;"><span style="color:{color};font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">{name}</span></td></tr>
            <tr><td style="padding:0 18px;">{creative}</td></tr>
            <tr><td style="padding:16px 18px 7px;font-size:14px;line-height:1.6;color:#202129;white-space:pre-wrap;overflow-wrap:anywhere;">{caption}</td></tr>
            <tr><td style="padding:0 18px 14px;font-size:13px;line-height:1.55;color:#a14d23;white-space:pre-wrap;overflow-wrap:anywhere;">{tags}</td></tr>
            <tr><td style="padding:0 18px 18px;"><a href="{escape(individual, quote=True)}" style="color:#202129;font-size:13px;font-weight:bold;">Review this post &rarr;</a></td></tr>
          </table>
        </td></tr>""")
    plain.append(f"Review and approve drafts: {link}")
    msg.set_content("\n".join(plain))
    msg.add_alternative(f"""<!doctype html><html lang="en"><body style="margin:0;background:#f3ede7;font-family:Arial,sans-serif;color:#202129;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ede7;"><tr><td align="center" style="padding:24px 8px;">
       <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#faf7f3;border-radius:20px;">
        <tr><td style="padding:28px 24px 10px;font-size:19px;font-weight:bold;"><span style="color:#df5d16;">Z</span> Zorvyn AI</td></tr>
        <tr><td style="padding:10px 24px 22px;"><p style="margin:0 0 9px;font-size:12px;color:#a14d23;font-weight:bold;">CAMPAIGN REVIEW</p><h1 style="font-size:30px;line-height:1.2;margin:0 0 12px;">Your posts are ready.</h1><p style="font-size:15px;line-height:1.5;color:#75665c;margin:0;">Preview {len(drafts)} platform draft{'s' if len(drafts) != 1 else ''}. Review the artwork, captions and hashtags before publishing. {escape(shared_note)}</p></td></tr>
        {''.join(sections)}
        <tr><td align="center" style="padding:8px 24px 26px;"><a href="{escape(link, quote=True)}" style="display:inline-block;padding:14px 25px;background:#202129;border-radius:28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;">Review &amp; approve posts</a><p style="font-size:12px;color:#75665c;line-height:1.5;">{escape(confirmation)} Opening this email does not publish anything.</p></td></tr>
        <tr><td style="padding:17px 24px;border-top:1px solid #e7ddd4;color:#75665c;font-size:12px;">Zorvyn AI · Campaign approval request</td></tr>
       </table>
      </td></tr></table></body></html>""", subtype="html")
    html_part = msg.get_payload()[-1]
    for payload, subtype, cid in attachments:
        html_part.add_related(payload, maintype="image", subtype=subtype, cid=cid, disposition="inline")
    return msg


def send_message(settings, message: EmailMessage) -> None:
    """Connect to a configured SMTP submission server using TLS and authentication."""
    context = ssl.create_default_context()
    if settings.SMTP_SECURITY == "ssl":
        client = smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=12, context=context)
    else:
        client = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=12)
    with client:
        if settings.SMTP_SECURITY == "starttls":
            client.ehlo()
            client.starttls(context=context)
            client.ehlo()
        client.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        client.send_message(message)

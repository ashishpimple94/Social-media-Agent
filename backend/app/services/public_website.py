"""Bounded public website retrieval. Pin the vetted IP for every connection."""
import http.client
import ipaddress
import socket
import ssl
import time
from urllib.parse import urlsplit, urljoin

MAX_HTML_BYTES = 1_000_000

def normalize_website(raw: str) -> str:
    value = raw.strip()
    if not value or len(value) > 2048 or any(c.isspace() or ord(c) < 32 for c in value):
        raise ValueError("Enter a valid public website URL.")
    if "://" not in value:
        value = "https://" + value
    p = urlsplit(value)
    if p.scheme not in ("http", "https") or not p.hostname or p.username or p.password or p.port not in (None, 80 if p.scheme == "http" else 443):
        raise ValueError("Only public HTTP(S) websites on standard ports are supported.")
    return p._replace(fragment="").geturl()

def public_address(host: str, port: int) -> str:
    records = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    addresses = [record[4][0] for record in records]
    if not addresses or any(not ipaddress.ip_address(a).is_global or ipaddress.ip_address(a).is_multicast for a in addresses):
        raise ValueError("Private or non-public network addresses are not allowed.")
    return addresses[0]

def fetch_public_html(url: str) -> tuple[str, str]:
    deadline = time.monotonic() + 20
    for _ in range(4):
        if time.monotonic() >= deadline:
            raise ValueError("Website scan timed out.")
        url = normalize_website(url)
        p = urlsplit(url)
        host = p.hostname
        assert host
        port = 443 if p.scheme == "https" else 80
        address = public_address(host, port)
        secure = p.scheme == "https"
        connection = http.client.HTTPSConnection(host, port, timeout=5, context=ssl.create_default_context()) if secure else http.client.HTTPConnection(host, port, timeout=5)
        # The hostname stays intact for Host and TLS verification; DNS is never resolved twice.
        connection._create_connection = lambda _address, timeout, source_address=None: socket.create_connection((address, port), timeout, source_address)
        try:
            target = p.path or "/"
            if p.query:
                target += "?" + p.query
            connection.request("GET", target, headers={"User-Agent": "Zorvyn-BrandScanner/1.0", "Accept": "text/html,application/xhtml+xml", "Accept-Encoding": "identity"})
            response = connection.getresponse()
            if response.status in (301, 302, 303, 307, 308):
                location = response.getheader("Location")
                if not location:
                    raise ValueError("Website returned an invalid redirect.")
                url = urljoin(url, location)
                continue
            if response.status != 200 or not response.getheader("Content-Type", "").lower().startswith(("text/html", "application/xhtml+xml")):
                raise ValueError("The website did not return a readable HTML page.")
            data = bytearray()
            while len(data) <= MAX_HTML_BYTES:
                if time.monotonic() >= deadline:
                    raise ValueError("Website scan timed out.")
                chunk = response.read1(min(65536, MAX_HTML_BYTES + 1 - len(data)))
                if not chunk:
                    break
                data.extend(chunk)
            if len(data) > MAX_HTML_BYTES:
                raise ValueError("The website page exceeds the scan size limit.")
            return data.decode("utf-8", errors="replace"), url
        finally:
            connection.close()
    raise ValueError("The website redirected too many times.")

"""Comprobaciones textuales de URLs sin realizar conexiones de red.

El análisis es deliberadamente local y determinista: examina la estructura de
la URL (esquema, dominio, subdominios, IP, puerto, ruta y consulta) y compara
el dominio con una lista reducida de marcas conocidas y acortadores. No abre
la URL, no resuelve DNS, no sigue redirecciones y no consulta servicios de
reputación.

Los hallazgos son indicadores orientativos, no confirmaciones de malicia. Una
URL desconocida no es automáticamente fraudulenta.
"""

from __future__ import annotations

import ipaddress
import re
from dataclasses import dataclass
from urllib.parse import parse_qsl, urlsplit

from app.schemas.analysis import AnalysisResult, Signal

_URL_PATTERN = re.compile(
    r"(?i)(?:https?://|www\.)[^\s<>\"']+"
)
_TRAILING_PUNCTUATION = ".,;:!?)]}»”’'"
_SUSPICIOUS_ENCODING = re.compile(r"%0[0-9a-f]", re.IGNORECASE)
_RISK_ORDER = {"low": 0, "caution": 1, "high": 2, "critical": 3}

# Dominios oficiales de referencia para detectar imitaciones evidentes.
# La lista es limitada y no sustituye una consulta de reputación.
KNOWN_BRAND_DOMAINS: dict[str, tuple[str, ...]] = {
    "bbva": ("bbva.es", "bbva.com"),
    "santander": ("santander.es", "santander.com"),
    "caixabank": ("caixabank.es", "caixabank.com"),
    "correos": ("correos.es", "correos.com"),
    "agenciatributaria": ("agenciatributaria.gob.es", "agenciatributaria.es"),
    "seguridadsocial": ("seg-social.es", "seguridadsocial.es"),
    "dgt": ("dgt.es",),
    "amazon": ("amazon.es", "amazon.com"),
    "netflix": ("netflix.com",),
    "microsoft": ("microsoft.com",),
    "google": ("google.com", "google.es"),
    "apple": ("apple.com",),
    "paypal": ("paypal.com", "paypal.es"),
    "whatsapp": ("whatsapp.com",),
    "instagram": ("instagram.com",),
    "facebook": ("facebook.com",),
    "mercadolibre": ("mercadolibre.es", "mercadolibre.com"),
    "wallapop": ("wallapop.com",),
    "renfe": ("renfe.com",),
    "endesa": ("endesa.com",),
    "iberdrola": ("iberdrola.es",),
    "movistar": ("movistar.es",),
    "vodafone": ("vodafone.es",),
    "orange": ("orange.es",),
    "bizum": ("bizum.es",),
    "glovo": ("glovoapp.com",),
}

SHORTENER_HOSTS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "cutt.ly",
    "is.gd",
    "buff.ly",
    "rebrand.ly",
    "shorturl.at",
    "rb.gy",
    "s.id",
    "lnkd.in",
    "trib.al",
    "tiny.cc",
    "adf.ly",
    "bit.do",
    "soo.gd",
    "cli.gs",
    "v.gd",
    "qrco.de",
    "bl.ink",
    "short.io",
}

_CONFUSABLE_TRANSLATION = str.maketrans(
    {
        "0": "o",
        "1": "l",
        "3": "e",
        "4": "a",
        "5": "s",
        "7": "t",
        "8": "b",
    }
)


@dataclass(frozen=True, slots=True)
class UrlFinding:
    """Indicador estructural detectado localmente en una URL."""

    name: str
    evidence: str
    explanation: str
    severity: str  # "caution" | "high"


@dataclass(frozen=True, slots=True)
class UrlAnalysis:
    """Resultado del análisis textual local de una URL."""

    url: str
    scheme: str
    hostname: str
    ascii_hostname: str
    port: int | None
    findings: tuple[UrlFinding, ...]
    checks: tuple[str, ...]
    max_severity: str | None


def _truncate(value: str, limit: int = 300) -> str:
    value = value.strip()
    if len(value) <= limit:
        return value
    return value[: limit - 1] + "…"


def _deobfuscate(label: str) -> str:
    normalized = label.casefold().translate(_CONFUSABLE_TRANSLATION)
    return normalized.replace("rn", "m").replace("vv", "w")


def _levenshtein(left: str, right: str) -> int:
    if left == right:
        return 0
    if not left:
        return len(right)
    if not right:
        return len(left)
    previous = list(range(len(right) + 1))
    for i, char_left in enumerate(left, start=1):
        current = [i]
        for j, char_right in enumerate(right, start=1):
            cost = 0 if char_left == char_right else 1
            current.append(
                min(
                    current[j - 1] + 1,
                    previous[j] + 1,
                    previous[j - 1] + cost,
                )
            )
        previous = current
    return previous[-1]


def _label_matches_brand(label: str, brand: str) -> bool:
    normalized_label = re.sub(r"[^a-z0-9]", "", label.casefold())
    normalized_brand = re.sub(r"[^a-z0-9]", "", brand.casefold())
    if not normalized_label or not normalized_brand:
        return False
    deobfuscated = _deobfuscate(normalized_label)
    if normalized_brand in normalized_label or normalized_brand in deobfuscated:
        return True
    if len(normalized_brand) >= 4 and _levenshtein(
        deobfuscated, normalized_brand
    ) <= 1:
        return True
    return False


def extract_urls(text: str, *, limit: int = 20) -> list[str]:
    """Extrae URLs de un texto sin visitarlas ni normalizarlas semánticamente."""
    seen: set[str] = set()
    found: list[str] = []
    for match in _URL_PATTERN.finditer(text):
        candidate = match.group(0).strip().rstrip(_TRAILING_PUNCTUATION)
        if not candidate or candidate.casefold() in seen:
            continue
        seen.add(candidate.casefold())
        found.append(candidate)
        if len(found) >= limit:
            break
    return found


def _is_official_domain(hostname: str) -> bool:
    for domains in KNOWN_BRAND_DOMAINS.values():
        for domain in domains:
            if hostname == domain or hostname.endswith("." + domain):
                return True
    return False


def _is_ip_host(hostname: str) -> tuple[bool, ipaddress.IPv4Address | ipaddress.IPv6Address | None]:
    try:
        address = ipaddress.ip_address(hostname)
        return True, address
    except ValueError:
        return False, None


def _looks_like_brand_imitation(hostname: str) -> tuple[str, str] | None:
    """Devuelve (marca, etiqueta) si el dominio imita una marca conocida."""
    if _is_official_domain(hostname):
        return None
    labels = hostname.split(".")
    for brand in KNOWN_BRAND_DOMAINS:
        for label in labels:
            if _label_matches_brand(label, brand):
                return brand, label
    return None


def analyze_url(url: str) -> UrlAnalysis:
    """Analiza la estructura de una URL ya validada, sin conexiones de red."""
    parts = urlsplit(url)
    scheme = parts.scheme.lower()
    hostname = (parts.hostname or "").lower()
    port = parts.port
    try:
        ascii_hostname = hostname.encode("idna").decode("ascii")
    except UnicodeError:
        ascii_hostname = hostname

    findings: list[UrlFinding] = []
    is_ip, ip_address = _is_ip_host(hostname)

    if scheme == "http":
        findings.append(
            UrlFinding(
                name="Conexión sin cifrar (HTTP)",
                evidence="http://",
                explanation=(
                    "La URL usa HTTP, que no cifra la comunicación. No implica "
                    "fraude por sí solo, pero es un indicio a revisar."
                ),
                severity="caution",
            )
        )

    if parts.username is not None or parts.password is not None or "@" in parts.netloc:
        findings.append(
            UrlFinding(
                name="Arroba o credenciales en la dirección",
                evidence="@ en la autoridad de la URL",
                explanation=(
                    "La parte anterior a la arroba puede ocultar el destino real. "
                    "Comprueba el dominio que aparece después de la arroba."
                ),
                severity="high",
            )
        )

    if is_ip:
        if ip_address is not None and (
            ip_address.is_private
            or ip_address.is_loopback
            or ip_address.is_link_local
            or ip_address.is_reserved
        ):
            findings.append(
                UrlFinding(
                    name="Dirección IP local o interna",
                    evidence=_truncate(hostname),
                    explanation=(
                        "El destino es una dirección IP interna o reservada en "
                        "lugar de un dominio público. Es un indicio relevante."
                    ),
                    severity="high",
                )
            )
        else:
            findings.append(
                UrlFinding(
                    name="Dirección IP en lugar de dominio",
                    evidence=_truncate(hostname),
                    explanation=(
                        "Los servicios legítimos suelen usar un nombre de dominio. "
                        "Una dirección IP puede ocultar el titular del sitio."
                    ),
                    severity="high",
                )
            )
    else:
        labels = hostname.split(".")
        if len(labels) > 5:
            findings.append(
                UrlFinding(
                    name="Demasiados subdominios",
                    evidence=_truncate(hostname),
                    explanation=(
                        "La URL encadena muchos subdominios, lo que puede servir "
                        "para disimular el dominio real."
                    ),
                    severity="caution",
                )
            )

        is_idn = hostname != ascii_hostname or any(
            label.startswith("xn--") for label in ascii_hostname.split(".")
        )
        if is_idn:
            findings.append(
                UrlFinding(
                    name="Dominio con caracteres internacionales o punycode",
                    evidence=_truncate(ascii_hostname),
                    explanation=(
                        "El dominio usa caracteres internacionales o codificación "
                        "punycode, que puede representar letras parecidas a las de "
                        "una marca. Verifica el dominio antes de escribir datos."
                    ),
                    severity="high",
                )
            )

        brand_imitation = _looks_like_brand_imitation(ascii_hostname)
        if brand_imitation is not None:
            brand, _label = brand_imitation
            findings.append(
                UrlFinding(
                    name="Posible suplantación de marca",
                    evidence=_truncate(ascii_hostname),
                    explanation=(
                        f"El dominio contiene o imita el nombre de la marca "
                        f"«{brand}», pero no corresponde a su dominio oficial. "
                        "Puede tratarse de una suplantación; compruébalo por el "
                        "canal oficial."
                    ),
                    severity="high",
                )
            )

        stripped_host = ascii_hostname.removeprefix("www.")
        if stripped_host in SHORTENER_HOSTS:
            findings.append(
                UrlFinding(
                    name="Acortador de URL",
                    evidence=_truncate(stripped_host),
                    explanation=(
                        "El enlace usa un servicio que oculta el destino final. "
                        "No se ha visitado para comprobarlo."
                    ),
                    severity="caution",
                )
            )

    default_port = 80 if scheme == "http" else 443
    if port is not None and port != default_port:
        findings.append(
            UrlFinding(
                name="Puerto inusual",
                evidence=f":{port}",
                explanation=(
                    "La URL usa un puerto distinto del habitual para el esquema. "
                    "No es concluyente, pero conviene revisarlo."
                ),
                severity="caution",
            )
        )

    if "%" in hostname or _SUSPICIOUS_ENCODING.search(url):
        findings.append(
            UrlFinding(
                name="Codificación sospechosa en la URL",
                evidence="secuencia codificada con %",
                explanation=(
                    "La URL incluye caracteres codificados en zonas sensibles o "
                    "controles codificados, lo que puede dificultar ver el destino."
                ),
                severity="caution",
            )
        )

    if len(url) > 300:
        findings.append(
            UrlFinding(
                name="URL muy larga",
                evidence=f"{len(url)} caracteres",
                explanation=(
                    "Una URL muy larga puede ocultar la parte importante de la "
                    "dirección o dificultar su lectura."
                ),
                severity="caution",
            )
        )

    query_items = parse_qsl(parts.query, keep_blank_values=True)
    if len(query_items) > 6 or len(parts.query) > 200:
        findings.append(
            UrlFinding(
                name="Consulta extensa o con muchos parámetros",
                evidence=f"{len(query_items)} parámetros en la consulta",
                explanation=(
                    "La dirección contiene una consulta larga o con muchos "
                    "parámetros; revisa solo el dominio y no escribas datos sin "
                    "verificarlo."
                ),
                severity="caution",
            )
        )

    subdomains = []
    if not is_ip:
        labels = hostname.split(".")
        if len(labels) > 2:
            subdomains = labels[:-2]

    checks = (
        f"Esquema: {scheme}",
        f"Dominio: {_truncate(hostname, 260)}",
        f"Subdominios: {', '.join(subdomains) if subdomains else 'ninguno'}",
        f"Puerto: {port if port is not None else 'predeterminado'}",
        f"Longitud: {len(url)} caracteres",
        f"Ruta: {'presente' if parts.path not in ('', '/') else 'raíz'}",
        f"Consulta: {'presente' if parts.query else 'ninguna'}",
        "La URL no se ha visitado ni se ha consultado su reputación.",
    )

    max_severity = None
    for finding in findings:
        if max_severity is None or _RISK_ORDER[finding.severity] > _RISK_ORDER[max_severity]:
            max_severity = finding.severity

    return UrlAnalysis(
        url=url,
        scheme=scheme,
        hostname=hostname,
        ascii_hostname=ascii_hostname,
        port=port,
        findings=tuple(findings),
        checks=checks,
        max_severity=max_severity,
    )


def build_url_analysis_text(analysis: UrlAnalysis) -> str:
    """Construye el texto que se envía al modelo como dato no confiable."""
    lines = [
        "URL aportada por el usuario para comprobación textual (no visitada):",
        analysis.url,
        "",
        "Datos calculados localmente por el backend:",
        *(f"- {check}" for check in analysis.checks),
    ]
    if analysis.findings:
        lines.append("")
        lines.append("Indicadores estructurales detectados localmente:")
        for finding in analysis.findings:
            lines.append(
                f"- {finding.name}: {finding.evidence}. {finding.explanation}"
            )
    else:
        lines.append("")
        lines.append(
            "No se han detectado indicadores estructurales locales claros. "
            "Esto no demuestra que la URL sea segura."
        )
    return "\n".join(lines)


def merge_local_findings(
    result: AnalysisResult,
    analysis: UrlAnalysis,
) -> AnalysisResult:
    """Incorpora los indicadores locales y aplica un nivel mínimo prudente.

    El modelo interpreta y redacta el resultado, pero un indicador estructural
    objetivo no debe desaparecer si el modelo no lo menciona. Se conserva el
    contrato ``AnalysisResult`` y el máximo de 10 señales.
    """
    signals = list(result.signals)
    existing_names = {signal.name.casefold() for signal in signals}
    for finding in analysis.findings:
        if len(signals) >= 10:
            break
        key = finding.name.casefold()
        if key in existing_names:
            continue
        signals.append(
            Signal(
                name=finding.name,
                evidence=finding.evidence,
                explanation=finding.explanation,
            )
        )
        existing_names.add(key)

    risk_level = result.risk_level.value
    if analysis.max_severity is not None and _RISK_ORDER[analysis.max_severity] > _RISK_ORDER[risk_level]:
        risk_level = analysis.max_severity

    return AnalysisResult.model_validate(
        {
            **result.model_dump(),
            "risk_level": risk_level,
            "signals": [signal.model_dump() for signal in signals],
        }
    )

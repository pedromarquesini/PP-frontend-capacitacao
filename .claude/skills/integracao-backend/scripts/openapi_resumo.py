#!/usr/bin/env python3
"""Resume o Swagger (OpenAPI) do backend do Instagram da CT em Markdown legível.

Fonte do contrato, em ordem:
  1. --arquivo <openapi.json>
  2. <url>/docs/openapi.json do backend rodando (padrão: http://localhost:3333)
  3. o código-fonte: <backend>/src/infra/http/openapi-document.ts, carregado com Node 22+

Exemplos:
  python3 openapi_resumo.py
  python3 openapi_resumo.py --rota /post            # só rotas que contêm "/post"
  python3 openapi_resumo.py --schemas               # inclui components.schemas
  python3 openapi_resumo.py --json > openapi.json   # documento bruto
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

FRONTEND_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_BACKEND = FRONTEND_ROOT.parent / "backend"
SOURCE_FILE = Path("src/infra/http/openapi-document.ts")

# Hook de resolução: o backend importa "./x.js" apontando para "./x.ts".
_HOOK = (
    "export async function resolve(s,c,n){try{return await n(s,c)}catch(e){"
    "if(s.endsWith('.js')&&(s.startsWith('.')||s.startsWith('/')))"
    "return n(s.slice(0,-3)+'.ts',c);throw e}}"
)
_REGISTER = (
    "import{register}from'node:module';"
    "register('data:text/javascript,'+encodeURIComponent(process.env.OPENAPI_HOOK));"
)


def from_url(base_url: str) -> dict | None:
    url = base_url.rstrip("/") + "/docs/openapi.json"
    try:
        with urllib.request.urlopen(url, timeout=3) as response:
            return json.load(response)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ConnectionError):
        return None


def from_source(backend: Path) -> dict | None:
    source = backend / SOURCE_FILE
    if not source.is_file():
        return None
    script = (
        f"import({json.dumps(source.as_uri())})"
        ".then(m=>process.stdout.write(JSON.stringify(m.openApiDocument)))"
    )
    command = [
        "node",
        "--no-warnings",
        "--experimental-transform-types",
        "--import",
        "data:text/javascript," + urllib.parse.quote(_REGISTER),
        "-e",
        script,
    ]
    try:
        result = subprocess.run(
            command,
            cwd=backend,
            env={**os.environ, "OPENAPI_HOOK": _HOOK},
            capture_output=True,
            text=True,
            timeout=60,
        )
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return None
    if result.returncode != 0:
        print(result.stderr.strip()[-800:], file=sys.stderr)
        return None
    return json.loads(result.stdout)


def ref_name(schema: dict) -> str | None:
    ref = schema.get("$ref")
    return ref.rsplit("/", 1)[-1] if ref else None


def describe_type(schema: dict) -> str:
    if not schema:
        return "?"
    name = ref_name(schema)
    if name:
        return name
    kind = schema.get("type", "object")
    if kind == "array":
        return describe_type(schema.get("items", {})) + "[]"
    if kind == "object" and schema.get("properties"):
        fields = ", ".join(f"{k}: {describe_type(v)}" for k, v in schema["properties"].items())
        return "{ " + fields + " }"
    if schema.get("format"):
        kind = f"{kind}({schema['format']})"
    if schema.get("nullable"):
        kind += " | null"
    return kind


def constraints(schema: dict) -> str:
    parts = []
    for key, label in (
        ("minLength", "min"),
        ("maxLength", "max"),
        ("minimum", "≥"),
        ("maximum", "≤"),
        ("pattern", "regex"),
        ("minProperties", "minProps"),
    ):
        if key in schema:
            parts.append(f"{label} {schema[key]}")
    if schema.get("additionalProperties") is False:
        parts.append("sem campos extras")
    return ", ".join(parts)


def describe_fields(schema: dict, indent: str = "    ") -> list[str]:
    name = ref_name(schema)
    if name:
        return [f"{indent}→ {name}"]
    if schema.get("type") == "array":
        return [f"{indent}→ {describe_type(schema)}"]
    required = set(schema.get("required", []))
    lines = []
    for field, spec in schema.get("properties", {}).items():
        flag = "" if field in required else "?"
        extra = constraints(spec)
        note = spec.get("description", "")
        tail = " — ".join(x for x in (extra, note) if x)
        lines.append(f"{indent}- `{field}{flag}`: {describe_type(spec)}" + (f" ({tail})" if tail else ""))
    header = constraints(schema)
    if header:
        lines.insert(0, f"{indent}({header})")
    return lines or [f"{indent}(sem campos)"]


def summarize(doc: dict, route_filter: str | None, with_schemas: bool) -> str:
    info = doc.get("info", {})
    out = [f"# {info.get('title', 'API')} {info.get('version', '')}".strip()]
    if info.get("description"):
        out.append(f"\n> {info['description']}")
    global_security = bool(doc.get("security"))

    for path, operations in doc.get("paths", {}).items():
        if route_filter and route_filter not in path:
            continue
        for method, op in operations.items():
            security = op.get("security", doc.get("security"))
            auth = "JWT" if (security if security is not None else global_security) else "público"
            out.append(f"\n## {method.upper()} {path}  [{auth}]")
            if op.get("summary"):
                out.append(op["summary"])
            if op.get("description"):
                out.append(f"_{op['description']}_")

            params = op.get("parameters", [])
            if params:
                out.append("- Parâmetros:")
                for p in params:
                    spec = p.get("schema", {})
                    flag = "" if p.get("required") else "?"
                    extra = ", ".join(x for x in (constraints(spec), p.get("description", "")) if x)
                    out.append(
                        f"    - {p['in']} `{p['name']}{flag}`: {describe_type(spec)}" + (f" ({extra})" if extra else "")
                    )

            body = op.get("requestBody")
            if body:
                for content_type, content in body.get("content", {}).items():
                    out.append(f"- Corpo `{content_type}`:")
                    out.extend(describe_fields(content.get("schema", {})))

            out.append("- Respostas:")
            for status, response in op.get("responses", {}).items():
                schema = next(iter(response.get("content", {}).values()), {}).get("schema")
                shape = f" → {describe_type(schema)}" if schema else " (sem corpo)"
                out.append(f"    - **{status}**{shape}: {response.get('description', '')}")

    if with_schemas:
        out.append("\n# Schemas")
        for name, schema in doc.get("components", {}).get("schemas", {}).items():
            out.append(f"\n## {name}")
            out.extend(describe_fields(schema, indent=""))
    return "\n".join(out)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--url", default=os.environ.get("API_URL", "http://localhost:3333"))
    parser.add_argument("--backend", type=Path, default=DEFAULT_BACKEND, help="pasta do backend")
    parser.add_argument("--arquivo", type=Path, help="openapi.json já baixado")
    parser.add_argument("--rota", help="filtra rotas que contêm este trecho")
    parser.add_argument("--schemas", action="store_true", help="inclui components.schemas")
    parser.add_argument("--json", action="store_true", help="imprime o documento bruto")
    args = parser.parse_args()

    if args.arquivo:
        doc, origin = json.loads(args.arquivo.read_text()), str(args.arquivo)
    else:
        doc, origin = from_url(args.url), f"{args.url}/docs/openapi.json"
        if doc is None:
            doc, origin = from_source(args.backend), str(args.backend / SOURCE_FILE)
    if doc is None:
        print(
            "Não consegui ler o Swagger: suba o backend (PORT=3333) ou informe --backend/--arquivo.",
            file=sys.stderr,
        )
        return 1

    if args.json:
        print(json.dumps(doc, ensure_ascii=False, indent=2))
    else:
        print(f"<!-- fonte: {origin} -->")
        print(summarize(doc, args.rota, args.schemas))
    return 0


if __name__ == "__main__":
    sys.exit(main())

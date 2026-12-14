"""Under dev:guide, a button on every page that opens the page's markdown in Typora.

Typora registers no URL scheme, so the button posts to a route this hook adds to the dev server, which runs
`open -a Typora` on that page's source file. A built site has neither.
"""

import html
import os
import subprocess
from urllib.parse import parse_qs

ROUTE = "/__typora"
BUTTON = (
    '<button type="button" class="md-content__button md-icon guide-typora" data-src="{src}" '
    'title="Open this page in Typora" aria-label="Open this page in Typora">'
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">'
    '<path d="M10 20H6V4h7v5h5v3.1l2-2V8l-6-6H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h4zm10.2-7c.1 0 .3.1.4.2l1.3 '
    "1.3c.2.2.2.6 0 .8l-1 1-2.1-2.1 1-1c.1-.1.2-.2.4-.2m0 3.9L14.1 23H12v-2.1l6.1-6.1z\"/></svg></button>"
)

_serving = False
_docs = ""


def on_startup(command, **_):
    global _serving
    _serving = command == "serve"


def on_config(config, **_):
    global _docs
    _docs = os.path.realpath(config["docs_dir"])


def on_serve(server, **_):
    app = server.get_app()

    def serve(environ, start_response):
        if environ["PATH_INFO"].endswith(ROUTE) and environ["REQUEST_METHOD"] == "POST":
            src = parse_qs(environ.get("QUERY_STRING", "")).get("src", [""])[0]
            path = os.path.realpath(os.path.join(_docs, src))
            if not (path.startswith(_docs + os.sep) and path.endswith(".md") and os.path.isfile(path)):
                start_response("404 Not Found", [("Content-Type", "text/plain")])
                return [b"no such page"]
            subprocess.run(["open", "-a", "Typora", path], check=False)
            start_response("204 No Content", [])
            return []
        return app(environ, start_response)

    server.set_app(serve)
    return server


def on_post_page(output, page, **_):
    if not _serving:
        return output
    head, sep, body = output.partition('<div class="md-content"')
    button = BUTTON.format(src=html.escape(page.file.src_uri))
    return head + sep + body.replace("<h1", button + "<h1", 1) if sep else output

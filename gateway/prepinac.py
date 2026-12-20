"""Volitelný přepínač jednoho Arduina mezi dvěma gateway (Linux, systemd).

Předpoklady: Node.js, Python 3.10+, přístup k USB a dvě už registrované
gateway s vlastními databázemi v ~/Code/escape-gateway-2. V tomto adresáři
jsou lokálně nainstalované balíčky node-red@4, node-red-node-sqlite,
node-red-dashboard a node-red-node-serialport. Názvy databází viz ROOMS.
Databáze obsahují přihlašovací údaje a nepatří do Gitu.

Ukonči obě hry a ručně spuštěný Node-RED. Z kořene repozitáře spusť:
    python3 gateway/prepinac.py
    systemctl --user daemon-reload
    systemctl --user enable --now escape-prepinac.service
Pro start před přihlášením povol jednou: sudo loginctl enable-linger "$USER"
Je-li dostupných víc zařízení, předej při instalaci cestu k Arduinu
v proměnné prostředí SERIAL_PORT (ideálně /dev/serial/by-id/...).

Panel http://127.0.0.1:1882, dashboardy na portech 1880 a 1881 pod /ui/.
Před spuštěním hry ověř, že příslušná místnost má připojené Arduino.
Cloud může povolit start i bez něj. Během přepnutí nespouštěj hru.
Zastavení a vypnutí autostartu: systemctl --user disable --now escape-prepinac.service
"""

import json, os, re, secrets, shutil, signal, socket, sqlite3, subprocess, sys, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs
from http.client import HTTPSConnection
from html import escape

os.umask(0o077)
HOME = Path.home()
ROOT = HOME / "Code/escape-gateway-2"
DIR = ROOT / "prepinac"
UNIT = HOME / ".config/systemd/user/escape-prepinac.service"
BOARD = None


def board_path():
    explicit = os.environ.get("SERIAL_PORT")
    choices = [Path(explicit)] if explicit else list(Path("/dev/serial/by-id").glob("*Arduino*"))
    if len(choices) != 1 or not choices[0].is_absolute() or not choices[0].is_char_device():
        raise Problem("Připoj Arduino nebo nastav SERIAL_PORT na cestu k sériovému portu.")
    return choices[0]


RED = ROOT / "node_modules/node-red/red.js"
HOST = "escape-room-iot-api.onrender.com"
URL = "https://" + HOST
ADDRESS = "127.0.0.1:1882"
TOK = secrets.token_hex(24)
ROOMS = [
    ("Dračí poklad", 1880, ROOT / "gateway-dragon.sqlite"),
    ("Tajemství alchymisty", 1881, ROOT / "gateway.sqlite"),
]
ACTIVE = DIR / "volba"
PROCS = {}


class Problem(Exception):
    pass


def kv(i, key):
    with sqlite3.connect(ROOMS[i][2].as_uri() + "?mode=ro", uri=True, timeout=2) as c:
        row = c.execute("SELECT value FROM kv WHERE key=?", (key,)).fetchone()
        return json.loads(row[0]) if row else None


def identity(i):
    d = kv(i, "identity") or {}
    if not all(d.get(k) for k in ("token", "roomId", "gatewayId")):
        raise Problem("Chybí registrace pro " + ROOMS[i][0])
    return d


def check_ids():
    a, b = identity(0), identity(1)
    if any(a[k] == b[k] for k in ("roomId", "gatewayId", "token")):
        raise Problem("Databáze nemají dvě odlišné registrace.")


def idle(i, game):
    if game is not None and game.get("state") not in ("ready", "completed", "terminated", "expired"):
        raise Problem(ROOMS[i][0] + " – přepnutí uzamčeno. Zkontroluj probíhající nebo pozastavenou hru.")


def check_games():
    for i in range(2):
        idle(i, kv(i, "game"))
        d = identity(i)
        c = HTTPSConnection(HOST, timeout=6)
        try:
            c.request("GET", "/gateway/getConfig", headers={"Authorization": "Bearer " + d["token"]})
            r = c.getresponse()
            if r.status != 200:
                raise Problem("Cloud neověřil stav obou her. Přepnutí zrušeno.")
            cfg = json.loads(r.read())
        finally:
            c.close()
        if "currentGame" not in cfg or any(cfg.get(k) != d[k] for k in ("gatewayId", "roomId")):
            raise Problem("Nelze ověřit identitu gateway.")
        idle(i, cfg["currentGame"])
    for i in range(2):
        idle(i, kv(i, "game"))


def free(port):
    with socket.socket() as s:
        if s.connect_ex(("127.0.0.1", port)) == 0:
            raise Problem(f"Port {port} je obsazený. Zastav ručně spuštěný Node-RED.")


def install():
    if os.geteuid() == 0:
        raise Problem("Spusť bez sudo.")
    node = shutil.which("node")
    if (
        not node
        or not RED.is_file()
        or not all(re.fullmatch(r"/[A-Za-z0-9._/-]+", s) for s in (str(HOME), node))
    ):
        raise Problem("Zkontroluj instalaci Node.js a Node-RED.")
    if (
        DIR.exists()
        or UNIT.exists()
        or any((UNIT.parent / f"escape-{n}.service").exists() for n in ("dragon", "alchymista"))
    ):
        raise Problem("Existuje přepínač nebo dřívější služby. Nic nepřepisuji.")
    for port in (1880, 1881, 1882):
        free(port)
    check_ids()
    for i in range(2):
        idle(i, kv(i, "game"))
    board = board_path()
    f = json.loads(Path(__file__).with_name("flows.json").read_text())
    nodes = {n["id"]: n for n in f}
    nodes["tab_sim"]["disabled"] = True
    if not (
        nodes["cfg_db"]["db"] == "${GATEWAY_DB}"
        and nodes["cfg_serial"]["serialport"] == "${SERIAL_PORT}"
        and "advanceCombination" in nodes["fn_libinit"]["initialize"]
    ):
        raise Problem("Neočekávaná konfigurace flows.json.")
    # Pouze kopie. Simulátor nemá v žádném profilu aktivní vstupy.
    for n in f:
        if n.get("z") == "tab_sim":
            n["d"] = True
    hw = json.dumps(f, ensure_ascii=False)
    standby = [n for n in f if n["id"] not in ("cfg_serial", "serial_in", "serial_out")]
    if any(n["type"].startswith("serial") for n in standby):
        raise Problem("Neznámý USB uzel.")
    nodes["fn_queue"].update(func="return null;", wires=[[]], finalize="")
    DIR.mkdir(mode=0o700)
    try:
        for i, (_, port, _) in enumerate(ROOMS):
            p = DIR / str(i)
            p.mkdir()
            (p / "node_modules").symlink_to(ROOT / "node_modules", target_is_directory=True)
            (p / "hw.json").write_text(hw)
            (p / "ceka.json").write_text(json.dumps(standby, ensure_ascii=False))
            (p / "settings.js").write_text(
                'module.exports={uiHost:"127.0.0.1",uiPort:'
                + str(port)
                + ",httpAdminRoot:false,editorTheme:{projects:{enabled:false}}};"
            )
        (DIR / "serial").write_text(str(board))
        ACTIVE.write_text("0")
        shutil.copyfile(__file__, DIR / "panel.py")
        UNIT.parent.mkdir(parents=True, exist_ok=True)
        with UNIT.open("x") as out:
            out.write(f"""[Unit]
Description=Escape Room - dve gateway a USB prepinac

[Service]
Type=simple
WorkingDirectory={DIR}
Environment=PATH={Path(node).parent}:/usr/local/bin:/usr/bin:/bin
ExecStart=/usr/bin/python3 {DIR}/panel.py run
Restart=on-failure
RestartSec=10
TimeoutStopSec=40
KillMode=mixed
UMask=0077

[Install]
WantedBy=default.target
""")
    except Exception:
        shutil.rmtree(DIR)
        raise
    print("Připraveno. Výchozí místnost – Dračí poklad. Služba ještě neběží.")


def start(i, active):
    name, port, db = ROOMS[i]
    free(port)
    p = DIR / str(i)
    env = dict(
        os.environ,
        CLOUD_URL=URL,
        GATEWAY_DB=str(db),
        SERIAL_PORT=str(BOARD) if i == active else "",
        REGISTRATION_CODE="",
    )
    flow = "hw.json" if i == active else "ceka.json"
    PROCS[i] = subprocess.Popen(
        [
            "node",
            str(RED),
            "--userDir",
            str(p),
            "--settings",
            str(p / "settings.js"),
            "--port",
            str(port),
            str(p / flow),
        ],
        cwd=p,
        env=env,
    )
    print(name, flow, flush=True)


def stop():
    for p in PROCS.values():
        if p.poll() is None:
            p.terminate()
    for p in PROCS.values():
        try:
            p.wait(timeout=12)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait()
    PROCS.clear()


def usb(i):
    if i not in PROCS or PROCS[i].poll() is not None or not BOARD.exists():
        return False
    try:
        device = os.stat(BOARD).st_rdev
        for fd in Path("/proc", str(PROCS[i].pid), "fd").iterdir():
            try:
                if device and fd.stat().st_rdev == device:
                    return True
            except OSError:
                pass
    except OSError:
        pass
    return False


def launch(a):
    start(a, a)
    start(1 - a, a)


def switch(a, b):
    if not usb(a):
        raise Problem("Arduino není otevřené. Zkontroluj USB a přístup do skupiny dialout.")
    check_games()
    stop()
    try:
        for i in range(2):
            idle(i, kv(i, "game"))
        launch(b)
        for _ in range(75):
            if any(p.poll() is not None for p in PROCS.values()):
                break
            if usb(b) and all(ready(i) for i in range(2)):
                tmp = DIR / "volba.tmp"
                tmp.write_text(str(b))
                tmp.replace(ACTIVE)
                return
            time.sleep(0.2)
        raise Problem("Převzetí USB se nezdařilo. Obnovuji původní místnost.")
    except Exception:
        stop()
        launch(a)
        raise


def ready(i):
    with socket.socket() as sock:
        sock.settimeout(0.3)
        return sock.connect_ex(("127.0.0.1", ROOMS[i][1])) == 0


PAGE = """<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Escape Room · Arduino</title><style>
*{box-sizing:border-box}body{margin:0 auto;padding:7vh 20px;max-width:740px;background:#10131c;color:#f6f7fc;font:16px/1.5 system-ui}
header{color:#aba4ff;letter-spacing:2px;font-size:13px;font-weight:700}h1{font-size:clamp(28px,5vw,39px);margin:8px 0}
article{border:1px solid #393e54;border-radius:16px;padding:22px;margin:18px 0;background:#1a1e2c}
article.active{border-color:#52d3aa}h2{font-size:22px;margin:6px 0}strong{color:#73e8c1}
p,small{color:#c3cade}a{color:#beb8ff}button{border:none;background:#c4beff;color:#151334;font:inherit;font-weight:650;border-radius:10px;padding:11px 18px;cursor:pointer}button:disabled{opacity:.5}
aside{padding:14px;background:#392f20;color:#ffda8b;border-radius:10px}form{margin-top:16px}
</style><header>ESCAPE ROOM &nbsp; / &nbsp; USB</header><h1>Přiřazení Arduina</h1>
<p>Hru spouštěj jen v místnosti s připojeným Arduinem. Při přepínání počkej na obnovení obou gateway.</p>"""


class Panel(BaseHTTPRequestHandler):
    msg = ""

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.headers.get("Host") != ADDRESS or self.path != "/":
            return self.send_error(404)
        a = int(ACTIVE.read_text())
        s = PAGE
        if Panel.msg:
            s += "<aside>" + escape(Panel.msg) + "</aside>"
        for i, (name, port, _) in enumerate(ROOMS):
            status = ("Arduino připojeno" if usb(i) else "Čeká na USB") if i == a else "Bez Arduina"
            s += f'<article class="{"active" if i==a else ""}"><strong>{status}</strong><h2>{name}</h2>'
            s += (
                f'<a target="_blank" rel="noopener" href="http://127.0.0.1:{port}/ui/">Dashboard · {port}</a>'
                if ready(i)
                else "Node-RED se spouští"
            )
            if i != a:
                s += f'<form method="post" action="/switch"><input type="hidden" name="token" value="{TOK}"><input type="hidden" name="dest" value="{i}"><button>Připojit Arduino</button></form>'
            s += "</article>"
        s += '<a href="/">Obnovit stav</a> · <a target="_blank" rel="noopener" href="https://escape-room-iot-web.onrender.com/">Otevřít hru</a><p><small>Panel ověřuje místní USB a porty. Spojení s cloudem a počet zařízení ověř na dashboardu.</small></p>'
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
        )
        self.end_headers()
        self.wfile.write(s.encode())

    def do_POST(self):
        if (
            self.path != "/switch"
            or self.headers.get("Host") != ADDRESS
            or self.headers.get("Origin") != "http://" + ADDRESS
        ):
            return self.send_error(403)
        size = self.headers.get("Content-Length", "")
        if not size.isdigit() or not 0 < int(size) < 512:
            return self.send_error(400)
        form = parse_qs(self.rfile.read(int(size)).decode("ascii", "ignore"))
        a = int(ACTIVE.read_text())
        if form.get("token") != [TOK] or form.get("dest") != [str(1 - a)]:
            return self.send_error(403)
        try:
            switch(a, 1 - a)
            Panel.msg = "Přepnuto. Před startem zkontroluj na dashboardu node1 online a 7 zařízení."
        except Problem as e:
            Panel.msg = str(e)
        except Exception as e:
            print("Chyba při přepnutí:", type(e).__name__, flush=True)
            Panel.msg = "Přepnutí selhalo. Zkontroluj připojení ke cloudu a stav služby."
        self.send_response(303)
        self.send_header("Location", "/")
        self.end_headers()


def run():
    global BOARD
    BOARD = Path((DIR / "serial").read_text())
    check_ids()
    with HTTPServer(("127.0.0.1", 1882), Panel) as server:
        server.timeout = 1
        signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
        try:
            launch(int(ACTIVE.read_text()))
            while True:
                server.handle_request()
                if len(PROCS) != 2 or any(p.poll() is not None for p in PROCS.values()):
                    raise Problem("Node-RED se zastavil. Zkontroluj protokol služby.")
        finally:
            stop()


if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["run"] and Path(__file__).resolve() == DIR / "panel.py":
            run()
        elif len(sys.argv) == 1:
            install()
        else:
            raise Problem("Pro instalaci spusť python3 prepinac.py")
    except Problem as exc:
        sys.exit(str(exc))

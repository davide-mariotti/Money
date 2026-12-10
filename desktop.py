"""Money's window: the page in ui/, shown by WebView2 (through pywebview), asks app.py for each page through the
pywebview bridge, a direct call into Python in this process. No server, no port, no browser: nothing leaves this PC.
  Money.bat (pythonw desktop.py)   from the repo: works on data/
  Money.exe                        data in %LOCALAPPDATA%\\Money, or next to the exe if Money.ini is there (portable)
  either one                       in the folder named by the MONEY_DATA environment variable, if set
"""
import ctypes, os, sys, winreg
from pathlib import Path

VERSION = "0.2.1"
FROZEN = getattr(sys, "frozen", False)
UI = Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) / "ui"
EXE_DIR = Path(sys.executable).parent if FROZEN else Path(__file__).parent


def data_dir():
    if not FROZEN:
        return Path(__file__).parent / "data"
    if (EXE_DIR / "Money.ini").exists():
        return EXE_DIR / "data"
    return Path(os.environ["LOCALAPPDATA"]) / "Money"


DATA = Path(os.environ.setdefault("MONEY_DATA", str(data_dir())))  # money.py reads it at import
if sys.stderr is None:  # windowed exe / pythonw: no console, and a bare print() would crash
    DATA.mkdir(parents=True, exist_ok=True)
    sys.stdout = sys.stderr = open(DATA / "money.log", "w", encoding="utf-8", buffering=1)


class Api:
    """Called by the page as window.pywebview.api.<name>(), each call on its own thread."""

    def init(self):
        import plotly  # its plotly.min.js is the one the page draws with: no copy, no download
        return {"plotly": (Path(plotly.__file__).parent / "package_data" / "plotly.min.js").as_uri(), "version": VERSION}

    def render(self, page, params, values, event, dark):
        import app
        return app.render(page, params, values, event, dark)

    def import_files(self, files):
        import app
        app.import_files(files)


def dark():
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize") as k:
            return winreg.QueryValueEx(k, "AppsUseLightTheme")[0] == 0
    except OSError:
        return False


def dark_title(window):
    """Windows draws a light title bar unless asked: a dark one when the system (and so the page) is dark."""
    try:
        on = ctypes.c_int(1)
        ctypes.windll.dwmapi.DwmSetWindowAttribute(window.native.Handle.ToInt64(), 20, ctypes.byref(on), 4)
    except Exception:
        pass


def main():
    import webview
    # a file:// address: pywebview starts its own little HTTP server for a plain path, not for this
    window = webview.create_window("Money", (UI / "index.html").as_uri(), js_api=Api(), width=1320, height=880,
                                   min_size=(900, 600), background_color="#0f1115" if dark() else "#f5f6f8")
    if dark():
        window.events.before_show += lambda: dark_title(window)

    def ready():
        import app  # pandas and plotly load while the window opens
        app.WINDOW = window

    webview.start(ready, private_mode=True)  # no cookies or cache kept: the page has nothing to remember


if __name__ == "__main__":
    main()

"""Opens canvas.html in the web view that the app uses on Linux, and prints what it measured."""

import pathlib
import sys

import gi

gi.require_version("Gdk", "3.0")
gi.require_version("Gtk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gdk, GLib, Gtk, WebKit2  # noqa: E402

window = Gtk.Window(title="500 shapes", default_width=1280, default_height=820)
view = WebKit2.WebView()
window.add(view)
result = None


def heard(*_):
    global result
    title = view.get_title() or ""
    if title.startswith("result: "):
        result = title.removeprefix("result: ")
        Gtk.main_quit()


view.connect("notify::title", heard)
window.connect("destroy", Gtk.main_quit)
GLib.timeout_add_seconds(90, Gtk.main_quit)
view.load_uri(pathlib.Path(__file__).with_name("canvas.html").resolve().as_uri())
window.show_all()
Gtk.main()
if not result:
    sys.exit("no result within 90 s")
desktop = type(Gdk.Display.get_default()).__name__
version = ".".join(str(n) for n in (WebKit2.get_major_version(), WebKit2.get_minor_version(), WebKit2.get_micro_version()))
print(f"{result} · {desktop} · WebKitGTK {version}")

"""Step to Victory - Windows launcher with automatic updates.
Serves the game folder in a WebView2 window. On start it checks GitHub Releases
for a newer game.zip, downloads it in the background and offers a restart.
"""
import io, json, os, shutil, subprocess, sys, threading, urllib.request, zipfile
import webview

APP = 'StepToVictory'
REPO = 'Cachy243/step-to-victory'
BASE = getattr(sys, '_MEIPASS', os.path.dirname(os.path.abspath(__file__)))
BUNDLED = os.path.join(BASE, 'game')
DATA = os.path.join(os.environ.get('APPDATA', os.path.expanduser('~')), APP)
USERGAME = os.path.join(DATA, 'game')
os.makedirs(DATA, exist_ok=True)


def read_ver(folder):
    try:
        with open(os.path.join(folder, 'version.txt'), encoding='utf-8') as f:
            return tuple(int(x) for x in f.read().strip().lstrip('v').split('.'))
    except Exception:
        return (0,)


def apply_pending():
    # an update downloaded while the game was running is moved into place on the next start
    tmp = os.path.join(DATA, 'game_new')
    if os.path.isfile(os.path.join(tmp, 'index.html')) and read_ver(tmp) > read_ver(USERGAME):
        import time
        for attempt in range(30):  # the previous window may still be closing after "Restart"
            try:
                old = os.path.join(DATA, 'game_old'); shutil.rmtree(old, ignore_errors=True)
                if os.path.isdir(USERGAME): os.rename(USERGAME, old)
                os.rename(tmp, USERGAME); shutil.rmtree(old, ignore_errors=True)
                return
            except Exception as e:
                print('could not apply update yet:', e)
                if os.path.isdir(os.path.join(DATA, 'game_old')) and not os.path.isdir(USERGAME):
                    try: os.rename(os.path.join(DATA, 'game_old'), USERGAME)
                    except Exception: pass
                time.sleep(0.5)


def game_folder():
    if os.path.isfile(os.path.join(USERGAME, 'index.html')) and read_ver(USERGAME) > read_ver(BUNDLED):
        return USERGAME
    return BUNDLED


class Api:
    def __init__(self):
        self._window = None

    def quit(self):
        threading.Timer(0.1, lambda: self._window.destroy()).start()

    def restart(self):
        exe = sys.executable
        args = [exe] if getattr(sys, 'frozen', False) else [exe, os.path.abspath(__file__)]
        self._window.destroy()
        threading.Timer(0.8, lambda: subprocess.Popen(args, close_fds=True)).start()

    def version(self):
        return '.'.join(map(str, read_ver(game_folder())))


def check_update(api):
    try:
        req = urllib.request.Request(f'https://api.github.com/repos/{REPO}/releases/latest',
                                     headers={'User-Agent': APP, 'Accept': 'application/vnd.github+json'})
        with urllib.request.urlopen(req, timeout=8) as r:
            rel = json.load(r)
        tag = rel.get('tag_name', 'v0')
        remote = tuple(int(x) for x in tag.lstrip('v').split('.'))
        current = max(read_ver(USERGAME), read_ver(BUNDLED))
        if remote <= current:
            return
        asset = next((a for a in rel.get('assets', []) if a['name'] == 'game.zip'), None)
        if not asset:
            return
        req = urllib.request.Request(asset['browser_download_url'], headers={'User-Agent': APP})
        with urllib.request.urlopen(req, timeout=120) as r:
            blob = r.read()
        tmp = os.path.join(DATA, 'game_new')
        shutil.rmtree(tmp, ignore_errors=True)
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            z.extractall(tmp)
        if not os.path.isfile(os.path.join(tmp, 'index.html')):
            return
        try:
            old = os.path.join(DATA, 'game_old')
            shutil.rmtree(old, ignore_errors=True)
            if os.path.isdir(USERGAME):
                os.rename(USERGAME, old)
            os.rename(tmp, USERGAME)
            shutil.rmtree(old, ignore_errors=True)
        except OSError:
            pass  # files in use: apply_pending() installs it on the next start
        if api._window:
            api._window.evaluate_js(f'window.stvUpdateReady && window.stvUpdateReady({json.dumps(tag)})')
    except Exception as e:  # offline or rate limited: just play the current version
        print('update check failed:', e)


def main():
    api = Api()
    apply_pending()
    folder = game_folder()
    win = webview.create_window('Step to Victory', url=os.path.join(folder, 'index.html'), js_api=api,
                                width=1600, height=900, min_size=(1024, 640), background_color='#11151B')
    api._window = win
    webview.start(lambda: threading.Thread(target=check_update, args=(api,), daemon=True).start(),
                  http_server=True, private_mode=False, storage_path=os.path.join(DATA, 'webview'))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把本机 SteamPatchLibrary 的补丁数据打包进油猴脚本。

用法：
    python 生成脚本.py                 # 用默认补丁库路径
    python 生成脚本.py --config <目录>  # 指定 config 目录（含 <APPID>.json）

输出同目录的 steam-patch-badge.user.js，把它整段粘进 Tampermonkey 即可。
"""
import argparse
import base64
import hashlib
import re
import gzip
import json
import os
import sys
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE_V4 = os.path.join(HERE, 'userscript.v4.template.js')
ONLINE_RAW = 'https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js'
TEMPLATE = os.path.join(HERE, 'userscript.template.js')
OUTPUT = os.path.join(HERE, 'steam-patch-badge.user.js')


def detect_slim_version():
    """--slim-version auto：沿用现有 4.x 版本号，免得双击 bat 又建出 4.0.0。"""
    candidates = [
        os.path.join(HERE, 'github', 'steam-patch-badge.user.js'),
        OUTPUT,
    ]
    dist = os.path.join(HERE, 'dist')
    try:
        names = [f for f in os.listdir(dist)
                 if re.match(r'steam-patch-badge-4\.\d+\.\d+\.user\.js$', f)]
        names.sort(key=lambda f: tuple(int(x) for x in re.search(r'4\.\d+\.\d+', f).group(0).split('.')),
                   reverse=True)
        candidates.extend(os.path.join(dist, f) for f in names)
    except OSError:
        pass
    for path in candidates:
        try:
            with open(path, encoding='utf-8') as f:
                m = re.search(r'//\s*@version\s+(4\.\d+\.\d+)', f.read(8192))
        except OSError:
            continue
        if m:
            return m.group(1), path
    return '4.0.0', None

STATE_FILE = os.path.join(HERE, 'update_state.json')


def template_sig():
    """脚本本身（模板）的指纹：只有它变了才该跳版本号，补丁数据在线更新，不跳。"""
    try:
        with open(TEMPLATE_V4, 'rb') as f:
            return hashlib.sha1(f.read()).hexdigest()[:16]
    except OSError:
        return ''


def load_state():
    try:
        with open(STATE_FILE, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def save_state(patch):
    state = load_state()
    state.update(patch)
    with open(STATE_FILE, 'w', encoding='utf-8') as f:
        json.dump(state, f, ensure_ascii=False, indent=2)
        f.write('\n')


def _parse_ver(text):
    if not text:
        return None
    m = re.match(r'^\s*v?(\d+)\.(\d+)\.(\d+)\s*$', str(text))
    if not m:
        return None
    return [int(m.group(1)), int(m.group(2)), int(m.group(3))]


def _fmt_ver(parts):
    return '%d.%d.%d' % (parts[0], parts[1], parts[2])


def _bump_patch(ver):
    p = _parse_ver(ver) or [4, 0, 0]
    return _fmt_ver((p[0], p[1], p[2] + 1))


def resolve_slim_version(state, sig, explicit=None):
    """4.x 版本号规则：脚本本身改了才跳；补丁数据是线上拉取的，数据更新不跳号。"""
    if explicit:
        parts = _parse_ver(explicit)
        if parts is None:
            raise ValueError('版本号要写成 4.0.0 这种形式：%s' % explicit)
        return _fmt_ver(parts), '命令行指定'
    base = state.get('slim_version') or detect_slim_version()[0] or '4.0.0'
    prev = state.get('slim_template_sig')
    if prev and sig and prev != sig:
        return _bump_patch(base), '脚本改动，修订号 +1（功能更新请手动指定版本号）'
    if not prev:
        return base, '首次登记脚本指纹，沿用 %s' % base
    return base, '脚本没变，版本不变（数据更新不跳号）'


def _spb_candidates():
    """常见安装位置，按优先级排；找不到就让调用方报错提示。"""
    home = os.path.expanduser('~')
    here = HERE
    return [
        os.path.join(home, 'OneDrive', 'Desktop', 'SteamPatchLibrary', 'config'),
        os.path.join(home, 'Desktop', 'SteamPatchLibrary', 'config'),
        os.path.join(home, 'SteamPatchLibrary', 'config'),
        os.path.join(here, 'SteamPatchLibrary', 'config'),
        os.path.join(os.path.dirname(here), 'SteamPatchLibrary', 'config'),
        r'D:\SteamPatchLibrary\config',
        r'E:\SteamPatchLibrary\config',
    ]


def _spb_looks_like_config(path):
    try:
        return os.path.isdir(path) and any(f.endswith('.json') for f in os.listdir(path))
    except OSError:
        return False


def _spb_find_config():
    for p in _spb_candidates():
        if _spb_looks_like_config(p):
            return p
    return ''

DESC_LIMIT = 200


def resolve_config(explicit=None):
    if explicit:
        return explicit
    env = os.environ.get('SPL_CONFIG_DIR')
    if env and os.path.isdir(env):
        return env
    cfg_file = os.path.join(HERE, 'config.json')
    if os.path.isfile(cfg_file):
        try:
            with open(cfg_file, encoding='utf-8') as f:
                path = json.load(f).get('config_dir')
            if path and os.path.isdir(path):
                return path
        except Exception:
            pass
    found = _spb_find_config()
    return found or ''


def load_games(config_dir):
    games = {}
    counts = {'patches': 0, 'language': 0, 'r18': 0, 'skipped': 0}
    for name in sorted(os.listdir(config_dir)):
        if not name.lower().endswith('.json') or name.startswith('_'):
            continue  # _template.json 等示例文件，别当数据
        path = os.path.join(config_dir, name)
        try:
            with open(path, encoding='utf-8') as f:
                data = json.load(f)
        except Exception:
            counts['skipped'] += 1
            continue
        if not isinstance(data, dict):
            counts['skipped'] += 1
            continue
        appid = str(data.get('appid') or os.path.splitext(name)[0]).strip()
        patches = [p for p in (data.get('patches') or []) if isinstance(p, dict) and p.get('url')]
        if not appid or not patches:
            continue
        rows = []
        for p in patches:
            flags = 0
            if p.get('verified'):
                flags |= 1
            if p.get('needsProxy'):
                flags |= 2
            category = p.get('category') or 'language'
            desc = (p.get('description') or '')[:DESC_LIMIT]
            alts = [u for u in (p.get('altUrls') or []) if isinstance(u, str) and u.startswith('http')]
            rows.append([
                p.get('name') or '汉化补丁',
                category,
                p.get('type') or 'archive',
                p.get('url'),
                p.get('version') or '',
                flags,
                desc,
                alts,
            ])
            counts['patches'] += 1
            if category == 'r18':
                counts['r18'] += 1
            elif category == 'language':
                counts['language'] += 1
        if appid in games and len(games[appid]['p']) >= len(rows):
            continue  # 同一 appid 多份配置，保留补丁更多的
        games[appid] = {'n': data.get('name') or '', 'p': rows}
    return games, counts


def detect_manager_version(config_dir, explicit=None):
    """读管理器版本号，优先级：参数 > 环境变量 > update_state.json > version.txt > 目录名 > exe 版本资源。

    注意：管理器目录里的 README 只是文档，里面的版本号经常是示例或历史值（实测会读错），
    所以只在实在没有别的来源时，才由用户手动用 --manager-version 指定。
    """
    if explicit:
        return explicit.strip().lstrip('vV'), '参数'
    env = os.environ.get('SPL_MANAGER_VERSION')
    if env:
        return env.strip().lstrip('vV'), '环境变量 SPL_MANAGER_VERSION'

    state_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'update_state.json')
    try:
        state = json.load(open(state_path, encoding='utf-8'))
    except Exception:
        state = {}
    cached = (state.get('manager_versions') or {}).get(os.path.abspath(config_dir)) or state.get('manager_version')
    if cached:
        return str(cached).strip().lstrip('vV'), '上次记录'

    root = os.path.dirname(os.path.abspath(config_dir))
    for name in ('version.txt', 'VERSION', '.version', 'version.env'):
        p = os.path.join(root, name)
        if os.path.isfile(p):
            try:
                m = re.search(r'(\d+\.\d+\.\d+)', open(p, encoding='utf-8', errors='ignore').read())
            except Exception:
                m = None
            if m:
                return m.group(1), name

    m = re.search(r'(\d+\.\d+\.\d+)', os.path.basename(root) or '')
    if m:
        return m.group(1), '目录名'

    # Windows 可执行文件的版本资源（有的构建会写，有的全空）
    for exe in os.listdir(root) if os.path.isdir(root) else []:
        if not exe.lower().endswith('.exe'):
            continue
        try:
            import ctypes
            path = os.path.join(root, exe)
            size = ctypes.windll.version.GetFileVersionInfoSizeW(path, None)
            if size:
                buf = ctypes.create_string_buffer(size)
                ctypes.windll.version.GetFileVersionInfoW(path, 0, size, buf)
                r = ctypes.c_void_p()
                ln = ctypes.c_uint()
                if ctypes.windll.version.VerQueryValueW(buf, '\\', ctypes.byref(r), ctypes.byref(ln)):
                    fixed = ctypes.cast(r, ctypes.POINTER(ctypes.c_uint32 * 4)).contents
                    ms, ls = fixed[2], fixed[3]
                    ver = '%d.%d.%d' % (ms >> 16, ms & 0xFFFF, ls >> 16)
                    if ver != '0.0.0':
                        return ver, exe
        except Exception:
            pass

    return '', ''



def _state_path():
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), 'update_state.json')


def _load_state():
    try:
        state = json.load(open(_state_path(), encoding='utf-8'))
        return state if isinstance(state, dict) else {}
    except Exception:
        return {}


def _save_state(state):
    try:
        with open(_state_path(), 'w', encoding='utf-8') as f:
            json.dump(state, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def _fmt_ver(parts):
    """统一成 3.0.5 这种常规写法（不补零）。"""
    major, minor, patch = (list(parts) + [0, 0, 0])[:3]
    return '%d.%d.%d' % (major, minor, patch)


def _parse_ver(text):
    m = re.match(r'^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$', (text or '').strip())
    if not m:
        return None
    return [int(x or 0) for x in m.groups()]


def _bump(ver, level):
    """ver 形如 3.00.02；level=2 进位修订号，level=1 进位次版本号并把修订号归零。"""
    parts = _parse_ver(ver) or [1, 0, 0]
    if level <= 2:
        parts[2] += 1
    else:
        parts[1] += 1
        parts[2] = 0
    return _fmt_ver(parts)


def _ver_delta(old, new):
    """1.2.2 -> 1.2.5 返回 3；跨次版本时按 100 折算，保证单调。"""
    a, b = _parse_ver(old), _parse_ver(new)
    if a is None or b is None:
        return 1
    return (b[1] - a[1]) * 100 + (b[2] - a[2])


def next_script_version(data_hash, explicit=None, manager_version=None):
    """主.次.修订。

    次版本号 = 补丁库数据版本走过的台阶数（按管理器版本增量累加，1.2.2→1.2.5 记 3 次），
    修订号 = 同一份数据下调界面/修 bug 的次数。
    """
    if explicit:
        parts = _parse_ver(explicit)
        if parts is None:
            raise ValueError('版本号要写成 3.0.5 这种形式：%s' % explicit)
        ver = _fmt_ver(parts)
        state = _load_state()
        state['script_version'] = ver
        state['data_hash'] = data_hash
        if manager_version:
            state['manager_version'] = manager_version
        _save_state(state)
        return ver

    state = _load_state()
    prev = state.get('script_version')
    prev_hash = state.get('data_hash')
    prev_mgr = state.get('manager_version')
    if not prev:
        ver = '1.0.0'
    elif manager_version and prev_mgr and manager_version != prev_mgr:
        delta = max(1, _ver_delta(prev_mgr, manager_version))
        major, minor, _ = _parse_ver(prev)
        ver = _fmt_ver((major, minor + delta, 0))
    elif prev_hash and prev_hash != data_hash:
        ver = _bump(prev, 1)   # 同版本补丁库内容变了：修订号 +1
    else:
        ver = prev             # 数据和脚本都没变：版本不动
    state['script_version'] = ver
    state['data_hash'] = data_hash
    if manager_version:
        state['manager_version'] = manager_version
    _save_state(state)
    return ver


ICON_URL = 'https://lanlanLZ.github.io/steam-patch-badge/docs/logo/icon-128.png'
ICON_PNG = os.path.join(HERE, 'docs', 'logo', 'icon-96.png')


def icon_data_uri():
    """把图标内嵌成 data URI：Tampermonkey 取图标时不走网络，国内网络也不会拉不到。"""
    try:
        with open(ICON_PNG, 'rb') as f:
            b = f.read()
    except OSError:
        return None
    if len(b) < 100:
        return None
    return 'data:image/png;base64,' + base64.b64encode(b).decode('ascii')


def build(config_dir, out, version=None, manager_version=None, download_url=None):
    """读取补丁库并写出 user.js，返回统计信息（供一键更新器复用）。"""
    if not os.path.isdir(config_dir):
        raise FileNotFoundError('找不到补丁库目录：%s' % config_dir)
    if not os.path.isfile(TEMPLATE):
        raise FileNotFoundError('缺少模板文件 userscript.template.js')

    games, counts = load_games(config_dir)
    if not games:
        raise ValueError('%s 里没有读到任何带下载地址的补丁。' % config_dir)

    manager, manager_src = detect_manager_version(config_dir, manager_version)

    now = datetime.now().astimezone()
    payload = {
        'meta': {
            'manager': manager,
            'built': now.isoformat(timespec='seconds'),
            'games': len(games),
            'patches': counts['patches'],
            'language': counts['language'],
            'r18': counts['r18'],
        },
        'games': games,
    }
    # 指纹不包含构建时间：同样的补丁库数据，重复构建 hash 也一致，版本号不会乱跳
    sig_src = json.dumps({'meta': {k: v for k, v in payload['meta'].items() if k != 'built'},
                          'games': games}, ensure_ascii=False, sort_keys=True,
                         separators=(',', ':')).encode('utf-8')
    payload['meta']['hash'] = hashlib.sha256(sig_src).hexdigest()[:8]
    raw = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    packed = base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode('ascii')

    with open(TEMPLATE, encoding='utf-8') as f:
        template = f.read()
    if '__SPB_DATA__' not in template:
        raise ValueError('模板里找不到 __SPB_DATA__ 占位符。')
    # 把 base64 切成短行再拼起来：整份脚本没有超长行，便于在 Greasy Fork 上阅读和审查
    wrapped = "'\n    + '".join(packed[i:i + 100] for i in range(0, len(packed), 100))
    script = template.replace('__SPB_DATA__', wrapped, 1)

    ver = next_script_version(payload['meta']['hash'], version, manager)  # 用识别到的管理器版本
    script = re.sub(r'(//\s*@version\s+).*', lambda m: m.group(1) + ver, script, count=1)
    # Tampermonkey 对 data URI 的 @icon 支持不稳；jsDelivr 本机不可达，改用 GitHub Pages 直链
    script = re.sub(r'(//\s*@icon\s+).*', lambda m: m.group(1) + ICON_URL, script, count=1)
    if download_url and '@downloadURL' not in script:
        url = download_url.strip()
        script = script.replace(
            '// @version',
            '// @version', 1)
        script = re.sub(
            r'(//\s*@version\s+[^\n]*\n)',
            lambda m: m.group(1)
            + '// @downloadURL   ' + url + '\n'
            + '// @updateURL     ' + url + '\n',
            script, count=1)

    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(script)

    return {
        'config_dir': config_dir,
        'out': out,
        'version': ver,
        'manager': manager,
        'manager_src': manager_src,
        'games': len(games),
        'patches': counts['patches'],
        'language': counts['language'],
        'r18': counts['r18'],
        'packed_kb': len(packed) / 1024.0,
        'size_kb': len(script.encode('utf-8')) / 1024.0,
    }


def slim_index(games):
    """4.x 精简索引：appid -> [名, 补丁数, R18 数, 其他数]，外加内容指纹（不含时间戳，供判断数据变没变）。"""
    slim = {}
    for aid, g in games.items():
        rows = g.get('p') or []
        r18 = sum(1 for r in rows if len(r) > 1 and r[1] == 'r18')
        other = sum(1 for r in rows if len(r) > 1 and r[1] not in ('language', 'r18'))
        slim[str(aid)] = [g.get('n') or ('APPID %s' % aid), len(rows), r18, other]
    sig = hashlib.sha1(
        json.dumps(slim, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    ).hexdigest()[:12]
    return slim, sig


def build_slim(config_dir, out, version='4.0.0', manager_version=None, download_url=None,
               games=None, counts=None):
    """4.x：只把「appid -> [名, 总数, R18 数, 其他数]」压进脚本，其余详情在线读 data/。

    games/counts 可由调用方传入（一键更新.py 已经读过一次），避免重复解析 2700+ 个 json。
    """
    if not os.path.isdir(config_dir):
        raise FileNotFoundError('找不到补丁库目录：%s' % config_dir)
    if not os.path.isfile(TEMPLATE_V4):
        raise FileNotFoundError('缺少模板文件 userscript.v4.template.js')

    if games is None or counts is None:
        games, counts = load_games(config_dir)
    if not games:
        raise ValueError('%s 里没有读到任何带下载地址的补丁。' % config_dir)

    manager, manager_src = detect_manager_version(config_dir, manager_version)
    rev = 1
    meta_path = os.path.join(HERE, 'data', 'meta.json')
    if os.path.isfile(meta_path):
        try:
            with open(meta_path, encoding='utf-8') as f:
                rev = int(json.load(f).get('rev') or 1)
        except Exception:
            rev = 1

    slim, data_sig = slim_index(games)

    now = datetime.now().astimezone()
    payload = {
        'meta': {
            'upstream': manager,
            'rev': rev,
            'built': now.isoformat(timespec='seconds'),
            'games': len(games),
            'patches': counts['patches'],
            'language': counts['language'],
            'r18': counts['r18'],
        },
        'games': slim,
    }
    raw = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    packed = base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode('ascii')

    with open(TEMPLATE_V4, encoding='utf-8') as f:
        template = f.read()
    if '__SPB_DATA__' not in template:
        raise ValueError('v4 模板里找不到 __SPB_DATA__ 占位符。')
    wrapped = "'\n    + '".join(packed[i:i + 100] for i in range(0, len(packed), 100))
    script = template.replace('__SPB_DATA__', wrapped, 1)
    script = re.sub(r'(//\s*@version\s+).*', lambda m: m.group(1) + version, script, count=1)
    # Tampermonkey 对 data URI 的 @icon 支持不稳；jsDelivr 本机不可达，改用 GitHub Pages 直链
    script = re.sub(r'(//\s*@icon\s+).*', lambda m: m.group(1) + ICON_URL, script, count=1)
    url = (download_url or ONLINE_RAW).strip()
    if url:
        extra = '// @downloadURL  %s\n// @updateURL    %s\n' % (url, url)
        script = re.sub(r'(//\s*@name\s+[^\n]*\n)', lambda m: m.group(1) + extra, script, count=1)

    out = out or os.path.join(HERE, 'dist', 'steam-patch-badge-%s.user.js' % version)
    _out_dir = os.path.dirname(out)
    if _out_dir:
        os.makedirs(_out_dir, exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(script)
    return {
        'config_dir': config_dir, 'manager': manager, 'manager_src': manager_src,
        'games': len(games), 'patches': counts['patches'],
        'language': counts['language'], 'r18': counts['r18'],
        'packed_kb': len(packed) / 1024, 'version': version,
        'out': out, 'size_kb': os.path.getsize(out) / 1024, 'rev': rev,
        'sig': data_sig,
    }

def remember_manager_version(config_dir, version):
    """把手动指定的版本号记进 update_state.json，下次自动复用。"""
    state_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'update_state.json')
    try:
        state = json.load(open(state_path, encoding='utf-8'))
        if not isinstance(state, dict):
            state = {}
    except Exception:
        state = {}
    versions = state.get('manager_versions') or {}
    versions[os.path.abspath(config_dir)] = version.strip().lstrip('vV')
    state['manager_versions'] = versions
    try:
        with open(state_path, 'w', encoding='utf-8') as f:
            json.dump(state, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--config', help='补丁库 config 目录')
    ap.add_argument('--out', default=OUTPUT, help='输出脚本路径')
    ap.add_argument('--manager-version', help='手动指定 SteamPatchLibrary 版本号，例如 1.2.0')
    ap.add_argument('--version', help='手动指定脚本版本号，例如 3.0.5（默认自动进版本号）')
    ap.add_argument('--download-url', help='写入 @downloadURL/@updateURL，例如 GitHub raw 地址')
    ap.add_argument('--slim', action='store_true', help='构建 4.x 精简索引版（详情在线读 data/）')
    ap.add_argument('--slim-version', default='4.0.0',
                    help='4.x 版本号，默认 4.0.0；auto = 沿用现有脚本里的版本')
    args = ap.parse_args()

    config_dir = resolve_config(args.config)
    if not _spb_looks_like_config(config_dir):
        print('找不到补丁库的 config 目录。', file=sys.stderr)
        print('  用 --config 指向它，或设置环境变量 SPL_CONFIG_DIR，', file=sys.stderr)
        print('  例如：set SPL_CONFIG_DIR=C:\\Users\\you\\Desktop\\SteamPatchLibrary\\config', file=sys.stderr)
        return 2
    try:
        if getattr(args, 'slim', False):
            ver_why = ''
            slim_version = args.slim_version
            if slim_version == 'auto':
                slim_version, ver_why = resolve_slim_version(load_state(), template_sig())
            info = build_slim(config_dir, args.out if args.out != OUTPUT else None,
                              version=slim_version,
                              manager_version=args.manager_version,
                              download_url=args.download_url)
            print('补丁库目录 : %s' % info['config_dir'])
            print('管理器版本 : %s' % (info['manager'] or '未标注'))
            print('游戏数量   : %d 款' % info['games'])
            print('补丁条目   : %d 条（汉化 %d / R18 %d）' % (info['patches'], info['language'], info['r18']))
            print('索引体积   : %.0f KB（gzip base64）' % info['packed_kb'])
            save_state({'slim_version': info['version'],
                        'slim_template_sig': template_sig()})
            note = ('（%s）' % ver_why) if ver_why else ''
            print('脚本版本   : %s（数据 r%d）%s' % (info['version'], info['rev'], note))
            print('已生成     : %s（%.0f KB）' % (info['out'], info['size_kb']))
            return 0
        info = build(config_dir, args.out, version=args.version,
                     manager_version=args.manager_version,
                     download_url=getattr(args, 'download_url', None))
    except (FileNotFoundError, ValueError) as exc:
        print('[错误] %s' % exc)
        if 'config' in str(exc) or '补丁库' in str(exc):
            print('       用 --config 指到 SteamPatchLibrary 的 config 文件夹。')
        return 2

    print('补丁库目录 : %s' % info['config_dir'])
    src = info.get('manager_src') or ''
    print('管理器版本 : %s%s' % (info.get('manager') or '未标注', ('（识别自 %s）' % src) if src else ''))
    print('游戏数量   : %d 款' % info['games'])
    print('补丁条目   : %d 条（汉化 %d / R18 %d）' % (info['patches'], info['language'], info['r18']))
    print('数据体积   : %.0f KB' % info['packed_kb'])
    print('脚本版本   : %s' % info['version'])
    print('已生成     : %s（%.0f KB）' % (info['out'], info['size_kb']))
    if args.manager_version:
        remember_manager_version(config_dir, args.manager_version)
    print('')
    if getattr(args, 'download_url', None):
        print('安装/更新地址：%s' % args.download_url)
    print('下一步：把生成的 user.js 交给 Tampermonkey 安装（或走一键更新.bat）。')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(1)

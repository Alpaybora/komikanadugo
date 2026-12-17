"""ITMS-90725. Eşikleri kur.js, yerli.json'dan üretir."""
import os
import plistlib
import re
import subprocess
import sys
from pathlib import Path

XCODE, SDK = 27, 27  # yerli.json


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_sdk(name):
    version = re.fullmatch(r"iphoneos(\d+)(?:\.\d+)*", name)
    require(version and int(version[1]) >= SDK, f"iOS SDK {SDK}+ gerekli. Bulunan: {name}")


def active():
    # xcrun ve xcodebuild, sonraki adımların kullanacağı aynı geliştirici dizinini okur.
    dev = os.environ.get("DEVELOPER_DIR") or subprocess.check_output(
        ["xcode-select", "-p"], text=True).strip()
    require(dev and "\n" not in dev and "\r" not in dev, "DEVELOPER_DIR geçersiz")
    os.environ["DEVELOPER_DIR"] = dev
    version = subprocess.check_output(["xcodebuild", "-version"], text=True)
    match = re.match(r"Xcode (\d+)(?:\.|\s|$)", version)
    require(match and int(match[1]) >= XCODE, f"Xcode {XCODE}+ gerekli. {version.strip()}")
    sdk = subprocess.check_output(["xcrun", "--sdk", "iphoneos", "--show-sdk-version"], text=True).strip()
    check_sdk("iphoneos" + sdk)
    if os.getenv("GITHUB_ENV"):
        with open(os.environ["GITHUB_ENV"], "a") as out:
            print("DEVELOPER_DIR=" + dev, file=out)
    print(version.strip(), "iOS SDK", sdk)


def archive(root):
    apps = list((root / "Products/Applications").glob("*.app"))
    require(len(apps) == 1, "Arşivde tek bir ana uygulama bekleniyor")
    app = apps[0]
    for target in [app, *app.glob("PlugIns/*.appex"), *app.glob("AppClips/*.app")]:
        with (target / "Info.plist").open("rb") as src:
            info = plistlib.load(src)
        sdk = str(info.get("DTSDKName", ""))
        check_sdk(sdk)
        xcode = str(info.get("DTXcode", ""))
        require(xcode.isdecimal() and int(xcode) // 100 >= XCODE,
                f"{target.name} DTXcode={xcode}, Xcode {XCODE}+ gerekli")
        print(target.name, sdk, "DTXcode", xcode)


if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["--active"]:
            active()
        elif len(sys.argv) == 3 and sys.argv[1] == "--archive":
            archive(Path(sys.argv[2]))
        else:
            raise ValueError("--active veya --archive <yol> gerekli")
    except (ValueError, OSError, subprocess.CalledProcessError, plistlib.InvalidFileException) as error:
        sys.exit(f"::error::ITMS-90725 · {error}")

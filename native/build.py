#!/usr/bin/env python3
"""Build the standalone x64 EXE on x86-64 Linux with Python 3.9+, GCC and GNU binutils."""
import os
import re
import subprocess
import tempfile
import zlib
from xml.etree import ElementTree
from pathlib import Path
from struct import pack

CFLAGS = """-Os -mabi=ms -mno-red-zone -ffreestanding -fno-asynchronous-unwind-tables
    -fno-stack-protector -fshort-wchar -fno-ident -fpie -fno-builtin
    -Wframe-larger-than=3000 -maccumulate-outgoing-args""".split()
LD = ["ld", "-mi386pep", "--no-insert-timestamp", "--fatal-warnings"]


def run(*args, stdin=None):
    return subprocess.run(args, text=True, check=True, input=stdin,
                          stdout=subprocess.PIPE).stdout


def import_libraries(directory, listing):
    # A DEF file determines the DLL name and its exports. The linker needs a
    # definition for each export to produce an import archive. Throw away all
    # dummy DLLs. Only the archive's import thunks enter the executable.
    libraries = {}
    for line in listing.read_text(encoding="utf-8-sig").splitlines():
        fields = line.partition("#")[0].split()
        if not fields:
            continue
        dll, *names = fields
        dll = dll.lower().removesuffix(".dll")
        if not names or not re.fullmatch(r"[a-z0-9_-]+", dll) or any(
                not re.fullmatch(r"[A-Za-z_]\w*", name) for name in names):
            raise SystemExit(f"Invalid import line: {line}")
        libraries.setdefault(dll, set()).update(names)

    undefined = {line.split()[-1] for line in run("nm", "-u", "build/main.elf").splitlines()}
    missing = undefined.difference(*libraries.values())
    if missing:
        raise SystemExit(f"Unresolved symbols: {', '.join(sorted(missing))}")

    archives, imports = [], {}
    for dll, exports in sorted(libraries.items()):
        names = sorted(exports & undefined)
        if not names:
            continue
        if imports.keys() & set(names):
            raise SystemExit(f"Ambiguous imports for {dll}: {sorted(imports.keys() & set(names))}")
        imports.update(dict.fromkeys(names, dll))
        definition = directory / (dll + ".def")
        archive = directory / (dll + ".lib")
        definition.write_text(f"LIBRARY {dll.upper()}.dll\nEXPORTS\n" + "\n".join(names) + "\n")
        stub = ".text\n" + "".join(f".globl {s}\n{s}: ret\n" for s in names)
        run("as", "--64", "-o", directory / "stub.elf", stdin=stub)
        run("objcopy", "-j", ".text", "-O", "pe-x86-64", directory / "stub.elf", directory / "stub.o")
        run(*LD, "--dll", "--out-implib", archive, definition, directory / "stub.o",
            "-o", directory / "stub.dll")
        archives.append(archive)
    return archives, imports


def icon(size):
    # Supersample the crystal and its rounded tile in a 100-unit square.
    scale = 4 if size < 128 else 2
    n = size * scale
    pixels = []
    for j in range(n):
        row = []
        y = (j + 0.5) * 100 / n
        for i in range(n):
            x = (i + 0.5) * 100 / n
            d = max(0, abs(x - 50) - 27)**2 + max(0, abs(y - 50) - 27)**2
            tone = int((100 - y) / 6)
            bg = (7, 24 + tone, 31 + tone)
            row.append(None if d > 22**2 else (42, 102, 101) if d > 20**2 else bg)
        pixels.append(row)

    # Fill one horizontal span between the two edge intersections.
    def facet(rgb, *points):
        color = tuple(bytes.fromhex(rgb))
        for j, row in enumerate(pixels):
            y = (j + 0.5) * 100 / n
            span = [round(n / 100 * (x + (y - v) * (u - x) / (w - v)))
                    for (x, v), (u, w) in zip(points, points[1:] + points[:1])
                    if min(v, w) <= y < max(v, w)]
            if span:
                a, b = sorted(span)
                row[a:b] = [color] * (b - a)

    top, left, right, base = (50, 11), (20, 39), (80, 39), (50, 89)
    a, b, c, d = (37, 33), (63, 33), (40, 66), (60, 66)
    facet("caffed", top, left, a)
    facet("85ffcf", top, a, b)
    facet("4fe2b8", top, b, right)
    facet("49e7c3", left, a, c)
    facet("b5ffe1", a, b, c)
    facet("68f3c9", b, c, d)
    facet("1eae99", b, d, right)
    facet("20bca5", left, c, base)
    facet("4ae2b8", c, d, base)
    facet("128279", right, d, base)
    facet("f1fff0", (77, 11), (79, 18), (86, 20), (79, 22), (77, 29),
          (75, 22), (68, 20), (75, 18))

    raw = bytearray()
    for y in range(0, n, scale):
        raw.append(0)  # PNG filter type
        for x in range(0, n, scale):
            samples = [p for row in pixels[y:y+scale] for p in row[x:x+scale] if p]
            if samples:
                raw.extend(round(sum(c) / len(c)) for c in zip(*samples))
                raw.append(round(len(samples) * 255 / scale**2))
            else:
                raw.extend(bytes(4))

    def chunk(name, body):
        return pack(">I", len(body)) + name + body + pack(">I", zlib.crc32(name + body))

    header = pack(">2I5B", size, size, 8, 6, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def version_info(manifest):
    """Build the Windows Details tab from the manifest's four-part version."""
    identity = ElementTree.fromstring(manifest).find("{urn:schemas-microsoft-com:asm.v1}assemblyIdentity")
    version = identity.attrib["version"]
    major, minor, patch, build = map(int, version.split("."))
    assert all(0 <= v <= 65535 for v in (major, minor, patch, build))
    product = f"{major}.{minor}" + (f".{patch}" if patch else "")
    if f"const version='v{product}'" not in Path("../web/updates.js").read_text():
        raise SystemExit("Windows and desktop release versions differ.")

    def wide(text):
        return (text + "\0").encode("utf-16le")

    def pad(data):
        return data + bytes(-len(data) % 4)

    def block(key, value=b"", children=(), binary=False):
        # Offsets are DWORD-aligned. Text lengths are measured in UTF-16
        # code units including the terminator, binary lengths in bytes.
        length = len(value) if binary else len(value) // 2
        data = pad(pack("<3H", 0, length, int(not binary)) + wide(key)) + value
        for child in children:
            data = pad(data) + child
        return pack("<H", len(data)) + data[2:]

    hi = major << 16 | minor
    lo = patch << 16 | build
    fixed = pack("<13I", 0xFEEF04BD, 0x10000, hi, lo, hi, patch << 16,
                 0x3F, 0, 0x40004, 1, 0, 0, 0)
    names = {"FileDescription": "Kambingan Ledger Desktop", "FileVersion": version,
             "InternalName": "KambinganLedger", "OriginalFilename": "KambinganLedger.exe",
             "ProductName": "Kambingan Ledger", "ProductVersion": product}
    strings = block("040904B0", children=[block(k, wide(v)) for k, v in names.items()])
    translation = block("Translation", pack("<2H", 0x0409, 1200), binary=True)
    return block("VS_VERSION_INFO", fixed, [block("StringFileInfo", children=[strings]),
                                           block("VarFileInfo", children=[translation])], binary=True)


def resources(directory):
    # PE resource tree: type -> resource ID -> language -> IMAGE_RESOURCE_DATA_ENTRY.
    sizes = [16, 24, 32, 48, 64, 128, 256]
    icons = {i: icon(s) for i, s in enumerate(sizes, 1)}
    group = pack("<3H", 0, 1, len(icons))
    for index, size in enumerate(sizes, 1):
        group += pack("<4B2HIH", size % 256, size % 256, 0, 0, 1, 32, len(icons[index]), index)
    manifest = Path("companion.manifest").read_bytes()
    tree = {3: icons, 14: {1: group}, 16: {1: version_info(manifest)}, 24: {1: manifest}}
    # Even a completely RIP-relative program needs a base relocation table
    # for ASLR. Keep an absolute entry-point pointer in read-only data.
    lines = ['.section .rdata,"a"', '.balign 8', '.quad start',
             '.section .rsrc,"a"', '.globl rsrc_start', 'rsrc_start:']

    def table(label, entries, leaf=False):
        lines.extend([f"{label}:", ".zero 12", f".short 0, {len(entries)}"])
        for index, child in entries.items():
            flag = 0 if leaf else 0x80000000
            lines.append(f".long {index}, {flag} + {child} - rsrc_start")

    table("root", {t: f"type_{t}" for t in tree})
    for t, items in tree.items():
        table(f"type_{t}", {i: f"lang_{t}_{i}" for i in items})
    leaves = {f"{t}_{i}": data for t, items in tree.items() for i, data in items.items()}
    for key in leaves:
        table(f"lang_{key}", {0x409: f"entry_{key}"}, leaf=True)
    for key, data in leaves.items():
        lines.append(f"entry_{key}: .long rsrc_rva + (data_{key} - rsrc_start), {len(data)}, 0, 0")
    for key, data in leaves.items():
        path = directory / key
        path.write_bytes(data)
        lines.extend([f'data_{key}: .incbin "{path}"', ".balign 4"])
    obj = directory / "resources.elf"
    run("as", "--64", "-o", obj, stdin="\n".join(lines) + "\n")
    return obj, len(leaves)


def verify(exe, imports, count):
    report = run("objdump", "-fph", exe)
    required = ["pei-x86-64", "(Windows GUI)", "HIGH_ENTROPY_VA", "DYNAMIC_BASE", "NX_COMPAT",
                ".text", ".idata", ".rsrc", ".reloc"]
    if any(token not in report for token in required) or "Corrupt" in report:
        raise SystemExit("Unexpected PE headers or resource data. Inspect with objdump -ph.")
    if report.count("Leaf:") != count:
        raise SystemExit("Incomplete resource directory.")
    entry = int(re.search(r"start address (0x[0-9a-f]+)", report)[1], 16)
    text = re.search(r"\s\.text\s+([0-9a-f]+)\s+([0-9a-f]+)", report)
    size, address = (int(s, 16) for s in text.groups())
    if not address <= entry < address + size:
        raise SystemExit("Entry point outside .text.")
    records = run("objdump", "-r", "build/main.elf")
    if report.count(" DIR64") != records.count("R_X86_64_64") + 1:
        raise SystemExit("Missing PE base relocation.")
    found = {}
    for block in report.split("DLL Name: ")[1:]:
        dll = block.splitlines()[0].strip().lower().removesuffix(".dll")
        for line in block.splitlines()[2:]:
            if not line.strip():
                break
            found[line.split()[-1]] = dll
    if found != imports:
        raise SystemExit(f"Unexpected DLL imports: {sorted(found.items() ^ imports.items())}")


def main():
    os.chdir(Path(__file__).resolve().parent)
    os.environ["LC_ALL"] = "C"
    Path("build").mkdir(exist_ok=True)
    Path("build/all.imports").write_text("\n".join(p.read_text() for p in [Path("imports.txt"),*sorted(Path(".").glob("*.imports"))]))
    run("gcc", *CFLAGS, "-c", "main.c", "-o", "build/main.elf")
    with tempfile.TemporaryDirectory(dir="build") as tmp:
        directory = Path(tmp)
        libraries, imports = import_libraries(directory, Path("build/all.imports"))
        obj, count = resources(directory)
        target = Path("build/KambinganLedger.exe")
        exe = directory / target.name
        # GNU ld resolves ELF64 PC-relative addends correctly during the
        # final PE link. Converting main.elf via objcopy would lose them.
        run(*LD, "--subsystem", "windows:6.0", "--major-os-version", "6",
            "--dynamicbase", "--high-entropy-va", "--nxcompat", "--enable-reloc-section",
            "--disable-auto-import", "--disable-runtime-pseudo-reloc", "--strip-all",
            "--defsym", "rsrc_rva=rsrc_start-__image_base__", "-e", "start",
            "build/main.elf", obj, *libraries, "-o", exe)
        verify(exe, imports, count)
        exe.replace(target)
    print(f"Built {target} ({target.stat().st_size:,} bytes, {len(imports)} imports).")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""强制 IPv4 的 Edge 神经语音生成器。依赖: pip install edge-tts。"""
import argparse
import asyncio
import socket
import sys

_orig_getaddrinfo = socket.getaddrinfo


def ipv4_only(host, port, family=0, type=0, proto=0, flags=0):
    return _orig_getaddrinfo(host, port, socket.AF_INET, type, proto, flags)


socket.getaddrinfo = ipv4_only
import edge_tts  # noqa: E402


async def synthesize(args):
    comm = edge_tts.Communicate(args.text, args.voice, rate=args.rate, pitch=args.pitch, volume=args.volume)
    await asyncio.wait_for(comm.save(args.out), timeout=args.timeout)
    return args.out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--text', required=True)
    parser.add_argument('--voice', default='zh-CN-XiaoxiaoNeural')
    parser.add_argument('--out', required=True)
    parser.add_argument('--rate', default='+0%')
    parser.add_argument('--pitch', default='+0Hz')
    parser.add_argument('--volume', default='+0%')
    parser.add_argument('--timeout', type=float, default=18)
    parser.add_argument('--retries', type=int, default=3)
    args = parser.parse_args()
    last = None
    for attempt in range(1, args.retries + 1):
        try:
            print(asyncio.run(synthesize(args)))
            return
        except Exception as exc:  # Edge 服务偶发提前 turn.end，可重试
            last = exc
            print(f'retry {attempt}: {exc}', file=sys.stderr)
            import time
            time.sleep(0.8 * attempt)
    raise SystemExit(f'edge-tts failed: {last}')


if __name__ == '__main__':
    main()

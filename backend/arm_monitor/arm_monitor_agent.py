import json
import os
import platform
import shutil
import time
from datetime import datetime


def read_cpu_times():
    with open("/proc/stat", "r") as file:
        for line in file:
            if line.startswith("cpu "):
                values = list(map(int, line.split()[1:]))
                idle = values[3] + values[4]
                total = sum(values)
                return total, idle

    raise RuntimeError("CPU information unavailable")


def get_cpu_usage():
    total1, idle1 = read_cpu_times()
    time.sleep(0.5)
    total2, idle2 = read_cpu_times()

    total_delta = total2 - total1
    idle_delta = idle2 - idle1

    if total_delta <= 0:
        return 0.0

    return round(
        100 * (total_delta - idle_delta) / total_delta, 2
    )


def get_memory():
    values = {}

    with open("/proc/meminfo", "r") as file:
        for line in file:
            key, value = line.split(":", 1)
            values[key] = int(value.strip().split()[0]) * 1024

    total = values["MemTotal"]
    available = values.get("MemAvailable", values.get("MemFree", 0))
    used = total - available

    return {
        "total_mb": round(total / (1024 ** 2), 2),
        "used_mb": round(used / (1024 ** 2), 2),
        "available_mb": round(available / (1024 ** 2), 2),
        "usage_percent": round(used / total * 100, 2)
    }


def get_network():
    received = 0
    sent = 0

    with open("/proc/net/dev", "r") as file:
        for line in file.readlines()[2:]:
            interface, data = line.split(":", 1)
            interface = interface.strip()

            if interface == "lo":
                continue

            values = list(map(int, data.split()))
            received += values[0]
            sent += values[8]

    return {
        "bytes_received": received,
        "bytes_sent": sent
    }


def get_metrics():
    disk = shutil.disk_usage("/")
    memory = get_memory()

    with open("/proc/uptime", "r") as file:
        uptime = float(file.read().split()[0])

    return {
        "timestamp": datetime.now().isoformat(),
        "system": {
            "hostname": platform.node(),
            "operating_system": platform.system(),
            "architecture": platform.machine(),
            "platform": platform.platform()
        },
        "cpu": {
            "usage_percent": get_cpu_usage()
        },
        "memory": memory,
        "disk": {
            "total_mb": round(disk.total / (1024 ** 2), 2),
            "used_mb": round(disk.used / (1024 ** 2), 2),
            "free_mb": round(disk.free / (1024 ** 2), 2),
            "usage_percent": round(
                disk.used / disk.total * 100, 2
            )
        },
        "network": get_network(),
        "uptime_seconds": round(uptime, 2)
    }


if __name__ == "__main__":
    print(json.dumps(get_metrics()))

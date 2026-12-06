import psutil
import platform
import time
from datetime import datetime



def get_top_processes():
    processes = []

    for proc in psutil.process_iter(
        ["pid", "name", "memory_info"]
    ):
        try:
            info = proc.info
            memory_info = info.get("memory_info")

            processes.append({
                "pid": info["pid"],
                "name": info["name"] or "Unknown",
                "cpu_percent": round(proc.cpu_percent(interval=None), 2),
                "memory_mb": round(memory_info.rss / (1024 ** 2), 2)
                    if memory_info else 0,
                "memory_percent": round(proc.memory_percent(), 2)
            })

        except (psutil.NoSuchProcess, psutil.AccessDenied,
                psutil.ZombieProcess):
            continue

    top_cpu = sorted(
        processes,
        key=lambda p: p["cpu_percent"],
        reverse=True
    )[:10]

    top_memory = sorted(
        processes,
        key=lambda p: p["memory_mb"],
        reverse=True
    )[:10]

    return {
        "top_cpu": top_cpu,
        "top_memory": top_memory
    }


def get_system_metrics():
    # CPU information
    cpu_percent = psutil.cpu_percent(interval=1)
    cpu_logical_cores = psutil.cpu_count(logical=True)
    cpu_physical_cores = psutil.cpu_count(logical=False)

    cpu_frequency = psutil.cpu_freq()
    cpu_per_core = psutil.cpu_percent(interval=None, percpu=True)

    # RAM information
    memory = psutil.virtual_memory()

    # Disk information
    disk = psutil.disk_usage("/")

    # Network information
    network = psutil.net_io_counters()

    # System uptime
    uptime_seconds = time.time() - psutil.boot_time()

    metrics = {
        "timestamp": datetime.now().isoformat(),
        "processes": get_top_processes(),
        "system": {
            "operating_system": platform.system(),
            "platform": platform.platform(),
            "architecture": platform.machine()
        },
        "cpu": {
            "usage_percent": cpu_percent,
            "logical_cores": cpu_logical_cores,
            "physical_cores": cpu_physical_cores,
            "frequency_mhz": round(cpu_frequency.current, 2)
                if cpu_frequency else None,
            "per_core_usage": cpu_per_core
        },
        "memory": {
            "total_gb": round(memory.total / (1024 ** 3), 2),
            "used_gb": round(memory.used / (1024 ** 3), 2),

  	    "available_gb": round(memory.available / (1024 ** 3), 2),
            "usage_percent": memory.percent
        },
        "disk": {
            "total_gb": round(disk.total / (1024 ** 3), 2),
            "used_gb": round(disk.used / (1024 ** 3), 2),
            "free_gb": round(disk.free / (1024 ** 3), 2),
            "usage_percent": disk.percent
        },
        "network": {
            "bytes_sent": network.bytes_sent,
            "bytes_received": network.bytes_recv
        },
        "uptime_seconds": round(uptime_seconds, 2)
    }

    return metrics


if __name__ == "__main__":
    data = get_system_metrics()

    print("\n===== SYSTEM MONITORING =====")
    for category, values in data.items():
        print(f"\n{category.upper()}:")
        print(values)

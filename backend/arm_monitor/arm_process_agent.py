import json
import os
import time


def read_total_cpu_ticks():
    with open("/proc/stat", "r") as file:
        for line in file:
            if line.startswith("cpu "):
                return sum(map(int, line.split()[1:]))

    raise RuntimeError("CPU information unavailable")


def read_processes():
    processes = {}

    for entry in os.listdir("/proc"):
        if not entry.isdigit():
            continue

        pid = int(entry)

        try:
            with open(f"/proc/{pid}/stat", "r") as file:
                stat = file.read()

            # Process names can contain spaces and parentheses.
            closing_paren = stat.rfind(")")
            opening_paren = stat.find("(")

            if opening_paren == -1 or closing_paren == -1:
                continue

            name = stat[opening_paren + 1:closing_paren]
            fields = stat[closing_paren + 2:].split()

            state = fields[0]
            cpu_ticks = int(fields[11]) + int(fields[12])
            rss_pages = int(fields[21])

            memory_mb = (
                rss_pages * os.sysconf("SC_PAGE_SIZE")
                / (1024 ** 2)
            )

            processes[pid] = {
                "pid": pid,
                "name": name,
                "state_code": state,
                "cpu_ticks": cpu_ticks,
                "memory_mb": round(memory_mb, 2)
            }

        except (OSError, ValueError, IndexError):
            continue

    return processes


def get_process_state(code):
    states = {
        "R": "Running",
        "S": "Sleeping",
        "D": "Disk Sleep",
        "T": "Stopped",
        "t": "Tracing",
        "Z": "Zombie",
        "X": "Dead",
        "I": "Idle"
    }

    return states.get(code, "Unknown")


def get_processes():
    total_cpu_before = read_total_cpu_ticks()
    processes_before = read_processes()

    time.sleep(0.5)

    total_cpu_after = read_total_cpu_ticks()
    processes_after = read_processes()

    total_delta = total_cpu_after - total_cpu_before

    results = []

    for pid, process in processes_after.items():
        previous = processes_before.get(pid)

        cpu_percent = 0.0

        if previous and total_delta > 0:
            process_delta = (
                process["cpu_ticks"] - previous["cpu_ticks"]
            )

            if process_delta >= 0:
                cpu_percent = round(
                    process_delta / total_delta * 100,
                    2
                )

        results.append({
            "pid": pid,
            "name": process["name"],
            "cpu_percent": cpu_percent,
            "memory_mb": process["memory_mb"],
            "state": get_process_state(process["state_code"])
        })

    results.sort(
        key=lambda process: process["cpu_percent"],
        reverse=True
    )

    return {
        "timestamp": time.time(),
        "process_count": len(results),
        "processes": results
    }


if __name__ == "__main__":
    print(json.dumps(get_processes()))

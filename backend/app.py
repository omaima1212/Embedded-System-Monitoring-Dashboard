from flask import Flask, jsonify, send_from_directory, request, Response
from system_monitor import get_system_metrics
from database import init_db, save_metrics, get_history, save_windows_metrics, get_windows_history, save_arm_metrics, get_arm_history
import os
import time
import csv
import io
import json
import subprocess
import threading

FRONTEND_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "frontend")
)

app = Flask(__name__)

# Initialize database
init_db()

# Database saving interval
SAVE_INTERVAL = 10
last_save_time = 0
WINDOWS_SAVE_INTERVAL = 10
last_windows_save_time = 0
ARM_SAVE_INTERVAL = 10
last_arm_save_time = 0
arm_ssh_lock = threading.Lock()

# Configurable paths for Windows and QEMU ARM monitoring
WINDOWS_METRICS_FILE = os.path.expanduser(
    os.environ.get("WINDOWS_METRICS_FILE", "~/laptop-monitor/windows_metrics.json")
)
ARM_SSH_KEY = os.path.expanduser(
    os.environ.get("ARM_SSH_KEY", "~/.ssh/laptop_monitor_arm")
)


@app.route("/")
def dashboard():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/<path:filename>")
def frontend_files(filename):
    return send_from_directory(FRONTEND_DIR, filename)


@app.route("/api/metrics")
def metrics():
    global last_save_time

    data = get_system_metrics()

    current_time = time.time()

    # Save one measurement every 10 seconds
    if current_time - last_save_time >= SAVE_INTERVAL:
        save_metrics(data)
        last_save_time = current_time

    return jsonify(data)
@app.route("/api/windows-metrics")
def windows_metrics():
    global last_windows_save_time

    metrics_file = WINDOWS_METRICS_FILE

    try:
        with open(metrics_file, "r") as file:
            data = json.load(file)

        current_time = time.time()

        if current_time - last_windows_save_time >= WINDOWS_SAVE_INTERVAL:
            save_windows_metrics(data)
            last_windows_save_time = current_time

        return jsonify(data)

    except (OSError, json.JSONDecodeError) as error:
        return jsonify({"error": str(error)}), 500


@app.route("/api/arm-metrics")
def arm_metrics():
    global last_arm_save_time

    ssh_key = ARM_SSH_KEY

    command = [
        "ssh",
        "-i", ssh_key,
        "-p", "2222",
        "-o", "BatchMode=yes",
        "-o", "ConnectTimeout=5",
        "root@127.0.0.1",
        "python3 /tmp/arm_monitor_agent.py"
    ]

    try:
        with arm_ssh_lock:
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=20,
                check=True
            )

        data = json.loads(result.stdout)

        current_time = time.time()

        if current_time - last_arm_save_time >= ARM_SAVE_INTERVAL:
            save_arm_metrics(data)
            last_arm_save_time = current_time

        return jsonify(data)

    except (subprocess.SubprocessError, OSError, json.JSONDecodeError) as error:
        return jsonify({
            "error": str(error),
            "status": "disconnected"
        }), 503


@app.route("/api/arm-processes")
def arm_processes():
    ssh_key = ARM_SSH_KEY

    command = [
        "ssh",
        "-i", ssh_key,
        "-p", "2222",
        "-o", "BatchMode=yes",
        "-o", "ConnectTimeout=5",
        "root@127.0.0.1",
        "python3 /tmp/arm_process_agent.py"
    ]

    try:
        with arm_ssh_lock:
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=20,
                check=True
            )

        data = json.loads(result.stdout)
        return jsonify(data)

    except (subprocess.SubprocessError, OSError, json.JSONDecodeError) as error:
        return jsonify({
            "error": str(error),
            "status": "disconnected"
        }), 503


@app.route("/api/arm-history")
def arm_history():
    minutes = request.args.get("minutes", default=60, type=int)

    allowed_ranges = [5, 15, 60, 360, 1440]

    if minutes not in allowed_ranges:
        minutes = 60

    data = get_arm_history(minutes)

    return jsonify(data)


@app.route("/api/history")
def history():
    minutes = request.args.get("minutes", default=60, type=int)

    allowed_ranges = [5, 15, 60, 360, 1440]

    if minutes not in allowed_ranges:
        minutes = 60

    data = get_history(minutes)

    return jsonify(data)


@app.route("/api/windows-history")
def windows_history():
    minutes = request.args.get("minutes", default=60, type=int)

    allowed_ranges = [5, 15, 60, 360, 1440]

    if minutes not in allowed_ranges:
        minutes = 60

    data = get_windows_history(minutes)

    return jsonify(data)


@app.route("/api/export")
def export_history():
    minutes = request.args.get("minutes", default=60, type=int)

    allowed_ranges = [5, 15, 60, 360, 1440]

    if minutes not in allowed_ranges:
        minutes = 60

    data = get_history(minutes)

    output = io.StringIO()
    fieldnames = [
        "timestamp",
        "cpu_usage",
        "memory_usage",
        "disk_usage",
        "bytes_sent",
        "bytes_received"
    ]

    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(data)

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={
            "Content-Disposition":
                f"attachment; filename=system_history_{minutes}min.csv"
        }
    )

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False, use_reloader=False)

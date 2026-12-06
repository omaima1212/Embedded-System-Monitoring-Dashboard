import sqlite3
import os
from datetime import datetime, timedelta, timezone

DATABASE_PATH = os.path.join(
    os.path.dirname(__file__),
    "monitoring.db"
)


def init_db():
    """Initialize the monitoring database."""

    connection = sqlite3.connect(DATABASE_PATH)

    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS monitoring_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            cpu_usage REAL,
            memory_usage REAL,
            disk_usage REAL,
            bytes_sent INTEGER,
            bytes_received INTEGER
        )
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_timestamp
        ON monitoring_history(timestamp)
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS windows_monitoring_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            cpu_usage REAL,
            memory_usage REAL,
            disk_usage REAL,
            download_mbps REAL,
            upload_mbps REAL,
            bytes_received INTEGER,
            bytes_sent INTEGER
        )
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_windows_timestamp
        ON windows_monitoring_history(timestamp)
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS arm_monitoring_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            hostname TEXT,
            architecture TEXT,
            cpu_usage REAL,
            memory_usage REAL,
            disk_usage REAL,
            bytes_received INTEGER,
            bytes_sent INTEGER,
            uptime_seconds REAL
        )
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_arm_timestamp
        ON arm_monitoring_history(timestamp)
    """)

    connection.commit()
    connection.close()

def get_history(minutes=60):
    """Retrieve monitoring measurements from the selected time range."""

    cutoff = (
        datetime.now() - timedelta(minutes=minutes)
    ).isoformat()

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute("""
        SELECT timestamp, cpu_usage, memory_usage, disk_usage,
               bytes_sent, bytes_received
        FROM monitoring_history
        WHERE timestamp >= ?
        ORDER BY timestamp ASC
    """, (cutoff,))

    rows = cursor.fetchall()

    connection.close()

    return [dict(row) for row in rows]
def save_metrics(metrics):
    """Save a system monitoring measurement."""

    connection = sqlite3.connect(DATABASE_PATH)

    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO monitoring_history (
            timestamp,
            cpu_usage,
            memory_usage,
            disk_usage,
            bytes_sent,
            bytes_received
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        metrics["timestamp"],
        metrics["cpu"]["usage_percent"],
        metrics["memory"]["usage_percent"],
        metrics["disk"]["usage_percent"],
        metrics["network"]["bytes_sent"],
        metrics["network"]["bytes_received"]
    ))

    connection.commit()
    connection.close()


def save_windows_metrics(metrics):
    """Save a Windows host monitoring measurement."""

    connection = sqlite3.connect(DATABASE_PATH)
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO windows_monitoring_history (
            timestamp,
            cpu_usage,
            memory_usage,
            disk_usage,
            download_mbps,
            upload_mbps,
            bytes_received,
            bytes_sent
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        metrics["timestamp"],
        metrics["cpu_usage"],
        metrics["ram_usage"],
        metrics["disk_usage"],
        metrics["download_mbps"],
        metrics["upload_mbps"],
        metrics["bytes_received"],
        metrics["bytes_sent"]
    ))

    connection.commit()
    connection.close()


def get_windows_history(minutes=60):
    """Retrieve Windows measurements from the selected time range."""

    cutoff = (
        datetime.now() - timedelta(minutes=minutes)
    ).isoformat()

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute("""
        SELECT timestamp, cpu_usage, memory_usage, disk_usage,
               download_mbps, upload_mbps, bytes_received, bytes_sent
        FROM windows_monitoring_history
        WHERE timestamp >= ?
        ORDER BY timestamp ASC
    """, (cutoff,))

    rows = cursor.fetchall()
    connection.close()

    return [dict(row) for row in rows]



def save_arm_metrics(metrics):
    """Save an ARM Buildroot monitoring measurement."""

    connection = sqlite3.connect(DATABASE_PATH)
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO arm_monitoring_history (
            timestamp,
            hostname,
            architecture,
            cpu_usage,
            memory_usage,
            disk_usage,
            bytes_received,
            bytes_sent,
            uptime_seconds
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        metrics["timestamp"],
        metrics["system"]["hostname"],
        metrics["system"]["architecture"],
        metrics["cpu"]["usage_percent"],
        metrics["memory"]["usage_percent"],
        metrics["disk"]["usage_percent"],
        metrics["network"]["bytes_received"],
        metrics["network"]["bytes_sent"],
        metrics["uptime_seconds"]
    ))

    connection.commit()
    connection.close()


def get_arm_history(minutes=60):
    """Retrieve ARM monitoring measurements using UTC timestamps."""

    cutoff = (
        datetime.now(timezone.utc).replace(tzinfo=None)
        - timedelta(minutes=minutes)
    ).isoformat()

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute("""
        SELECT timestamp, hostname, architecture,
               cpu_usage, memory_usage, disk_usage,
               bytes_received, bytes_sent, uptime_seconds
        FROM arm_monitoring_history
        WHERE timestamp >= ?
        ORDER BY timestamp ASC
    """, (cutoff,))

    rows = cursor.fetchall()
    connection.close()

    return [dict(row) for row in rows]
